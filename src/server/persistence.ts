import { Pool } from 'pg';
import type { RequestHandler } from 'express';
import { db } from './db.ts';
import { demoMode } from './scope.ts';
type Snapshot=Record<string,unknown[]>;
function snapshot():Snapshot {
 return Object.fromEntries(Object.entries(db).filter(([,v])=>Array.isArray(v))) as Snapshot;
}
function restore(value:Snapshot) {
 for(const [key,initial] of Object.entries(db))if(Array.isArray(initial)&&Array.isArray(value[key])) (db as any)[key]=value[key];
}
const production=()=>process.env.NODE_ENV==='production'||process.env.K_SERVICE!==undefined;
export async function initializeStorage():Promise<RequestHandler>{
 const url=process.env.DATABASE_URL;
 if(!url){
  if(production()&&!demoMode())throw new Error('DATABASE_URL required outside demo mode');
  return (_req,_res,next)=>next();
 }
 if(process.env.EDUMORA_ALLOW_TRANSITIONAL_STORAGE!=='true')throw new Error('Transitional JSONB storage requires explicit EDUMORA_ALLOW_TRANSITIONAL_STORAGE=true; not production approved');
 const pool=new Pool({connectionString:url,max:5,connectionTimeoutMillis:5000});
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(82733001)');
  await client.query('CREATE TABLE IF NOT EXISTS edumora_state (id integer PRIMARY KEY CHECK(id=1), payload jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())');
  const row=await client.query('SELECT payload FROM edumora_state WHERE id=1');
  if(row.rowCount){restore(row.rows[0].payload);}
  else{
   if(!demoMode()){
    const email=process.env.EDUMORA_ADMIN_EMAIL,password=process.env.EDUMORA_ADMIN_PASSWORD;
    if(!email||!password||password.length<16)throw new Error('Initial admin email and strong password required');
    const createdAt=new Date().toISOString();
    db.tenants.push({id:'platform',name:'Edumora Platform',slug:'edumora-platform',tier:'ENTERPRISE',status:'ACTIVE',createdAt,updatedAt:createdAt});
    db.users.push({id:'platform-admin',email:email.toLowerCase(),name:'Platform Admin',passwordHash:db.hashPassword(password),isActive:true,createdAt});
    db.memberships.push({id:'platform-admin-membership',tenantId:'platform',userId:'platform-admin',schoolId:null,role:'PLATFORM_SUPER_ADMIN',status:'ACTIVE',createdAt});
   }
   await client.query('INSERT INTO edumora_state (id,payload) VALUES (1,$1)',[JSON.stringify(snapshot())]);
  }
  await client.query('COMMIT');
 }catch(err){await client.query('ROLLBACK');throw err;}finally{client.release();}
 // Transitional adapter serializes requests across instances and persists before response.
 // Replace with domain repositories and RLS before production; do not expose database to tenants.
 return async (_req,res,next)=>{
  let connection;
  try{
   connection=await pool.connect();
   await connection.query('BEGIN');
   await connection.query("SET LOCAL lock_timeout = '15s'");
   const row=await connection.query('SELECT payload FROM edumora_state WHERE id=1 FOR UPDATE');
   restore(row.rows[0].payload);
  }catch{
   if(connection){await connection.query('ROLLBACK').catch(()=>{});connection.release();}
   res.status(503).json({error:{code:'STORAGE_UNAVAILABLE',message:'Storage unavailable'}});
   return;
  }
  const dbClient=connection;const originalEnd=res.end.bind(res);let ended=false;
  res.end=(function(...args:any[]){
   if(ended)return res;ended=true;
   void (async()=>{
    try{
     if(res.statusCode>=500){await dbClient.query('ROLLBACK');}
     else{await dbClient.query('UPDATE edumora_state SET payload=$1,updated_at=now() WHERE id=1',[JSON.stringify(snapshot())]);await dbClient.query('COMMIT');}
     (originalEnd as any)(...args);
    }catch{
     await dbClient.query('ROLLBACK').catch(()=>{});
     if(!res.headersSent){res.statusCode=503;res.removeHeader('Content-Length');res.removeHeader('ETag');res.setHeader('Content-Type','application/json');(originalEnd as any)(JSON.stringify({error:{code:'STORAGE_COMMIT_FAILED',message:'Could not persist request'}}));}else res.destroy();
    }finally{dbClient.release();}
   })();return res;
  }) as typeof res.end;
  next();
 };
}

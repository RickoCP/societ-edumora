import { Pool } from 'pg';
import type { RequestHandler } from 'express';
import { db,createRequestDatabase,withRequestDatabase } from './db.ts';
import { demoMode } from './scope.ts';
import {createRelationalSchema,readRelational,writeRelational,enterTenantScope,lookupTenantScope,hasRelational} from './storage/relational.ts';
type Snapshot=Record<string,unknown[]>;
function snapshot(source=db):Snapshot {
 return Object.fromEntries(Object.entries(source).filter(([,v])=>Array.isArray(v))) as Snapshot;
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
 const relational=process.env.EDUMORA_STORAGE_MODE==='relational';
 if(!relational&&process.env.EDUMORA_ALLOW_TRANSITIONAL_STORAGE!=='true')throw new Error('Enable relational staging or explicitly opt into compatibility storage');
 const pool=new Pool({connectionString:url,max:5,connectionTimeoutMillis:5000});
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(82733001)');
  const alreadyRelational=await hasRelational(client);
  if(alreadyRelational&&!relational)throw Error('Relational database cannot be opened in legacy mode');
  if(relational)await createRelationalSchema(client);
  const legacyExists=!!(await client.query("SELECT to_regclass('public.edumora_state') AS name")).rows[0].name;
  if(!relational)await client.query('CREATE TABLE IF NOT EXISTS edumora_state (id integer PRIMARY KEY CHECK(id=1), payload jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())');
  const row=legacyExists?await client.query('SELECT payload FROM edumora_state WHERE id=1'):{rowCount:0,rows:[]};
  if(relational&&alreadyRelational){restore(await readRelational(client));}
  else if(row.rowCount){
   restore(row.rows[0].payload);
   if(relational){await writeRelational(client,{},snapshot());}
  }else{
   if(!demoMode()){
    const email=process.env.EDUMORA_ADMIN_EMAIL,password=process.env.EDUMORA_ADMIN_PASSWORD;
    if(!email||!password||password.length<16)throw new Error('Initial admin email and strong password required');
    const createdAt=new Date().toISOString();
    db.tenants.push({id:'platform',name:'Edumora Platform',slug:'edumora-platform',tier:'ENTERPRISE',status:'ACTIVE',createdAt,updatedAt:createdAt});
    db.users.push({id:'platform-admin',email:email.toLowerCase(),name:'Platform Admin',passwordHash:db.hashPassword(password),emailVerifiedAt:createdAt,isActive:true,createdAt});
    db.memberships.push({id:'platform-admin-membership',tenantId:'platform',userId:'platform-admin',schoolId:null,role:'PLATFORM_SUPER_ADMIN',status:'ACTIVE',createdAt});
   }
   if(relational)await writeRelational(client,{},snapshot());
   else await client.query('INSERT INTO edumora_state (id,payload) VALUES (1,$1)',[JSON.stringify(snapshot())]);
  }
  await client.query('COMMIT');
 }catch(err){await client.query('ROLLBACK');throw err;}finally{client.release();}
 // Control-plane mutations take an exclusive global lock. Tenant-data requests take
 // a shared global lock, then a tenant-exclusive lock, so different tenants can run concurrently.
 return async (req,res,next)=>{
  let connection;let before:Snapshot={};
  try{
   connection=await pool.connect();
   const tenantData=/^\/(schools(?:\/|$)|student-portal\/|parent-portal\/|ai\/|saas\/(me|setup|schools|settings|export|support|invoices|privacy)(?:\/|$))/.test(req.path);
   const candidate=relational&&tenantData?await lookupTenantScope(connection,req.headers.authorization):null;
   await connection.query('BEGIN');
   await connection.query("SET LOCAL lock_timeout = '15s'");
   if(candidate){
    await connection.query('SELECT pg_advisory_xact_lock_shared(82733001)');
    const confirmed=await lookupTenantScope(connection,req.headers.authorization);
    if(confirmed!==candidate){await connection.query('ROLLBACK');connection.release();return res.status(401).json({error:{code:'INVALID_SESSION'}});}
    await connection.query('SELECT pg_advisory_xact_lock(hashtextextended($1,81372))',[candidate]);
    await enterTenantScope(connection,candidate);
   }else await connection.query('SELECT pg_advisory_xact_lock(82733001)');
   if(relational)before=await readRelational(connection,!!candidate);
   else{
    const row=await connection.query('SELECT payload FROM edumora_state WHERE id=1 FOR UPDATE');before=row.rows[0].payload;
   }
  }catch{
   if(connection){await connection.query('ROLLBACK').catch(()=>{});connection.release();}
   res.status(503).json({error:{code:'STORAGE_UNAVAILABLE',message:'Storage unavailable'}});return;
  }
  if(res.destroyed){await connection.query('ROLLBACK').catch(()=>{});connection.release();return;}
  const requestDb=createRequestDatabase(before);
  const dbClient=connection;const originalEnd=res.end.bind(res);let ended=false;
  // A disconnected client never leaves a database transaction idle or commits a half mutation.
  res.once('close',()=>{
   if(ended)return;ended=true;
   void dbClient.query('ROLLBACK').catch(()=>{}).finally(()=>dbClient.release());
  });
  res.end=(function(...args:any[]){
   if(ended)return res;ended=true;
   void (async()=>{
    try{
     if(res.statusCode>=500){await dbClient.query('ROLLBACK');}
     else{if(relational)await writeRelational(dbClient,before,snapshot(requestDb));else await dbClient.query('UPDATE edumora_state SET payload=$1,updated_at=now() WHERE id=1',[JSON.stringify(snapshot(requestDb))]);await dbClient.query('COMMIT');}
     (originalEnd as any)(...args);
    }catch{
     await dbClient.query('ROLLBACK').catch(()=>{});
     if(!res.headersSent){res.statusCode=503;res.removeHeader('Content-Length');res.removeHeader('ETag');res.setHeader('Content-Type','application/json');(originalEnd as any)(JSON.stringify({error:{code:'STORAGE_COMMIT_FAILED',message:'Could not persist request'}}));}else res.destroy();
    }finally{dbClient.release();}
   })();return res;
  }) as typeof res.end;
  withRequestDatabase(requestDb,()=>next());
 };
}

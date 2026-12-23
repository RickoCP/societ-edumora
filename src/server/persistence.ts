import {assertDedicatedCell,dedicatedTenant} from './storage/dedicated-cell.ts';
import {withRepositoryClient} from './storage/repositories.ts';
import {readAggregate,platformReadAggregate} from './storage/read-aggregates.ts';
import { Pool } from 'pg';
import type { RequestHandler } from 'express';
import { db,createRequestDatabase,withRequestDatabase } from './db.ts';
import { demoMode } from './scope.ts';
import {createRelationalSchema,readRelational,writeRelational,enterTenantScope,lookupTenantScope,lookupMoveDeviceScope,hasRelational,enterControlScope,assertRuntimeLogin} from './storage/relational.ts';
import { validateEnvironment, normalizeEnvValue } from './env.ts';
type Snapshot=Record<string,unknown[]>;
function snapshot(source=db):Snapshot {
 return Object.fromEntries(Object.entries(source).filter(([,v])=>Array.isArray(v))) as Snapshot;
}
function restore(value:Snapshot) {
 for(const [key,initial] of Object.entries(db))if(Array.isArray(initial)&&Array.isArray(value[key])) (db as any)[key]=value[key];
}
const production=()=>validateEnvironment().profile==='production'||process.env.NODE_ENV==='production'||process.env.K_SERVICE!==undefined;
let probe:()=>Promise<void>=async()=>{if(production()&&!demoMode())throw Error("Storage not ready");};
export async function storageReady(){try{await probe();return true;}catch{return false;}}
export async function initializeStorage():Promise<RequestHandler>{
 const env=validateEnvironment();
 if(env.profile==='production'&&!env.ok){
  const summary=env.errors.map(e=>`${e.key} (${e.code})`).join(', ');
  throw new Error(`Environment validation failed for production: ${summary}`);
 }
 if(env.profile==='staging'&&normalizeEnvValue(process.env.EDUMORA_ENV_PROFILE)?.toLowerCase()==='staging'&&!env.ok){
  const summary=env.errors.map(e=>`${e.key} (${e.code})`).join(', ');
  throw new Error(`Environment validation failed for staging: ${summary}`);
 }
 const url=env.config.DATABASE_URL;
 if(dedicatedTenant()&&(!url||env.config.EDUMORA_STORAGE_MODE!=='relational'||demoMode()))throw Error('Dedicated tenant requires relational non-demo database');
 if(!url){
  if(env.profile==='production'||(production()&&!demoMode()))throw new Error('DATABASE_URL required outside demo mode');
  return (_req,_res,next)=>next();
 }
 const relational=env.config.EDUMORA_STORAGE_MODE==='relational';
 if(!relational&&(env.profile==='production'||process.env.EDUMORA_ALLOW_TRANSITIONAL_STORAGE!=='true'))throw new Error('Enable relational staging or explicitly opt into compatibility storage');
 const poolMax=Math.max(5,Number(process.env.EDUMORA_DB_POOL_MAX)||15);
 const pool=new Pool({connectionString:url,max:poolMax,connectionTimeoutMillis:5000});
 const migrationPool=env.config.EDUMORA_MIGRATION_DATABASE_URL?new Pool({connectionString:env.config.EDUMORA_MIGRATION_DATABASE_URL,max:1,connectionTimeoutMillis:5000}):pool;
 const managed=process.env.EDUMORA_SCHEMA_MANAGED==='true';
 if(managed&&(!relational||!process.env.EDUMORA_RUNTIME_DB_ROLE||process.env.EDUMORA_MIGRATION_DATABASE_URL))throw Error('Managed schema requires only a dedicated runtime login');
 if(!managed&&process.env.EDUMORA_RUNTIME_DB_ROLE&&!process.env.EDUMORA_MIGRATION_DATABASE_URL)throw Error("Separate migration connection required");
 if(!managed){
 const client=await migrationPool.connect();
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
 }catch(err){await client.query('ROLLBACK');throw err;}finally{client.release();if(migrationPool!==pool)await migrationPool.end();}
 }
 if(relational){
  const runtime=await pool.connect();try{await assertRuntimeLogin(runtime);
    if(dedicatedTenant()){await runtime.query('BEGIN');try{await enterControlScope(runtime);await assertDedicatedCell(runtime);}finally{await runtime.query('ROLLBACK');}}
    if(managed){await runtime.query('BEGIN');try{await enterControlScope(runtime);const v=await runtime.query('SELECT version FROM edumora.schema_version WHERE id=1');if(v.rows[0]?.version!==14)throw Error('Database migration required');}finally{await runtime.query('ROLLBACK');}}
  }finally{runtime.release();}
 }
 probe=async()=>{const c=await pool.connect();try{await c.query('BEGIN');if(relational){await enterControlScope(c);await assertDedicatedCell(c);await c.query('SELECT version FROM edumora.schema_version WHERE id=1');}else await c.query('SELECT id FROM edumora_state WHERE id=1');}finally{await c.query('ROLLBACK').catch(()=>{});c.release();}};
 // Control-plane mutations take an exclusive global lock. Tenant-data requests take
 // a shared global lock, then a tenant-exclusive lock, so different tenants can run concurrently.
 return async (req,res,next)=>{
  let connection;let before:Snapshot={};let selected:ReadonlySet<string>|undefined;
  try{
   connection=await pool.connect();
   const publicRead=(req.method==='GET'||req.method==='HEAD')&&/^\/(public\/(sites|domain)\/|saas\/plans$|modules$|auth\/config$|auth\/sso\/config$)/.test(req.path);
   const platformRead=(req.method==='GET'||req.method==='HEAD')&&/^\/(saas\/platform|platform\/tenants|saas\/integrations\/status|saas\/plans|saas\/announcements\/active)/.test(req.path);
   const tenantData=!/^\/saas\/invoices\/[^/]+\/reconcile$/.test(req.path)&&/^\/(schools(?:\/|$)|student-portal\/|parent-portal\/|teacher-portal\/|ai\/|saas\/(me|setup|schools|settings|export|support|invoices|privacy|addons|addon-catalog|ai-usage|billing|entitlements|onboarding|integrations|announcements)(?:\/|$))/.test(req.path);
   await connection.query('BEGIN');
   if(relational)await enterControlScope(connection);
   const moveTelemetry=relational&&req.method==='POST'&&/^\/move-devices\/[^/]+\/telemetry$/.test(req.path);
   const lookup=()=>moveTelemetry?lookupMoveDeviceScope(connection!,req.path,req.headers.authorization):lookupTenantScope(connection!,req.headers.authorization);
   const candidate=relational&&(tenantData||moveTelemetry)?await lookup():null;
   if(moveTelemetry&&!candidate){await connection.query('ROLLBACK');connection.release();return res.status(401).json({error:{code:'INVALID_DEVICE',message:'Perangkat tidak aktif.'}});}
   await connection.query("SET LOCAL lock_timeout = '15s'");
   if(candidate){
    await connection.query('SELECT pg_advisory_xact_lock_shared(82733001)');
    const confirmed=await lookup();
    if(confirmed!==candidate){await connection.query('ROLLBACK');connection.release();return res.status(401).json({error:{code:'INVALID_SESSION'}});}
    await connection.query('SELECT pg_advisory_xact_lock(hashtextextended($1,81372))',[candidate]);
    await enterTenantScope(connection,candidate);
   }else if(relational&&(publicRead||platformRead)){
    await connection.query('SELECT pg_advisory_xact_lock_shared(82733001)');
   }else await connection.query('SELECT pg_advisory_xact_lock(82733001)');
   if(relational){
    // Dedicated routes declare their required aggregate collections. Other legacy
    // handlers still use compatibility hydration until migrated individually.
    if(publicRead)selected=new Set(['tenants','plans','subscriptions','schools','schoolWebsites','domainClaims','admissionPeriods','modules','tenantSsoConfigs','platformSettings']);
    else if(!candidate&&platformRead)selected=platformReadAggregate(req.path);
    else if(candidate&&req.method==='GET')selected=readAggregate(req.path);
    if(candidate&&moveTelemetry)selected=new Set(['tenants','plans','subscriptions','tenantAddons','schools','users','memberships','students','smartCards','pickupRequests','pickupZones','shuttleTrips','moveDevices','moveDeviceEvents','platformSettings']);
    if(candidate&&/^\/schools\/[^/]+\/events(?:\/|$)/.test(req.path))selected=new Set(['tenants','plans','subscriptions','tenantAddons','users','memberships','persistedSessions','schools','students','guardians','studentGuardians','schoolEvents','eventRegistrations','invoices','auditLogs','platformSettings']);
    before=await readRelational(connection,!!candidate,selected);
   }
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
  const isReadOnlyMethod=req.method==='GET'||req.method==='HEAD';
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
     else if(isReadOnlyMethod){await dbClient.query('ROLLBACK');}
     else{if(relational)await writeRelational(dbClient,before,snapshot(requestDb),selected);else await dbClient.query('UPDATE edumora_state SET payload=$1,updated_at=now() WHERE id=1',[JSON.stringify(snapshot(requestDb))]);await dbClient.query('COMMIT');}
     (originalEnd as any)(...args);
    }catch{
     await dbClient.query('ROLLBACK').catch(()=>{});
     if(!res.headersSent){res.statusCode=503;res.removeHeader('Content-Length');res.removeHeader('ETag');res.setHeader('Content-Type','application/json');(originalEnd as any)(JSON.stringify({error:{code:'STORAGE_COMMIT_FAILED',message:'Could not persist request'}}));}else res.destroy();
    }finally{dbClient.release();}
   })();return res;
  }) as typeof res.end;
  withRequestDatabase(requestDb,()=>relational?withRepositoryClient(dbClient,()=>next()):next());
 };
}

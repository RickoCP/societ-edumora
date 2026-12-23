import assert from 'node:assert/strict';
import {Pool} from 'pg';
import {once} from 'node:events';
import {spawnSync} from 'node:child_process';
import {randomBytes,createHash} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import express from 'express';
import {apiRouter} from '../src/server/api.ts';
import {initializeStorage} from '../src/server/persistence.ts';
import {db} from '../src/server/db.ts';
import {resolveAuthContext} from '../src/server/auth.ts';
import {retrieveSemantic,vectorDimension} from '../src/server/vector.ts';
import {schema} from '../src/server/storage/schema.ts';
import {directSchoolLists} from '../src/server/storage/repositories.ts';
import {assertDedicatedCell} from '../src/server/storage/dedicated-cell.ts';
import {readAggregate} from '../src/server/storage/read-aggregates.ts';
import {createRelationalSchema} from '../src/server/storage/relational.ts';
const pool=new Pool({connectionString:process.env.DATABASE_URL});
if(process.env.EDUMORA_TEST_LEGACY_MIGRATION==='true'){
 const payload=Object.fromEntries(Object.entries(db).filter(([,v])=>Array.isArray(v)));
 const now=new Date().toISOString();
 payload.tenants.push({id:'platform',name:'Edumora Platform',slug:'edumora-platform',tier:'ENTERPRISE',status:'ACTIVE',createdAt:now,updatedAt:now});
 payload.users.push({id:'platform-admin',name:'Platform Admin',email:process.env.EDUMORA_ADMIN_EMAIL,passwordHash:db.hashPassword(process.env.EDUMORA_ADMIN_PASSWORD!),isActive:true,createdAt:now});
 payload.memberships.push({id:'platform-admin-membership',tenantId:'platform',userId:'platform-admin',schoolId:null,role:'PLATFORM_SUPER_ADMIN',status:'ACTIVE',createdAt:now});
 await pool.query('CREATE TABLE edumora_state(id integer PRIMARY KEY,payload jsonb NOT NULL,updated_at timestamptz DEFAULT now())');await pool.query('INSERT INTO edumora_state(id,payload) VALUES(1,$1)',[JSON.stringify(payload)]);
}
const ownerUrl=process.env.DATABASE_URL!;
const runtimeName='edumora_test_runtime';
await pool.query("CREATE ROLE "+runtimeName+" LOGIN NOINHERIT NOSUPERUSER NOBYPASSRLS PASSWORD 'disposable-runtime-password'");
const runtimeUrl=new URL(ownerUrl);runtimeUrl.username=runtimeName;runtimeUrl.password='disposable-runtime-password';
process.env.EDUMORA_MIGRATION_DATABASE_URL=ownerUrl;process.env.EDUMORA_RUNTIME_DB_ROLE=runtimeName;process.env.DATABASE_URL=runtimeUrl.toString();
await initializeStorage();
delete process.env.EDUMORA_MIGRATION_DATABASE_URL;process.env.EDUMORA_SCHEMA_MANAGED='true';
const app=express();app.use(express.json());app.use('/api/v1',await initializeStorage());
delete process.env.EDUMORA_SCHEMA_MANAGED;
process.env.DATABASE_URL=ownerUrl;delete process.env.EDUMORA_MIGRATION_DATABASE_URL;delete process.env.EDUMORA_RUNTIME_DB_ROLE;
const runtimePool=new Pool({connectionString:runtimeUrl.toString()});
const runtimeClient=await runtimePool.connect();
try{
 await runtimeClient.query('BEGIN');await runtimeClient.query('SET LOCAL ROLE edumora_control_runtime');
 await assert.rejects(runtimeClient.query('ALTER TABLE edumora.students ADD COLUMN forbidden text'),/must be owner/);
 await runtimeClient.query('ROLLBACK');
 await assert.rejects(runtimeClient.query('SELECT * FROM edumora.students'),/permission denied/);
}finally{runtimeClient.release();await runtimePool.end();}

let entered=0;let release:()=>void;const barrier=new Promise<void>(r=>release=r);
app.get('/api/v1/schools/:id/__test-concurrency',async(req,res)=>{
 const before=db.schools.map(s=>s.id);
 if(++entered===2)release();
 await Promise.race([barrier,new Promise(r=>setTimeout(r,1000))]);
 res.json({data:{before,after:db.schools.map(s=>s.id),parallel:entered===2}});
});
if(process.env.EDUMORA_TEST_PGVECTOR==='true'){
 await pool.query('CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public');
 app.get('/api/v1/schools/:id/__test-semantic',async(req,res)=>{
  const a=resolveAuthContext(String(req.headers.authorization||'').replace(/^Bearer /,''));if(!a||!db.schools.some(s=>s.id===req.params.id&&s.tenantId===a.tenantId))return res.status(403).json({error:{code:'FORBIDDEN'}});
  try{res.json({data:await retrieveSemantic(a,req.params.id,'fixture-model',Array.from({length:vectorDimension},(_,i)=>i===0?1:0))});}catch(e){res.status(500).json({error:{code:'VECTOR_TEST_FAILED',message:String(e)}});}
 });
}
app.use('/api/v1',apiRouter);
const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+(server.address() as any).port+'/api/v1';
async function req(path:string,status:number,token?:string,body?:unknown){
 const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});const j=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(j));return j.data;
}
try{
 const tables=await pool.query("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname='edumora'");assert.equal(tables.rows[0].n,Object.keys(schema).length+1);
 const admin=await req('/auth/login',200,undefined,{email:process.env.EDUMORA_ADMIN_EMAIL,password:process.env.EDUMORA_ADMIN_PASSWORD});
 const tenant=async(n:string)=>req('/saas/platform/provision',201,admin.token,{tenantName:'Test '+n,slug:'test-'+n,name:'Test User',email:n+'@example.org',password:'strong-password-example',school:{name:'School '+n,npsn:'12345678',level:'SD'}});
 const a=await tenant('alpha'),b=await tenant('bravo');
 const owner=await req('/auth/login',200,undefined,{email:'alpha@example.org',password:'strong-password-example'});
 const other=await req('/auth/login',200,undefined,{email:'bravo@example.org',password:'strong-password-example'});
 const parallel=await Promise.all([req('/schools/'+a.schoolId+'/__test-concurrency',200,owner.token),req('/schools/'+b.schoolId+'/__test-concurrency',200,other.token)]);
 assert(parallel.every(p=>p.parallel));assert.deepEqual(parallel[0].before,[a.schoolId]);assert.deepEqual(parallel[0].after,[a.schoolId]);assert.deepEqual(parallel[1].before,[b.schoolId]);assert.deepEqual(parallel[1].after,[b.schoolId]);
 const schools=await req('/schools',200,owner.token);assert.equal(schools.length,1);assert.equal(schools[0].id,a.schoolId);
 await req('/schools/'+b.schoolId+'/students',403,owner.token);
 const y=await req('/saas/setup/year',201,owner.token,{schoolId:a.schoolId,name:'2026/2027',semester:'GANJIL',startDate:'2026-07-01',endDate:'2026-12-31'});
 const c=await req('/saas/setup/classroom',201,owner.token,{academicYearId:y.id,name:'1A',gradeLevel:1});
 await req('/saas/setup/import-students',201,owner.token,{classroomId:c.id,rows:[{nis:'101',fullName:'Student Alpha',gender:'L'}],preview:false});
 await pool.query('UPDATE edumora.tenants SET tier=$1 WHERE id=$2',['FOUNDATION',a.tenantId]);
 const doc=await req('/schools/'+a.schoolId+'/knowledge/documents',201,owner.token,{title:'Test curriculum',category:'CURRICULUM_GUIDE',content:'Synthetic training material for school integration testing.',accessRole:'MANAGEMENT_ONLY'});
 const documents=await req('/schools/'+a.schoolId+'/knowledge/documents',200,owner.token);
 assert.deepEqual(documents.map((d:any)=>d.id),[doc.id]);
 if(process.env.EDUMORA_TEST_PGVECTOR==='true'){
  const vec=Array.from({length:vectorDimension},(_,i)=>i===0?1:0);
  await pool.query('INSERT INTO edumora."knowledgeChunks" (id,"tenantId","schoolId","documentId",model,"documentHash",ordinal,text,embedding,"_position") VALUES ($1,$2,$3,$4,$5,$6,0,$7,$8,0)',['vector-fixture',a.tenantId,a.schoolId,doc.id,'fixture-model',createHash('sha256').update(doc.content).digest('hex'),doc.content,JSON.stringify(vec)]);
  const found=await req('/schools/'+a.schoolId+'/__test-semantic',200,owner.token);assert.equal(found[0].id,doc.id);
  await req('/schools/'+a.schoolId+'/__test-semantic',403,other.token);
  console.log('Real pgvector scoped ranking verified.');
 }
 await req('/schools/'+b.schoolId+'/knowledge/documents',403,owner.token);
 const event=await req('/schools/'+a.schoolId+'/events',201,owner.token,{title:'School Science Day',description:'Science',kind:'EVENT',startAt:new Date(Date.now()+86400000).toISOString(),endAt:new Date(Date.now()+172800000).toISOString(),capacity:10,requiresGuardianConsent:false});
 const eventView=await req('/schools/'+a.schoolId+'/events',200,owner.token);
 assert.equal(eventView.events[0].id,event.id);assert.equal(eventView.eligibleStudents.length,1);
 await req('/schools/'+b.schoolId+'/events',403,owner.token);
 const direct=await req('/schools/'+a.schoolId+'/classrooms',200,owner.token);assert(direct.some((v:any)=>v.id===c.id));
 for(const path of Object.keys(directSchoolLists)){const records=await req('/schools/'+a.schoolId+'/'+path,200,owner.token);assert(Array.isArray(records),path);}
 // Exercise all exact GET paths covered by aggregate-specific hydration in PostgreSQL.
 const getPaths=(apiRouter as any).stack.flatMap((l:any)=>l.route?.methods.get&&typeof l.route.path==='string'&&l.route.path.startsWith('/schools/:schoolId/')?[l.route.path]:[]).filter((p:string)=>!p.replace(':schoolId','').includes(':'));
 let readCount=0;
 for(const route of getPaths){const target=route.replace(':schoolId',a.schoolId);if(!readAggregate(target))continue;await req(target,200,owner.token);readCount++;}
 assert(readCount>=40);console.log('Aggregate read paths validated against PostgreSQL: '+readCount);
 const started=performance.now();const latencies:number[]=[];
 await Promise.all(Array.from({length:40},async(_,i)=>{const begin=performance.now(),schoolId=i%2?a.schoolId:b.schoolId,token=i%2?owner.token:other.token;const rows=await req('/schools',200,token);assert.deepEqual(rows.map((x:any)=>x.id),[schoolId]);latencies.push(performance.now()-begin);}));
 latencies.sort((a,b)=>a-b);console.log('Local concurrent reads: 40; elapsed '+Math.round(performance.now()-started)+'ms; p95 '+Math.round(latencies[Math.ceil(latencies.length*.95)-1])+'ms (not production benchmark)');
 const cell=await pool.connect();try{process.env.EDUMORA_DEDICATED_TENANT_ID=a.tenantId;await assert.rejects(assertDedicatedCell(cell),/exactly the configured tenant/);}finally{delete process.env.EDUMORA_DEDICATED_TENANT_ID;cell.release();}
 const grant=await req('/saas/platform/addons',201,admin.token,{tenantId:a.tenantId,kind:'STUDENTS',quantity:10,reference:'test-contract',expiresAt:new Date(Date.now()+86400000).toISOString()});
 const addons=await req('/saas/addons',200,owner.token);assert(addons.some((v:any)=>v.id===grant.id));
 const student=await pool.query('SELECT "tenantId" FROM edumora.students');assert.equal(student.rows[0].tenantId,a.tenantId);
 const client=await pool.connect();
 try{
  await client.query('BEGIN');await client.query("SELECT set_config('edumora.tenant_id',$1,true)",[a.tenantId]);await client.query('SET LOCAL ROLE edumora_tenant_runtime');
  const r=await client.query('SELECT id FROM edumora.schools');assert.deepEqual(r.rows.map(x=>x.id),[a.schoolId]);
  const u=await client.query('SELECT email FROM edumora.users');assert.deepEqual(u.rows.map(x=>x.email),['alpha@example.org']);
  await client.query('SAVEPOINT addon_deny');await assert.rejects(client.query('UPDATE edumora."tenantAddons" SET quantity=9999'),/permission denied/);await client.query('ROLLBACK TO SAVEPOINT addon_deny');
  const update=await client.query('UPDATE edumora.schools SET name=$1 WHERE id=$2',['forbidden',b.schoolId]);assert.equal(update.rowCount,0);
  await assert.rejects(client.query('INSERT INTO edumora.students SELECT id||\'x\',$1,"schoolId","userId",nis||\'x\',nisn,"fullName",gender,"classroomId",status,"createdAt","_position" FROM edumora.students LIMIT 1',[b.tenantId]));
  await client.query('ROLLBACK');
 }finally{client.release();}
 const portability=spawnSync(process.execPath,['scripts/tenant-portability.ts',a.tenantId],{env:{...process.env,DATABASE_URL:runtimeUrl.toString()},encoding:'utf8'});assert.equal(portability.status,0,portability.stderr);assert(JSON.parse(portability.stdout.trim()).accountsDisabled);
 const work=spawnSync(process.execPath,['scripts/ops-worker.ts','--once'],{env:{...process.env,DATABASE_URL:runtimeUrl.toString()},encoding:'utf8'});assert.equal(work.status,0,work.stderr);
 const temp=await mkdtemp(join(tmpdir(),'edumora-relational-backup-'));const file=join(temp,'backup.enc');
 const destName='edumora_restore_rel_'+Date.now();const destUrl=new URL(process.env.DATABASE_URL!);destUrl.pathname='/'+destName;
 try{
  const env={...process.env,EDUMORA_BACKUP_KEY:randomBytes(32).toString('hex'),EDUMORA_CONFIRM_EMPTY_RESTORE:'true'};
  const backup=spawnSync(process.execPath,['scripts/staging-backup.ts','backup',file],{env,encoding:'utf8'});assert.equal(backup.status,0,backup.stderr);
  await pool.query('CREATE DATABASE '+destName);
  const restore=spawnSync(process.execPath,['scripts/staging-backup.ts','restore',file],{env:{...env,DATABASE_URL:destUrl.toString()},encoding:'utf8'});assert.equal(restore.status,0,restore.stderr);
  const dest=new Pool({connectionString:destUrl.toString()});try{assert.equal((await dest.query('SELECT count(*)::int AS n FROM edumora.students')).rows[0].n,1);assert.equal((await dest.query('SELECT count(*)::int AS n FROM edumora."persistedSessions"')).rows[0].n,0);}finally{await dest.end();}
 }finally{await pool.query('DROP DATABASE IF EXISTS '+destName);await rm(temp,{recursive:true,force:true});}
 // Simulate version 1 in this disposable integration database and verify only additive upgrade.
 const migration=await pool.connect();try{
  await migration.query('BEGIN');await migration.query('DROP TABLE edumora."mediaAssets", edumora."privacyRequests", edumora."domainClaims", edumora."schoolEvents", edumora."eventRegistrations", edumora."tenantAddons", edumora."aiUsageEntries", edumora."knowledgeChunks", edumora."ssoBindings", edumora."workspacePreferences", edumora."canteenPayments", edumora."calendarExceptions", edumora."platformFeatureFlags", edumora."platformAnnouncements", edumora."platformCoupons", edumora."tenantSsoConfigs", edumora."platformSettings"');await migration.query('UPDATE edumora.schema_version SET version=1');await createRelationalSchema(migration);await migration.query('COMMIT');
  assert.equal((await pool.query('SELECT version FROM edumora.schema_version')).rows[0].version,14);assert.equal((await pool.query('SELECT count(*)::int AS n FROM edumora.students')).rows[0].n,1);
 }finally{migration.release();}
 console.log('Operations worker and relational encrypted backup/restore passed.');
 console.log('Relational storage, onboarding, scoped API, and direct RLS checks passed ('+Object.keys(schema).length+' domain tables).');
}catch(e){console.error(e);process.exitCode=1;}finally{server.close();await pool.end();process.exit(process.exitCode||0);}

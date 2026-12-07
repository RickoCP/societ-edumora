import assert from 'node:assert/strict';
import {once} from 'node:events';
import {Pool} from 'pg';
import {randomBytes} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {encryptBackup,decryptBackup} from '../scripts/staging-backup.ts';
import express from 'express';
import {apiRouter} from '../src/server/api.ts';
import {initializeStorage} from '../src/server/persistence.ts';
if(!process.env.DATABASE_URL)throw new Error('DATABASE_URL required');
let server:any;
async function start(){
 const app=express();app.use(express.json());app.use('/api/v1',await initializeStorage(),apiRouter);
 server=app.listen(0,'127.0.0.1');await once(server,'listening');
 return 'http://127.0.0.1:'+server.address().port+'/api/v1';
}
async function close(){server.close();await once(server,'close');}
async function req(base:string,path:string,token?:string,body?:unknown){
 const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,body:await r.json()};
}
try{
 let base=await start();
 const auth=await req(base,'/auth/login',undefined,{email:process.env.EDUMORA_ADMIN_EMAIL,password:process.env.EDUMORA_ADMIN_PASSWORD});assert.equal(auth.status,200);
 const token=auth.body.data.token;
 const slug='test-'+Date.now();
 const provision=await req(base,'/saas/platform/provision',token,{tenantName:'Test tenant',slug,name:'Test administrator',email:slug+'@example.org',password:'ci-testing-strong-password',school:{name:'Test School',npsn:'abc-123',level:'SD'}});assert.equal(provision.status,201);
 await close();base=await start();
 const overview=await req(base,'/saas/platform/overview',token);assert.equal(overview.status,200);assert(overview.body.data.tenants.some((t:any)=>t.slug===slug));
 const schoolAuth=await req(base,'/auth/login',undefined,{email:slug+'@example.org',password:'ci-testing-strong-password'});assert.equal(schoolAuth.status,200);
 const attempts=await Promise.all([1,2].map(i=>req(base,'/saas/schools',schoolAuth.body.data.token,{name:'Second School '+i,npsn:'npsn-'+i,level:'SD'})));
 assert(attempts.every(a=>a.status===409));console.log('PostgreSQL bridge restart/session/quota checks passed.');
 await close();
 const secret=randomBytes(32);const secure=encryptBackup({tenants:[],users:[],memberships:[],schools:[],plans:[],subscriptions:[],persistedSessions:[]},secret);
 assert.deepEqual(decryptBackup(secure,secret).tenants,[]);assert.throws(()=>decryptBackup(secure,randomBytes(32)));
 const corrupt=Buffer.from(secure);corrupt[corrupt.length-1]^=1;assert.throws(()=>decryptBackup(corrupt,secret));
 const temp=await mkdtemp(join(tmpdir(),'edumora-backup-'));const file=join(temp,'state.enc');
 const dbName='edumora_restore_'+Date.now();const sourceUrl=process.env.DATABASE_URL!;
 const pool=new Pool({connectionString:sourceUrl});
 try{
  const env={...process.env,EDUMORA_BACKUP_KEY:secret.toString('hex'),EDUMORA_CONFIRM_EMPTY_RESTORE:'true'};
  const run=(mode:string,url:string)=>spawnSync(process.execPath,['scripts/staging-backup.ts',mode,file],{env:{...env,DATABASE_URL:url},encoding:'utf8'});
  const backup=run('backup',sourceUrl);assert.equal(backup.status,0,backup.stderr);
  assert.notEqual(run('backup',sourceUrl).status,0);assert.notEqual(run('restore',sourceUrl).status,0);
  await pool.query('CREATE DATABASE '+dbName);
  const dest=new URL(sourceUrl);dest.pathname='/'+dbName;
  const restored=run('restore',dest.toString());assert.equal(restored.status,0,restored.stderr);
  const destPool=new Pool({connectionString:dest.toString()});try{
   const row=await destPool.query('SELECT payload FROM edumora_state WHERE id=1');
   assert(row.rows[0].payload.tenants.some((t:any)=>t.slug===slug));assert.deepEqual(row.rows[0].payload.persistedSessions,[]);
  }finally{await destPool.end();}
  console.log('Encrypted backup and empty-database restore checks passed.');
 }finally{await pool.query('DROP DATABASE IF EXISTS '+dbName);await pool.end();await rm(temp,{recursive:true,force:true});}
 // Pool connections can keep node alive; terminate after all test assertions.
 process.exit(0);
}catch(err){console.error(err);process.exit(1);}

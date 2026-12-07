import assert from 'node:assert/strict';
import {once} from 'node:events';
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
 // Pool connections can keep node alive; terminate after all test assertions.
 process.exit(0);
}catch(err){console.error(err);process.exit(1);}

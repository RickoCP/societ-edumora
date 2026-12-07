import assert from 'node:assert/strict';
import {once} from 'node:events';
import express from 'express';
import {db} from '../src/server/db.ts';
import {apiRouter} from '../src/server/api.ts';
const app=express();app.use(express.json());app.use('/api/v1',apiRouter);const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+(server.address() as any).port+'/api/v1';
async function req(path:string,status:number,body?:unknown,token?:string,method?:string){
 const r=await fetch(base+path,{method:method||(body===undefined?'GET':'POST'),headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});assert.equal(r.status,status,path);return (await r.json()).data;
}
try{
 const tenant=async(n:string)=>req('/saas/register',201,{tenantName:'Tenant '+n,slug:'gov-'+n,name:'Owner '+n,email:n+'@gov.example.org',password:'test-password-123',school:{name:'School '+n,npsn:'123456',level:'SD'}});
 const a=await tenant('alpha'),b=await tenant('bravo');
 const login=async(n:string)=>req('/auth/login',200,{email:n+'@gov.example.org',password:'test-password-123'});
 const at=(await login('alpha')).token,bt=(await login('bravo')).token;
 const record=await req('/saas/privacy',201,{kind:'ACCESS',description:'Request own student information'},at);
 assert.equal((await req('/saas/privacy',200,undefined,bt)).length,0);
 await req('/saas/privacy/'+record.id,404,{status:'RESOLVED',decision:'Review complete'},bt,'PATCH');
 await req('/saas/privacy/'+record.id,200,{status:'IN_REVIEW',decision:'Identity verified'},at,'PATCH');
 await req('/saas/privacy/'+record.id,200,{status:'RESOLVED',decision:'Data delivered securely'},at,'PATCH');
 const exported=await req('/saas/privacy/'+record.id+'/export',200,undefined,at);assert.equal(exported.account.email,'alpha@gov.example.org');assert(!('passwordHash' in exported.account));
 await req('/saas/privacy/'+record.id+'/export',404,undefined,bt);
 await req('/saas/privacy/'+record.id,400,{status:'IN_REVIEW',decision:'Reopen denied'},at,'PATCH');
 await req('/saas/domains',403,{schoolId:b.schoolId,domain:'school.example.org'},at);
 await req('/saas/domains',400,{schoolId:a.schoolId,domain:'http://localhost'},at);
 const domain=await req('/saas/domains',201,{schoolId:a.schoolId,domain:'school.example.org'},at);assert(domain.challenge.startsWith('edumora-verification='));
 await req('/saas/domains',409,{schoolId:b.schoolId,domain:'school.example.org'},bt);
 assert.equal((await req('/saas/domains',200,undefined,bt)).length,0);
 await req('/public/domain/'+domain.domain,404);
 // A verified claim must also have a published website. DNS itself is not simulated here.
 db.domainClaims.find(d=>d.id===domain.id)!.status='VERIFIED';
 await req('/public/domain/'+domain.domain,404);
 await req('/saas/domains/'+domain.id+'/verify',404,{},bt);
 console.log('Privacy workflow and custom-domain claim isolation checks passed; external DNS not tested.');
}finally{server.close();await once(server,'close');}

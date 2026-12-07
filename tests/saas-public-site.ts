import assert from 'node:assert/strict';
import {once} from 'node:events';
import express from 'express';
import {apiRouter} from '../src/server/api.ts';
import {db} from '../src/server/db.ts';
const app=express();app.use(express.json());app.use('/api/v1',apiRouter);
const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+(server.address() as any).port+'/api/v1';
async function req(path:string,status:number,body?:unknown,token?:string){
 const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});assert.equal(r.status,status,path);return r.headers.get('content-type')?.includes('text/html')?await r.text():(await r.json()).data;
}
try{
 const signup=await req('/saas/register',201,{tenantName:'Public Test',slug:'public-test',name:'Owner Test',email:'public@example.org',password:'test-password-123',school:{name:'Public School',npsn:'123456',level:'SD'}});
 const auth=await req('/auth/login',200,{email:'public@example.org',password:'test-password-123'});
 const path='/public/sites/public-test/'+signup.schoolId;
 await req(path,404);
 const school='/schools/'+signup.schoolId;
 await req(school+'/website',200,{heroTitle:'<script>alert(1)</script>',isPublished:true},auth.token);
 const html=await req(path,200);assert(!html.includes('<script>'));assert(html.includes('&lt;script&gt;'));
 await req(school+'/admissions/periods',403,{title:'PPDB',academicYear:'2026/2027',startDate:'2020-01-01',endDate:'2099-01-01',quota:1,isOpen:true},auth.token);
 const plan=db.plans.find(p=>p.code==='BASIC')!;plan.modules.push('M15');
 const period=await req(school+'/admissions/periods',201,{title:'PPDB',academicYear:'2026/2027',startDate:'2020-01-01',endDate:'2099-01-01',quota:1,isOpen:true},auth.token);
 const body={periodId:period.id,candidateName:'Student Test',candidateNisn:'1234567890',guardianName:'Guardian Test',guardianPhone:'08123456789',chosenLevel:'SD',consent:true};
 await req(path+'/admissions',400,{...body,consent:false});const r=await req(path+'/admissions',201,body);assert(r.registrationNumber);assert(!r.guardianPhone);await req(path+'/admissions',409,{...body,candidateNisn:'1234567891'});
 const row=db.admissionApplications.find(a=>a.registrationNumber===r.registrationNumber)!;
 await req(school+'/admissions/applications/'+row.id+'/status',400,{status:'ACCEPTED'},auth.token);
 await req(school+'/admissions/applications/'+row.id+'/status',200,{status:'VERIFIED'},auth.token);
 await req(school+'/admissions/applications/'+row.id+'/status',200,{status:'ACCEPTED'},auth.token);
 await req(school+'/website',200,{isPublished:false},auth.token);await req(path,404);
 console.log('Public website publication, HTML escaping, entitlement, admissions consent/quota and status tests passed.');
}finally{server.close();await once(server,'close');}

import assert from 'node:assert/strict';
import {once} from 'node:events';
import express from 'express';
import {apiRouter} from '../src/server/api.ts';
import {db} from '../src/server/db.ts';
const app=express();app.use(express.json());app.use('/api/v1',apiRouter);const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+(server.address() as any).port+'/api/v1';
async function req(path:string,status:number,body?:unknown,token?:string,method?:string){
 const r=await fetch(base+path,{method:method||(body===undefined?'GET':'POST'),headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});assert.equal(r.status,status,path);return (await r.json()).data;
}
try{
 const login=async(email:string)=>(await req('/auth/login',200,{email,password:'password123'})).token;
 const admin=await login('kepala.sd@yayasannusantara.org'),parent=await login('ortu.sarah@gmail.com'),student=await login('kenji@siswa.yayasannusantara.org');
 const path='/schools/sch_sd_nusantara/events';
 const data={title:'Science Club',description:'School STEM',kind:'EXTRACURRICULAR',startAt:new Date(Date.now()+86400000).toISOString(),endAt:new Date(Date.now()+172800000).toISOString(),capacity:1,requiresGuardianConsent:true};
 await req(path,403,data,parent);
 const ev=await req(path,201,data,admin);
 const from=new Date(Date.now()-86400000).toISOString().slice(0,10),to=new Date(Date.now()+3*86400000).toISOString().slice(0,10);
 const calendar=await req(path+'/calendar?from='+from+'&to='+to,200,undefined,parent);assert(calendar.some((x:any)=>x.id===ev.id));
 const ics=await fetch(base+path+'/calendar?from='+from+'&to='+to+'&format=ics',{headers:{Authorization:'Bearer '+parent}});assert.equal(ics.status,200);assert((await ics.text()).includes('SUMMARY:Science Club'));
 await req(path+'/'+ev.id+'/schedule',200,{startAt:data.startAt,endAt:data.endAt},admin,'PATCH');
 await req(path+'/'+ev.id+'/register',403,{studentId:'std_001',consent:true},student);
 await req(path+'/'+ev.id+'/register',403,{studentId:'std_001',consent:false},parent);
 const registration=await req(path+'/'+ev.id+'/register',201,{studentId:'std_001',consent:true},parent);
 await req(path+'/'+ev.id+'/schedule',409,{startAt:data.startAt,endAt:data.endAt},admin,'PATCH');
 await req(path+'/'+ev.id+'/register',409,{studentId:'std_001',consent:true},parent);
 await req(path+'/'+ev.id+'/registrations/'+registration.id,403,{status:'ATTENDED'},parent,'PATCH');
 await req(path+'/'+ev.id+'/registrations/'+registration.id,409,{status:'ATTENDED'},admin,'PATCH');
 const view=await req(path,200,undefined,parent);assert(view.registrations.every((r:any)=>r.studentId==='std_001'));
 await req(path+'/'+ev.id+'/registrations/'+registration.id,200,{status:'CANCELLED'},parent,'PATCH');
 const next=await req(path+'/'+ev.id+'/register',201,{studentId:'std_001',consent:true},parent);
 db.schoolEvents.find(e=>e.id===ev.id)!.startAt=new Date(Date.now()-1000).toISOString();
 await req(path+'/'+ev.id+'/registrations/'+next.id,200,{status:'ATTENDED'},admin,'PATCH');
 assert.equal(db.eventRegistrations.find(r=>r.id===next.id)!.status,'ATTENDED');
 await req(path+'/'+ev.id+'/status',200,{status:'CANCELLED'},admin,'PATCH');assert.equal(db.eventRegistrations[0].status,'CANCELLED');
 console.log('M25 events: admin role, guardian consent, duplicate prevention and cancellation passed.');
}finally{server.close();await once(server,'close');}

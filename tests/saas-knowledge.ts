import assert from 'node:assert/strict';
import {once} from 'node:events';
import express from 'express';
import {apiRouter} from '../src/server/api.ts';
import {db} from '../src/server/db.ts';
import {resolveAuthContext} from '../src/server/auth.ts';
import {retrieveKnowledge} from '../src/server/knowledge.ts';
const app=express();app.use(express.json());app.use('/api/v1',apiRouter);const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+(server.address() as any).port+'/api/v1';
async function req(path:string,status:number,body?:unknown,token?:string){
 const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});const j=await r.json();assert.equal(r.status,status,path+JSON.stringify(j));return j.data;
}
try{
 const admin=(await req('/auth/login',200,{email:'kepala.sd@yayasannusantara.org',password:'password123'})).token;
 const a=resolveAuthContext(admin)!;
 const path='/schools/sch_sd_nusantara/knowledge/documents';
 const row=await req(path,201,{title:'STEM robotic curriculum',category:'CURRICULUM_GUIDE',content:'Robotic curriculum design for basic programming and practical tests.',accessRole:'MANAGEMENT_ONLY'},admin);
 const results=retrieveKnowledge(a,'robotic curriculum');assert(results.some(r=>r.id===row.id));
 const teacher={...a,role:'TEACHER'};assert(!retrieveKnowledge(teacher,'robotic curriculum').some(r=>r.id===row.id));
 assert(!retrieveKnowledge({...a,tenantId:'wrong-tenant'},'robotic curriculum').length);
 assert(!retrieveKnowledge({...a,schoolId:'wrong-school'},'robotic curriculum').length);
 await req('/ai/generate-pedagogical-advice',400,{prompt:{injection:'wrong type'}},admin);
 await req('/ai/generate-pedagogical-advice',403,{prompt:'robotic curriculum',schoolId:'wrong-school'},admin);
 const previous=process.env.GEMINI_API_KEY;delete process.env.GEMINI_API_KEY;
 const response=await req('/ai/generate-pedagogical-advice',200,{prompt:'robotic curriculum'},admin);assert.equal(response.sourceMode,'DEMO_TEMPLATE');assert(response.sources.some((r:any)=>r.id===row.id));
 if(previous)process.env.GEMINI_API_KEY=previous;
 console.log('Knowledge upload, retrieval, RBAC, tenant isolation and AI demo labeling passed.');
}finally{server.close();await once(server,'close');}

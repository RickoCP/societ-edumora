import assert from 'node:assert/strict';
import {once} from 'node:events';
import express from 'express';
import {apiRouter} from '../src/server/api.ts';
import {db} from '../src/server/db.ts';
import {orphanCandidates,purgeExpiredMedia} from '../src/server/media.ts';
import {recordAiUsage,monthlyAiUsage} from '../src/server/ai-usage.ts';
const app=express();app.use(express.json());app.use('/api/v1',apiRouter);const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+(server.address() as any).port+'/api/v1';
async function req(path:string,status:number,body?:unknown,token?:string,method?:string){
 const r=await fetch(base+path,{method:method||(body===undefined?'GET':'POST'),headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});assert.equal(r.status,status,path);return (await r.json()).data;
}
try{
 const login=async(email:string)=>(await req('/auth/login',200,{email,password:'password123'})).token;
 const platform=await login('superadmin@edumora.com'),owner=await login('ketua@yayasannusantara.org'),admin=await login('kepala.sd@yayasannusantara.org');
 const info=await req('/saas/me',200,undefined,owner);
 const input={tenantId:info.tenant.id,kind:'AI_REQUESTS',quantity:100,reference:'synthetic-order-001',expiresAt:new Date(Date.now()+86400000).toISOString()};
 await req('/saas/platform/addons',403,input,owner);
 const grant=await req('/saas/platform/addons',201,input,platform);
 await req('/saas/platform/addons',409,input,platform);
 assert.equal((await req('/saas/me',200,undefined,owner)).plan.aiMonthly,info.plan.aiMonthly+100);
 await req('/saas/platform/addons/'+grant.id+'/revoke',200,{},platform);
 assert.equal((await req('/saas/me',200,undefined,owner)).plan.aiMonthly,info.plan.aiMonthly);
 const school='sch_sd_nusantara',sha='a'.repeat(64),objectKey='tenant/'+info.tenant.id+'/school/'+school+'/'+sha;
 db.mediaAssets.push({id:'synthetic-media',tenantId:info.tenant.id,schoolId:school,objectKey,name:'fixture.pdf',contentType:'application/pdf',size:100,sha256:sha,createdBy:'synthetic-user',createdAt:new Date().toISOString()});
 const path='/schools/'+school+'/media/synthetic-media';
 const archived=await req(path+'/archive',200,{},admin);assert(Date.parse(archived.purgeAfter)-Date.now()>29*86400000);
 await req(path,404,undefined,admin);
 await req(path+'/restore',200,{},admin);assert(!db.mediaAssets.find(f=>f.id==='synthetic-media')?.deletedAt);
 assert.equal(orphanCandidates([{Key:objectKey,LastModified:new Date(Date.now()-8*86400000)}],new Set([objectKey])).length,0);
 assert.equal(orphanCandidates([{Key:objectKey,LastModified:new Date(Date.now()-8*86400000)}],new Set()).length,1);
 process.env.EDUMORA_MEDIA_PURGE='false';assert.equal(await purgeExpiredMedia(),false);
 process.env.EDUMORA_AI_INPUT_USD_PER_MILLION='1';process.env.EDUMORA_AI_OUTPUT_USD_PER_MILLION='2';
 const row=recordAiUsage(info.tenant.id,'fixture-model','SUCCESS',1000,{promptTokenCount:100,totalTokenCount:150});
 assert.equal(row.estimatedCostMicros,200);assert.equal(row.usageKnown,true);
 const unknown=recordAiUsage(info.tenant.id,'fixture-model','FAILED',1000);assert.equal(unknown.usageKnown,false);assert.equal(unknown.totalTokens,1000);assert.equal(unknown.estimatedCostMicros,undefined);
 const usage=monthlyAiUsage(info.tenant.id,row.month);assert.equal(usage.budgetedTokens,1150);assert.equal(usage.measuredTokens,150);assert.equal(usage.unknownUsage,1);
 const endpoint=await req('/saas/ai-usage',200,undefined,owner);assert.equal(endpoint.estimatedCostMicros,200);
 console.log('Add-on entitlement/revoke, media retention/restore/orphan dry-run, measured/unknown AI usage passed.');
}finally{server.close();await once(server,'close');}

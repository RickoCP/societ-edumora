import assert from 'node:assert/strict';
import {once} from 'node:events';
import express from 'express';
import {schoolModulePolicy} from '../src/server/scope.ts';
import {defaultPlans} from '../src/server/saas-model.ts';
import {apiRouter} from '../src/server/api.ts';
const app=express();app.use(express.json());app.use('/api/v1',apiRouter);const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+(server.address() as any).port+'/api/v1';
async function call(path:string,method='GET',body?:unknown,token?:string){
 return fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
}
try{
 const auth=await call('/auth/login','POST',{email:'kepala.sd@yayasannusantara.org',password:'password123'});
 assert.equal(auth.status,200);const token=(await auth.json()).data.token;
 const created=await call('/saas/register','POST',{tenantName:'Route Isolation Test School',slug:'route-isolation-test',name:'Isolated Owner',email:'isolated@route.example.org',password:'route-test-strong-password',school:{name:'Isolated School',npsn:'88123456',level:'SD'}});
 assert.equal(created.status,201);const {schoolId}= (await created.json()).data;
 const isolatedAuth=await call('/auth/login','POST',{email:'isolated@route.example.org',password:'route-test-strong-password'});assert.equal(isolatedAuth.status,200);const isolatedToken=(await isolatedAuth.json()).data.token;let planDenied=0;
 const routes=(apiRouter as any).stack.flatMap((layer:any)=>{const r=layer.route;return r&&typeof r.path==='string'&&r.path.startsWith('/schools/:schoolId/')?Object.keys(r.methods).map(method=>({path:r.path,method:method.toUpperCase()})):[];});
 assert(routes.length>70,'Unexpected route inventory');
 for(const {path,method} of routes){
  const target=path.replace(':schoolId',schoolId).replace(/:[A-Za-z0-9_]+/g,'unknown-object');
  const body=['POST','PUT','PATCH','DELETE'].includes(method)?{}:undefined;
  const unauth=await call(target,method,body);assert.equal(unauth.status,401,'Unauthenticated '+method+' '+path);await unauth.text();
  const segment=path.split('/')[3],module=schoolModulePolicy[segment];
  if(segment!=='data-tools'){
   assert(module,'Unmapped route '+path);
   if(!defaultPlans[0].modules.includes(module)){const locked=await call(target,method,body,isolatedToken);assert.equal(locked.status,403,method+' '+path);assert.equal((await locked.json()).error.code,'PLAN_REQUIRED',method+' '+path);planDenied++;}
  }
  const cross=await call(target,method,body,token);assert.equal(cross.status,403,'Cross-tenant '+method+' '+path);await cross.text();
 }
 // Verify data-tools enforces per-dataset module entitlements for BASIC plan.
 const lockedExport=await call('/schools/'+schoolId+'/data-tools/export/knowledgeDocuments','GET',undefined,isolatedToken);assert.equal(lockedExport.status,403,'BASIC plan data-tools export knowledgeDocuments');await lockedExport.text();planDenied++;
 const lockedBulk=await call('/schools/'+schoolId+'/data-tools/bulk/canteenItems','POST',{ids:['x'],action:'HIDE'},isolatedToken);assert.equal(lockedBulk.status,403,'BASIC plan data-tools bulk canteenItems');await lockedBulk.text();planDenied++;
 console.log('BASIC plan denied '+planDenied+' unavailable route actions.');
 console.log('Route-wide security: '+routes.length+' school endpoint/method combinations rejected unauthenticated and foreign-tenant requests ('+(routes.length*2)+' assertions).');
}finally{server.close();await once(server,'close');}

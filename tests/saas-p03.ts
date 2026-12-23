import assert from 'node:assert/strict';
import {once} from 'node:events';
import {generateKeyPairSync,sign} from 'node:crypto';
import express from 'express';
import {apiRouter} from '../src/server/api.ts';
import {db} from '../src/server/db.ts';
import {resolveAuthContext,sessionStore} from '../src/server/auth.ts';
import {applyProviderStatus,addonCatalog} from '../src/server/saas.ts';
import {replaceChunks,retrieveSemantic,chunkDocument,vectorDimension} from '../src/server/vector.ts';
import {deliverNotification} from '../src/server/notifications.ts';
import {prepareTenantRehearsal} from '../scripts/tenant-portability.ts';
import {verifySsoToken,ssoConfig} from '../src/server/enterprise-sso.ts';
import type {SaaSInvoice} from '../src/server/saas-model.ts';
const app=express();app.use(express.json());app.use('/api/v1',apiRouter);const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+(server.address() as any).port+'/api/v1';
async function req(path:string,status:number,body?:unknown,token?:string,method?:string){
 const r=await fetch(base+path,{method:method||(body===undefined?'GET':'POST'),headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});const j=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(j));return j.data;
}
try{
 const login=async(email:string)=>(await req('/auth/login',200,{email,password:'password123'})).token;
 const owner=await login('ketua@yayasannusantara.org'),teacher=await login('guru.budi@yayasannusantara.org'),admin=await login('kepala.sd@yayasannusantara.org'),student=await login('kenji@siswa.yayasannusantara.org');
 const a=resolveAuthContext(admin)!,t=resolveAuthContext(teacher)!,school=a.schoolId!,tenant=db.tenants.find(x=>x.id===a.tenantId)!;
 const scope='/schools/'+school;
 const parent=await login('ortu.sarah@gmail.com');let roleDenied=0;
 const routes=(apiRouter as any).stack.flatMap((l:any)=>l.route&&typeof l.route.path==='string'&&l.route.path.startsWith('/schools/:schoolId/')?Object.keys(l.route.methods).map(m=>({path:l.route.path as string,method:m.toUpperCase()})):[]);
 for(const role of [{name:'teacher',token:teacher},{name:'student',token:student},{name:'parent',token:parent}]){
  for(const {path,method} of routes){
   const segment=path.split('/')[3];
   const inbox=segment==='workspace'&&/\/workspace\/inbox$/.test(path)&&['GET','PATCH'].includes(method);
   const wellbeingReport=segment==='wellbeing'&&method==='POST'&&/\/wellbeing\/report$/.test(path);
   const moveScoped=segment==='transport'&&/^\/schools\/[^/]+\/transport\/move(?:\/|$)/.test(path)&&['teacher','parent'].includes(role.name)&&((method==='GET'&&path==='/schools/:schoolId/transport/move')||(role.name==='teacher'&&method==='GET'&&path.endsWith('/signage'))||(role.name==='teacher'&&method==='POST'&&(path.endsWith('/pickups/:id/action')||path.endsWith('/offline-sync')||path.endsWith('/ai/assistant')))||(role.name==='parent'&&method==='POST'&&/\/pickups(?:\/:id\/(arrival-request|code|action))?$/.test(path))||(role.name==='parent'&&method==='GET'&&path.endsWith('/billing'))||(role.name==='parent'&&method==='POST'&&/\/billing\/(checkout|payments\/:id\/reconcile)$/.test(path)));
   const allowed=inbox||wellbeingReport||moveScoped||(role.name==='teacher'?(method==='GET'&&['overview','subjects','classrooms','timetables','announcements','events','lms','students','attendance','assessments','grades','report-cards','cbt','adaptive','pbl'].includes(segment))||(method==='POST'&&['attendance','assessments','grades','lms','adaptive','pbl'].includes(segment))||(method==='PATCH'&&['adaptive','pbl'].includes(segment))||(segment==='report-cards'&&method==='POST'&&/\/report-cards$/.test(path))||(segment==='cbt'&&((method==='POST'&&/\/cbt\/(questions|exams)$/.test(path))||(method==='PATCH'&&/\/cbt\/exams\/:id$/.test(path)))):
     (method==='GET'&&['students','invoices','report-cards','events','announcements',...(role.name==='student'?['lms','timetables','cbt']:['parent-conferences'])].includes(segment))||(segment==='events'&&(path.endsWith('/register')||path.includes('/registrations/')))||(role.name==='parent'&&segment==='parent-conferences'&&method==='POST'&&/\/book$/.test(path))||(role.name==='student'&&segment==='lms'&&method==='POST'&&/\/submit$/.test(path))||(role.name==='student'&&segment==='cbt'&&/\/(start|save|submit)$/.test(path))||(role.name==='student'&&segment==='library'&&method==='GET'&&/\/library\/(books|my-loans)$/.test(path))||(role.name==='student'&&segment==='canteen'&&(method==='GET'&&/\/canteen\/(items|me|payment-config|payments)$/.test(path)||method==='POST'&&/\/canteen\/(order|checkout|payments\/:paymentId\/reconcile)$/.test(path))));
   if(allowed)continue;
   const target=path.replace(':schoolId',school).replace(/:[A-Za-z0-9_]+/g,'invalid-object');const r=await fetch(base+target,{method,headers:{Authorization:'Bearer '+role.token,'Content-Type':'application/json'},...(method!=='GET'?{body:'{}'}:{})});const moveHidesId=/^\/schools\/:schoolId\/transport\/move\/((pickups|trips)\/:id\/(arrival-request|code|action|location)|billing\/payments\/:id\/reconcile|devices\/:id(\/(rotate|revoke))?)$/.test(path);if(moveHidesId)assert.ok([403,404].includes(r.status),role.name+' '+method+' '+path+' got '+r.status);else assert.equal(r.status,403,role.name+' '+method+' '+path);roleDenied++;
  }
 }
 console.log('Role matrix denied '+roleDenied+' unauthorized school actions (teacher, student, parent).');
 const ent=await req('/saas/entitlements',200,undefined,owner);assert.equal(ent.modules.length,50);
 assert((await req('/saas/onboarding',200,undefined,owner)).length>0);
 await req(scope+'/classrooms?limit=0',400,undefined,teacher);
 const extra={...db.classrooms.find(c=>c.schoolId===school)!,id:'unassigned-test-class',name:'Unassigned',homeroomTeacherId:null};db.classrooms.push(extra);
 assert(!(await req(scope+'/classrooms',200,undefined,teacher)).some((x:any)=>x.id===extra.id));
 assert.equal((await req(scope+'/classrooms?limit=1&offset=0',200,undefined,admin)).length,1);
 await req(scope+'/attendance/records',400,{status:'HADIR'},admin);
 await req(scope+'/attendance/offline-batch',403,{items:[]},student);
 const existing=db.attendanceRecords.find(r=>r.schoolId===school)!;
 const session=db.attendanceSessions.find(s=>s.id===existing.sessionId)!;
 session.isClosed=false;session.createdAt=new Date().toISOString();
 const item={sessionId:existing.sessionId,studentId:existing.studentId,status:existing.status};
 const batch=await req(scope+'/attendance/offline-batch',200,{items:[item]},admin);assert.equal(batch[0].result,'ALREADY_RECORDED');
 assert.equal((await req(scope+'/attendance/offline-batch',200,{items:[{...item,status:item.status==='HADIR'?'ALFA':'HADIR'}]},admin))[0].result,'CONFLICT');
 assert.equal((await req(scope+'/attendance/offline-batch',200,{items:[{...item,studentId:'foreign'}]},admin))[0].result,'REJECTED');
 // Payment add-on: settlement replay cannot duplicate entitlement; refund only revokes the add-on.
 process.env.EDUMORA_ADDON_AI_REQUESTS_IDR='1500';assert.deepEqual(addonCatalog().find(x=>x.kind==='AI_REQUESTS'),{kind:'AI_REQUESTS',unitPrice:1500,durationDays:30});
 const invoice:SaaSInvoice={id:'test-addon-invoice',tenantId:tenant.id,plan:tenant.tier,amount:15000,status:'PENDING',createdAt:new Date().toISOString(),addonKind:'AI_REQUESTS',addonQuantity:10,addonDays:30};
 const before=tenant.status;applyProviderStatus(invoice,{transaction_status:'settlement'});applyProviderStatus(invoice,{transaction_status:'settlement'});
 assert.equal(invoice.status,'PAID');assert.equal(db.tenantAddons.filter(x=>x.reference==='payment:'+invoice.id).length,1);
 applyProviderStatus(invoice,{transaction_status:'chargeback'});assert.equal(invoice.status,'REVIEW');assert(db.tenantAddons.find(x=>x.reference==='payment:'+invoice.id)?.revokedAt);assert.equal(tenant.status,before);
 applyProviderStatus(invoice,{transaction_status:'settlement'});assert.equal(invoice.status,'REVIEW');
 // Semantic retrieval excludes management documents from teachers, stale content and other tenants.
 const row=await req(scope+'/knowledge/documents',201,{title:'Semantic fixture',category:'SOP',content:'Synthetic policy on school library resources only.',accessRole:'MANAGEMENT_ONLY'},admin);
 const document=db.knowledgeDocuments.find(d=>d.id===row.id)!;const vec=Array.from({length:vectorDimension},(_,i)=>i===0?1:0);
 replaceChunks(document,'fixture-model',chunkDocument(document.content),[vec]);assert((await retrieveSemantic(a,school,'fixture-model',vec)).some(x=>x.id===row.id));
 assert(!(await retrieveSemantic(t,school,'fixture-model',vec)).some(x=>x.id===row.id));assert(!(await retrieveSemantic({...a,tenantId:'foreign'},school,'fixture-model',vec)).length);
 document.content+=' Changed.';assert(!(await retrieveSemantic(a,school,'fixture-model',vec)).some(x=>x.id===row.id));
 // Gateway delivery requires a scoped membership, retries and carries idempotency key.
 process.env.EDUMORA_EMAIL_DELIVERY_URL='https://gateway.example.org/delivery';process.env.EDUMORA_EMAIL_DELIVERY_SECRET='synthetic-delivery-secret-1234567890';
 const job={id:'notification-fixture',tenantId:tenant.id,schoolId:school,channel:'EMAIL' as const,recipientName:'Member',recipientTarget:t.user.id,message:'Synthetic test',status:'QUEUED' as const,sentAt:'',deliveryMode:'GATEWAY' as const};
 let sent=0;await deliverNotification(job,Date.now(),async(_url,opts)=>{assert.equal((opts?.headers as any)['Idempotency-Key'],job.id);sent++;return new Response('',{status:200});});assert.equal(sent,1);assert.equal(job.status,'SENT');
 await deliverNotification(job,Date.now(),async()=>{throw Error('duplicate');});assert.equal(sent,1);
 // Enterprise SSO uses signed nonce, explicitly linked account, membership + local MFA.
 const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});process.env.EDUMORA_SSO_ISSUER='https://idp.example.org';process.env.EDUMORA_SSO_CLIENT_ID='edumora-test';process.env.EDUMORA_SSO_PUBLIC_KEY=publicKey.export({type:'spki',format:'pem'}).toString();
 tenant.tier='ENTERPRISE';a.user.emailVerifiedAt=new Date().toISOString();
 const jwt=(nonce:string,extra:Record<string,unknown>={})=>{const now=Math.floor(Date.now()/1000);const enc=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString('base64url');const body=enc({alg:'RS256',typ:'JWT'})+'.'+enc({iss:process.env.EDUMORA_SSO_ISSUER,aud:process.env.EDUMORA_SSO_CLIENT_ID,iat:now,exp:now+300,nonce,sub:'fixture-subject',email:a.user.email,email_verified:true,...extra});return body+'.'+sign('RSA-SHA256',Buffer.from(body),privateKey).toString('base64url');};
 let nonce=(await req('/auth/sso/challenge',200,{tenantId:tenant.id})).nonce;assert(!verifySsoToken(jwt(nonce,{aud:'wrong'}),nonce,ssoConfig()!));
 await req('/auth/sso/link',201,{tenantId:tenant.id,nonce,idToken:jwt(nonce),password:'password123'},admin);
 nonce=(await req('/auth/sso/challenge',200,{tenantId:tenant.id})).nonce;const sso=await req('/auth/sso/login',200,{tenantId:tenant.id,nonce,idToken:jwt(nonce)});
 await req('/auth/sso/login',401,{tenantId:tenant.id,nonce,idToken:jwt(nonce)});
 assert(!sessionStore.switchContext(sso.token,'foreign',null,'YAYASAN_ADMIN'));assert.equal(resolveAuthContext(sso.token)?.tenantId,tenant.id);
 const rehearsal=prepareTenantRehearsal(Object.fromEntries(Object.entries(db).filter(([,v])=>Array.isArray(v))) as any,tenant.id);
 assert(rehearsal.tenants.every(x=>x.id===tenant.id&&x.status==='SUSPENDED'));assert(rehearsal.users.every(x=>!x.isActive&&x.passwordHash==='REAUTH_REQUIRED'));assert(!rehearsal.persistedSessions.length&&!rehearsal.ssoBindings.length);assert(rehearsal.students.every(x=>x.tenantId===tenant.id));
 // School deletion request cannot be marked complete without fulfilling data policy.
 const deletion=await req('/saas/privacy',201,{kind:'DELETE',description:'Synthetic deletion request'},teacher);
 await req('/saas/privacy/'+deletion.id,409,{status:'RESOLVED',decision:'Not fulfilled'},owner,'PATCH');
 await req('/saas/privacy/'+deletion.id,200,{status:'IN_REVIEW',decision:'Verified request'},owner,'PATCH');
 await req('/saas/privacy/'+deletion.id+'/revoke-access',200,{confirmation:'REVOKE_TENANT_ACCESS',decision:'Access revoked per request'},owner);
 assert.equal(resolveAuthContext(teacher),null);
 console.log('P0–P3: pagination, RBAC, offline replay/conflict, addon settlement/refund, vector scope, notification idempotency, SSO nonce/replay and privacy access revocation passed.');
}finally{server.close();await once(server,'close');}

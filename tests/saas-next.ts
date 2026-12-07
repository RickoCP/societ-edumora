import assert from 'node:assert/strict';
import {once} from 'node:events';
import {createHash,generateKeyPairSync,sign} from 'node:crypto';
import express from 'express';
import {apiRouter} from '../src/server/api.ts';
import {db} from '../src/server/db.ts';
import {resolveAuthContext} from '../src/server/auth.ts';
import {openVault,vaultStorageKey,vaultScope} from '../src/lib/offline-vault.ts';
import {schoolAnalytics} from '../src/server/analytics.ts';
const app=express();app.use(express.json());app.use('/api/v1',apiRouter);const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+(server.address() as any).port+'/api/v1';
async function req(path:string,status:number,body?:unknown,token?:string,method?:string){
 const r=await fetch(base+path,{method:method||(body===undefined?'GET':'POST'),headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});const j=await r.json();assert.equal(r.status,status,path+' '+JSON.stringify(j));return j.data;
}
try{
 const login=async(email:string)=>(await req('/auth/login',200,{email,password:'password123'})).token;
 const admin=await login('kepala.sd@yayasannusantara.org'),parent=await login('ortu.sarah@gmail.com'),teacher=await login('guru.budi@yayasannusantara.org'),student=await login('kenji@siswa.yayasannusantara.org');
 const a=resolveAuthContext(admin)!,school=a.schoolId!,tenant=db.tenants.find(t=>t.id===a.tenantId)!;
 const path='/schools/'+school;
 // Teacher must not override the referenced classroom with an assigned classroom in the payload.
 const assigned=(await req(path+'/classrooms',200,undefined,teacher))[0];assert(assigned);
 const original=db.classrooms.find(c=>c.id===assigned.id)!;
 const unassigned={...original,id:'handover-unassigned',homeroomTeacherId:null,name:'Unassigned'};db.classrooms.push(unassigned);
 const fixtureStudent={...db.students.find(s=>s.schoolId===school)!,id:'handover-student',classroomId:unassigned.id,userId:null,nis:'handover-synthetic'};db.students.push(fixtureStudent);
 const session={...db.attendanceSessions.find(s=>s.schoolId===school)!,id:'handover-session',classroomId:unassigned.id,isClosed:false};db.attendanceSessions.push(session);
 const assessment={...db.assessments.find(s=>s.schoolId===school)!,id:'handover-assessment',classroomId:unassigned.id,maxScore:100};db.assessments.push(assessment);
 await req(path+'/attendance/records',403,{classroomId:assigned.id,sessionId:session.id,studentId:fixtureStudent.id,status:'HADIR'},teacher);
 await req(path+'/grades',403,{classroomId:assigned.id,assessmentId:assessment.id,studentId:fixtureStudent.id,score:80},teacher);
 fixtureStudent.status='TRANSFERRED';await req(path+'/attendance/records',400,{sessionId:session.id,studentId:fixtureStudent.id,status:'HADIR'},admin);
 const invCount=db.invoices.length;
 for(const amountDue of [-100,0,1.5,'1000',null])await req(path+'/invoices',400,{studentId:'std_001',title:'Synthetic charge',amountDue},admin);
 await req(path+'/invoices',400,{studentId:'std_001',amountDue:1000,dueDate:'2026-02-30'},admin);
 assert.equal(db.invoices.length,invCount);
 const invoiceFixture=await req(path+'/invoices',201,{studentId:'std_001',title:'Synthetic charge',amountDue:1000},admin);assert.equal(invoiceFixture.amountDue,1000);
 // Analytics never invents metrics, denies other roles and honors source-module gates.
 const empty=schoolAnalytics(a.tenantId,school,'1900-01-01','1900-01-02',['M07','M08','M11']);assert.equal(empty.attendanceRate,null);assert.equal(empty.averageGpa,null);assert.equal(empty.feeCollectionRate,null);
 const analytics=await req(path+'/analytics/snapshot',200,undefined,admin);assert.equal(analytics.source,'RECORDED_DATA');assert.equal(analytics.tenantId,a.tenantId);
 await req(path+'/analytics/snapshot?from=2024-01-01&to=2026-12-01',400,undefined,admin);await req(path+'/analytics/snapshot',403,undefined,teacher);
 // Event conflicts and explicit guardian re-consent.
 const start=new Date(Date.now()+4*86400000).toISOString(),end=new Date(Date.now()+5*86400000).toISOString();
 const eventData={title:'Fixture event',description:'Synthetic',kind:'EVENT',startAt:start,endAt:end,capacity:1,requiresGuardianConsent:true};
 const ev=await req(path+'/events',201,eventData,admin),other=await req(path+'/events',201,{...eventData,title:'Overlap event'},admin);
 const registration=await req(path+'/events/'+ev.id+'/register',201,{studentId:'std_001',consent:true},parent);
 await req(path+'/events/'+other.id+'/register',409,{studentId:'std_001',consent:true},parent);
 const regPath=path+'/events/'+ev.id+'/registrations/'+registration.id;
 await req(path+'/events/'+ev.id+'/schedule',200,{startAt:start,endAt:end,requireReconfirmation:true},admin,'PATCH');
 assert.equal(db.eventRegistrations.find(r=>r.id===registration.id)!.status,'RECONFIRM_REQUIRED');
 await req(regPath,403,{status:'REGISTERED',consent:true},student,'PATCH');
 await req(regPath,403,{status:'REGISTERED',consent:false},parent,'PATCH');
 await req(regPath,200,{status:'REGISTERED',consent:true},parent,'PATCH');
 await req(regPath,200,{status:'CANCELLED'},parent,'PATCH');
 // Ticket money remains demo-only and generic pay routes cannot bypass the hold.
 const paid=await req(path+'/events',201,{...eventData,ticketPrice:25000},admin);
 const ticket=await req(path+'/events/'+paid.id+'/register',201,{studentId:'std_001',consent:true},parent);
 assert.equal(ticket.status,'PAYMENT_PENDING');const invoice=db.invoices.find(i=>i.id==='evtinv_'+ticket.id)!;assert.equal(invoice.amountDue,25000);
 await req('/parent-portal/invoices/'+invoice.id+'/pay',409,{},parent);
 const payPath=path+'/events/'+paid.id+'/registrations/'+ticket.id;
 await req(payPath,403,{status:'PAYMENT_CONFIRMED_DEMO'},admin,'PATCH');
 await req(payPath,200,{status:'PAYMENT_CONFIRMED_DEMO'},parent,'PATCH');assert.equal(invoice.status,'PAID');
 await req(payPath,409,{status:'PAYMENT_CONFIRMED_DEMO'},parent,'PATCH');
 await req(payPath,200,{status:'CANCELLED'},parent,'PATCH');assert.equal(invoice.status,'VOID');assert.equal(invoice.amountPaid,0);
 const exp=await req(path+'/events/'+paid.id+'/register',201,{studentId:'std_001',consent:true},parent);
 db.eventRegistrations.find(r=>r.id===exp.id)!.createdAt=new Date(Date.now()-901000).toISOString();
 await req(path+'/events/'+paid.id+'/registrations/'+exp.id,409,{status:'PAYMENT_CONFIRMED_DEMO'},parent,'PATCH');
 const again=await req(path+'/events/'+paid.id+'/register',201,{studentId:'std_001',consent:true},parent);assert.notEqual(again.id,exp.id);assert.equal(db.invoices.find(i=>i.id==='evtinv_'+exp.id)!.status,'VOID');
 db.subscriptions.push({id:'fixture-live-sub',tenantId:tenant.id,plan:tenant.tier,status:'ACTIVE',periodEnd:new Date(Date.now()+86400000).toISOString(),createdAt:new Date().toISOString()});process.env.EDUMORA_DEMO_MODE='false';await req(path+'/events',503,{...eventData,ticketPrice:10000},admin);process.env.EDUMORA_DEMO_MODE='true';
 // Encrypted vault: no plaintext, wrong phrase rejected, cross-role scope isolated, concurrent stale writes rejected.
 const map=new Map<string,string>();const storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>void map.set(k,v),removeItem:(k:string)=>void map.delete(k)};
 const scope=vaultScope(a.tenantId,school,a.user.id,a.role),phrase='synthetic vault phrase only';
 const v=await openVault(scope,phrase,storage),items=[{sessionId:'private-session',studentId:'private-student',status:'HADIR'}];await v.save(items);
 assert(!JSON.stringify([...map]).includes('private-student'));assert(!JSON.stringify([...map]).includes('HADIR'));
 await assert.rejects(openVault(scope,'incorrect phrase long enough',storage),/Frasa sandi salah/);
 const v2=await openVault(scope,phrase,storage);assert.deepEqual(v2.items,items);
 assert.deepEqual((await openVault(scope+'other',phrase,storage)).items,[]);
 await v2.save([...items,{sessionId:'another',studentId:'different',status:'IZIN'}]);await assert.rejects(v.save(items),/tab lain/);await v2.save([]);assert(!map.has(await vaultStorageKey(scope)));
 // Browser OIDC with a synthetic provider, PKCE/state, pinned RSA signature and local password.
 const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});process.env.EDUMORA_SSO_ISSUER='https://idp.example.org';process.env.EDUMORA_SSO_CLIENT_ID='edumora-test';process.env.EDUMORA_SSO_PUBLIC_KEY=publicKey.export({type:'spki',format:'pem'}).toString();process.env.EDUMORA_SSO_AUTHORIZATION_URL='https://idp.example.org/authorize';process.env.EDUMORA_SSO_TOKEN_URL='https://idp.example.org/token';process.env.EDUMORA_SSO_REDIRECT_URI='https://school.example.org/';
 tenant.tier='ENTERPRISE';a.user.emailVerifiedAt=new Date().toISOString();
 const verifier='a'.repeat(43),state='c'.repeat(64),codeChallenge=createHash('sha256').update(verifier).digest('base64url');
 const startSso=await req('/auth/sso/authorize',200,{slug:tenant.slug,state,codeChallenge,mode:'link'});
 const u=new URL(startSso.url);assert.equal(u.searchParams.get('code_challenge'),codeChallenge);assert.equal(u.searchParams.get('state'),state);
 const makeToken=(nonce:string)=>{const now=Math.floor(Date.now()/1000),enc=(x:unknown)=>Buffer.from(JSON.stringify(x)).toString('base64url');const body=enc({alg:'RS256'})+'.'+enc({iss:process.env.EDUMORA_SSO_ISSUER,aud:process.env.EDUMORA_SSO_CLIENT_ID,iat:now,exp:now+300,nonce,sub:'browser-subject',email:a.user.email,email_verified:true});return body+'.'+sign('RSA-SHA256',Buffer.from(body),privateKey).toString('base64url');};
 const originalFetch=globalThis.fetch;let calls=0,nonce=startSso.nonce;
 globalThis.fetch=async(input,init)=>{if(String(input)==='https://idp.example.org/token'){calls++;assert.equal((init?.body as URLSearchParams).get('code_verifier'),verifier);return Response.json({id_token:makeToken(nonce)});}return originalFetch(input,init);};
 try{const body={tenantId:tenant.id,nonce,state,verifier,code:'fixture-code',password:'password123'};
  await req('/auth/sso/exchange',401,{...body,state:'d'.repeat(64)});assert.equal(calls,0);
  await req('/auth/sso/exchange',401,{...body,verifier:'b'.repeat(43)});assert.equal(calls,0);
  const session=await req('/auth/sso/exchange',200,body);assert.equal(resolveAuthContext(session.token)?.tenantId,tenant.id);assert.equal(calls,1);
  await req('/auth/sso/exchange',401,body);assert.equal(calls,1);
  const next=await req('/auth/sso/authorize',200,{slug:tenant.slug,state,codeChallenge,mode:'login'});nonce=next.nonce;
  const logged=await req('/auth/sso/exchange',200,{...body,nonce,password:undefined});assert.equal(resolveAuthContext(logged.token)?.tenantId,tenant.id);
  await req('/auth/sso/unlink',200,{password:'password123'},admin);assert.equal(resolveAuthContext(logged.token),null);
 }finally{globalThis.fetch=originalFetch;}
 // Dedicated tenant guards disable public provisioning.
 process.env.EDUMORA_DEDICATED_TENANT_ID=tenant.id;await req('/saas/register',403,{});delete process.env.EDUMORA_DEDICATED_TENANT_ID;
 console.log('Analytics, event conflict/re-consent, demo paid ticket holds, encrypted offline vault, browser OIDC PKCE and dedicated cell guards passed.');
}finally{server.close();await once(server,'close');}

import assert from 'node:assert/strict';
import express from 'express';
import {once} from 'node:events';
import {apiRouter} from '../src/server/api.ts';
import {db} from '../src/server/db.ts';
import {applyProviderStatus} from '../src/server/saas.ts';
const app=express();app.use(express.json());app.use('/api/v1',apiRouter);
const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const address=server.address();assert(address&&typeof address==='object');
const base='http://127.0.0.1:'+address.port+'/api/v1';
let count=0;
async function request(path:string,code:number,token?:string,body?:unknown,method?:string,headers:Record<string,string>={}){
 const r=await fetch(base+path,{method:method||(body===undefined?'GET':'POST'),headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...headers},body:body===undefined?undefined:JSON.stringify(body)});
 const data=await r.json();assert.equal(r.status,code,path+': '+JSON.stringify(data));count++;return data.data;
}
const login=async(email:string,password='password123')=>(await request('/auth/login',200,undefined,{email,password})).token as string;
try{
 const a=await login('kepala.sd@yayasannusantara.org'),b=await login('kepala@mandiriharapan.sch.id'),parent=await login('ortu.sarah@gmail.com'),student=await login('kenji@siswa.yayasannusantara.org'),superAdmin=await login('superadmin@edumora.com');
 const own='/schools/sch_sd_nusantara',other='/schools/sch_mandiri_utama';
 for(const path of ['students','hr/payroll','health/profiles','health/clinic-visits','integrations','inclusive/iep-plans','audit-logs','wallets','assets','library/books','documents','analytics/snapshot']){
  await request(other+'/'+path,403,a);
  await request(own+'/'+path,403,b);
 }
 await request('/platform/tenants',403,a);
 await request('/saas/platform/overview',403,a);
 await request('/saas/platform/overview',200,superAdmin);
 await request('/auth/switch-context',403,a,{tenantId:'tnt_yayasan_nusantara',schoolId:null,role:'SCHOOL_PRINCIPAL'});
 await request('/auth/switch-context',403,a,{tenantId:'tnt_yayasan_nusantara',schoolId:'sch_sma_nusantara',role:'SCHOOL_PRINCIPAL'});
 await request(own+'/students',401,a,undefined,undefined,{'x-school-id':'sch_sma_nusantara'});
 await request(own+'/hr/payroll',403,parent);
 await request(own+'/health/profiles',403,student);
 await request('/student-portal/me',403,parent);
 await request('/parent-portal/my-children',403,student);
 const children=await request('/parent-portal/my-children',200,parent);assert(children.children.every((c:any)=>c.child.id==='std_001'));
 const self=await request('/student-portal/me',200,student);assert.equal(self.student.id,'std_001');assert(self.cbtExams.every((e:any)=>!e.token));
 await request(own+'/hr/leave-requests/does-not-exist/approve',404,a,{status:'APPROVED'});
 await request(own+'/students',400,a,{nis:'NEW',fullName:'Invalid reference',gender:'L',classroomId:'cls_mandiri_10a'});
 await request(other+'/wallets/std_mandiri_001/topup',403,a,{amount:1000});
 await request('/parent-portal/wallet/not-owned/daily-limit',404,parent,{limit:5000});
 const registration=await request('/saas/register',201,undefined,{tenantName:'Yayasan Uji',slug:'yayasan-uji',name:'Admin Uji',email:'trial@example.org',password:'strong-password-123',school:{name:'SD Uji',npsn:'12345678',level:'SD'}});
 const owner=await login('trial@example.org','strong-password-123');
 const summary=await request('/saas/me',200,owner);assert(summary.active);assert.equal(summary.usage.schools,1);
 await request('/saas/schools',409,owner,{name:'SD Kedua',npsn:'99999999',level:'SD'});
 await request('/schools/'+registration.schoolId+'/hr/payroll',403,owner);
 await request('/schools/'+registration.schoolId+'/students',200,owner);
 const year=await request('/saas/setup/year',201,owner,{schoolId:registration.schoolId,name:'2026/2027',semester:'GANJIL',startDate:'2026-07-01',endDate:'2026-12-31'});
 await request('/saas/setup/year',400,owner,{schoolId:'sch_sd_nusantara',name:'2026/2027',semester:'GANJIL',startDate:'2026-07-01',endDate:'2026-12-31'});
 const classroom=await request('/saas/setup/classroom',201,owner,{academicYearId:year.id,name:'Kelas 1A',gradeLevel:1});
 const rows=[{nis:'UJI-1',fullName:'Siswa Uji',gender:'L'}];
 await request('/saas/setup/import-students',404,owner,{classroomId:'cls_5a',rows,preview:true});
 await request('/saas/setup/import-students',200,owner,{classroomId:classroom.id,rows,preview:true});
 await request('/saas/setup/import-students',201,owner,{classroomId:classroom.id,rows,preview:false});
 await request('/saas/setup/import-students',409,owner,{classroomId:classroom.id,rows,preview:false});
 const setup=await request('/saas/setup',200,owner);assert(setup.classrooms.every((c:any)=>c.tenantId===registration.tenantId));
 await request('/saas/settings',200,owner,{displayName:'SD Uji',primaryColor:'#123456',logoUrl:''},'PATCH');
 await request('/saas/support',201,owner,{subject:'Pertanyaan',message:'Mohon bantuan konfigurasi.'});
 await request('/saas/support',200,owner);
 await request('/saas/invoices',503,owner,{plan:'PRO'});
 const inv={id:'invoice-test',tenantId:registration.tenantId,plan:'PRO' as const,amount:699000,status:'PENDING' as const,createdAt:new Date().toISOString()};
 db.saasInvoices.push(inv);applyProviderStatus(inv,{transaction_status:'settlement'});
 assert.equal(db.subscriptions.find(s=>s.tenantId===registration.tenantId)?.status,'ACTIVE');
 const end=db.subscriptions.find(s=>s.tenantId===registration.tenantId)?.periodEnd;
 applyProviderStatus(inv,{transaction_status:'settlement'});assert.equal(db.subscriptions.find(s=>s.tenantId===registration.tenantId)?.periodEnd,end);
 applyProviderStatus(inv,{transaction_status:'chargeback'});assert.equal(db.subscriptions.find(s=>s.tenantId===registration.tenantId)?.status,'SUSPENDED');
 await request('/schools/'+registration.schoolId+'/students',403,owner);
 await request('/auth/logout',200,owner,{});
 await request('/saas/me',401,owner);
 console.log('SaaS HTTP checks passed: '+count+'; payment state checks passed.');
}finally{server.close();await once(server,'close');}

import {dedicatedTenant} from './storage/dedicated-cell.ts';
import {monthlyAiUsage} from './ai-usage.ts';
import {billingQuote} from './billing-quote.ts';
import crypto from 'node:crypto';
import { z } from 'zod';
import type { Router, Request, Response, RequestHandler } from 'express';
import { db, type School } from './db.ts';
import type { AuthContext } from './auth.ts';
import { demoMode, deny, planFor, tenantActive } from './scope.ts';
import {emailConfigured,issueVerification} from './identity.ts';
import {getIntegrationsStatus,testIntegrationConnection,runAllIntegrationHealthChecks} from './integrations-status.ts';
import type { SaaSInvoice, PlanCode, TenantAddon } from './saas-model.ts';
import {isPlatformRole} from './platform-roles.ts';
import {attachPlatformControlRoutes,isPlatformFeatureEnabled,requirePlatform,validateAndComputeCoupon} from './platform-control.ts';

const id = (prefix:string)=>prefix+'_'+crypto.randomUUID();
const now = ()=>new Date().toISOString();
const expiry=(days:number)=>new Date(Date.now()+days*86400000).toISOString();
const context=(req:Request)=>(req as any).auth as AuthContext;
const owner=(req:Request)=>context(req).role==='YAYASAN_ADMIN';
const platform=(req:Request)=>isPlatformRole(context(req).role);
const authOwner:RequestHandler=(req,res,next)=>{if(!owner(req)){deny(res,403,'FORBIDDEN','Admin yayasan diperlukan.');return;}next();};
const authPlatform:RequestHandler=(req,res,next)=>{if(!platform(req)){deny(res,403,'FORBIDDEN','Platform administrator diperlukan.');return;}next();};
const active:RequestHandler=(req,res,next)=>{if(!tenantActive(context(req).tenantId)){deny(res,403,'SUBSCRIPTION_INACTIVE','Langganan tidak aktif.');return;}next();};
const schoolInput=z.object({name:z.string().trim().min(2).max(120),npsn:z.string().trim().min(3).max(20),level:z.enum(['TK','SD','SMP','SMA','SMK','PESANTREN']),address:z.string().max(300).default(''),phone:z.string().max(30).default('')});
const registration=z.object({tenantName:z.string().trim().min(3).max(100),slug:z.string().regex(/^[a-z0-9][a-z0-9-]{2,49}$/),name:z.string().trim().min(2).max(100),email:z.string().email().max(254),password:z.string().min(12).max(128),school:schoolInput});
const platformProvisionInput=registration.extend({plan:z.enum(['BASIC','PRO','FOUNDATION','ENTERPRISE']).optional(),initialStatus:z.enum(['TRIAL','ACTIVE']).optional(),durationDays:z.number().int().min(1).max(730).optional()});
const planCodes=z.enum(['BASIC','PRO','FOUNDATION','ENTERPRISE']);
function audit(req:Request,action:string,resourceId:string,details:Record<string,unknown>={}) {
 const a=context(req);db.addAuditLog({tenantId:a.tenantId,schoolId:a.schoolId,userId:a.user.id,userName:a.user.name,action,resource:'saas',resourceId,details});
}
function provision(input:z.infer<typeof platformProvisionInput>) {
 if(db.tenants.some(t=>t.slug===input.slug)||db.users.some(u=>u.email===input.email.toLowerCase())) return null;
 const tenantId=id('tenant'),schoolId=id('school'),userId=id('user'),createdAt=now();
 const tier=input.plan||'BASIC';
 const status=input.initialStatus||'TRIAL';
 const duration=input.durationDays||(status==='ACTIVE'?30:14);
 const school:School={id:schoolId,tenantId,...input.school,createdAt};
 db.tenants.push({id:tenantId,name:input.tenantName,slug:input.slug,tier,status,createdAt,updatedAt:createdAt});
 db.schools.push(school);
 db.users.push({id:userId,name:input.name,email:input.email.toLowerCase(),passwordHash:db.hashPassword(input.password),isActive:true,createdAt});
 db.memberships.push({id:id('membership'),userId,tenantId,schoolId:null,role:'YAYASAN_ADMIN',status:'ACTIVE',createdAt});
 db.subscriptions.push({id:id('subscription'),tenantId,plan:tier,status,periodEnd:expiry(duration),createdAt});
 db.saasSettings.push({tenantId,displayName:input.tenantName,primaryColor:'#312e81',logoUrl:''});
 return {tenantId,schoolId};
}
const midtrans=()=>({key:process.env.MIDTRANS_SERVER_KEY,live:process.env.MIDTRANS_ENV==='production'});
const providerHeaders=(key:string)=>({Authorization:'Basic '+Buffer.from(key+':').toString('base64'),'Content-Type':'application/json',Accept:'application/json'});
export async function providerStatus(invoice:SaaSInvoice) {
 const {key,live}=midtrans();if(!key)throw new Error('MIDTRANS_NOT_CONFIGURED');
 const res=await fetch(`https://api${live?'':'.sandbox'}.midtrans.com/v2/${encodeURIComponent(invoice.id)}/status`,{headers:providerHeaders(key),signal:AbortSignal.timeout(12000)});
 if(!res.ok)throw new Error('PROVIDER_STATUS_FAILED');
 const data=await res.json() as Record<string,string>;
 if(data.order_id!==invoice.id||Number(data.gross_amount)!==invoice.amount)throw new Error('PROVIDER_MISMATCH');
 return data;
}
const DEMO_ADDON_PRICES: Record<'AI_REQUESTS'|'STUDENTS'|'SCHOOLS'|'USERS', number> = {
 AI_REQUESTS: 1500,
 STUDENTS: 5000,
 SCHOOLS: 750000,
 USERS: 15000,
};
export function addonCatalog(){
 const kinds=['AI_REQUESTS','STUDENTS','SCHOOLS','USERS'] as const;
 const runtimePrices=db.platformSettings[0]?.addonPrices||{};
 return kinds.flatMap(kind=>{
  const override=runtimePrices[kind];
  const raw=process.env['EDUMORA_ADDON_'+kind+'_IDR'];
  const amount=override!==undefined?Number(override):(raw!==undefined&&raw!==''?Number(raw):(demoMode()?DEMO_ADDON_PRICES[kind]:NaN));
  return Number.isSafeInteger(amount)&&amount>0&&amount<=1000000000?[{kind,unitPrice:amount,durationDays:30}]:[];
 });
}
export function applyAddonPayment(invoice:SaaSInvoice,state:string,fraud?:string){
 const existing=db.tenantAddons.find(x=>x.tenantId===invoice.tenantId&&x.reference==='payment:'+invoice.id);
 if(['refund','partial_refund','chargeback','partial_chargeback'].includes(state)){
  if(existing&&!existing.revokedAt)existing.revokedAt=now();
  invoice.status=state==='refund'?'REFUNDED':'REVIEW';return;
 }
 if(state==='settlement'||state==='capture'&&fraud==='accept'){
  if(['PAID','REFUNDED','REVIEW'].includes(invoice.status))return;
  if(existing||!tenantActive(invoice.tenantId)||!invoice.addonKind||!Number.isSafeInteger(invoice.addonQuantity)||invoice.addonQuantity!<1||invoice.addonQuantity!>10000||invoice.addonDays!==30){invoice.status='REVIEW';return;}
  const row:TenantAddon={id:id('addon'),tenantId:invoice.tenantId,kind:invoice.addonKind,quantity:invoice.addonQuantity!,reference:'payment:'+invoice.id,createdAt:now(),expiresAt:expiry(invoice.addonDays)};
  db.tenantAddons.push(row);invoice.status='PAID';invoice.paidAt=now();return;
 }
 if(invoice.status==='PENDING'){if(state==='expire')invoice.status='EXPIRED';if(['cancel','deny','failure'].includes(state))invoice.status='CANCELLED';}
}
export function applyProviderStatus(invoice:SaaSInvoice,status:Record<string,string>) {
 const state=status.transaction_status;
 invoice.providerStatus=state;invoice.lastReconciledAt=now();
 if(invoice.addonKind){applyAddonPayment(invoice,state,status.fraud_status);return;}
 if(state==='settlement'||state==='capture'&&status.fraud_status==='accept'){
  if(invoice.status==='PAID'||invoice.status==='REFUNDED'||invoice.status==='REVIEW')return;
  const tenant=db.tenants.find(t=>t.id===invoice.tenantId);const sub=db.subscriptions.find(s=>s.tenantId===invoice.tenantId);
  if(!tenant||!sub||['CANCELLED','SUSPENDED'].includes(sub.status)||['CANCELLED','SUSPENDED'].includes(tenant.status)){invoice.status='REVIEW';return;}
  const plan=db.plans.find(p=>p.code===invoice.plan);
  if(!plan||db.schools.filter(s=>s.tenantId===tenant.id).length>plan.maxSchools||db.students.filter(s=>s.tenantId===tenant.id&&s.status==='ACTIVE').length>plan.maxStudents||db.memberships.filter(m=>m.tenantId===tenant.id&&m.status==='ACTIVE').length>plan.maxUsers){invoice.status='REVIEW';return;}
  if(invoice.expectedPeriodEnd&&(invoice.expectedPeriodEnd!==sub.periodEnd||invoice.expectedPlan!==sub.plan)){invoice.status='REVIEW';return;}
  const start=Math.max(Date.now(),sub.plan===invoice.plan&&sub.status==='ACTIVE'?Date.parse(sub.periodEnd):0);
  invoice.status='PAID';invoice.paidAt=now();invoice.appliedPeriodStart=new Date(start).toISOString();invoice.appliedPeriodEnd=new Date(start+(invoice.durationDays||30)*86400000).toISOString();sub.plan=invoice.plan;sub.status='ACTIVE';sub.periodEnd=invoice.appliedPeriodEnd;tenant.tier=invoice.plan;tenant.status='ACTIVE';tenant.updatedAt=now();
 }else if(['refund','partial_refund','chargeback','partial_chargeback'].includes(state)){
  // Finance review: never automatically reactivate from later duplicate settlement.
  invoice.status=state==='refund'?'REFUNDED':'REVIEW';
  const sub=db.subscriptions.find(s=>s.tenantId===invoice.tenantId);if(sub&&sub.status!=='CANCELLED')sub.status='SUSPENDED';
  const tenant=db.tenants.find(t=>t.id===invoice.tenantId);if(tenant&&tenant.status!=='CANCELLED')tenant.status='SUSPENDED';
 }else if(invoice.status==='PENDING'){
  if(state==='expire')invoice.status='EXPIRED';
  if(['cancel','deny','failure'].includes(state))invoice.status='CANCELLED';
 }
}
export function attachSaaSRoutes(router:Router,requireAuth:RequestHandler){
 attachPlatformControlRoutes(router,requireAuth);
 router.get('/saas/ai-usage',requireAuth,authOwner,(req,res)=>{
  const month=typeof req.query.month==='string'?req.query.month:now().slice(0,7);
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))return deny(res,400,'INVALID_MONTH','Bulan tidak valid.');
  const a=context(req);return res.json({data:{month,...monthlyAiUsage(a.tenantId,month),tokenBudget:planFor(a.tenantId).aiMonthly*24000,costCurrency:'USD'}});
 });
 router.get('/saas/integrations/status',requireAuth,(req,res)=>{
  const a=context(req);
  if(!isPlatformRole(a.role)&&!['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN'].includes(a.role))return deny(res,403,'FORBIDDEN','Akses administrator diperlukan.');
  return res.json({data:getIntegrationsStatus({tenantId:a.tenantId,role:a.role})});
 });
 router.post('/saas/integrations/health-check',requireAuth,requirePlatform('ops.write'),async(req,res)=>{
  const a=context(req);
  const result=await runAllIntegrationHealthChecks({tenantId:a.tenantId,userId:a.user.id,userName:a.user.name});
  return res.json({data:result});
 });
 router.post('/saas/integrations/:id/test',requireAuth,requirePlatform('ops.write'),async(req,res)=>{
  const a=context(req);
  const integrationId=String(req.params.id||'').trim().toLowerCase();
  if(!/^[a-z0-9_]{2,32}$/.test(integrationId))return deny(res,400,'INVALID_INTEGRATION','ID integrasi tidak valid.');
  try{
   const result=await testIntegrationConnection(integrationId,{tenantId:a.tenantId,userId:a.user.id,userName:a.user.name});
   return res.json({data:{result,snapshot:getIntegrationsStatus()}});
  }catch(err){
   if(err instanceof Error&&err.message==='UNKNOWN_INTEGRATION')return deny(res,404,'UNKNOWN_INTEGRATION','Integrasi tidak ditemukan.');
   return deny(res,500,'INTEGRATION_TEST_FAILED','Gagal menguji koneksi integrasi.');
  }
 });
 router.get('/saas/addon-catalog',requireAuth,authOwner,(_req,res)=>res.json({data:addonCatalog()}));
 router.post('/saas/addon-orders',requireAuth,authOwner,active,async(req,res)=>{
  const a=context(req),p=z.object({kind:z.enum(['AI_REQUESTS','STUDENTS','SCHOOLS','USERS']),quantity:z.number().int().min(1).max(10000)}).safeParse(req.body);
  if(!p.success)return deny(res,400,'INVALID_ADDON','Add-on tidak valid.');
  const item=addonCatalog().find(x=>x.kind===p.data.kind),amount=(item?.unitPrice||0)*p.data.quantity;
  if(!item||!Number.isSafeInteger(amount)||amount>1000000000)return deny(res,400,'ADDON_UNAVAILABLE','Harga add-on belum tersedia.');
  const pending=db.saasInvoices.find(i=>i.tenantId===a.tenantId&&i.status==='PENDING');if(pending)return deny(res,409,'PAYMENT_PENDING','Selesaikan tagihan sebelumnya.');
  const {key,live}=midtrans();if(!key)return deny(res,503,'PAYMENT_NOT_CONFIGURED','Midtrans belum dikonfigurasi.');
  const invoice:SaaSInvoice={id:id('edumora'),tenantId:a.tenantId,plan:planFor(a.tenantId).code,amount,status:'PENDING',createdAt:now(),checkoutState:'CREATING',addonKind:item.kind,addonQuantity:p.data.quantity,addonDays:item.durationDays};
  db.saasInvoices.push(invoice);
  try{
   const response=await fetch(`https://app${live?'':'.sandbox'}.midtrans.com/snap/v1/transactions`,{method:'POST',headers:providerHeaders(key),body:JSON.stringify({transaction_details:{order_id:invoice.id,gross_amount:amount},customer_details:{email:a.user.email}}),signal:AbortSignal.timeout(12000)});
   const data=await response.json() as {redirect_url?:string};if(!response.ok||!data.redirect_url||!data.redirect_url.startsWith('https://'))throw Error('Checkout failure');
   invoice.paymentUrl=data.redirect_url;invoice.checkoutState='READY';audit(req,'ADDON_CHECKOUT',invoice.id);return res.status(201).json({data:invoice});
  }catch{invoice.checkoutState='UNKNOWN';audit(req,'ADDON_CHECKOUT_UNCERTAIN',invoice.id);return res.status(202).json({data:invoice,message:'Status checkout belum pasti. Lakukan rekonsiliasi.'});}
 });
 router.get('/saas/addons',requireAuth,authOwner,(req,res)=>res.json({data:db.tenantAddons.filter(a=>a.tenantId===context(req).tenantId)}));
 router.post('/saas/platform/addons',requireAuth,requirePlatform('billing.write'),(req,res)=>{
  const p=z.object({tenantId:z.string(),kind:z.enum(['AI_REQUESTS','STUDENTS','SCHOOLS','USERS']),quantity:z.number().int().positive().max(10000),reference:z.string().trim().min(3).max(120),expiresAt:z.iso.datetime({offset:true})}).safeParse(req.body);
  if(!p.success||Date.parse(p.data.expiresAt)<=Date.now()||Date.parse(p.data.expiresAt)>Date.now()+366*86400000||!db.tenants.some(t=>t.id===p.data.tenantId&&t.status!=='CANCELLED'))return deny(res,400,'INVALID_ADDON','Add-on tidak valid.');
  if(p.data.reference.startsWith('payment:')||db.tenantAddons.some(a=>a.tenantId===p.data.tenantId&&a.reference===p.data.reference))return deny(res,409,'DUPLICATE_REFERENCE','Referensi sudah digunakan.');
  const row={id:id('addon'),...p.data,createdAt:now()};db.tenantAddons.push(row);audit(req,'ADDON_GRANTED',row.id,{tenantId:row.tenantId,kind:row.kind,quantity:row.quantity});return res.status(201).json({data:row});
 });
 router.post('/saas/platform/addons/:id/revoke',requireAuth,requirePlatform('billing.write'),(req,res)=>{
  const row=db.tenantAddons.find(a=>a.id===req.params.id);if(!row)return deny(res,404,'NOT_FOUND','Add-on tidak ditemukan.');
  if(!row.revokedAt){row.revokedAt=now();audit(req,'ADDON_REVOKED',row.id,{tenantId:row.tenantId});}return res.json({data:row});
 });
 router.get('/saas/platform/addons',requireAuth,requirePlatform('billing.read'),(_req,res)=>{
  const names=new Map(db.tenants.map(t=>[t.id,t.name]));
  return res.json({data:db.tenantAddons.map(a=>({...a,tenantName:names.get(a.tenantId)||a.tenantId}))});
 });
 router.get('/saas/entitlements',requireAuth,(req,res)=>{
  const a=context(req),plan=planFor(a.tenantId);return res.json({data:{plan:plan.code,active:tenantActive(a.tenantId),modules:db.modules.map(m=>({id:m.code,name:m.name,allowed:plan.modules.includes(m.code)})),limits:{schools:plan.maxSchools,students:plan.maxStudents,users:plan.maxUsers,aiRequests:plan.aiMonthly}}});
 });
 router.get('/saas/onboarding',requireAuth,authOwner,(req,res)=>{
  const a=context(req);const schools=db.schools.filter(s=>s.tenantId===a.tenantId);
  return res.json({data:schools.map(s=>({schoolId:s.id,name:s.name,steps:[
   {id:'year',label:'Tahun ajaran',done:db.academicYears.some(x=>x.tenantId===a.tenantId&&x.schoolId===s.id&&x.isActive)},
   {id:'classroom',label:'Rombongan belajar',done:db.classrooms.some(x=>x.tenantId===a.tenantId&&x.schoolId===s.id)},
   {id:'staff',label:'Guru atau admin',done:db.memberships.some(x=>x.tenantId===a.tenantId&&x.schoolId===s.id&&x.status==='ACTIVE'&&['TEACHER','HOMEROOM_TEACHER','SCHOOL_ADMIN','SCHOOL_PRINCIPAL'].includes(x.role))},
   {id:'students',label:'Siswa aktif',done:db.students.some(x=>x.tenantId===a.tenantId&&x.schoolId===s.id&&x.status==='ACTIVE')},
   {id:'subjects',label:'Mata pelajaran',done:db.subjects.some(x=>x.tenantId===a.tenantId&&x.schoolId===s.id)}
  ]}))});
 });
 router.get('/saas/plans',(_req,res)=>res.json({data:db.plans}));
 router.post('/saas/register',(req,res)=>{
  if(dedicatedTenant())return deny(res,403,'DEDICATED_CELL','Pendaftaran tenant baru dinonaktifkan pada deployment khusus.');
  if(!isPlatformFeatureEnabled('self_signup',undefined,true))return deny(res,403,'FEATURE_DISABLED','Pendaftaran mandiri sedang dinonaktifkan oleh administrator platform.');
  if(!demoMode()&&process.env.EDUMORA_SELF_SIGNUP!=='true')return deny(res,403,'SIGNUP_DISABLED','Hubungi administrator untuk aktivasi sekolah.');
  if(!demoMode()&&!emailConfigured())return deny(res,503,'EMAIL_NOT_CONFIGURED','Email verifikasi belum aktif.');
  const parsed=registration.safeParse(req.body); if(!parsed.success)return deny(res,400,'INVALID_INPUT','Data pendaftaran tidak valid.');
  const result=provision(parsed.data);if(!result)return deny(res,409,'ALREADY_EXISTS','Email atau slug tidak tersedia.');
  if(!demoMode()){db.users.find(u=>u.email===parsed.data.email.toLowerCase())!.emailVerifiedAt='';issueVerification(parsed.data.email.toLowerCase());}
  return res.status(201).json({data:result});
 });
 router.post('/saas/platform/provision',requireAuth,requirePlatform('tenants.write'),(req,res)=>{
  if(dedicatedTenant())return deny(res,403,'DEDICATED_CELL','Provisioning tenant baru dinonaktifkan pada deployment khusus.');
  const parsed=platformProvisionInput.safeParse(req.body);if(!parsed.success)return deny(res,400,'INVALID_INPUT','Data pendaftaran tidak valid.');
  const result=provision(parsed.data);if(!result)return deny(res,409,'ALREADY_EXISTS','Email atau slug tidak tersedia.');
  audit(req,'TENANT_PROVISION',result.tenantId,{plan:parsed.data.plan||'BASIC',initialStatus:parsed.data.initialStatus||'TRIAL'});return res.status(201).json({data:result});
 });
 router.get('/saas/me',requireAuth,(req,res)=>{
  const a=context(req);const plan=planFor(a.tenantId);
  return res.json({data:{tenant:db.tenants.find(t=>t.id===a.tenantId),plan,subscription:db.subscriptions.find(s=>s.tenantId===a.tenantId)||null,active:tenantActive(a.tenantId),settings:db.saasSettings.find(s=>s.tenantId===a.tenantId),usage:{schools:db.schools.filter(s=>s.tenantId===a.tenantId).length,students:db.students.filter(s=>s.tenantId===a.tenantId&&s.status==='ACTIVE').length,users:db.memberships.filter(m=>m.tenantId===a.tenantId&&m.status==='ACTIVE').length,ai:db.saasUsage.find(x=>x.tenantId===a.tenantId&&x.month===now().slice(0,7))?.ai||0}}});
 });
 router.patch('/saas/platform/plans/:code',requireAuth,requirePlatform('plans.write'),(req,res)=>{
  const plan=db.plans.find(p=>p.code===req.params.code);
  if(!plan)return deny(res,404,'NOT_FOUND','Paket tidak ditemukan.');
  const parsed=z.object({price:z.number().int().min(0).max(1000000000),annualPrice:z.number().int().positive().max(12000000000).optional(),maxSchools:z.number().int().positive().max(10000),maxStudents:z.number().int().positive().max(1000000),maxUsers:z.number().int().positive().max(3000000),aiMonthly:z.number().int().nonnegative().max(1000000),modules:z.array(z.string().regex(/^M(0[1-9]|[1-4][0-9]|50)$/)).max(50)}).partial().safeParse(req.body);
  if(!parsed.success)return deny(res,400,'INVALID_INPUT','Paket tidak valid.');
  if(parsed.data.modules&&new Set(parsed.data.modules).size!==parsed.data.modules.length)return deny(res,400,'DUPLICATE_MODULE','Modul tidak boleh duplikat.');
  Object.assign(plan,parsed.data);plan.version=(plan.version||1)+1;audit(req,'PLAN_UPDATE',plan.code);return res.json({data:plan});
 });
 router.patch('/saas/platform/tenants/:id/status',requireAuth,requirePlatform('tenants.write'),(req,res)=>{
  const tenant=db.tenants.find(t=>t.id===req.params.id&&t.slug!=='edumora-platform');const sub=db.subscriptions.find(s=>s.tenantId===tenant?.id);
  if(!tenant||!sub)return deny(res,404,'NOT_FOUND','Tenant tidak ditemukan.');
  const status=z.enum(['SUSPENDED','ACTIVE','CANCELLED']).safeParse(req.body?.status);
  if(!status.success)return deny(res,400,'INVALID_INPUT','Status tidak valid.');
  if(status.data==='ACTIVE'&&(Date.parse(sub.periodEnd)<=Date.now()||sub.status==='CANCELLED'))return deny(res,409,'RENEWAL_REQUIRED','Perpanjangan diperlukan.');
  tenant.status=status.data;tenant.updatedAt=now();sub.status=status.data;
  if(status.data!=='ACTIVE')db.persistedSessions=db.persistedSessions.filter(s=>s.tenantId!==tenant.id);
  audit(req,'TENANT_STATUS',tenant.id,{status:status.data});return res.json({data:tenant});
 });
 router.post('/saas/schools',requireAuth,authOwner,active,(req,res)=>{
  const a=context(req);const parsed=schoolInput.safeParse(req.body);
  if(!parsed.success)return deny(res,400,'INVALID_INPUT','Data sekolah tidak valid.');
  if(db.schools.filter(s=>s.tenantId===a.tenantId).length>=planFor(a.tenantId).maxSchools)return deny(res,409,'QUOTA_EXCEEDED','Kuota sekolah habis.');
  if(db.schools.some(s=>s.tenantId===a.tenantId&&s.npsn===parsed.data.npsn))return deny(res,409,'DUPLICATE_NPSN','NPSN sudah terdaftar.');
  const school={id:id('school'),tenantId:a.tenantId,...parsed.data,createdAt:now()};db.schools.push(school);audit(req,'SCHOOL_CREATED',school.id);return res.status(201).json({data:school});
 });
 router.post('/saas/users',requireAuth,authOwner,active,(req,res)=>{
  const a=context(req);const parsed=z.object({name:z.string().min(2).max(100),email:z.string().email(),password:z.string().min(12).max(128),schoolId:z.string(),role:z.enum(['SCHOOL_PRINCIPAL','SCHOOL_ADMIN','HOMEROOM_TEACHER','TEACHER','PARENT_GUARDIAN','STUDENT','LIBRARIAN','CANTEEN_OPERATOR','FINANCE_OFFICER','PICKUP_OFFICER','SHUTTLE_DRIVER','SHUTTLE_ASSISTANT'])}).safeParse(req.body);
  if(!parsed.success)return deny(res,400,'INVALID_INPUT','Data pengguna tidak valid.');
  const v=parsed.data;
  if(!db.schools.some(s=>s.id===v.schoolId&&s.tenantId===a.tenantId))return deny(res,403,'FORBIDDEN_SCHOOL','Sekolah tidak ditemukan.');
  if(db.memberships.filter(m=>m.tenantId===a.tenantId&&m.status==='ACTIVE').length>=planFor(a.tenantId).maxUsers)return deny(res,409,'QUOTA_EXCEEDED','Kuota pengguna habis.');
  if(db.users.some(u=>u.email===v.email.toLowerCase()))return deny(res,409,'ALREADY_EXISTS','Email sudah digunakan; verifikasi keanggotaan diperlukan.');
  const userId=id('user');db.users.push({id:userId,email:v.email.toLowerCase(),name:v.name,passwordHash:db.hashPassword(v.password),isActive:true,createdAt:now()});
  const membership={id:id('membership'),userId,tenantId:a.tenantId,schoolId:v.schoolId,role:v.role,status:'ACTIVE' as const,createdAt:now()};db.memberships.push(membership);audit(req,'USER_CREATED',userId);return res.status(201).json({data:membership});
 });
 router.patch('/saas/memberships/:id/status',requireAuth,authOwner,active,(req,res)=>{
  const a=context(req);
  const parsed=z.object({status:z.enum(['ACTIVE','REVOKED'])}).safeParse(req.body);
  if(!parsed.success)return deny(res,400,'INVALID_STATUS','Status keanggotaan harus ACTIVE atau REVOKED.');
  const m=db.memberships.find(x=>x.id===req.params.id&&x.tenantId===a.tenantId);
  if(!m)return deny(res,404,'NOT_FOUND','Keanggotaan tidak ditemukan.');
  if(parsed.data.status==='REVOKED'&&m.role==='YAYASAN_ADMIN'&&!db.memberships.some(x=>x.tenantId===a.tenantId&&x.id!==m.id&&x.role==='YAYASAN_ADMIN'&&x.status==='ACTIVE')){
   return deny(res,409,'LAST_OWNER','Admin yayasan terakhir tidak dapat dinonaktifkan.');
  }
  m.status=parsed.data.status;
  if(m.status==='REVOKED')db.persistedSessions=db.persistedSessions.filter(s=>s.tenantId!==a.tenantId||s.userId!==m.userId);
  audit(req,'MEMBERSHIP_STATUS_UPDATED',m.id,{status:m.status});
  return res.json({data:m});
 });
 router.get('/saas/setup',requireAuth,authOwner,(req,res)=>{
  const a=context(req);const scoped=(items:any[])=>items.filter(x=>x.tenantId===a.tenantId);
  return res.json({data:{schools:scoped(db.schools),years:scoped(db.academicYears),classrooms:scoped(db.classrooms),users:scoped(db.memberships).map(m=>({id:m.id,schoolId:m.schoolId,role:m.role,status:m.status,user:db.users.filter(u=>u.id===m.userId).map(({id,name,email})=>({id,name,email}))[0]}))}});
 });
 router.post('/saas/setup/year',requireAuth,authOwner,active,(req,res)=>{
  const a=context(req);const parsed=z.object({schoolId:z.string(),name:z.string().min(3).max(30),semester:z.enum(['GANJIL','GENAP']),startDate:z.iso.date(),endDate:z.iso.date()}).safeParse(req.body);
  if(!parsed.success)return deny(res,400,'INVALID_INPUT','Tahun ajaran tidak valid.');
  const v=parsed.data;if(!db.schools.some(s=>s.id===v.schoolId&&s.tenantId===a.tenantId)||v.startDate>=v.endDate)return deny(res,400,'INVALID_SCHOOL_OR_DATE','Sekolah atau tanggal tidak valid.');
  if(db.academicYears.some(y=>y.schoolId===v.schoolId&&y.name===v.name&&y.semester===v.semester))return deny(res,409,'DUPLICATE_YEAR','Tahun ajaran sudah ada.');
  db.academicYears.filter(y=>y.schoolId===v.schoolId).forEach(y=>y.isActive=false);
  const row={id:id('year'),tenantId:a.tenantId,...v,isActive:true};db.academicYears.push(row);audit(req,'ACADEMIC_YEAR_CREATED',row.id);return res.status(201).json({data:row});
 });
 router.post('/saas/setup/classroom',requireAuth,authOwner,active,(req,res)=>{
  const a=context(req);const parsed=z.object({academicYearId:z.string(),name:z.string().min(1).max(60),gradeLevel:z.number().int().min(1).max(13)}).safeParse(req.body);
  if(!parsed.success)return deny(res,400,'INVALID_INPUT','Kelas tidak valid.');
  const v=parsed.data;const y=db.academicYears.find(y=>y.id===v.academicYearId&&y.tenantId===a.tenantId);
  if(!y)return deny(res,404,'NOT_FOUND','Tahun ajaran tidak ditemukan.');
  if(db.classrooms.some(c=>c.academicYearId===y.id&&c.name===v.name))return deny(res,409,'DUPLICATE_CLASS','Kelas sudah ada.');
  const row={id:id('class'),tenantId:a.tenantId,schoolId:y.schoolId,...v,homeroomTeacherId:null};db.classrooms.push(row);audit(req,'CLASSROOM_CREATED',row.id);return res.status(201).json({data:row});
 });
 router.post('/saas/setup/import-students',requireAuth,authOwner,active,(req,res)=>{
  const a=context(req);const parsed=z.object({classroomId:z.string(),preview:z.boolean().default(true),rows:z.array(z.object({nis:z.string().min(1).max(40),nisn:z.string().max(40).default(''),fullName:z.string().min(2).max(100),gender:z.enum(['L','P'])})).min(1).max(500)}).safeParse(req.body);
  if(!parsed.success)return deny(res,400,'INVALID_INPUT','Format impor tidak valid.');
  const v=parsed.data;const classroom=db.classrooms.find(c=>c.id===v.classroomId&&c.tenantId===a.tenantId);
  if(!classroom)return deny(res,404,'NOT_FOUND','Kelas tidak ditemukan.');
  const existing=new Set(db.students.filter(s=>s.schoolId===classroom.schoolId).map(s=>s.nis));const errors:number[]=[];
  v.rows.forEach((r,i)=>{if(existing.has(r.nis))errors.push(i+1);existing.add(r.nis);});
  const limit=planFor(a.tenantId).maxStudents;const usage=db.students.filter(s=>s.tenantId===a.tenantId&&s.status==='ACTIVE').length;
  if(errors.length||usage+v.rows.length>limit)return res.status(409).json({error:{code:'IMPORT_VALIDATION_FAILED',message:'Duplikasi NIS atau kuota tidak mencukupi.'},data:{duplicateRows:errors,remainingQuota:Math.max(0,limit-usage)}});
  if(v.preview)return res.json({data:{valid:true,count:v.rows.length,remainingQuota:limit-usage}});
  const imported=v.rows.map(r=>({id:id('student'),tenantId:a.tenantId,schoolId:classroom.schoolId,userId:null,classroomId:classroom.id,...r,status:'ACTIVE' as const,createdAt:now()}));
  db.students.push(...imported);audit(req,'STUDENTS_IMPORTED',classroom.id,{count:imported.length});return res.status(201).json({data:{count:imported.length}});
 });
 router.get('/saas/export',requireAuth,authOwner,(req,res)=>{
  const a=context(req);const data=Object.fromEntries(Object.entries(db).filter(([key,val])=>Array.isArray(val)&&!['users','persistedSessions','plans','integrationConnectors','auditLogs','identityChallenges','mfaProfiles','emailJobs','mediaAssets','ssoBindings','knowledgeChunks','tenantSsoConfigs','platformFeatureFlags','platformAnnouncements','platformCoupons','platformSettings'].includes(key)).map(([key,val])=>[key,(val as any[]).filter(x=>x.tenantId===a.tenantId)]));
  data.mediaAssets=db.mediaAssets.filter(f=>f.tenantId===a.tenantId).map(({objectKey,...row})=>row);
  data.studentGuardians=db.studentGuardians.filter(l=>db.students.some(s=>s.id===l.studentId&&s.tenantId===a.tenantId)&&db.guardians.some(g=>g.id===l.guardianId&&g.tenantId===a.tenantId));
  data.users=db.users.filter(u=>db.memberships.some(m=>m.userId===u.id&&m.tenantId===a.tenantId)).map(({id,email,name,phone,isActive,createdAt})=>({id,email,name,phone,isActive,createdAt}));
  audit(req,'TENANT_EXPORT',a.tenantId);res.setHeader('Content-Disposition','attachment; filename="edumora-tenant-export.json"');return res.json({data,exportedAt:now()});
 });
 router.patch('/saas/settings',requireAuth,authOwner,active,(req,res)=>{
  const a=context(req);const parsed=z.object({displayName:z.string().min(2).max(100),primaryColor:z.string().regex(/^#[0-9a-fA-F]{6}$/),logoUrl:z.union([z.literal(''),z.string().url().refine(x=>x.startsWith('https://'))])}).safeParse(req.body);
  if(!parsed.success)return deny(res,400,'INVALID_INPUT','Konfigurasi branding tidak valid.');
  let row=db.saasSettings.find(s=>s.tenantId===a.tenantId);if(!row){row={tenantId:a.tenantId,displayName:parsed.data.displayName,primaryColor:parsed.data.primaryColor,logoUrl:parsed.data.logoUrl||''};db.saasSettings.push(row);}else Object.assign(row,parsed.data);
  audit(req,'SETTINGS_UPDATED',a.tenantId);return res.json({data:row});
 });
 router.get('/saas/invoices',requireAuth,authOwner,(req,res)=>res.json({data:db.saasInvoices.filter(i=>i.tenantId===context(req).tenantId)}));
 router.post('/saas/billing/quote',requireAuth,authOwner,(req,res)=>{
  const a=context(req),p=db.plans.find(p=>p.code===req.body?.plan),sub=db.subscriptions.find(s=>s.tenantId===a.tenantId&&s.status!=='CANCELLED');
  const cycle=z.enum(['MONTHLY','ANNUAL']).default('MONTHLY').safeParse(req.body?.billingCycle);
  if(!p||p.price<=0||!sub||!cycle.success)return deny(res,400,'INVALID_PLAN','Paket atau siklus tidak valid.');
  let quote:ReturnType<typeof billingQuote>;
  try{quote=billingQuote(p,cycle.data,sub,db.saasInvoices);}catch(e){return deny(res,409,e instanceof Error?e.message:'MANUAL_PLAN_CHANGE','Perubahan paket memerlukan peninjauan atau akhir periode.');}
  const couponCodeRaw=typeof req.body?.couponCode==='string'?req.body.couponCode:undefined;
  const applied=validateAndComputeCoupon(couponCodeRaw,p.code,quote.amount);
  if(applied&&'error' in applied&&applied.error)return deny(res,400,applied.error,applied.message||'Kode promo tidak valid.');
  const okCoupon=applied&&'coupon' in applied?applied:null;
  return res.json({data:{plan:p.code,billingCycle:cycle.data,...quote,...(okCoupon?{couponCode:okCoupon.coupon.code,discountAmount:okCoupon.discountAmount,amount:okCoupon.finalAmount}:{})}});
 });
 router.post('/saas/invoices',requireAuth,authOwner,async(req,res)=>{
  const a=context(req);const parsed=planCodes.safeParse(req.body?.plan);const p=db.plans.find(p=>p.code===parsed.data);
  if(!p||p.price<=0)return deny(res,400,'INVALID_PLAN','Pilih paket berbayar standar.');
  if(!db.subscriptions.some(s=>s.tenantId===a.tenantId&&s.status!=='CANCELLED'))return deny(res,409,'SUBSCRIPTION_REQUIRED','Hubungi administrator.');
  if(db.saasInvoices.some(i=>i.tenantId===a.tenantId&&i.status==='PENDING'))return deny(res,409,'PAYMENT_PENDING','Selesaikan tagihan sebelumnya.');
  const {key,live}=midtrans();if(!key)return deny(res,503,'PAYMENT_NOT_CONFIGURED','Midtrans belum dikonfigurasi.');
  const cycle=z.enum(['MONTHLY','ANNUAL']).default('MONTHLY').safeParse(req.body?.billingCycle);if(!cycle.success)return deny(res,400,'INVALID_CYCLE','Siklus tidak valid.');
  const sub=db.subscriptions.find(s=>s.tenantId===a.tenantId&&s.status!=='CANCELLED')!;
  let quote:ReturnType<typeof billingQuote>;try{quote=billingQuote(p,cycle.data,sub,db.saasInvoices);}catch(e){return deny(res,409,e instanceof Error?e.message:'MANUAL_PLAN_CHANGE','Perubahan paket memerlukan peninjauan atau akhir periode.');}
  const couponCodeRaw=typeof req.body?.couponCode==='string'?req.body.couponCode:undefined;
  const applied=validateAndComputeCoupon(couponCodeRaw,p.code,quote.amount);
  if(applied&&'error' in applied&&applied.error)return deny(res,400,applied.error,applied.message||'Kode promo tidak valid.');
  const okCoupon=applied&&'coupon' in applied?applied:null;
  const finalAmount=okCoupon?okCoupon.finalAmount:quote.amount;
  const ym=now().slice(0,7).replace('-','');
  const invoiceNumber=`INV-EDM-${ym}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const invoice:SaaSInvoice={...quote,amount:finalAmount,id:id('edumora'),invoiceNumber,tenantId:a.tenantId,plan:p.code,status:'PENDING',createdAt:now(),billingCycle:cycle.data,durationDays:cycle.data==='ANNUAL'?365:30,planVersion:p.version||1,checkoutState:'CREATING',settlementMethod:'MIDTRANS',...(okCoupon?{couponCode:okCoupon.coupon.code,discountAmount:okCoupon.discountAmount}:{})};
  if(okCoupon)okCoupon.coupon.usedCount++;
  db.saasInvoices.push(invoice);
  try{
   const response=await fetch(`https://app${live?'':'.sandbox'}.midtrans.com/snap/v1/transactions`,{method:'POST',headers:providerHeaders(key),body:JSON.stringify({transaction_details:{order_id:invoice.id,gross_amount:invoice.amount},customer_details:{email:a.user.email}}),signal:AbortSignal.timeout(12000)});
   const data=await response.json() as {redirect_url?:string};
   if(!response.ok||!data.redirect_url||!data.redirect_url.startsWith('https://'))throw new Error('Checkout failure');
   invoice.paymentUrl=data.redirect_url;invoice.checkoutState='READY';audit(req,'INVOICE_CREATED',invoice.id);return res.status(201).json({data:invoice});
  }catch{invoice.checkoutState='UNKNOWN';audit(req,'INVOICE_CHECKOUT_UNCERTAIN',invoice.id);return res.status(202).json({data:invoice,message:'Status checkout belum pasti. Jangan membuat pembayaran kedua; lakukan rekonsiliasi.'});}
 });
 router.post('/saas/invoices/:id/reconcile',requireAuth,authOwner,async(req,res)=>{
  const invoice=db.saasInvoices.find(i=>i.id===req.params.id&&i.tenantId===context(req).tenantId);
  if(!invoice)return deny(res,404,'NOT_FOUND','Invoice tidak ditemukan.');
  try{applyProviderStatus(invoice,await providerStatus(invoice));return res.json({data:invoice});}catch{return deny(res,502,'PAYMENT_PROVIDER_ERROR','Status belum dapat dikonfirmasi.');}
 });
 router.post('/saas/webhooks/midtrans',async(req,res)=>{
  const {key}=midtrans();const body=req.body; if(!key)return deny(res,503,'PAYMENT_NOT_CONFIGURED','Provider unavailable');
  const invoice=db.saasInvoices.find(i=>i.id===body?.order_id);if(!invoice)return deny(res,404,'NOT_FOUND','Invoice not found');
  const expected=crypto.createHash('sha512').update(String(body.order_id)+String(body.status_code)+String(body.gross_amount)+key).digest('hex');
  if(typeof body.signature_key!=='string'||!(/^[a-f0-9]{128}$/i.test(body.signature_key))||!crypto.timingSafeEqual(Buffer.from(expected,'hex'),Buffer.from(body.signature_key,'hex')))return deny(res,401,'INVALID_SIGNATURE','Invalid signature');
  try{applyProviderStatus(invoice,await providerStatus(invoice));return res.json({ok:true});}catch{return deny(res,502,'PAYMENT_PROVIDER_ERROR','Retry notification');}
 });
 router.get('/saas/support',requireAuth,(req,res)=>res.json({data:db.supportTickets.filter(t=>t.tenantId===context(req).tenantId&&(owner(req)||t.userId===context(req).user.id)).map(t=>({...t,replies:(t.replies||[]).filter(r=>!r.internal)}))}));
 router.post('/saas/support',requireAuth,(req,res)=>{
  const parsed=z.object({subject:z.string().min(3).max(100),message:z.string().min(5).max(2000),priority:z.enum(['LOW','MEDIUM','HIGH','URGENT']).optional(),category:z.enum(['BILLING','TECHNICAL','INTEGRATION','ACCOUNT','OTHER']).optional()}).safeParse(req.body);if(!parsed.success)return deny(res,400,'INVALID_INPUT','Tiket tidak valid.');
  const a=context(req);const priority=parsed.data.priority||'MEDIUM';
  const slaHours=priority==='URGENT'?2:priority==='HIGH'?8:priority==='LOW'?48:24;
  const ticket={id:id('ticket'),tenantId:a.tenantId,userId:a.user.id,subject:parsed.data.subject,message:parsed.data.message,priority,category:parsed.data.category||'OTHER',slaDueAt:new Date(Date.now()+slaHours*3600000).toISOString(),status:'OPEN' as const,replies:[],createdAt:now()};
  db.supportTickets.push(ticket);return res.status(201).json({data:ticket});
 });
 router.patch('/saas/platform/support/:id',requireAuth,requirePlatform('support.write'),(req,res)=>{
  const ticket=db.supportTickets.find(t=>t.id===req.params.id);if(!ticket)return deny(res,404,'NOT_FOUND','Tiket tidak ditemukan.');
  const parsed=z.object({
   status:z.enum(['OPEN','IN_PROGRESS','WAITING_TENANT','RESOLVED','CLOSED']).optional(),
   priority:z.enum(['LOW','MEDIUM','HIGH','URGENT']).optional(),
   category:z.enum(['BILLING','TECHNICAL','INTEGRATION','ACCOUNT','OTHER']).optional(),
   assigneeId:z.string().nullable().optional(),
  }).safeParse(req.body||{});
  if(!parsed.success)return deny(res,400,'INVALID_INPUT','Pembaruan tiket tidak valid.');
  const v=parsed.data;
  const hasAny=v.status!==undefined||v.priority!==undefined||v.category!==undefined||v.assigneeId!==undefined;
  const nextStatus=v.status!==undefined?v.status:(hasAny?ticket.status:'RESOLVED');
  ticket.status=nextStatus;
  if(v.priority!==undefined)ticket.priority=v.priority;
  if(v.category!==undefined)ticket.category=v.category;
  if(v.assigneeId!==undefined)ticket.assigneeId=v.assigneeId||undefined;
  if(['RESOLVED','CLOSED'].includes(nextStatus)&&!ticket.resolvedAt)ticket.resolvedAt=now();
  audit(req,nextStatus==='RESOLVED'?'SUPPORT_RESOLVED':'SUPPORT_UPDATED',ticket.id,{status:ticket.status,priority:ticket.priority});return res.json({data:ticket});
 });
}

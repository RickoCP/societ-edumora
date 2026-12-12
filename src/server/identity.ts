import crypto from 'node:crypto';
import {z} from 'zod';
import type {Router,RequestHandler,Request} from 'express';
import {db} from './db.ts';
import type {AuthContext} from './auth.ts';
import {demoMode,deny,planFor,tenantActive} from './scope.ts';
export interface IdentityChallenge {id:string;kind:'VERIFY'|'RESET'|'INVITE'|'SSO';email:string;tokenHash:string;expiresAt:number;tenantId?:string;schoolId?:string;role?:string;usedAt?:number}
export interface MfaProfile {id:string;secret:string;enabled:boolean;lastCounter:number;recoveryHashes:string[]}
export interface EmailJob {id:string;recipient:string;template:string;encryptedPayload:string;status:'QUEUED'|'SENT'|'FAILED';attempts:number;nextAttemptAt:number;createdAt:string}
const hash=(v:string)=>crypto.createHash('sha256').update(v).digest('hex');
const id=()=>crypto.randomUUID();
const ctx=(req:Request)=>(req as any).auth as AuthContext;
const key=()=>{
 const v=process.env.EDUMORA_IDENTITY_KEY;
 if(v&&/^[a-f0-9]{64}$/i.test(v))return Buffer.from(v,'hex');
 if(demoMode())return crypto.createHash('sha256').update('edumora-test-only').digest();
 throw Error('Identity key unavailable');
};
export const emailConfigured=()=>!!process.env.EDUMORA_EMAIL_WEBHOOK_URL&&!!process.env.EDUMORA_EMAIL_WEBHOOK_SECRET&&/^https:\/\//.test(process.env.EDUMORA_EMAIL_WEBHOOK_URL)&&/^[a-f0-9]{64}$/i.test(process.env.EDUMORA_IDENTITY_KEY||'');
function seal(value:string){const nonce=crypto.randomBytes(12);const cipher=crypto.createCipheriv('aes-256-gcm',key(),nonce);return Buffer.concat([nonce,cipher.update(value,'utf8'),cipher.final(),cipher.getAuthTag()]).toString('base64');}
export function unseal(value:string){const b=Buffer.from(value,'base64');const d=crypto.createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));d.setAuthTag(b.subarray(-16));return Buffer.concat([d.update(b.subarray(12,-16)),d.final()]).toString('utf8');}
function issue(email:string,kind:IdentityChallenge['kind'],scope:Partial<IdentityChallenge>={}){
 const token=crypto.randomBytes(32).toString('hex'),now=Date.now();
 const encryptedPayload=seal(JSON.stringify({token,kind}));
 db.identityChallenges=db.identityChallenges.filter(c=>c.expiresAt>now&&!c.usedAt&&!(c.email===email&&c.kind===kind&&c.tenantId===scope.tenantId));
 db.identityChallenges.push({id:id(),email,kind,tokenHash:hash(token),expiresAt:now+(kind==='INVITE'?86400000:1800000),...scope});
 db.emailJobs.push({id:id(),recipient:email,template:kind,encryptedPayload,status:'QUEUED',attempts:0,nextAttemptAt:now,createdAt:new Date().toISOString()});
 return demoMode()?{accepted:true,demoToken:token}:{accepted:true};
}
export function issueVerification(email:string){return issue(email,'VERIFY');}
const lookup=(token:string,kind:IdentityChallenge['kind'])=>db.identityChallenges.find(c=>c.tokenHash===hash(token)&&c.kind===kind&&!c.usedAt&&c.expiresAt>Date.now());
const tokenSchema=z.string().regex(/^[a-f0-9]{64}$/);
const passwordSchema=z.string().min(12).max(128);
const emailSchema=z.string().email().max(254).transform(s=>s.toLowerCase());
function base32(bytes:Buffer){const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let n=0,bits=0,out='';for(const b of bytes){n=(n<<8)|b;bits+=8;while(bits>=5){bits-=5;out+=alphabet[(n>>>bits)&31];}}if(bits)out+=alphabet[(n<<(5-bits))&31];return out;}
function totp(secret:Buffer,counter:number){const buf=Buffer.alloc(8);buf.writeBigUInt64BE(BigInt(counter));const digest=crypto.createHmac('sha1',secret).update(buf).digest();return String((digest.readUInt32BE(digest[digest.length-1]&15)&0x7fffffff)%1000000).padStart(6,'0');}
export function checkMfa(userId:string,code:unknown){
 const profile=db.mfaProfiles.find(p=>p.id===userId&&p.enabled);if(!profile)return true;
 if(typeof code!=='string'||code.length>64)return false;
 const recovery=profile.recoveryHashes.indexOf(hash(code));if(recovery>=0){profile.recoveryHashes.splice(recovery,1);return true;}
 return validateTotp(profile,code);
}
function validateTotp(profile:MfaProfile,code:string){
 if(!/^\d{6}$/.test(code))return false;
 const now=Math.floor(Date.now()/30000),secret=Buffer.from(unseal(profile.secret),'hex');
 for(const counter of [now-1,now,now+1])if(counter>profile.lastCounter&&crypto.timingSafeEqual(Buffer.from(totp(secret,counter)),Buffer.from(code))){profile.lastCounter=counter;return true;}
 return false;
}
export function attachIdentityRoutes(router:Router,requireAuth:RequestHandler){
 router.post('/auth/request-verification',(req,res)=>{
  const p=emailSchema.safeParse(req.body?.email);if(!p.success)return deny(res,400,'INVALID_EMAIL','Email tidak valid.');
  if(!demoMode()&&!emailConfigured())return deny(res,503,'EMAIL_NOT_CONFIGURED','Layanan email belum aktif.');
  const user=db.users.find(u=>u.email===p.data&&u.isActive);return res.status(202).json({data:user&&!user.emailVerifiedAt?issueVerification(user.email):{accepted:true}});
 });
 router.post('/auth/verify-email',(req,res)=>{
  const p=tokenSchema.safeParse(req.body?.token);const c=p.success&&lookup(p.data,'VERIFY');if(!c)return deny(res,400,'INVALID_TOKEN','Kode tidak valid atau kedaluwarsa.');
  const u=db.users.find(u=>u.email===c.email&&u.isActive);if(!u)return deny(res,400,'INVALID_TOKEN','Kode tidak valid.');
  u.emailVerifiedAt=new Date().toISOString();c.usedAt=Date.now();return res.json({data:{verified:true}});
 });
 router.post('/auth/request-reset',(req,res)=>{
  const p=emailSchema.safeParse(req.body?.email);if(!p.success)return deny(res,400,'INVALID_EMAIL','Email tidak valid.');
  if(!demoMode()&&!emailConfigured())return deny(res,503,'EMAIL_NOT_CONFIGURED','Layanan email belum aktif.');
  const u=db.users.find(u=>u.email===p.data&&u.isActive);return res.status(202).json({data:u?issue(u.email,'RESET'):{accepted:true}});
 });
 router.post('/auth/reset-password',(req,res)=>{
  const p=z.object({token:tokenSchema,password:passwordSchema}).safeParse(req.body);const c=p.success&&lookup(p.data.token,'RESET');if(!c||!p.success)return deny(res,400,'INVALID_TOKEN','Kode tidak valid atau kedaluwarsa.');
  const user=db.users.find(u=>u.email===c.email&&u.isActive);if(!user)return deny(res,400,'INVALID_TOKEN','Kode tidak valid.');
  user.passwordHash=db.hashPassword(p.data.password);user.emailVerifiedAt=new Date().toISOString();c.usedAt=Date.now();db.persistedSessions=db.persistedSessions.filter(s=>s.userId!==user.id);return res.json({data:{reset:true}});
 });
 router.post('/saas/invitations',requireAuth,(req,res)=>{
  const a=ctx(req);if(a.role!=='YAYASAN_ADMIN'||!tenantActive(a.tenantId))return deny(res,403,'FORBIDDEN','Admin aktif diperlukan.');
  const p=z.object({email:emailSchema,schoolId:z.string(),role:z.enum(['SCHOOL_PRINCIPAL','SCHOOL_ADMIN','HOMEROOM_TEACHER','TEACHER','PARENT_GUARDIAN','STUDENT','LIBRARIAN','CANTEEN_OPERATOR','FINANCE_OFFICER','PICKUP_OFFICER','SHUTTLE_DRIVER','SHUTTLE_ASSISTANT'])}).safeParse(req.body);if(!p.success)return deny(res,400,'INVALID_INPUT','Undangan tidak valid.');
  if(!db.schools.some(s=>s.id===p.data.schoolId&&s.tenantId===a.tenantId))return deny(res,403,'FORBIDDEN_SCHOOL','Sekolah tidak valid.');
  if(!demoMode()&&!emailConfigured())return deny(res,503,'EMAIL_NOT_CONFIGURED','Layanan email belum aktif.');
  return res.status(202).json({data:issue(p.data.email,'INVITE',{tenantId:a.tenantId,schoolId:p.data.schoolId,role:p.data.role})});
 });
 router.post('/auth/accept-invite',(req,res)=>{
  const p=z.object({token:tokenSchema,password:passwordSchema,name:z.string().trim().min(2).max(100),mfaCode:z.string().optional()}).safeParse(req.body);
  const c=p.success&&lookup(p.data.token,'INVITE');if(!p.success||!c||!c.tenantId||!c.schoolId||!c.role||!tenantActive(c.tenantId)||!db.schools.some(s=>s.id===c.schoolId&&s.tenantId===c.tenantId))return deny(res,400,'INVALID_TOKEN','Undangan tidak valid.');
  if(db.memberships.filter(m=>m.tenantId===c.tenantId&&m.status==='ACTIVE').length>=planFor(c.tenantId).maxUsers)return deny(res,409,'QUOTA_EXCEEDED','Kuota pengguna habis.');
  let user=db.users.find(u=>u.email===c.email);
  if(user){if(!user.isActive||!db.verifyPassword(p.data.password,user.passwordHash)||!checkMfa(user.id,p.data.mfaCode))return deny(res,401,'INVALID_CREDENTIALS','Kredensial akun tidak cocok.');}
  else{user={id:id(),email:c.email,name:p.data.name,passwordHash:db.hashPassword(p.data.password),isActive:true,createdAt:new Date().toISOString()};db.users.push(user);}
  if(!db.memberships.some(m=>m.userId===user!.id&&m.tenantId===c.tenantId&&m.schoolId===c.schoolId&&m.role===c.role&&m.status==='ACTIVE'))db.memberships.push({id:id(),userId:user.id,tenantId:c.tenantId,schoolId:c.schoolId,role:c.role,status:'ACTIVE',createdAt:new Date().toISOString()});
  user.emailVerifiedAt=new Date().toISOString();c.usedAt=Date.now();return res.json({data:{accepted:true}});
 });
 router.post('/auth/mfa/setup',requireAuth,(req,res)=>{
  const a=ctx(req);if(typeof req.body?.password!=='string'||req.body.password.length>128||!db.verifyPassword(req.body.password,a.user.passwordHash))return deny(res,401,'INVALID_CREDENTIALS','Password tidak cocok.');
  if(db.mfaProfiles.some(p=>p.id===a.user.id&&p.enabled))return deny(res,409,'MFA_ENABLED','MFA sudah aktif.');
  if(!demoMode()&&!/^[a-f0-9]{64}$/i.test(process.env.EDUMORA_IDENTITY_KEY||''))return deny(res,503,'MFA_NOT_CONFIGURED','MFA belum dikonfigurasi.');
  const secret=crypto.randomBytes(20);db.mfaProfiles=db.mfaProfiles.filter(p=>p.id!==a.user.id);db.mfaProfiles.push({id:a.user.id,secret:seal(secret.toString('hex')),enabled:false,lastCounter:-1,recoveryHashes:[]});
  return res.json({data:{secret:base32(secret),issuer:'Edumora'}});
 });
 router.get('/auth/mfa/status',requireAuth,(req,res)=>{
  const a=ctx(req);const p=db.mfaProfiles.find(x=>x.id===a.user.id);
  return res.json({data:{enabled:Boolean(p?.enabled),recoveryRemaining:p?.enabled?p.recoveryHashes.length:0}});
 });
 router.post('/auth/mfa/enable',requireAuth,(req,res)=>{
  const a=ctx(req);const p=db.mfaProfiles.find(p=>p.id===a.user.id&&!p.enabled);if(!p||typeof req.body?.code!=='string'||!validateTotp(p,req.body.code))return deny(res,400,'INVALID_CODE','Kode MFA tidak valid.');
  const recoveryCodes=Array.from({length:8},()=>crypto.randomBytes(12).toString('hex'));p.recoveryHashes=recoveryCodes.map(hash);p.enabled=true;db.persistedSessions=db.persistedSessions.filter(s=>s.userId!==a.user.id);return res.json({data:{recoveryCodes}});
 });
 router.post('/auth/mfa/disable',requireAuth,(req,res)=>{
  const a=ctx(req);
  if(typeof req.body?.password!=='string'||req.body.password.length>128||!db.verifyPassword(req.body.password,a.user.passwordHash))return deny(res,401,'INVALID_CREDENTIALS','Password tidak cocok.');
  const p=db.mfaProfiles.find(x=>x.id===a.user.id&&x.enabled);if(!p)return deny(res,404,'MFA_NOT_ENABLED','MFA tidak sedang aktif.');
  if(!checkMfa(a.user.id,req.body?.code))return deny(res,400,'INVALID_CODE','Kode MFA atau kode pemulihan tidak valid.');
  db.mfaProfiles=db.mfaProfiles.filter(x=>x.id!==a.user.id);
  db.addAuditLog({tenantId:a.tenantId,schoolId:a.schoolId,userId:a.user.id,userName:a.user.name,action:'MFA_DISABLED',resource:'user',resourceId:a.user.id,details:{}});
  return res.json({data:{disabled:true}});
 });
}

import {randomUUID,randomBytes} from 'node:crypto';
import {resolveTxt} from 'node:dns/promises';
import {z} from 'zod';
import type {Router,RequestHandler,Request} from 'express';
import type {AuthContext} from './auth.ts';
import {db} from './db.ts';
import {deny,tenantActive,planFor} from './scope.ts';
export interface PrivacyRequest {id:string;tenantId:string;userId:string;kind:'ACCESS'|'RECTIFY'|'DELETE'|'WITHDRAW_CONSENT';description:string;status:'OPEN'|'IN_REVIEW'|'RESOLVED'|'DECLINED';decision?:string;createdAt:string;updatedAt:string}
export interface DomainClaim {id:string;tenantId:string;schoolId:string;domain:string;challenge:string;status:'PENDING'|'VERIFIED';createdAt:string;verifiedAt?:string}
const ctx=(r:Request)=>(r as any).auth as AuthContext;
const now=()=>new Date().toISOString();
const domainInput=z.string().trim().toLowerCase().max(253).regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/).refine(x=>!x.endsWith('.local')&&!x.endsWith('.localhost')&&!x.endsWith('.test'));
export function attachGovernanceRoutes(router:Router,requireAuth:RequestHandler){
 router.get('/saas/privacy',requireAuth,(req,res)=>{const a=ctx(req);return res.json({data:db.privacyRequests.filter(r=>r.tenantId===a.tenantId&&(a.role==='YAYASAN_ADMIN'||r.userId===a.user.id)).map(r=>({...r,canExport:r.userId===a.user.id&&r.kind==='ACCESS'&&r.status==='RESOLVED'}))});});
 router.post('/saas/privacy',requireAuth,(req,res)=>{
  const a=ctx(req);const p=z.object({kind:z.enum(['ACCESS','RECTIFY','DELETE','WITHDRAW_CONSENT']),description:z.string().trim().min(5).max(2000)}).safeParse(req.body);if(!p.success)return deny(res,400,'INVALID_INPUT','Permintaan hak data tidak valid.');
  if(db.privacyRequests.filter(r=>r.tenantId===a.tenantId&&r.userId===a.user.id&&['OPEN','IN_REVIEW'].includes(r.status)).length>=5)return deny(res,409,'REQUEST_LIMIT','Permintaan aktif mencapai batas.');
  const row={id:randomUUID(),tenantId:a.tenantId,userId:a.user.id,...p.data,status:'OPEN' as const,createdAt:now(),updatedAt:now()};db.privacyRequests.push(row);return res.status(201).json({data:row});
 });
 router.get('/saas/privacy/:id/export',requireAuth,(req,res)=>{
  const a=ctx(req);
  const r=db.privacyRequests.find(x=>x.id===req.params.id&&x.tenantId===a.tenantId&&x.userId===a.user.id&&x.kind==='ACCESS'&&x.status==='RESOLVED');
  if(!r)return deny(res,404,'NOT_FOUND','Ekspor belum tersedia.');
  // Account-scoped disclosure; school records involving other subjects require manual review.
  const data={account:{id:a.user.id,name:a.user.name,email:a.user.email,phone:a.user.phone,createdAt:a.user.createdAt},memberships:db.memberships.filter(m=>m.tenantId===a.tenantId&&m.userId===a.user.id),requests:db.privacyRequests.filter(x=>x.tenantId===a.tenantId&&x.userId===a.user.id),tickets:db.supportTickets.filter(t=>t.tenantId===a.tenantId&&t.userId===a.user.id)};
  db.addAuditLog({tenantId:a.tenantId,schoolId:a.schoolId,userId:a.user.id,userName:a.user.name,action:'PRIVACY_EXPORT',resource:'privacy',resourceId:r.id,details:{}});
  res.setHeader('Cache-Control','no-store');return res.json({data});
 });
 router.patch('/saas/privacy/:id',requireAuth,(req,res)=>{
  const a=ctx(req);if(a.role!=='YAYASAN_ADMIN')return deny(res,403,'FORBIDDEN','Admin yayasan diperlukan.');
  const r=db.privacyRequests.find(x=>x.id===req.params.id&&x.tenantId===a.tenantId);if(!r)return deny(res,404,'NOT_FOUND','Permintaan tidak ditemukan.');
  const p=z.object({status:z.enum(['IN_REVIEW','RESOLVED','DECLINED']),decision:z.string().trim().min(5).max(2000)}).safeParse(req.body);if(!p.success||!['OPEN','IN_REVIEW'].includes(r.status))return deny(res,400,'INVALID_STATE','Status atau keputusan tidak valid.');
  if(r.kind==='DELETE'&&p.data.status==='RESOLVED')return deny(res,409,'FULFILLMENT_REQUIRED','Penghapusan memerlukan tindakan penonaktifan akses terpisah dan retensi data yang direview.');
  // Deletion is a reviewed workflow, not an irreversible automatic action.
  Object.assign(r,p.data,{updatedAt:now()});db.addAuditLog({tenantId:a.tenantId,schoolId:a.schoolId,userId:a.user.id,userName:a.user.name,action:'PRIVACY_REQUEST_REVIEW',resource:'privacy',resourceId:r.id,details:{status:r.status}});return res.json({data:r});
 });
 router.post('/saas/privacy/:id/revoke-access',requireAuth,(req,res)=>{
  const a=ctx(req);if(a.role!=='YAYASAN_ADMIN')return deny(res,403,'FORBIDDEN','Admin yayasan diperlukan.');
  const p=z.object({confirmation:z.literal('REVOKE_TENANT_ACCESS'),decision:z.string().trim().min(10).max(1000)}).safeParse(req.body);
  if(!p.success)return deny(res,400,'INVALID_CONFIRMATION','Konfirmasi tidak valid.');
  const r=db.privacyRequests.find(x=>x.id===req.params.id&&x.tenantId===a.tenantId&&x.kind==='DELETE'&&x.status==='IN_REVIEW');
  if(!r||r.userId===a.user.id)return deny(res,409,'INVALID_STATE','Permintaan tidak dapat diproses sendiri.');
  if(db.memberships.some(m=>m.tenantId===a.tenantId&&m.userId===r.userId&&m.role==='YAYASAN_ADMIN'&&m.status==='ACTIVE')&&!db.memberships.some(m=>m.tenantId===a.tenantId&&m.userId!==r.userId&&m.role==='YAYASAN_ADMIN'&&m.status==='ACTIVE'))return deny(res,409,'LAST_OWNER','Pemilik terakhir tidak dapat dicabut.');
  for(const m of db.memberships)if(m.tenantId===a.tenantId&&m.userId===r.userId)m.status='REVOKED';
  db.persistedSessions=db.persistedSessions.filter(s=>s.tenantId!==a.tenantId||s.userId!==r.userId);
  db.ssoBindings=db.ssoBindings.filter(s=>s.tenantId!==a.tenantId||s.userId!==r.userId);
  // The underlying records are retained for lawful reviewed retention; do not mark deletion completed.
  r.decision='Akses tenant dicabut. Penghapusan/retensi data masih perlu review. '+p.data.decision;r.updatedAt=now();
  db.addAuditLog({tenantId:a.tenantId,schoolId:a.schoolId,userId:a.user.id,userName:a.user.name,action:'PRIVACY_ACCESS_REVOKED',resource:'privacy',resourceId:r.id,details:{}});return res.json({data:r});
 });
 router.get('/saas/domains',requireAuth,(req,res)=>{const a=ctx(req);if(a.role!=='YAYASAN_ADMIN')return deny(res,403,'FORBIDDEN','Admin yayasan diperlukan.');return res.json({data:db.domainClaims.filter(d=>d.tenantId===a.tenantId)});});
 router.post('/saas/domains',requireAuth,(req,res)=>{
  const a=ctx(req);if(a.role!=='YAYASAN_ADMIN'||!tenantActive(a.tenantId)||!planFor(a.tenantId).modules.includes('M24'))return deny(res,403,'FORBIDDEN','Paket atau akses tidak tersedia.');
  const p=z.object({schoolId:z.string(),domain:domainInput}).safeParse(req.body);if(!p.success)return deny(res,400,'INVALID_DOMAIN','Nama domain tidak valid.');
  if(!db.schools.some(s=>s.id===p.data.schoolId&&s.tenantId===a.tenantId))return deny(res,403,'FORBIDDEN_SCHOOL','Sekolah tidak ditemukan.');
  if(db.domainClaims.some(d=>d.domain===p.data.domain))return deny(res,409,'DOMAIN_UNAVAILABLE','Domain sudah diklaim.');
  if(db.domainClaims.filter(d=>d.tenantId===a.tenantId&&d.schoolId===p.data.schoolId).length>=3)return deny(res,409,'DOMAIN_LIMIT','Batas klaim domain tercapai.');
  const row={id:randomUUID(),tenantId:a.tenantId,...p.data,challenge:'edumora-verification='+randomBytes(24).toString('hex'),status:'PENDING' as const,createdAt:now()};db.domainClaims.push(row);return res.status(201).json({data:{...row,txtName:'_edumora.'+row.domain}});
 });
 router.post('/saas/domains/:id/verify',requireAuth,async(req,res)=>{
  const a=ctx(req);if(a.role!=='YAYASAN_ADMIN'||!tenantActive(a.tenantId))return deny(res,403,'FORBIDDEN','Admin aktif diperlukan.');
  const row=db.domainClaims.find(d=>d.id===req.params.id&&d.tenantId===a.tenantId);if(!row)return deny(res,404,'NOT_FOUND','Klaim tidak ditemukan.');
  try{
   const records=await Promise.race([resolveTxt('_edumora.'+row.domain),new Promise<string[][]>((_,reject)=>setTimeout(()=>reject(Error('DNS timeout')),5000))]);
   if(!records.some(r=>r.join('')===row.challenge))return deny(res,409,'DNS_NOT_VERIFIED','Record TXT belum cocok.');
   row.status='VERIFIED';row.verifiedAt=now();const website=db.schoolWebsites.find(s=>s.schoolId===row.schoolId&&s.tenantId===a.tenantId);if(website)website.domain=row.domain;
   return res.json({data:{...row,routingReady:false}});
  }catch{return deny(res,409,'DNS_NOT_VERIFIED','Record TXT belum dapat diverifikasi.');}
 });
 router.delete('/saas/domains/:id',requireAuth,(req,res)=>{
   const a=ctx(req);if(a.role!=='YAYASAN_ADMIN'||!tenantActive(a.tenantId))return deny(res,403,'FORBIDDEN','Admin aktif diperlukan.');
   const idx=db.domainClaims.findIndex(d=>d.id===req.params.id&&d.tenantId===a.tenantId);if(idx===-1)return deny(res,404,'NOT_FOUND','Klaim domain tidak ditemukan.');
   const [removed]=db.domainClaims.splice(idx,1);
   const website=db.schoolWebsites.find(s=>s.schoolId===removed.schoolId&&s.tenantId===a.tenantId&&s.domain===removed.domain);
   if(website)website.domain='';
   db.addAuditLog({tenantId:a.tenantId,schoolId:removed.schoolId,userId:a.user.id,userName:a.user.name,action:'DOMAIN_CLAIM_DELETED',resource:'domain',resourceId:removed.id,details:{domain:removed.domain}});
   return res.json({data:{id:removed.id,deleted:true}});
  });
}

import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import type {Router,RequestHandler,Request} from 'express';
import type {AuthContext} from './auth.ts';
import {db} from './db.ts';
import {deny,ownsStudent} from './scope.ts';
export interface SchoolEvent {id:string;tenantId:string;schoolId:string;title:string;description:string;kind:'EVENT'|'EXTRACURRICULAR';startAt:string;endAt:string;capacity:number;requiresGuardianConsent:boolean;status:'OPEN'|'CLOSED'|'CANCELLED';createdAt:string}
export interface EventRegistration {id:string;tenantId:string;schoolId:string;eventId:string;studentId:string;registeredBy:string;guardianId?:string;consentAt?:string;status:'REGISTERED'|'ATTENDED'|'CANCELLED';createdAt:string}
const ctx=(r:Request)=>(r as any).auth as AuthContext;
const admin=(a:AuthContext)=>['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN'].includes(a.role);
export function attachEventRoutes(router:Router,requireAuth:RequestHandler){
 router.get('/schools/:schoolId/events',requireAuth,(req,res)=>{
  const a=ctx(req),schoolId=req.params.schoolId;
  const events=db.schoolEvents.filter(e=>e.schoolId===schoolId&&e.tenantId===a.tenantId&&(admin(a)||e.status==='OPEN'||db.eventRegistrations.some(r=>r.eventId===e.id&&ownsStudent(a,r.studentId))));
  const registrations=db.eventRegistrations.filter(e=>e.schoolId===schoolId&&e.tenantId===a.tenantId&&(admin(a)||ownsStudent(a,e.studentId)));
  const eligibleStudents=db.students.filter(s=>s.schoolId===schoolId&&s.tenantId===a.tenantId&&s.status==='ACTIVE'&&(admin(a)||ownsStudent(a,s.id))).map(s=>({id:s.id,name:s.fullName}));
  return res.json({data:{events,registrations,eligibleStudents}});
 });
 router.post('/schools/:schoolId/events',requireAuth,(req,res)=>{
  const a=ctx(req);if(!admin(a))return deny(res,403,'FORBIDDEN','Admin sekolah diperlukan.');
  const p=z.object({title:z.string().trim().min(3).max(100),description:z.string().max(2000),kind:z.enum(['EVENT','EXTRACURRICULAR']),startAt:z.iso.datetime({offset:true}),endAt:z.iso.datetime({offset:true}),capacity:z.number().int().positive().max(10000),requiresGuardianConsent:z.boolean().default(true)}).safeParse(req.body);
  if(!p.success||Date.parse(p.data.startAt)>=Date.parse(p.data.endAt)||Date.parse(p.data.endAt)<=Date.now())return deny(res,400,'INVALID_INPUT','Jadwal atau kapasitas tidak valid.');
  const row={id:randomUUID(),tenantId:a.tenantId,schoolId:req.params.schoolId,...p.data,status:'OPEN' as const,createdAt:new Date().toISOString()};db.schoolEvents.push(row);return res.status(201).json({data:row});
 });
 router.post('/schools/:schoolId/events/:id/register',requireAuth,(req,res)=>{
  const a=ctx(req);const schoolId=req.params.schoolId;
  const event=db.schoolEvents.find(e=>e.id===req.params.id&&e.schoolId===schoolId&&e.tenantId===a.tenantId);
  if(!event||event.status!=='OPEN'||Date.parse(event.startAt)<=Date.now())return deny(res,409,'EVENT_CLOSED','Pendaftaran tidak tersedia.');
  const p=z.object({studentId:z.string(),consent:z.boolean().default(false)}).safeParse(req.body);if(!p.success)return deny(res,400,'INVALID_INPUT','Data siswa tidak valid.');
  const s=db.students.find(s=>s.id===p.data.studentId&&s.schoolId===schoolId&&s.tenantId===a.tenantId&&s.status==='ACTIVE');
  if(!s||!ownsStudent(a,s.id))return deny(res,403,'FORBIDDEN_STUDENT','Akses siswa ditolak.');
  const guardian=a.role==='PARENT_GUARDIAN'?db.guardians.find(g=>g.tenantId===a.tenantId&&g.userId===a.user.id&&db.studentGuardians.some(l=>l.guardianId===g.id&&l.studentId===s.id)):undefined;
  if(event.requiresGuardianConsent&&(!guardian||!p.data.consent))return deny(res,403,'CONSENT_REQUIRED','Persetujuan wali diperlukan.');
  const rows=db.eventRegistrations.filter(r=>r.eventId===event.id&&r.status!=='CANCELLED');
  if(rows.some(r=>r.studentId===s.id))return deny(res,409,'ALREADY_REGISTERED','Siswa sudah terdaftar.');
  if(rows.length>=event.capacity)return deny(res,409,'EVENT_FULL','Kuota kegiatan penuh.');
  const row={id:randomUUID(),tenantId:a.tenantId,schoolId,eventId:event.id,studentId:s.id,registeredBy:a.user.id,guardianId:guardian?.id,consentAt:guardian&&p.data.consent?new Date().toISOString():undefined,status:'REGISTERED' as const,createdAt:new Date().toISOString()};db.eventRegistrations.push(row);return res.status(201).json({data:row});
 });
 router.patch('/schools/:schoolId/events/:id/registrations/:registrationId',requireAuth,(req,res)=>{
  const a=ctx(req),schoolId=req.params.schoolId;
  const event=db.schoolEvents.find(e=>e.id===req.params.id&&e.schoolId===schoolId&&e.tenantId===a.tenantId);
  const row=event&&db.eventRegistrations.find(r=>r.id===req.params.registrationId&&r.eventId===event.id&&r.schoolId===schoolId&&r.tenantId===a.tenantId);
  if(!event||!row)return deny(res,404,'NOT_FOUND','Pendaftaran tidak ditemukan.');
  const p=z.enum(['ATTENDED','CANCELLED']).safeParse(req.body?.status);if(!p.success||row.status!=='REGISTERED'||event.status==='CANCELLED')return deny(res,409,'INVALID_STATE','Status pendaftaran tidak valid.');
  if(p.data==='ATTENDED'){
   if(!admin(a))return deny(res,403,'FORBIDDEN','Hanya admin sekolah dapat mencatat presensi.');
   if(Date.now()<Date.parse(event.startAt)||Date.now()>Date.parse(event.endAt)+86400000)return deny(res,409,'OUTSIDE_EVENT','Presensi belum dibuka atau sudah ditutup.');
  }else{
   if(!admin(a)&&!ownsStudent(a,row.studentId))return deny(res,403,'FORBIDDEN','Akses pendaftaran ditolak.');
   if(Date.now()>=Date.parse(event.startAt))return deny(res,409,'EVENT_STARTED','Kegiatan sudah dimulai.');
  }
  row.status=p.data;db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'EVENT_REGISTRATION_'+p.data,resource:'eventRegistration',resourceId:row.id,details:{eventId:event.id}});return res.json({data:row});
 });
 router.patch('/schools/:schoolId/events/:id/status',requireAuth,(req,res)=>{
  const a=ctx(req);if(!admin(a))return deny(res,403,'FORBIDDEN','Admin diperlukan.');
  const row=db.schoolEvents.find(e=>e.id===req.params.id&&e.schoolId===req.params.schoolId&&e.tenantId===a.tenantId);if(!row)return deny(res,404,'NOT_FOUND','Kegiatan tidak ditemukan.');
  const p=z.enum(['CLOSED','CANCELLED']).safeParse(req.body?.status);if(!p.success||row.status==='CANCELLED')return deny(res,400,'INVALID_STATUS','Status tidak valid.');
  row.status=p.data;if(row.status==='CANCELLED')db.eventRegistrations.filter(r=>r.eventId===row.id&&r.status==='REGISTERED').forEach(r=>r.status='CANCELLED');return res.json({data:row});
 });
}

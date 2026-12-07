import {db,type CalendarException} from './db.ts';
import {classAccess,deny} from './scope.ts';
import type {AuthContext} from './auth.ts';
import type {Router,RequestHandler} from 'express';
import {randomUUID} from 'node:crypto';
import {z} from 'zod';
const days=['MINGGU','SENIN','SELASA','RABU','KAMIS','JUMAT','SABTU'];
const weekday=(date:string)=>days[new Date(date+'T12:00:00Z').getUTCDay()];
const time=z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const input=z.discriminatedUnion('kind',[
 z.object({kind:z.literal('HOLIDAY'),date:z.iso.date(),title:z.string().trim().min(1).max(120)}),
 z.object({kind:z.literal('CANCEL'),date:z.iso.date(),title:z.string().trim().min(1).max(120),slotId:z.string()}),
 z.object({kind:z.literal('REPLACE'),date:z.iso.date(),title:z.string().trim().min(1).max(120),slotId:z.string(),startTime:time,endTime:time,roomName:z.string().trim().min(1).max(100)})
]);
export function attachCalendarRoutes(router:Router,auth:RequestHandler){
 router.get('/schools/:schoolId/timetables/exceptions',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const p=z.object({from:z.iso.date(),to:z.iso.date()}).safeParse(req.query);
  if(!p.success||p.data.from>p.data.to||Date.parse(p.data.to)-Date.parse(p.data.from)>366*86400000)return deny(res,400,'INVALID_RANGE','Rentang kalender tidak valid.');
  res.json({data:db.calendarExceptions.filter(e=>e.tenantId===a.tenantId&&e.schoolId===req.params.schoolId&&e.date>=p.data.from&&e.date<=p.data.to&&(!e.slotId||db.timetableSlots.some(s=>s.id===e.slotId&&s.tenantId===a.tenantId&&s.schoolId===e.schoolId&&classAccess(a,s.classroomId))))});
 });
 router.post('/schools/:schoolId/timetables/exceptions',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const schoolId=req.params.schoolId;const p=input.safeParse(req.body);
  if(!p.success)return deny(res,400,'INVALID_EXCEPTION','Perubahan jadwal tidak valid.');
  const v=p.data;const same=(r:{tenantId:string;schoolId:string})=>r.tenantId===a.tenantId&&r.schoolId===schoolId;
  const existing=db.calendarExceptions.filter(e=>same(e)&&e.date===v.date);
  if(existing.some(e=>v.kind==='HOLIDAY'?e.kind==='HOLIDAY':e.slotId===v.slotId))return deny(res,409,'EXCEPTION_EXISTS','Perubahan sudah ada, hapus sebelum mengganti.');
  if(v.kind!=='HOLIDAY'){
   const slot=db.timetableSlots.find(s=>same(s)&&s.id===v.slotId&&s.dayOfWeek===weekday(v.date));
   if(!slot)return deny(res,400,'INVALID_SLOT','Jadwal tidak sesuai tanggal.');
   if(v.kind==='REPLACE'){
    if(v.startTime>=v.endTime)return deny(res,400,'INVALID_TIME','Jam selesai harus setelah mulai.');
    const clash=db.timetableSlots.filter(s=>same(s)&&s.id!==slot.id&&s.dayOfWeek===slot.dayOfWeek&&s.academicYearId===slot.academicYearId).some(s=>{
     const e=existing.find(e=>e.slotId===s.id);if(e?.kind==='CANCEL')return false;
     const start=e?.startTime||s.startTime,end=e?.endTime||s.endTime,room=e?.roomName||s.roomName;
     return v.startTime<end&&v.endTime>start&&(s.classroomId===slot.classroomId||s.teacherId===slot.teacherId||room.toLowerCase()===v.roomName.toLowerCase());
    });
    if(clash)return deny(res,409,'SCHEDULE_CLASH','Kelas, guru atau ruang bertabrakan.');
   }
  }
  const row:CalendarException={id:randomUUID(),tenantId:a.tenantId,schoolId,...v,createdBy:a.user.id,createdAt:new Date().toISOString()};db.calendarExceptions.push(row);
  db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'CALENDAR_EXCEPTION_CREATED',resource:'calendar',resourceId:row.id,details:{kind:row.kind,date:row.date}});
  return res.status(201).json({data:row});
 });
 router.delete('/schools/:schoolId/timetables/exceptions/:exceptionId',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const i=db.calendarExceptions.findIndex(e=>e.id===req.params.exceptionId&&e.tenantId===a.tenantId&&e.schoolId===req.params.schoolId);
  if(i<0)return deny(res,404,'NOT_FOUND','Perubahan tidak tersedia.');
  db.calendarExceptions.splice(i,1);db.addAuditLog({tenantId:a.tenantId,schoolId:req.params.schoolId,userId:a.user.id,userName:a.user.name,action:'CALENDAR_EXCEPTION_DELETED',resource:'calendar',resourceId:req.params.exceptionId,details:{}});return res.json({data:{deleted:true}});
 });
}

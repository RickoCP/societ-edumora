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
  if(v.kind!=='HOLIDAY'&&existing.some(e=>e.kind==='HOLIDAY'))return deny(res,409,'HOLIDAY_CONFLICT','Tanggal sudah ditetapkan sebagai hari libur.');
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
 router.get('/schools/:schoolId/timetables/export.ics',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const schoolId=req.params.schoolId;
  const p=z.object({from:z.iso.date(),to:z.iso.date(),classroomId:z.string().optional()}).safeParse(req.query);
  if(!p.success||p.data.from>p.data.to||Date.parse(p.data.to)-Date.parse(p.data.from)>93*86400000)return deny(res,400,'INVALID_RANGE','Rentang ekspor ICS maksimal 93 hari.');
  const same=(r:{tenantId:string;schoolId:string})=>r.tenantId===a.tenantId&&r.schoolId===schoolId;
  const esc=(v:string)=>v.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
  const slots=db.timetableSlots.filter(s=>same(s)&&classAccess(a,s.classroomId)&&(!p.data.classroomId||s.classroomId===p.data.classroomId));
  const excs=db.calendarExceptions.filter(e=>same(e)&&e.date>=p.data.from&&e.date<=p.data.to);
  const events=db.schoolEvents.filter(ev=>same(ev)&&ev.status!=='CANCELLED'&&ev.startAt.slice(0,10)<=p.data.to&&ev.endAt.slice(0,10)>=p.data.from);
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Edumora//Academic Calendar//ID','CALSCALE:GREGORIAN'];
  const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
  const startMs=Date.parse(p.data.from+'T12:00:00Z'),endMs=Date.parse(p.data.to+'T12:00:00Z');
  for(let ms=startMs;ms<=endMs;ms+=86400000){
   const d=new Date(ms).toISOString().slice(0,10);const wd=weekday(d);const compact=d.replaceAll('-','');
   const holiday=excs.find(e=>e.date===d&&e.kind==='HOLIDAY');
   if(holiday){
    lines.push('BEGIN:VEVENT','UID:'+esc('hol-'+holiday.id+'@edumora'),'DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+compact,'SUMMARY:'+esc(holiday.title+' (Libur)'),'END:VEVENT');
    continue;
   }
   for(const s of slots){
    if(s.dayOfWeek!==wd)continue;
    const ex=excs.find(e=>e.date===d&&e.slotId===s.id);
    if(ex?.kind==='CANCEL')continue;
    const st=(ex?.kind==='REPLACE'&&ex.startTime?ex.startTime:s.startTime).replace(':','')+'00';
    const en=(ex?.kind==='REPLACE'&&ex.endTime?ex.endTime:s.endTime).replace(':','')+'00';
    const room=ex?.kind==='REPLACE'&&ex.roomName?ex.roomName:s.roomName;
    const subj=db.subjects.find(x=>same(x)&&x.id===s.subjectId)?.name||'Pelajaran';
    const cls=db.classrooms.find(x=>same(x)&&x.id===s.classroomId)?.name||s.classroomId;
    lines.push('BEGIN:VEVENT','UID:'+esc('slot-'+s.id+'-'+compact+'@edumora'),'DTSTAMP:'+stamp,'DTSTART:'+compact+'T'+st,'DTEND:'+compact+'T'+en,'SUMMARY:'+esc(subj+' - '+cls+(ex?.kind==='REPLACE'?' (Diubah)':'')),'LOCATION:'+esc(room),'END:VEVENT');
   }
  }
  for(const ev of events){
   const dtStart=ev.startAt.replace(/[-:]/g,'').slice(0,15)+'Z';
   const dtEnd=ev.endAt.replace(/[-:]/g,'').slice(0,15)+'Z';
   lines.push('BEGIN:VEVENT','UID:'+esc('evt-'+ev.id+'@edumora'),'DTSTAMP:'+stamp,'DTSTART:'+dtStart,'DTEND:'+dtEnd,'SUMMARY:'+esc(ev.title+' ('+ev.kind+')'),'DESCRIPTION:'+esc(ev.description||''),'END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  res.setHeader('Content-Type','text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition','attachment; filename="kalender-akademik.ics"');
  res.setHeader('X-Content-Type-Options','nosniff');
  return res.send(lines.join('\r\n'));
 });
}


import {randomUUID} from 'node:crypto';
import {z} from 'zod';
import type {Router,RequestHandler} from 'express';
import type {AuthContext} from './auth.ts';
import {db} from './db.ts';
import {classAccess,deny,planFor} from './scope.ts';
const input=z.object({items:z.array(z.object({sessionId:z.string().min(1).max(150),studentId:z.string().min(1).max(150),status:z.enum(['HADIR','TERLAMBAT','SAKIT','IZIN','ALFA'])})).min(1).max(100)});
export function attachOfflineAttendance(router:Router,auth:RequestHandler){
 router.post('/schools/:schoolId/attendance/offline-batch',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext,schoolId=req.params.schoolId;
  if(!planFor(a.tenantId).modules.includes('M49'))return deny(res,403,'PLAN_REQUIRED','Paket tidak mendukung presensi offline.');
  const p=input.safeParse(req.body);if(!p.success)return deny(res,400,'INVALID_BATCH','Data antrean tidak valid.');
  const seen=new Set<string>();if(p.data.items.some(i=>{const key=JSON.stringify([i.sessionId,i.studentId]);if(seen.has(key))return true;seen.add(key);return false;}))return deny(res,400,'DUPLICATE_ITEM','Duplikasi item batch.');
  const results=p.data.items.map(i=>{
   const session=db.attendanceSessions.find(s=>s.id===i.sessionId&&s.tenantId===a.tenantId&&s.schoolId===schoolId);
   const student=db.students.find(s=>s.id===i.studentId&&s.tenantId===a.tenantId&&s.schoolId===schoolId&&s.status==='ACTIVE');
   if(!session||!student||session.classroomId!==student.classroomId||!classAccess(a,session.classroomId))return {...i,result:'REJECTED'};
   const existing=db.attendanceRecords.find(r=>r.tenantId===a.tenantId&&r.schoolId===schoolId&&r.sessionId===session.id&&r.studentId===student.id);
   if(existing)return {...i,result:existing.status===i.status?'ALREADY_RECORDED':'CONFLICT'};
   if(session.isClosed||Date.now()-Date.parse(session.createdAt)>72*3600000)return {...i,result:'SESSION_CLOSED'};
   db.attendanceRecords.push({id:randomUUID(),tenantId:a.tenantId,schoolId,sessionId:session.id,studentId:student.id,status:i.status,checkInTime:new Date().toISOString(),method:'MANUAL',recordedBy:a.user.id});
   return {...i,result:'RECORDED'};
  });
  db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'OFFLINE_ATTENDANCE_SYNC',resource:'attendance',resourceId:schoolId,details:{count:results.length,recorded:results.filter(x=>x.result==='RECORDED').length}});
  return res.json({data:results});
 });
}

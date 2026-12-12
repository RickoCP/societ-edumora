import {randomUUID,createHash} from 'node:crypto';
import {z} from 'zod';
import {db} from './db.ts';
import type {Router,RequestHandler} from 'express';
import type {AuthContext} from './auth.ts';
import {classAccess,deny,planFor} from './scope.ts';
import {schoolDay} from './move-model.ts';
import {notifyMove} from './move.ts';
const root='/schools/:schoolId/transport/move';
const schema=z.object({items:z.array(z.object({clientId:z.string().uuid(),kind:z.enum(['READY','BOARD','ABSENT']),resourceId:z.string().min(1).max(120),studentId:z.string().min(1).max(120),at:z.number().int(),verified:z.literal(true)})).min(1).max(50)});
export function attachMoveOffline(router:Router,auth:RequestHandler){
 router.post(root+'/offline-sync',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext,schoolId=req.params.schoolId;
  if(!planFor(a.tenantId).modules.includes('M49'))return deny(res,403,'PLAN_REQUIRED','Paket tidak mendukung sinkronisasi offline.');
  const admin=['SCHOOL_ADMIN','SCHOOL_PRINCIPAL','YAYASAN_ADMIN'].includes(a.role),operator=admin||a.role==='PICKUP_OFFICER',teacher=['TEACHER','HOMEROOM_TEACHER'].includes(a.role),crew=['SHUTTLE_DRIVER','SHUTTLE_ASSISTANT'].includes(a.role);
  if(!operator&&!teacher&&!crew)return deny(res,403,'FORBIDDEN','Khusus petugas transportasi.');
  const p=schema.safeParse(req.body);if(!p.success||new Set(p.data.items.map(i=>i.clientId)).size!==p.data.items.length)return deny(res,400,'INVALID_BATCH','Antrean offline tidak valid.');
  const scope=(r:{tenantId:string;schoolId:string})=>r.tenantId===a.tenantId&&r.schoolId===schoolId;
  const results=p.data.items.map(i=>{
   const fingerprint=createHash('sha256').update(JSON.stringify(i)).digest('hex'),existing=db.moveOfflineReceipts.find(r=>scope(r)&&r.userId===a.user.id&&r.clientId===i.clientId);
   if(existing)return {clientId:i.clientId,result:existing.fingerprint===fingerprint?existing.result==='APPLIED'?'ALREADY_APPLIED':existing.result:'CONFLICT'};
   // Only same-day or current active trip confirmations. Never sync release/handover, trip end, code, QR or GPS history.
   let result:'APPLIED'|'ALREADY_APPLIED'|'CONFLICT'='CONFLICT';
   const student=db.students.find(s=>scope(s)&&s.id===i.studentId&&s.status==='ACTIVE');
   if(student&&i.at<=Date.now()+5000&&i.at>=Date.now()-12*3600000){
    if(i.kind==='READY'){
     const r=db.pickupRequests.find(r=>scope(r)&&r.id===i.resourceId&&r.studentIds.includes(i.studentId));
     if(r&&r.date===schoolDay()&&schoolDay(new Date(i.at))===r.date&&i.at>=Date.parse(r.createdAt)&&(operator||teacher&&classAccess(a,student.classroomId))){
      if(r.readyIds.includes(i.studentId))result='ALREADY_APPLIED';
      else if(['REQUESTED','ARRIVED'].includes(r.status)){r.readyIds.push(i.studentId);result='APPLIED';if(r.studentIds.every(x=>r.readyIds.includes(x)))notifyMove(a,schoolId,r.studentIds,'Siswa sudah siap dijemput. Tunggu arahan petugas.');}
     }
    }else{
     const t=db.shuttleTrips.find(t=>scope(t)&&t.id===i.resourceId&&t.status==='ACTIVE'&&(admin||a.role==='SHUTTLE_DRIVER'&&t.driverId===a.user.id||a.role==='SHUTTLE_ASSISTANT'&&t.assistantId===a.user.id));
     const pax=t?.passengers.find(s=>s.studentId===i.studentId),target=i.kind==='BOARD'?'BOARDED':'ABSENT';
     if(t&&pax&&t.startedAt&&i.at>=Date.parse(t.startedAt)){
      if(pax.status===target)result='ALREADY_APPLIED';
      else if(pax.status==='WAITING'){pax.status=target;if(target==='BOARDED')pax.boardedAt=new Date(i.at).toISOString();result='APPLIED';notifyMove(a,schoolId,[i.studentId],target==='BOARDED'?'Siswa dikonfirmasi naik kendaraan (sinkronisasi offline).':'Siswa dicatat tidak naik shuttle.');}
     }
    }
   }
   db.moveOfflineReceipts.push({id:randomUUID(),tenantId:a.tenantId,schoolId,userId:a.user.id,clientId:i.clientId,fingerprint,createdAt:new Date().toISOString(),result});
   if(result==='APPLIED')db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'MOVE_OFFLINE_'+i.kind,resource:'edumora-move',resourceId:i.resourceId,details:{studentId:i.studentId,recordedAt:new Date(i.at).toISOString()}});
   return {clientId:i.clientId,result};
  });
  return res.json({data:{results}});
 });
}

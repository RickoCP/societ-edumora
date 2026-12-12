import {z} from 'zod';
import type {Router,RequestHandler} from 'express';
import type {AuthContext} from './auth.ts';
import {db} from './db.ts';
import {demoMode,deny} from './scope.ts';
import {optimizeStops,optimizeFleetVrp,buildMoveAssistantReport} from './move-intelligence.ts';

const isAdmin=(a:AuthContext)=>['SCHOOL_ADMIN','SCHOOL_PRINCIPAL','YAYASAN_ADMIN'].includes(a.role)||(demoMode()&&a.role==='PLATFORM_SUPER_ADMIN');

export function attachMoveOptimization(router:Router,auth:RequestHandler){
 router.post('/schools/:schoolId/transport/move/trips/:id/optimize',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext,schoolId=req.params.schoolId;
  if(!isAdmin(a))return deny(res,403,'FORBIDDEN','Khusus administrator.');
  const scope=(r:{tenantId:string;schoolId:string})=>r.tenantId===a.tenantId&&r.schoolId===schoolId;
  const t=db.shuttleTrips.find(t=>scope(t)&&t.id===req.params.id),settings=db.moveSettings.find(scope);
  if(!t)return deny(res,404,'NOT_FOUND','Perjalanan tidak tersedia.');
  const p=z.object({apply:z.boolean().default(false)}).safeParse(req.body);if(!p.success)return deny(res,400,'INVALID_REQUEST','Permintaan tidak valid.');
  // Never modify active, completed, or cancelled trips automatically.
  if(t.status!=='SCHEDULED'||!settings)return deny(res,409,'ROUTE_NOT_READY','Optimasi hanya untuk jadwal yang belum dimulai dengan titik sekolah terkonfigurasi.');
  // Round trip from school for morning; departure from school for afternoon.
  const result=optimizeStops(settings.schoolLocation,t.passengers,t.direction==='TO_SCHOOL'?settings.schoolLocation:undefined,{averageSpeedKmh:settings.averageSpeedKmh});
  if(p.data.apply){
   if(result.missing.length)return deny(res,409,'MISSING_STOPS','Lengkapi koordinat seluruh titik sebelum menerapkan.');
   const byId=new Map(t.passengers.map(s=>[s.studentId,s]));t.passengers=result.ordered.map(id=>byId.get(id)!);
   db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'MOVE_ROUTE_OPTIMIZED',resource:'edumora-move',resourceId:t.id,details:{baselineMeters:result.baselineMeters,optimizedMeters:result.optimizedMeters,savedMeters:result.savedMeters,method:result.method}});
  }
  res.json({data:{...result,applied:p.data.apply}});
 });

 router.post('/schools/:schoolId/transport/move/optimize/fleet',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext,schoolId=req.params.schoolId;
  if(!isAdmin(a))return deny(res,403,'FORBIDDEN','Khusus administrator.');
  const scope=(r:{tenantId:string;schoolId:string})=>r.tenantId===a.tenantId&&r.schoolId===schoolId;
  const settings=db.moveSettings.find(scope);
  if(!settings)return deny(res,409,'ROUTE_NOT_READY','Konfigurasikan titik lokasi sekolah terlebih dahulu.');
  const routes=db.transportRoutes.filter(scope);
  const enrollments=db.busPassengers.filter(scope);
  const result=optimizeFleetVrp(settings.schoolLocation,routes,enrollments,settings.averageSpeedKmh);
  db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'MOVE_FLEET_VRP_PREVIEW',resource:'edumora-move',resourceId:schoolId,details:{routes:routes.length,suggestions:result.transferSuggestions.length,savedMeters:result.summary.totalSavedMeters}});
  res.json({data:result});
 });

 router.post('/schools/:schoolId/transport/move/ai/assistant',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext,schoolId=req.params.schoolId;
  if(!isAdmin(a)&&!['PICKUP_OFFICER','TEACHER','HOMEROOM_TEACHER'].includes(a.role))return deny(res,403,'FORBIDDEN','Asisten operasional hanya untuk petugas dan administrator sekolah.');
  const p=z.object({mode:z.enum(['DAILY_SUMMARY','DELAY_ANALYSIS','QUEUE_ANOMALY','OPERATIONAL_ADVICE']).default('DAILY_SUMMARY'),question:z.string().trim().max(300).optional()}).safeParse(req.body||{});
  if(!p.success)return deny(res,400,'INVALID_REQUEST','Permintaan asisten tidak valid.');
  const report=buildMoveAssistantReport({tenantId:a.tenantId,schoolId,mode:p.data.mode,question:p.data.question});
  db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'MOVE_AI_ASSISTANT',resource:'edumora-move',resourceId:schoolId,details:{mode:p.data.mode}});
  res.json({data:report});
 });
}

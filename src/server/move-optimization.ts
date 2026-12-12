import {z} from 'zod';
import type {Router,RequestHandler} from 'express';
import type {AuthContext} from './auth.ts';
import {db} from './db.ts';
import {deny} from './scope.ts';
import {optimizeStops} from './move-intelligence.ts';
export function attachMoveOptimization(router:Router,auth:RequestHandler){
 router.post('/schools/:schoolId/transport/move/trips/:id/optimize',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext,schoolId=req.params.schoolId;
  if(!['SCHOOL_ADMIN','SCHOOL_PRINCIPAL','YAYASAN_ADMIN'].includes(a.role))return deny(res,403,'FORBIDDEN','Khusus administrator.');
  const scope=(r:{tenantId:string;schoolId:string})=>r.tenantId===a.tenantId&&r.schoolId===schoolId;
  const t=db.shuttleTrips.find(t=>scope(t)&&t.id===req.params.id),settings=db.moveSettings.find(scope);
  if(!t)return deny(res,404,'NOT_FOUND','Perjalanan tidak tersedia.');
  const p=z.object({apply:z.boolean().default(false)}).safeParse(req.body);if(!p.success)return deny(res,400,'INVALID_REQUEST','Permintaan tidak valid.');
  if(t.status!=='SCHEDULED'||!settings)return deny(res,409,'ROUTE_NOT_READY','Optimasi hanya untuk jadwal yang belum dimulai dengan titik sekolah terkonfigurasi.');
  // Round trip from school for morning; departure from school for afternoon.
  const result=optimizeStops(settings.schoolLocation,t.passengers,t.direction==='TO_SCHOOL'?settings.schoolLocation:undefined);
  if(p.data.apply){
   if(result.missing.length)return deny(res,409,'MISSING_STOPS','Lengkapi koordinat seluruh titik sebelum menerapkan.');
   const byId=new Map(t.passengers.map(s=>[s.studentId,s]));t.passengers=result.ordered.map(id=>byId.get(id)!);
   db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'MOVE_ROUTE_OPTIMIZED',resource:'edumora-move',resourceId:t.id,details:{baselineMeters:result.baselineMeters,optimizedMeters:result.optimizedMeters,method:result.method}});
  }
  res.json({data:{...result,applied:p.data.apply}});
 });
}

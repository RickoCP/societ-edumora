import {currentTraffic,predictQueue,trafficConfigured} from './move-intelligence.ts';
import {randomUUID,randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import type {Router,RequestHandler,Request,Response} from 'express';
import {z} from 'zod';
import {db} from './db.ts';
import type {AuthContext} from './auth.ts';
import {classAccess,ownsStudent,deny,demoMode,planFor} from './scope.ts';
import {notificationConfig} from './notifications.ts';
import {schoolDay,distanceMeters,terminalPickup,queuePosition,queueCode,maskPlate,recommendedZone,computePickupSla,readyForPickup,tripCanClose,locationFresh,type PickupRequest,type ShuttleTrip} from './move-model.ts';
import {deviceHealthStatus} from './move-advanced-model.ts';

const adminRoles=['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN'];
const teacherRoles=['TEACHER','HOMEROOM_TEACHER'];
const id=z.string().min(1).max(120);
const label=z.string().trim().min(1).max(120);
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>!Number.isNaN(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v);
const clock=z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const digest=(code:string)=>createHash('sha256').update(code).digest('hex');
const newCode=()=>randomBytes(6).toString('hex').toUpperCase();
const now=()=>new Date().toISOString();
const error=(res:Response,status:number,message:string)=>deny(res,status,'MOVE_ERROR',message);
const same=(a:AuthContext,schoolId:string)=>(row:{tenantId:string;schoolId:string})=>row.tenantId===a.tenantId&&row.schoolId===schoolId;
const isAdmin=(a:AuthContext)=>adminRoles.includes(a.role)||(demoMode()&&a.role==='PLATFORM_SUPER_ADMIN');
const operator=(a:AuthContext)=>isAdmin(a)||a.role==='PICKUP_OFFICER';
const parent=(a:AuthContext)=>a.role==='PARENT_GUARDIAN';
const teacher=(a:AuthContext)=>teacherRoles.includes(a.role);
const staffTrip=(a:AuthContext,t:ShuttleTrip)=>isAdmin(a)||a.role==='SHUTTLE_DRIVER'&&t.driverId===a.user.id||a.role==='SHUTTLE_ASSISTANT'&&t.assistantId===a.user.id;
const studentName=(id:string)=>db.students.find(s=>s.id===id)?.fullName||'Siswa';
function audit(a:AuthContext,schoolId:string,action:string,resourceId:string,details:Record<string,unknown>={}){
 db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action,resource:'edumora-move',resourceId,details});
}
export function notifyMove(a:{tenantId:string},schoolId:string,studentIds:string[],message:string){
 const guardianIds=new Set(db.studentGuardians.filter(l=>studentIds.includes(l.studentId)).map(l=>l.guardianId));
 const users=new Set(db.guardians.filter(g=>g.tenantId===a.tenantId&&guardianIds.has(g.id)).map(g=>g.userId));
 for(const userId of users){
  if(!db.memberships.some(m=>m.userId===userId&&m.tenantId===a.tenantId&&m.schoolId===schoolId&&m.role==='PARENT_GUARDIAN'&&m.status==='ACTIVE'))continue;
  const enabled=!!notificationConfig('PUSH');
  // Inbox entry always available; no false claim that a push was delivered.
  db.broadcastOutbox.push({id:randomUUID(),tenantId:a.tenantId,schoolId,recipientTarget:userId,recipientName:db.users.find(u=>u.id===userId)?.name||'Wali',channel:'PUSH',message,sentAt:now(),status:enabled?'QUEUED':'SUPPRESSED',...(enabled?{deliveryMode:'GATEWAY' as const}:{})});
 }
}
export function notifyMoveStaff(tenantId:string,schoolId:string,message:string){
 const staffMembers=db.memberships.filter(m=>m.tenantId===tenantId&&m.schoolId===schoolId&&m.status==='ACTIVE'&&['SCHOOL_ADMIN','SCHOOL_PRINCIPAL','PICKUP_OFFICER'].includes(m.role));
 const seen=new Set<string>();
 for(const m of staffMembers){
  if(seen.has(m.userId))continue;seen.add(m.userId);
  const enabled=!!notificationConfig('PUSH');
  db.broadcastOutbox.push({id:randomUUID(),tenantId,schoolId,recipientTarget:m.userId,recipientName:db.users.find(u=>u.id===m.userId)?.name||'Petugas',channel:'PUSH',message,sentAt:now(),status:enabled?'QUEUED':'SUPPRESSED',...(enabled?{deliveryMode:'GATEWAY' as const}:{})});
 }
}
export function checkProximityAlerts(tenantId:string,schoolId:string,trip:ShuttleTrip){
 if(trip.status!=='ACTIVE'||!trip.location)return;
 const settings=db.moveSettings.find(s=>s.tenantId===tenantId&&s.schoolId===schoolId);
 const threshold=Math.max(settings?.radiusMeters??250,400);
 for(const p of trip.passengers){
  if(p.approachingNotifiedAt)continue;
  const target=trip.direction==='TO_HOME'?(p.status==='BOARDED'?p.stopLocation:undefined):(p.status==='WAITING'?p.stopLocation:p.status==='BOARDED'?settings?.schoolLocation:undefined);
  if(!target)continue;
  const dist=distanceMeters(trip.location,target);
  if(dist<=threshold){
   p.approachingNotifiedAt=now();
   const labelTarget=trip.direction==='TO_SCHOOL'&&p.status==='BOARDED'?'gerbang sekolah':trip.direction==='TO_SCHOOL'?p.pickupPoint:p.dropoffPoint;
   notifyMove({tenantId},schoolId,[p.studentId],`Armada shuttle mendekati ${labelTarget} (~${Math.round(dist)} m).`);
  }
 }
}
function pickupDto(r:PickupRequest,rows:PickupRequest[],a:AuthContext,prediction:ReturnType<typeof predictQueue>){
 const visible=r.studentIds.filter(s=>!teacher(a)&&!parent(a)||parent(a)&&ownsStudent(a,s)||teacher(a)&&db.students.some(x=>x.id===s&&classAccess(a,x.classroomId)));
 const position=queuePosition(r,rows);
 const capacity=prediction.capacity;
 const guardianUser=db.users.find(u=>u.id===r.guardianUserId);
 const isDelegate=!!guardianUser&&r.collectorName.toLowerCase().trim()!==guardianUser.name.toLowerCase().trim();
 return {
  id:r.id,queueCode:queueCode(r,rows),date:r.date,studentIds:visible,
  students:visible.map(s=>({id:s,name:studentName(s),ready:r.readyIds.includes(s)})),
  status:r.status,slotId:r.slotId,zoneId:r.zoneId,arrivedAt:r.arrivedAt,arrivalRequestedAt:r.arrivalRequestedAt,calledAt:r.calledAt,completedAt:r.completedAt,createdAt:r.createdAt,position,isDelegate,
  estimatedMinutes:position===null||!capacity?null:Math.ceil((position+prediction.called)*prediction.serviceMinutes/capacity),
  ...(operator(a)||r.guardianUserId===a.user.id?{collectorName:r.collectorName,plate:r.plate}:{}),
  canManage:parent(a)&&r.guardianUserId===a.user.id&&visible.length===r.studentIds.length
 };
}
const coords=z.object({latitude:z.number().finite().min(-90).max(90),longitude:z.number().finite().min(-180).max(180)});
const settingsSchema=z.object({schoolLocation:coords,radiusMeters:z.number().int().min(50).max(1500),averageSpeedKmh:z.number().min(5).max(60),trafficEnabled:z.boolean().default(false)});
const routeSchema=z.object({routeName:label,busNumber:label,driverName:label,driverPhone:z.string().max(35),capacity:z.number().int().min(1).max(100)});
const slotSchema=z.object({label,start:clock,end:clock,capacity:z.number().int().min(1).max(500),active:z.boolean().default(true)}).refine(v=>v.end>v.start);
const zoneSchema=z.object({name:label,capacity:z.number().int().min(1).max(30),active:z.boolean().default(true)});
const root='/schools/:schoolId/transport/move';

export function attachMoveRoutes(router:Router,auth:RequestHandler){
 // All handlers pass through subscription/school entitlement in requireAuth.
 const context=(req:Request)=>({a:(req as any).auth as AuthContext,schoolId:req.params.schoolId});

 router.get(root,auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId);
  if(!operator(a)&&!teacher(a)&&!parent(a)&&!['SHUTTLE_DRIVER','SHUTTLE_ASSISTANT','FINANCE_OFFICER'].includes(a.role))return error(res,403,'Akses transportasi ditolak.');
  const students=db.students.filter(s=>scope(s)&&s.status==='ACTIVE'&&(operator(a)||parent(a)&&ownsStudent(a,s.id)||teacher(a)&&classAccess(a,s.classroomId)));
  const pickups=db.pickupRequests.filter(scope);
  const settings=db.moveSettings.find(scope);
  const today=schoolDay();
  const visible=pickups.filter(r=>r.date>=today||r.status==='COMPLETED'&&r.date>=schoolDay(new Date(Date.now()-7*86400000))).filter(r=>operator(a)||parent(a)&&r.studentIds.some(s=>ownsStudent(a,s))||teacher(a)&&r.studentIds.some(s=>students.some(x=>x.id===s))).sort((x,y)=>(x.arrivedAt||x.createdAt).localeCompare(y.arrivedAt||y.createdAt));
  const routes=db.transportRoutes.filter(scope);
  const trips=db.shuttleTrips.filter(t=>scope(t)&&(t.date>=today||t.status==='ACTIVE'||t.date>=schoolDay(new Date(Date.now()-7*86400000)))&&(staffTrip(a,t)||parent(a)&&t.passengers.some(p=>ownsStudent(a,p.studentId)))).map(t=>{
   const route=routes.find(r=>r.id===t.routeId);
   const {location,passengers,incident,driverId,assistantId,...base}=t;
   const trackingAllowed=staffTrip(a,t)||passengers.some(p=>ownsStudent(a,p.studentId)&&['WAITING','BOARDED'].includes(p.status));
   return {...base,incident:staffTrip(a,t)?incident:incident?'Ada kendala perjalanan':undefined,routeName:route?.routeName,busNumber:route?.busNumber,driverName:db.users.find(u=>u.id===t.driverId)?.name,assistantName:t.assistantId?db.users.find(u=>u.id===t.assistantId)?.name:undefined,location:t.status==='ACTIVE'&&trackingAllowed?location:null,locationFresh:trackingAllowed&&locationFresh(t),
    passengers:passengers.filter(p=>staffTrip(a,t)||ownsStudent(a,p.studentId)).map(p=>{
     const {stopLocation,...pass}=p;const target=t.direction==='TO_HOME'?stopLocation:p.status==='WAITING'?stopLocation:settings?.schoolLocation;
     const distance=locationFresh(t)&&location&&target&&['WAITING','BOARDED'].includes(p.status)?Math.round(distanceMeters(location,target)):null;
     const traffic=currentTraffic(t,p,settings);
     return {...pass,name:studentName(p.studentId),hasStopLocation:!!stopLocation,distanceMeters:traffic?.distanceMeters??distance,etaMinutes:traffic?Math.ceil(traffic.durationSeconds/60):distance!==null?Math.ceil(distance/1000/(settings?.averageSpeedKmh||20)*60):null,etaSource:traffic?'TRAFFIC_AWARE':'STRAIGHT_LINE',etaUpdatedAt:traffic?.updatedAt};
    }),
    canOperate:staffTrip(a,t),canTrack:a.role==='SHUTTLE_DRIVER'&&t.driverId===a.user.id};
  });
  const zones=db.pickupZones.filter(scope).map(z=>({...z,occupied:pickups.filter(p=>p.zoneId===z.id&&p.status==='CALLED').length}));
  const recZone=recommendedZone(zones);
  const slots=db.pickupSlots.filter(scope).map(s=>({...s,bookedToday:pickups.filter(p=>p.date===today&&p.slotId===s.id&&p.status!=='CANCELLED').length}));
  const crew=isAdmin(a)?db.memberships.filter(m=>m.tenantId===a.tenantId&&m.schoolId===schoolId&&m.status==='ACTIVE'&&['SHUTTLE_DRIVER','SHUTTLE_ASSISTANT'].includes(m.role)&&db.users.some(u=>u.id===m.userId&&u.isActive)).map(m=>({id:m.userId,name:db.users.find(u=>u.id===m.userId)?.name,role:m.role})):[];
  const prediction=predictQueue(pickups,zones.filter(z=>z.active).reduce((n,z)=>n+z.capacity,0),Date.now(),{tenantId:a.tenantId,schoolId});
  const slaSummary=operator(a)?computePickupSla(pickups,7,15):null;
  const activeTrips=trips.filter(t=>t.status==='ACTIVE');
  const fleetSummary=isAdmin(a)||['SHUTTLE_DRIVER','SHUTTLE_ASSISTANT'].includes(a.role)?{
   activeTrips:activeTrips.length,
   staleGpsTrips:activeTrips.filter(t=>!t.locationFresh).length,
   openIncidents:trips.filter(t=>!!t.incident).length,
   onboardStudents:activeTrips.reduce((n,t)=>n+t.passengers.filter(p=>p.status==='BOARDED').length,0)
  }:null;
  return res.json({data:{
   offlineEnabled:planFor(a.tenantId).modules.includes('M49'),
   trafficProviderConfigured:trafficConfigured(),
   today,userId:a.user.id,tenantId:a.tenantId,
   settings:operator(a)?settings:null,
   queuePrediction:operator(a)?prediction:null,
   slaSummary,fleetSummary,
   recommendedZoneId:recZone?.id??null,
   recommendedZoneName:recZone?.name??null,
   geofenceEnabled:!!settings,
   role:a.role,admin:isAdmin(a),operator:operator(a),parent:parent(a),teacher:teacher(a),
   students:students.map(s=>({id:s.id,name:s.fullName})),
   pickups:visible.map(p=>pickupDto(p,pickups,a,prediction)),
   zones,slots,trips,crew,
   routes:isAdmin(a)||a.role==='FINANCE_OFFICER'?routes:[],
   enrollments:isAdmin(a)?db.busPassengers.filter(scope):[]
  }});
 });

 // Privacy-safe digital signage board feed (queue numbers & zones only; zero student/guardian PII).
 router.get(root+'/signage',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId);
  if(!operator(a)&&!teacher(a))return error(res,403,'Papan antrean khusus petugas dan guru.');
  const today=schoolDay();
  const pickups=db.pickupRequests.filter(scope);
  const zones=db.pickupZones.filter(scope).map(z=>({id:z.id,name:z.name,capacity:z.capacity,active:z.active,occupied:pickups.filter(p=>p.zoneId===z.id&&p.status==='CALLED').length}));
  const rec=recommendedZone(zones);
  const called=pickups.filter(p=>p.date===today&&p.status==='CALLED').sort((x,y)=>(y.calledAt||'').localeCompare(x.calledAt||'')).map(p=>({
   id:p.id,queueCode:queueCode(p,pickups),maskedPlate:maskPlate(p.plate),
   zoneName:zones.find(z=>z.id===p.zoneId)?.name||'Zona',calledAt:p.calledAt
  }));
  const waiting=pickups.filter(p=>p.date===today&&p.status==='ARRIVED').sort((x,y)=>(x.arrivedAt||'').localeCompare(y.arrivedAt||'')||x.id.localeCompare(y.id)).map((p,idx)=>({
   id:p.id,queueCode:queueCode(p,pickups),maskedPlate:maskPlate(p.plate),
   position:idx+1,allReady:readyForPickup(p)
  }));
  res.json({data:{date:today,generatedAt:now(),called,waiting,zones,recommendedZone:rec?{id:rec.id,name:rec.name}:null}});
 });

 // Pickup SLA Analytics report
 router.get(root+'/reports/sla',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId);
  if(!operator(a))return error(res,403,'Laporan SLA khusus petugas dan administrator.');
  const daysParam=Number(req.query.days||7);
  const days=Number.isFinite(daysParam)?Math.max(1,Math.min(90,Math.round(daysParam))):7;
  const pickups=db.pickupRequests.filter(scope);
  const summary=computePickupSla(pickups,days,15);
  const cutoff=schoolDay(new Date(Date.now()-(days-1)*86400000));
  const dailyMap=new Map<string,PickupRequest[]>();
  for(const p of pickups.filter(r=>r.date>=cutoff)){
   const list=dailyMap.get(p.date)||[];list.push(p);dailyMap.set(p.date,list);
  }
  const daily=[...dailyMap.entries()].sort((x,y)=>y[0].localeCompare(x[0])).map(([d,list])=>{
   const s=computePickupSla(list,1,15,Date.parse(d+'T12:00:00Z'));
   return {date:d,total:list.length,completed:s.completedCount,cancelled:s.cancelledCount,avgWaitMinutes:s.avgTotalWaitMinutes,slaCompliancePct:s.slaCompliancePct};
  });
  res.json({data:{summary,daily}});
 });

 // Operational health & observability snapshot (no PII/secrets)
 router.get(root+'/health',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId);
  if(!operator(a))return error(res,403,'Status operasional khusus petugas dan administrator.');
  const today=schoolDay(),ts=Date.now();
  const pickups=db.pickupRequests.filter(r=>scope(r)&&r.date===today);
  const trips=db.shuttleTrips.filter(t=>scope(t)&&t.status==='ACTIVE');
  const devices=db.moveDevices.filter(d=>scope(d)&&d.active);
  const payments=db.movePayments.filter(scope);
  const settings=db.moveSettings.find(scope);
  const deviceCounts={online:0,degraded:0,offline:0,neverSeen:0};
  for(const d of devices){
   const st=deviceHealthStatus(d,ts);
   if(st==='ONLINE')deviceCounts.online++;
   else if(st==='DEGRADED')deviceCounts.degraded++;
   else if(st==='OFFLINE')deviceCounts.offline++;
   else if(st==='NEVER_SEEN')deviceCounts.neverSeen++;
  }
  res.json({data:{
   status:trips.some(t=>!locationFresh(t,ts)||!!t.incident)||deviceCounts.offline>0?'DEGRADED':'HEALTHY',
   checkedAt:now(),
   pickupQueue:{waiting:pickups.filter(p=>p.status==='ARRIVED').length,called:pickups.filter(p=>p.status==='CALLED').length,completed:pickups.filter(p=>p.status==='COMPLETED').length},
   fleet:{activeTrips:trips.length,staleGpsTrips:trips.filter(t=>!locationFresh(t,ts)).length,activeIncidents:trips.filter(t=>!!t.incident).length},
   devices:{active:devices.length,...deviceCounts},
   payments:{pending:payments.filter(p=>p.status==='PENDING').length,review:payments.filter(p=>p.status==='REVIEW').length,paid:payments.filter(p=>p.status==='PAID').length},
   flags:{geofenceConfigured:!!settings,trafficEnabled:!!settings?.trafficEnabled&&trafficConfigured(),offlineEnabled:planFor(a.tenantId).modules.includes('M49')}
  }});
 });

 router.post(root+'/settings',auth,(req,res)=>{
  const {a,schoolId}=context(req);if(!isAdmin(a))return error(res,403,'Khusus administrator.');
  const p=settingsSchema.safeParse(req.body);if(!p.success)return error(res,400,'Pengaturan lokasi tidak valid.');
  let row=db.moveSettings.find(same(a,schoolId));
  if(row)Object.assign(row,p.data);else{row={id:randomUUID(),tenantId:a.tenantId,schoolId,...p.data};db.moveSettings.push(row);}
  audit(a,schoolId,'MOVE_SETTINGS_UPDATE',row.id);res.json({data:row});
 });

 router.post(root+'/pickups/:id/arrival-request',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId),r=db.pickupRequests.find(r=>scope(r)&&r.id===req.params.id);
  if(!r||!parent(a)||r.guardianUserId!==a.user.id||!r.studentIds.every(s=>ownsStudent(a,s)))return error(res,404,'Penjemputan tidak ditemukan.');
  if(r.status!=='REQUESTED'||r.date!==schoolDay())return error(res,409,'Kedatangan hanya untuk penjemputan hari ini.');
  const p=z.object({location:coords.extend({accuracy:z.number().min(0).max(10000)}).optional()}).safeParse(req.body);
  if(!p.success)return error(res,400,'Lokasi tidak valid.');
  if(p.data.location){
   const settings=db.moveSettings.find(scope);
   if(!settings||p.data.location.accuracy>settings.radiusMeters||distanceMeters(settings.schoolLocation,p.data.location)>settings.radiusMeters)return error(res,409,'GPS belum cukup dekat atau akurat. Gunakan konfirmasi manual.');
  }
  if(!r.arrivalRequestedAt){
   r.arrivalRequestedAt=now();
   audit(a,schoolId,'PICKUP_ARRIVAL_REQUEST',r.id,{geofence:!!p.data.location});
   notifyMoveStaff(a.tenantId,schoolId,`Permintaan check-in penjemputan ${queueCode(r,db.pickupRequests.filter(scope))} menunggu verifikasi petugas.`);
  }
  // Parent location is intentionally not stored, and staff confirms physical arrival.
  res.json({data:{id:r.id,arrivalRequestedAt:r.arrivalRequestedAt}});
 });

 router.post(root+'/zones',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId);if(!isAdmin(a))return error(res,403,'Khusus administrator.');
  const p=zoneSchema.safeParse(req.body);if(!p.success)return error(res,400,'Zona tidak valid.');
  if(db.pickupZones.some(z=>scope(z)&&z.name.toLowerCase()===p.data.name.toLowerCase()))return error(res,409,'Nama zona sudah digunakan.');
  const row={id:randomUUID(),tenantId:a.tenantId,schoolId,...p.data};db.pickupZones.push(row);audit(a,schoolId,'PICKUP_ZONE_CREATE',row.id);res.status(201).json({data:row});
 });

 router.patch(root+'/zones/:id',auth,(req,res)=>{
  const {a,schoolId}=context(req);if(!isAdmin(a))return error(res,403,'Khusus administrator.');
  const row=db.pickupZones.find(z=>same(a,schoolId)(z)&&z.id===req.params.id),p=zoneSchema.safeParse(req.body);if(!row)return error(res,404,'Zona tidak ditemukan.');if(!p.success)return error(res,400,'Zona tidak valid.');
  const occupied=db.pickupRequests.filter(r=>same(a,schoolId)(r)&&r.zoneId===row.id&&r.status==='CALLED').length;
  if(occupied&&(!p.data.active||p.data.capacity<occupied))return error(res,409,'Zona masih digunakan.');
  Object.assign(row,p.data);audit(a,schoolId,'PICKUP_ZONE_UPDATE',row.id);res.json({data:row});
 });

 router.post(root+'/slots',auth,(req,res)=>{
  const {a,schoolId}=context(req);if(!isAdmin(a))return error(res,403,'Khusus administrator.');
  const p=slotSchema.safeParse(req.body);if(!p.success)return error(res,400,'Slot tidak valid.');
  const row={id:randomUUID(),tenantId:a.tenantId,schoolId,...p.data};db.pickupSlots.push(row);audit(a,schoolId,'PICKUP_SLOT_CREATE',row.id);res.status(201).json({data:row});
 });

 router.patch(root+'/slots/:id',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId);if(!isAdmin(a))return error(res,403,'Khusus administrator.');
  const row=db.pickupSlots.find(s=>scope(s)&&s.id===req.params.id),p=slotSchema.safeParse(req.body);
  if(!row)return error(res,404,'Slot tidak ditemukan.');if(!p.success)return error(res,400,'Slot tidak valid.');
  const booked=db.pickupRequests.filter(r=>scope(r)&&r.date===schoolDay()&&r.slotId===row.id&&r.status!=='CANCELLED').length;
  if(p.data.capacity<booked)return error(res,409,'Kuota slot tidak boleh kurang dari jumlah pendaftar hari ini.');
  Object.assign(row,p.data);audit(a,schoolId,'PICKUP_SLOT_UPDATE',row.id);res.json({data:row});
 });

 router.post(root+'/pickups',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId);if(!parent(a))return error(res,403,'Khusus orang tua.');
  const p=z.object({studentIds:z.array(id).min(1).max(10),plate:label,collectorName:label,collectorRelation:z.string().trim().max(40).optional(),date,slotId:id.optional()}).safeParse(req.body);
  if(!p.success)return error(res,400,'Data penjemputan tidak valid.');
  const v=p.data,ids=[...new Set(v.studentIds)],today=schoolDay();if(v.date<today||v.date>schoolDay(new Date(Date.now()+7*86400000)))return error(res,400,'Pilih jadwal hari ini hingga 7 hari ke depan.');
  if(ids.some(s=>!ownsStudent(a,s)||!db.students.some(x=>x.id===s&&scope(x)&&x.status==='ACTIVE')))return error(res,403,'Siswa tidak berada dalam tanggungan Anda.');
  if(db.pickupRequests.some(r=>scope(r)&&r.date===v.date&&r.status!=='CANCELLED'&&r.studentIds.some(s=>ids.includes(s))))return error(res,409,'Siswa sudah mempunyai permintaan penjemputan.');
  if(db.shuttleTrips.some(t=>scope(t)&&t.date===v.date&&t.direction==='TO_HOME'&&t.status!=='CANCELLED'&&t.passengers.some(s=>ids.includes(s.studentId)&&s.status!=='ABSENT')))return error(res,409,'Batalkan penggunaan shuttle pulang sebelum membuat penjemputan pribadi.');
  if(v.slotId){const slot=db.pickupSlots.find(s=>scope(s)&&s.id===v.slotId&&s.active);if(!slot)return error(res,400,'Slot tidak tersedia.');if(db.pickupRequests.filter(r=>scope(r)&&r.date===v.date&&r.slotId===slot.id&&r.status!=='CANCELLED').length>=slot.capacity)return error(res,409,'Slot penuh.');}
  else if(db.pickupSlots.some(s=>scope(s)&&s.active))return error(res,400,'Pilih slot penjemputan.');
  // Authorization of a substitute is limited to this request; officers must verify the named collector physically.
  const fullCollector=v.collectorRelation&&!v.collectorName.includes('(')?`${v.collectorName} (${v.collectorRelation})`.slice(0,120):v.collectorName;
  const code=newCode();const r:PickupRequest={id:randomUUID(),tenantId:a.tenantId,schoolId,studentIds:ids,readyIds:[],guardianUserId:a.user.id,collectorName:fullCollector,plate:v.plate.toUpperCase(),date:v.date,slotId:v.slotId,status:'REQUESTED',createdAt:now(),codeHash:digest(code),codeExpiresAt:Date.now()+15*60000,attempts:0};
  db.pickupRequests.push(r);
  const qCode=queueCode(r,db.pickupRequests.filter(scope));
  audit(a,schoolId,'PICKUP_REQUEST_CREATE',r.id,{studentIds:ids,queueCode:qCode,delegate:!!v.collectorRelation});
  res.status(201).json({data:{id:r.id,code,queueCode:qCode}});
 });

 router.post(root+'/pickups/:id/code',auth,(req,res)=>{
  const {a,schoolId}=context(req);const r=db.pickupRequests.find(r=>same(a,schoolId)(r)&&r.id===req.params.id);
  if(!r||!parent(a)||r.guardianUserId!==a.user.id||!r.studentIds.every(s=>ownsStudent(a,s)))return error(res,404,'Penjemputan tidak ditemukan.');
  if(terminalPickup(r.status)||r.date!==schoolDay())return error(res,409,'Kode hanya untuk penjemputan aktif hari ini.');
  const code=newCode();r.codeHash=digest(code);r.codeExpiresAt=Date.now()+15*60000;r.attempts=0;audit(a,schoolId,'PICKUP_CODE_ROTATE',r.id);res.json({data:{code}});
 });

 router.post(root+'/pickups/:id/action',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId);const r=db.pickupRequests.find(r=>scope(r)&&r.id===req.params.id);
  if(!r||parent(a)&&!r.studentIds.some(s=>ownsStudent(a,s))||!operator(a)&&!parent(a)&&!teacher(a))return error(res,404,'Penjemputan tidak ditemukan.');
  const p=z.object({action:z.enum(['ARRIVE','READY','CALL','COMPLETE','CANCEL']),studentId:id.optional(),zoneId:id.optional(),code:z.string().max(30).optional(),identityVerified:z.boolean().optional(),handoverNote:z.string().trim().max(240).optional()}).safeParse(req.body);if(!p.success)return error(res,400,'Aksi tidak valid.');
  const v=p.data,owner=parent(a)&&r.guardianUserId===a.user.id&&r.studentIds.every(s=>ownsStudent(a,s));
  if(terminalPickup(r.status))return error(res,409,'Penjemputan sudah ditutup.');
  if(v.action!=='CANCEL'&&r.date!==schoolDay())return error(res,409,'Penjemputan bukan untuk hari ini.');
  if(v.action==='ARRIVE'){
   if(!operator(a)||r.status!=='REQUESTED')return error(res,403,'Petugas harus mengonfirmasi kendaraan tiba.');
   r.status='ARRIVED';r.arrivedAt=now();
   notifyMove(a,schoolId,r.studentIds,'Kedatangan kendaraan dikonfirmasi petugas. Menunggu giliran panggilan zona.');
  }else if(v.action==='READY'){
   const st=db.students.find(s=>scope(s)&&s.id===v.studentId&&r.studentIds.includes(s.id)&&s.status==='ACTIVE');
   if(!st||!(operator(a)||teacher(a)&&classAccess(a,st.classroomId)))return error(res,403,'Siswa bukan kelas yang ditugaskan.');
   if(r.status==='CALLED')return error(res,409,'Kendaraan sudah dipanggil.');
   if(!r.readyIds.includes(st.id)){r.readyIds.push(st.id);if(readyForPickup(r))notifyMove(a,schoolId,r.studentIds,'Siswa sudah siap dijemput. Tunggu arahan petugas.');}
  }else if(v.action==='CALL'){
   if(!operator(a)||r.status!=='ARRIVED'||!readyForPickup(r))return error(res,409,'Kendaraan harus tiba dan semua siswa harus siap.');
   const zone=db.pickupZones.find(z=>scope(z)&&z.id===v.zoneId&&z.active);
   if(!zone||db.pickupRequests.filter(q=>scope(q)&&q.zoneId===zone.id&&q.status==='CALLED').length>=zone.capacity)return error(res,409,'Zona penuh atau tidak tersedia.');
   const ahead=db.pickupRequests.filter(q=>scope(q)&&q.date===r.date&&q.status==='ARRIVED'&&readyForPickup(q)).sort((x,y)=>(x.arrivedAt||'').localeCompare(y.arrivedAt||'')||x.id.localeCompare(y.id))[0];
   if(ahead?.id!==r.id)return error(res,409,'Panggil antrean siap paling awal terlebih dahulu.');
   r.zoneId=zone.id;r.status='CALLED';r.calledAt=now();notifyMove(a,schoolId,r.studentIds,'Kendaraan dipanggil ke zona '+zone.name+'. Tetap di dalam kendaraan.');
  }else if(v.action==='COMPLETE'){
   if(!operator(a)||r.status!=='CALLED'||!v.identityVerified)return error(res,403,'Petugas wajib memverifikasi identitas penjemput secara fisik.');
   if(!db.memberships.some(m=>m.tenantId===a.tenantId&&m.schoolId===schoolId&&m.userId===r.guardianUserId&&m.role==='PARENT_GUARDIAN'&&m.status==='ACTIVE')||!r.studentIds.every(s=>db.students.some(st=>st.id===s&&scope(st)&&st.status==='ACTIVE')&&db.studentGuardians.some(l=>l.studentId===s&&db.guardians.some(g=>g.id===l.guardianId&&g.tenantId===a.tenantId&&g.userId===r.guardianUserId))))return error(res,409,'Izin wali tidak lagi berlaku.');
   if(r.attempts>=5||Date.now()>r.codeExpiresAt)return error(res,409,'Kode terkunci atau kedaluwarsa. Minta wali menerbitkan kode baru.');
   if(!v.code||!timingSafeEqual(Buffer.from(digest(v.code.trim().toUpperCase())),Buffer.from(r.codeHash))){r.attempts++;return error(res,400,'Kode penjemputan salah.');}
   r.status='COMPLETED';r.completedAt=now();r.codeHash='';r.codeExpiresAt=0;notifyMove(a,schoolId,r.studentIds,'Serah terima penjemputan telah dikonfirmasi petugas.');
  }else{
   if(!(operator(a)||owner&&r.status!=='CALLED'))return error(res,403,'Pembatalan perlu petugas.');
   r.status='CANCELLED';r.codeHash='';r.codeExpiresAt=0;
  }
  audit(a,schoolId,'PICKUP_'+v.action,r.id,{studentId:v.studentId,zoneId:r.zoneId,handoverNote:v.handoverNote});res.json({data:{id:r.id,status:r.status}});
 });

 router.post(root+'/routes',auth,(req,res)=>{
  const {a,schoolId}=context(req);if(!isAdmin(a))return error(res,403,'Khusus administrator.');
  const p=routeSchema.safeParse(req.body);if(!p.success)return error(res,400,'Rute tidak valid.');
  const r={...p.data,id:randomUUID(),tenantId:a.tenantId,schoolId,activePassengers:0};db.transportRoutes.push(r);audit(a,schoolId,'SHUTTLE_ROUTE_CREATE',r.id);res.status(201).json({data:r});
 });

 router.patch(root+'/routes/:id',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId);if(!isAdmin(a))return error(res,403,'Khusus administrator.');
  const route=db.transportRoutes.find(r=>scope(r)&&r.id===req.params.id);if(!route)return error(res,404,'Rute tidak ditemukan.');
  const p=routeSchema.safeParse(req.body);if(!p.success)return error(res,400,'Data rute tidak valid.');
  const enrolledCount=db.busPassengers.filter(s=>scope(s)&&s.routeId===route.id).length;
  if(p.data.capacity<enrolledCount)return error(res,409,'Kapasitas tidak boleh lebih kecil dari jumlah penumpang terdaftar.');
  Object.assign(route,p.data,{activePassengers:enrolledCount});
  audit(a,schoolId,'SHUTTLE_ROUTE_UPDATE',route.id);res.json({data:route});
 });

 router.post(root+'/enrollments',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId);if(!isAdmin(a))return error(res,403,'Khusus administrator.');
  const p=z.object({routeId:id,studentId:id,pickupPoint:label,dropoffPoint:label,stopLocation:coords.optional()}).safeParse(req.body);if(!p.success)return error(res,400,'Penumpang tidak valid.');
  const v=p.data,route=db.transportRoutes.find(r=>scope(r)&&r.id===v.routeId);
  if(!route||!db.students.some(s=>scope(s)&&s.id===v.studentId&&s.status==='ACTIVE'))return error(res,400,'Rute atau siswa tidak valid.');
  if(db.busPassengers.some(s=>scope(s)&&s.studentId===v.studentId))return error(res,409,'Siswa sudah terdaftar pada rute.');
  if(db.busPassengers.filter(s=>scope(s)&&s.routeId===route.id).length>=route.capacity)return error(res,409,'Armada penuh.');
  const r={...v,id:randomUUID(),tenantId:a.tenantId,schoolId,status:'WAITING' as const};db.busPassengers.push(r);route.activePassengers=db.busPassengers.filter(s=>scope(s)&&s.routeId===route.id).length;audit(a,schoolId,'SHUTTLE_ENROLL',r.id);res.status(201).json({data:r});
 });

 router.delete(root+'/enrollments/:id',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId);if(!isAdmin(a))return error(res,403,'Khusus administrator.');
  const idx=db.busPassengers.findIndex(p=>scope(p)&&p.id===req.params.id);
  if(idx<0)return error(res,404,'Pendaftaran penumpang tidak ditemukan.');
  const row=db.busPassengers[idx];
  if(db.shuttleTrips.some(t=>scope(t)&&t.status==='ACTIVE'&&t.passengers.some(p=>p.studentId===row.studentId&&p.status==='BOARDED')))return error(res,409,'Siswa sedang berada di dalam kendaraan shuttle aktif.');
  db.busPassengers.splice(idx,1);
  const route=db.transportRoutes.find(r=>scope(r)&&r.id===row.routeId);
  if(route)route.activePassengers=db.busPassengers.filter(s=>scope(s)&&s.routeId===route.id).length;
  audit(a,schoolId,'SHUTTLE_UNENROLL',row.id,{studentId:row.studentId,routeId:row.routeId});
  res.json({data:{removed:true,id:row.id}});
 });

 router.post(root+'/trips',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId);if(!isAdmin(a))return error(res,403,'Khusus administrator.');
  const p=z.object({routeId:id,driverId:id,assistantId:id.optional(),date,direction:z.enum(['TO_SCHOOL','TO_HOME'])}).safeParse(req.body);if(!p.success)return error(res,400,'Perjalanan tidak valid.');
  const v=p.data,route=db.transportRoutes.find(r=>scope(r)&&r.id===v.routeId);
  const crew=(userId:string,role:string)=>db.memberships.some(m=>m.tenantId===a.tenantId&&m.schoolId===schoolId&&m.userId===userId&&m.role===role&&m.status==='ACTIVE')&&db.users.some(u=>u.id===userId&&u.isActive);
  if(!route||v.date<schoolDay()||!crew(v.driverId,'SHUTTLE_DRIVER')||v.assistantId&&(!crew(v.assistantId,'SHUTTLE_ASSISTANT')||v.assistantId===v.driverId))return error(res,400,'Rute, tanggal atau petugas tidak valid.');
  if(db.shuttleTrips.some(t=>scope(t)&&t.routeId===v.routeId&&t.date===v.date&&t.direction===v.direction&&t.status!=='CANCELLED'))return error(res,409,'Perjalanan rute ini sudah dibuat.');
  const pax=db.busPassengers.filter(s=>scope(s)&&s.routeId===route.id&&db.students.some(st=>scope(st)&&st.id===s.studentId&&st.status==='ACTIVE'));
  if(!pax.length||pax.length>route.capacity)return error(res,409,'Manifest kosong atau melebihi kapasitas.');
  if(v.direction==='TO_HOME'&&db.pickupRequests.some(r=>scope(r)&&r.date===v.date&&r.status!=='CANCELLED'&&r.studentIds.some(id=>pax.some(s=>s.studentId===id))))return error(res,409,'Ada siswa dengan penjemputan pribadi pada tanggal ini.');
  const trip:ShuttleTrip={id:randomUUID(),tenantId:a.tenantId,schoolId,...v,status:'SCHEDULED',createdAt:now(),passengers:pax.map(s=>({studentId:s.studentId,pickupPoint:s.pickupPoint,dropoffPoint:s.dropoffPoint,stopLocation:s.stopLocation,status:'WAITING'}))};
  db.shuttleTrips.push(trip);audit(a,schoolId,'SHUTTLE_TRIP_CREATE',trip.id);res.status(201).json({data:{id:trip.id}});
 });

 router.post(root+'/trips/:id/action',auth,(req,res)=>{
  const {a,schoolId}=context(req),scope=same(a,schoolId),t=db.shuttleTrips.find(t=>scope(t)&&t.id===req.params.id);if(!t||!staffTrip(a,t)&&!(parent(a)&&t.passengers.some(p=>ownsStudent(a,p.studentId))))return error(res,404,'Perjalanan tidak ditemukan.');
  const p=z.object({
   action:z.enum(['START','BOARD','DROP','ABSENT','SKIP','END','CANCEL','INCIDENT','SOS','BREAKDOWN','DELAY','ROUTE_CHANGE','RESOLVE_INCIDENT']),
   studentId:id.optional(),verified:z.boolean().optional(),
   incident:z.string().trim().min(1).max(400).optional(),
   replacementBus:z.string().trim().max(80).optional(),
   delayMinutes:z.number().int().min(1).max(180).optional()
  }).safeParse(req.body);if(!p.success)return error(res,400,'Aksi tidak valid.');
  const v=p.data,pass=t.passengers.find(s=>s.studentId===v.studentId);
  if(v.action==='SKIP'){
   if(!parent(a)||!pass||!ownsStudent(a,pass.studentId)||t.status!=='SCHEDULED'||pass.status!=='WAITING')return error(res,403,'Izin absen sebelum perjalanan dimulai.');
   pass.status='ABSENT';
  }else{
   if(!staffTrip(a,t))return error(res,403,'Bukan petugas perjalanan ini.');
   if(v.action==='START'){
    if(t.status!=='SCHEDULED'||t.date!==schoolDay()||!(isAdmin(a)||a.role==='SHUTTLE_DRIVER')||!v.verified)return error(res,409,'Perjalanan belum siap atau checklist belum dikonfirmasi.');
    if(db.shuttleTrips.some(q=>scope(q)&&q.id!==t.id&&q.status==='ACTIVE'&&(q.routeId===t.routeId||q.driverId===t.driverId||t.assistantId&&q.assistantId===t.assistantId)))return error(res,409,'Armada atau petugas sedang menjalankan perjalanan lain.');
    t.status='ACTIVE';t.startedAt=now();
    notifyMove(a,schoolId,t.passengers.filter(s=>s.status==='WAITING').map(s=>s.studentId),'Perjalanan shuttle telah dimulai. Pantau posisi armada secara langsung.');
   }else if(v.action==='CANCEL'){
    if(!isAdmin(a)||t.status!=='SCHEDULED')return error(res,409,'Hanya jadwal yang belum dimulai dapat dibatalkan.');
    t.status='CANCELLED';notifyMove(a,schoolId,t.passengers.map(s=>s.studentId),'Jadwal shuttle dibatalkan oleh sekolah.');
   }else{
    if(t.status!=='ACTIVE')return error(res,409,'Perjalanan tidak aktif.');
    if(v.action==='END'){
     if(!tripCanClose(t)||!v.verified)return error(res,409,'Pastikan semua siswa turun atau absen dan lakukan pemeriksaan akhir.');
     t.status='COMPLETED';t.endedAt=now();delete t.location;
    }else if(v.action==='INCIDENT'){
     if(!v.incident)return error(res,400,'Isi laporan insiden.');
     t.incident=v.incident;
     notifyMove(a,schoolId,t.passengers.map(s=>s.studentId),'Ada kendala pada perjalanan shuttle. Hubungi sekolah untuk informasi.');
     notifyMoveStaff(a.tenantId,schoolId,`Laporan kendala shuttle (${t.id.slice(0,6).toUpperCase()}): ${v.incident}`);
    }else if(v.action==='SOS'){
     const note=v.incident||'Sinyal darurat SOS diaktifkan oleh petugas armada.';
     t.incident=`[SOS] ${note}`.slice(0,480);
     notifyMoveStaff(a.tenantId,schoolId,`DARURAT SOS SHUTTLE (${t.id.slice(0,6).toUpperCase()}): ${note}`);
     notifyMove(a,schoolId,t.passengers.map(s=>s.studentId),'Sekolah sedang menangani pemberitahuan darurat perjalanan shuttle. Tim sekolah segera menghubungi wali.');
    }else if(v.action==='BREAKDOWN'){
     if(!v.incident)return error(res,400,'Isi detail kendala kendaraan.');
     const rep=v.replacementBus?` · Armada pengganti: ${v.replacementBus}`:'';
     t.incident=`[BREAKDOWN] ${v.incident}${rep}`.slice(0,480);
     notifyMoveStaff(a.tenantId,schoolId,`Kendala mekanis armada (${t.id.slice(0,6).toUpperCase()}): ${v.incident}${rep}`);
     notifyMove(a,schoolId,t.passengers.map(s=>s.studentId),`Armada shuttle mengalami kendala teknis.${rep?` ${rep.slice(3)} sedang disiapkan.`:' Sekolah sedang menyiapkan penanganan.'}`);
    }else if(v.action==='DELAY'){
     const mins=v.delayMinutes?` (~${v.delayMinutes} menit)`:'';
     const note=v.incident||`Keterlambatan lalu lintas${mins}.`;
     t.incident=`[DELAY] ${note}`.slice(0,480);
     notifyMove(a,schoolId,t.passengers.map(s=>s.studentId),`Perjalanan shuttle mengalami keterlambatan${mins}. Mohon menunggu informasi terbaru.`);
    }else if(v.action==='ROUTE_CHANGE'){
     if(!v.incident)return error(res,400,'Isi alasan pengalihan rute.');
     t.incident=`[ROUTE_CHANGE] ${v.incident}`.slice(0,480);
     notifyMove(a,schoolId,t.passengers.map(s=>s.studentId),'Rute shuttle dialihkan sementara karena kondisi jalan. Pantau estimasi terbaru.');
    }else if(v.action==='RESOLVE_INCIDENT'){
     if(!isAdmin(a)&&a.role!=='SHUTTLE_DRIVER')return error(res,403,'Hanya administrator atau pengemudi dapat menutup insiden.');
     delete t.incident;
     notifyMove(a,schoolId,t.passengers.map(s=>s.studentId),'Kendala perjalanan shuttle telah tertangani dan perjalanan kembali normal.');
    }else{
     if(!pass||!v.verified)return error(res,400,'Konfirmasi siswa secara fisik saat kendaraan berhenti.');
     if(v.action==='BOARD'&&pass.status==='WAITING'&&db.students.some(s=>scope(s)&&s.id===pass.studentId&&s.status==='ACTIVE')){pass.status='BOARDED';pass.boardedAt=now();notifyMove(a,schoolId,[pass.studentId],'Siswa telah naik kendaraan shuttle.');}
     else if(v.action==='DROP'&&pass.status==='BOARDED'){pass.status='DROPPED_OFF';pass.droppedAt=now();notifyMove(a,schoolId,[pass.studentId],'Siswa telah turun dan serah terima dikonfirmasi.');}
     else if(v.action==='ABSENT'&&pass.status==='WAITING'){pass.status='ABSENT';notifyMove(a,schoolId,[pass.studentId],'Siswa dicatat tidak naik shuttle.');}
     else return error(res,409,'Urutan status penumpang tidak valid.');
    }
   }
  }
  audit(a,schoolId,'SHUTTLE_'+v.action,t.id,{studentId:v.studentId,replacementBus:v.replacementBus,delayMinutes:v.delayMinutes});res.json({data:{id:t.id,status:t.status,incident:t.incident}});
 });

 router.post(root+'/trips/:id/location',auth,(req,res)=>{
  const {a,schoolId}=context(req),t=db.shuttleTrips.find(t=>same(a,schoolId)(t)&&t.id===req.params.id);
  if(!t||a.role!=='SHUTTLE_DRIVER'||t.driverId!==a.user.id||t.status!=='ACTIVE')return error(res,403,'GPS hanya untuk pengemudi perjalanan aktif.');
  const p=z.object({latitude:z.number().finite().min(-90).max(90),longitude:z.number().finite().min(-180).max(180),accuracy:z.number().finite().min(0).max(10000),at:z.number().int()}).safeParse(req.body);
  if(!p.success||p.data.at>Date.now()+5000||p.data.at<Date.now()-60000)return error(res,400,'Lokasi tidak valid atau kedaluwarsa.');
  if(!t.location||p.data.at>t.location.at){t.location=p.data;checkProximityAlerts(a.tenantId,schoolId,t);}
  res.json({data:{at:t.location.at}});
 });
}

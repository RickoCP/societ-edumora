import {randomUUID,randomBytes,createHash,timingSafeEqual} from 'node:crypto';
import {z} from 'zod';
import type {Router,RequestHandler,Request} from 'express';
import type {AuthContext} from './auth.ts';
import {db} from './db.ts';
import {tenantActive,planFor,deny} from './scope.ts';
import {schoolDay,distanceMeters} from './move-model.ts';
import type {MoveDevice,MoveDeviceKind} from './move-advanced-model.ts';
const root='/schools/:schoolId/transport/move';
const admin=(a:AuthContext)=>['SCHOOL_ADMIN','SCHOOL_PRINCIPAL','YAYASAN_ADMIN'].includes(a.role);
const hash=(x:string)=>createHash('sha256').update(x).digest('hex');
const token=()=> 'move_'+randomBytes(32).toString('hex');
const id=z.string().min(1).max(120);
const kind=z.enum(['GPS','NATIVE','CCTV','RFID','ANPR','PARKING']);
const identity=(d:MoveDevice)=>{const {keyHash,...rest}=d;return rest;};
const scope=(a:AuthContext,schoolId:string)=>(x:{tenantId:string;schoolId:string})=>x.tenantId===a.tenantId&&x.schoolId===schoolId;
const ctx=(req:Request)=>({a:(req as any).auth as AuthContext,schoolId:req.params.schoolId});
const viewerUrl=z.string().max(300).refine(v=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash;}catch{return false;}});
const plate=(x:string)=>x.toUpperCase().replace(/[^A-Z0-9]/g,'');
const eventSchema=z.discriminatedUnion('type',[
 z.object({type:z.literal('GPS'),tripId:id.optional(),latitude:z.number().finite().min(-90).max(90),longitude:z.number().finite().min(-180).max(180),accuracy:z.number().finite().min(0).max(10000)}),
 z.object({type:z.literal('CCTV'),event:z.enum(['MOTION','VEHICLE_DETECTED','CAMERA_OFFLINE','CAMERA_ONLINE'])}),
 z.object({type:z.literal('RFID'),uid:z.string().min(1).max(128)}),
 z.object({type:z.literal('ANPR'),plate:z.string().min(1).max(30),confidence:z.number().min(0).max(1)}),
 z.object({type:z.literal('PARKING'),occupied:z.number().int().min(0).max(500)})
]);
const eventInput=z.object({sequence:z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),at:z.number().int(),event:eventSchema});
export function attachMoveDevices(router:Router,auth:RequestHandler){
 router.get(root+'/devices',auth,(req,res)=>{
  const {a,schoolId}=ctx(req),inScope=scope(a,schoolId);if(!admin(a)&&a.role!=='SHUTTLE_DRIVER'&&a.role!=='PICKUP_OFFICER')return deny(res,403,'FORBIDDEN','Akses perangkat ditolak.');
  const devices=db.moveDevices.filter(d=>inScope(d)&&(admin(a)||a.role==='SHUTTLE_DRIVER'&&d.kind==='NATIVE'&&d.driverId===a.user.id||a.role==='PICKUP_OFFICER'&&['CCTV','RFID','ANPR','PARKING'].includes(d.kind)));
  const deviceIds=new Set(devices.map(d=>d.id));const events=db.moveDeviceEvents.filter(e=>inScope(e)&&deviceIds.has(e.deviceId)&&e.at>Date.now()-86400000).sort((a,b)=>b.at-a.at).slice(0,100);
  return res.json({data:{devices:devices.map(identity),events:events.map(e=>({...e,deviceName:devices.find(d=>d.id===e.deviceId)?.name,studentNames:e.kind==='RFID'&&Array.isArray(e.payload.studentIds)?db.students.filter(s=>inScope(s)&&(e.payload.studentIds as string[]).includes(s.id)).map(s=>s.fullName):undefined,pickupRefs:e.kind==='ANPR'&&Array.isArray(e.payload.pickupIds)?db.pickupRequests.filter(r=>inScope(r)&&(e.payload.pickupIds as string[]).includes(r.id)).map(r=>r.id.slice(0,6).toUpperCase()):undefined}))}});
 });
 router.post(root+'/devices',auth,(req,res)=>{
  const {a,schoolId}=ctx(req),same=scope(a,schoolId);const p=z.object({name:z.string().trim().min(1).max(100),kind,routeId:id.optional(),zoneId:id.optional(),viewerUrl:viewerUrl.optional()}).safeParse(req.body);
  if(!p.success)return deny(res,400,'INVALID_DEVICE','Perangkat tidak valid.');
  const v=p.data;if(!admin(a)&&!(a.role==='SHUTTLE_DRIVER'&&v.kind==='NATIVE'))return deny(res,403,'FORBIDDEN','Akses pendaftaran perangkat ditolak.');
  if(v.kind==='GPS'&&(!v.routeId||!db.transportRoutes.some(r=>same(r)&&r.id===v.routeId))||v.kind==='PARKING'&&(!v.zoneId||!db.pickupZones.some(z=>same(z)&&z.id===v.zoneId)))return deny(res,400,'INVALID_BINDING','Rute/zona tidak tersedia.');
  if(v.viewerUrl&&v.kind!=='CCTV'||v.kind!=='GPS'&&v.routeId||v.zoneId&&!['CCTV','ANPR','RFID','PARKING'].includes(v.kind)||v.zoneId&&!db.pickupZones.some(z=>same(z)&&z.id===v.zoneId))return deny(res,400,'INVALID_BINDING','Perangkat dan penempatan tidak cocok.');
  // Only driver can pair native device. Admin cannot issue credentials impersonating a driver.
  if(v.kind==='NATIVE'&&a.role!=='SHUTTLE_DRIVER')return deny(res,403,'FORBIDDEN','Pengemudi harus memasangkan perangkat sendiri.');
  if(db.moveDevices.filter(d=>same(d)&&d.active).length>=500)return deny(res,409,'DEVICE_LIMIT','Batas perangkat sekolah tercapai.');
  if(v.kind==='GPS'&&db.moveDevices.some(d=>same(d)&&d.active&&d.kind==='GPS'&&d.routeId===v.routeId))return deny(res,409,'DEVICE_EXISTS','Armada sudah memiliki tracker aktif.');
  if(v.kind==='NATIVE'&&db.moveDevices.some(d=>same(d)&&d.active&&d.kind==='NATIVE'&&d.driverId===a.user.id))return deny(res,409,'DEVICE_EXISTS','Nonaktifkan perangkat lama terlebih dahulu.');
  const secret=token(),d:MoveDevice={id:randomUUID(),tenantId:a.tenantId,schoolId,name:v.name,kind:v.kind,keyHash:hash(secret),active:true,routeId:v.routeId,zoneId:v.zoneId,viewerUrl:v.viewerUrl,driverId:v.kind==='NATIVE'?a.user.id:undefined,createdAt:new Date().toISOString(),lastSequence:0};
  db.moveDevices.push(d);db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'MOVE_DEVICE_REGISTER',resource:'moveDevice',resourceId:d.id,details:{kind:d.kind}});res.status(201).json({data:{...identity(d),secret}});
 });
 router.post(root+'/devices/:id/revoke',auth,(req,res)=>{
  const {a,schoolId}=ctx(req),d=db.moveDevices.find(d=>scope(a,schoolId)(d)&&d.id===req.params.id);
  if(!d||!(admin(a)||a.role==='SHUTTLE_DRIVER'&&d.kind==='NATIVE'&&d.driverId===a.user.id))return deny(res,404,'NOT_FOUND','Perangkat tidak ditemukan.');
  d.active=false;d.keyHash='';db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'MOVE_DEVICE_REVOKE',resource:'moveDevice',resourceId:d.id,details:{kind:d.kind}});res.json({data:identity(d)});
 });
 // Device credentials are not login sessions. Exact device binding and current tenant entitlement checked independently.
 router.post('/move-devices/:id/telemetry',(req,res)=>{
  const d=db.moveDevices.find(d=>d.id===req.params.id&&d.active),secret=req.headers.authorization?.match(/^Bearer (move_[a-f0-9]{64})$/)?.[1];
  if(!d||!secret||!d.keyHash||!timingSafeEqual(Buffer.from(hash(secret)),Buffer.from(d.keyHash)))return deny(res,401,'INVALID_DEVICE','Perangkat tidak aktif.');
  if(!tenantActive(d.tenantId)||!planFor(d.tenantId).modules.includes('M26')||!db.schools.some(s=>s.id===d.schoolId&&s.tenantId===d.tenantId))return deny(res,403,'DEVICE_DISABLED','Modul tidak aktif.');
  const p=eventInput.safeParse(req.body);if(!p.success)return deny(res,400,'INVALID_TELEMETRY','Telemetri tidak valid.');
  const v=p.data,e=v.event,now=Date.now();
  if(e.type!==d.kind&&!(e.type==='GPS'&&d.kind==='NATIVE'))return deny(res,400,'DEVICE_TYPE_MISMATCH','Jenis perangkat tidak cocok.');
  if(v.sequence<=d.lastSequence)return res.json({data:{duplicate:true,lastSequence:d.lastSequence}});
  if(v.at>now+5000||v.at<now-(e.type==='GPS'?60000:300000))return deny(res,400,'STALE_EVENT','Waktu telemetri kedaluwarsa.');
  if(d.lastSeenAt&&now-d.lastSeenAt<(e.type==='GPS'?1500:300))return deny(res,429,'DEVICE_RATE_LIMIT','Telemetri terlalu sering.');
  const same=(x:{tenantId:string;schoolId:string})=>x.tenantId===d.tenantId&&x.schoolId===d.schoolId;
  let payload:Record<string,unknown>={};
  if(e.type==='GPS'){
   if(d.kind==='NATIVE'&&(!db.memberships.some(m=>same(m as any)&&m.userId===d.driverId&&m.role==='SHUTTLE_DRIVER'&&m.status==='ACTIVE')||!db.users.some(u=>u.id===d.driverId&&u.isActive)))return deny(res,403,'DRIVER_REVOKED','Keanggotaan pengemudi tidak aktif.');
   const trip=db.shuttleTrips.find(t=>same(t)&&t.status==='ACTIVE'&&(d.kind==='NATIVE'?t.driverId===d.driverId&&t.id===e.tripId:t.routeId===d.routeId&&(!e.tripId||t.id===e.tripId)));
   if(!trip)return deny(res,409,'NO_ACTIVE_TRIP','Tidak ada perjalanan aktif.');
   if(!db.memberships.some(m=>m.tenantId===d.tenantId&&m.schoolId===d.schoolId&&m.userId===trip.driverId&&m.role==='SHUTTLE_DRIVER'&&m.status==='ACTIVE')||!db.users.some(u=>u.id===trip.driverId&&u.isActive))return deny(res,403,'DRIVER_REVOKED','Keanggotaan pengemudi tidak aktif.');
   if(!trip.location||v.at>trip.location.at)trip.location={latitude:e.latitude,longitude:e.longitude,accuracy:e.accuracy,at:v.at};
   // Do not retain precise GPS history, only latest active vehicle position.
   payload={tripId:trip.id,accuracy:e.accuracy};
  }else if(e.type==='RFID'){
   const card=db.smartCards.find(c=>same(c)&&c.status==='ACTIVE'&&c.cardUid===e.uid);
   const students=card&&db.students.some(s=>same(s)&&s.id===card.studentId&&s.status==='ACTIVE')?[card.studentId]:[];
   payload={matched:students.length>0,studentIds:students};
  }else if(e.type==='ANPR'){
   const matches=e.confidence>=0.85?db.pickupRequests.filter(r=>same(r)&&r.date===schoolDay()&&['REQUESTED','ARRIVED','CALLED'].includes(r.status)&&plate(r.plate)===plate(e.plate)).map(r=>r.id):[];
   payload={matched:matches.length>0,pickupIds:matches,confidence:e.confidence}; // Never persist raw vehicle plate from camera.
  }else if(e.type==='PARKING'){
   const zone=db.pickupZones.find(z=>same(z)&&z.id===d.zoneId);if(!zone)return deny(res,409,'ZONE_REMOVED','Zona tidak tersedia.');
   payload={zoneId:zone.id,occupied:e.occupied,configuredCapacity:zone.capacity};
  }else payload={event:e.event,zoneId:d.zoneId};
  d.lastSeenAt=now;d.lastSequence=v.sequence;
  // GPS heartbeat is reflected in lastSeenAt; metadata for other devices is bounded and retained briefly.
  if(e.type!=='GPS'){
   db.moveDeviceEvents.push({id:randomUUID(),tenantId:d.tenantId,schoolId:d.schoolId,deviceId:d.id,kind:d.kind,at:v.at,sequence:v.sequence,payload});
   const events=db.moveDeviceEvents.filter(e=>same(e)).sort((a,b)=>b.at-a.at);
   if(events.length>2000){const old=new Set(events.slice(2000).map(e=>e.id));db.moveDeviceEvents=db.moveDeviceEvents.filter(e=>!old.has(e.id));}
  }
  // Device evidence is advisory. No check-in, handover, or departure state is changed by sensors.
  return res.json({data:{accepted:true,lastSequence:d.lastSequence}});
 });
}

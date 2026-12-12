import {randomUUID,createHash} from 'node:crypto';
import {db} from './db.ts';
import {distanceMeters,locationFresh,schoolDay,computePickupSla,type Coordinates,type PickupRequest,type ShuttleTrip,type ShuttlePassenger,type MoveSettings} from './move-model.ts';
import {normalizeEnvValue} from './env.ts';
import {tenantActive,planFor} from './scope.ts';

function parseWindowMinutes(hhmm?:string){
 if(!hhmm||!/^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm))return null;
 const [h,m]=hhmm.split(':').map(Number);
 return h*60+m;
}

export function optimizeStops(start:Coordinates,stops:ShuttlePassenger[],end?:Coordinates,options?:{averageSpeedKmh?:number;trafficFactor?:number}){
 // Capacitated/time-window-aware deterministic VRP nearest-neighbor + bounded 2-opt.
 // Coordinates never leave the school boundary unless traffic provider is explicitly opted in.
 const located=stops.filter(s=>s.stopLocation),missing=stops.filter(s=>!s.stopLocation);
 const speedKmh=Math.max(5,Math.min(60,options?.averageSpeedKmh??20));
 const roadFactor=options?.trafficFactor??1.28; // Urban road-network winding factor over straight-line
 const pending=[...located],ordered:ShuttlePassenger[]=[];
 let cursor=start;
 const hasTimeWindows=located.some(s=>s.timeWindow?.start||s.timeWindow?.end);
 while(pending.length){
  let best=0,bestScore=Infinity;
  for(let i=0;i<pending.length;i++){
   const dist=distanceMeters(cursor,pending[i].stopLocation!);
   const winEnd=parseWindowMinutes(pending[i].timeWindow?.end);
   const winStart=parseWindowMinutes(pending[i].timeWindow?.start);
   // Time-window urgency penalty pulls tighter/earlier windows earlier without breaking proximity.
   const windowPenalty=winEnd!==null?(winEnd-360)*4:winStart!==null?(winStart-360)*2:0;
   const score=dist+Math.max(0,windowPenalty);
   if(score<bestScore){bestScore=score;best=i;}
  }
  const [next]=pending.splice(best,1);
  ordered.push(next);
  cursor=next.stopLocation!;
 }
 function length(rows:ShuttlePassenger[]){
  let at=start,d=0;
  for(const s of rows){d+=distanceMeters(at,s.stopLocation!);at=s.stopLocation!;}
  return d+(end?distanceMeters(at,end):0);
 }
 function respectsWindows(rows:ShuttlePassenger[]){
  if(!hasTimeWindows)return true;
  let prevEnd=-Infinity;
  for(const s of rows){
   const e=parseWindowMinutes(s.timeWindow?.end);
   if(e!==null){if(e+10<prevEnd)return false;prevEnd=Math.max(prevEnd,e);}
  }
  return true;
 }
 for(let pass=0;pass<4;pass++){
  let improved=false;
  for(let i=0;i<ordered.length-1;i++){
   for(let j=i+1;j<ordered.length;j++){
    const alternative=[...ordered.slice(0,i),...ordered.slice(i,j+1).reverse(),...ordered.slice(j+1)];
    if(respectsWindows(alternative)&&length(alternative)+1<length(ordered)){
     ordered.splice(0,ordered.length,...alternative);
     improved=true;
    }
   }
  }
  if(!improved)break;
 }
 // Preserve original order when heuristic does not improve it.
 const baseline=length(located),candidate=length(ordered);
 const result=candidate<=baseline?ordered:located;
 const optimized=length(result);
 const savedMeters=Math.max(0,Math.round(baseline-optimized));
 const savedPercent=baseline>0?Math.round((savedMeters/baseline)*1000)/10:0;
 const estMinutes=(m:number)=>Math.ceil(((m*roadFactor)/1000)/speedKmh*60);
 const estimatedBaselineMinutes=estMinutes(baseline);
 const estimatedOptimizedMinutes=estMinutes(optimized);
 const estimatedMinutesSaved=Math.max(0,estimatedBaselineMinutes-estimatedOptimizedMinutes);
 const rationale:string[]=[];
 if(savedMeters>0)rationale.push(`Menghemat sekitar ${(savedMeters/1000).toFixed(2)} km (${savedPercent}%) jarak tempuh rute dan ±${estimatedMinutesSaved} menit waktu perjalanan.`);
 else rationale.push('Urutan titik jemput saat ini sudah optimal berdasarkan jarak dan jendela waktu.');
 if(hasTimeWindows)rationale.push('Mempertimbangkan jendela waktu (time window) penjemputan siswa.');
 if(missing.length)rationale.push(`${missing.length} siswa belum memiliki koordinat titik rumah sehingga ditempatkan di akhir urutan.`);
 rationale.push('Perubahan tidak diterapkan otomatis; memerlukan persetujuan administrator sebelum perjalanan dimulai.');
 return {
  ordered:[...result,...missing].map(s=>s.studentId),
  baselineMeters:Math.round(baseline),
  optimizedMeters:Math.round(optimized),
  savedMeters,
  savedPercent,
  estimatedBaselineMinutes,
  estimatedOptimizedMinutes,
  estimatedMinutesSaved,
  missing:missing.map(s=>s.studentId),
  hasTimeWindows,
  rationale,
  method:'VRP_TIMEWINDOW_2OPT'
 };
}

export function optimizeFleetVrp(
 schoolLocation:Coordinates,
 routes:{id:string;routeName:string;busNumber:string;capacity:number}[],
 enrollments:{id:string;routeId:string;studentId:string;pickupPoint:string;dropoffPoint:string;stopLocation?:Coordinates}[],
 averageSpeedKmh=20
){
 // Multi-vehicle Capacitated VRP (CVRP) load-balancing & geographic proximity recommendation.
 // Strictly read-only preview — never mutates active trips or route enrollments automatically.
 const byRoute=new Map<string,typeof enrollments>();
 for(const r of routes)byRoute.set(r.id,[]);
 for(const e of enrollments){const list=byRoute.get(e.routeId);if(list)list.push(e);}
 const routeSummaries=routes.map(r=>{
  const members=byRoute.get(r.id)||[];
  const located=members.filter(m=>m.stopLocation);
  const centroid=located.length?{
   latitude:located.reduce((a,b)=>a+b.stopLocation!.latitude,0)/located.length,
   longitude:located.reduce((a,b)=>a+b.stopLocation!.longitude,0)/located.length
  }:schoolLocation;
  const opt=optimizeStops(schoolLocation,members.map(m=>({studentId:m.studentId,pickupPoint:m.pickupPoint,dropoffPoint:m.dropoffPoint,stopLocation:m.stopLocation,status:'WAITING'})),schoolLocation,{averageSpeedKmh});
  const utilizationPct=r.capacity>0?Math.round((members.length/r.capacity)*1000)/10:0;
  return {routeId:r.id,routeName:r.routeName,busNumber:r.busNumber,capacity:r.capacity,assignedCount:members.length,utilizationPct,centroid,baselineMeters:opt.baselineMeters,optimizedMeters:opt.optimizedMeters,savedMeters:opt.savedMeters,estimatedMinutesSaved:opt.estimatedMinutesSaved,missingCoords:opt.missing.length};
 });
 const totalAssigned=routeSummaries.reduce((a,b)=>a+b.assignedCount,0);
 const totalCapacity=routeSummaries.reduce((a,b)=>a+b.capacity,0);
 const avgUtil=totalCapacity>0?(totalAssigned/totalCapacity)*100:0;
 const transferSuggestions:{studentId:string;fromRouteId:string;fromRouteName:string;toRouteId:string;toRouteName:string;reason:string;distanceImprovementMeters:number}[]=[];
 // Identify overloaded (>85% capacity) or geographically misaligned stops when >1 route exists.
 if(routeSummaries.length>=2){
  for(const src of routeSummaries){
   const members=(byRoute.get(src.routeId)||[]).filter(m=>m.stopLocation);
   for(const m of members){
    const currentDist=distanceMeters(m.stopLocation!,src.centroid);
    let bestTarget:typeof routeSummaries[number]|null=null;
    let bestImprovement=0;
    for(const dst of routeSummaries){
     if(dst.routeId===src.routeId)continue;
     if(dst.assignedCount>=dst.capacity)continue;
     const targetDist=distanceMeters(m.stopLocation!,dst.centroid);
     const improvement=Math.round(currentDist-targetDist);
     const loadDiff=src.utilizationPct-dst.utilizationPct;
     if((improvement>=500||(loadDiff>=25&&improvement>=-200))&&improvement>bestImprovement){
      bestImprovement=improvement;
      bestTarget=dst;
     }
    }
    if(bestTarget&&transferSuggestions.length<10){
     transferSuggestions.push({
      studentId:m.studentId,
      fromRouteId:src.routeId,
      fromRouteName:src.routeName,
      toRouteId:bestTarget.routeId,
      toRouteName:bestTarget.routeName,
      distanceImprovementMeters:Math.max(0,bestImprovement),
      reason:bestImprovement>=500?`Titik jemput ${(bestImprovement/1000).toFixed(2)} km lebih dekat ke klaster ${bestTarget.routeName}.`:`Menyeimbangkan beban armada (${src.utilizationPct}% → ${bestTarget.utilizationPct}%).`
     });
    }
   }
  }
 }
 const totalSavedMeters=routeSummaries.reduce((a,b)=>a+b.savedMeters,0);
 const totalMinutesSaved=routeSummaries.reduce((a,b)=>a+b.estimatedMinutesSaved,0);
 const loadSpreadPct=routeSummaries.length?Math.round((Math.max(...routeSummaries.map(r=>r.utilizationPct))-Math.min(...routeSummaries.map(r=>r.utilizationPct)))*10)/10:0;
 return {
  routes:routeSummaries.map(({centroid,...rest})=>rest),
  transferSuggestions,
  summary:{
   totalRoutes:routes.length,
   totalAssigned,
   totalCapacity,
   averageUtilizationPct:Math.round(avgUtil*10)/10,
   loadSpreadPct,
   totalSavedMeters,
   totalMinutesSaved,
   balanced:loadSpreadPct<=25&&transferSuggestions.length===0
  },
  advisoryOnly:true,
  method:'CVRP_CENTROID_LOAD_BALANCE'
 };
}

const median=(n:number[])=>{const s=[...n].sort((a,b)=>a-b);return s.length?s[Math.floor(s.length/2)]:null;};

export function predictQueue(
 rows:PickupRequest[],
 capacity:number,
 timestamp=Date.now(),
 context?:{schoolId?:string;tenantId?:string}
){
 const now=new Date(timestamp),today=schoolDay(now);
 const duration=rows.filter(r=>r.status==='COMPLETED'&&r.calledAt&&r.completedAt&&timestamp-Date.parse(r.completedAt)<30*86400000).map(r=>(Date.parse(r.completedAt!)-Date.parse(r.calledAt!))/60000).filter(x=>Number.isFinite(x)&&x>0&&x<=60);
 const serviceMinutes=median(duration)??3;
 const waiting=rows.filter(r=>r.date===today&&r.status==='ARRIVED').length;
 const called=rows.filter(r=>r.status==='CALLED').length;
 const scheduledToday=rows.filter(r=>r.date===today&&r.status==='REQUESTED').length;
 const weekday=now.toLocaleDateString('en-US',{timeZone:'Asia/Jakarta',weekday:'short'});
 const minuteOfDay=(t:number)=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(t)).split(':').map(Number);return p[0]*60+p[1];};
 const currentMin=minuteOfDay(timestamp);

 // School calendar & events awareness (half-day / exam / school events increase dismissal surge)
 let calendarMultiplier=1;
 let calendarNote='Jadwal pulang reguler.';
 if(context?.tenantId&&context?.schoolId){
  const todayExceptions=db.calendarExceptions.filter(c=>c.tenantId===context.tenantId&&c.schoolId===context.schoolId&&c.date===today);
  const todayEvents=db.schoolEvents.filter(e=>e.tenantId===context.tenantId&&e.schoolId===context.schoolId&&e.status==='OPEN'&&e.startAt.slice(0,10)<=today&&e.endAt.slice(0,10)>=today);
  if(todayEvents.length){calendarMultiplier=1.25;calendarNote=`Ada agenda sekolah (${todayEvents[0].title}); potensi kepadatan penjemputan +25%.`;}
  else if(todayExceptions.length){calendarMultiplier=1.15;calendarNote=`Penyesuaian kalender sekolah (${todayExceptions[0].title}); kepadatan diperkirakan +15%.`;}
 }

 const countWindow=(windowMinutes:number)=>{
  const days=new Map<string,number>();
  for(const r of rows){
   if(!r.arrivedAt)continue;
   const at=Date.parse(r.arrivedAt),d=new Date(at);
   if(!Number.isFinite(at)||at>=timestamp||timestamp-at>56*86400000||r.date===today||d.toLocaleDateString('en-US',{timeZone:'Asia/Jakarta',weekday:'short'})!==weekday)continue;
   const m=minuteOfDay(at);
   if(m>=currentMin&&m<currentMin+windowMinutes)days.set(r.date,(days.get(r.date)||0)+1);
  }
  for(const r of rows){
   if(r.date>=today||!r.arrivedAt||timestamp-Date.parse(r.arrivedAt)>56*86400000)continue;
   if(new Date(r.arrivedAt).toLocaleDateString('en-US',{timeZone:'Asia/Jakarta',weekday:'short'})===weekday&&!days.has(r.date))days.set(r.date,0);
  }
  return days;
 };

 const days15=countWindow(15),days30=countWindow(30),days60=countWindow(60);
 const avgMap=(m:Map<string,number>)=>m.size?Math.round(([...m.values()].reduce((a,b)=>a+b,0)/m.size)*calendarMultiplier):null;
 const expected15=avgMap(days15);
 const expected30=avgMap(days30);
 const expected60=avgMap(days60);

 // Walk-forward historical accuracy evaluation (MAE on matching-weekday 15m arrivals)
 const daySeries=[...days15.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([,v])=>v);
 let maeVehicles:number|null=null;
 if(daySeries.length>=2){
  let errSum=0;
  for(let i=1;i<daySeries.length;i++){
   const pred=daySeries.slice(0,i).reduce((a,b)=>a+b,0)/i;
   errSum+=Math.abs(daySeries[i]-pred);
  }
  maeVehicles=Math.round((errSum/(daySeries.length-1))*100)/100;
 }

 // Peak-hour distribution across dismissal windows (06:00 - 18:00)
 const hourBuckets=new Map<number,number>();
 for(const r of rows){
  if(!r.arrivedAt||timestamp-Date.parse(r.arrivedAt)>56*86400000)continue;
  const h=Math.floor(minuteOfDay(Date.parse(r.arrivedAt))/60);
  hourBuckets.set(h,(hourBuckets.get(h)||0)+1);
 }
 const peakHours=[...hourBuckets.entries()]
  .sort((a,b)=>a[0]-b[0])
  .map(([hour,total])=>({window:`${String(hour).padStart(2,'0')}:00–${String(hour+1).padStart(2,'0')}:00`,vehicles:total}));
 const busiest=peakHours.length?[...peakHours].sort((a,b)=>b.vehicles-a.vehicles)[0]:null;

 const available=Math.max(0,capacity);
 const buildInterval=(minutes:number,exp:number|null)=>{
  const throughput=available?Math.floor(minutes*available/serviceMinutes):0;
  const demand=exp!==null?exp:Math.min(scheduledToday,Math.max(0,Math.round(scheduledToday*(minutes/60))));
  const backlog=available?Math.max(0,waiting+called+demand-throughput):null;
  const estWait=available?Math.ceil((waiting+called+demand)*serviceMinutes/available):null;
  const loadLevel=estWait===null?'NORMAL':estWait>=20?'KRITIS':estWait>=10?'PADAT':'NORMAL';
  return {minutes,expectedVehicles:exp,projectedVehicles:demand,throughput,expectedBacklog:backlog,estimatedWaitMinutes:estWait,loadLevel};
 };
 const throughput15=available?Math.floor(15*available/serviceMinutes):0;
 const intervals=[buildInterval(15,expected15),buildInterval(30,expected30),buildInterval(60,expected60)];
 const peakDemand=Math.max(waiting+called+(expected15??scheduledToday),1);
 const recommendedOfficers=Math.max(1,Math.min(12,Math.ceil(peakDemand/Math.max(3,available||3))));
 const recommendedSlots=peakDemand>Math.max(6,available*2)
  ?['Gelombang 1 (15 menit pertama — kelas rendah)','Gelombang 2 (15–30 menit — kelas atas)','Gelombang 3 (30–45 menit — ekstrakurikuler)']
  :['Slot reguler sudah memadai untuk volume antrean saat ini.'];
 const confidence=duration.length>=20&&days15.size>=4?'HIGH':duration.length>=10&&days15.size>=2?'MEDIUM':duration.length>=5?'LOW':'INSUFFICIENT';

 return {
  waiting,called,scheduledToday,capacity:available,
  serviceMinutes:Math.round(serviceMinutes*10)/10,
  serviceSamples:duration.length,
  historicalDays:days15.size,
  expectedArrivals15m:expected15,
  expectedBacklog15m:expected15===null?null:Math.max(0,waiting+called+expected15-throughput15),
  estimatedWaitMinutes:available?Math.ceil((waiting+called)*serviceMinutes/available):null,
  confidence,
  intervals,
  peakHours,
  busiestWindow:busiest?.window??null,
  calendarImpact:{multiplier:calendarMultiplier,note:calendarNote},
  accuracy:{maeVehicles,evaluatedDays:Math.max(0,daySeries.length-1)},
  recommendations:{recommendedOfficers,recommendedSlots},
  method:'HISTORICAL_MEDIAN_WEEKDAY_CALENDAR'
 };
}

export function buildMoveAssistantReport(params:{
 tenantId:string;
 schoolId:string;
 mode:'DAILY_SUMMARY'|'DELAY_ANALYSIS'|'QUEUE_ANOMALY'|'OPERATIONAL_ADVICE';
 question?:string;
}){
 const {tenantId,schoolId,mode,question}=params;
 const scope=(r:{tenantId:string;schoolId:string})=>r.tenantId===tenantId&&r.schoolId===schoolId;
 const today=schoolDay();
 const pickups=db.pickupRequests.filter(scope);
 const todayPickups=pickups.filter(p=>p.date===today);
 const zones=db.pickupZones.filter(scope);
 const activeCapacity=zones.filter(z=>z.active).reduce((a,z)=>a+z.capacity,0);
 const prediction=predictQueue(pickups,activeCapacity,Date.now(),{tenantId,schoolId});
 const sla=computePickupSla(pickups,7,15);
 const trips=db.shuttleTrips.filter(t=>scope(t)&&(t.date===today||t.status==='ACTIVE'));
 const activeTrips=trips.filter(t=>t.status==='ACTIVE');
 const staleTrips=activeTrips.filter(t=>!locationFresh(t));
 const incidentTrips=trips.filter(t=>!!t.incident);
 const devices=db.moveDevices.filter(d=>scope(d)&&d.active);
 const offlineDevices=devices.filter(d=>d.lastSeenAt&&Date.now()-d.lastSeenAt>600000);
 const findings:string[]=[];
 const recommendations:string[]=[];
 const anomalies:string[]=[];

 // Delay analysis
 if(staleTrips.length)anomalies.push(`${staleTrips.length} armada shuttle aktif mengalami GPS kedaluwarsa/offline (>45 detik).`);
 if(incidentTrips.length)anomalies.push(`${incidentTrips.length} perjalanan shuttle melaporkan kendala/insiden aktif.`);
 if(prediction.estimatedWaitMinutes!==null&&prediction.estimatedWaitMinutes>=15)anomalies.push(`Estimasi waktu tunggu penjemputan saat ini ~${prediction.estimatedWaitMinutes} menit (melebihi target SLA 15 menit).`);
 if(offlineDevices.length)anomalies.push(`${offlineDevices.length} perangkat IoT gerbang/armada tidak mengirim heartbeat >10 menit.`);

 const waitingNotReady=todayPickups.filter(p=>p.status==='ARRIVED'&&p.readyIds.length<p.studentIds.length).length;
 if(waitingNotReady>0)anomalies.push(`${waitingNotReady} kendaraan sudah tiba namun siswa belum seluruhnya ditandai siap oleh guru kelas.`);

 if(mode==='DELAY_ANALYSIS'){
  findings.push(`Perjalanan shuttle hari ini: ${trips.length} total (${activeTrips.length} aktif, ${trips.filter(t=>t.status==='COMPLETED').length} selesai).`);
  findings.push(`Armada dengan GPS terlambat/offline: ${staleTrips.length}. Insiden aktif: ${incidentTrips.length}.`);
  if(incidentTrips.length)for(const t of incidentTrips.slice(0,3))findings.push(`Rute ${db.transportRoutes.find(r=>r.id===t.routeId)?.routeName||t.routeId}: ${t.incident}`);
  recommendations.push(staleTrips.length?'Hubungi pengemudi untuk memeriksa izin lokasi & baterai aplikasi Android Move Tracker.':'Seluruh armada aktif terpantau dengan sinyal GPS segar.');
  if(incidentTrips.length)recommendations.push('Koordinasikan armada cadangan atau kirim pembaruan estimasi kepada wali murid terdampak.');
 }else if(mode==='QUEUE_ANOMALY'){
  findings.push(`Antrean gerbang saat ini: ${prediction.waiting} menunggu, ${prediction.called} menuju zona, ${prediction.scheduledToday} terjadwal belum tiba.`);
  findings.push(`Kapasitas zona aktif: ${activeCapacity} kendaraan. ${prediction.calendarImpact.note}`);
  if(prediction.busiestWindow)findings.push(`Jam tersibuk historis: ${prediction.busiestWindow}.`);
  recommendations.push(`Disarankan ${prediction.recommendations.recommendedOfficers} petugas aktif di zona penjemputan.`);
  if(waitingNotReady>0)recommendations.push(`Prioritaskan koordinasi dengan wali kelas untuk menyiapkan ${waitingNotReady} antrean yang kendaraannya sudah tiba.`);
 }else if(mode==='OPERATIONAL_ADVICE'){
  findings.push(`SLA 7 hari terakhir: kepatuhan ${sla.slaCompliancePct??'—'}%, rata-rata tunggu total ${sla.avgTotalWaitMinutes??'—'} menit (${sla.measuredSamples} sampel).`);
  findings.push(`Efisiensi zona: ${zones.filter(z=>z.active).length} zona aktif (${activeCapacity} slot mobil). Perangkat IoT aktif: ${devices.length}.`);
  recommendations.push(...prediction.recommendations.recommendedSlots);
  if(activeCapacity===0)recommendations.push('Tambahkan minimal 1 zona penjemputan aktif agar pemanggilan antrean berjalan.');
  if(offlineDevices.length)recommendations.push('Periksa koneksi gateway lokal & lakukan rotasi kredensial jika perangkat diganti.');
 }else{
  findings.push(`Ringkasan harian (${today}): ${todayPickups.length} permintaan penjemputan (${todayPickups.filter(p=>p.status==='COMPLETED').length} selesai, ${prediction.waiting} antre, ${prediction.called} dipanggil).`);
  findings.push(`Shuttle hari ini: ${trips.length} trip (${activeTrips.length} berjalan, ${trips.filter(t=>t.status==='COMPLETED').length} selesai, ${incidentTrips.length} kendala).`);
  findings.push(`Kepatuhan SLA 7 hari: ${sla.slaCompliancePct!==null?sla.slaCompliancePct+'%':'Belum cukup sampel'} · Median layanan ${prediction.serviceMinutes} menit.`);
  recommendations.push(anomalies.length?'Tindak lanjuti daftar anomali operasional di bawah secara fisik bersama petugas lapangan.':'Operasional penjemputan dan shuttle berjalan normal sesuai kapasitas.');
 }
 if(question)findings.push(`Konteks pertanyaan petugas: "${question.slice(0,180)}"`);
 return {
  mode,
  generatedAt:new Date().toISOString(),
  advisoryOnly:true,
  safetyNotice:'Analisis AI bersifat pendukung keputusan operasional. Verifikasi identitas fisik, serah terima anak, dan keselamatan perjalanan selalu menjadi wewenang penuh petugas sekolah.',
  metrics:{
   todayPickups:todayPickups.length,
   waiting:prediction.waiting,
   called:prediction.called,
   completedToday:todayPickups.filter(p=>p.status==='COMPLETED').length,
   activeTrips:activeTrips.length,
   staleGpsTrips:staleTrips.length,
   activeIncidents:incidentTrips.length,
   slaCompliancePct:sla.slaCompliancePct,
   offlineDevices:offlineDevices.length
  },
  findings,
  anomalies,
  recommendations
 };
}

export function trafficConfigured(){return process.env.EDUMORA_MOVE_TRAFFIC_ENABLED==='true'&&!!normalizeEnvValue(process.env.GOOGLE_ROUTES_API_KEY);}
export function targetFor(t:ShuttleTrip,p:ShuttlePassenger,settings:MoveSettings){
 if(!['WAITING','BOARDED'].includes(p.status))return null;
 return t.direction==='TO_HOME'?p.stopLocation:p.status==='WAITING'?p.stopLocation:settings.schoolLocation;
}
export function routeWaypoints(t:ShuttleTrip,p:ShuttlePassenger,settings:MoveSettings){
 const target=targetFor(t,p,settings);if(!target)return null;
 const remaining=t.passengers.filter(s=>t.direction==='TO_HOME'?s.status==='BOARDED':s.status==='WAITING');
 const index=remaining.findIndex(s=>s.studentId===p.studentId);
 // For morning onboard children, remaining pickup stops precede school.
 const earlier=t.direction==='TO_SCHOOL'&&p.status==='BOARDED'?remaining:index>=0?remaining.slice(0,index):[];
 if(earlier.length>20||earlier.some(s=>!s.stopLocation))return null;
 const intermediates=earlier.map(s=>s.stopLocation!);return {target,intermediates,routeFingerprint:createHash('sha256').update(JSON.stringify({target,intermediates})).digest('hex')};
}
export async function fetchTrafficRoute(origin:Coordinates,target:Coordinates,intermediates:Coordinates[],send=fetch){
 const waypoint=(c:Coordinates)=>({location:{latLng:{latitude:c.latitude,longitude:c.longitude}}});
 const r=await send('https://routes.googleapis.com/directions/v2:computeRoutes',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json','X-Goog-Api-Key':process.env.GOOGLE_ROUTES_API_KEY||'','X-Goog-FieldMask':'routes.duration,routes.staticDuration,routes.distanceMeters'},body:JSON.stringify({origin:waypoint(origin),destination:waypoint(target),intermediates:intermediates.map(waypoint),travelMode:'DRIVE',routingPreference:'TRAFFIC_AWARE'}),signal:AbortSignal.timeout(6000)});
 if(!r.ok)throw Error('ROUTES_UNAVAILABLE');
 const data=await r.json() as any,route=data.routes?.[0];const seconds=(value:unknown)=>typeof value==='string'&&/^\d+(\.\d+)?s$/.test(value)?Number(value.slice(0,-1)):NaN;
 const durationSeconds=seconds(route?.duration),staticSeconds=seconds(route?.staticDuration),meters=route?.distanceMeters;
 if(!Number.isFinite(durationSeconds)||durationSeconds<0||durationSeconds>86400||!Number.isFinite(staticSeconds)||staticSeconds<0||!Number.isFinite(meters)||meters<0)throw Error('INVALID_ROUTE_RESPONSE');
 return {distanceMeters:meters as number,durationSeconds,staticSeconds};
}
export function currentTraffic(t:ShuttleTrip,p:ShuttlePassenger,settings:MoveSettings|undefined,at=Date.now()){
 if(!settings?.trafficEnabled||!trafficConfigured()||!locationFresh(t,at)||!t.location)return null;
 const wp=routeWaypoints(t,p,settings);if(!wp)return null;const target=wp.target;
 const row=db.moveTrafficEstimates.find(e=>e.tenantId===t.tenantId&&e.schoolId===t.schoolId&&e.tripId===t.id&&e.studentId===p.studentId);
 if(!row||row.routeFingerprint!==wp.routeFingerprint||at-row.updatedAt>180000||distanceMeters(row.origin,t.location)>1500||distanceMeters(row.target,target)>50)return null;
 return row;
}
export async function refreshNextTraffic(now=Date.now(),send=fetch){
 if(!trafficConfigured())return false;
 const candidates=db.shuttleTrips.filter(t=>locationFresh(t,now)&&tenantActive(t.tenantId)&&planFor(t.tenantId).modules.includes('M26')).flatMap(t=>{
  const settings=db.moveSettings.find(s=>s.tenantId===t.tenantId&&s.schoolId===t.schoolId&&s.trafficEnabled);if(!settings)return [];
  return t.passengers.flatMap(p=>{const wp=routeWaypoints(t,p,settings);if(!wp||!t.location)return [];const prev=db.moveTrafficEstimates.find(e=>e.tripId===t.id&&e.studentId===p.studentId);return !prev||prev.routeFingerprint!==wp.routeFingerprint||now-prev.updatedAt>120000?[{t,p,wp,prev}]:[];});
 }).sort((a,b)=>(a.prev?.updatedAt||0)-(b.prev?.updatedAt||0));
 const next=candidates[0];if(!next)return false;const {t,p,wp,prev}=next;
 const origin={latitude:t.location!.latitude,longitude:t.location!.longitude};
 const result=await fetchTrafficRoute(origin,wp.target,wp.intermediates,send);const row={id:prev?.id||randomUUID(),tenantId:t.tenantId,schoolId:t.schoolId,tripId:t.id,studentId:p.studentId,origin,target:wp.target,routeFingerprint:wp.routeFingerprint,...result,updatedAt:now};
 if(prev)Object.assign(prev,row);else db.moveTrafficEstimates.push(row);return true;
}

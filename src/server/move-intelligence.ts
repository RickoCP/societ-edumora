import {randomUUID,createHash} from 'node:crypto';
import {db} from './db.ts';
import {distanceMeters,locationFresh,schoolDay,type Coordinates,type PickupRequest,type ShuttleTrip,type ShuttlePassenger, type MoveSettings} from './move-model.ts';
import {normalizeEnvValue} from './env.ts';
import {tenantActive,planFor} from './scope.ts';

export function optimizeStops(start:Coordinates,stops:ShuttlePassenger[],end?:Coordinates){
 // Deterministic nearest-neighbour followed by bounded 2-opt; no names or addresses leave the school.
 const located=stops.filter(s=>s.stopLocation),missing=stops.filter(s=>!s.stopLocation);
 const pending=[...located],ordered:ShuttlePassenger[]=[];let cursor=start;
 while(pending.length){let best=0;for(let i=1;i<pending.length;i++)if(distanceMeters(cursor,pending[i].stopLocation!)<distanceMeters(cursor,pending[best].stopLocation!))best=i;const [next]=pending.splice(best,1);ordered.push(next);cursor=next.stopLocation!;}
 function length(rows:ShuttlePassenger[]){let at=start,d=0;for(const s of rows){d+=distanceMeters(at,s.stopLocation!);at=s.stopLocation!;}return d+(end?distanceMeters(at,end):0);}
 for(let pass=0;pass<3;pass++){let improved=false;for(let i=0;i<ordered.length-1;i++)for(let j=i+1;j<ordered.length;j++){const alternative=[...ordered.slice(0,i),...ordered.slice(i,j+1).reverse(),...ordered.slice(j+1)];if(length(alternative)+1<length(ordered)){ordered.splice(0,ordered.length,...alternative);improved=true;}}if(!improved)break;}
 // Preserve original order when heuristic does not improve it.
 const result=length(ordered)<=length(located)?ordered:located;
 return {ordered:[...result,...missing].map(s=>s.studentId),baselineMeters:Math.round(length(located)),optimizedMeters:Math.round(length(result)),missing:missing.map(s=>s.studentId),method:'NEAREST_NEIGHBOR_2OPT'};
}
const median=(n:number[])=>{const s=[...n].sort((a,b)=>a-b);return s.length?s[Math.floor(s.length/2)]:null;};
export function predictQueue(rows:PickupRequest[],capacity:number,timestamp=Date.now()){
 const now=new Date(timestamp),today=schoolDay(now);
 const duration=rows.filter(r=>r.status==='COMPLETED'&&r.calledAt&&r.completedAt&&timestamp-Date.parse(r.completedAt)<30*86400000).map(r=>(Date.parse(r.completedAt!)-Date.parse(r.calledAt!))/60000).filter(x=>Number.isFinite(x)&&x>0&&x<=60);
 const serviceMinutes=median(duration)??3;
 const waiting=rows.filter(r=>r.date===today&&r.status==='ARRIVED').length,called=rows.filter(r=>r.status==='CALLED').length;
 const weekday=now.toLocaleDateString('en-US',{timeZone:'Asia/Jakarta',weekday:'short'});
 const minute=(t:number)=>{const p=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(t)).split(':').map(Number);return p[0]*60+p[1];};
 const days=new Map<string,number>();for(const r of rows){if(!r.arrivedAt)continue;const at=Date.parse(r.arrivedAt),d=new Date(at);if(!Number.isFinite(at)||at>=timestamp||timestamp-at>56*86400000||r.date===today||d.toLocaleDateString('en-US',{timeZone:'Asia/Jakarta',weekday:'short'})!==weekday)continue;const m=minute(at),current=minute(timestamp);if(m>=current&&m<current+15)days.set(r.date,(days.get(r.date)||0)+1);}
 // Include zero-arrival matching days only when historical operations exist that day.
 for(const r of rows){if(r.date>=today||!r.arrivedAt||timestamp-Date.parse(r.arrivedAt)>56*86400000)continue;if(new Date(r.arrivedAt).toLocaleDateString('en-US',{timeZone:'Asia/Jakarta',weekday:'short'})===weekday&&!days.has(r.date))days.set(r.date,0);}
 const expected=days.size?Math.round([...days.values()].reduce((a,b)=>a+b,0)/days.size):null;
 const available=Math.max(0,capacity),throughput=available?Math.floor(15*available/serviceMinutes):0;
 return {waiting,called,capacity:available,serviceMinutes:Math.round(serviceMinutes*10)/10,serviceSamples:duration.length,historicalDays:days.size,expectedArrivals15m:expected,expectedBacklog15m:expected===null?null:Math.max(0,waiting+called+expected-throughput),estimatedWaitMinutes:available?Math.ceil((waiting+called)*serviceMinutes/available):null,confidence:duration.length>=20&&days.size>=4?'MEDIUM':duration.length>=5?'LOW':'INSUFFICIENT',method:'HISTORICAL_MEDIAN_WEEKDAY'};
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

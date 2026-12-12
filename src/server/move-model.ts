export interface MoveScope { id:string; tenantId:string; schoolId:string }
export interface Coordinates {latitude:number;longitude:number}
export interface MoveSettings extends MoveScope {schoolLocation:Coordinates;radiusMeters:number;averageSpeedKmh:number;trafficEnabled?:boolean}
export function distanceMeters(a:Coordinates,b:Coordinates){const rad=(n:number)=>n*Math.PI/180;const x=Math.sin(rad(b.latitude-a.latitude)/2)**2+Math.cos(rad(a.latitude))*Math.cos(rad(b.latitude))*Math.sin(rad(b.longitude-a.longitude)/2)**2;return 6371000*2*Math.asin(Math.sqrt(Math.min(1,x)));}
export interface PickupZone extends MoveScope { name:string; capacity:number; active:boolean }
export interface PickupSlot extends MoveScope { label:string; start:string; end:string; capacity:number; active:boolean }
export type PickupStatus='REQUESTED'|'ARRIVED'|'CALLED'|'COMPLETED'|'CANCELLED';
export interface PickupRequest extends MoveScope {
 studentIds:string[]; readyIds:string[]; guardianUserId:string; collectorName:string; plate:string;
 date:string; slotId?:string; zoneId?:string; status:PickupStatus; createdAt:string; arrivedAt?:string;
 completedAt?:string; calledAt?:string; arrivalRequestedAt?:string; codeHash:string; codeExpiresAt:number; attempts:number;
}
export type TripStatus='SCHEDULED'|'ACTIVE'|'COMPLETED'|'CANCELLED';
export type PassengerStatus='WAITING'|'BOARDED'|'DROPPED_OFF'|'ABSENT';
export interface ShuttlePassenger {
 studentId:string; pickupPoint:string; dropoffPoint:string; stopLocation?:Coordinates; status:PassengerStatus;
 boardedAt?:string; droppedAt?:string; approachingNotifiedAt?:string;
 timeWindow?:{start:string;end:string};
}
export interface ShuttleTrip extends MoveScope {
 routeId:string; driverId:string; assistantId?:string; date:string; direction:'TO_SCHOOL'|'TO_HOME'; status:TripStatus;
 passengers:ShuttlePassenger[]; createdAt:string; startedAt?:string; endedAt?:string;
 location?:{latitude:number;longitude:number;accuracy:number;at:number}; incident?:string;
}
export const moveRoles=['PICKUP_OFFICER','SHUTTLE_DRIVER','SHUTTLE_ASSISTANT'] as const;
export const schoolDay=(now=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
export const terminalPickup=(s:PickupStatus)=>s==='COMPLETED'||s==='CANCELLED';
export function queuePosition(request:PickupRequest,rows:PickupRequest[]){
 if(request.status!=='ARRIVED')return null;
 const queue=rows.filter(r=>r.status==='ARRIVED'&&r.date===request.date).sort((a,b)=>(a.arrivedAt||'').localeCompare(b.arrivedAt||'')||a.id.localeCompare(b.id));
 return queue.findIndex(r=>r.id===request.id)+1;
}
export function queueCode(request:PickupRequest,rows:PickupRequest[]){
 const sameDay=rows.filter(r=>r.date===request.date).sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id));
 const index=sameDay.findIndex(r=>r.id===request.id);
 const seq=index>=0?index+1:1;
 return 'Q-'+String(seq).padStart(3,'0');
}
export function maskPlate(plate:string){
 const clean=plate.trim().toUpperCase();
 if(clean.length<=4)return clean.slice(0,1)+'***';
 return clean.slice(0,2)+' **** '+clean.slice(-2);
}
export function recommendedZone<T extends {id:string;name:string;capacity:number;active:boolean;occupied:number}>(zones:T[]):T|null{
 const candidates=zones.filter(z=>z.active&&z.occupied<z.capacity);
 if(!candidates.length)return null;
 return candidates.sort((a,b)=>(a.occupied/a.capacity)-(b.occupied/b.capacity)||(b.capacity-b.occupied)-(a.capacity-a.occupied)||a.name.localeCompare(b.name))[0];
}
export function computePickupSla(rows:PickupRequest[],days=7,targetMinutes=15,nowMs=Date.now()){
 const cutoff=schoolDay(new Date(nowMs-(days-1)*86400000));
 const scoped=rows.filter(r=>r.date>=cutoff);
 const completed=scoped.filter(r=>r.status==='COMPLETED');
 const waitToCall:number[]=[];
 const callToComplete:number[]=[];
 const totalWait:number[]=[];
 for(const r of completed){
  if(r.arrivedAt&&r.calledAt){const m=(Date.parse(r.calledAt)-Date.parse(r.arrivedAt))/60000;if(Number.isFinite(m)&&m>=0&&m<=180)waitToCall.push(m);}
  if(r.calledAt&&r.completedAt){const m=(Date.parse(r.completedAt)-Date.parse(r.calledAt))/60000;if(Number.isFinite(m)&&m>=0&&m<=120)callToComplete.push(m);}
  if(r.arrivedAt&&r.completedAt){const m=(Date.parse(r.completedAt)-Date.parse(r.arrivedAt))/60000;if(Number.isFinite(m)&&m>=0&&m<=240)totalWait.push(m);}
 }
 const avg=(arr:number[])=>arr.length?Math.round((arr.reduce((a,b)=>a+b,0)/arr.length)*10)/10:null;
 const pct=(arr:number[],q:number)=>{if(!arr.length)return null;const s=[...arr].sort((a,b)=>a-b);return Math.round(s[Math.min(s.length-1,Math.floor(s.length*q))]*10)/10;};
 const withinSla=totalWait.filter(m=>m<=targetMinutes).length;
 return {
  days,targetMinutes,totalRequests:scoped.length,completedCount:completed.length,
  cancelledCount:scoped.filter(r=>r.status==='CANCELLED').length,
  activeCount:scoped.filter(r=>!terminalPickup(r.status)).length,
  avgWaitToCallMinutes:avg(waitToCall),avgCallToCompleteMinutes:avg(callToComplete),
  avgTotalWaitMinutes:avg(totalWait),medianTotalWaitMinutes:pct(totalWait,0.5),p95TotalWaitMinutes:pct(totalWait,0.95),
  slaCompliancePct:totalWait.length?Math.round((withinSla/totalWait.length)*1000)/10:null,
  measuredSamples:totalWait.length
 };
}
export const readyForPickup=(r:PickupRequest)=>r.studentIds.every(id=>r.readyIds.includes(id));
export const tripCanClose=(t:ShuttleTrip)=>t.passengers.every(p=>p.status==='DROPPED_OFF'||p.status==='ABSENT');
export const locationFresh=(t:ShuttleTrip,now=Date.now())=>t.status==='ACTIVE'&&!!t.location&&now-t.location.at<=45000;

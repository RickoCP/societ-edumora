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
export interface ShuttlePassenger {studentId:string; pickupPoint:string; dropoffPoint:string; stopLocation?:Coordinates; status:PassengerStatus; boardedAt?:string; droppedAt?:string}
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
export const readyForPickup=(r:PickupRequest)=>r.studentIds.every(id=>r.readyIds.includes(id));
export const tripCanClose=(t:ShuttleTrip)=>t.passengers.every(p=>p.status==='DROPPED_OFF'||p.status==='ABSENT');
export const locationFresh=(t:ShuttleTrip,now=Date.now())=>t.status==='ACTIVE'&&!!t.location&&now-t.location.at<=45000;

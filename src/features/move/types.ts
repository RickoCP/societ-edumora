import type {PickupStatus,TripStatus,PassengerStatus} from '../../server/move-model.ts';

export type Option={id:string;name:string};
export type Zone=Option&{capacity:number;occupied:number;active:boolean};
export type Slot={id:string;label:string;start:string;end:string;capacity:number;active:boolean;bookedToday?:number};
export type Pickup={
 id:string;queueCode?:string;date:string;students:(Option&{ready:boolean})[];status:PickupStatus;
 slotId?:string;zoneId?:string;arrivalRequestedAt?:string;arrivedAt?:string;calledAt?:string;completedAt?:string;
 collectorName?:string;plate?:string;position:number|null;estimatedMinutes:number|null;canManage:boolean;isDelegate?:boolean;
};
export type TripPassenger={
 studentId:string;name:string;status:PassengerStatus;pickupPoint:string;dropoffPoint:string;
 hasStopLocation?:boolean;boardedAt?:string;droppedAt?:string;approachingNotifiedAt?:string;
 distanceMeters?:number|null;etaMinutes?:number|null;etaSource?:string;etaUpdatedAt?:number;
};
export type Trip={
 id:string;routeId:string;routeName:string;busNumber:string;driverName:string;assistantName?:string;
 date:string;direction:'TO_SCHOOL'|'TO_HOME';status:TripStatus;canOperate:boolean;canTrack:boolean;
 locationFresh:boolean;location?:{latitude:number;longitude:number;accuracy:number;at:number}|null;
 incident?:string;startedAt?:string;endedAt?:string;passengers:TripPassenger[];
};
export type Route={id:string;routeName:string;busNumber:string;driverName:string;driverPhone:string;capacity:number;activePassengers:number};
export type Enrollment={id:string;routeId:string;studentId:string;pickupPoint:string;dropoffPoint:string;stopLocation?:{latitude:number;longitude:number}};
export type QueuePrediction={
 waiting:number;called:number;scheduledToday?:number;capacity:number;serviceMinutes:number;serviceSamples:number;
 historicalDays:number;expectedArrivals15m:number|null;expectedBacklog15m:number|null;estimatedWaitMinutes:number|null;
 confidence:string;method?:string;busiestWindow?:string|null;
 intervals?:{minutes:number;expectedVehicles:number|null;projectedVehicles:number;throughput:number;expectedBacklog:number|null;estimatedWaitMinutes:number|null;loadLevel:string}[];
 peakHours?:{window:string;vehicles:number}[];
 calendarImpact?:{multiplier:number;note:string};
 accuracy?:{maeVehicles:number|null;evaluatedDays:number};
 recommendations?:{recommendedOfficers:number;recommendedSlots:string[]};
};
export type SlaSummary={
 days:number;targetMinutes:number;totalRequests:number;completedCount:number;cancelledCount:number;activeCount:number;
 avgWaitToCallMinutes:number|null;avgCallToCompleteMinutes:number|null;avgTotalWaitMinutes:number|null;
 medianTotalWaitMinutes:number|null;p95TotalWaitMinutes:number|null;slaCompliancePct:number|null;measuredSamples:number;
};
export type Overview={
 today:string;tenantId:string;userId:string;offlineEnabled:boolean;trafficProviderConfigured?:boolean;
 queuePrediction?:QueuePrediction|null;slaSummary?:SlaSummary|null;
 fleetSummary?:{activeTrips:number;staleGpsTrips:number;openIncidents:number;onboardStudents:number}|null;
 recommendedZoneId?:string|null;recommendedZoneName?:string|null;
 geofenceEnabled:boolean;
 settings?:{schoolLocation:{latitude:number;longitude:number};radiusMeters:number;averageSpeedKmh:number;trafficEnabled?:boolean}|null;
 role:string;admin:boolean;operator:boolean;parent:boolean;teacher:boolean;
 students:Option[];pickups:Pickup[];zones:Zone[];slots:Slot[];trips:Trip[];
 crew:(Option&{role:string})[];routes:Route[];enrollments:Enrollment[];
};

export const STATUS_LABELS:Record<string,string>={
 REQUESTED:'Menunggu kedatangan',ARRIVED:'Dalam antrean',CALLED:'Menuju zona',COMPLETED:'Selesai',CANCELLED:'Dibatalkan',
 SCHEDULED:'Terjadwal',ACTIVE:'Dalam perjalanan',WAITING:'Menunggu',BOARDED:'Di kendaraan',DROPPED_OFF:'Sudah turun',ABSENT:'Tidak ikut'
};

export const STATUS_TONE:Record<string,string>={
 COMPLETED:'text-emerald-700 dark:text-emerald-300',
 DROPPED_OFF:'text-emerald-700 dark:text-emerald-300',
 CALLED:'text-violet-700 dark:text-violet-300',
 BOARDED:'text-indigo-700 dark:text-indigo-300',
 ACTIVE:'text-violet-700 dark:text-violet-300',
 ARRIVED:'text-amber-700 dark:text-amber-300',
 REQUESTED:'text-slate-600 dark:text-slate-300',
 SCHEDULED:'text-slate-600 dark:text-slate-300',
 WAITING:'text-slate-600 dark:text-slate-300',
 CANCELLED:'text-rose-700 dark:text-rose-300',
 ABSENT:'text-rose-700 dark:text-rose-300'
};

export const moveUi={
 card:'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3',
 input:'w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-slate-100 min-h-[44px] focus:outline-none focus:ring-2 focus:ring-violet-600/30 focus:border-violet-600',
 primary:'inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold bg-violet-700 text-white hover:bg-violet-800 active:scale-[0.99] disabled:opacity-50 min-h-[44px] whitespace-nowrap transition-colors',
 secondary:'inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 min-h-[44px] whitespace-nowrap transition-colors',
 danger:'inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 min-h-[44px] whitespace-nowrap transition-colors'
};

export const formatIdr=(n:number)=>new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(n);

export function downloadCsv(filename:string,headers:string[],rows:(string|number|null|undefined)[][]){
 const escape=(v:unknown)=>{const s=String(v??'');return /[",\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s;};
 const csv=[headers.map(escape).join(','),...rows.map(r=>r.map(escape).join(','))].join('\n');
 const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8;'});
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');
 a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url);
}

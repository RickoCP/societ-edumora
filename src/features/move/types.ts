export type MoveTab='pickup'|'shuttle'|'map'|'analytics'|'billing'|'signage'|'devices'|'settings';

export type Zone={id:string;name:string;capacity:number;active:boolean;occupied:number};
export type Slot={id:string;label:string;start:string;end:string;capacity:number;active:boolean;bookedToday:number};
export type StudentRef={id:string;name:string};

export type Pickup={
 id:string;queueCode:string;date:string;studentIds:string[];
 students:{id:string;name:string;ready:boolean}[];
 status:'REQUESTED'|'ARRIVED'|'CALLED'|'COMPLETED'|'CANCELLED';
 slotId?:string;zoneId?:string;arrivedAt?:string;arrivalRequestedAt?:string;calledAt?:string;completedAt?:string;createdAt:string;
 position:number|null;isDelegate:boolean;estimatedMinutes:number|null;
 collectorName?:string;plate?:string;canManage:boolean;
};

export type RouteItem={
 id:string;routeName:string;busNumber:string;driverName:string;driverPhone:string;capacity:number;activePassengers:number;
};

export type EnrollmentItem={
 id:string;routeId:string;studentId:string;pickupPoint:string;dropoffPoint:string;
 stopLocation?:{latitude:number;longitude:number};status:string;
};

export type TripPassenger={
 studentId:string;name:string;pickupPoint:string;dropoffPoint:string;
 status:'WAITING'|'BOARDED'|'DROPPED_OFF'|'ABSENT';
 boardedAt?:string;droppedAt?:string;hasStopLocation:boolean;
 distanceMeters:number|null;etaMinutes:number|null;etaSource:'TRAFFIC_AWARE'|'STRAIGHT_LINE';etaUpdatedAt?:string;
};

export type Trip={
 id:string;routeId:string;routeName?:string;busNumber?:string;driverName?:string;assistantName?:string;
 date:string;direction:'TO_SCHOOL'|'TO_HOME';
 status:'SCHEDULED'|'ACTIVE'|'COMPLETED'|'CANCELLED';
 incident?:string;startedAt?:string;endedAt?:string;createdAt?:string;
 location?:{latitude:number;longitude:number;accuracy:number;at:number}|null;
 locationFresh:boolean;
 passengers:TripPassenger[];
 canOperate:boolean;canTrack:boolean;
};

export type MoveSettings={
 id?:string;schoolLocation:{latitude:number;longitude:number};radiusMeters:number;averageSpeedKmh:number;trafficEnabled:boolean;
};

export type SlaSummary={
 totalRequests:number;completedCount:number;cancelledCount?:number;
 avgQueueWaitMinutes:number|null;avgZoneWaitMinutes:number|null;avgTotalWaitMinutes:number|null;
 p95TotalWaitMinutes:number|null;slaCompliancePct:number|null;targetMinutes:number;
};

export type QueuePrediction={
 confidence:string;capacity?:number;called?:number;serviceMinutes?:number;
 calendarImpact?:{isWeekend:boolean;isHolidayOrEvent:boolean;multiplier:number;note:string};
 accuracy?:{evaluatedDays:number;maeVehicles:number|null;withinTolerancePct:number|null};
 busiestWindow?:string|null;
 peakHours?:{window:string;vehicles:number}[];
 recommendations?:{recommendedOfficers:number;recommendedSlots:string[]};
 intervals:{minutes:number;projectedVehicles?:number;expectedVehicles?:number;expectedBacklog?:number;estimatedWaitMinutes?:number|null;loadLevel:string}[];
};

export type FleetSummary={activeTrips:number;staleGpsTrips:number;openIncidents:number;onboardStudents:number};

export type Overview={
 offlineEnabled:boolean;trafficProviderConfigured:boolean;today:string;userId:string;tenantId:string;
 settings:MoveSettings|null;
 queuePrediction:QueuePrediction|null;
 slaSummary:SlaSummary|null;
 fleetSummary:FleetSummary|null;
 recommendedZoneId:string|null;recommendedZoneName:string|null;geofenceEnabled:boolean;
 role:string;admin:boolean;operator:boolean;parent:boolean;teacher:boolean;
 students:StudentRef[];pickups:Pickup[];zones:Zone[];slots:Slot[];trips:Trip[];
 crew:{id:string;name?:string;role:string}[];
 routes:RouteItem[];enrollments:EnrollmentItem[];
};

export type SignageData={
 date:string;generatedAt:string;
 called:{id:string;queueCode:string;maskedPlate:string;zoneName:string;calledAt?:string}[];
 waiting:{id:string;queueCode:string;maskedPlate:string;position:number;allReady:boolean}[];
 zones:Zone[];recommendedZone:{id:string;name:string}|null;
};

export type BillingFare={
 id:string;routeId:string;routeName?:string;monthlyAmount:number;active:boolean;updatedAt?:string;
 packages:{ROUND_TRIP:number;PICKUP_ONLY:number;DROPOFF_ONLY:number};
};

export type BillingPayment={
 id:string;studentId:string;routeId:string;period:string;amount:number;
 status:'PENDING'|'PAID'|'REVIEW'|'CANCELLED';
 checkoutState:string;providerStatus?:string;paymentUrl?:string;
 createdAt:string;paidAt?:string;checkedAt?:string;
 studentName?:string;routeName?:string;
};

export type BillingData={
 enabled:boolean;period:string;safetyNotice:string;
 recurringEvaluation:{supported:boolean;reason:string};
 summary:{totalPaid:number;totalPending:number;totalReview:number;paidCount:number;pendingCount:number;reviewCount:number}|null;
 fares:BillingFare[];
 enrollments:{studentId:string;routeId:string;studentName?:string}[];
 payments:BillingPayment[];
};

export type DeviceItem={
 id:string;name:string;kind:string;active:boolean;routeId?:string;zoneId?:string;viewerUrl?:string;
 createdAt:string;lastSeenAt?:number;lastSequence:number;
 healthStatus:'ONLINE'|'DEGRADED'|'OFFLINE'|'NEVER_SEEN';ageSeconds:number|null;
};

export type DevicesData={
 devices:DeviceItem[];
 alerts:{deviceId:string;deviceName:string;severity:'WARN'|'CRITICAL';message:string}[];
 events:{id:string;deviceId:string;deviceName?:string;kind:string;at:number;sequence:number;payload:Record<string,unknown>;studentNames?:string[];pickupRefs?:string[]}[];
};

export const moveStatusLabel:Record<string,string>={
 REQUESTED:'Menunggu kedatangan',ARRIVED:'Dalam antrean',CALLED:'Menuju zona',COMPLETED:'Selesai',CANCELLED:'Dibatalkan',
 SCHEDULED:'Terjadwal',ACTIVE:'Berjalan',
 WAITING:'Menunggu naik',BOARDED:'Di dalam kendaraan',DROPPED_OFF:'Sudah turun',ABSENT:'Tidak ikut',
 PENDING:'Menunggu pembayaran',PAID:'Lunas',REVIEW:'Perlu rekonsiliasi',
 ROUND_TRIP:'Pulang-Pergi',PICKUP_ONLY:'Jemput saja',DROPOFF_ONLY:'Antar saja',
 ONLINE:'Online',DEGRADED:'Terlambat',OFFLINE:'Offline',NEVER_SEEN:'Belum terhubung',
};

export const moveUi={
 card:'rounded-2xl sm:rounded-3xl border border-indigo-100/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-[0_6px_24px_-12px_rgba(79,70,229,0.12)] dark:shadow-none space-y-3.5',
 subCard:'rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60 p-3.5',
 primary:'min-h-[44px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#6D28D9] hover:from-[#4C1D95] hover:to-[#5B21B6] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shadow-sm shadow-violet-600/20 disabled:opacity-50 cursor-pointer transition-all active:scale-[0.99] whitespace-nowrap',
 secondary:'min-h-[44px] px-3.5 py-2 rounded-xl border border-indigo-200/90 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-indigo-50/70 dark:hover:bg-slate-800 font-semibold text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors whitespace-nowrap',
 danger:'min-h-[44px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer transition-colors whitespace-nowrap',
 input:'w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 min-h-[44px] focus:outline-none focus:ring-2 focus:ring-violet-500/40 focus:border-violet-500 transition-colors',
 label:'block text-xs font-semibold text-slate-700 dark:text-slate-300 space-y-1.5',
};

export const fmtMoney=(n:number)=>`Rp ${Number(n||0).toLocaleString('id-ID')}`;
export const fmtTime=(v?:string|number|null)=>v?new Date(v).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'}):'—';
export const fmtMoveDate=(iso?:string|null)=>{
 if(!iso)return '';
 const d=new Date(iso.length===10?`${iso}T00:00:00`:iso);
 if(Number.isNaN(d.getTime()))return iso;
 return new Intl.DateTimeFormat('id-ID',{weekday:'short',day:'numeric',month:'short',year:'numeric'}).format(d);
};

export function downloadCsv(filename:string,headers:string[],rows:(string|number|null|undefined)[][]){
 const esc=(v:string|number|null|undefined)=>{
  const s=String(v??'');
  return /[",\n\r]/.test(s)?`"${s.replace(/"/g,'""')}"`:s;
 };
 const csv=[headers.map(esc).join(','),...rows.map(r=>r.map(esc).join(','))].join('\n');
 const blob=new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8;'});
 const url=URL.createObjectURL(blob);
 const a=document.createElement('a');
 a.href=url;a.download=filename;document.body.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

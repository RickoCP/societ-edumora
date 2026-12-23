import {useCallback,useEffect,useMemo,useState,type ReactNode} from 'react';
import {
 AlertTriangle,BarChart3,BusFront,CalendarCheck2,CheckCircle2,ChevronDown,
 CreditCard,KeyRound,MapPin,Monitor,RefreshCw,Settings,ShieldCheck,
 Users,Wifi,WifiOff
} from 'lucide-react';
import {schoolRequest} from '../../services/apiClient.ts';
import {BillingPanel,DevicesPanel} from './MoveAdvancedPanels.tsx';
import {MoveCampusSchoolArt,MoveShuttleBusArt} from './MoveIllustrations.tsx';
import {IntelligenceAnalyticsPanel} from './MoveIntelligencePanels.tsx';
import {PickupPanel,SettingsPanel,SignagePanel} from './MovePickupPanels.tsx';
import {FleetMapView,ShuttlePanels} from './MoveShuttlePanels.tsx';
import {fmtMoveDate,moveUi,type BillingData,type DevicesData,type MoveTab,type Overview,type SignageData} from './types.ts';
import {useMoveOffline} from './useMoveOffline.ts';

interface MoveWorkspaceProps{
 token:string;
 schoolId:string;
 tenantId?:string;
 userId?:string;
 role?:string;
 onNotify?:(m:string,t?:'success'|'error')=>void;
}

export function MoveWorkspace({token,schoolId,tenantId,userId,role,onNotify}:MoveWorkspaceProps){
 const [data,setData]=useState<Overview|null>(null);
 const [billing,setBilling]=useState<BillingData|null>(null);
 const [devicesData,setDevicesData]=useState<DevicesData|null>(null);
 const [signage,setSignage]=useState<SignageData|null>(null);
 const [pickupCodes,setPickupCodes]=useState<Record<string,string>>({});
 const [tab,setTab]=useState<MoveTab>('pickup');
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [err,setErr]=useState('');
 const [notice,setNotice]=useState<{text:string;kind:'success'|'error'}|null>(null);
 const [passphrase,setPassphrase]=useState('');

 const showNotice=useCallback((m:string,t:'success'|'error'='success')=>{
  setNotice({text:m,kind:t});
  onNotify?.(m,t);
 },[onNotify]);

 const scope=useMemo(()=>{
  const tid=data?.tenantId||tenantId;
  const uid=data?.userId||userId;
  const rl=data?.role||role;
  return tid&&uid&&rl?{tenantId:tid,userId:uid,role:rl}:null;
 },[data?.tenantId,data?.userId,data?.role,tenantId,userId,role]);

 const load=useCallback(async()=>{
  try{
   const o=await schoolRequest<Overview>(token,schoolId,'transport/move');
   setData(o);
   setErr('');
   if(o.role==='SHUTTLE_DRIVER'||o.role==='SHUTTLE_ASSISTANT')setTab(t=>t==='pickup'?'shuttle':t);
   else if(o.role==='FINANCE_OFFICER')setTab('billing');
  }catch(e){
   setErr(e instanceof Error?e.message:'Gagal memuat Edumora Move.');
  }finally{setLoading(false);}
 },[token,schoolId]);

 const offline=useMoveOffline(token,schoolId,scope,load);

 useEffect(()=>{
  if(!data||!offline.unlocked)return;
  void offline.cacheManifest({
   pickups:data.pickups.map(p=>({id:p.id,queueCode:p.queueCode,students:p.students})),
   trips:data.trips.map(t=>({
    id:t.id,
    routeName:t.routeName||'Shuttle',
    direction:t.direction,
    passengers:t.passengers.map(ps=>({
     studentId:ps.studentId,
     name:ps.name,
     pickupPoint:ps.pickupPoint,
     dropoffPoint:ps.dropoffPoint,
     status:ps.status
    }))
   }))
  });
 },[data,offline.unlocked,offline.cacheManifest]);

 const loadTab=useCallback(async(active:MoveTab,overview:Overview|null)=>{
  if(!overview)return;
  const isBillingStaff=overview.admin||overview.role==='FINANCE_OFFICER';
  const canDevices=overview.admin||overview.role==='SHUTTLE_DRIVER'||overview.role==='PICKUP_OFFICER';
  try{
   if(active==='billing'&&(isBillingStaff||overview.parent))setBilling(await schoolRequest<BillingData>(token,schoolId,'transport/move/billing'));
   if(active==='devices'&&canDevices)setDevicesData(await schoolRequest<DevicesData>(token,schoolId,'transport/move/devices'));
   if(active==='signage'&&(overview.operator||overview.teacher))setSignage(await schoolRequest<SignageData>(token,schoolId,'transport/move/signage'));
  }catch(e){showNotice(e instanceof Error?e.message:'Gagal memuat tab.','error');}
 },[token,schoolId,showNotice]);

 useEffect(()=>{void load();},[load]);
 useEffect(()=>{if(!data)return;void loadTab(tab,data);},[tab,data,loadTab]);
 useEffect(()=>{
  const id=window.setInterval(()=>{if(document.visibilityState==='visible'&&navigator.onLine)void load();},20000);
  return()=>clearInterval(id);
 },[load]);

 const act=async<T=unknown>(path:string,method:'POST'|'PATCH'|'DELETE'='POST',body?:unknown,ok?:string):Promise<T|undefined>=>{
  setBusy(true);
  try{
   if(!navigator.onLine){
    const pickupAction=path.match(/^pickups\/([^/]+)\/action$/);
    const tripAction=path.match(/^trips\/([^/]+)\/action$/);
    const b=body as {action?:string;studentId?:string}|undefined;
    if(pickupAction&&b?.action==='READY'&&b.studentId&&offline.unlocked){
     await offline.enqueue('READY',pickupAction[1],b.studentId);
     showNotice('Offline: status siswa siap disimpan ke antrean terenkripsi lokal.','success');
     return undefined;
    }
    if(tripAction&&(b?.action==='BOARD'||b?.action==='ABSENT')&&b.studentId&&offline.unlocked){
     await offline.enqueue(b.action,tripAction[1],b.studentId);
     showNotice('Offline: pencatatan penumpang disimpan ke antrean terenkripsi lokal.','success');
     return undefined;
    }
    throw new Error('Koneksi offline. Buka kunci arsip terenkripsi di bawah untuk antrean offline.');
   }
   const r=await schoolRequest<T>(token,schoolId,`transport/move/${path}`,{method,body});
   if(ok)showNotice(ok,'success');
   await load();
   if(tab==='billing'||tab==='devices'||tab==='signage')await loadTab(tab,data);
   return r;
  }catch(e){
   showNotice(e instanceof Error?e.message:'Tindakan gagal.','error');
   return undefined;
  }finally{setBusy(false);}
 };

 const setCodeFor=(pickupId:string,code:string)=>setPickupCodes(prev=>({...prev,[pickupId]:code}));

 if(loading&&!data){
  return (
   <div className="max-w-6xl mx-auto space-y-3 pb-24">
    <div className="h-36 rounded-[24px] bg-violet-100/80 dark:bg-slate-800 animate-pulse"/>
    <div className="grid grid-cols-4 gap-2">
     {[1,2,3,4].map(i=><div key={i} className="h-20 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse"/>)}
    </div>
    <div className="h-48 rounded-2xl bg-slate-100 dark:bg-slate-800 animate-pulse"/>
   </div>
  );
 }

 if(!data){
  return (
   <div className={`${moveUi.card} max-w-2xl mx-auto`}>
    <p className="text-rose-700 dark:text-rose-300 font-semibold text-sm" role="alert">{err||'Edumora Move tidak tersedia.'}</p>
    {!offline.online&&(
     <div className="flex flex-wrap gap-2 pt-2">
      <input type="password" value={passphrase} onChange={e=>setPassphrase(e.target.value)} placeholder="Frasa sandi arsip offline (min 8 karakter)" className={`${moveUi.input} flex-1 min-w-[200px]`}/>
      <button type="button" className={moveUi.primary} disabled={offline.working} onClick={()=>void offline.unlock(passphrase).then(()=>setPassphrase(''))}>Buka Arsip Offline</button>
     </div>
    )}
    {offline.status&&<p className="text-xs text-slate-600 dark:text-slate-300">{offline.status}</p>}
    <button type="button" className={moveUi.secondary} onClick={()=>void load()}><RefreshCw size={15}/> Muat ulang</button>
   </div>
  );
 }

 const isCrew=data.role==='SHUTTLE_DRIVER'||data.role==='SHUTTLE_ASSISTANT';
 const isBillingStaff=data.admin||data.role==='FINANCE_OFFICER';
 const canDevices=data.admin||data.role==='SHUTTLE_DRIVER'||data.role==='PICKUP_OFFICER';

 const tabs:Array<[MoveTab,string,ReactNode]>=[];
 if(data.parent||data.operator||data.teacher)tabs.push(['pickup','Jemput anak',<CalendarCheck2 size={18} key="p"/>]);
 if(data.parent||data.operator||isCrew||data.teacher)tabs.push(['shuttle','Shuttle',<BusFront size={18} key="s"/>]);
 if(data.parent||data.operator||isCrew||data.teacher)tabs.push(['map','Peta Armada',<MapPin size={18} key="m"/>]);
 if(data.operator||data.teacher)tabs.push(['analytics','Analitik & AI',<BarChart3 size={18} key="a"/>]);
 if(isBillingStaff||data.parent)tabs.push(['billing','Langganan',<CreditCard size={18} key="b"/>]);
 if(data.operator||data.teacher)tabs.push(['signage','Layar Antrean',<Monitor size={18} key="g"/>]);
 if(canDevices)tabs.push(['devices','Perangkat IoT',<Wifi size={18} key="d"/>]);
 if(data.admin)tabs.push(['settings','Pengaturan',<Settings size={18} key="t"/>]);

 const activeTrips=data.trips.filter(t=>t.status==='ACTIVE');
 const staleTrips=activeTrips.filter(t=>!t.location||!t.locationFresh);
 const staleCount=Math.max(data.fleetSummary?.staleGpsTrips??0,staleTrips.length);
 const activePickups=data.pickups.filter(p=>!['COMPLETED','CANCELLED'].includes(p.status));
 const activeRoutesCount=data.routes.length||new Set(data.trips.map(t=>t.routeId)).size;
 const slaPct=data.slaSummary?.slaCompliancePct;

 const navGridCols=tabs.length<=4
  ? 'grid-cols-4'
  : tabs.length<=6
   ? 'grid-cols-3 sm:grid-cols-6'
   : 'grid-cols-4 lg:grid-cols-8';

 return (
  <div className="max-w-6xl mx-auto space-y-3 sm:space-y-4 pb-24">
   {/* Hero Banner */}
   <header className="relative overflow-hidden rounded-2xl sm:rounded-[24px] bg-gradient-to-br from-[#4C1D95] via-[#6D28D9] to-[#7C3AED] text-white px-3.5 py-2.5 sm:px-6 sm:py-5 shadow-[0_14px_34px_-14px_rgba(91,33,182,0.55)]">
    <div aria-hidden="true" className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/10 blur-2xl"/>
    <div aria-hidden="true" className="pointer-events-none absolute -bottom-14 -left-10 w-40 h-40 rounded-full bg-amber-300/15 blur-2xl"/>
    <div className="relative z-10 flex items-center justify-between gap-2.5 sm:gap-3">
     <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
      <div className="shrink-0 rounded-xl sm:rounded-2xl bg-white/12 backdrop-blur-xs p-1 sm:p-1.5 border border-white/15">
       <MoveShuttleBusArt className="w-11 h-9 sm:w-20 sm:h-16"/>
      </div>
      <div className="min-w-0">
       <h1 className="font-sans text-lg sm:text-2xl font-extrabold tracking-tight leading-tight text-white">
        Edumora Move
       </h1>
       <p className="text-[11px] sm:text-sm font-medium text-violet-100/95 leading-snug mt-0.5 truncate">
        Transportasi &amp; Jemputan Sekolah Terpadu
       </p>
       <div className="mt-1 sm:mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-semibold text-violet-100">
        <span className="inline-flex items-center gap-1">
         {offline.online?<Wifi size={12} className="text-emerald-300"/>:<WifiOff size={12} className="text-amber-300"/>}
         {offline.online?'Terhubung':'Mode Offline'}
        </span>
        {offline.items.length>0&&(
         <span className="text-amber-200 tabular-nums">· {offline.items.length} antrean lokal</span>
        )}
       </div>
      </div>
     </div>
     <div className="flex items-center gap-2 shrink-0">
      <MoveCampusSchoolArt className="hidden sm:block w-28 h-20 shrink-0 drop-shadow-sm"/>
      <button
       type="button"
       aria-label="Muat ulang"
       title="Muat ulang data Edumora Move"
       disabled={busy}
       onClick={()=>void load()}
       className="min-h-[42px] min-w-[42px] sm:px-3.5 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 backdrop-blur-xs cursor-pointer transition-colors disabled:opacity-50"
      >
       <RefreshCw size={15} className={busy?'animate-spin':''}/>
       <span className="hidden sm:inline">Muat ulang</span>
      </button>
     </div>
    </div>
   </header>

   {/* Action Feedback Banner */}
   {notice&&(
    <div role="status" className={`rounded-2xl border px-4 py-2.5 text-xs font-semibold flex items-center justify-between gap-2 ${
     notice.kind==='error'
      ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
      : 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
    }`}>
     <span>{notice.text}</span>
     <button type="button" onClick={()=>setNotice(null)} className="underline text-[11px] shrink-0 cursor-pointer">Tutup</button>
    </div>
   )}

   {/* Real-Time GPS Offline / Stale & Offline Connection Alert */}
   {(!offline.online||staleCount>0)&&(
    <div role="alert" className="rounded-2xl border border-amber-300/90 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-4 py-3 text-amber-950 dark:text-amber-100 flex items-start gap-3">
     <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"/>
     <div className="text-xs leading-relaxed space-y-0.5 min-w-0">
      {!offline.online&&(
       <p><b>Koneksi internet terputus.</b> Data lokasi langsung mungkin tidak diperbarui; tindakan operasional dapat disimpan di antrean terenkripsi lokal.</p>
      )}
      {staleCount>0&&(
       <p>
        <b>Peringatan GPS armada:</b> {staleCount} perjalanan aktif sedang offline atau terlambat memperbarui lokasi (&gt;45 detik). Konfirmasi posisi langsung ke petugas sekolah bila diperlukan.
       </p>
      )}
     </div>
    </div>
   )}

   {/* Compact Icon-Tile Navigation Grid */}
   <nav aria-label="Menu Edumora Move" className={`grid ${navGridCols} gap-1.5 sm:gap-2`}>
    {tabs.map(([id,label,icon])=>{
     const active=tab===id;
     return (
      <button
       key={id}
       type="button"
       aria-current={active?'page':undefined}
       onClick={()=>setTab(id)}
       className={`min-h-[52px] sm:min-h-[64px] px-1.5 py-1.5 sm:py-2.5 rounded-xl sm:rounded-2xl flex flex-col items-center justify-center gap-1 sm:gap-1.5 text-center transition-all cursor-pointer ${
        active
         ? 'bg-gradient-to-b from-[#6D28D9] to-[#5B21B6] text-white shadow-md shadow-violet-600/25 font-bold'
         : 'bg-white dark:bg-slate-900 border border-indigo-100/90 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-violet-300 dark:hover:border-violet-700 font-semibold shadow-[0_4px_14px_-8px_rgba(79,70,229,0.14)] dark:shadow-none'
       }`}
      >
       <span className={active?'text-white':'text-violet-700 dark:text-violet-400'}>{icon}</span>
       <span className="text-[10.5px] sm:text-[11px] leading-tight line-clamp-2">{label}</span>
      </button>
     );
    })}
   </nav>

   {/* Real-Data Status Hari Ini Summary Strip */}
   <section aria-label="Status hari ini" className="space-y-1.5 sm:space-y-2">
    <div className="flex items-center justify-between gap-2 px-0.5">
     <h2 className="font-sans text-xs sm:text-base font-bold text-slate-900 dark:text-slate-100">Status Hari Ini</h2>
     <span className="text-[11px] sm:text-xs font-semibold text-violet-700 dark:text-violet-300 tabular-nums">
      {fmtMoveDate(data.today)}
     </span>
    </div>
    <div className="grid grid-cols-4 gap-1.5 sm:gap-3 tabular-nums">
     <div className="rounded-xl sm:rounded-2xl border border-indigo-100/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-1.5 py-2 sm:px-2.5 sm:py-3 text-center shadow-[0_4px_16px_-10px_rgba(79,70,229,0.12)] dark:shadow-none">
      <div className="mx-auto mb-1 sm:mb-1.5 w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
       <BusFront size={14}/>
      </div>
      <p className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white leading-none">{activeRoutesCount}</p>
      <p className="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 truncate">Rute</p>
     </div>

     <div className="rounded-xl sm:rounded-2xl border border-indigo-100/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-1.5 py-2 sm:px-2.5 sm:py-3 text-center shadow-[0_4px_16px_-10px_rgba(79,70,229,0.12)] dark:shadow-none">
      <div className="mx-auto mb-1 sm:mb-1.5 w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center">
       <Users size={14}/>
      </div>
      <p className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white leading-none">{data.students.length}</p>
      <p className="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 truncate">{data.parent&&!data.operator?'Anak':'Siswa'}</p>
     </div>

     <div className="rounded-xl sm:rounded-2xl border border-indigo-100/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-1.5 py-2 sm:px-2.5 sm:py-3 text-center shadow-[0_4px_16px_-10px_rgba(79,70,229,0.12)] dark:shadow-none">
      <div className="mx-auto mb-1 sm:mb-1.5 w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center">
       <MapPin size={14}/>
      </div>
      <p className="text-base sm:text-xl font-extrabold text-slate-900 dark:text-white leading-none">{activeTrips.length}</p>
      <p className="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 truncate">Armada</p>
     </div>

     <div className="rounded-xl sm:rounded-2xl border border-indigo-100/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-1.5 py-2 sm:px-2.5 sm:py-3 text-center shadow-[0_4px_16px_-10px_rgba(79,70,229,0.12)] dark:shadow-none">
      <div className="mx-auto mb-1 sm:mb-1.5 w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
       <CheckCircle2 size={14}/>
      </div>
      <p className="text-base sm:text-xl font-extrabold text-emerald-700 dark:text-emerald-400 leading-none">
       {slaPct!==null&&slaPct!==undefined?`${slaPct}%`:activePickups.length}
      </p>
      <p className="text-[10px] sm:text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 truncate">
       {slaPct!==null&&slaPct!==undefined?'Tepat':'Antrean'}
      </p>
     </div>
    </div>
   </section>

   {/* Active Tab Workspace */}
   {tab==='pickup'&&<PickupPanel data={data} busy={busy} act={act} pickupCodes={pickupCodes} onCodeIssued={setCodeFor} onOpenMap={()=>setTab('map')} onOpenShuttle={()=>setTab('shuttle')}/>}
   {tab==='shuttle'&&<ShuttlePanels data={data} busy={busy} token={token} schoolId={schoolId} act={act} onNotify={showNotice} onOpenMap={()=>setTab('map')}/>}
   {tab==='map'&&<FleetMapView data={data} onOpenShuttle={()=>setTab('shuttle')}/>}
   {tab==='analytics'&&<IntelligenceAnalyticsPanel token={token} schoolId={schoolId} data={data}/>}
   {tab==='billing'&&<BillingPanel data={data} billing={billing} busy={busy} token={token} schoolId={schoolId} act={act} onNotify={showNotice}/>}
   {tab==='signage'&&<SignagePanel signage={signage} onReload={()=>void loadTab('signage',data)}/>}
   {tab==='devices'&&<DevicesPanel data={data} devicesData={devicesData} busy={busy} act={act}/>}
   {tab==='settings'&&<SettingsPanel data={data} busy={busy} act={act}/>}

   {/* Compact Collapsible AES-GCM Offline Archive */}
   {data.offlineEnabled&&(
    <details className="rounded-2xl border border-indigo-100/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-xs">
     <summary className="flex items-center justify-between gap-2 cursor-pointer list-none font-semibold text-slate-700 dark:text-slate-200 select-none">
      <span className="inline-flex items-center gap-2 min-w-0">
       <ShieldCheck size={16} className="text-violet-700 dark:text-violet-400 shrink-0"/>
       <span className="truncate">Arsip Offline Terenkripsi (AES-GCM)</span>
       <span className="text-slate-400 font-normal hidden sm:inline">·</span>
       <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
        {offline.unlocked?'Aktif':'Terkunci'} · {offline.items.length} antrean
       </span>
      </span>
      <ChevronDown size={16} className="text-slate-400 shrink-0"/>
     </summary>
     <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
      <p className="text-xs text-slate-500 dark:text-slate-400">
       Menyimpan snapshot manifest dan antrean tindakan lokal secara terenkripsi. Akses data lokasi &amp; siswa tetap tunduk pada otorisasi akun sekolah.
      </p>
      <div className="flex flex-wrap gap-2 items-center">
       {!offline.unlocked?(
        <>
         <input type="password" value={passphrase} onChange={e=>setPassphrase(e.target.value)} placeholder="Frasa sandi lokal (min 8 karakter)" className={`${moveUi.input} flex-1 min-w-[200px]`}/>
         <button type="button" className={moveUi.secondary} disabled={offline.working} onClick={()=>void offline.unlock(passphrase).then(()=>setPassphrase(''))}><KeyRound size={14}/> Aktifkan / Buka Kunci</button>
        </>
       ):(
        <button type="button" className={moveUi.primary} disabled={busy||offline.working||!offline.online||offline.items.length===0} onClick={()=>void offline.sync()}>
         Sinkronkan Antrean ({offline.items.length})
        </button>
       )}
      </div>
      {offline.status&&<p className="text-xs text-violet-800 dark:text-violet-300 font-medium">{offline.status}</p>}
      {offline.conflicts.length>0&&(
       <div className="space-y-1.5 pt-1">
        {offline.conflicts.map(c=>(
         <div key={c.clientId} className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 p-2.5 flex items-center justify-between gap-2">
          <span className="text-amber-950 dark:text-amber-200">{c.kind}: {c.reason}</span>
          <button type="button" onClick={()=>offline.dismissConflict(c.clientId)} className="font-bold underline shrink-0 cursor-pointer">Tutup</button>
         </div>
        ))}
       </div>
      )}
     </div>
    </details>
   )}
  </div>
 );
}

export default MoveWorkspace;

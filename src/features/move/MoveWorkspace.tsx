import {useCallback,useEffect,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {Activity,BusFront,CarFront,Compass,Cpu,QrCode,RefreshCw,Settings,ShieldCheck,Tv,Wallet,Wifi,WifiOff,X} from 'lucide-react';
import {schoolRequest} from '../../services/apiClient.ts';
import {BillingPanel,DevicesPanel} from './MoveAdvancedPanels.tsx';
import {IntelligenceAnalyticsPanel} from './MoveIntelligencePanels.tsx';
import {DigitalSignageView,PickupPanels,QrScannerView} from './MovePickupPanels.tsx';
import {FleetMapView,ShuttlePanels} from './MoveShuttlePanels.tsx';
import {moveUi,STATUS_LABELS,type Overview,type Pickup,type Trip} from './types.ts';
import {useMoveOffline} from './useMoveOffline.ts';

const fdText=(fd:FormData,k:string)=>String(fd.get(k)||'').trim();

function Field({name,label,type='text',required=true,children,defaultValue,min,max}:{name:string;label:string;type?:string;required?:boolean;children?:ReactNode;defaultValue?:string|number;min?:number;max?:number}){
 return (
  <label className="block space-y-1 text-xs font-semibold">
   <span>{label}</span>
   {children?(
    <select className={moveUi.input} name={name} required={required} defaultValue={defaultValue??''}>{children}</select>
   ):(
    <input className={moveUi.input} name={name} type={type} required={required} defaultValue={defaultValue} min={min} max={max} maxLength={120}/>
   )}
  </label>
 );
}

type MoveHealth={
 status:string;checkedAt:string;
 pickupQueue:{waiting:number;called:number;completed:number};
 fleet:{activeTrips:number;staleGpsTrips:number;activeIncidents:number};
 devices:{active:number;online:number;degraded:number;offline:number;neverSeen:number};
 payments:{pending:number;review:number;paid:number};
};

export default function MoveWorkspace({token,schoolId}:{token:string;schoolId:string}){
 const [data,setData]=useState<Overview|null>(null);
 const [health,setHealth]=useState<MoveHealth|null>(null);
 const [error,setError]=useState('');
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const [tab,setTab]=useState('pickup');
 const [codes,setCodes]=useState<Record<string,string>>({});
 const [selected,setSelected]=useState<string[]>([]);
 const [tracking,setTracking]=useState<string|null>(null);
 const [gpsError,setGpsError]=useState('');
 const [mapTrip,setMapTrip]=useState<string|null>(null);
 const [detailPickup,setDetailPickup]=useState<Pickup|null>(null);
 const [optimization,setOptimization]=useState<Record<string,{ordered:string[];baselineMeters:number;optimizedMeters:number;savedMeters?:number;estimatedMinutesSaved?:number;rationale?:string[];missing:string[]}>>({});

 const lastGps=useRef(0);
 const writing=useRef(false);
 const version=useRef(0);

 const load=useCallback(async()=>{
  const i=++version.current;
  try{
   const d=await schoolRequest<Overview>(token,schoolId,'transport/move');
   if(i===version.current){setData(d);setError('');}
   if(d.operator){
    schoolRequest<MoveHealth>(token,schoolId,'transport/move/health').then(h=>{if(i===version.current)setHealth(h);}).catch(()=>{});
   }
  }catch(e){
   if(i===version.current)setError(e instanceof Error?e.message:'Gagal memuat data.');
  }
 },[token,schoolId]);

 const offline=useMoveOffline(token,schoolId,data,load);

 // Auto-cache encrypted time-bounded manifest snapshot when vault unlocked & online.
 useEffect(()=>{
  if(!offline.unlocked||!data||data.parent)return;
  void offline.cacheManifest({
   pickups:data.pickups.filter(p=>p.date===data.today).map(p=>({id:p.id,queueCode:p.queueCode,students:p.students})),
   trips:data.trips.filter(t=>t.status==='ACTIVE'||t.status==='SCHEDULED').map(t=>({id:t.id,routeName:t.routeName,direction:t.direction,passengers:t.passengers.map(p=>({studentId:p.studentId,name:p.name,pickupPoint:p.pickupPoint,dropoffPoint:p.dropoffPoint,status:p.status}))}))
  });
 },[offline.unlocked,data,offline.cacheManifest]);

 useEffect(()=>{
  if(!offline.unlocked)return;
  if(navigator.onLine&&offline.items.length)void offline.sync();
  const listener=()=>void offline.sync();
  window.addEventListener('online',listener);
  return()=>window.removeEventListener('online',listener);
 },[offline.unlocked,offline.sync]);

 useEffect(()=>{
  void load();
  const timer=window.setInterval(()=>{if(!writing.current&&document.visibilityState==='visible')void load();},7000);
  return()=>{window.clearInterval(timer);version.current++;};
 },[load]);

 useEffect(()=>{
  if(!data)return;
  if(['SHUTTLE_DRIVER','SHUTTLE_ASSISTANT'].includes(data.role))setTab('shuttle');
  else if(data.role==='FINANCE_OFFICER')setTab('billing');
 },[data?.role]);

 const call=async(path:string,body:unknown,method:'POST'|'PATCH'|'DELETE'='POST',fallback?:()=>Promise<boolean>)=>{
  if(writing.current)return false;
  writing.current=true;setBusy(true);setMessage('');
  try{
   const r=await schoolRequest<any>(token,schoolId,'transport/move/'+path,{method,body:method==='DELETE'?undefined:body});
   if(r?.code&&r.id)setCodes(old=>({...old,[r.id]:r.code}));
   setMessage('Perubahan tersimpan.');
   await load();
   return r||true;
  }catch(e){
   if(e instanceof TypeError&&fallback)return fallback();
   setMessage(e instanceof Error?e.message:'Permintaan gagal.');
   return false;
  }finally{writing.current=false;setBusy(false);}
 };

 const form=(fn:(fd:FormData)=>Promise<any>)=>async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();const el=e.currentTarget;if(await fn(new FormData(el)))el.reset();
 };

 const pickupAction=(p:Pickup,action:string,extra:Record<string,unknown>={})=>{
  const fallback=data?.offlineEnabled&&action==='READY'&&typeof extra.studentId==='string'
   ?()=>offline.enqueue('READY',p.id,extra.studentId as string,extra.studentName as string|undefined)
   :undefined;
  const {studentName:_,...cleanExtra}=extra;
  return !navigator.onLine&&fallback?fallback():call(`pickups/${p.id}/action`,{action,...cleanExtra},'POST',fallback);
 };

 const tripAction=(t:Trip,action:string,extra:Record<string,unknown>={})=>{
  const fallback=data?.offlineEnabled&&['BOARD','ABSENT'].includes(action)&&extra.verified===true&&typeof extra.studentId==='string'
   ?()=>offline.enqueue(action as 'BOARD'|'ABSENT',t.id,extra.studentId as string,extra.studentName as string|undefined)
   :undefined;
  const {studentName:_,...cleanExtra}=extra;
  return !navigator.onLine&&fallback?fallback():call(`trips/${t.id}/action`,{action,...cleanExtra},'POST',fallback);
 };

 const requestArrival=(p:Pickup,useGps:boolean)=>{
  if(!useGps){void call(`pickups/${p.id}/arrival-request`,{});return;}
  if(!navigator.geolocation){setMessage('GPS tidak tersedia. Gunakan konfirmasi manual.');return;}
  navigator.geolocation.getCurrentPosition(
   pos=>void call(`pickups/${p.id}/arrival-request`,{location:{latitude:pos.coords.latitude,longitude:pos.coords.longitude,accuracy:pos.coords.accuracy}}),
   ()=>setMessage('GPS tidak tersedia. Gunakan konfirmasi manual.'),
   {enableHighAccuracy:true,timeout:15000}
  );
 };

 const rotate=async(p:Pickup)=>{const result=await call(`pickups/${p.id}/code`,{});if(result?.code)setCodes(c=>({...c,[p.id]:result.code}));};

 const activeTracking=!!data?.trips.some(t=>t.id===tracking&&t.status==='ACTIVE'&&t.canTrack);
 useEffect(()=>{
  if(!tracking||!activeTracking)return;
  if(!navigator.geolocation){setGpsError('GPS tidak tersedia.');return;}
  let alive=true;lastGps.current=0;
  const watch=navigator.geolocation.watchPosition(pos=>{
   if(!alive||Date.now()-lastGps.current<5000)return;lastGps.current=Date.now();
   void schoolRequest(token,schoolId,`transport/move/trips/${tracking}/location`,{body:{latitude:pos.coords.latitude,longitude:pos.coords.longitude,accuracy:pos.coords.accuracy,at:pos.timestamp}})
    .then(()=>{if(alive)setGpsError('');})
    .catch(e=>{if(alive)setGpsError(e.message);});
  },e=>setGpsError(e.message),{enableHighAccuracy:true,maximumAge:5000,timeout:20000});
  return()=>{alive=false;navigator.geolocation.clearWatch(watch);};
 },[tracking,activeTracking,token,schoolId]);

 if(!data){
  return (
   <div className="space-y-4 max-w-6xl mx-auto">
    <div className={moveUi.card}>
     <h1 className="font-sans text-xl font-bold">Edumora Move</h1>
     {error?(
      <p role="status" className="text-sm text-rose-700">{error}</p>
     ):(
      <div className="space-y-2.5 animate-pulse">
       <div className="h-4 w-48 rounded bg-slate-200 dark:bg-slate-800"/>
       <div className="grid grid-cols-2 sm:grid-cols-4 gap-2"><div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800"/><div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800"/><div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800"/><div className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800"/></div>
      </div>
     )}
     <button type="button" className={moveUi.secondary} onClick={()=>void load()}>Coba lagi</button>
    </div>
   </div>
  );
 }

 const shuttleOnly=['SHUTTLE_DRIVER','SHUTTLE_ASSISTANT'].includes(data.role);
 const financeOnly=data.role==='FINANCE_OFFICER';
 const canPickup=!shuttleOnly&&!financeOnly;
 const canShuttle=!data.teacher&&data.role!=='PICKUP_OFFICER'&&!financeOnly;
 const canBilling=data.admin||data.parent||financeOnly;
 const canDevices=data.admin||['SHUTTLE_DRIVER','PICKUP_OFFICER'].includes(data.role);
 const canSignage=data.operator||data.teacher;
 const canAnalytics=data.operator||data.teacher;
 const todayPickups=data.pickups.filter(p=>p.date===data.today);

 const navItems=[
  canPickup&&{id:'pickup',label:'Jemput anak',icon:CarFront},
  canShuttle&&{id:'shuttle',label:'Shuttle',icon:BusFront},
  canShuttle&&{id:'map',label:'Peta Armada',icon:Compass},
  data.operator&&{id:'scanner',label:'Scan QR',icon:QrCode},
  canSignage&&{id:'signage',label:'Papan Antrean',icon:Tv},
  canAnalytics&&{id:'analytics',label:'Analitik & AI',icon:Activity},
  canBilling&&{id:'billing',label:'Langganan',icon:Wallet},
  canDevices&&{id:'devices',label:'Perangkat',icon:Cpu},
  data.admin&&{id:'settings',label:'Pengaturan',icon:Settings}
 ].filter(Boolean) as {id:string;label:string;icon:typeof BusFront}[];

 return (
  <div className="space-y-4 max-w-6xl mx-auto text-slate-900 dark:text-slate-100 pb-6">
   <header className="rounded-3xl bg-gradient-to-br from-violet-950 via-violet-800 to-indigo-800 text-white p-5 sm:p-6 flex items-start gap-4">
    <div className="bg-white/15 rounded-2xl p-3 shrink-0"><BusFront size={28}/></div>
    <div className="flex-1 min-w-0">
     <p className="text-xs text-violet-200 font-medium">Transportasi & Penjemputan Sekolah Terpadu</p>
     <h1 className="font-sans text-2xl font-bold mt-0.5 text-balance">Edumora Move</h1>
     <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-violet-100 mt-1.5">
      <span>Perjalanan aman, keluarga tenang.</span>
      <span aria-hidden="true">·</span>
      <span className="inline-flex items-center gap-1 font-semibold">
       {offline.online?<Wifi size={13}/>:<WifiOff size={13}/>}
       {offline.online?'Terhubung':'Mode Offline'}
      </span>
      {data.recommendedZoneName&&data.operator&&<>
       <span aria-hidden="true">·</span>
       <span>Zona disarankan: {data.recommendedZoneName}</span>
      </>}
     </div>
    </div>
    <button type="button" aria-label="Muat ulang" className="p-2.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center" onClick={()=>void load()}>
     <RefreshCw size={18}/>
    </button>
   </header>

   {error&&<p className="rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 p-3 text-sm" role="alert">Data mungkin tidak terkini: {error}</p>}
   {message&&<p className="text-sm rounded-xl border border-violet-200 dark:border-violet-900 bg-violet-50/70 dark:bg-violet-950/40 px-3.5 py-2.5 font-medium" role="status">{message}</p>}

   <nav className="flex gap-1.5 overflow-x-auto pb-1 -mx-1 px-1" aria-label="Layanan transportasi">
    {navItems.map(item=>{
     const Icon=item.icon;
     const active=tab===item.id;
     return (
      <button key={item.id} type="button" onClick={()=>setTab(item.id)} className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 min-h-[44px] transition-colors ${active?'bg-violet-700 text-white':'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'}`}>
       <Icon size={16}/>{item.label}
      </button>
     );
    })}
   </nav>

   {data.operator&&tab==='pickup'&&(
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
     {[
      {label:'Antrean hari ini',value:todayPickups.filter(p=>p.status==='ARRIVED').length,sub:'Menunggu dipanggil'},
      {label:'Menuju zona',value:todayPickups.filter(p=>p.status==='CALLED').length,sub:'Di jalur penjemputan'},
      {label:'Sudah dijemput',value:todayPickups.filter(p=>p.status==='COMPLETED').length,sub:data.slaSummary?.slaCompliancePct!=null?`SLA ${data.slaSummary.slaCompliancePct}%`:'Selesai hari ini'},
      {label:'Zona tersedia',value:data.zones.filter(z=>z.active&&z.occupied<z.capacity).length,sub:`Dari ${data.zones.filter(z=>z.active).length} zona aktif`}
     ].map(s=>(
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5" key={s.label}>
       <p className="text-xs text-slate-500">{s.label}</p>
       <p className="text-2xl font-bold font-mono mt-0.5">{s.value}</p>
       <p className="text-xs text-slate-400 mt-0.5 truncate">{s.sub}</p>
      </div>
     ))}
    </div>
   )}

   {data.offlineEnabled&&!data.parent&&!financeOnly&&(
    <section className={moveUi.card}>
     <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
       <h2 className="font-sans font-semibold text-sm">Arsip offline terenkripsi (AES-GCM)</h2>
       <p className="text-xs text-slate-500">Kesiapan siswa, naik shuttle, dan absen dapat dicatat saat sinyal terputus. Serah terima anak, penurunan, dan penutupan trip tetap wajib online.</p>
      </div>
      {offline.unlocked&&(
       <div className="flex items-center gap-2 text-xs tabular-nums">
        <span className="font-semibold text-violet-700 dark:text-violet-300">{offline.items.length} PENDING</span>
        <span>·</span>
        <span className="text-emerald-700 dark:text-emerald-300">{offline.syncedCount} SYNCHRONIZED</span>
        {offline.conflicts.length>0&&<><span>·</span><span className="text-rose-600 font-semibold">{offline.conflicts.length} CONFLICT</span></>}
       </div>
      )}
     </div>
     {!offline.unlocked?(
      <form className="flex flex-wrap items-end gap-2" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);e.currentTarget.reset();await offline.unlock(String(f.get('passphrase')));}}>
       <label className="text-xs font-semibold flex-1 min-w-[220px] space-y-1">
        <span>Frasa sandi offline (minimal 16 karakter)</span>
        <input name="passphrase" type="password" minLength={16} required className={moveUi.input}/>
       </label>
       <button className={moveUi.secondary} disabled={offline.working}>Buka arsip</button>
      </form>
     ):(
      <div className="space-y-2.5">
       <div className="flex flex-wrap items-center gap-2">
        <b className="text-sm">{offline.items.length} aktivitas belum tersinkronisasi</b>
        <button type="button" disabled={offline.working||!offline.items.length} className={moveUi.secondary} onClick={()=>void offline.sync()}>Sinkronkan sekarang</button>
        {offline.manifest&&<span className="text-xs text-slate-500">Snapshot manifest lokal tersimpan (kedaluwarsa {new Date(offline.manifest.expiresAt).toLocaleTimeString('id-ID')})</span>}
       </div>
       {offline.items.length>0&&(
        <div className="flex flex-wrap gap-2 text-xs">
         {offline.items.map(it=><span key={it.clientId} className="rounded-lg border border-slate-200 dark:border-slate-800 px-2.5 py-1">{it.kind} · {it.studentName||it.studentId.slice(0,8)} ({it.state||'PENDING'})</span>)}
        </div>
       )}
       {offline.conflicts.length>0&&(
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 p-3 space-y-2">
         <div className="flex justify-between items-center text-xs font-bold text-rose-800 dark:text-rose-200">
          <span>Konflik sinkronisasi ({offline.conflicts.length}) — tinjau fisik bersama petugas</span>
          <button type="button" className="underline" onClick={offline.clearConflicts}>Tutup semua</button>
         </div>
         {offline.conflicts.map(c=>(
          <div key={c.clientId} className="flex items-center justify-between gap-2 text-xs">
           <span><b>{c.kind}</b> ({c.studentName||c.studentId.slice(0,8)}): {c.reason}</span>
           <button type="button" className="underline shrink-0" onClick={()=>offline.dismissConflict(c.clientId)}>Selesai tinjau</button>
          </div>
         ))}
        </div>
       )}
      </div>
     )}
     {offline.status&&<p role="status" className="text-xs font-medium text-slate-700 dark:text-slate-300">{offline.status}</p>}
    </section>
   )}

   {tab==='pickup'&&canPickup&&(
    <PickupPanels
     data={data}
     busy={busy}
     codes={codes}
     selected={selected}
     setSelected={setSelected}
     onCreate={async fd=>{
      const r=await call('pickups',{studentIds:selected,date:fdText(fd,'date'),collectorName:fdText(fd,'collector'),collectorRelation:fdText(fd,'relation')||undefined,plate:fdText(fd,'plate'),slotId:fdText(fd,'slot')||undefined});
      if(r)setSelected([]);
      return r;
     }}
     onRotate={rotate}
     onArrival={requestArrival}
     onAction={pickupAction}
     onOpenDetail={p=>setDetailPickup(p)}
    />
   )}

   {tab==='signage'&&canSignage&&<DigitalSignageView token={token} schoolId={schoolId}/>}
   {tab==='scanner'&&data.operator&&<QrScannerView data={data} busy={busy} onComplete={(p,code,verified,note)=>pickupAction(p,'COMPLETE',{code,identityVerified:verified,handoverNote:note})}/>}
   {tab==='map'&&canShuttle&&<FleetMapView data={data}/>}
   {tab==='analytics'&&canAnalytics&&<IntelligenceAnalyticsPanel token={token} schoolId={schoolId} data={data}/>}
   {tab==='billing'&&canBilling&&<BillingPanel token={token} schoolId={schoolId} admin={data.admin||financeOnly} routes={data.routes}/>}
   {tab==='devices'&&canDevices&&<DevicesPanel token={token} schoolId={schoolId} role={data.role} admin={data.admin} routes={data.routes} zones={data.zones}/>}

   {tab==='shuttle'&&canShuttle&&(
    <ShuttlePanels
     data={data}
     busy={busy}
     tracking={tracking}
     setTracking={setTracking}
     gpsError={gpsError}
     mapTrip={mapTrip}
     setMapTrip={setMapTrip}
     optimization={optimization}
     onOptimize={async(tripId,apply)=>{
      const r=await call(`trips/${tripId}/optimize`,{apply});
      if(r)setOptimization(o=>({...o,[tripId]:r}));
     }}
     onTripAction={tripAction}
    />
   )}

   {tab==='settings'&&data.admin&&(
    <div className="grid gap-4 lg:grid-cols-2">
     {health&&(
      <section className={moveUi.card+' lg:col-span-2'}>
       <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-sans font-bold">Kesehatan Operasional Edumora Move</h2>
        <span className={`text-xs font-bold ${health.status==='HEALTHY'?'text-emerald-700':'text-amber-700'}`}>{health.status} · {new Date(health.checkedAt).toLocaleTimeString('id-ID')}</span>
       </div>
       <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5"><p className="text-slate-500">Antrean Gerbang</p><b>{health.pickupQueue.waiting} antre · {health.pickupQueue.called} zona</b></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5"><p className="text-slate-500">Armada Aktif</p><b>{health.fleet.activeTrips} trip · {health.fleet.staleGpsTrips} GPS terlambat</b></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5"><p className="text-slate-500">Perangkat IoT</p><b>{health.devices.online} online · {health.devices.offline} offline</b></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5"><p className="text-slate-500">Tagihan Shuttle</p><b>{health.payments.paid} lunas · {health.payments.review} review</b></div>
       </div>
      </section>
     )}

     <section className={moveUi.card+' lg:col-span-2'}>
      <h2 className="font-sans font-bold">Geofence & estimasi perjalanan</h2>
      <p className="text-sm text-slate-500">GPS hanya mengirim permintaan check-in; petugas tetap memverifikasi kendaraan secara fisik.</p>
      <form className="grid sm:grid-cols-2 gap-3" onSubmit={form(fd=>call('settings',{schoolLocation:{latitude:Number(fd.get('lat')),longitude:Number(fd.get('lng'))},radiusMeters:Number(fd.get('radius')),averageSpeedKmh:Number(fd.get('speed')),trafficEnabled:fd.get('traffic')==='on'}))}>
       <Field name="lat" label="Latitude sekolah" defaultValue={data.settings?.schoolLocation.latitude}/>
       <Field name="lng" label="Longitude sekolah" defaultValue={data.settings?.schoolLocation.longitude}/>
       <Field name="radius" label="Radius GPS (meter)" type="number" min={50} max={1500} defaultValue={data.settings?.radiusMeters||200}/>
       <Field name="speed" label="Asumsi kecepatan (km/jam)" type="number" min={5} max={60} defaultValue={data.settings?.averageSpeedKmh||20}/>
       <label className="flex gap-2 items-start text-sm sm:col-span-2"><input type="checkbox" name="traffic" defaultChecked={data.settings?.trafficEnabled} className="mt-1"/><span>Aktifkan ETA Google Routes; posisi armada dan koordinat titik dikirim ke provider (tanpa identitas siswa).</span></label>
       <div><button className={moveUi.primary} disabled={busy}>Simpan pengaturan</button></div>
      </form>
     </section>

     <section className={moveUi.card}>
      <h2 className="font-sans font-bold">Zona penjemputan</h2>
      <form className="space-y-2.5" onSubmit={form(fd=>call('zones',{name:fdText(fd,'name'),capacity:Number(fd.get('capacity'))}))}>
       <Field name="name" label="Nama zona"/>
       <Field name="capacity" label="Kapasitas mobil" type="number" min={1} max={30}/>
       <button className={moveUi.primary} disabled={busy}>Tambah zona</button>
      </form>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
       {data.zones.map(z=>(
        <div className="flex justify-between items-center text-sm py-2 gap-2" key={z.id}>
         <span>{z.name} · {z.capacity} mobil</span>
         <button type="button" className={moveUi.secondary} disabled={busy} onClick={()=>void call('zones/'+z.id,{name:z.name,capacity:z.capacity,active:!z.active},'PATCH')}>{z.active?'Nonaktifkan':'Aktifkan'}</button>
        </div>
       ))}
      </div>
     </section>

     <section className={moveUi.card}>
      <h2 className="font-sans font-bold">Slot penjemputan</h2>
      <form className="space-y-2.5" onSubmit={form(fd=>call('slots',{label:fdText(fd,'label'),start:fdText(fd,'start'),end:fdText(fd,'end'),capacity:Number(fd.get('capacity'))}))}>
       <Field name="label" label="Nama slot"/>
       <div className="grid grid-cols-2 gap-2"><Field name="start" label="Mulai (WIB)" type="time"/><Field name="end" label="Selesai (WIB)" type="time"/></div>
       <Field name="capacity" label="Kuota kendaraan" type="number" min={1} max={500}/>
       <button className={moveUi.primary} disabled={busy}>Tambah slot</button>
      </form>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
       {data.slots.map(s=>(
        <div className="flex justify-between items-center text-sm py-2 gap-2" key={s.id}>
         <span className="tabular-nums">{s.label} · {s.start}–{s.end} · {s.capacity} kendaraan</span>
         <button type="button" className={moveUi.secondary} disabled={busy} onClick={()=>void call('slots/'+s.id,{label:s.label,start:s.start,end:s.end,capacity:s.capacity,active:!s.active},'PATCH')}>{s.active?'Nonaktifkan':'Aktifkan'}</button>
        </div>
       ))}
      </div>
     </section>

     <section className={moveUi.card}>
      <h2 className="font-sans font-bold">Armada dan rute</h2>
      <form className="space-y-2.5" onSubmit={form(fd=>call('routes',{routeName:fdText(fd,'name'),busNumber:fdText(fd,'plate'),driverName:fdText(fd,'driver'),driverPhone:fdText(fd,'phone'),capacity:Number(fd.get('capacity'))}))}>
       <Field name="name" label="Nama rute"/>
       <Field name="plate" label="Nomor armada/polisi"/>
       <Field name="driver" label="Nama pengemudi utama"/>
       <Field name="phone" label="Telepon pengemudi" required={false}/>
       <Field name="capacity" label="Kapasitas siswa" type="number" min={1} max={100}/>
       <button className={moveUi.primary} disabled={busy}>Tambah armada</button>
      </form>
      <div className="divide-y divide-slate-100 dark:divide-slate-800">
       {data.routes.map(r=><p className="text-sm py-2 tabular-nums" key={r.id}>{r.routeName} · {r.busNumber} · {r.activePassengers}/{r.capacity} siswa</p>)}
      </div>
     </section>

     <section className={moveUi.card}>
      <h2 className="font-sans font-bold">Daftarkan siswa ke rute</h2>
      <form className="space-y-2.5" onSubmit={form(fd=>call('enrollments',{routeId:fdText(fd,'route'),studentId:fdText(fd,'student'),pickupPoint:fdText(fd,'pickup'),dropoffPoint:fdText(fd,'dropoff'),stopLocation:fdText(fd,'lat')&&fdText(fd,'lng')?{latitude:Number(fd.get('lat')),longitude:Number(fd.get('lng'))}:undefined}))}>
       <Field name="route" label="Rute"><option value="">Pilih rute</option>{data.routes.map(r=><option value={r.id} key={r.id}>{r.routeName}</option>)}</Field>
       <Field name="student" label="Siswa"><option value="">Pilih siswa</option>{data.students.map(s=><option value={s.id} key={s.id}>{s.name}</option>)}</Field>
       <Field name="pickup" label="Titik jemput"/>
       <Field name="dropoff" label="Titik antar"/>
       <div className="grid grid-cols-2 gap-2"><Field name="lat" label="Latitude titik rumah (opsional)" required={false}/><Field name="lng" label="Longitude titik rumah (opsional)" required={false}/></div>
       <button className={moveUi.primary} disabled={busy}>Daftarkan siswa</button>
      </form>
      {data.enrollments.length>0&&(
       <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-1">
        {data.enrollments.map(en=>(
         <div key={en.id} className="flex justify-between items-center gap-2 py-2 text-xs">
          <span><b>{data.students.find(s=>s.id===en.studentId)?.name||en.studentId}</b> · {data.routes.find(r=>r.id===en.routeId)?.routeName}</span>
          <button type="button" className="text-rose-600 font-semibold hover:underline" disabled={busy} onClick={()=>void call('enrollments/'+en.id,{},'DELETE')}>Keluarkan</button>
         </div>
        ))}
       </div>
      )}
     </section>

     <section className={moveUi.card+' lg:col-span-2'}>
      <h2 className="font-sans font-bold">Jadwalkan perjalanan shuttle</h2>
      <p className="text-sm text-slate-500">Buat akun pengemudi dan pendamping melalui manajemen pengguna Edumora terlebih dahulu.</p>
      <form className="grid sm:grid-cols-2 gap-3" onSubmit={form(fd=>call('trips',{routeId:fdText(fd,'route'),driverId:fdText(fd,'driver'),assistantId:fdText(fd,'assistant')||undefined,date:fdText(fd,'date'),direction:fdText(fd,'direction')}))}>
       <Field name="route" label="Rute"><option value="">Pilih rute</option>{data.routes.map(r=><option value={r.id} key={r.id}>{r.routeName}</option>)}</Field>
       <Field name="date" label="Tanggal" type="date" defaultValue={data.today}/>
       <Field name="driver" label="Pengemudi"><option value="">Pilih pengemudi</option>{data.crew.filter(c=>c.role==='SHUTTLE_DRIVER').map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</Field>
       <Field name="assistant" label="Pendamping" required={false}><option value="">Tidak ada</option>{data.crew.filter(c=>c.role==='SHUTTLE_ASSISTANT').map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</Field>
       <Field name="direction" label="Arah"><option value="TO_SCHOOL">Berangkat ke sekolah</option><option value="TO_HOME">Pulang ke rumah</option></Field>
       <div className="flex items-end"><button className={moveUi.primary} disabled={busy}>Buat jadwal</button></div>
      </form>
     </section>
    </div>
   )}

   {detailPickup&&(
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4" onClick={()=>setDetailPickup(null)}>
     <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-3 max-h-[85vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>
      <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden"/>
      <div className="flex items-start justify-between gap-2">
       <div>
        <p className="text-xs text-slate-500 font-mono">{detailPickup.queueCode||detailPickup.id.slice(0,6).toUpperCase()} · {detailPickup.date}</p>
        <h3 className="font-sans text-lg font-bold">{detailPickup.students.map(s=>s.name).join(', ')}</h3>
       </div>
       <button type="button" aria-label="Tutup detail" onClick={()=>setDetailPickup(null)} className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800"><X size={18}/></button>
      </div>
      <div className="space-y-1.5 text-sm border-y border-slate-100 dark:border-slate-800 py-3">
       <p>Status: <b>{STATUS_LABELS[detailPickup.status]||detailPickup.status}</b></p>
       {detailPickup.collectorName&&<p>Penjemput: <b>{detailPickup.collectorName}</b> ({detailPickup.plate})</p>}
       {detailPickup.zoneId&&<p>Zona: <b>{data.zones.find(z=>z.id===detailPickup.zoneId)?.name}</b></p>}
       <div className="text-xs text-slate-500 space-y-1 pt-1 tabular-nums">
        {detailPickup.arrivalRequestedAt&&<p>• Permintaan check-in wali: {new Date(detailPickup.arrivalRequestedAt).toLocaleTimeString('id-ID')}</p>}
        {detailPickup.arrivedAt&&<p>• Dikonfirmasi tiba petugas: {new Date(detailPickup.arrivedAt).toLocaleTimeString('id-ID')}</p>}
        {detailPickup.calledAt&&<p>• Dipanggil ke zona: {new Date(detailPickup.calledAt).toLocaleTimeString('id-ID')}</p>}
        {detailPickup.completedAt&&<p>• Serah terima selesai: {new Date(detailPickup.completedAt).toLocaleTimeString('id-ID')}</p>}
       </div>
      </div>
      <button type="button" className={moveUi.secondary+' w-full'} onClick={()=>setDetailPickup(null)}>Tutup</button>
     </div>
    </div>
   )}

   <footer className="text-xs text-slate-500 flex gap-2 items-center pt-2">
    <ShieldCheck size={15} className="shrink-0"/> Data siswa dan posisi kendaraan terbatas pada pengguna yang berwenang. Verifikasi fisik tetap wajib.
   </footer>
  </div>
 );
}

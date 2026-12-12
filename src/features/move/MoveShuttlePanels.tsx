import {useEffect,useRef,useState} from 'react';
import {
 AlertTriangle,BusFront,ChevronDown,Clock,ExternalLink,Gauge,
 MapPin,Navigation,Radio,Route as RouteIcon,ShieldAlert,ShieldCheck,
 Smartphone,Trash2,Users,Wifi,WifiOff,Wrench
} from 'lucide-react';
import {schoolRequest} from '../../services/apiClient.ts';
import {MoveMiniBusIcon} from './MoveIllustrations.tsx';
import {fmtTime,moveStatusLabel,moveUi,type Overview,type Trip} from './types.ts';

type ActFn=<T=unknown>(path:string,method?:'POST'|'PATCH'|'DELETE',body?:unknown,ok?:string)=>Promise<T|undefined>;
type OptimizeResult={
 baselineMeters:number;optimizedMeters:number;savedMeters:number;
 ordered:string[];missing:string[];method?:string;applied?:boolean;
};

function osmUrl(lat:number,lng:number){
 const d=0.008;
 return `https://www.openstreetmap.org/export/embed.html?bbox=${lng-d}%2C${lat-d}%2C${lng+d}%2C${lat+d}&layer=mapnik&marker=${lat}%2C${lng}`;
}

export function FleetMapView({data,onOpenShuttle}:{data:Overview;onOpenShuttle?:()=>void}){
 const [selectedTripId,setSelectedTripId]=useState<string>('');
 const activeTrips=data.trips.filter(t=>t.status==='ACTIVE');
 const list=activeTrips.length?activeTrips:data.trips;
 const focus:Trip|undefined=list.find(t=>t.id===selectedTripId)||list.find(t=>t.location)||list[0];
 const staleCount=activeTrips.filter(t=>!t.location||!t.locationFresh).length;
 const focusGpsOffline=Boolean(focus&&!focus.location);
 const focusGpsStale=Boolean(focus?.location&&!focus.locationFresh);
 const focusOnboard=focus?focus.passengers.filter(p=>p.status==='BOARDED').length:0;
 const focusEta=focus?.passengers.find(p=>p.etaMinutes!==null);

 return (
  <div className="space-y-3.5">
   <div className="flex flex-wrap items-start justify-between gap-2 px-0.5">
    <div>
     <h2 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
      <MapPin size={19} className="text-violet-700 dark:text-violet-400 shrink-0"/> Peta Armada &amp; Pelacakan Langsung
     </h2>
     <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
      Pantau posisi armada OpenStreetMap, rute, dan status penumpang secara real-time sesuai hak akses akun.
     </p>
    </div>
    {onOpenShuttle&&(
     <button type="button" onClick={onOpenShuttle} className={moveUi.secondary}>
      <BusFront size={15}/> Kelola Shuttle
     </button>
    )}
   </div>

   {/* Explicit GPS Offline / Delayed Warning */}
   {(staleCount>0||focusGpsOffline||focusGpsStale)&&focus&&(
    <div role="alert" className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 px-4 py-3 text-amber-950 dark:text-amber-100 flex items-start gap-2.5 text-xs">
     <AlertTriangle size={17} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"/>
     <div className="space-y-0.5">
      {focusGpsOffline?(
       <p><b>GPS armada sedang offline / belum mengirim koordinat.</b> Posisi {focus.routeName||'armada'} ({focus.busNumber||'—'}) belum tersedia pada OpenStreetMap.</p>
      ):focusGpsStale?(
       <p><b>Pembaruan GPS terlambat (&gt;45 detik).</b> Lokasi terakhir {focus.routeName||'armada'} ({focus.busNumber||'—'}) tercatat pukul {fmtTime(focus.location?.at)}. Mohon konfirmasi ke pengemudi atau petugas sekolah.</p>
      ):(
       <p><b>Perhatian GPS:</b> {staleCount} armada aktif lainnya mengalami keterlambatan atau offline GPS.</p>
      )}
     </div>
    </div>
   )}

   {/* Map Card with Vehicle Header & Bottom Summary */}
   {focus?(
    <section className="rounded-3xl border border-indigo-100/90 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-[0_8px_28px_-14px_rgba(79,70,229,0.18)] dark:shadow-none">
     <div className="px-4 py-3 bg-gradient-to-r from-violet-50/90 to-indigo-50/70 dark:from-slate-800/90 dark:to-slate-900 border-b border-indigo-100/80 dark:border-slate-800 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5 min-w-0">
       <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#6D28D9] to-[#5B21B6] text-white flex items-center justify-center shrink-0 shadow-xs">
        <BusFront size={18}/>
       </div>
       <div className="min-w-0">
        <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{focus.routeName||'Rute Shuttle'} · {focus.busNumber||'Armada'}</p>
        <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
         {focus.direction==='TO_SCHOOL'?'Antar ke sekolah':'Pulang sekolah'}
         {focusEta&&focusEta.etaMinutes!==null?` · ETA ~${focusEta.etaMinutes} mnt`:''}
        </p>
       </div>
      </div>
      <span className={`shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-bold ${
       focusGpsOffline||focusGpsStale
        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
        : focus.status==='ACTIVE'
         ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
         : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
      }`}>
       {focusGpsOffline?'GPS Offline':focusGpsStale?'GPS Terlambat':moveStatusLabel[focus.status]||focus.status}
      </span>
     </div>

     {/* Real OpenStreetMap Embed */}
     {focus.location?(
      <div className="relative bg-slate-100 dark:bg-slate-950">
       <iframe
        title={`Peta OpenStreetMap ${focus.routeName||focus.busNumber||'Shuttle'}`}
        src={osmUrl(focus.location.latitude,focus.location.longitude)}
        className="w-full h-[270px] sm:h-[340px] border-0 block"
        loading="lazy"
       />
      </div>
     ):(
      <div className="h-52 sm:h-60 bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center text-center p-5 space-y-2">
       <WifiOff size={28} className="text-amber-500"/>
       <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Menunggu Sinyal GPS Armada</p>
       <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
        Koordinat OpenStreetMap akan muncul otomatis begitu perangkat GPS tracker atau aplikasi pengemudi mengirimkan lokasi aktual.
       </p>
      </div>
     )}

     {/* Bottom Vehicle Summary Card */}
     <div className="p-4 space-y-3 bg-white dark:bg-slate-900">
      <div className="flex items-center justify-between gap-3">
       <div className="flex items-center gap-3 min-w-0">
        <div className="w-12 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/70 dark:border-amber-900 flex items-center justify-center shrink-0">
         <MoveMiniBusIcon className="w-10 h-8"/>
        </div>
        <div className="min-w-0">
         <p className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{focus.busNumber||'Armada'}</p>
         <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
          {focus.driverName||'Pengemudi'}{focus.assistantName?` · Pendamping ${focus.assistantName}`:''}
         </p>
        </div>
       </div>
       <div className="text-right shrink-0">
        <p className={`text-xs font-bold inline-flex items-center gap-1 ${
         focusGpsOffline||focusGpsStale?'text-amber-700 dark:text-amber-400':'text-emerald-700 dark:text-emerald-400'
        }`}>
         {focusGpsOffline||focusGpsStale?<WifiOff size={13}/>:<Wifi size={13}/>}
         {focusGpsOffline?'Offline':focusGpsStale?'Terlambat':'GPS Aktif'}
        </p>
        {focus.location&&(
         <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">Update {fmtTime(focus.location.at)}</p>
        )}
       </div>
      </div>

      {/* Real Telemetry Metrics Strip */}
      <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-xs tabular-nums">
       <div className="rounded-xl bg-slate-50 dark:bg-slate-950 px-2.5 py-2">
        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1"><Users size={11}/> Penumpang</p>
        <p className="font-bold text-slate-900 dark:text-white mt-0.5">{focusOnboard}/{focus.passengers.length} siswa</p>
       </div>
       <div className="rounded-xl bg-slate-50 dark:bg-slate-950 px-2.5 py-2">
        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1"><Gauge size={11}/> Akurasi GPS</p>
        <p className="font-bold text-slate-900 dark:text-white mt-0.5 truncate">
         {focus.location?`±${Math.round(focus.location.accuracy)} m`:'—'}
        </p>
       </div>
       <div className="rounded-xl bg-slate-50 dark:bg-slate-950 px-2.5 py-2">
        <p className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1"><Clock size={11}/> Estimasi</p>
        <p className="font-bold text-slate-900 dark:text-white mt-0.5 truncate">
         {focusEta&&focusEta.etaMinutes!==null?`~${focusEta.etaMinutes} mnt`:'—'}
        </p>
       </div>
      </div>

      {focus.incident&&(
       <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-semibold text-rose-800 dark:text-rose-200">
        Informasi perjalanan: {focus.incident}
       </div>
      )}

      {focus.location&&(
       <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
         {focus.location.latitude.toFixed(5)}, {focus.location.longitude.toFixed(5)}
        </span>
        <a
         className="font-bold text-violet-700 dark:text-violet-300 hover:underline inline-flex items-center gap-1"
         target="_blank"
         rel="noopener noreferrer"
         href={`https://www.openstreetmap.org/?mlat=${focus.location.latitude}&mlon=${focus.location.longitude}#map=16/${focus.location.latitude}/${focus.location.longitude}`}
        >
         Buka di OpenStreetMap <ExternalLink size={12}/>
        </a>
       </div>
      )}
     </div>
    </section>
   ):(
    <div className={`${moveUi.card} text-center py-8`}>
     <BusFront size={28} className="mx-auto text-slate-400"/>
     <p className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-2">Belum ada perjalanan shuttle aktif untuk ditampilkan.</p>
     <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Peta OpenStreetMap akan aktif otomatis saat perjalanan armada yang berhak Anda akses dimulai.</p>
    </div>
   )}

   {list.length>1&&(
    <section className="space-y-2">
     <h3 className="text-xs font-bold text-slate-600 dark:text-slate-300 px-0.5">Daftar Armada ({list.length})</h3>
     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
      {list.map(t=>{
       const selected=t.id===focus?.id;
       const stale=t.status==='ACTIVE'&&(!t.location||!t.locationFresh);
       const onboard=t.passengers.filter(p=>p.status==='BOARDED').length;
       return (
        <button
         key={t.id}
         type="button"
         onClick={()=>setSelectedTripId(t.id)}
         className={`w-full min-w-0 overflow-hidden text-left rounded-2xl border p-3 transition-all cursor-pointer ${
          selected
           ? 'border-violet-600 bg-violet-50/70 dark:bg-violet-950/40 shadow-xs'
           : 'border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-violet-300'
         }`}
        >
         <div className="flex items-center justify-between gap-2 min-w-0">
          <span className="font-bold text-sm text-slate-900 dark:text-white truncate">{t.routeName||'Shuttle'}</span>
          <span className={`text-[10.5px] font-bold shrink-0 ${stale?'text-amber-700 dark:text-amber-400':'text-emerald-700 dark:text-emerald-400'}`}>
           {stale?'GPS Offline/Lama':moveStatusLabel[t.status]||t.status}
          </span>
         </div>
         <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
          {t.busNumber||'—'} · {t.driverName||'Pengemudi'} · {onboard}/{t.passengers.length} siswa
         </p>
        </button>
       );
      })}
     </div>
    </section>
   )}

   <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5 px-1">
    <ShieldCheck size={14} className="text-violet-700 dark:text-violet-400 shrink-0"/>
    <span>Akses lokasi kendaraan dan manifest penumpang dibatasi ketat berdasarkan hubungan wali, sekolah, penugasan armada, dan perjalanan aktif.</span>
   </p>
  </div>
 );
}

export function ShuttlePanels({data,busy,token,schoolId,act,onNotify,onOpenMap}:{data:Overview;busy:boolean;token:string;schoolId:string;act:ActFn;onNotify?:(m:string,t?:'success'|'error')=>void;onOpenMap?:()=>void}){
 const [trackingId,setTrackingId]=useState('');
 const [gpsError,setGpsError]=useState('');
 const [incidentTrip,setIncidentTrip]=useState<{id:string;action:'DELAY'|'ROUTE_CHANGE'|'BREAKDOWN'|'SOS'}|null>(null);
 const [opt,setOpt]=useState<{tripId:string;result:OptimizeResult}|null>(null);
 const watchRef=useRef<number|null>(null);

 useEffect(()=>()=>{if(watchRef.current!==null&&navigator.geolocation)navigator.geolocation.clearWatch(watchRef.current);},[]);

 const drivers=data.crew.filter(c=>c.role==='SHUTTLE_DRIVER');
 const assistants=data.crew.filter(c=>c.role==='SHUTTLE_ASSISTANT');

 const sendLocation=(tripId:string,pos:GeolocationPosition)=>{
  void schoolRequest(token,schoolId,`transport/move/trips/${tripId}/location`,{
   method:'POST',
   body:{latitude:pos.coords.latitude,longitude:pos.coords.longitude,accuracy:pos.coords.accuracy,at:Date.now()}
  }).then(()=>setGpsError('')).catch(e=>setGpsError(e instanceof Error?e.message:'Gagal mengirim GPS.'));
 };

 const startWatch=(tripId:string)=>{
  if(!navigator.geolocation){setGpsError('Browser tidak mendukung GPS.');return;}
  if(watchRef.current!==null)navigator.geolocation.clearWatch(watchRef.current);
  setTrackingId(tripId);
  watchRef.current=navigator.geolocation.watchPosition(
   pos=>sendLocation(tripId,pos),
   e=>setGpsError(e.message||'Izin GPS ditolak atau sinyal lemah.'),
   {enableHighAccuracy:true,maximumAge:10000,timeout:12000}
  );
  onNotify?.('Pelacakan GPS foreground aktif.','success');
 };

 const stopWatch=()=>{
  if(watchRef.current!==null&&navigator.geolocation)navigator.geolocation.clearWatch(watchRef.current);
  watchRef.current=null;
  setTrackingId('');
 };

 const sendOnce=(tripId:string)=>{
  if(!navigator.geolocation){setGpsError('Browser tidak mendukung GPS.');return;}
  navigator.geolocation.getCurrentPosition(
   pos=>{sendLocation(tripId,pos);onNotify?.('Lokasi GPS kendaraan diperbarui.','success');},
   e=>setGpsError(e.message||'Gagal membaca lokasi GPS.'),
   {enableHighAccuracy:true,timeout:10000}
  );
 };

 const previewOptimize=async(tripId:string)=>{
  try{
   const result=await schoolRequest<OptimizeResult>(token,schoolId,`transport/move/trips/${tripId}/optimize`,{method:'POST',body:{apply:false}});
   setOpt({tripId,result});
  }catch(e){onNotify?.(e instanceof Error?e.message:'Gagal menghitung optimasi rute.','error');}
 };

 const applyOptimize=async(tripId:string)=>{
  await act(`trips/${tripId}/optimize`,'POST',{apply:true},'Urutan titik rute disetujui dan diterapkan.');
  setOpt(null);
 };

 return (
  <div className="space-y-4">
   {gpsError&&(
    <div role="alert" className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 px-4 py-3 text-xs font-semibold text-rose-800 dark:text-rose-200 flex items-center gap-2">
     <AlertTriangle size={15} className="shrink-0"/> <span>{gpsError}</span>
    </div>
   )}

   {/* Admin Create Scheduled Shuttle Trip */}
   {data.admin&&data.routes.length>0&&(
    <form className={moveUi.card} onSubmit={e=>{
     e.preventDefault();
     const fd=new FormData(e.currentTarget);
     void act('trips','POST',{
      routeId:fd.get('routeId'),
      driverId:fd.get('driverId'),
      assistantId:fd.get('assistantId')||undefined,
      date:fd.get('date')||data.today,
      direction:fd.get('direction')
     },'Jadwal perjalanan shuttle dibuat.');
    }}>
     <h2 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
      <BusFront size={18} className="text-violet-700"/> Buat Jadwal Perjalanan Shuttle
     </h2>
     <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
      <label className={moveUi.label}>
       <span>Rute &amp; Armada</span>
       <select name="routeId" className={moveUi.input} required>
        {data.routes.map(r=><option key={r.id} value={r.id}>{r.routeName} · {r.busNumber}</option>)}
       </select>
      </label>
      <label className={moveUi.label}>
       <span>Pengemudi</span>
       <select name="driverId" className={moveUi.input} required>
        {drivers.length===0&&<option value="">Belum ada akun pengemudi</option>}
        {drivers.map(d=><option key={d.id} value={d.id}>{d.name||d.id}</option>)}
       </select>
      </label>
      <label className={moveUi.label}>
       <span>Pendamping (opsional)</span>
       <select name="assistantId" className={moveUi.input}>
        <option value="">Tanpa pendamping</option>
        {assistants.map(a=><option key={a.id} value={a.id}>{a.name||a.id}</option>)}
       </select>
      </label>
      <label className={moveUi.label}>
       <span>Arah &amp; Tanggal</span>
       <select name="direction" className={moveUi.input}>
        <option value="TO_SCHOOL">Antar ke sekolah</option>
        <option value="TO_HOME">Pulang sekolah</option>
       </select>
      </label>
      <input type="hidden" name="date" value={data.today}/>
      <button type="submit" disabled={busy||drivers.length===0} className={moveUi.primary}>Buat perjalanan</button>
     </div>
    </form>
   )}

   {/* Active & Today's Trips */}
   {data.trips.length===0?(
    <div className={`${moveUi.card} text-center py-8`}>
     <BusFront size={28} className="mx-auto text-slate-400"/>
     <p className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-2">Belum ada perjalanan shuttle hari ini.</p>
     <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Manifest penumpang dan pelacakan langsung akan tampil di sini ketika perjalanan dijadwalkan.</p>
    </div>
   ):(
    data.trips.map(t=>{
     const gpsMissing=t.status==='ACTIVE'&&!t.location;
     const gpsStale=t.status==='ACTIVE'&&Boolean(t.location&&!t.locationFresh);
     const onboard=t.passengers.filter(p=>p.status==='BOARDED').length;
     return (
      <article key={t.id} className={moveUi.card}>
       <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
         <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">{t.routeName||'Rute Shuttle'} · {t.busNumber||'Armada'}</h3>
          <span className={`px-2 py-0.5 rounded-lg text-[11px] font-bold ${
           t.status==='ACTIVE'?'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300':'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
          }`}>
           {moveStatusLabel[t.status]||t.status}
          </span>
         </div>
         <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          {t.direction==='TO_SCHOOL'?'Antar ke sekolah':'Pulang sekolah'} · {t.date}
          {t.driverName?` · Pengemudi ${t.driverName}`:''}
          {t.assistantName?` · Pendamping ${t.assistantName}`:''}
          · {onboard}/{t.passengers.length} di dalam kendaraan
         </p>
        </div>
        <div className="flex flex-wrap gap-2">
         {onOpenMap&&(
          <button type="button" onClick={onOpenMap} className={moveUi.secondary}>
           <MapPin size={14}/> Peta
          </button>
         )}
         {data.admin&&t.status==='SCHEDULED'&&(
          <button type="button" disabled={busy} className={moveUi.secondary} onClick={()=>void previewOptimize(t.id)}>
           <RouteIcon size={14}/> Optimasi VRP
          </button>
         )}
        </div>
       </div>

       {/* Per-Trip GPS Offline / Stale Warning */}
       {(gpsMissing||gpsStale)&&(
        <div role="alert" className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs font-medium text-amber-950 dark:text-amber-200 flex items-center gap-2">
         <WifiOff size={15} className="text-amber-600 dark:text-amber-400 shrink-0"/>
         <span>
          {gpsMissing
           ? 'GPS kendaraan offline — belum ada koordinat lokasi yang diterima.'
           : `GPS terlambat diperbarui (>45 dtk). Lokasi terakhir pukul ${fmtTime(t.location?.at)}.`}
         </span>
        </div>
       )}

       {/* Incident / SOS / Delay Banner */}
       {t.incident&&(
        <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/80 dark:bg-rose-950/40 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-rose-900 dark:text-rose-200">
         <span><b>Status insiden:</b> {t.incident}</span>
         {(data.admin||t.canTrack)&&(
          <button type="button" disabled={busy} className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-800 font-bold text-rose-700 dark:text-rose-300 cursor-pointer" onClick={()=>void act(`trips/${t.id}/action`,'POST',{action:'RESOLVE_INCIDENT'},'Insiden ditandai tertangani.')}>
           Tandai tertangani
          </button>
         )}
        </div>
       )}

       {/* VRP Optimization Preview for this scheduled trip */}
       {opt?.tripId===t.id&&(
        <div className="rounded-2xl border border-violet-200 dark:border-violet-800 bg-violet-50/70 dark:bg-violet-950/40 p-3.5 space-y-2 text-xs">
         <p className="font-bold text-sm text-violet-950 dark:text-violet-100">Rekomendasi Optimasi Rute (VRP)</p>
         <p>Jarak {(opt.result.baselineMeters/1000).toFixed(2)} km → {(opt.result.optimizedMeters/1000).toFixed(2)} km (hemat {(opt.result.savedMeters/1000).toFixed(2)} km). Tidak mengubah perjalanan aktif secara otomatis.</p>
         {opt.result.missing.length>0&&<p className="text-amber-700 dark:text-amber-300">Catatan: {opt.result.missing.length} penumpang belum memiliki koordinat titik jemput.</p>}
         <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy||opt.result.missing.length>0} className={moveUi.primary} onClick={()=>void applyOptimize(t.id)}>Setujui &amp; terapkan</button>
          <button type="button" className={moveUi.secondary} onClick={()=>setOpt(null)}>Tutup</button>
         </div>
        </div>
       )}

       {/* Embedded OpenStreetMap Preview when location exists */}
       {t.location&&(
        <div className="rounded-2xl overflow-hidden border border-indigo-100 dark:border-slate-800">
         <iframe
          title={`Lokasi ${t.routeName||t.busNumber||'Shuttle'}`}
          src={osmUrl(t.location.latitude,t.location.longitude)}
          className="w-full h-44 sm:h-52 border-0 block"
          loading="lazy"
         />
         <div className="px-3 py-2 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
          <span>Update {fmtTime(t.location.at)} · {t.locationFresh?'GPS Aktif':'GPS Terlambat'} · ±{Math.round(t.location.accuracy)} m</span>
          <a
           className="font-bold text-violet-700 dark:text-violet-300 hover:underline inline-flex items-center gap-1"
           target="_blank"
           rel="noopener noreferrer"
           href={`https://www.openstreetmap.org/?mlat=${t.location.latitude}&mlon=${t.location.longitude}#map=16/${t.location.latitude}/${t.location.longitude}`}
          >
           OpenStreetMap <ExternalLink size={11}/>
          </a>
         </div>
        </div>
       )}

       {/* Start / Cancel Scheduled Trip */}
       {t.canOperate&&t.status==='SCHEDULED'&&(
        <div className="flex flex-wrap gap-2">
         {(data.admin||t.canTrack)&&t.date===data.today&&(
          <button type="button" disabled={busy} className={moveUi.primary} onClick={()=>void act(`trips/${t.id}/action`,'POST',{action:'START',verified:true},'Perjalanan dimulai.')}>
           Mulai perjalanan (checklist aman)
          </button>
         )}
         {data.admin&&(
          <button type="button" disabled={busy} className={moveUi.secondary} onClick={()=>void act(`trips/${t.id}/action`,'POST',{action:'CANCEL'},'Jadwal dibatalkan.')}>
           Batalkan jadwal
          </button>
         )}
        </div>
       )}

       {/* Active Trip Controls */}
       {t.canOperate&&t.status==='ACTIVE'&&(
        <div className="flex flex-wrap gap-2">
         {t.canTrack&&(
          <>
           <button type="button" disabled={busy} className={moveUi.secondary} onClick={()=>sendOnce(t.id)}>
            <Navigation size={14}/> Kirim GPS sekarang
           </button>
           {trackingId===t.id?(
            <button type="button" className={moveUi.danger} onClick={stopWatch}><Radio size={14}/> Hentikan pelacakan</button>
           ):(
            <button type="button" disabled={busy} className={moveUi.primary} onClick={()=>startWatch(t.id)}><Radio size={14}/> Mulai pelacakan aktif</button>
           )}
          </>
         )}
         <button type="button" className={moveUi.secondary} onClick={()=>setIncidentTrip({id:t.id,action:'DELAY'})}>Keterlambatan</button>
         <button type="button" className={moveUi.secondary} onClick={()=>setIncidentTrip({id:t.id,action:'ROUTE_CHANGE'})}>Ubah rute</button>
         <button type="button" className={moveUi.secondary} onClick={()=>setIncidentTrip({id:t.id,action:'BREAKDOWN'})}><Wrench size={14}/> Mogok</button>
         <button type="button" className={moveUi.danger} onClick={()=>setIncidentTrip({id:t.id,action:'SOS'})}><ShieldAlert size={14}/> SOS Darurat</button>
         <button type="button" disabled={busy} className={moveUi.secondary} onClick={()=>void act(`trips/${t.id}/action`,'POST',{action:'END',verified:true},'Perjalanan ditutup setelah pemeriksaan akhir.')}>
          Tutup perjalanan
         </button>
        </div>
       )}

       {/* Incident Form */}
       {incidentTrip?.id===t.id&&(
        <form className="rounded-2xl border border-rose-200 dark:border-rose-900 bg-rose-50/60 dark:bg-rose-950/30 p-3.5 space-y-2.5" onSubmit={e=>{
         e.preventDefault();
         const fd=new FormData(e.currentTarget);
         void act(`trips/${t.id}/action`,'POST',{
          action:incidentTrip.action,
          incident:String(fd.get('incident')||'').trim(),
          delayMinutes:fd.get('delayMinutes')?Number(fd.get('delayMinutes')):undefined,
          replacementBus:String(fd.get('replacementBus')||'').trim()||undefined
         },'Notifikasi insiden dikirim ke sekolah dan orang tua.');
         setIncidentTrip(null);
        }}>
         <p className="text-xs font-extrabold text-rose-800 dark:text-rose-200">Laporkan: {incidentTrip.action}</p>
         {incidentTrip.action==='DELAY'&&(
          <label className={moveUi.label}><span>Perkiraan keterlambatan (menit)</span><input name="delayMinutes" type="number" min={1} max={180} defaultValue={10} className={moveUi.input}/></label>
         )}
         {incidentTrip.action==='BREAKDOWN'&&(
          <label className={moveUi.label}><span>Armada pengganti (opsional)</span><input name="replacementBus" maxLength={80} placeholder="Bus Cadangan 02" className={moveUi.input}/></label>
         )}
         <label className={moveUi.label}>
          <span>Keterangan operasional</span>
          <input name="incident" required maxLength={400} placeholder="Jelaskan kondisi kendaraan dan keselamatan penumpang..." className={moveUi.input}/>
         </label>
         <div className="flex gap-2">
          <button type="submit" disabled={busy} className={incidentTrip.action==='SOS'?moveUi.danger:moveUi.primary}>Kirim laporan</button>
          <button type="button" className={moveUi.secondary} onClick={()=>setIncidentTrip(null)}>Batal</button>
         </div>
        </form>
       )}

       {/* Passenger Manifest */}
       <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <p className="text-xs font-bold text-slate-600 dark:text-slate-300">Manifest Penumpang Digital ({t.passengers.length})</p>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
         {t.passengers.map(ps=>(
          <div key={ps.studentId} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
           <div className="min-w-0">
            <p className="font-bold text-slate-900 dark:text-white">{ps.name}</p>
            <p className="text-slate-500 dark:text-slate-400">
             {t.direction==='TO_SCHOOL'?ps.pickupPoint:ps.dropoffPoint} · <b className="text-violet-700 dark:text-violet-300">{moveStatusLabel[ps.status]||ps.status}</b>
             {ps.etaMinutes!==null?` · ETA ~${ps.etaMinutes} mnt`:''}
             {ps.boardedAt?` · Naik ${fmtTime(ps.boardedAt)}`:''}
             {ps.droppedAt?` · Turun ${fmtTime(ps.droppedAt)}`:''}
            </p>
           </div>
           <div className="flex flex-wrap gap-1.5">
            {data.parent&&t.status==='SCHEDULED'&&ps.status==='WAITING'&&(
             <button type="button" disabled={busy} className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer" onClick={()=>void act(`trips/${t.id}/action`,'POST',{action:'SKIP',studentId:ps.studentId},`${ps.name} izin tidak naik shuttle.`)}>
              Izin tidak ikut
             </button>
            )}
            {t.canOperate&&t.status==='ACTIVE'&&ps.status==='WAITING'&&(
             <>
              <button type="button" disabled={busy} className="px-2.5 py-1.5 rounded-xl bg-violet-600 text-white font-semibold cursor-pointer" onClick={()=>void act(`trips/${t.id}/action`,'POST',{action:'BOARD',studentId:ps.studentId,verified:true},`${ps.name} tercatat naik.`)}>Naik</button>
              <button type="button" disabled={busy} className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold cursor-pointer" onClick={()=>void act(`trips/${t.id}/action`,'POST',{action:'ABSENT',studentId:ps.studentId,verified:true},`${ps.name} tercatat tidak ikut.`)}>Tidak ikut</button>
             </>
            )}
            {t.canOperate&&t.status==='ACTIVE'&&ps.status==='BOARDED'&&(
             <button type="button" disabled={busy} className="px-2.5 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold cursor-pointer" onClick={()=>void act(`trips/${t.id}/action`,'POST',{action:'DROP',studentId:ps.studentId,verified:true},`${ps.name} tercatat turun.`)}>Turun</button>
            )}
           </div>
          </div>
         ))}
        </div>
       </div>
      </article>
     );
    })
   )}

   {/* Admin Passenger Enrollment to Routes */}
   {data.admin&&data.routes.length>0&&(
    <section className={moveUi.card}>
     <h2 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">Daftar Penumpang Tetap Armada</h2>
     <form className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end" onSubmit={e=>{
      e.preventDefault();
      const fd=new FormData(e.currentTarget);
      const lat=fd.get('lat'),lng=fd.get('lng');
      void act('enrollments','POST',{
       routeId:fd.get('routeId'),
       studentId:fd.get('studentId'),
       pickupPoint:fd.get('pickupPoint'),
       dropoffPoint:fd.get('dropoffPoint'),
       stopLocation:lat&&lng?{latitude:Number(lat),longitude:Number(lng)}:undefined
      },'Siswa terdaftar ke armada shuttle.');
      e.currentTarget.reset();
     }}>
      <label className={moveUi.label}><span>Rute</span><select name="routeId" className={moveUi.input} required>{data.routes.map(r=><option key={r.id} value={r.id}>{r.routeName} ({r.activePassengers}/{r.capacity})</option>)}</select></label>
      <label className={moveUi.label}><span>Siswa</span><select name="studentId" className={moveUi.input} required>{data.students.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
      <label className={moveUi.label}><span>Titik jemput</span><input name="pickupPoint" required placeholder="Jl. Kebayoran No. 12" className={moveUi.input}/></label>
      <label className={moveUi.label}><span>Titik turun</span><input name="dropoffPoint" required placeholder="Gerbang SD Nusantara" className={moveUi.input}/></label>
      <button type="submit" disabled={busy} className={moveUi.primary}>Daftarkan</button>
     </form>
     {data.enrollments.length>0&&(
      <div className="divide-y divide-slate-100 dark:divide-slate-800 pt-2">
       {data.enrollments.map(en=>{
        const st=data.students.find(s=>s.id===en.studentId);
        const rt=data.routes.find(r=>r.id===en.routeId);
        return (
         <div key={en.id} className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span><b>{st?.name||en.studentId}</b> · {rt?.routeName||en.routeId} · {en.pickupPoint} → {en.dropoffPoint}</span>
          <button type="button" disabled={busy} className="text-rose-600 hover:underline inline-flex items-center gap-1 font-semibold cursor-pointer" onClick={()=>void act(`enrollments/${en.id}`,'DELETE',undefined,'Penumpang dihapus dari rute.')}>
           <Trash2 size={13}/> Hapus
          </button>
         </div>
        );
       })}
      </div>
     )}
    </section>
   )}

   {/* Compact Collapsible Native Android Foreground Tracking Info */}
   <details className="rounded-2xl border border-indigo-100/90 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 text-xs">
    <summary className="flex items-center justify-between gap-2 cursor-pointer list-none font-semibold text-slate-700 dark:text-slate-200">
     <span className="inline-flex items-center gap-2"><Smartphone size={15} className="text-violet-700 dark:text-violet-400"/> Pelacakan Native Android (Layar Mati / Background)</span>
     <ChevronDown size={15} className="text-slate-400"/>
    </summary>
    <p className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 leading-relaxed">
     Aplikasi pengemudi Android menggunakan Foreground Location Service agar koordinat tetap terkirim ke gateway saat layar mati atau aplikasi diminimalkan. Jika koneksi terputus &gt;45 detik, sistem otomatis menampilkan peringatan GPS offline pada dashboard armada dan orang tua.
    </p>
   </details>
  </div>
 );
}

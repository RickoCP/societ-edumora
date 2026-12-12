import {useState,type FormEvent} from 'react';
import {AlertOctagon,AlertTriangle,BusFront,CheckCircle2,Compass,ExternalLink,Navigation,Radio,ShieldAlert,Wrench} from 'lucide-react';
import {moveUi,STATUS_LABELS,STATUS_TONE,type Overview,type Trip} from './types.ts';

const fdText=(fd:FormData,k:string)=>String(fd.get(k)||'').trim();

export function FleetMapView({data}:{data:Overview}){
 const activeTrips=data.trips.filter(t=>t.status==='ACTIVE');
 const [focusTripId,setFocusTripId]=useState<string>(activeTrips[0]?.id||'');
 const focus=activeTrips.find(t=>t.id===focusTripId)||activeTrips[0]||null;
 const coords=focus?.location||data.settings?.schoolLocation||null;

 return (
  <section className={moveUi.card}>
   <div className="flex flex-wrap items-center justify-between gap-2">
    <div>
     <h2 className="font-sans text-lg font-bold flex items-center gap-2"><Compass size={20} className="text-violet-700"/> Peta Pelacakan Armada Langsung</h2>
     <p className="text-sm text-slate-500">Pantau posisi kendaraan aktif, kesegaran sinyal GPS, status penumpang, dan laporan kendala.</p>
    </div>
    {data.fleetSummary&&(
     <div className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">
      <span>{data.fleetSummary.activeTrips} aktif</span> · <span>{data.fleetSummary.onboardStudents} siswa di kendaraan</span> · <span className={data.fleetSummary.staleGpsTrips?'text-amber-600 font-semibold':''}>{data.fleetSummary.staleGpsTrips} GPS terlambat</span>
     </div>
    )}
   </div>

   <div className="grid gap-4 lg:grid-cols-3">
    <div className="space-y-2">
     {!activeTrips.length?(
      <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-sm text-slate-500">
       Belum ada armada shuttle yang sedang dalam perjalanan aktif.
      </div>
     ):activeTrips.map(t=>(
      <button key={t.id} type="button" onClick={()=>setFocusTripId(t.id)} className={`w-full text-left rounded-xl border p-3 transition-colors ${focus?.id===t.id?'border-violet-600 bg-violet-50/70 dark:bg-violet-950/40':'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/40'}`}>
       <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-sm">{t.routeName} · {t.busNumber}</span>
        <span className={`text-xs font-semibold ${t.locationFresh?'text-emerald-600':'text-amber-600'}`}>{t.locationFresh?'GPS Segar':'GPS Offline'}</span>
       </div>
       <p className="text-xs text-slate-500 mt-1">{t.driverName} · {t.direction==='TO_HOME'?'Pulang':'Berangkat'} · {t.passengers.filter(p=>p.status==='BOARDED').length} di bus</p>
       {t.incident&&<p className="text-xs font-semibold text-rose-600 mt-1 truncate">{t.incident}</p>}
      </button>
     ))}
    </div>

    <div className="lg:col-span-2 space-y-2">
     {coords?(
      <>
       <iframe
        title="Peta operasional armada Edumora Move"
        className="w-full h-72 sm:h-80 rounded-2xl border border-slate-200 dark:border-slate-800"
        loading="lazy"
        referrerPolicy="no-referrer"
        src={`https://www.openstreetmap.org/export/embed.html?bbox=${coords.longitude-0.014},${coords.latitude-0.01},${coords.longitude+0.014},${coords.latitude+0.01}&layer=mapnik&marker=${coords.latitude},${coords.longitude}`}
       />
       <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
        <span>{focus?.location?`Armada ${focus.routeName} · update ${new Date(focus.location.at).toLocaleTimeString('id-ID')} · akurasi ±${Math.round(focus.location.accuracy)} m`:'Titik pusat geofence sekolah'}</span>
        <a className="inline-flex items-center gap-1 font-semibold text-violet-700 dark:text-violet-300 hover:underline" href={`https://www.openstreetmap.org/?mlat=${coords.latitude}&mlon=${coords.longitude}#map=16/${coords.latitude}/${coords.longitude}`} target="_blank" rel="noreferrer">Buka OpenStreetMap <ExternalLink size={12}/></a>
       </div>
      </>
     ):(
      <div className="h-64 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center text-sm text-slate-500 p-4 text-center">
       Konfigurasikan titik koordinat sekolah di tab Pengaturan atau mulai perjalanan dengan GPS aktif untuk melihat peta armada.
      </div>
     )}
    </div>
   </div>
  </section>
 );
}

export function ShuttlePanels({
 data,busy,tracking,setTracking,gpsError,mapTrip,setMapTrip,optimization,onOptimize,onTripAction
}:{
 data:Overview;busy:boolean;tracking:string|null;setTracking:(fn:(old:string|null)=>string|null)=>void;
 gpsError:string;mapTrip:string|null;setMapTrip:(fn:(old:string|null)=>string|null)=>void;
 optimization:Record<string,{ordered:string[];baselineMeters:number;optimizedMeters:number;savedMeters?:number;estimatedMinutesSaved?:number;rationale?:string[];missing:string[]}>;
 onOptimize:(tripId:string,apply:boolean)=>Promise<void>;
 onTripAction:(t:Trip,action:string,extra?:Record<string,unknown>)=>Promise<any>;
}){
 const [confirmKey,setConfirmKey]=useState<string|null>(null);
 const [incidentMode,setIncidentMode]=useState<Record<string,'INCIDENT'|'BREAKDOWN'|'DELAY'|'ROUTE_CHANGE'>>({});

 const handleSubmit=(fn:(fd:FormData)=>Promise<any>)=>async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();const el=e.currentTarget;if(await fn(new FormData(el)))el.reset();
 };

 return (
  <section className="space-y-4">
   <div className="flex flex-wrap items-center justify-between gap-2">
    <h2 className="font-sans text-lg font-bold">Perjalanan shuttle</h2>
    {data.fleetSummary&&(
     <p className="text-xs text-slate-500 tabular-nums">
      {data.fleetSummary.activeTrips} berjalan · {data.fleetSummary.onboardStudents} siswa di armada · {data.fleetSummary.openIncidents} kendala
     </p>
    )}
   </div>
   {!data.trips.length&&<div className={moveUi.card}><p className="text-sm text-slate-500">Belum ada jadwal jemputan sekolah.</p></div>}

   {data.trips.map(t=>{
    const mode=incidentMode[t.id]||'INCIDENT';
    const nextStop=t.passengers.find(p=>t.direction==='TO_HOME'?p.status==='BOARDED':p.status==='WAITING');
    return (
     <article key={t.id} className={moveUi.card}>
      <div className="flex justify-between gap-2 items-start">
       <div>
        <p className="text-xs text-slate-500 tabular-nums">{t.date} · {t.direction==='TO_HOME'?'Pulang ke rumah':'Berangkat ke sekolah'}</p>
        <h3 className="font-sans font-bold text-base flex items-center gap-1.5"><BusFront size={18} className="text-violet-700"/> {t.routeName} · {t.busNumber}</h3>
        <p className="text-xs text-slate-500">Pengemudi: {t.driverName}{t.assistantName?` · Pendamping: ${t.assistantName}`:''}</p>
       </div>
       <span className={`text-xs font-semibold ${STATUS_TONE[t.status]||'text-slate-600'}`}>{STATUS_LABELS[t.status]||t.status}</span>
      </div>

      {t.status==='ACTIVE'&&(
       <div className="rounded-xl border border-violet-200 dark:border-violet-900 bg-violet-50/70 dark:bg-violet-950/30 p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
         <p className="flex gap-2 items-center font-semibold text-sm">
          <Radio size={17} className={t.locationFresh?'text-emerald-600':'text-amber-600'}/>
          {t.locationFresh?'Posisi terkini (GPS segar)':'GPS belum tersedia atau terlambat (>45 dtk)'}
         </p>
         {nextStop&&t.canOperate&&(
          <span className="text-xs font-semibold text-violet-800 dark:text-violet-200 flex items-center gap-1">
           <Navigation size={14}/> Titik berikut: {t.direction==='TO_HOME'?nextStop.dropoffPoint:nextStop.pickupPoint}
          </span>
         )}
        </div>
        {t.location&&(
         <>
          <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">Update: {new Date(t.location.at).toLocaleTimeString('id-ID')} · akurasi ±{Math.round(t.location.accuracy)} m</p>
          <div className="flex flex-wrap gap-2 items-center">
           <a className="text-violet-700 dark:text-violet-300 underline text-xs font-semibold" href={`https://www.openstreetmap.org/?mlat=${t.location.latitude}&mlon=${t.location.longitude}#map=16/${t.location.latitude}/${t.location.longitude}`} target="_blank" rel="noreferrer">Lihat posisi kendaraan di peta (OpenStreetMap)</a>
           <button type="button" className={moveUi.secondary} onClick={()=>setMapTrip(old=>old===t.id?null:t.id)}>{mapTrip===t.id?'Tutup peta':'Tampilkan peta di sini'}</button>
          </div>
          {mapTrip===t.id&&(
           <div className="space-y-1">
            <iframe title="Peta posisi kendaraan shuttle" className="w-full h-64 border border-slate-200 dark:border-slate-800 rounded-xl" loading="lazy" referrerPolicy="no-referrer" src={`https://www.openstreetmap.org/export/embed.html?bbox=${t.location.longitude-0.012},${t.location.latitude-0.009},${t.location.longitude+0.012},${t.location.latitude+0.009}&layer=mapnik&marker=${t.location.latitude},${t.location.longitude}`}/>
            <p className="text-xs text-slate-500">Peta dimuat dari OpenStreetMap setelah Anda memilih tampilkan.</p>
           </div>
          )}
         </>
        )}
        {t.canTrack&&(
         <div className="space-y-1.5 pt-1 border-t border-violet-200/70 dark:border-violet-900">
          <div className="flex flex-wrap gap-2 items-center">
           <button type="button" className={tracking===t.id?moveUi.secondary:moveUi.primary} onClick={()=>setTracking(old=>old===t.id?null:t.id)}>{tracking===t.id?'Hentikan GPS':'Aktifkan GPS kendaraan'}</button>
           <span className="text-xs font-mono text-slate-600 dark:text-slate-300 break-all">ID trip: {t.id}</span>
          </div>
          <p className="text-xs text-slate-500">Aktifkan sebelum berangkat; untuk pelacakan saat layar mati gunakan aplikasi native Android Edumora Move Tracker dengan ID trip di atas. Jangan operasikan ponsel saat mengemudi.</p>
          {gpsError&&tracking===t.id&&<p className="text-xs text-rose-700 font-semibold" role="alert">{gpsError}</p>}
         </div>
        )}
       </div>
      )}

      {t.incident&&(
       <div className={`rounded-xl p-3 text-sm flex flex-wrap items-center justify-between gap-2 ${t.incident.startsWith('[SOS]')?'bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200':'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-200'}`}>
        <span className="flex items-center gap-2 font-medium"><AlertTriangle size={16}/> {t.canOperate?t.incident:'Ada laporan kendala perjalanan. Hubungi sekolah untuk informasi.'}</span>
        {t.canOperate&&t.status==='ACTIVE'&&(data.admin||data.role==='SHUTTLE_DRIVER')&&(
         <button type="button" className={moveUi.secondary} disabled={busy} onClick={()=>void onTripAction(t,'RESOLVE_INCIDENT')}>Tandai Tertangani</button>
        )}
       </div>
      )}

      {t.canOperate&&t.status==='SCHEDULED'&&(data.admin||data.role==='SHUTTLE_DRIVER')&&(
       <form className="space-y-2 rounded-xl border border-slate-200 dark:border-slate-800 p-3" onSubmit={handleSubmit(fd=>onTripAction(t,'START',{verified:fd.get('check')==='on'}))}>
        <label className="flex gap-2 items-start text-sm"><input name="check" type="checkbox" required className="mt-1"/><span>Kendaraan, kelengkapan keselamatan dan daftar penumpang diperiksa.</span></label>
        <button className={moveUi.primary} disabled={busy}>Mulai perjalanan</button>
       </form>
      )}

      <div className="space-y-2">
       <p className="text-xs font-semibold text-slate-500">Manifest penumpang ({t.passengers.length} siswa)</p>
       {t.passengers.map(p=>(
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2" key={p.studentId}>
         <div className="flex justify-between items-center gap-2">
          <b className="text-sm">{p.name}</b>
          <span className={`text-xs font-semibold ${STATUS_TONE[p.status]||'text-slate-600'}`}>{STATUS_LABELS[p.status]||p.status}</span>
         </div>
         <p className="text-xs text-slate-500">{t.direction==='TO_SCHOOL'?`${p.pickupPoint} → Sekolah`:`Sekolah → ${p.dropoffPoint}`}</p>
         {typeof p.etaMinutes==='number'&&(
          <p className="text-xs font-semibold text-violet-700 dark:text-violet-300 tabular-nums">
           {p.etaSource==='TRAFFIC_AWARE'?'ETA lalu lintas':'Jarak garis lurus'} {((p.distanceMeters||0)/1000).toFixed(1)} km · ~{p.etaMinutes} menit {p.etaSource==='TRAFFIC_AWARE'?'(Google Routes)':'(estimasi sederhana)'}
          </p>
         )}
         {data.parent&&t.status==='SCHEDULED'&&p.status==='WAITING'&&(
          confirmKey===`skip:${t.id}:${p.studentId}`?(
           <div className="flex flex-wrap items-center gap-2 text-xs">
            <span>Konfirmasi anak tidak ikut perjalanan ini?</span>
            <button type="button" className={moveUi.danger} disabled={busy} onClick={()=>{setConfirmKey(null);void onTripAction(t,'SKIP',{studentId:p.studentId});}}>Ya, izin absen</button>
            <button type="button" className={moveUi.secondary} onClick={()=>setConfirmKey(null)}>Batal</button>
           </div>
          ):(
           <button type="button" className={moveUi.secondary} disabled={busy} onClick={()=>setConfirmKey(`skip:${t.id}:${p.studentId}`)}>Izin tidak ikut</button>
          )
         )}
         {t.canOperate&&t.status==='ACTIVE'&&['WAITING','BOARDED'].includes(p.status)&&(
          <form className="flex flex-wrap gap-2 items-end pt-1 border-t border-slate-100 dark:border-slate-800" onSubmit={handleSubmit(fd=>onTripAction(t,fdText(fd,'action'),{studentId:p.studentId,studentName:p.name,verified:fd.get('verify')==='on'}))}>
           <label className="flex gap-2 items-start text-xs w-full"><input type="checkbox" required name="verify" className="mt-0.5"/><span>Saya sudah memastikan kondisi siswa saat kendaraan berhenti.</span></label>
           <label className="block space-y-1 text-xs font-semibold flex-1 min-w-[140px]">
            <span>Status</span>
            <select name="action" className={moveUi.input}>
             <option value={p.status==='WAITING'?'BOARD':'DROP'}>{p.status==='WAITING'?'Naik':'Turun / serah terima'}</option>
             {p.status==='WAITING'&&<option value="ABSENT">Tidak hadir</option>}
            </select>
           </label>
           <button className={moveUi.primary} disabled={busy}>Konfirmasi</button>
          </form>
         )}
        </div>
       ))}
      </div>

      {t.canOperate&&t.status==='ACTIVE'&&(
       <div className="grid gap-3 md:grid-cols-2 border-t border-slate-100 dark:border-slate-800 pt-3">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
         <div className="flex items-center justify-between gap-2">
          <h4 className="font-sans text-sm font-bold flex items-center gap-1.5"><Wrench size={15}/> Pelaporan Kendala & Darurat</h4>
          {confirmKey===`sos:${t.id}`?(
           <div className="flex gap-1.5">
            <button type="button" className={moveUi.danger} disabled={busy} onClick={()=>{setConfirmKey(null);void onTripAction(t,'SOS',{incident:'Sinyal SOS darurat diaktifkan petugas armada.'});}}>Kirim SOS</button>
            <button type="button" className={moveUi.secondary} onClick={()=>setConfirmKey(null)}>Batal</button>
           </div>
          ):(
           <button type="button" className={moveUi.danger} disabled={busy} onClick={()=>setConfirmKey(`sos:${t.id}`)}><AlertOctagon size={15}/> SOS Darurat</button>
          )}
         </div>
         <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg overflow-x-auto">
          {([['INCIDENT','Kendala'],['BREAKDOWN','Mogok/Breakdown'],['DELAY','Terlambat'],['ROUTE_CHANGE','Alih Rute']] as const).map(([k,lbl])=>(
           <button key={k} type="button" onClick={()=>setIncidentMode(old=>({...old,[t.id]:k}))} className={`px-2 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${mode===k?'bg-white dark:bg-slate-900 text-violet-700 shadow-xs':'text-slate-600 dark:text-slate-300'}`}>{lbl}</button>
          ))}
         </div>
         <form className="space-y-2" onSubmit={handleSubmit(fd=>onTripAction(t,mode,{incident:fdText(fd,'incident'),replacementBus:fdText(fd,'replacement')||undefined,delayMinutes:fdText(fd,'delay')?Number(fdText(fd,'delay')):undefined}))}>
          <label className="block space-y-1 text-xs font-semibold">
           <span>{mode==='BREAKDOWN'?'Detail kerusakan kendaraan':mode==='DELAY'?'Alasan keterlambatan':mode==='ROUTE_CHANGE'?'Alasan pengalihan rute':'Lapor kendala'}</span>
           <input name="incident" required maxLength={350} className={moveUi.input}/>
          </label>
          {mode==='BREAKDOWN'&&<label className="block space-y-1 text-xs font-semibold"><span>Armada pengganti (opsional)</span><input name="replacement" maxLength={80} placeholder="Mis. Bus Cadangan B 9912 EDU" className={moveUi.input}/></label>}
          {mode==='DELAY'&&<label className="block space-y-1 text-xs font-semibold"><span>Perkiraan keterlambatan (menit)</span><input name="delay" type="number" min={1} max={180} defaultValue={15} className={moveUi.input}/></label>}
          <button className={moveUi.secondary} disabled={busy}>Kirim laporan</button>
         </form>
        </div>

        <form className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2.5 flex flex-col justify-between" onSubmit={handleSubmit(async fd=>{const r=await onTripAction(t,'END',{verified:fd.get('check')==='on'});if(r&&tracking===t.id)setTracking(()=>null);return r;})}>
         <div className="space-y-2">
          <h4 className="font-sans text-sm font-bold flex items-center gap-1.5"><CheckCircle2 size={15} className="text-emerald-600"/> Pemeriksaan Akhir Perjalanan</h4>
          <label className="flex gap-2 items-start text-sm"><input name="check" type="checkbox" required className="mt-1"/><span>Saya telah memeriksa kendaraan dan memastikan tidak ada siswa tertinggal.</span></label>
         </div>
         <button className={moveUi.primary} disabled={busy||t.passengers.some(p=>!['DROPPED_OFF','ABSENT'].includes(p.status))}>Akhiri perjalanan</button>
        </form>
       </div>
      )}

      {data.admin&&t.status==='SCHEDULED'&&(
       <div className="space-y-2.5 rounded-xl border border-slate-200 dark:border-slate-800 p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
         <h4 className="font-sans font-semibold text-sm">Optimasi urutan titik jemput (VRP)</h4>
         <button type="button" className={moveUi.secondary} disabled={busy} onClick={()=>void onOptimize(t.id,false)}>Hitung rekomendasi</button>
        </div>
        {optimization[t.id]&&(
         <div className="space-y-2 text-sm">
          <p className="tabular-nums">Jarak estimasi: <b>{(optimization[t.id].baselineMeters/1000).toFixed(1)} → {(optimization[t.id].optimizedMeters/1000).toFixed(1)} km</b>{optimization[t.id].estimatedMinutesSaved?` · hemat ±${optimization[t.id].estimatedMinutesSaved} menit`:''}. {optimization[t.id].missing.length?'Ada titik belum memiliki koordinat.':''}</p>
          {optimization[t.id].rationale?.length?<ul className="list-disc pl-5 text-xs text-slate-600 dark:text-slate-300 space-y-0.5">{optimization[t.id].rationale!.map((r,i)=><li key={i}>{r}</li>)}</ul>:null}
          <ol className="list-decimal pl-5 text-xs space-y-0.5">{optimization[t.id].ordered.map(id=><li key={id}>{t.passengers.find(p=>p.studentId===id)?.name}</li>)}</ol>
          {confirmKey===`opt:${t.id}`?(
           <div className="flex flex-wrap gap-2 items-center text-xs">
            <span>Terapkan urutan rekomendasi ini ke jadwal?</span>
            <button type="button" className={moveUi.primary} disabled={busy} onClick={()=>{setConfirmKey(null);void onOptimize(t.id,true);}}>Ya, terapkan</button>
            <button type="button" className={moveUi.secondary} onClick={()=>setConfirmKey(null)}>Batal</button>
           </div>
          ):(
           <button type="button" className={moveUi.primary} disabled={busy||!!optimization[t.id].missing.length} onClick={()=>setConfirmKey(`opt:${t.id}`)}>Terapkan urutan</button>
          )}
         </div>
        )}
       </div>
      )}

      {data.admin&&t.status==='SCHEDULED'&&(
       confirmKey===`cancelTrip:${t.id}`?(
        <div className="flex flex-wrap items-center gap-2 text-xs">
         <span className="text-rose-700 font-semibold flex items-center gap-1"><ShieldAlert size={14}/> Batalkan jadwal shuttle ini?</span>
         <button type="button" className={moveUi.danger} disabled={busy} onClick={()=>{setConfirmKey(null);void onTripAction(t,'CANCEL');}}>Ya, batalkan jadwal</button>
         <button type="button" className={moveUi.secondary} onClick={()=>setConfirmKey(null)}>Kembali</button>
        </div>
       ):(
        <button type="button" className={moveUi.secondary} disabled={busy} onClick={()=>setConfirmKey(`cancelTrip:${t.id}`)}>Batalkan jadwal</button>
       )
      )}
     </article>
    );
   })}
  </section>
 );
}

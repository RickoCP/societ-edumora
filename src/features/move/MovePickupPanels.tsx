import {useState} from 'react';
import {
 AlertTriangle,BusFront,Calendar,Car,CheckCircle2,ChevronRight,Clock,
 KeyRound,MapPin,Navigation,Printer,QrCode,RefreshCw,ShieldCheck,
 Sparkles,UserCheck,Users
} from 'lucide-react';
import {PickupCodeField,PickupQRCode} from './MoveQR.tsx';
import {fmtTime,moveStatusLabel,moveUi,type Overview,type SignageData} from './types.ts';

type ActFn=<T=unknown>(path:string,method?:'POST'|'PATCH'|'DELETE',body?:unknown,ok?:string)=>Promise<T|undefined>;

function statusTone(status:string){
 if(status==='COMPLETED')return 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300';
 if(status==='CALLED')return 'bg-violet-100 text-violet-800 dark:bg-violet-950/70 dark:text-violet-300';
 if(status==='ARRIVED')return 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300';
 if(status==='CANCELLED')return 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300';
 return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
}

export function PickupPanel({
 data,busy,act,pickupCodes,onCodeIssued,onOpenMap,onOpenShuttle
}:{
 data:Overview;busy:boolean;act:ActFn;
 pickupCodes:Record<string,string>;onCodeIssued:(id:string,code:string)=>void;
 onOpenMap?:()=>void;onOpenShuttle?:()=>void;
}){
 const [selected,setSelected]=useState<string[]>(data.students[0]?[data.students[0].id]:[]);
 const [queueFilter,setQueueFilter]=useState<'ALL'|'ACTIVE'|'COMPLETED'>('ALL');
 const [gpsBusy,setGpsBusy]=useState(false);

 const activeSlots=data.slots.filter(s=>s.active);
 const toggle=(id:string)=>setSelected(s=>s.includes(id)?s.filter(x=>x!==id):[...s,id]);

 const checkin=(id:string,useGps:boolean)=>{
  if(!useGps||!navigator.geolocation){
   void act(`pickups/${id}/arrival-request`,'POST',{},'Permintaan check-in dikirim; menunggu verifikasi petugas.');
   return;
  }
  setGpsBusy(true);
  navigator.geolocation.getCurrentPosition(
   pos=>{
    setGpsBusy(false);
    void act(`pickups/${id}/arrival-request`,'POST',{
     location:{latitude:pos.coords.latitude,longitude:pos.coords.longitude,accuracy:pos.coords.accuracy}
    },'Lokasi check-in geofence dikirim; menunggu verifikasi petugas.');
   },
   ()=>{
    setGpsBusy(false);
    void act(`pickups/${id}/arrival-request`,'POST',{},'GPS tidak tersedia; check-in manual dikirim.');
   },
   {enableHighAccuracy:true,timeout:8000,maximumAge:15000}
  );
 };

 const rotateCode=async(pickupId:string)=>{
  const res=await act<{code:string}>(`pickups/${pickupId}/code`,'POST',{},'Kode penjemputan baru diterbitkan (berlaku 15 menit).');
  if(res?.code)onCodeIssued(pickupId,res.code);
 };

 const visiblePickups=data.pickups.filter(p=>{
  if(queueFilter==='ACTIVE')return !['COMPLETED','CANCELLED'].includes(p.status);
  if(queueFilter==='COMPLETED')return p.status==='COMPLETED';
  return true;
 });

 const activePickupsNow=data.pickups.filter(p=>!['COMPLETED','CANCELLED'].includes(p.status));
 const topActive=activePickupsNow[0];

 const jumpToSection=(id:string)=>{
  setQueueFilter('ACTIVE');
  document.getElementById(id)?.scrollIntoView({behavior:'smooth',block:'start'});
 };

 return (
  <div className="space-y-3 sm:space-y-4">
   {/* Above-the-fold Active Pickup Quick Action Bar (<= 2 taps on Mobile 390px) */}
   <section
    aria-label="Aksi cepat jemputan aktif"
    className="rounded-2xl border border-violet-200/90 dark:border-violet-800/80 bg-gradient-to-r from-violet-50 via-white to-indigo-50/70 dark:from-violet-950/50 dark:via-slate-900 dark:to-indigo-950/40 p-3 sm:p-3.5 shadow-[0_6px_20px_-12px_rgba(91,33,182,0.28)]"
   >
    {topActive ? (
     <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <div className="min-w-0">
       <div className="flex flex-wrap items-center gap-1.5">
        <span className="inline-flex items-center rounded-md bg-violet-600 px-2 py-0.5 font-mono text-[10.5px] font-extrabold text-white tabular-nums">
         {topActive.queueCode}
        </span>
        <span className={`rounded-md px-2 py-0.5 text-[10.5px] font-bold ${statusTone(topActive.status)}`}>
         {moveStatusLabel[topActive.status]||topActive.status}
        </span>
        {activePickupsNow.length>1&&(
         <span className="text-[11px] font-semibold text-violet-700 dark:text-violet-300">
          +{activePickupsNow.length-1} antrean lain
         </span>
        )}
       </div>
       <p className="mt-1 text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
        {topActive.students.map(s=>s.name).join(', ')}
       </p>
       <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
        {topActive.collectorName?`${topActive.collectorName}${topActive.plate?` · ${topActive.plate}`:''}`:'Jemputan aktif hari ini'}
        {topActive.estimatedMinutes!==null?` · ~${topActive.estimatedMinutes} mnt`:''}
       </p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
       {data.parent&&topActive.status==='REQUESTED'&&!topActive.arrivalRequestedAt&&(
        <button
         type="button"
         disabled={busy||gpsBusy}
         onClick={()=>checkin(topActive.id,true)}
         className="min-h-[38px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5B2ED6] px-3 py-1.5 text-xs font-extrabold text-white shadow-xs hover:bg-[#4C22B8] disabled:opacity-50 cursor-pointer"
        >
         <Navigation size={13}/> Saya Sudah Tiba
        </button>
       )}
       {data.parent&&(
        <button
         type="button"
         disabled={busy}
         onClick={()=>void rotateCode(topActive.id)}
         className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-xl border border-violet-200 dark:border-violet-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-violet-800 dark:text-violet-200 hover:bg-violet-50 cursor-pointer"
        >
         <QrCode size={13}/> Kode QR
        </button>
       )}
       <button
        type="button"
        onClick={()=>jumpToSection('move-pickup-queue')}
        className="min-h-[38px] inline-flex items-center justify-center gap-1 rounded-xl border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-100 hover:bg-indigo-50 cursor-pointer"
       >
        Kelola Antrean <ChevronRight size={13}/>
       </button>
      </div>
     </div>
    ) : (
     <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0">
       <p className="text-xs font-extrabold text-slate-900 dark:text-white">Belum ada jemputan aktif hari ini</p>
       <p className="text-[11px] text-slate-600 dark:text-slate-300">Daftarkan jemputan mandiri atau pantau antrean gerbang secara langsung.</p>
      </div>
      <button
       type="button"
       onClick={()=>jumpToSection(data.parent?'move-pickup-form':'move-pickup-queue')}
       className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-[#5B2ED6] px-3.5 py-1.5 text-xs font-extrabold text-white cursor-pointer"
      >
       {data.parent?'Daftar Jemputan':'Lihat Antrean'} <ChevronRight size={13}/>
      </button>
     </div>
    )}
   </section>

   {/* Today's Real Shuttle Trips Preview (when available) */}
   {data.trips.length>0&&(
    <section className="space-y-2">
     <div className="flex items-center justify-between gap-2 px-0.5">
      <h2 className="font-sans text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">Armada Shuttle Hari Ini</h2>
      {onOpenShuttle&&(
       <button type="button" onClick={onOpenShuttle} className="text-xs font-bold text-violet-700 dark:text-violet-300 hover:underline inline-flex items-center gap-0.5 cursor-pointer">
        Lihat Semua <ChevronRight size={14}/>
       </button>
      )}
     </div>
     <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {data.trips.slice(0,2).map(t=>{
       const gpsAlert=t.status==='ACTIVE'&&(!t.location||!t.locationFresh);
       const onboard=t.passengers.filter(p=>p.status==='BOARDED').length;
       const nextEta=t.passengers.find(p=>p.etaMinutes!==null)?.etaMinutes;
       return (
        <button
         key={t.id}
         type="button"
         onClick={onOpenMap||onOpenShuttle}
         className="w-full min-w-0 max-w-full overflow-hidden text-left rounded-2xl border border-indigo-100/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-[0_4px_16px_-10px_rgba(79,70,229,0.12)] dark:shadow-none hover:border-violet-300 dark:hover:border-violet-700 transition-colors cursor-pointer"
        >
         <div className="flex items-start justify-between gap-2 min-w-0">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
           <div className="w-9 h-9 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
            <BusFront size={18}/>
           </div>
           <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{t.routeName||'Rute Shuttle'} · {t.busNumber||'Armada'}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
             {t.direction==='TO_SCHOOL'?'Antar ke sekolah':'Pulang sekolah'}{t.driverName?` · ${t.driverName}`:''}
            </p>
           </div>
          </div>
          <span className={`shrink-0 px-2 py-0.5 rounded-lg text-[11px] font-bold ${
           gpsAlert
            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
            : t.status==='ACTIVE'
             ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
             : 'bg-sky-50 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300'
          }`}>
           {gpsAlert?'GPS Terlambat':moveStatusLabel[t.status]||t.status}
          </span>
         </div>
         <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
          <span className="inline-flex items-center gap-1 min-w-0 truncate">
           <Clock size={12} className="shrink-0"/>
           <span className="truncate">{t.startedAt?`Mulai ${fmtTime(t.startedAt)}`:'Menunggu keberangkatan'}{nextEta!==undefined&&nextEta!==null?` · ETA ${nextEta} mnt`:''}</span>
          </span>
          <span className="font-semibold text-slate-700 dark:text-slate-300 shrink-0">{onboard}/{t.passengers.length} siswa</span>
         </div>
        </button>
       );
      })}
     </div>
    </section>
   )}

   {/* Parent Pickup Registration Form (Always Immediately Accessible) */}
   {data.parent&&(
    <form id="move-pickup-form" className={moveUi.card} onSubmit={async e=>{
     e.preventDefault();
     const form=e.currentTarget;
     const fd=new FormData(form);
     const relation=String(fd.get('relationship')||'').trim();
     const slotId=String(fd.get('slotId')||'').trim();
     const res=await act<{id:string;code:string;queueCode:string}>('pickups','POST',{
      studentIds:selected,
      collectorName:String(fd.get('person')||'').trim(),
      collectorRelation:relation||undefined,
      plate:String(fd.get('plate')||'').trim(),
      slotId:slotId||undefined,
      date:String(fd.get('date')||data.today)
     },'Penjemputan terdaftar. Kode verifikasi sekali pakai siap digunakan.');
     if(res?.id&&res.code){
      onCodeIssued(res.id,res.code);
      form.reset();
     }
    }}>
     <div>
      <h2 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">Buat penjemputan</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Daftarkan penjemputan mandiri (mendukung beberapa anak dalam satu kendaraan) &amp; delegasi berwenang.</p>
     </div>

     <fieldset className="space-y-2">
      <legend className="text-xs font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
       <Users size={14} className="text-violet-700 dark:text-violet-400"/> Pilih siswa
      </legend>
      {data.students.length===0?(
       <p className="text-xs text-slate-500 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-3">Tidak ada data siswa tertaut pada akun ini.</p>
      ):(
       <div className="grid sm:grid-cols-2 gap-2">
        {data.students.map(s=>{
         const isChecked=selected.includes(s.id);
         return (
          <label
           key={s.id}
           className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 min-h-[46px] text-sm cursor-pointer transition-colors ${
            isChecked
             ? 'border-violet-500 bg-violet-50/70 dark:bg-violet-950/40 text-violet-950 dark:text-white font-semibold'
             : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
           }`}
          >
           <input
            type="checkbox"
            checked={isChecked}
            onChange={()=>toggle(s.id)}
            className="w-4 h-4 accent-violet-700 rounded cursor-pointer shrink-0"
           />
           <span className="truncate">{s.name}</span>
          </label>
         );
        })}
       </div>
      )}
     </fieldset>

     <div className="grid sm:grid-cols-2 gap-3">
      <label className={moveUi.label}>
       <span className="inline-flex items-center gap-1.5"><UserCheck size={14} className="text-violet-700 dark:text-violet-400"/> Nama penjemput sesuai identitas</span>
       <input name="person" required maxLength={120} placeholder="Nama lengkap sesuai KTP/SIM" className={moveUi.input}/>
      </label>
      <label className={moveUi.label}>
       <span className="inline-flex items-center gap-1.5"><Car size={14} className="text-violet-700 dark:text-violet-400"/> Nomor polisi</span>
       <input name="plate" required maxLength={24} placeholder="B 1234 ABC" className={`${moveUi.input} uppercase font-mono tracking-wider`}/>
      </label>
     </div>

     <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      <label className={moveUi.label}>
       <span>Hubungan / delegasi</span>
       <select name="relationship" className={moveUi.input} defaultValue="">
        <option value="">Orang Tua / Wali</option>
        <option value="Anggota Keluarga">Delegasi · Anggota Keluarga</option>
        <option value="Pengemudi Keluarga">Delegasi · Pengemudi Keluarga</option>
        <option value="Penjemput Berwenang">Delegasi · Penjemput Berwenang</option>
       </select>
      </label>
      <label className={moveUi.label}>
       <span className="inline-flex items-center gap-1.5"><Calendar size={14} className="text-violet-700 dark:text-violet-400"/> Tanggal</span>
       <input name="date" type="date" defaultValue={data.today} className={moveUi.input}/>
      </label>
      <label className={moveUi.label}>
       <span className="inline-flex items-center gap-1.5"><Clock size={14} className="text-violet-700 dark:text-violet-400"/> Slot penjemputan</span>
       <select name="slotId" className={moveUi.input} defaultValue={activeSlots[0]?.id||''} required={activeSlots.length>0}>
        {activeSlots.length===0&&<option value="">Tanpa slot khusus</option>}
        {activeSlots.map(s=><option key={s.id} value={s.id}>{s.label} ({s.start}–{s.end})</option>)}
       </select>
      </label>
     </div>

     <div className="rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/70 px-3 py-2.5 text-xs text-indigo-950 dark:text-indigo-200 flex items-start gap-2">
      <ShieldCheck size={15} className="text-violet-700 dark:text-violet-400 shrink-0 mt-0.5"/>
      <span>Petugas sekolah wajib memverifikasi identitas penjemput, nomor polisi kendaraan, dan kode sekali pakai sebelum serah terima anak. Status tagihan tidak menghalangi penjemputan.</span>
     </div>

     <button type="submit" disabled={busy||selected.length===0} className={`${moveUi.primary} w-full sm:w-auto`}>
      Daftarkan penjemputan
     </button>
    </form>
   )}

   {/* Zone Occupancy Strip */}
   {data.zones.length>0&&(
    <section className={moveUi.card}>
     <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-sans text-sm sm:text-base font-bold text-slate-900 dark:text-white">Kapasitas Zona Penjemputan</h2>
      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
       {data.recommendedZoneName?`Rekomendasi: ${data.recommendedZoneName}`:`${data.zones.length} zona`}
      </span>
     </div>
     <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
      {data.zones.map(z=>{
       const pct=Math.min(100,Math.round((z.occupied/Math.max(1,z.capacity))*100));
       const full=z.occupied>=z.capacity;
       const recommended=data.recommendedZoneId===z.id;
       return (
        <div key={z.id} className={`rounded-2xl border p-3 space-y-1.5 ${recommended?'border-violet-300 dark:border-violet-700 bg-violet-50/50 dark:bg-violet-950/25':'border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60'}`}>
         <div className="flex items-center justify-between gap-1">
          <p className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">{z.name}</p>
          <span className={`text-[10.5px] font-bold ${full?'text-rose-600 dark:text-rose-400':'text-emerald-700 dark:text-emerald-400'}`}>
           {full?'Penuh':'Tersedia'}
          </span>
         </div>
         <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
          <div className={`h-full rounded-full ${full?'bg-rose-500':'bg-violet-600'}`} style={{width:`${pct}%`}}/>
         </div>
         <p className="text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-400">{z.occupied}/{z.capacity} mobil</p>
        </div>
       );
      })}
     </div>
    </section>
   )}

   {/* Queue & Handover Operations List */}
   <section id="move-pickup-queue" className="space-y-3 scroll-mt-16">
    <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
     <div>
      <h2 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">Antrean &amp; Serah Terima Penjemputan</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400">
       {data.pickups.length} catatan · {data.pickups.filter(p=>!['COMPLETED','CANCELLED'].includes(p.status)).length} aktif hari ini
      </p>
     </div>
     {data.pickups.length>0&&(
      <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
       {([['ALL','Semua'],['ACTIVE','Aktif'],['COMPLETED','Selesai']] as const).map(([key,label])=>(
        <button
         key={key}
         type="button"
         onClick={()=>setQueueFilter(key)}
         className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
          queueFilter===key
           ? 'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-2xs'
           : 'text-slate-600 dark:text-slate-300'
         }`}
        >
         {label}
        </button>
       ))}
      </div>
     )}
    </div>

    {visiblePickups.length===0&&(
     <div className={`${moveUi.card} text-center py-8`}>
      <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Belum ada permintaan penjemputan pada tampilan ini.</p>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Permintaan baru yang didaftarkan wali murid akan tampil secara otomatis di sini.</p>
     </div>
    )}

    {visiblePickups.map(p=>{
     const zoneName=data.zones.find(z=>z.id===p.zoneId)?.name;
     const slot=data.slots.find(s=>s.id===p.slotId);
     const activeCode=pickupCodes[p.id];
     const allReady=p.students.length>0&&p.students.every(s=>s.ready);
     return (
      <article key={p.id} className={moveUi.card}>
       {/* Card Top Row */}
       <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
         <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs font-extrabold text-violet-700 dark:text-violet-300 tabular-nums">{p.queueCode}</span>
          <h3 className="font-sans text-sm sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
           {p.students.map(s=>s.name).join(', ')}
          </h3>
         </div>
         {p.collectorName&&p.plate&&(
          <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200">
           Penjemput: {p.collectorName} · {p.plate}
          </p>
         )}
         <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span>{p.date}</span>
          {p.isDelegate&&<span>· Delegasi</span>}
          {slot&&<span>· {slot.label} ({slot.start}–{slot.end})</span>}
          {p.position!==null&&<span>· Posisi #{p.position}</span>}
          {p.estimatedMinutes!==null&&<span>· Estimasi ~{p.estimatedMinutes} mnt</span>}
          {zoneName&&<span className="font-semibold text-violet-700 dark:text-violet-300">· Zona {zoneName}</span>}
         </div>
        </div>
        <span className={`px-2.5 py-1 rounded-xl text-xs font-bold shrink-0 ${statusTone(p.status)}`}>
         {moveStatusLabel[p.status]||p.status}
        </span>
       </div>

       {/* Guardian Check-in Alert */}
       {p.arrivalRequestedAt&&p.status==='REQUESTED'&&(
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-3 py-2 text-xs font-medium text-amber-900 dark:text-amber-200 flex items-center gap-2">
         <AlertTriangle size={14} className="shrink-0 text-amber-600 dark:text-amber-400"/>
         <span>Wali telah mengirim permintaan check-in; menunggu konfirmasi petugas.</span>
        </div>
       )}

       {/* Student Readiness Rows */}
       <div className="space-y-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
        {p.students.map(s=>(
         <div key={s.id} className="flex flex-wrap items-center justify-between gap-2 text-xs py-1">
          <span className="text-slate-800 dark:text-slate-200">
           <b>{s.name}</b> · <span className={`font-semibold ${s.ready?'text-emerald-700 dark:text-emerald-400':'text-slate-500 dark:text-slate-400'}`}>{s.ready?'Siap':'Menunggu persiapan'}</span>
          </span>
          {(data.teacher||data.operator)&&!s.ready&&!['CALLED','COMPLETED','CANCELLED'].includes(p.status)&&(
           <button
            type="button"
            disabled={busy}
            className="min-h-[36px] px-3 py-1 rounded-xl border border-indigo-200 dark:border-slate-700 bg-indigo-50/70 dark:bg-slate-800 text-xs font-bold text-violet-800 dark:text-violet-300 hover:bg-indigo-100 cursor-pointer"
            onClick={()=>void act(`pickups/${p.id}/action`,'POST',{action:'READY',studentId:s.id},`${s.name} ditandai siap.`)}
           >
            Tandai siap
           </button>
          )}
         </div>
        ))}
       </div>

       {/* Single-Use Verification Code & QR */}
       {p.canManage&&!['COMPLETED','CANCELLED'].includes(p.status)&&(
        activeCode?(
         <div className="rounded-2xl border border-violet-200/90 dark:border-violet-900/70 bg-violet-50/60 dark:bg-violet-950/30 p-3.5 space-y-2.5 text-center">
          <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-violet-900 dark:text-violet-200">
           <QrCode size={15}/> Kode verifikasi sekali pakai (berlaku 15 menit)
          </div>
          <p className="font-mono text-lg sm:text-xl font-extrabold tracking-widest text-violet-950 dark:text-white select-all">
           {activeCode}
          </p>
          <PickupQRCode id={p.id} code={activeCode}/>
          <div className="flex justify-center">
           <button type="button" disabled={busy} className={moveUi.secondary} onClick={()=>void rotateCode(p.id)}>
            <RefreshCw size={13}/> Terbitkan kode baru
           </button>
          </div>
         </div>
        ):(
         <div>
          <button type="button" disabled={busy} className={moveUi.secondary} onClick={()=>void rotateCode(p.id)}>
           <QrCode size={14}/> Tampilkan / buat kode QR baru
          </button>
         </div>
        )
       )}

       {/* Action Buttons Row */}
       <div className="flex flex-wrap gap-2">
        {p.canManage&&p.status==='REQUESTED'&&p.date===data.today&&(
         <>
          {data.geofenceEnabled&&(
           <button type="button" disabled={busy||gpsBusy} className={moveUi.primary} onClick={()=>checkin(p.id,true)}>
            <Navigation size={15}/> {gpsBusy?'Mengambil GPS...':'Check-in dengan GPS'}
           </button>
          )}
          <button type="button" disabled={busy||gpsBusy} className={data.geofenceEnabled?moveUi.secondary:moveUi.primary} onClick={()=>checkin(p.id,false)}>
           <MapPin size={15}/> Saya sudah tiba
          </button>
         </>
        )}
        {data.operator&&p.status==='REQUESTED'&&p.date===data.today&&(
         <button type="button" disabled={busy} className={moveUi.primary} onClick={()=>void act(`pickups/${p.id}/action`,'POST',{action:'ARRIVE'},'Kendaraan masuk antrean penjemputan.')}>
          Konfirmasi mobil tiba
         </button>
        )}
        {(p.canManage&&p.status!=='CALLED'||data.operator)&&!['COMPLETED','CANCELLED'].includes(p.status)&&(
         <button type="button" disabled={busy} className={moveUi.secondary} onClick={()=>void act(`pickups/${p.id}/action`,'POST',{action:'CANCEL'},'Permintaan penjemputan dibatalkan.')}>
          Batalkan
         </button>
        )}
        {p.status==='COMPLETED'&&(
         <button type="button" className={moveUi.secondary} onClick={()=>window.print()}>
          <Printer size={15}/> Cetak / PDF
         </button>
        )}
       </div>

       {/* Operator Call to Zone */}
       {data.operator&&p.status==='ARRIVED'&&allReady&&(
        <form className="flex flex-wrap gap-2 items-end pt-2 border-t border-slate-100 dark:border-slate-800" onSubmit={e=>{
         e.preventDefault();
         const fd=new FormData(e.currentTarget);
         void act(`pickups/${p.id}/action`,'POST',{action:'CALL',zoneId:fd.get('zoneId')},'Penjemput dipanggil ke zona.');
        }}>
         <label className={`${moveUi.label} flex-1 min-w-[180px]`}>
          <span>Zona tersedia</span>
          <select name="zoneId" className={moveUi.input} defaultValue={data.recommendedZoneId||data.zones.find(z=>z.active&&z.occupied<z.capacity)?.id||''} required>
           {data.zones.filter(z=>z.active&&z.occupied<z.capacity).map(z=><option key={z.id} value={z.id}>{z.name}</option>)}
          </select>
         </label>
         <button type="submit" disabled={busy} className={moveUi.primary}>Panggil ke zona</button>
        </form>
       )}

       {/* Operator Verified Handover Form */}
       {data.operator&&p.status==='CALLED'&&(
        <form className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800 rounded-2xl bg-slate-50/70 dark:bg-slate-950/60 p-3.5" onSubmit={e=>{
         e.preventDefault();
         const fd=new FormData(e.currentTarget);
         void act(`pickups/${p.id}/action`,'POST',{
          action:'COMPLETE',
          code:String(fd.get('code')||'').trim(),
          identityVerified:fd.get('identityVerified')==='on',
          handoverNote:String(fd.get('notes')||'').trim()||undefined
         },'Serah terima selesai dan tercatat di audit trail.');
        }}>
         <PickupCodeField id={p.id}/>
         <label className="flex items-start gap-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer">
          <input type="checkbox" name="identityVerified" required className="mt-0.5 w-4 h-4 accent-violet-700 shrink-0"/>
          <span>Identitas, kendaraan berhenti dan serah terima telah diverifikasi fisik.</span>
         </label>
         <label className={moveUi.label}>
          <span>Catatan serah terima (opsional)</span>
          <input name="notes" maxLength={240} placeholder="Catatan verifikasi fisik atau gerbang" className={moveUi.input}/>
         </label>
         <button type="submit" disabled={busy} className={`${moveUi.primary} w-full sm:w-auto`}>
          <CheckCircle2 size={15}/> Selesaikan serah terima
         </button>
        </form>
       )}
      </article>
     );
    })}
   </section>
  </div>
 );
}

export function SignagePanel({signage,onReload}:{signage:SignageData|null;onReload:()=>void}){
 return (
  <section className={`${moveUi.card} bg-slate-950 text-white border-slate-800`}>
   <div className="flex flex-wrap items-center justify-between gap-2">
    <div>
     <h2 className="font-sans text-lg sm:text-xl font-extrabold text-white">Layar Digital Signage Antrean</h2>
     <p className="text-xs text-slate-300 mt-0.5">
      Privasi terjaga: hanya menampilkan nomor antrean, plat tersamar, dan zona panggilan (tanpa nama anak/wali).
     </p>
    </div>
    <button type="button" className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer" onClick={onReload}>
     <RefreshCw size={14}/> Perbarui Layar
    </button>
   </div>
   {signage?.zones&&signage.zones.length>0&&(
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
     {signage.zones.map(z=>(
      <div key={z.id} className="rounded-xl bg-white/5 border border-white/10 p-2.5 text-xs tabular-nums">
       <p className="font-bold text-violet-200 truncate">{z.name}</p>
       <p className="text-slate-300 mt-0.5">{z.occupied}/{z.capacity} kendaraan</p>
      </div>
     ))}
    </div>
   )}
   <div className="space-y-2">
    <p className="text-xs font-bold text-amber-300">Dipanggil ke Zona ({signage?.called.length||0})</p>
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
     {(signage?.called||[]).map(item=>(
      <div key={item.id} className="rounded-2xl p-4 border bg-violet-600/30 border-violet-400">
       <p className="text-3xl font-extrabold font-mono text-amber-300 tabular-nums">{item.queueCode}</p>
       <p className="text-base font-bold text-white mt-2">Menuju {item.zoneName}</p>
       <p className="text-xs text-slate-200 font-mono mt-1">{item.maskedPlate} · {fmtTime(item.calledAt)}</p>
      </div>
     ))}
     {(!signage||signage.called.length===0)&&<p className="text-xs text-slate-400">Belum ada kendaraan yang sedang dipanggil ke zona.</p>}
    </div>
   </div>
   {signage&&signage.waiting.length>0&&(
    <div className="space-y-2 pt-2 border-t border-white/10">
     <p className="text-xs font-bold text-slate-300">Menunggu di Antrean ({signage.waiting.length})</p>
     <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {signage.waiting.map(item=>(
       <div key={item.id} className="rounded-xl bg-white/5 border border-white/10 p-3 text-xs tabular-nums">
        <p className="font-mono text-base font-bold text-white">{item.queueCode}</p>
        <p className="text-slate-300 font-mono">{item.maskedPlate}</p>
        <p className="text-[11px] text-slate-400 mt-0.5">Urutan #{item.position} · {item.allReady?'Siswa siap':'Menyiapkan'}</p>
       </div>
      ))}
     </div>
    </div>
   )}
  </section>
 );
}

export function SettingsPanel({data,busy,act}:{data:Overview;busy:boolean;act:ActFn}){
 return (
  <div className="grid lg:grid-cols-2 gap-4">
   <form className={moveUi.card} onSubmit={e=>{
    e.preventDefault();
    const fd=new FormData(e.currentTarget);
    void act('zones','POST',{name:fd.get('name'),capacity:Number(fd.get('capacity')),active:true},'Zona ditambahkan.');
    e.currentTarget.reset();
   }}>
    <h2 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">Zona Penjemputan</h2>
    <div className="grid sm:grid-cols-2 gap-3">
     <label className={moveUi.label}><span>Nama zona</span><input name="name" required maxLength={80} placeholder="Gerbang A" className={moveUi.input}/></label>
     <label className={moveUi.label}><span>Kapasitas mobil</span><input name="capacity" type="number" min={1} max={30} defaultValue={4} required className={moveUi.input}/></label>
    </div>
    <button type="submit" disabled={busy} className={moveUi.primary}>Tambah zona</button>
    <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
     {data.zones.map(z=><p key={z.id} className="text-xs font-medium text-slate-700 dark:text-slate-300">{z.name} · {z.capacity} mobil</p>)}
    </div>
   </form>

   <form className={moveUi.card} onSubmit={e=>{
    e.preventDefault();
    const fd=new FormData(e.currentTarget);
    void act('slots','POST',{label:fd.get('label'),start:fd.get('start'),end:fd.get('end'),capacity:Number(fd.get('capacity')),active:true},'Slot ditambahkan.');
    e.currentTarget.reset();
   }}>
    <h2 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">Slot Jadwal Penjemputan</h2>
    <label className={moveUi.label}><span>Nama slot</span><input name="label" required maxLength={80} placeholder="Gelombang 1 (Kelas 1-3)" className={moveUi.input}/></label>
    <div className="grid grid-cols-3 gap-2">
     <label className={moveUi.label}><span>Mulai</span><input name="start" defaultValue="14:00" required className={moveUi.input}/></label>
     <label className={moveUi.label}><span>Selesai</span><input name="end" defaultValue="14:30" required className={moveUi.input}/></label>
     <label className={moveUi.label}><span>Kapasitas</span><input name="capacity" type="number" min={1} max={500} defaultValue={25} required className={moveUi.input}/></label>
    </div>
    <button type="submit" disabled={busy} className={moveUi.primary}>Tambah slot</button>
    <div className="space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
     {data.slots.map(s=><p key={s.id} className="text-xs text-slate-600 dark:text-slate-300 tabular-nums">{s.label} · {s.start}–{s.end} ({s.bookedToday}/{s.capacity} mobil)</p>)}
    </div>
   </form>

   <form className={moveUi.card} onSubmit={e=>{
    e.preventDefault();
    const fd=new FormData(e.currentTarget);
    void act('settings','POST',{
     schoolLocation:{latitude:Number(fd.get('lat')),longitude:Number(fd.get('lng'))},
     radiusMeters:Number(fd.get('radiusMeters')),
     averageSpeedKmh:Number(fd.get('averageSpeedKmh')),
     trafficEnabled:fd.get('trafficEnabled')==='on'
    },'Pengaturan geofence & estimasi lalu lintas disimpan.');
   }}>
    <h2 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">Geofence Sekolah &amp; Estimasi ETA</h2>
    <div className="grid grid-cols-2 gap-2.5">
     <label className={moveUi.label}><span>Latitude sekolah</span><input name="lat" type="number" step="any" required defaultValue={data.settings?.schoolLocation?.latitude??-6.2088} className={moveUi.input}/></label>
     <label className={moveUi.label}><span>Longitude sekolah</span><input name="lng" type="number" step="any" required defaultValue={data.settings?.schoolLocation?.longitude??106.8456} className={moveUi.input}/></label>
     <label className={moveUi.label}><span>Radius geofence (m)</span><input name="radiusMeters" type="number" min={50} max={1500} defaultValue={data.settings?.radiusMeters??250} required className={moveUi.input}/></label>
     <label className={moveUi.label}><span>Kecepatan rata-rata (km/jam)</span><input name="averageSpeedKmh" type="number" min={5} max={60} defaultValue={data.settings?.averageSpeedKmh??22} required className={moveUi.input}/></label>
    </div>
    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
     <input type="checkbox" name="trafficEnabled" defaultChecked={!!data.settings?.trafficEnabled} className="w-4 h-4 accent-violet-700"/>
     <span>Aktifkan ETA lalu lintas aktual (Google Routes API: {data.trafficProviderConfigured?'terkonfigurasi':'belum terkonfigurasi'})</span>
    </label>
    <button type="submit" disabled={busy} className={moveUi.primary}><KeyRound size={15}/> Simpan pengaturan</button>
   </form>

   <form className={moveUi.card} onSubmit={e=>{
    e.preventDefault();
    const fd=new FormData(e.currentTarget);
    void act('routes','POST',{
     routeName:fd.get('routeName'),
     busNumber:fd.get('busNumber'),
     driverName:fd.get('driverName'),
     driverPhone:fd.get('driverPhone')||'-',
     capacity:Number(fd.get('capacity'))
    },'Rute shuttle ditambahkan.');
    e.currentTarget.reset();
   }}>
    <h2 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2"><Sparkles size={17} className="text-violet-700"/> Tambah Armada &amp; Rute Shuttle</h2>
    <div className="grid sm:grid-cols-2 gap-2.5">
     <label className={moveUi.label}><span>Nama rute</span><input name="routeName" required maxLength={100} placeholder="Rute Selatan" className={moveUi.input}/></label>
     <label className={moveUi.label}><span>Nomor kendaraan / plat</span><input name="busNumber" required maxLength={30} placeholder="B 7012 EDU" className={moveUi.input}/></label>
     <label className={moveUi.label}><span>Nama pengemudi</span><input name="driverName" required maxLength={100} className={moveUi.input}/></label>
     <label className={moveUi.label}><span>Kontak pengemudi</span><input name="driverPhone" maxLength={35} placeholder="0812-xxxx-xxxx" className={moveUi.input}/></label>
     <label className={moveUi.label}><span>Kapasitas kursi</span><input name="capacity" type="number" min={1} max={100} defaultValue={16} required className={moveUi.input}/></label>
    </div>
    <button type="submit" disabled={busy} className={moveUi.primary}>Simpan armada &amp; rute</button>
   </form>
  </div>
 );
}

import {useCallback,useEffect,useState,type FormEvent} from 'react';
import {CarFront,CheckCircle2,Clock,MapPin,QrCode,Search,ShieldCheck,Tv,UserCheck} from 'lucide-react';
import {schoolRequest} from '../../services/apiClient.ts';
import {PickupQRCode,PickupCodeField} from './MoveQR.tsx';
import {moveUi,STATUS_LABELS,STATUS_TONE,type Overview,type Pickup} from './types.ts';

const fdText=(fd:FormData,k:string)=>String(fd.get(k)||'').trim();

type SignageData={
 date:string;generatedAt:string;
 called:{id:string;queueCode:string;maskedPlate:string;zoneName:string;calledAt?:string}[];
 waiting:{id:string;queueCode:string;maskedPlate:string;position:number;allReady:boolean}[];
 zones:{id:string;name:string;capacity:number;occupied:number;active:boolean}[];
 recommendedZone:{id:string;name:string}|null;
};

export function DigitalSignageView({token,schoolId}:{token:string;schoolId:string}){
 const [signage,setSignage]=useState<SignageData|null>(null);
 const [err,setErr]=useState('');
 const [fullscreen,setFullscreen]=useState(false);

 const load=useCallback(async()=>{
  try{setSignage(await schoolRequest<SignageData>(token,schoolId,'transport/move/signage'));setErr('');}
  catch(e){setErr(e instanceof Error?e.message:'Gagal memuat papan antrean.');}
 },[token,schoolId]);

 useEffect(()=>{void load();const t=window.setInterval(()=>{if(document.visibilityState==='visible')void load();},5000);return()=>window.clearInterval(t);},[load]);

 return (
  <section className={`${moveUi.card} ${fullscreen?'fixed inset-0 z-50 rounded-none overflow-y-auto bg-slate-950 text-white border-0 p-6':''}`}>
   <div className="flex flex-wrap items-center justify-between gap-2">
    <div>
     <h2 className="font-sans text-lg font-bold flex items-center gap-2"><Tv size={20} className="text-violet-600"/> Papan Digital Antrean Gerbang</h2>
     <p className={`text-xs ${fullscreen?'text-slate-300':'text-slate-500'}`}>Tampilan layar publik bebas identitas siswa (hanya nomor antrean, zona, dan pelat tersamar).</p>
    </div>
    <button type="button" className={moveUi.secondary} onClick={()=>setFullscreen(f=>!f)}>{fullscreen?'Keluar Layar Penuh':'Mode Layar Penuh'}</button>
   </div>
   {err&&<p className="text-sm text-rose-600" role="alert">{err}</p>}
   {!signage?<div className="h-32 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse"/>:(
    <div className="grid gap-4 lg:grid-cols-3">
     <div className="lg:col-span-2 space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-violet-600 dark:text-violet-300">
       <span>Sedang Dipanggil ke Zona</span>
       <span className="tabular-nums">{signage.called.length} kendaraan</span>
      </div>
      {!signage.called.length?(
       <div className={`rounded-xl border border-dashed p-6 text-center text-sm ${fullscreen?'border-slate-700 text-slate-400':'border-slate-300 text-slate-500'}`}>Belum ada panggilan antrean aktif.</div>
      ):(
       <div className="grid sm:grid-cols-2 gap-3">
        {signage.called.map(c=>(
         <div key={c.id} className={`rounded-2xl border p-4 ${fullscreen?'border-violet-500/50 bg-violet-950/60':'border-violet-200 dark:border-violet-900 bg-violet-50/70 dark:bg-violet-950/40'}`}>
          <div className="flex items-baseline justify-between">
           <span className="font-mono tabular-nums text-3xl font-bold text-violet-700 dark:text-violet-200">{c.queueCode}</span>
           <span className="text-sm font-bold">{c.zoneName}</span>
          </div>
          <p className="mt-2 font-mono text-sm tracking-wider opacity-80">{c.maskedPlate}</p>
         </div>
        ))}
       </div>
      )}
     </div>
     <div className="space-y-3">
      <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
       <span>Antrean Berikutnya</span>
       <span className="tabular-nums">{signage.waiting.length} menunggu</span>
      </div>
      <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800">
       {!signage.waiting.length&&<p className="p-3 text-sm text-slate-500">Tidak ada antrean menunggu.</p>}
       {signage.waiting.slice(0,8).map(w=>(
        <div key={w.id} className="flex items-center justify-between px-3 py-2.5 text-sm">
         <div className="flex items-center gap-2.5">
          <span className="font-mono tabular-nums font-bold">#{w.position}</span>
          <span className="font-mono font-semibold text-violet-700 dark:text-violet-300">{w.queueCode}</span>
          <span className="text-xs opacity-75">{w.maskedPlate}</span>
         </div>
         <span className={`text-xs font-semibold ${w.allReady?'text-emerald-600':'text-amber-600'}`}>{w.allReady?'Siap dipanggil':'Menyiapkan'}</span>
        </div>
       ))}
      </div>
      <div className="space-y-1.5 pt-1">
       <p className="text-xs font-semibold text-slate-500">Okupansi Parkir {signage.recommendedZone?`· Rekomendasi: ${signage.recommendedZone.name}`:''}</p>
       {signage.zones.filter(z=>z.active).map(z=>(
        <div key={z.id} className="text-xs space-y-1">
         <div className="flex justify-between tabular-nums"><span>{z.name}</span><b>{z.occupied}/{z.capacity}</b></div>
         <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden"><div className="h-full bg-violet-600" style={{width:Math.min(100,(z.occupied/z.capacity)*100)+'%'}}/></div>
        </div>
       ))}
      </div>
     </div>
    </div>
   )}
  </section>
 );
}

export function QrScannerView({data,busy,onComplete}:{data:Overview;busy:boolean;onComplete:(p:Pickup,code:string,verified:boolean,note?:string)=>Promise<any>}){
 const calledPickups=data.pickups.filter(p=>p.status==='CALLED'&&p.date===data.today);
 const [selectedId,setSelectedId]=useState<string>(calledPickups[0]?.id||'');
 useEffect(()=>{if(!calledPickups.some(p=>p.id===selectedId))setSelectedId(calledPickups[0]?.id||'');},[calledPickups,selectedId]);
 const active=calledPickups.find(p=>p.id===selectedId)||null;

 return (
  <section className={moveUi.card}>
   <div>
    <h2 className="font-sans text-lg font-bold flex items-center gap-2"><QrCode size={20} className="text-violet-700"/> Pemindai QR & Verifikasi Serah Terima</h2>
    <p className="text-sm text-slate-500">Pindai QR sekali pakai milik penjemput atau masukkan kode manual. Petugas wajib memeriksa identitas fisik penjemput sebelum melepas anak.</p>
   </div>
   {!calledPickups.length?(
    <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-sm text-slate-500">
     Belum ada kendaraan pada status <b>Menuju zona</b> hari ini. Panggil antrean ke zona terlebih dahulu di tab <b>Jemput anak</b>.
    </div>
   ):(
    <div className="grid gap-4 lg:grid-cols-2">
     <div className="space-y-2">
      <p className="text-xs font-semibold text-slate-500">Pilih kendaraan di zona ({calledPickups.length})</p>
      {calledPickups.map(p=>(
       <button key={p.id} type="button" onClick={()=>setSelectedId(p.id)} className={`w-full text-left rounded-xl border p-3 transition-colors ${p.id===selectedId?'border-violet-600 bg-violet-50/70 dark:bg-violet-950/40':'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/50'}`}>
        <div className="flex items-center justify-between text-sm font-semibold">
         <span>{p.queueCode||p.id.slice(0,6).toUpperCase()} · {p.students.map(s=>s.name).join(', ')}</span>
         <span className="text-xs text-violet-700 dark:text-violet-300">{data.zones.find(z=>z.id===p.zoneId)?.name}</span>
        </div>
        <p className="text-xs text-slate-500 mt-1">{p.collectorName} · {p.plate}</p>
       </button>
      ))}
     </div>
     {active&&(
      <form className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3" onSubmit={async e=>{e.preventDefault();const fd=new FormData(e.currentTarget);const ok=await onComplete(active,fdText(fd,'code'),fd.get('verified')==='on',fdText(fd,'note')||undefined);if(ok)e.currentTarget.reset();}}>
       <div className="text-sm">
        <p className="font-semibold">{active.students.map(s=>s.name).join(', ')}</p>
        <p className="text-xs text-slate-500">Penjemput terdaftar: {active.collectorName} · {active.plate}</p>
       </div>
       <PickupCodeField id={active.id}/>
       <label className="block text-xs font-semibold space-y-1">
        <span>Catatan bukti serah terima (opsional)</span>
        <input name="note" maxLength={240} placeholder="Mis. KTP sesuai, anak naik di sisi kiri" className={moveUi.input}/>
       </label>
       <label className="flex gap-2 items-start text-sm">
        <input type="checkbox" name="verified" required className="mt-1"/>
        <span>Identitas, kendaraan berhenti dan serah terima telah diverifikasi fisik.</span>
       </label>
       <button className={moveUi.primary+' w-full'} disabled={busy}><ShieldCheck size={16}/> Konfirmasi Serah Terima</button>
      </form>
     )}
    </div>
   )}
  </section>
 );
}

export function PickupPanels({
 data,busy,codes,selected,setSelected,onCreate,onRotate,onArrival,onAction,onOpenDetail
}:{
 data:Overview;busy:boolean;codes:Record<string,string>;selected:string[];setSelected:(fn:(old:string[])=>string[])=>void;
 onCreate:(fd:FormData)=>Promise<any>;onRotate:(p:Pickup)=>Promise<void>;onArrival:(p:Pickup,useGps:boolean)=>void;
 onAction:(p:Pickup,action:string,extra?:Record<string,unknown>)=>Promise<any>;
 onOpenDetail:(p:Pickup)=>void;
}){
 const [search,setSearch]=useState('');
 const [statusFilter,setStatusFilter]=useState<string>('ALL');
 const [confirmCancelId,setConfirmCancelId]=useState<string|null>(null);

 const filtered=data.pickups.filter(p=>{
  if(statusFilter!=='ALL'&&p.status!==statusFilter)return false;
  if(!search.trim())return true;
  const q=search.toLowerCase();
  return (p.queueCode||'').toLowerCase().includes(q)||(p.collectorName||'').toLowerCase().includes(q)||(p.plate||'').toLowerCase().includes(q)||p.students.some(s=>s.name.toLowerCase().includes(q));
 });

 const handleSubmit=(fn:(fd:FormData)=>Promise<any>)=>async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();const el=e.currentTarget;if(await fn(new FormData(el)))el.reset();
 };

 return (
  <div className="space-y-4">
   {data.parent&&(
    <section className={moveUi.card}>
     <div>
      <h2 className="font-sans text-lg font-bold">Buat penjemputan</h2>
      <p className="text-sm text-slate-500">Daftarkan kendaraan dan penjemput (bisa lebih dari satu anak dalam satu mobil atau delegasi penjemput berwenang). Petugas tetap memverifikasi identitas secara fisik.</p>
     </div>
     <form className="space-y-3" onSubmit={handleSubmit(onCreate)}>
      <fieldset className="space-y-2">
       <legend className="text-xs font-semibold text-slate-600 dark:text-slate-300">Pilih anak</legend>
       <div className="grid sm:grid-cols-2 gap-2">
        {data.students.map(s=>(
         <label className={`flex gap-2.5 items-center border rounded-xl p-3 text-sm cursor-pointer transition-colors ${selected.includes(s.id)?'border-violet-600 bg-violet-50/70 dark:bg-violet-950/30':'border-slate-200 dark:border-slate-800'}`} key={s.id}>
          <input type="checkbox" checked={selected.includes(s.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,s.id]:old.filter(id=>id!==s.id))}/>
          <span className="font-medium">{s.name}</span>
         </label>
        ))}
       </div>
      </fieldset>
      <div className="grid sm:grid-cols-2 gap-3">
       <label className="block space-y-1 text-xs font-semibold"><span>Nama penjemput sesuai identitas</span><input className={moveUi.input} name="collector" required maxLength={120}/></label>
       <label className="block space-y-1 text-xs font-semibold"><span>Nomor polisi</span><input className={moveUi.input} name="plate" required maxLength={30} placeholder="B 1234 XYZ"/></label>
       <label className="block space-y-1 text-xs font-semibold"><span>Hubungan / delegasi (opsional)</span><input className={moveUi.input} name="relation" maxLength={40} placeholder="Orang tua / Paman / Sopir pribadi"/></label>
       <label className="block space-y-1 text-xs font-semibold"><span>Tanggal</span><input className={moveUi.input} name="date" type="date" required defaultValue={data.today}/></label>
       {data.slots.some(s=>s.active)&&(
        <label className="block space-y-1 text-xs font-semibold sm:col-span-2">
         <span>Slot penjemputan</span>
         <select className={moveUi.input} name="slot" required defaultValue={data.slots.find(s=>s.active&&(s.bookedToday??0)<s.capacity)?.id||data.slots.find(s=>s.active)?.id||''}>
          {data.slots.filter(s=>s.active).map(s=><option key={s.id} value={s.id}>{s.label} · {s.start}–{s.end} ({s.bookedToday??0}/{s.capacity})</option>)}
         </select>
        </label>
       )}
      </div>
      <button className={moveUi.primary} disabled={busy||!selected.length}>Daftarkan penjemputan</button>
     </form>
    </section>
   )}

   {data.operator&&(
    <section className={moveUi.card}>
     <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-sans font-bold">Kapasitas zona parkir</h2>
      {data.recommendedZoneName&&<span className="text-xs font-semibold text-violet-700 dark:text-violet-300">Rekomendasi zona: {data.recommendedZoneName}</span>}
     </div>
     {!data.zones.length?<p className="text-sm text-slate-500">Admin perlu membuat zona terlebih dahulu di tab Pengaturan.</p>:(
      <div className="grid sm:grid-cols-3 gap-2.5">
       {data.zones.map(z=>{
        const pct=Math.min(100,Math.round((z.occupied/z.capacity)*100));
        const isRec=data.recommendedZoneId===z.id;
        return (
         <div key={z.id} className={`rounded-xl border p-3 ${isRec?'border-violet-400 bg-violet-50/50 dark:bg-violet-950/30':'border-slate-200 dark:border-slate-800'}`}>
          <div className="flex justify-between text-sm">
           <span className="font-semibold">{z.name}</span>
           <b className="tabular-nums">{z.occupied}/{z.capacity}</b>
          </div>
          <div className="mt-2 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
           <div className={`h-full ${pct>=90?'bg-rose-600':pct>=60?'bg-amber-500':'bg-violet-600'}`} style={{width:pct+'%'}}/>
          </div>
          <p className="text-xs text-slate-500 mt-1.5">{z.active?(isRec?'Aktif · Disarankan':'Aktif'):'Nonaktif'}</p>
         </div>
        );
       })}
      </div>
     )}
    </section>
   )}

   <section className="space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
     <h2 className="font-sans text-lg font-bold">{data.parent?'Penjemputan saya':data.teacher?'Kesiapan siswa kelas Anda':'Antrean dan kesiapan siswa'}</h2>
     <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
      <div className="relative flex-1 sm:w-56">
       <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/>
       <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Cari siswa / kode / pelat..." className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-9 pr-3 py-2 text-sm min-h-[40px]"/>
      </div>
      <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl overflow-x-auto max-w-full">
       {[['ALL','Semua'],['REQUESTED','Terjadwal'],['ARRIVED','Antre'],['CALLED','Dipanggil'],['COMPLETED','Selesai']].map(([k,lbl])=>(
        <button key={k} type="button" onClick={()=>setStatusFilter(k)} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${statusFilter===k?'bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-xs':'text-slate-600 dark:text-slate-300'}`}>{lbl}</button>
       ))}
      </div>
     </div>
    </div>

    {!filtered.length&&<div className={moveUi.card}><p className="text-sm text-slate-500">Belum ada penjemputan yang sesuai filter.</p></div>}

    <div className="grid gap-3 lg:grid-cols-2">
     {filtered.map(p=>(
      <article key={p.id} className={moveUi.card}>
       <div className="flex justify-between items-start gap-2">
        <div className="min-w-0">
         <p className="text-xs text-slate-500 tabular-nums">{p.date} · {p.queueCode||p.id.slice(0,6).toUpperCase()} {p.isDelegate?'· Delegasi':''}</p>
         <h3 className="font-sans font-semibold text-base truncate">{p.students.map(s=>s.name).join(', ')}</h3>
        </div>
        <div className="flex items-center gap-2 shrink-0">
         <span className={`text-xs font-semibold ${STATUS_TONE[p.status]||'text-slate-600'}`}>{STATUS_LABELS[p.status]||p.status}</span>
         <button type="button" onClick={()=>onOpenDetail(p)} className="text-xs font-semibold text-violet-700 dark:text-violet-300 hover:underline">Detail</button>
        </div>
       </div>

       {p.collectorName&&<p className="text-sm text-slate-700 dark:text-slate-300">Penjemput: {p.collectorName} · {p.plate}</p>}
       {p.slotId&&<p className="text-xs text-slate-500">Slot: {data.slots.find(s=>s.id===p.slotId)?.label}</p>}

       {p.position!==null&&(
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-violet-50 dark:bg-violet-950/40 p-3 border border-violet-200/70 dark:border-violet-900">
         <div><p className="text-xs text-slate-500">Posisi antrean</p><b className="text-2xl font-mono tabular-nums text-violet-700 dark:text-violet-200">#{p.position}</b></div>
         <div><p className="text-xs text-slate-500">Estimasi tunggu</p><b className="text-xl font-mono tabular-nums">~{p.estimatedMinutes??'—'} mnt</b></div>
        </div>
       )}

       {p.zoneId&&(
        <p className="font-semibold text-sm text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
         <MapPin size={16}/> {data.zones.find(z=>z.id===p.zoneId)?.name} · Tunggu instruksi petugas
        </p>
       )}

       <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 pt-1">
        {p.students.map(s=>(
         <div className="flex items-center justify-between gap-2 py-2 text-sm" key={s.id}>
          <span className="flex items-center gap-1.5">
           {s.ready?<CheckCircle2 size={15} className="text-emerald-600"/>:<Clock size={15} className="text-slate-400"/>}
           <span>{s.name} · {s.ready?'Siap':'Belum siap'}</span>
          </span>
          {(data.operator||data.teacher)&&!s.ready&&p.date===data.today&&['REQUESTED','ARRIVED'].includes(p.status)&&(
           <button disabled={busy} className={moveUi.secondary} onClick={()=>void onAction(p,'READY',{studentId:s.id,studentName:s.name})}>Tandai siap</button>
          )}
         </div>
        ))}
       </div>

       {p.canManage&&!['COMPLETED','CANCELLED'].includes(p.status)&&p.date===data.today&&(
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/70 dark:bg-slate-950/50">
         <p className="text-xs text-slate-500">Kode sekali pakai (15 menit). Tunjukkan hanya kepada penjemput berwenang dan petugas gerbang.</p>
         {codes[p.id]&&(
          <div className="space-y-2 text-center">
           <PickupQRCode id={p.id} code={codes[p.id]}/>
           <p className="font-mono text-lg font-bold tracking-widest break-all text-violet-800 dark:text-violet-200">{codes[p.id]}</p>
          </div>
         )}
         <button className={moveUi.secondary} disabled={busy} onClick={()=>void onRotate(p)}>Terbitkan kode baru</button>
        </div>
       )}

       {p.arrivalRequestedAt&&p.status==='REQUESTED'&&(
        <p className="text-sm font-semibold text-violet-700 dark:text-violet-300">Wali telah mengirim permintaan check-in; menunggu konfirmasi petugas.</p>
       )}

       {p.canManage&&p.date===data.today&&p.status==='REQUESTED'&&!p.arrivalRequestedAt&&(
        <div className="flex flex-wrap gap-2">
         <button className={moveUi.primary} disabled={busy} onClick={()=>onArrival(p,false)}><CarFront size={16}/> Saya sudah tiba</button>
         {data.geofenceEnabled&&<button className={moveUi.secondary} disabled={busy} onClick={()=>onArrival(p,true)}><MapPin size={16}/> Check-in melalui GPS</button>}
        </div>
       )}

       {data.operator&&p.date===data.today&&p.status==='REQUESTED'&&(
        <button className={moveUi.primary} disabled={busy} onClick={()=>void onAction(p,'ARRIVE')}><UserCheck size={16}/> Konfirmasi mobil tiba</button>
       )}

       {data.operator&&p.date===data.today&&p.status==='ARRIVED'&&p.students.every(s=>s.ready)&&(
        <form className="flex flex-wrap items-end gap-2" onSubmit={handleSubmit(fd=>onAction(p,'CALL',{zoneId:fdText(fd,'zone')}))}>
         <label className="block space-y-1 text-xs font-semibold flex-1 min-w-[160px]">
          <span>Zona tersedia</span>
          <select className={moveUi.input} name="zone" required defaultValue={data.recommendedZoneId||''}>
           <option value="">Pilih zona</option>
           {data.zones.filter(z=>z.active&&z.occupied<z.capacity).map(z=><option key={z.id} value={z.id}>{z.name}</option>)}
          </select>
         </label>
         <button className={moveUi.primary} disabled={busy}>Panggil ke zona</button>
        </form>
       )}

       {data.operator&&p.status==='CALLED'&&p.date===data.today&&(
        <form className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3" onSubmit={handleSubmit(fd=>onAction(p,'COMPLETE',{code:fdText(fd,'code'),identityVerified:fd.get('verified')==='on'}))}>
         <PickupCodeField id={p.id}/>
         <label className="flex gap-2 items-start text-sm">
          <input type="checkbox" name="verified" required className="mt-1"/>
          <span>Identitas, kendaraan berhenti dan serah terima telah diverifikasi fisik.</span>
         </label>
         <button className={moveUi.primary} disabled={busy}>Selesaikan serah terima</button>
        </form>
       )}

       {(data.operator||p.canManage&&p.status!=='CALLED')&&!['COMPLETED','CANCELLED'].includes(p.status)&&(
        <div className="pt-1">
         {confirmCancelId===p.id?(
          <div className="flex flex-wrap items-center gap-2 text-xs">
           <span className="font-semibold text-rose-700">Batalkan penjemputan ini?</span>
           <button type="button" className={moveUi.danger} disabled={busy} onClick={()=>{setConfirmCancelId(null);void onAction(p,'CANCEL');}}>Ya, batalkan</button>
           <button type="button" className={moveUi.secondary} onClick={()=>setConfirmCancelId(null)}>Kembali</button>
          </div>
         ):(
          <button type="button" className={moveUi.secondary} disabled={busy} onClick={()=>setConfirmCancelId(p.id)}>Batalkan</button>
         )}
        </div>
       )}
      </article>
     ))}
    </div>
   </section>
  </div>
 );
}

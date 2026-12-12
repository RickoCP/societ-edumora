import {useCallback,useEffect,useState,type FormEvent} from 'react';
import {AlertTriangle,BellRing,Cpu,CreditCard,Download,KeyRound,Radio,RefreshCw,ShieldCheck,Wallet} from 'lucide-react';
import {schoolRequest} from '../../services/apiClient.ts';
import {downloadCsv,formatIdr,moveUi,type Option} from './types.ts';

function usePanel<T>(token:string,schoolId:string,path:string){
 const [data,setData]=useState<T>(),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 const load=useCallback(async()=>{try{setData(await schoolRequest<T>(token,schoolId,'transport/move/'+path));}catch(e){setStatus(e instanceof Error?e.message:'Gagal memuat.');}},[token,schoolId,path]);
 useEffect(()=>{void load();const timer=window.setInterval(()=>{if(document.visibilityState==='visible')void load();},10000);return()=>window.clearInterval(timer);},[load]);
 const call=async(subPath:string,body:unknown,method:'POST'|'PATCH'='POST')=>{
  setBusy(true);setStatus('');
  try{const r=await schoolRequest<any>(token,schoolId,'transport/move/'+subPath,{method,body});setStatus('Perubahan tersimpan.');await load();return r;}
  catch(e){setStatus(e instanceof Error?e.message:'Permintaan gagal.');return null;}
  finally{setBusy(false);}
 };
 return {data,status,busy,call,load};
}

type Billing={
 enabled:boolean;period:string;safetyNotice?:string;
 recurringEvaluation?:{supported:boolean;reason:string};
 summary?:{totalPaid:number;totalPending:number;totalReview:number;paidCount:number;pendingCount:number;reviewCount:number}|null;
 fares:{id:string;routeId:string;routeName:string;monthlyAmount:number;active:boolean;packages?:{ROUND_TRIP:number;PICKUP_ONLY:number;DROPOFF_ONLY:number}}[];
 enrollments:{studentId:string;studentName:string;routeId:string}[];
 payments:{id:string;studentId:string;studentName:string;routeName?:string;period:string;amount:number;status:string;checkoutState:string;providerStatus?:string;paymentUrl?:string;createdAt?:string;paidAt?:string}[];
};
type BillingReport={
 period:string;
 totals:{totalBilled:number;totalPaid:number;totalPending:number;totalReview:number;totalCancelled:number;collectionRatePct:number;invoiceCount:number};
 byRoute:{routeId:string;routeName:string;paid:number;pending:number;review:number;count:number}[];
 items:{id:string;period:string;studentName:string;routeName:string;amount:number;status:string;providerStatus:string;createdAt:string;paidAt:string}[];
};

export function BillingPanel({token,schoolId,admin,routes}:{token:string;schoolId:string;admin:boolean;routes:{id:string;routeName:string}[]}){
 const {data,status,busy,call,load}=usePanel<Billing>(token,schoolId,'billing');
 const [report,setReport]=useState<BillingReport|null>(null);
 const [reportPeriod,setReportPeriod]=useState('');
 const [pkgChoice,setPkgChoice]=useState<Record<string,'ROUND_TRIP'|'PICKUP_ONLY'|'DROPOFF_ONLY'>>({});
 const statusText:Record<string,string>={PENDING:'Menunggu pembayaran',PAID:'Lunas',CANCELLED:'Dibatalkan',REVIEW:'Perlu rekonsiliasi'};

 const loadReport=useCallback(async(per?:string)=>{
  if(!admin)return;
  try{
   const q=per?`?period=${encodeURIComponent(per)}`:'';
   setReport(await schoolRequest<BillingReport>(token,schoolId,'transport/move/billing/report'+q));
  }catch{}
 },[token,schoolId,admin]);

 useEffect(()=>{if(admin)void loadReport(reportPeriod||undefined);},[admin,reportPeriod,loadReport]);

 return (
  <div className="space-y-4">
   <section className={moveUi.card}>
    <div className="flex flex-wrap items-start justify-between gap-2">
     <div>
      <h2 className="font-sans text-lg font-bold flex items-center gap-2"><Wallet size={20} className="text-violet-700"/> {admin?'Keuangan & Langganan Shuttle':'Langganan shuttle bulanan'}</h2>
      <p className="text-sm text-slate-500">Tarif per rute/paket (pulang-pergi, berangkat saja, pulang saja), pembayaran Midtrans, tagihan otomatis, dan laporan pendapatan.</p>
     </div>
     <button type="button" className={moveUi.secondary} onClick={()=>{void load();if(admin)void loadReport(reportPeriod||undefined);}}><RefreshCw size={15}/> Muat ulang</button>
    </div>

    {data?.safetyNotice&&(
     <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2">
      <ShieldCheck size={15} className="text-emerald-600 shrink-0"/> {data.safetyNotice}
     </p>
    )}
    {data&&!data.enabled&&<p className="text-sm text-amber-800 dark:text-amber-200 rounded-xl bg-amber-50 dark:bg-amber-950/40 px-3 py-2">Midtrans shuttle belum aktif pada lingkungan ini. Tidak ada transaksi simulasi.</p>}
    {status&&<p role="status" className="text-sm font-medium text-violet-700 dark:text-violet-300">{status}</p>}

    {!data?<div className="h-32 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse"/>:(
     <>
      {admin&&data.summary&&(
       <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 tabular-nums">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"><p className="text-xs text-slate-500">Pendapatan Lunas</p><p className="text-lg font-bold text-emerald-700 dark:text-emerald-300">{formatIdr(data.summary.totalPaid)}</p><p className="text-xs text-slate-500">{data.summary.paidCount} tagihan</p></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"><p className="text-xs text-slate-500">Menunggu Bayar</p><p className="text-lg font-bold text-amber-700 dark:text-amber-300">{formatIdr(data.summary.totalPending)}</p><p className="text-xs text-slate-500">{data.summary.pendingCount} tagihan</p></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 col-span-2 sm:col-span-1"><p className="text-xs text-slate-500">Perlu Rekonsiliasi</p><p className="text-lg font-bold text-rose-700 dark:text-rose-300">{formatIdr(data.summary.totalReview)}</p><p className="text-xs text-slate-500">{data.summary.reviewCount} tagihan</p></div>
       </div>
      )}

      {admin&&(
       <div className="grid gap-3 lg:grid-cols-2">
        <form className="space-y-2.5 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);await call('billing/fares',{routeId:f.get('route'),monthlyAmount:Number(f.get('amount')),active:f.get('active')==='on'});}}>
         <h3 className="font-sans font-semibold text-sm">Atur tarif bulanan rute (Pulang-Pergi)</h3>
         <label className="block text-xs font-semibold space-y-1"><span>Rute</span><select name="route" required className={moveUi.input}><option value="">Pilih rute</option>{routes.map(r=><option key={r.id} value={r.id}>{r.routeName}</option>)}</select></label>
         <label className="block text-xs font-semibold space-y-1"><span>Tarif Pulang-Pergi (Rp/bulan)</span><input className={moveUi.input} type="number" name="amount" min={500} max={10000000} required/></label>
         <p className="text-xs text-slate-500">Paket sekali jalan (berangkat saja / pulang saja) otomatis 60% dari tarif pulang-pergi.</p>
         <label className="flex gap-2 items-center text-sm"><input type="checkbox" name="active" defaultChecked/>Aktif</label>
         <button className={moveUi.primary} disabled={busy}>Simpan tarif</button>
        </form>

        <div className="space-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5">
         <h3 className="font-sans font-semibold text-sm">Tagihan Massal & Pengingat</h3>
         <form className="space-y-2" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);await call('billing/generate-monthly',{period:f.get('period'),packageType:f.get('pkg')});void loadReport(reportPeriod||undefined);}}>
          <div className="grid grid-cols-2 gap-2">
           <label className="block text-xs font-semibold space-y-1"><span>Periode</span><input className={moveUi.input} type="month" name="period" defaultValue={data.period} required/></label>
           <label className="block text-xs font-semibold space-y-1"><span>Paket default</span><select className={moveUi.input} name="pkg" defaultValue="ROUND_TRIP"><option value="ROUND_TRIP">Pulang-Pergi</option><option value="PICKUP_ONLY">Berangkat saja</option><option value="DROPOFF_ONLY">Pulang saja</option></select></label>
          </div>
          <div className="flex flex-wrap gap-2">
           <button className={moveUi.primary} disabled={busy}>Terbitkan Tagihan Bulanan</button>
           <button type="button" className={moveUi.secondary} disabled={busy} onClick={()=>void call('billing/reminders',{period:data.period})}><BellRing size={14}/> Kirim Pengingat</button>
          </div>
         </form>
         {data.recurringEvaluation&&(
          <p className="text-xs text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-2">
           <b>Evaluasi Auto-Debit Midtrans:</b> {data.recurringEvaluation.reason}
          </p>
         )}
        </div>
       </div>
      )}

      {data.fares.length>0&&(
       <div className="space-y-1.5">
        <h3 className="font-sans font-semibold text-sm">Daftar tarif rute</h3>
        <div className="grid sm:grid-cols-2 gap-2">
         {data.fares.map(f=>(
          <div key={f.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1 tabular-nums">
           <div className="flex justify-between font-semibold text-sm"><span>{f.routeName}</span><span>{f.active?'Aktif':'Nonaktif'}</span></div>
           <p className="text-slate-600 dark:text-slate-300">PP: <b>{formatIdr(f.monthlyAmount)}</b> · Berangkat/Pulang saja: <b>{formatIdr(f.packages?.PICKUP_ONLY??Math.round(f.monthlyAmount*0.6))}</b></p>
          </div>
         ))}
        </div>
       </div>
      )}

      {!admin&&data.enrollments.map(e=>{
       const fare=data.fares.find(f=>f.routeId===e.routeId);if(!fare)return null;
       const pkg=pkgChoice[e.studentId]||'ROUND_TRIP';
       const price=pkg==='ROUND_TRIP'?fare.monthlyAmount:(fare.packages?.[pkg]??Math.round(fare.monthlyAmount*0.6));
       return (
        <form key={e.studentId} className="space-y-2.5 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5" onSubmit={async ev=>{ev.preventDefault();const f=new FormData(ev.currentTarget);await call('billing/checkout',{studentId:e.studentId,period:f.get('period'),packageType:pkg,idempotencyKey:crypto.randomUUID()});}}>
         <div className="flex justify-between items-baseline gap-2">
          <b className="text-sm">{e.studentName}</b>
          <span className="text-sm font-bold font-mono tabular-nums text-violet-700 dark:text-violet-300">{formatIdr(price)}/bulan</span>
         </div>
         <p className="text-xs text-slate-500">{fare.routeName}</p>
         <div className="grid sm:grid-cols-2 gap-2">
          <label className="block text-xs font-semibold space-y-1">
           <span>Paket layanan</span>
           <select className={moveUi.input} value={pkg} onChange={ev=>setPkgChoice(old=>({...old,[e.studentId]:ev.target.value as any}))}>
            <option value="ROUND_TRIP">Pulang-Pergi ({formatIdr(fare.monthlyAmount)})</option>
            <option value="PICKUP_ONLY">Berangkat ke sekolah saja ({formatIdr(fare.packages?.PICKUP_ONLY??Math.round(fare.monthlyAmount*0.6))})</option>
            <option value="DROPOFF_ONLY">Pulang ke rumah saja ({formatIdr(fare.packages?.DROPOFF_ONLY??Math.round(fare.monthlyAmount*0.6))})</option>
           </select>
          </label>
          <label className="block text-xs font-semibold space-y-1"><span>Periode</span><input className={moveUi.input} type="month" name="period" defaultValue={data.period} required/></label>
         </div>
         <button disabled={!data.enabled||busy} className={moveUi.primary}><CreditCard size={15}/> Buat tagihan bulanan</button>
        </form>
       );
      })}

      <div className="space-y-2">
       <h3 className="font-sans font-semibold text-sm">Riwayat tagihan ({data.payments.length})</h3>
       {!data.payments.length&&<p className="text-sm text-slate-500">Belum ada tagihan.</p>}
       <div className="grid gap-2.5 sm:grid-cols-2">
        {data.payments.map(p=>(
         <div key={p.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2">
          <div className="flex justify-between items-start gap-2">
           <div><b className="text-sm">{p.studentName} · {p.period}</b><p className="text-xs text-slate-500">{p.routeName||'Shuttle'}</p></div>
           <span className={`text-xs font-semibold ${p.status==='PAID'?'text-emerald-700':p.status==='REVIEW'?'text-rose-700':'text-amber-700'}`}>{statusText[p.status]||p.status}</span>
          </div>
          <p className="text-sm font-mono tabular-nums font-bold">{formatIdr(p.amount)}</p>
          {p.status==='PENDING'&&p.checkoutState==='CREATING'&&<p className="text-xs text-slate-500">Menunggu worker membuat tautan Midtrans Snap.</p>}
          {p.checkoutState==='UNKNOWN'&&p.status==='PENDING'&&<p className="text-xs text-amber-700">Status checkout belum pasti; gunakan Periksa status atau hubungi sekolah. Jangan membuat transaksi ganda.</p>}
          <div className="flex flex-wrap gap-2">
           {p.status==='PENDING'&&p.paymentUrl&&<a className={moveUi.primary} href={p.paymentUrl} target="_blank" rel="noreferrer">Bayar melalui Midtrans</a>}
           {data.enabled&&<button type="button" className={moveUi.secondary} disabled={busy||p.checkoutState==='CREATING'} onClick={()=>void call('billing/payments/'+p.id+'/reconcile',{})}>Periksa status</button>}
          </div>
         </div>
        ))}
       </div>
      </div>
     </>
    )}
   </section>

   {admin&&report&&(
    <section className={moveUi.card}>
     <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
       <h3 className="font-sans font-bold text-base">Laporan Pendapatan Shuttle</h3>
       <p className="text-xs text-slate-500 tabular-nums">Rasio pelunasan {report.totals.collectionRatePct}% · {report.totals.invoiceCount} tagihan</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
       <input type="month" value={reportPeriod} onChange={e=>setReportPeriod(e.target.value)} aria-label="Filter periode laporan" className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs min-h-[40px]"/>
       <button type="button" className={moveUi.secondary} onClick={()=>downloadCsv(`laporan-keuangan-shuttle-${report.period}.csv`,['ID','Periode','Siswa','Rute','Nominal','Status','Midtrans','Dibayar'],report.items.map(i=>[i.id,i.period,i.studentName,i.routeName,i.amount,i.status,i.providerStatus,i.paidAt]))}><Download size={14}/> Ekspor CSV</button>
      </div>
     </div>
     {report.byRoute.length>0&&(
      <div className="overflow-x-auto">
       <table className="w-full text-xs text-left">
        <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500"><tr><th className="py-2 pr-3">Rute</th><th className="py-2 pr-3 text-right">Tagihan</th><th className="py-2 pr-3 text-right">Lunas</th><th className="py-2 pr-3 text-right">Pending</th><th className="py-2 text-right">Review</th></tr></thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
         {report.byRoute.map(r=><tr key={r.routeId}><td className="py-2 pr-3 font-medium">{r.routeName}</td><td className="py-2 pr-3 text-right">{r.count}</td><td className="py-2 pr-3 text-right text-emerald-700">{formatIdr(r.paid)}</td><td className="py-2 pr-3 text-right text-amber-700">{formatIdr(r.pending)}</td><td className="py-2 text-right text-rose-700">{formatIdr(r.review)}</td></tr>)}
        </tbody>
       </table>
      </div>
     )}
    </section>
   )}
  </div>
 );
}

type Device={id:string;name:string;kind:string;active:boolean;routeId?:string;zoneId?:string;viewerUrl?:string;lastSeenAt?:number;healthStatus?:string;ageSeconds?:number|null};
type DeviceAlert={deviceId:string;deviceName:string;severity:'WARN'|'CRITICAL';message:string};
type Devices={devices:Device[];alerts?:DeviceAlert[];events:{id:string;deviceName:string;kind:string;at:number;payload:Record<string,unknown>;studentNames?:string[];pickupRefs?:string[]}[]};

const ADMIN_DEVICE_KINDS=['GPS','CCTV','NVR_VMS','RFID','ANPR','PARKING','GATE_BARRIER','MQTT_GATEWAY','ESP32','LED_SIGNAGE'] as const;
const ZONE_KINDS=new Set(['CCTV','NVR_VMS','RFID','ANPR','PARKING','GATE_BARRIER','MQTT_GATEWAY','ESP32','LED_SIGNAGE']);

export function DevicesPanel({token,schoolId,role,admin,routes,zones}:{token:string;schoolId:string;role:string;admin:boolean;routes:{id:string;routeName:string}[];zones:Option[]}){
 const {data,status,busy,call,load}=usePanel<Devices>(token,schoolId,'devices');
 const [kind,setKind]=useState<string>(admin?'GPS':'NATIVE');
 const [pair,setPair]=useState<{id:string;secret:string;rotated?:boolean}|null>(null);
 const [confirmId,setConfirmId]=useState<string|null>(null);
 const [editingId,setEditingId]=useState<string|null>(null);

 const create=async(e:FormEvent<HTMLFormElement>)=>{
  e.preventDefault();const el=e.currentTarget;const f=new FormData(el);
  const r=await call('devices',{name:f.get('name'),kind,routeId:f.get('route')||undefined,zoneId:f.get('zone')||undefined,viewerUrl:f.get('viewer')||undefined});
  if(r?.secret){setPair({id:r.id,secret:r.secret});el.reset();}
 };

 const rotateSecret=async(deviceId:string)=>{
  setConfirmId(null);
  const r=await call(`devices/${deviceId}/rotate`,{});
  if(r?.secret)setPair({id:r.id,secret:r.secret,rotated:true});
 };

 const healthTone=(s?:string)=>s==='ONLINE'?'text-emerald-700 dark:text-emerald-300':s==='DEGRADED'?'text-amber-700 dark:text-amber-300':s==='OFFLINE'||s==='REVOKED'?'text-rose-700 dark:text-rose-300':'text-slate-500';

 return (
  <section className={moveUi.card}>
   <div className="flex flex-wrap items-start justify-between gap-2">
    <div>
     <h2 className="font-sans text-lg font-bold flex items-center gap-2"><Cpu size={20} className="text-violet-700"/> Perangkat & Smart School Gate IoT</h2>
     <p className="text-sm text-slate-500">GPS tracker, Android native, CCTV, NVR/VMS, RFID, ANPR, sensor parkir, palang gerbang, MQTT gateway, ESP32, dan LED signage. Bukti sensor bersifat pendukung dan tidak menggantikan verifikasi fisik petugas.</p>
    </div>
    <button type="button" className={moveUi.secondary} onClick={()=>void load()}><RefreshCw size={15}/> Muat ulang</button>
   </div>

   {status&&<p role="status" className="text-sm font-medium text-violet-700 dark:text-violet-300">{status}</p>}

   {data?.alerts&&data.alerts.length>0&&(
    <div className="rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 space-y-1">
     <p className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5"><AlertTriangle size={14}/> Peringatan Perangkat ({data.alerts.length})</p>
     {data.alerts.slice(0,5).map((al,i)=><p key={i} className="text-xs text-amber-900 dark:text-amber-200"><b>{al.deviceName}:</b> {al.message}</p>)}
    </div>
   )}

   {(admin||role==='SHUTTLE_DRIVER')&&(
    <form className="space-y-2.5 rounded-xl border border-slate-200 dark:border-slate-800 p-3.5" onSubmit={create}>
     <h3 className="font-sans font-semibold text-sm">Registrasi perangkat baru</h3>
     <div className="grid sm:grid-cols-2 gap-2.5">
      <label className="text-xs font-semibold block space-y-1"><span>Nama perangkat</span><input required name="name" maxLength={100} className={moveUi.input}/></label>
      <label className="text-xs font-semibold block space-y-1"><span>Jenis perangkat</span><select className={moveUi.input} value={kind} onChange={e=>setKind(e.target.value)}>{(admin?[...ADMIN_DEVICE_KINDS]:['NATIVE']).map(k=><option key={k} value={k}>{k}</option>)}</select></label>
      {kind==='GPS'&&<label className="text-xs font-semibold block space-y-1 sm:col-span-2"><span>Armada/rute</span><select name="route" required className={moveUi.input}><option value="">Pilih rute</option>{routes.map(r=><option key={r.id} value={r.id}>{r.routeName}</option>)}</select></label>}
      {ZONE_KINDS.has(kind)&&<label className="text-xs font-semibold block space-y-1 sm:col-span-2"><span>Zona gerbang {kind==='PARKING'?'(wajib)':'(opsional)'}</span><select name="zone" required={kind==='PARKING'} className={moveUi.input}><option value="">Pilih zona</option>{zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select></label>}
      {['CCTV','NVR_VMS'].includes(kind)&&<label className="text-xs font-semibold block space-y-1 sm:col-span-2"><span>URL konsol CCTV/NVR HTTPS (opsional, tanpa token/password; tanpa pengenalan wajah)</span><input type="url" name="viewer" className={moveUi.input} placeholder="https://nvr.sekolah.id/live"/></label>}
     </div>
     <button className={moveUi.primary} disabled={busy}>Daftarkan perangkat</button>
    </form>
   )}

   {pair&&(
    <div className="rounded-xl border border-amber-400 bg-amber-50 text-slate-900 p-3.5 space-y-2">
     <b className="text-sm">{pair.rotated?'Rahasia perangkat baru setelah rotasi (ditampilkan sekali)':'Rahasia perangkat (ditampilkan sekali)'}</b>
     <p className="text-xs">Simpan hanya di perangkat atau secret manager tepercaya. Kredensial lama langsung tidak berlaku.</p>
     <p className="break-all text-xs font-mono">ID: {pair.id}</p>
     <p className="break-all font-mono text-xs bg-white/80 rounded-lg p-2 border border-amber-200">{pair.secret}</p>
     <button type="button" className={moveUi.secondary} onClick={()=>setPair(null)}>Tutup rahasia</button>
    </div>
   )}

   <div className="space-y-2">
    <h3 className="font-sans font-semibold text-sm">Daftar perangkat terdaftar ({data?.devices.length||0})</h3>
    <div className="grid gap-2.5 sm:grid-cols-2">
     {data?.devices.map(d=>(
      <div key={d.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-2">
       <div className="flex items-start justify-between gap-2">
        <div>
         <b className="text-sm">{d.name}</b>
         <p className="text-xs text-slate-500">{d.kind}{d.zoneId?` · ${zones.find(z=>z.id===d.zoneId)?.name||''}`:''}</p>
        </div>
        <span className={`text-xs font-semibold flex items-center gap-1 ${healthTone(d.healthStatus)}`}><Radio size={12}/> {d.healthStatus||(d.active?'AKTIF':'DICABUT')}</span>
       </div>
       <p className="text-xs text-slate-500 tabular-nums">{d.lastSeenAt?`Terakhir aktif: ${new Date(d.lastSeenAt).toLocaleString('id-ID')}`:'Belum menerima telemetri'}</p>
       {editingId===d.id&&admin&&(
        <form className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);await call(`devices/${d.id}`,{name:String(f.get('name')||'').trim(),zoneId:ZONE_KINDS.has(d.kind)?(String(f.get('zone')||'')||null):undefined},'PATCH');setEditingId(null);}}>
         <input name="name" defaultValue={d.name} required maxLength={100} className={moveUi.input}/>
         {ZONE_KINDS.has(d.kind)&&<select name="zone" defaultValue={d.zoneId||''} className={moveUi.input}><option value="">Tanpa zona</option>{zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select>}
         <div className="flex gap-2"><button className={moveUi.primary} disabled={busy}>Simpan</button><button type="button" className={moveUi.secondary} onClick={()=>setEditingId(null)}>Batal</button></div>
        </form>
       )}
       <div className="flex flex-wrap gap-2">
        {['CCTV','NVR_VMS'].includes(d.kind)&&d.active&&d.viewerUrl&&<a className={moveUi.secondary} href={d.viewerUrl} target="_blank" rel="noreferrer">Buka konsol terautentikasi</a>}
        {d.active&&admin&&editingId!==d.id&&<button type="button" className={moveUi.secondary} onClick={()=>setEditingId(d.id)}>Ubah</button>}
        {d.active&&(admin||role==='SHUTTLE_DRIVER')&&(
         confirmId===`rot:${d.id}`?(
          <>
           <button type="button" className={moveUi.primary} disabled={busy} onClick={()=>void rotateSecret(d.id)}>Ya, rotasi</button>
           <button type="button" className={moveUi.secondary} onClick={()=>setConfirmId(null)}>Batal</button>
          </>
         ):(
          <button type="button" className={moveUi.secondary} disabled={busy} onClick={()=>setConfirmId(`rot:${d.id}`)}><KeyRound size={14}/> Rotasi Secret</button>
         )
        )}
        {d.active&&(admin||role==='SHUTTLE_DRIVER')&&(
         confirmId===`rev:${d.id}`?(
          <>
           <button type="button" className={moveUi.danger} disabled={busy} onClick={()=>{setConfirmId(null);setPair(null);void call('devices/'+d.id+'/revoke',{});}}>Ya, cabut</button>
           <button type="button" className={moveUi.secondary} onClick={()=>setConfirmId(null)}>Batal</button>
          </>
         ):(
          <button type="button" className={moveUi.secondary} disabled={busy} onClick={()=>setConfirmId(`rev:${d.id}`)}>Cabut akses</button>
         )
        )}
       </div>
      </div>
     ))}
    </div>
   </div>

   <div className="space-y-2 border-t border-slate-100 dark:border-slate-800 pt-3">
    <h3 className="font-sans font-semibold text-sm">Log event sensor terbaru (24 jam)</h3>
    {!data?.events.length&&<p className="text-sm text-slate-500">Belum ada event perangkat.</p>}
    <div className="grid gap-2 sm:grid-cols-2">
     {data?.events.slice(0,20).map(e=>(
      <div key={e.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 text-xs space-y-1">
       <div className="flex justify-between gap-2"><b>{e.deviceName} · {e.kind}</b><span className="text-slate-500 tabular-nums">{new Date(e.at).toLocaleTimeString('id-ID')}</span></div>
       <p className="text-slate-700 dark:text-slate-300 break-words">
        {e.kind==='PARKING'?`Sensor parkir: ${e.payload.occupied}/${e.payload.configuredCapacity} kendaraan`:
         e.kind==='CCTV'?`CCTV: ${String(e.payload.event)}`:
         e.kind==='NVR_VMS'?`NVR/VMS: ${String(e.payload.event)}${e.payload.channel?` (${e.payload.channel})`:''}`:
         e.kind==='GATE_BARRIER'?`Palang: ${String(e.payload.state)} (${String(e.payload.trigger)})`:
         e.kind==='MQTT_GATEWAY'?`MQTT: ${String(e.payload.brokerStatus)} · ${String(e.payload.connectedNodes)} node`:
         e.kind==='ESP32'?`ESP32 ${String(e.payload.sensorType)}: ${String(e.payload.value)}${e.payload.batteryPct!==undefined?` · bat ${e.payload.batteryPct}%`:''}`:
         e.kind==='LED_SIGNAGE'?`LED Signage: ${String(e.payload.displayState)} · ${String(e.payload.displayedQueueCount)} antrean`:
         e.payload.matched?'Cocok dengan data sekolah — tetap wajib verifikasi fisik':'Tidak cocok — perlu tinjauan petugas'}
       </p>
       {e.studentNames?.length?<p className="text-slate-500">Siswa: {e.studentNames.join(', ')}</p>:null}
       {e.pickupRefs?.length?<p className="text-slate-500">Referensi antrean: {e.pickupRefs.join(', ')}</p>:null}
      </div>
     ))}
    </div>
   </div>
  </section>
 );
}

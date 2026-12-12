import {useState} from 'react';
import {
 Award,Bell,Check,CreditCard,Download,ExternalLink,KeyRound,
 RefreshCw,ShieldCheck,ShieldOff,Wifi,WifiOff
} from 'lucide-react';
import {schoolRequest} from '../../services/apiClient.ts';
import {MoveShuttleBusArt} from './MoveIllustrations.tsx';
import {downloadCsv,fmtMoney,fmtTime,moveStatusLabel,moveUi,type BillingData,type DevicesData,type Overview} from './types.ts';

type ActFn=<T=unknown>(path:string,method?:'POST'|'PATCH'|'DELETE',body?:unknown,ok?:string)=>Promise<T|undefined>;

const PLAN_BENEFITS=[
 'Penjemputan & pengantaran sesuai rute terdaftar',
 'Pelacakan armada langsung melalui OpenStreetMap',
 'Notifikasi keberangkatan, kedatangan & status siswa',
 'Peringatan otomatis apabila sinyal GPS terlambat',
 'Dukungan koordinasi petugas sekolah & armada',
];

export function BillingPanel({
 data,billing,busy,token,schoolId,act,onNotify
}:{
 data:Overview;billing:BillingData|null;busy:boolean;token:string;schoolId:string;act:ActFn;
 onNotify?:(m:string,t?:'success'|'error')=>void;
}){
 const [subTab,setSubTab]=useState<'active'|'plans'|'history'>('active');
 const [pkgType,setPkgType]=useState<'ROUND_TRIP'|'PICKUP_ONLY'|'DROPOFF_ONLY'>('ROUND_TRIP');
 const isBillingStaff=data.admin||data.role==='FINANCE_OFFICER';

 if(!billing){
  return (
   <div className="space-y-3">
    <div className="h-28 rounded-3xl bg-violet-100/60 dark:bg-slate-800 animate-pulse"/>
    <div className="h-44 rounded-3xl bg-slate-100 dark:bg-slate-800 animate-pulse"/>
   </div>
  );
 }

 const startCheckout=async(studentId:string,period:string)=>{
  const idempotencyKey=`move_${studentId.slice(0,8)}_${period.replace('-','')}_${Date.now().toString(36)}`;
  await act('billing/checkout','POST',{studentId,period,packageType:pkgType,idempotencyKey},'Tagihan Midtrans Snap disiapkan.');
 };

 const exportReport=async()=>{
  try{
   const rep=await schoolRequest<{items:{id:string;period:string;studentName:string;routeName:string;amount:number;status:string;providerStatus:string;createdAt:string;paidAt:string}[]}>(token,schoolId,'transport/move/billing/report');
   downloadCsv(
    `laporan-shuttle-${billing.period}.csv`,
    ['Order ID','Periode','Siswa','Rute','Nominal','Status','Status Midtrans','Dibuat','Dibayar'],
    rep.items.map(i=>[i.id,i.period,i.studentName,i.routeName,i.amount,moveStatusLabel[i.status]||i.status,i.providerStatus,i.createdAt,i.paidAt])
   );
   onNotify?.('Laporan keuangan shuttle berhasil diunduh (CSV).','success');
  }catch(e){
   onNotify?.(e instanceof Error?e.message:'Gagal mengunduh laporan keuangan.','error');
  }
 };

 const pendingPayments=billing.payments.filter(p=>p.status==='PENDING');

 return (
  <div className="space-y-4">
   {/* Header Card inspired by Mockup Screen 4 */}
   <section className="rounded-3xl border border-indigo-100/90 dark:border-slate-800 bg-gradient-to-br from-white via-violet-50/40 to-indigo-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/30 p-4 sm:p-5 flex items-center justify-between gap-3">
    <div className="min-w-0 space-y-1">
     <h2 className="font-sans text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
      Langganan Jemputan Sekolah
     </h2>
     <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
      Kelola paket transportasi siswa, tagihan bulanan periode {billing.period}, dan pembayaran resmi melalui Midtrans.
     </p>
     <p className="text-[11px] font-semibold text-violet-700 dark:text-violet-300">
      Gateway Midtrans: {billing.enabled?'Aktif (verifikasi server)':'Mode non-transaksi / belum dikonfigurasi'}
     </p>
    </div>
    <div className="shrink-0">
     <MoveShuttleBusArt className="w-20 h-16 sm:w-24 sm:h-20"/>
    </div>
   </section>

   {/* Mandatory Child Safety Guarantee */}
   <div className="rounded-2xl border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/80 dark:bg-emerald-950/40 px-4 py-3 text-xs text-emerald-950 dark:text-emerald-100 flex items-start gap-2.5">
    <ShieldCheck size={17} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"/>
    <span>
     <b>Perlindungan Keselamatan Siswa:</b> {billing.safetyNotice}
    </span>
   </div>

   {/* Segmented 3-Tab Switcher */}
   <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80">
    {([
     ['active',`Paket Aktif (${billing.enrollments.length})`],
     ['plans',`Paket & Tarif (${billing.fares.length})`],
     ['history',`Riwayat (${billing.payments.length})`],
    ] as const).map(([key,label])=>(
     <button
      key={key}
      type="button"
      onClick={()=>setSubTab(key)}
      className={`min-h-[42px] px-2 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer truncate ${
       subTab===key
        ? 'bg-gradient-to-r from-[#5B21B6] to-[#6D28D9] text-white shadow-sm shadow-violet-600/20'
        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
      }`}
     >
      {label}
     </button>
    ))}
   </div>

   {/* SUBTAB 1: PAKET AKTIF */}
   {subTab==='active'&&(
    <div className="space-y-3.5">
     {billing.enrollments.length===0?(
      <div className={`${moveUi.card} text-center py-8`}>
       <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Belum ada siswa yang terdaftar pada rute shuttle.</p>
       <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Hubungi sekolah atau lihat daftar tarif rute yang tersedia.</p>
       <button type="button" onClick={()=>setSubTab('plans')} className={`${moveUi.primary} mt-3`}>Lihat Paket &amp; Tarif</button>
      </div>
     ):(
      billing.enrollments.map(en=>{
       const fare=billing.fares.find(f=>f.routeId===en.routeId);
       const currentPay=billing.payments.find(p=>p.studentId===en.studentId&&p.period===billing.period&&p.status!=='CANCELLED');
       const amount=fare?fare.packages[pkgType]:0;
       return (
        <article key={`${en.studentId}-${en.routeId}`} className={moveUi.card}>
         <div className="rounded-2xl border border-emerald-200/80 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/35 p-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
           <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
            <Award size={19}/>
           </div>
           <div className="min-w-0">
            <p className="text-base font-extrabold text-slate-900 dark:text-white leading-tight">
             {fare?.routeName||'Rute Shuttle Terdaftar'}
            </p>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5">
             {en.studentName||'Siswa'} · Periode {billing.period}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
             Paket: {moveStatusLabel[pkgType]}
            </p>
           </div>
          </div>
          <div className="text-right shrink-0">
           <span className={`inline-block px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
            currentPay?.status==='PAID'
             ? 'bg-emerald-100 dark:bg-emerald-900 text-emerald-800 dark:text-emerald-200'
             : 'bg-amber-100 dark:bg-amber-900/70 text-amber-800 dark:text-amber-200'
           }`}>
            {currentPay?moveStatusLabel[currentPay.status]||currentPay.status:'Terdaftar'}
           </span>
           <p className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white mt-1.5 tabular-nums">
            {fare?fmtMoney(amount):'Tarif belum diatur'}
           </p>
           {fare&&<p className="text-[11px] text-slate-500 dark:text-slate-400">per bulan</p>}
          </div>
         </div>

         {/* Package Type Selector */}
         {data.parent&&fare&&!currentPay&&(
          <div className="grid grid-cols-3 gap-1.5">
           {(['ROUND_TRIP','PICKUP_ONLY','DROPOFF_ONLY'] as const).map(pt=>(
            <button
             key={pt}
             type="button"
             onClick={()=>setPkgType(pt)}
             className={`px-2 py-2 rounded-xl border text-center text-[11px] font-bold transition-colors cursor-pointer ${
              pkgType===pt
               ? 'border-violet-600 bg-violet-50 dark:bg-violet-950/50 text-violet-800 dark:text-violet-200'
               : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
             }`}
            >
             <span className="block">{moveStatusLabel[pt]}</span>
             <span className="block font-mono tabular-nums mt-0.5">{fmtMoney(fare.packages[pt])}</span>
            </button>
           ))}
          </div>
         )}

         <div className="space-y-1.5 px-1">
          <p className="text-xs font-extrabold text-slate-900 dark:text-white">Detail Layanan</p>
          <ul className="space-y-1">
           {PLAN_BENEFITS.map(item=>(
            <li key={item} className="text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2">
             <Check size={14} className="text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5"/>
             <span>{item}</span>
            </li>
           ))}
          </ul>
         </div>

         <div className="flex flex-wrap gap-2 pt-1">
          {data.parent&&fare&&!currentPay&&(
           <button type="button" disabled={busy||!billing.enabled} className={`${moveUi.primary} flex-1`} onClick={()=>void startCheckout(en.studentId,billing.period)}>
            <CreditCard size={15}/> {billing.enabled?'Bayar via Midtrans':'Midtrans belum diaktifkan'}
           </button>
          )}
          {currentPay?.paymentUrl&&(
           <a href={currentPay.paymentUrl} target="_blank" rel="noopener noreferrer" className={`${moveUi.primary} flex-1`}>
            Buka Link Midtrans <ExternalLink size={14}/>
           </a>
          )}
          {currentPay&&currentPay.status==='PENDING'&&(
           <button type="button" disabled={busy||!billing.enabled} className={moveUi.secondary} onClick={()=>void act(`billing/payments/${currentPay.id}/reconcile`,'POST',{},'Status diverifikasi dari server Midtrans.')}>
            <RefreshCw size={14}/> Cek Status
           </button>
          )}
          <button type="button" onClick={()=>setSubTab('history')} className={moveUi.secondary}>Riwayat</button>
         </div>
        </article>
       );
      })
     )}

     {pendingPayments.length>0&&(
      <div className="rounded-2xl border border-indigo-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 text-xs text-slate-600 dark:text-slate-300">
       <b>{pendingPayments.length} tagihan menunggu pembayaran.</b> Anda dapat memeriksa status atau membuka link Midtrans pada tab <b>Riwayat</b>.
      </div>
     )}
    </div>
   )}

   {/* SUBTAB 2: PAKET & TARIF */}
   {subTab==='plans'&&(
    <div className="space-y-4">
     <div className="grid sm:grid-cols-2 gap-3">
      {billing.fares.map(fare=>(
       <article key={fare.id} className={moveUi.card}>
        <div className="flex items-start justify-between gap-2">
         <div>
          <h3 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">{fare.routeName||fare.routeId}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{fare.active?'Tarif aktif':'Nonaktif'}</p>
         </div>
         <p className="text-base font-extrabold text-violet-700 dark:text-violet-300 tabular-nums text-right">
          {fmtMoney(fare.monthlyAmount)}<span className="block text-[10.5px] font-medium text-slate-500">/bln (PP)</span>
         </p>
        </div>
        <div className="grid grid-cols-3 gap-1.5 text-[11px] tabular-nums pt-2 border-t border-slate-100 dark:border-slate-800">
         <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2"><p className="text-slate-500">Pulang-Pergi</p><p className="font-bold">{fmtMoney(fare.packages.ROUND_TRIP)}</p></div>
         <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2"><p className="text-slate-500">Jemput saja</p><p className="font-bold">{fmtMoney(fare.packages.PICKUP_ONLY)}</p></div>
         <div className="rounded-lg bg-slate-50 dark:bg-slate-950 p-2"><p className="text-slate-500">Antar saja</p><p className="font-bold">{fmtMoney(fare.packages.DROPOFF_ONLY)}</p></div>
        </div>
       </article>
      ))}
      {billing.fares.length===0&&<p className="text-sm text-slate-500">Belum ada tarif rute shuttle yang dikonfigurasi.</p>}
     </div>

     <p className="text-xs text-slate-500 dark:text-slate-400 px-1">
      <b>Info Recurring Midtrans:</b> {billing.recurringEvaluation.reason}
     </p>

     {isBillingStaff&&data.routes.length>0&&(
      <form className={moveUi.card} onSubmit={e=>{
       e.preventDefault();
       const fd=new FormData(e.currentTarget);
       void act('billing/fares','POST',{
        routeId:fd.get('routeId'),
        monthlyAmount:Number(fd.get('monthlyAmount')),
        active:true
       },'Tarif bulanan rute disimpan.');
      }}>
       <h3 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">Atur Tarif Bulanan Rute (Admin/Keuangan)</h3>
       <div className="grid sm:grid-cols-3 gap-2.5 items-end">
        <label className={moveUi.label}>
         <span>Rute shuttle</span>
         <select name="routeId" className={moveUi.input} required>
          {data.routes.map(r=><option key={r.id} value={r.id}>{r.routeName} ({r.busNumber})</option>)}
         </select>
        </label>
        <label className={moveUi.label}>
         <span>Tarif pulang-pergi / bulan (Rp)</span>
         <input name="monthlyAmount" type="number" min={500} max={10000000} step={1000} defaultValue={450000} required className={moveUi.input}/>
        </label>
        <button type="submit" disabled={busy} className={moveUi.primary}>Simpan tarif</button>
       </div>
      </form>
     )}
    </div>
   )}

   {/* SUBTAB 3: RIWAYAT & ADMIN REVENUE */}
   {subTab==='history'&&(
    <div className="space-y-4">
     {isBillingStaff&&billing.summary&&(
      <section className={moveUi.card}>
       <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">Ringkasan Pendapatan Shuttle</h3>
        <div className="flex flex-wrap gap-2">
         <button type="button" disabled={busy} className={moveUi.secondary} onClick={()=>void act('billing/generate-monthly','POST',{period:billing.period,packageType:'ROUND_TRIP'},`Tagihan otomatis ${billing.period} diproses.`)}>
          Terbitkan tagihan {billing.period}
         </button>
         <button type="button" disabled={busy} className={moveUi.secondary} onClick={()=>void act('billing/reminders','POST',{period:billing.period},'Pengingat non-punitif dikirim ke wali.')}>
          <Bell size={14}/> Kirim pengingat
         </button>
         <button type="button" className={moveUi.primary} onClick={()=>void exportReport()}>
          <Download size={14}/> Ekspor CSV
         </button>
        </div>
       </div>
       <div className="grid grid-cols-3 gap-2.5 text-xs tabular-nums">
        <div className={moveUi.subCard}><p className="text-slate-500">Lunas ({billing.summary.paidCount})</p><p className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">{fmtMoney(billing.summary.totalPaid)}</p></div>
        <div className={moveUi.subCard}><p className="text-slate-500">Menunggu ({billing.summary.pendingCount})</p><p className="text-base font-extrabold text-amber-700 dark:text-amber-300 mt-0.5">{fmtMoney(billing.summary.totalPending)}</p></div>
        <div className={moveUi.subCard}><p className="text-slate-500">Perlu Review ({billing.summary.reviewCount})</p><p className="text-base font-extrabold text-rose-700 dark:text-rose-300 mt-0.5">{fmtMoney(billing.summary.totalReview)}</p></div>
       </div>
      </section>
     )}

     <section className={moveUi.card}>
      <h3 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">Riwayat Tagihan &amp; Pembayaran</h3>
      {billing.payments.length===0?(
       <p className="text-xs text-slate-500">Belum ada riwayat pembayaran langganan shuttle.</p>
      ):(
       <div className="divide-y divide-slate-100 dark:divide-slate-800">
        {billing.payments.map(pay=>(
         <div key={pay.id} className="py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="space-y-0.5 min-w-0">
           <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{pay.studentName||'Siswa'} · {pay.period}</p>
           <p className="text-slate-500 dark:text-slate-400 tabular-nums truncate">
            {fmtMoney(pay.amount)} · {pay.routeName||pay.routeId} · {pay.providerStatus||pay.checkoutState}
           </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
           <span className={`px-2.5 py-1 rounded-xl font-bold ${
            pay.status==='PAID'
             ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
             : pay.status==='PENDING'
              ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
           }`}>
            {moveStatusLabel[pay.status]||pay.status}
           </span>
           {pay.paymentUrl&&(
            <a href={pay.paymentUrl} target="_blank" rel="noopener noreferrer" className={moveUi.primary}>
             Bayar <ExternalLink size={12}/>
            </a>
           )}
           {pay.status==='PENDING'&&billing.enabled&&(
            <button type="button" disabled={busy} className={moveUi.secondary} onClick={()=>void act(`billing/payments/${pay.id}/reconcile`,'POST',{},'Status diverifikasi dari server Midtrans.')}>
             Rekonsiliasi
            </button>
           )}
          </div>
         </div>
        ))}
       </div>
      )}
     </section>
    </div>
   )}
  </div>
 );
}

export function DevicesPanel({data,devicesData,busy,act}:{data:Overview;devicesData:DevicesData|null;busy:boolean;act:ActFn}){
 const [secret,setSecret]=useState<{name:string;token:string}|null>(null);
 const [kind,setKind]=useState('GPS');
 const devices=devicesData?.devices||[];
 const alerts=devicesData?.alerts||[];
 const events=devicesData?.events||[];

 return (
  <div className="space-y-4">
   {alerts.length>0&&(
    <div role="alert" className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 p-3.5 space-y-1 text-xs text-amber-950 dark:text-amber-100">
     <p className="font-extrabold">Peringatan Perangkat ({alerts.length})</p>
     {alerts.slice(0,5).map((a,i)=><p key={i}><b>{a.deviceName}:</b> {a.message}</p>)}
    </div>
   )}

   {(data.admin||data.role==='SHUTTLE_DRIVER')&&(
    <form className={moveUi.card} onSubmit={async e=>{
     e.preventDefault();
     const form=e.currentTarget;
     const fd=new FormData(form);
     const res=await act<{name:string;secret:string}>('devices','POST',{
      name:fd.get('name'),
      kind:fd.get('kind'),
      routeId:fd.get('routeId')||undefined,
      zoneId:fd.get('zoneId')||undefined,
      viewerUrl:fd.get('viewerUrl')||undefined
     },'Perangkat terdaftar. Simpan token perangkat segera.');
     if(res?.secret)setSecret({name:res.name,token:res.secret});
     form.reset();
    }}>
     <div>
      <h2 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">Registrasi Perangkat IoT &amp; Smart Gate</h2>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
       Integrasi GPS tracker, CCTV IP/NVR (akses terautentikasi tanpa pengenalan wajah anak), RFID, ANPR, sensor parkir, barrier, MQTT, ESP32, dan LED signage.
      </p>
     </div>
     <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
      <label className={moveUi.label}><span>Nama perangkat</span><input name="name" required maxLength={100} placeholder="ANPR Gerbang Utama" className={moveUi.input}/></label>
      <label className={moveUi.label}>
       <span>Jenis perangkat</span>
       <select name="kind" value={kind} onChange={e=>setKind(e.target.value)} className={moveUi.input}>
        {data.role==='SHUTTLE_DRIVER'?(
         <option value="NATIVE">Native Android Driver App</option>
        ):(
         <>
          <option value="GPS">GPS Tracker Hardware</option>
          <option value="CCTV">CCTV IP Camera</option>
          <option value="NVR_VMS">NVR / VMS</option>
          <option value="RFID">RFID Reader</option>
          <option value="ANPR">ANPR Camera</option>
          <option value="PARKING">Parking Occupancy Sensor</option>
          <option value="GATE_BARRIER">Smart Gate Barrier</option>
          <option value="MQTT_GATEWAY">MQTT Gateway</option>
          <option value="ESP32">ESP32 IoT Device</option>
          <option value="LED_SIGNAGE">LED Digital Signage</option>
         </>
        )}
       </select>
      </label>
      {kind==='GPS'&&(
       <label className={moveUi.label}><span>Rute armada</span><select name="routeId" required className={moveUi.input}>{data.routes.map(r=><option key={r.id} value={r.id}>{r.routeName} ({r.busNumber})</option>)}</select></label>
      )}
      {kind!=='GPS'&&kind!=='NATIVE'&&(
       <label className={moveUi.label}><span>Zona gerbang</span><select name="zoneId" required={kind==='PARKING'} className={moveUi.input}><option value="">Opsional</option>{data.zones.map(z=><option key={z.id} value={z.id}>{z.name}</option>)}</select></label>
      )}
      {(kind==='CCTV'||kind==='NVR_VMS')&&(
       <label className={moveUi.label}><span>URL Konsol HTTPS (opsional)</span><input name="viewerUrl" type="url" placeholder="https://nvr.sekolah.sch.id/cam1" className={moveUi.input}/></label>
      )}
     </div>
     <button type="submit" disabled={busy} className={moveUi.primary}>Daftarkan perangkat</button>
     {secret&&(
      <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/60 p-3 text-xs space-y-1">
       <p className="font-bold text-amber-950 dark:text-amber-200">Bearer Token ({secret.name}) — hanya ditampilkan sekali:</p>
       <code className="block font-mono break-all select-all text-slate-900 dark:text-white bg-white/80 dark:bg-slate-900 p-2 rounded-lg">{secret.token}</code>
      </div>
     )}
    </form>
   )}

   <div className="grid sm:grid-cols-2 gap-3">
    {devices.map(d=>(
     <article key={d.id} className={moveUi.card}>
      <div className="flex items-start justify-between gap-2">
       <div className="min-w-0">
        <p className="font-bold text-sm text-slate-900 dark:text-white truncate">{d.name}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">{d.kind} · Seq #{d.lastSequence}{!d.active?' · Dicabut':''}</p>
       </div>
       <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-bold shrink-0 ${
        d.healthStatus==='ONLINE'
         ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
         : d.healthStatus==='DEGRADED'
          ? 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
          : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
       }`}>
        {d.healthStatus==='ONLINE'?<Wifi size={12}/>:<WifiOff size={12}/>} {moveStatusLabel[d.healthStatus]||d.healthStatus}
       </span>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
       Heartbeat terakhir: {fmtTime(d.lastSeenAt)}{d.ageSeconds!==null?` (${d.ageSeconds} dtk lalu)`:''}
      </p>
      {d.active&&(data.admin||data.role==='SHUTTLE_DRIVER')&&(
       <div className="flex flex-wrap gap-2">
        <button
         type="button"
         disabled={busy}
         className={moveUi.secondary}
         onClick={async()=>{
          const res=await act<{name:string;secret:string}>(`devices/${d.id}/rotate`,'POST',{},'Kredensial perangkat dirotasi.');
          if(res?.secret)setSecret({name:res.name,token:res.secret});
         }}
        >
         <KeyRound size={14}/> Rotasi kunci
        </button>
        <button type="button" disabled={busy} className={moveUi.secondary} onClick={()=>void act(`devices/${d.id}/revoke`,'POST',{},'Perangkat dinonaktifkan.')}>
         <ShieldOff size={14}/> Cabut akses
        </button>
       </div>
      )}
     </article>
    ))}
    {devices.length===0&&<p className="text-sm text-slate-500">Belum ada perangkat IoT yang terdaftar.</p>}
   </div>

   {events.length>0&&(
    <section className={moveUi.card}>
     <h3 className="font-sans text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">Log Telemetri 24 Jam Terakhir ({events.length})</h3>
     <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
      {events.slice(0,10).map(ev=>(
       <div key={ev.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
        <span><b>{ev.deviceName||ev.deviceId}</b> ({ev.kind}) · #{ev.sequence}</span>
        <span className="text-slate-500 tabular-nums">{fmtTime(ev.at)}</span>
       </div>
      ))}
     </div>
    </section>
   )}
  </div>
 );
}

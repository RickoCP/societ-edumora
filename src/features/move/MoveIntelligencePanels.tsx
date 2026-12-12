import {useCallback,useEffect,useState} from 'react';
import {Activity,BarChart3,Download,Route as RouteIcon,Sparkles} from 'lucide-react';
import {schoolRequest} from '../../services/apiClient.ts';
import {downloadCsv,moveUi,type Overview,type SlaSummary} from './types.ts';

type SlaReport={summary:SlaSummary;daily:{date:string;total:number;completed:number;cancelled:number;avgWaitMinutes:number|null;slaCompliancePct:number|null}[]};
type FleetVrp={
 routes:{routeId:string;routeName:string;busNumber:string;capacity:number;assignedCount:number;utilizationPct:number;baselineMeters:number;optimizedMeters:number;savedMeters:number;estimatedMinutesSaved:number;missingCoords:number}[];
 transferSuggestions:{studentId:string;fromRouteName:string;toRouteName:string;reason:string;distanceImprovementMeters:number}[];
 summary:{totalRoutes:number;totalAssigned:number;totalCapacity:number;averageUtilizationPct:number;loadSpreadPct:number;totalSavedMeters:number;totalMinutesSaved:number;balanced:boolean};
};
type AssistantReport={
 mode:string;generatedAt:string;advisoryOnly:boolean;safetyNotice:string;
 findings:string[];anomalies:string[];recommendations:string[];
};

export function IntelligenceAnalyticsPanel({token,schoolId,data}:{token:string;schoolId:string;data:Overview}){
 const [days,setDays]=useState<7|30>(7);
 const [sla,setSla]=useState<SlaReport|null>(null);
 const [fleetVrp,setFleetVrp]=useState<FleetVrp|null>(null);
 const [assistant,setAssistant]=useState<AssistantReport|null>(null);
 const [aiMode,setAiMode]=useState<'DAILY_SUMMARY'|'DELAY_ANALYSIS'|'QUEUE_ANOMALY'|'OPERATIONAL_ADVICE'>('DAILY_SUMMARY');
 const [question,setQuestion]=useState('');
 const [busy,setBusy]=useState(false);
 const [err,setErr]=useState('');

 const loadSla=useCallback(async()=>{
  if(!data.operator)return;
  try{setSla(await schoolRequest<SlaReport>(token,schoolId,`transport/move/reports/sla?days=${days}`));setErr('');}
  catch(e){setErr(e instanceof Error?e.message:'Gagal memuat laporan SLA.');}
 },[token,schoolId,days,data.operator]);

 useEffect(()=>{void loadSla();},[loadSla]);

 const runFleetVrp=async()=>{
  setBusy(true);setErr('');
  try{setFleetVrp(await schoolRequest<FleetVrp>(token,schoolId,'transport/move/optimize/fleet',{method:'POST',body:{}}));}
  catch(e){setErr(e instanceof Error?e.message:'Gagal menghitung optimasi armada.');}
  finally{setBusy(false);}
 };

 const runAssistant=async()=>{
  setBusy(true);setErr('');
  try{setAssistant(await schoolRequest<AssistantReport>(token,schoolId,'transport/move/ai/assistant',{method:'POST',body:{mode:aiMode,question:question.trim()||undefined}}));}
  catch(e){setErr(e instanceof Error?e.message:'Gagal menjalankan asisten operasional.');}
  finally{setBusy(false);}
 };

 const qp=data.queuePrediction;
 const maxPeak=Math.max(1,...(qp?.peakHours?.map(h=>h.vehicles)||[1]));

 return (
  <div className="space-y-4">
   {err&&<p className="rounded-xl bg-rose-50 border border-rose-200 text-rose-800 p-3 text-sm" role="alert">{err}</p>}

   {qp&&(
    <section className={moveUi.card}>
     <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
       <h2 className="font-sans text-lg font-bold flex items-center gap-2"><Activity size={20} className="text-violet-700"/> Prediksi Antrean & Analisis Jam Sibuk</h2>
       <p className="text-xs text-slate-500">{qp.calendarImpact?.note} · Confidence: <b>{qp.confidence}</b> {qp.accuracy?.maeVehicles!==null&&qp.accuracy?.maeVehicles!==undefined?`· MAE historis ${qp.accuracy.maeVehicles} mobil (${qp.accuracy.evaluatedDays} hari)`:''}</p>
      </div>
      <span className="text-xs font-semibold text-violet-700 dark:text-violet-300 tabular-nums">Rekomendasi petugas: {qp.recommendations?.recommendedOfficers??1} orang</span>
     </div>

     <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
      {(qp.intervals||[]).map(it=>(
       <div key={it.minutes} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1">
        <div className="flex justify-between items-center text-xs">
         <span className="font-semibold text-slate-500">Interval {it.minutes} menit</span>
         <span className={`font-bold ${it.loadLevel==='KRITIS'?'text-rose-600':it.loadLevel==='PADAT'?'text-amber-600':'text-emerald-600'}`}>{it.loadLevel}</span>
        </div>
        <p className="text-xl font-bold font-mono tabular-nums">{it.expectedVehicles??it.projectedVehicles} <span className="text-xs font-sans font-normal text-slate-500">kendaraan</span></p>
        <p className="text-xs text-slate-500 tabular-nums">Tunggu ~{it.estimatedWaitMinutes??'—'} mnt · Sisa antrean {it.expectedBacklog??'—'}</p>
       </div>
      ))}
     </div>

     {qp.peakHours&&qp.peakHours.length>0&&(
      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
       <p className="text-xs font-semibold text-slate-500">Distribusi Jam Sibuk Historis {qp.busiestWindow?`· Puncak: ${qp.busiestWindow}`:''}</p>
       <div className="space-y-1.5">
        {qp.peakHours.map(h=>(
         <div key={h.window} className="flex items-center gap-3 text-xs tabular-nums">
          <span className="w-24 text-slate-500 shrink-0">{h.window}</span>
          <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
           <div className="h-full bg-violet-600" style={{width:Math.round((h.vehicles/maxPeak)*100)+'%'}}/>
          </div>
          <span className="w-12 text-right font-semibold">{h.vehicles}</span>
         </div>
        ))}
       </div>
      </div>
     )}

     {qp.recommendations?.recommendedSlots?.length?(
      <div className="text-xs text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-2">
       <b>Saran penjadwalan slot:</b> {qp.recommendations.recommendedSlots.join(' · ')}
      </div>
     ):null}
    </section>
   )}

   {data.operator&&(
    <section className={moveUi.card}>
     <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="font-sans text-lg font-bold flex items-center gap-2"><BarChart3 size={20} className="text-violet-700"/> Laporan SLA Penjemputan</h2>
      <div className="flex items-center gap-2">
       <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
        {([7,30] as const).map(d=>(
         <button key={d} type="button" onClick={()=>setDays(d)} className={`px-2.5 py-1 rounded-md text-xs font-semibold ${days===d?'bg-white dark:bg-slate-900 text-violet-700 shadow-xs':'text-slate-600'}`}>{d} hari</button>
        ))}
       </div>
       {sla&&<button type="button" className={moveUi.secondary} onClick={()=>downloadCsv(`sla-penjemputan-${days}hari.csv`,['Tanggal','Total','Selesai','Dibatalkan','Rata2 Tunggu (mnt)','Kepatuhan SLA (%)'],sla.daily.map(r=>[r.date,r.total,r.completed,r.cancelled,r.avgWaitMinutes??'',r.slaCompliancePct??'']))}><Download size={14}/> Ekspor CSV</button>}
      </div>
     </div>
     {!sla?<div className="h-24 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse"/>:(
      <>
       <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"><p className="text-xs text-slate-500">Kepatuhan SLA (&le;{sla.summary.targetMinutes} mnt)</p><p className="text-xl font-bold text-emerald-700 dark:text-emerald-300">{sla.summary.slaCompliancePct!==null?`${sla.summary.slaCompliancePct}%`:'—'}</p></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"><p className="text-xs text-slate-500">Rata-rata tunggu total</p><p className="text-xl font-bold">{sla.summary.avgTotalWaitMinutes!==null?`${sla.summary.avgTotalWaitMinutes} mnt`:'—'}</p></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"><p className="text-xs text-slate-500">Persentil P95</p><p className="text-xl font-bold">{sla.summary.p95TotalWaitMinutes!==null?`${sla.summary.p95TotalWaitMinutes} mnt`:'—'}</p></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"><p className="text-xs text-slate-500">Selesai / Total</p><p className="text-xl font-bold">{sla.summary.completedCount}/{sla.summary.totalRequests}</p></div>
       </div>
       {sla.daily.length>0&&(
        <div className="overflow-x-auto">
         <table className="w-full text-xs text-left">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-slate-500"><tr><th className="py-2 pr-3">Tanggal</th><th className="py-2 pr-3 text-right">Total</th><th className="py-2 pr-3 text-right">Selesai</th><th className="py-2 pr-3 text-right">Rata2 Tunggu</th><th className="py-2 text-right">SLA</th></tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 tabular-nums">
           {sla.daily.map(d=><tr key={d.date}><td className="py-2 pr-3 font-medium">{d.date}</td><td className="py-2 pr-3 text-right">{d.total}</td><td className="py-2 pr-3 text-right">{d.completed}</td><td className="py-2 pr-3 text-right">{d.avgWaitMinutes!==null?`${d.avgWaitMinutes} mnt`:'—'}</td><td className="py-2 text-right">{d.slaCompliancePct!==null?`${d.slaCompliancePct}%`:'—'}</td></tr>)}
          </tbody>
         </table>
        </div>
       )}
      </>
     )}
    </section>
   )}

   {data.admin&&(
    <section className={moveUi.card}>
     <div className="flex flex-wrap items-center justify-between gap-2">
      <div>
       <h2 className="font-sans text-lg font-bold flex items-center gap-2"><RouteIcon size={20} className="text-violet-700"/> AI Route Optimization & Penyeimbangan Armada (CVRP)</h2>
       <p className="text-xs text-slate-500">Analisis kapasitas antar-rute dan penghematan jarak tempuh. Rekomendasi tidak pernah mengubah rute perjalanan aktif secara otomatis.</p>
      </div>
      <button type="button" className={moveUi.primary} disabled={busy} onClick={()=>void runFleetVrp()}>Analisis Optimasi Armada</button>
     </div>
     {fleetVrp&&(
      <div className="space-y-3">
       <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs tabular-nums">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"><p className="text-slate-500">Utilisasi rata-rata</p><b className="text-lg">{fleetVrp.summary.averageUtilizationPct}%</b></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"><p className="text-slate-500">Selisih beban</p><b className="text-lg">{fleetVrp.summary.loadSpreadPct}%</b></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"><p className="text-slate-500">Potensi hemat jarak</p><b className="text-lg">{(fleetVrp.summary.totalSavedMeters/1000).toFixed(2)} km</b></div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"><p className="text-slate-500">Potensi hemat waktu</p><b className="text-lg">±{fleetVrp.summary.totalMinutesSaved} mnt</b></div>
       </div>
       <div className="grid sm:grid-cols-2 gap-2.5">
        {fleetVrp.routes.map(r=>(
         <div key={r.routeId} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-xs space-y-1 tabular-nums">
          <div className="flex justify-between font-semibold text-sm"><span>{r.routeName} ({r.busNumber})</span><span>{r.assignedCount}/{r.capacity} ({r.utilizationPct}%)</span></div>
          <p className="text-slate-500">Estimasi jarak: {(r.baselineMeters/1000).toFixed(1)} → {(r.optimizedMeters/1000).toFixed(1)} km · hemat ±{r.estimatedMinutesSaved} mnt</p>
         </div>
        ))}
       </div>
       {fleetVrp.transferSuggestions.length>0&&(
        <div className="space-y-1.5">
         <p className="text-xs font-semibold">Saran penyeimbangan penumpang antar rute (butuh persetujuan admin):</p>
         {fleetVrp.transferSuggestions.map((s,i)=><p key={i} className="text-xs rounded-lg border border-violet-200 dark:border-violet-900 bg-violet-50/50 dark:bg-violet-950/30 p-2">{s.fromRouteName} → {s.toRouteName}: {s.reason}</p>)}
        </div>
       )}
      </div>
     )}
    </section>
   )}

   {(data.operator||data.teacher)&&(
    <section className={moveUi.card}>
     <div>
      <h2 className="font-sans text-lg font-bold flex items-center gap-2"><Sparkles size={20} className="text-violet-700"/> Asisten Operasional Transportasi</h2>
      <p className="text-xs text-slate-500">Ringkasan harian, analisis keterlambatan, dan deteksi anomali berbasis data aktual sekolah. Tidak mengambil keputusan keselamatan anak secara otomatis.</p>
     </div>
     <div className="flex flex-wrap gap-2">
      <div className="flex gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl overflow-x-auto">
       {([['DAILY_SUMMARY','Ringkasan Harian'],['DELAY_ANALYSIS','Analisis Keterlambatan'],['QUEUE_ANOMALY','Anomali Antrean'],['OPERATIONAL_ADVICE','Saran Operasional']] as const).map(([m,lbl])=>(
        <button key={m} type="button" onClick={()=>setAiMode(m)} className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap ${aiMode===m?'bg-white dark:bg-slate-900 text-violet-700 shadow-xs':'text-slate-600 dark:text-slate-300'}`}>{lbl}</button>
       ))}
      </div>
      <input value={question} onChange={e=>setQuestion(e.target.value)} maxLength={250} placeholder="Pertanyaan operasional opsional..." className="flex-1 min-w-[180px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm min-h-[42px]"/>
      <button type="button" className={moveUi.primary} disabled={busy} onClick={()=>void runAssistant()}>Analisis Sekarang</button>
     </div>
     {assistant&&(
      <div className="rounded-xl border border-violet-200 dark:border-violet-900 bg-violet-50/40 dark:bg-violet-950/30 p-4 space-y-2.5 text-sm">
       <ul className="list-disc pl-5 space-y-1">{assistant.findings.map((f,i)=><li key={i}>{f}</li>)}</ul>
       {assistant.anomalies.length>0&&(
        <div className="space-y-1">
         <p className="text-xs font-bold text-amber-700 dark:text-amber-300">Anomali terdeteksi:</p>
         <ul className="list-disc pl-5 text-xs text-amber-900 dark:text-amber-200 space-y-0.5">{assistant.anomalies.map((a,i)=><li key={i}>{a}</li>)}</ul>
        </div>
       )}
       <div className="space-y-1">
        <p className="text-xs font-bold text-violet-800 dark:text-violet-200">Rekomendasi:</p>
        <ul className="list-disc pl-5 text-xs space-y-0.5">{assistant.recommendations.map((r,i)=><li key={i}>{r}</li>)}</ul>
       </div>
       <p className="text-xs text-slate-500 border-t border-violet-200/70 dark:border-violet-900 pt-2">{assistant.safetyNotice}</p>
      </div>
     )}
    </section>
   )}
  </div>
 );
}

import {useEffect,useState} from 'react';
import {canAccess,shouldRead,type TabId} from '../app/navigation.ts';
type Mode='search'|'notifications'|'actions'|'calendar'|'export'|'help';
type Row={id:string;title:string;detail:string;tab:TabId;date?:string;status?:string};
type Source={tab:TabId;segment:string;path:string;map:(x:any)=>Row;select?:(x:any)=>any[]};
const sources:Source[]=[
 {tab:'students',segment:'students',path:'students',map:x=>({id:x.id,title:x.fullName,detail:x.nis+' · '+(x.classroomName||''),tab:'students'})},
 {tab:'finance',segment:'invoices',path:'invoices',map:x=>({id:x.id,title:x.title,detail:(x.studentName||'')+' · '+x.invoiceNumber,tab:'finance',date:x.dueDate,status:x.status})},
 {tab:'facilities',segment:'documents',path:'documents',map:x=>({id:x.id,title:x.title||x.documentNumber||'Dokumen',detail:x.status||'',tab:'facilities',status:x.status})},
 {tab:'timetables',segment:'timetables',path:'timetables',map:x=>({id:x.id,title:x.subjectName||x.subjectId,detail:[x.dayOfWeek,x.startTime,x.endTime,x.classroomName,x.roomName].filter(Boolean).join(' · '),tab:'timetables'})},
 {tab:'lms',segment:'lms',path:'lms/assignments',map:x=>({id:x.id,title:x.title,detail:x.subjectName||'',tab:'lms',date:x.dueDate})},
 {tab:'cbt',segment:'cbt',path:'cbt/exams',map:x=>({id:x.id,title:x.title,detail:x.subjectName||'',tab:'cbt',status:x.isActive?'AKTIF':'NONAKTIF'})},
 {tab:'ppdb',segment:'admissions',path:'admissions/applications',map:x=>({id:x.id,title:x.candidateName,detail:x.registrationNumber,tab:'ppdb',status:x.status})},
 {tab:'grading',segment:'report-cards',path:'report-cards',map:x=>({id:x.id,title:'Rapor '+(x.studentName||''),detail:x.predicate||'',tab:'grading',status:x.status})},
 {tab:'announcements',segment:'announcements',path:'announcements',map:x=>({id:x.id,title:x.title,detail:x.content,tab:'announcements',date:x.publishedAt})},
 {tab:'library',segment:'library',path:'library/books',map:x=>({id:x.id,title:x.title,detail:x.author+' · '+x.category,tab:'library'})},
 {tab:'canteen_wallet',segment:'canteen',path:'canteen/items',map:x=>({id:x.id,title:x.name,detail:'Rp '+x.price+' · stok '+x.stock,tab:'canteen_wallet'})},
 {tab:'events',segment:'events',path:'events',select:x=>x.events||[],map:x=>({id:x.id,title:x.title,detail:x.location||'',tab:'events',date:x.startAt,status:x.status})}
];
const modes:Record<Mode,string>={search:'Pencarian data',notifications:'Pusat informasi',actions:'Pekerjaan tertunda',calendar:'Agenda sekolah',export:'Ekspor ringkasan',help:'Panduan halaman'};
const csvCell=(v:string)=>'"'+(/^[=+\-@\t\r]/.test(v)?"'":'')+v.replaceAll('"','""')+'"';
const guide:Partial<Record<TabId,string>>={attendance:'Pilih sesi, tandai status setiap siswa, lalu periksa antrean sinkronisasi jika sedang offline.',finance:'Saring tagihan berdasarkan status. Penerbitan tagihan hanya tersedia kepada petugas yang berwenang.',cbt:'Siswa memasukkan token dari guru. Pilih nomor soal, periksa jawaban, lalu kirim. Jawaban disimpan per soal di server; batas waktu mengikuti sesi server.',grading:'Pilih asesmen dan siswa untuk input nilai. Persetujuan serta publikasi rapor hanya oleh pengguna berwenang.',portals:'Gunakan ringkasan yang sesuai dengan peran Anda. Orang tua dapat memilih anak terkait.',timetables:'Pilih hari untuk mempersempit jadwal.',events:'Pilih bulan dan buka kegiatan untuk melihat detail atau pendaftaran.'};
export default function WorkspaceUtilities({token,schoolId,role,modules,demo,currentTab,onNavigate}:{token:string;schoolId:string;role:string;modules:string[];demo:boolean;currentTab:TabId;onNavigate:(tab:TabId,record?:string)=>void}){
 const [mode,setMode]=useState<Mode>('search');
 const [query,setQuery]=useState('');
 const [rows,setRows]=useState<Row[]>([]);
 const [error,setError]=useState('');
 const [busy,setBusy]=useState(false);
 const [searched,setSearched]=useState(false);
 const [online,setOnline]=useState(navigator.onLine);
 useEffect(()=>{const change=()=>setOnline(navigator.onLine);window.addEventListener('online',change);window.addEventListener('offline',change);return()=>{window.removeEventListener('online',change);window.removeEventListener('offline',change);};},[]);
 useEffect(()=>{
   setRows([]);setSearched(false);setError('');
   if(mode==='help'||mode==='search'&&!query.trim())return;
   const controller=new AbortController();
   const allowed=sources.filter(s=>canAccess(s.tab,role,modules,demo,true)&&(s.tab==='events'||s.tab==='library'&&modules.includes('M17')||s.tab==='canteen_wallet'&&modules.includes('M13')||shouldRead(s.tab,s.segment,role,modules,demo)));
   const selected=allowed.filter(s=>mode==='notifications'?s.tab==='announcements'||s.tab==='events':mode==='actions'?['finance','ppdb','grading','lms'].includes(s.tab):mode==='calendar'?['timetables','lms','events'].includes(s.tab):mode==='export'?s.tab===currentTab:true);
   const timer=window.setTimeout(async()=>{
     setBusy(true);const failures:string[]=[];
     try{
       const result=await Promise.all(selected.map(async(s)=>{
         try{const res=await fetch('/api/v1/schools/'+encodeURIComponent(schoolId)+'/'+s.path,{headers:{Authorization:'Bearer '+token},signal:controller.signal});if(!res.ok)throw Error(String(res.status));const j=await res.json();return (s.select?s.select(j.data):Array.isArray(j.data)?j.data:[]).map(s.map);}
         catch(e){if(!controller.signal.aborted)failures.push(s.tab);return [];}
       }));
       if(!controller.signal.aborted){setRows(result.flat().filter(r=>mode!=='search'||[r.title,r.detail,r.status].join(' ').toLowerCase().includes(query.trim().toLowerCase())).filter(r=>mode!=='actions'||r.tab==='finance'&&r.status!=='PAID'||r.tab==='ppdb'&&!['ENROLLED','REJECTED'].includes(r.status||'')||r.tab==='grading'&&['DRAFT','APPROVED'].includes(r.status||'')||r.tab==='lms'&&r.date&&Date.parse(r.date)>=Date.now()).slice(0,200));setError(failures.length?'Sebagian sumber tidak tersedia.':'');setSearched(true);}
     }finally{if(!controller.signal.aborted)setBusy(false);}
   },mode==='search'?350:0);
   return()=>{clearTimeout(timer);controller.abort();setBusy(false);};
 },[mode,query,token,schoolId,role,currentTab,modules.join(','),demo]);
 const visible=rows.filter(r=>!query.trim()||mode!=='search'||[r.title,r.detail,r.status].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
 const download=()=>{const csv=[['Judul','Keterangan','Status','Tanggal'],...visible.map(r=>[r.title,r.detail,r.status||'',r.date||''])].map(r=>r.map(csvCell).join(',')).join('\r\n');const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='edumora-ringkasan.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 return <section className="space-y-3 border rounded-xl p-3 bg-white dark:bg-slate-900">
   <div className="flex items-center justify-between"><h2 className="font-semibold text-sm">Produktivitas workspace</h2><span role="status" className={'text-xs '+(online?'text-emerald-700 dark:text-emerald-400':'text-amber-700 dark:text-amber-300')}>{online?'Online':'Offline'}</span></div>
   <div className="flex flex-wrap gap-2">{(Object.entries(modes) as [Mode,string][]).map(([id,label])=><button key={id} aria-current={mode===id?'page':undefined} className={'rounded-lg border px-3 py-2 text-xs '+(id===mode?'bg-indigo-950 text-white':'')} onClick={()=>{setMode(id);setQuery('');}}>{label}</button>)}</div>
   {mode==='search'&&<input aria-label="Cari data sekolah" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Nama, tagihan, dokumen, materi…" className="w-full rounded-lg border p-2 text-sm"/>}
   {mode==='help'?<p className="text-sm">{guide[currentTab]||'Pilih kategori pada menu, lalu tab yang sesuai. Filter data dan gunakan tindakan yang tersedia berdasarkan peran dan paket sekolah.'}</p>:<>
   {busy&&<p role="status" className="text-xs">Memuat data…</p>}{error&&<p role="alert" className="text-xs text-amber-700">{error}</p>}
   {!busy&&searched&&visible.length===0&&<p className="text-xs text-slate-500">Tidak ada data yang cocok atau tersedia untuk halaman/peran ini.</p>}
   {mode==='export'&&visible.length>0&&<button onClick={download} className="border rounded-lg p-2 text-sm">Unduh CSV ringkasan ({visible.length})</button>}
   <div className="max-h-64 overflow-y-auto divide-y">{visible.slice(0,30).map(r=><button key={r.tab+':'+r.id} className="block w-full text-left py-2 text-sm" onClick={()=>onNavigate(r.tab,r.id)}><span className="font-medium">{r.title}</span><span className="block text-xs text-stone-500 line-clamp-2">{[r.detail,r.date,r.status].filter(Boolean).join(' · ')}</span></button>)}</div></>}
 </section>;
}

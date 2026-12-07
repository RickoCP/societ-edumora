import {useEffect,useState} from 'react';
export default function KnowledgePanel({token,schoolId}:{token:string;schoolId:string}){
 const [rows,setRows]=useState<any[]>([]),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const base='/api/v1/schools/'+encodeURIComponent(schoolId)+'/knowledge/documents';
 const api=async(path='',body?:unknown)=>{const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});const j=await r.json();if(!r.ok)throw Error(j.error?.message||'Permintaan gagal');return j.data;};
 const refresh=()=>api().then(setRows);
 useEffect(()=>{let active=true;api().then(r=>{if(active)setRows(r);}).catch(e=>{if(active)setMessage(String(e));});return ()=>{active=false;};},[token,schoolId]);
 const run=async(fn:()=>Promise<void>)=>{setBusy(true);setMessage('');try{await fn();await refresh();}catch(e){setMessage(e instanceof Error?e.message:'Permintaan gagal');}finally{setBusy(false);}};
 const field='w-full border rounded-lg p-2.5 bg-white dark:bg-slate-800';
 return <section className="rounded-xl border bg-white dark:bg-slate-900 p-4 space-y-3"><h2 className="font-bold">Pusat pengetahuan sekolah</h2><p className="text-sm">Sumber untuk AI. Jangan masukkan data pribadi siswa; indexing dapat mengirim isi dokumen ke provider embedding yang dikonfigurasi.</p>
 <form className="grid sm:grid-cols-2 gap-2" onSubmit={e=>{e.preventDefault();const form=e.currentTarget,f=Object.fromEntries(new FormData(form));run(async()=>{await api('',f);form.reset();setMessage('Dokumen disimpan.');});}}>
 <label>Judul<input name="title" className={field} required minLength={3} maxLength={150}/></label><label>Kategori<select name="category" className={field}>{['SOP','POLICY','REGULATION','CURRICULUM_GUIDE'].map(x=><option key={x}>{x}</option>)}</select></label>
 <label className="sm:col-span-2">Isi<textarea name="content" className={field} required minLength={20} maxLength={30000} rows={5}/></label>
 <label>Akses<select name="accessRole" className={field} defaultValue="MANAGEMENT_ONLY">{['MANAGEMENT_ONLY','STAFF_ONLY','ALL'].map(x=><option key={x}>{x}</option>)}</select></label><button disabled={busy} className="bg-indigo-700 text-white rounded-lg p-2">Simpan dokumen</button></form>
 {message&&<p role="status" className="text-sm">{message}</p>}
 <div className="space-y-2">{rows.map(d=><article key={d.id} className="border rounded p-3 flex items-center justify-between gap-2 flex-wrap"><div><strong>{d.title}</strong><p className="text-xs">{d.category} · {d.accessRole}</p></div><button className="border rounded px-3 py-2 text-sm" disabled={busy} onClick={()=>{if(window.confirm('Indeks dokumen melalui provider embedding yang dikonfigurasi?'))run(async()=>{const result=await api('/'+encodeURIComponent(d.id)+'/index',{});setMessage(result.chunks+' chunk terindeks.');});}}>Buat indeks semantik</button></article>)}</div>
 </section>;
}

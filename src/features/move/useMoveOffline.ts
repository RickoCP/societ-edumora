import {useCallback,useRef,useState} from 'react';
import {openScopedVault,vaultScope} from '../../lib/offline-vault.ts';
import {schoolRequest} from '../../services/apiClient.ts';
export type MoveOfflineItem={clientId:string;kind:'READY'|'BOARD'|'ABSENT';resourceId:string;studentId:string;at:number;verified:true};
const validate=(value:unknown):value is MoveOfflineItem[]=>Array.isArray(value)&&value.length<=50&&value.every(v=>v&&typeof v.clientId==='string'&&['READY','BOARD','ABSENT'].includes(v.kind)&&typeof v.resourceId==='string'&&v.resourceId.length<=120&&typeof v.studentId==='string'&&v.studentId.length<=120&&Number.isFinite(v.at)&&v.verified===true);
type Vault=Awaited<ReturnType<typeof openScopedVault<MoveOfflineItem>>>;
export function useMoveOffline(token:string,schoolId:string,scope:{tenantId:string;userId:string;role:string}|null,refresh:()=>Promise<void>){
 const [items,setItems]=useState<MoveOfflineItem[]>([]),[unlocked,setUnlocked]=useState(false),[status,setStatus]=useState(''),[working,setWorking]=useState(false);
 const vault=useRef<Vault|null>(null),queue=useRef<MoveOfflineItem[]>([]),inFlight=useRef(false);
 const unlock=async(passphrase:string)=>{if(!scope||inFlight.current)return;inFlight.current=true;setWorking(true);try{vault.current=await openScopedVault<MoveOfflineItem>('move:'+vaultScope(scope.tenantId,schoolId,scope.userId,scope.role),passphrase,validate);queue.current=vault.current.items;setItems(queue.current);setUnlocked(true);setStatus('Arsip terenkripsi terbuka.');}catch(e){setStatus(e instanceof Error?e.message:'Gagal membuka arsip.');}finally{inFlight.current=false;setWorking(false);}};
 const enqueue=async(kind:MoveOfflineItem['kind'],resourceId:string,studentId:string)=>{
  if(!vault.current||inFlight.current){setStatus('Buka arsip offline terlebih dahulu.');return false;}
  if(queue.current.some(i=>i.resourceId===resourceId&&i.studentId===studentId&&i.kind===kind)){setStatus('Sudah ada di antrean offline.');return true;}
  inFlight.current=true;setWorking(true);try{const next=[...queue.current,{clientId:crypto.randomUUID(),kind,resourceId,studentId,at:Date.now(),verified:true as const}];await vault.current.save(next);queue.current=next;setItems(next);setStatus('Tersimpan lokal; belum dikonfirmasi server.');return true;}catch(e){setStatus(e instanceof Error?e.message:'Gagal menyimpan.');return false;}finally{inFlight.current=false;setWorking(false);}
 };
 const sync=useCallback(async()=>{
  if(!vault.current||inFlight.current||!queue.current.length)return;
  inFlight.current=true;setWorking(true);try{const r=await schoolRequest<{results:{clientId:string;result:string}[]}>(token,schoolId,'transport/move/offline-sync',{body:{items:queue.current}});const done=new Set(r.results.map(e=>e.clientId)),conflicts=r.results.filter(e=>e.result==='CONFLICT').length;const remaining=queue.current.filter(i=>!done.has(i.clientId));await vault.current.save(remaining);queue.current=remaining;setItems(remaining);setStatus(`Sinkronisasi: ${r.results.length-conflicts} diterima, ${conflicts} konflik (tinjau ulang kondisi siswa dengan petugas).`);await refresh();}catch(e){setStatus(e instanceof Error?e.message:'Sinkronisasi gagal. Data tetap tersimpan.');}finally{inFlight.current=false;setWorking(false);}
 },[token,schoolId,refresh]);
 return {items,unlocked,working,status,unlock,enqueue,sync};
}

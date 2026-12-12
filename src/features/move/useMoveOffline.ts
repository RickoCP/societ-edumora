import {useCallback,useEffect,useRef,useState} from 'react';
import {openScopedVault,vaultScope} from '../../lib/offline-vault.ts';
import {schoolRequest} from '../../services/apiClient.ts';

export type OfflineItemStatus='PENDING'|'SYNCING'|'SYNCHRONIZED'|'CONFLICT';
export type MoveOfflineItem={
 clientId:string;
 kind:'READY'|'BOARD'|'ABSENT';
 resourceId:string;
 studentId:string;
 studentName?:string;
 at:number;
 verified:true;
 state?:OfflineItemStatus;
};
export type OfflineManifestSnapshot={
 savedAt:number;
 expiresAt:number;
 pickups:{id:string;queueCode?:string;students:{id:string;name:string;ready:boolean}[]}[];
 trips:{id:string;routeName:string;direction:string;passengers:{studentId:string;name:string;pickupPoint:string;dropoffPoint:string;status:string}[]}[];
};
export type OfflineConflict={clientId:string;kind:string;studentId:string;studentName?:string;at:number;reason:string};

const MANIFEST_TTL_MS=8*3600000;
const validate=(value:unknown):value is MoveOfflineItem[]=>Array.isArray(value)&&value.length<=50&&value.every(v=>v&&typeof v.clientId==='string'&&['READY','BOARD','ABSENT'].includes(v.kind)&&typeof v.resourceId==='string'&&v.resourceId.length<=120&&typeof v.studentId==='string'&&v.studentId.length<=120&&Number.isFinite(v.at)&&v.verified===true);
const validateManifest=(value:unknown):value is OfflineManifestSnapshot[]=>Array.isArray(value)&&value.length<=1&&value.every(v=>v&&typeof v.savedAt==='number'&&typeof v.expiresAt==='number'&&Array.isArray(v.pickups)&&Array.isArray(v.trips));

type Vault=Awaited<ReturnType<typeof openScopedVault<MoveOfflineItem>>>;
type ManifestVault=Awaited<ReturnType<typeof openScopedVault<OfflineManifestSnapshot>>>;

export function useMoveOffline(
 token:string,
 schoolId:string,
 scope:{tenantId:string;userId:string;role:string}|null,
 refresh:()=>Promise<void>
){
 const [items,setItems]=useState<MoveOfflineItem[]>([]);
 const [conflicts,setConflicts]=useState<OfflineConflict[]>([]);
 const [syncedCount,setSyncedCount]=useState(0);
 const [manifest,setManifest]=useState<OfflineManifestSnapshot|null>(null);
 const [online,setOnline]=useState(()=>typeof navigator==='undefined'?true:navigator.onLine);
 const [unlocked,setUnlocked]=useState(false);
 const [status,setStatus]=useState('');
 const [working,setWorking]=useState(false);
 const [retryAttempt,setRetryAttempt]=useState(0);

 const vault=useRef<Vault|null>(null);
 const manifestVault=useRef<ManifestVault|null>(null);
 const queue=useRef<MoveOfflineItem[]>([]);
 const inFlight=useRef(false);
 const retryTimer=useRef<number|null>(null);

 useEffect(()=>{
  const onOnline=()=>setOnline(true);
  const onOffline=()=>setOnline(false);
  window.addEventListener('online',onOnline);
  window.addEventListener('offline',onOffline);
  return()=>{window.removeEventListener('online',onOnline);window.removeEventListener('offline',onOffline);};
 },[]);

 const unlock=async(passphrase:string)=>{
  if(!scope||inFlight.current)return;
  inFlight.current=true;setWorking(true);
  try{
   const baseScope=vaultScope(scope.tenantId,schoolId,scope.userId,scope.role);
   vault.current=await openScopedVault<MoveOfflineItem>('move:'+baseScope,passphrase,validate);
   manifestVault.current=await openScopedVault<OfflineManifestSnapshot>('move-manifest:'+baseScope,passphrase,validateManifest);
   queue.current=vault.current.items.map(i=>({...i,state:i.state||'PENDING'}));
   setItems(queue.current);
   const cached=manifestVault.current.items[0];
   if(cached&&cached.expiresAt>Date.now())setManifest(cached);
   else{setManifest(null);if(cached)await manifestVault.current.save([]);}
   setUnlocked(true);
   setStatus(queue.current.length?`Arsip terbuka · ${queue.current.length} antrean siap disinkronkan.`:'Arsip terenkripsi terbuka.');
  }catch(e){setStatus(e instanceof Error?e.message:'Gagal membuka arsip.');}
  finally{inFlight.current=false;setWorking(false);}
 };

 const cacheManifest=useCallback(async(snapshot:{pickups:OfflineManifestSnapshot['pickups'];trips:OfflineManifestSnapshot['trips']})=>{
  if(!manifestVault.current)return;
  const now=Date.now();
  const next:OfflineManifestSnapshot={savedAt:now,expiresAt:now+MANIFEST_TTL_MS,pickups:snapshot.pickups.slice(0,80),trips:snapshot.trips.slice(0,20)};
  try{await manifestVault.current.save([next]);setManifest(next);}catch{}
 },[]);

 const enqueue=async(kind:MoveOfflineItem['kind'],resourceId:string,studentId:string,studentName?:string)=>{
  if(!vault.current||inFlight.current){setStatus('Buka arsip offline terlebih dahulu.');return false;}
  if(queue.current.some(i=>i.resourceId===resourceId&&i.studentId===studentId&&i.kind===kind)){setStatus('Sudah ada di antrean offline.');return true;}
  inFlight.current=true;setWorking(true);
  try{
   const item:MoveOfflineItem={clientId:crypto.randomUUID(),kind,resourceId,studentId,studentName,at:Date.now(),verified:true,state:'PENDING'};
   const next=[...queue.current,item];
   await vault.current.save(next);
   queue.current=next;setItems(next);
   setStatus('Tersimpan lokal (PENDING); belum dikonfirmasi server.');
   return true;
  }catch(e){setStatus(e instanceof Error?e.message:'Gagal menyimpan.');return false;}
  finally{inFlight.current=false;setWorking(false);}
 };

 const sync=useCallback(async(attempt=0)=>{
  if(!vault.current||inFlight.current||!queue.current.length)return;
  if(typeof navigator!=='undefined'&&!navigator.onLine){setStatus('Perangkat masih offline; sinkronisasi otomatis saat terhubung.');return;}
  if(retryTimer.current){window.clearTimeout(retryTimer.current);retryTimer.current=null;}
  inFlight.current=true;setWorking(true);
  setItems(queue.current.map(i=>({...i,state:'SYNCING'})));
  try{
   const payloadItems=queue.current.map(({clientId,kind,resourceId,studentId,at,verified})=>({clientId,kind,resourceId,studentId,at,verified}));
   const r=await schoolRequest<{results:{clientId:string;result:'APPLIED'|'ALREADY_APPLIED'|'CONFLICT'}[]}>(token,schoolId,'transport/move/offline-sync',{body:{items:payloadItems}});
   const resultMap=new Map(r.results.map(e=>[e.clientId,e.result]));
   const newConflicts:OfflineConflict[]=[];
   let accepted=0;
   for(const item of queue.current){
    const res=resultMap.get(item.clientId);
    if(res==='CONFLICT'){
     newConflicts.push({clientId:item.clientId,kind:item.kind,studentId:item.studentId,studentName:item.studentName,at:item.at,reason:'Status siswa/perjalanan di server sudah berubah. Verifikasi ulang secara fisik.'});
    }else if(res==='APPLIED'||res==='ALREADY_APPLIED'){accepted++;}
   }
   const done=new Set(r.results.map(e=>e.clientId));
   const remaining=queue.current.filter(i=>!done.has(i.clientId));
   await vault.current.save(remaining);
   queue.current=remaining;
   setItems(remaining);
   setRetryAttempt(0);
   if(accepted)setSyncedCount(c=>c+accepted);
   if(newConflicts.length)setConflicts(old=>[...newConflicts,...old].slice(0,20));
   setStatus(`Sinkronisasi selesai: ${accepted} SYNCHRONIZED, ${newConflicts.length} CONFLICT.`);
   await refresh();
  }catch(e){
   setItems(queue.current.map(i=>({...i,state:'PENDING'})));
   const nextAttempt=attempt+1;
   setRetryAttempt(nextAttempt);
   if(nextAttempt<=5&&typeof navigator!=='undefined'&&navigator.onLine){
    const delay=Math.min(60000,5000*(2**(nextAttempt-1)));
    setStatus(`Sinkronisasi gagal (${e instanceof Error?e.message:'jaringan'}). Coba otomatis #${nextAttempt} dalam ${Math.round(delay/1000)} dtk.`);
    retryTimer.current=window.setTimeout(()=>void sync(nextAttempt),delay);
   }else{
    setStatus(e instanceof Error?e.message:'Sinkronisasi gagal. Data tetap aman di arsip lokal.');
   }
  }finally{inFlight.current=false;setWorking(false);}
 },[token,schoolId,refresh]);

 useEffect(()=>()=>{if(retryTimer.current)window.clearTimeout(retryTimer.current);},[]);

 const dismissConflict=(clientId:string)=>setConflicts(old=>old.filter(c=>c.clientId!==clientId));
 const clearConflicts=()=>setConflicts([]);

 return {items,conflicts,syncedCount,manifest,online,unlocked,working,retryAttempt,status,unlock,enqueue,sync,cacheManifest,dismissConflict,clearConflicts};
}

// Only encrypted mutation IDs/statuses are persisted. Never store session tokens or rosters.
export type OfflineItem={sessionId:string;studentId:string;status:string};
type Envelope={version:1;salt:string;iv:string;cipher:string;expiresAt:number};
const bytes=(value:string)=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
const encode=(value:Uint8Array)=>btoa(String.fromCharCode(...value));
const utf8=new TextEncoder();
export const vaultScope=(tenantId:string,schoolId:string,userId:string,role:string)=>JSON.stringify([tenantId,schoolId,userId,role]);
export async function vaultStorageKey(scope:string){return 'edumora:attendance:v1:'+encode(new Uint8Array(await crypto.subtle.digest('SHA-256',utf8.encode(scope))));}
function validItems(value:unknown):value is OfflineItem[]{
 return Array.isArray(value)&&value.length<=100&&value.every(v=>v&&typeof v.sessionId==='string'&&v.sessionId.length<=150&&typeof v.studentId==='string'&&v.studentId.length<=150&&['HADIR','TERLAMBAT','SAKIT','IZIN','ALFA'].includes(v.status));
}
async function derive(passphrase:string,salt:Uint8Array<ArrayBuffer>){
 if(passphrase.length<16||passphrase.length>256)throw Error('Gunakan frasa sandi offline minimal 16 karakter.');
 return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},await crypto.subtle.importKey('raw',utf8.encode(passphrase),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function openVault(scope:string,passphrase:string,storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>=localStorage){
 return openScopedVault<OfflineItem>(scope,passphrase,validItems,storage);
}
export async function openScopedVault<T>(scope:string,passphrase:string,validate:(value:unknown)=>value is T[],storage:Pick<Storage,'getItem'|'setItem'|'removeItem'>=localStorage){
 const storageKey=await vaultStorageKey(scope);let raw=storage.getItem(storageKey);
 let envelope:Envelope|undefined;
 if(raw){try{envelope=JSON.parse(raw);if(envelope?.version!==1||!Number.isFinite(envelope.expiresAt))throw Error();}catch{throw Error('Arsip offline tidak valid.');}
  if(envelope!.expiresAt<=Date.now()){storage.removeItem(storageKey);raw=null;envelope=undefined;}}
 const salt=envelope?bytes(envelope.salt):crypto.getRandomValues(new Uint8Array(16));if(salt.length!==16)throw Error('Arsip offline tidak valid.');
 const key=await derive(passphrase,salt);
 let items:T[]=[];
 let expiry=envelope?.expiresAt;
 if(envelope){try{const plaintext=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(envelope.iv),additionalData:utf8.encode(scope+':'+envelope.expiresAt)},key,bytes(envelope.cipher));items=JSON.parse(new TextDecoder().decode(plaintext));if(!validate(items))throw Error();}catch{throw Error('Frasa sandi salah atau arsip rusak.');}}
 return {items,async save(next:T[]){
  if(!validate(next))throw Error('Antrean tidak valid.');
  if(storage.getItem(storageKey)!==raw)throw Error('Arsip berubah di tab lain. Buka ulang arsip.');
  if(!next.length){storage.removeItem(storageKey);raw=null;expiry=undefined;return;}
  if(expiry&&expiry<=Date.now())throw Error('Arsip kedaluwarsa; sinkronkan presensi.');
  expiry??=Date.now()+72*3600000;
  const iv=crypto.getRandomValues(new Uint8Array(12)),cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:utf8.encode(scope+':'+expiry)},key,utf8.encode(JSON.stringify(next)));
  if(storage.getItem(storageKey)!==raw)throw Error('Arsip berubah di tab lain. Buka ulang arsip.');
  const nextRaw=JSON.stringify({version:1,salt:encode(salt),iv:encode(iv),cipher:encode(new Uint8Array(cipher)),expiresAt:expiry});storage.setItem(storageKey,nextRaw);raw=nextRaw;
 }};
}

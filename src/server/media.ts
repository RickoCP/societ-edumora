import {createHash,randomUUID} from 'node:crypto';
import {createConnection} from 'node:net';
import {S3Client,PutObjectCommand,GetObjectCommand,DeleteObjectCommand,ListObjectsV2Command} from '@aws-sdk/client-s3';
import {z} from 'zod';
import type {Router,RequestHandler} from 'express';
import type {AuthContext} from './auth.ts';
import {db} from './db.ts';
import {demoMode,deny,planFor} from './scope.ts';
export interface MediaAsset {id:string;tenantId:string;schoolId:string;objectKey:string;name:string;contentType:string;size:number;sha256:string;createdBy:string;createdAt:string;deletedAt?:string;purgeAfter?:string}
const max=5*1024*1024;
const quota:Record<string,number>={BASIC:100*1024**2,PRO:1024**3,FOUNDATION:5*1024**3,ENTERPRISE:20*1024**3};
// Strictly isolated in-memory blob store used ONLY in Preview/Demo when S3 is not configured.
// Stored lazily via globalThis to avoid TDZ errors under circular imports (db.ts -> demo-seed-enrichment.ts -> media.ts).
function getDemoBlobStore(): Map<string, Buffer> {
  const g = globalThis as { __edumoraDemoBlobStore?: Map<string, Buffer> };
  if (!g.__edumoraDemoBlobStore) g.__edumoraDemoBlobStore = new Map<string, Buffer>();
  return g.__edumoraDemoBlobStore;
}
export function seedDemoMediaBlob(objectKey:string,buffer:Buffer){getDemoBlobStore().set(objectKey,buffer);}
const EICAR_SIGNATURE='X5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*';
export function validMedia(buffer:Buffer,type:string){
 return type==='application/pdf'?buffer.subarray(0,5).toString()==='%PDF-':type==='image/png'?buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):type==='image/jpeg'?buffer.subarray(0,3).equals(Buffer.from([255,216,255])):false;
}
export async function scanMedia(buffer:Buffer,host:string,port:number):Promise<boolean>{
 if(buffer.length>max)throw Error('File exceeds scanning limit');
 return new Promise((resolve,reject)=>{
  const socket=createConnection({host,port});let response='',finished=false;
  const finish=(err?:Error,clean=false)=>{if(finished)return;finished=true;socket.destroy();err?reject(err):resolve(clean);};
  socket.setTimeout(10000);socket.on('timeout',()=>finish(Error('Scanner timeout')));socket.on('error',e=>finish(e));socket.on('end',()=>finish(Error('Incomplete scanner response')));
  socket.on('connect',()=>{socket.write('zINSTREAM\0');for(let offset=0;offset<buffer.length;offset+=65536){const chunk=buffer.subarray(offset,offset+65536),len=Buffer.alloc(4);len.writeUInt32BE(chunk.length);socket.write(len);socket.write(chunk);}socket.write(Buffer.alloc(4));});
  socket.on('data',data=>{response+=data.toString();if(response.length>2048)return finish(Error('Scanner response invalid'));if(response.includes('\0')||response.includes('\n')){const result=response.trim().replace(/\0/g,'');if(result.endsWith(': OK'))finish(undefined,true);else if(result.endsWith(' FOUND'))finish(undefined,false);else finish(Error('Scanner failure'));}});
 });
}
export function scanMediaDemo(buffer:Buffer):boolean{
 return !buffer.toString('latin1').includes(EICAR_SIGNATURE);
}
const config=()=>({bucket:process.env.EDUMORA_S3_BUCKET?.trim()||undefined,host:process.env.CLAMAV_HOST?.trim()||undefined,port:Number(process.env.CLAMAV_PORT||3310)});
function s3(){return new S3Client({region:process.env.EDUMORA_S3_REGION||'us-east-1',endpoint:process.env.EDUMORA_S3_ENDPOINT||undefined,forcePathStyle:!!process.env.EDUMORA_S3_ENDPOINT,maxAttempts:2});}
export type MediaCategory = 'KURIKULUM' | 'SOP' | 'REGULASI' | 'PANDUAN' | 'LAPORAN' | 'LAINNYA';
export type MediaAccessScope = 'ALL_STAFF' | 'MANAGEMENT_ONLY' | 'PUBLIC_LINK';
interface MediaMeta {category:MediaCategory;folder:string;accessScope:MediaAccessScope}
const mediaMetaStore=new Map<string,MediaMeta>();
const schoolFoldersStore=new Map<string,string[]>();
const defaultFolders=['Dokumen Umum','Kurikulum & Akademik','SOP & Keselamatan','Publikasi & PPDB'];
function inferCategory(name:string):MediaCategory{
 const lower=name.toLowerCase();
 if(lower.includes('kurikulum')||lower.includes('kalender')||lower.includes('silabus')||lower.includes('rpp'))return 'KURIKULUM';
 if(lower.includes('sop')||lower.includes('evakuasi')||lower.includes('keselamatan')||lower.includes('prosedur'))return 'SOP';
 if(lower.includes('regulasi')||lower.includes('sk_')||lower.includes('peraturan')||lower.includes('pdp'))return 'REGULASI';
 if(lower.includes('pedoman')||lower.includes('panduan')||lower.includes('manual'))return 'PANDUAN';
 if(lower.includes('laporan')||lower.includes('rekap')||lower.includes('rapbs')||lower.includes('audit'))return 'LAPORAN';
 return 'LAINNYA';
}
function inferFolder(cat:MediaCategory):string{
 if(cat==='KURIKULUM'||cat==='PANDUAN')return 'Kurikulum & Akademik';
 if(cat==='SOP'||cat==='REGULASI')return 'SOP & Keselamatan';
 return 'Dokumen Umum';
}
function metaKey(tenantId:string,schoolId:string,fileId:string){return tenantId+':'+schoolId+':'+fileId;}
function folderKey(tenantId:string,schoolId:string){return tenantId+':'+schoolId;}
function getFileMeta(f:MediaAsset):MediaMeta{
 const existing=mediaMetaStore.get(metaKey(f.tenantId,f.schoolId,f.id));
 if(existing)return existing;
 const cat=inferCategory(f.name);
 return {category:cat,folder:inferFolder(cat),accessScope:'ALL_STAFF'};
}
function getSchoolFolders(tenantId:string,schoolId:string):string[]{
 const custom=schoolFoldersStore.get(folderKey(tenantId,schoolId))||[];
 return Array.from(new Set([...defaultFolders,...custom]));
}
export function attachMediaRoutes(router:Router,requireAuth:RequestHandler){
 router.get('/schools/:schoolId/media',requireAuth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const {bucket,host}=config();
  const schoolFiles=db.mediaAssets.filter(f=>f.tenantId===a.tenantId&&f.schoolId===req.params.schoolId).map(({objectKey,...row})=>({...row,...getFileMeta({...row,objectKey})}));
  return res.json({data:{files:schoolFiles,folders:getSchoolFolders(a.tenantId,req.params.schoolId),usedBytes:db.mediaAssets.filter(f=>f.tenantId===a.tenantId).reduce((s,f)=>s+f.size,0),quotaBytes:quota[planFor(a.tenantId).code],storageAdapter:bucket&&host?'S3_CLAMAV':demoMode()?'DEMO_STORAGE':'NOT_CONFIGURED'}});
 });
 router.post('/schools/:schoolId/media/folders',requireAuth,(req,res)=>{
  const a=(req as any).auth as AuthContext;
  const p=z.object({name:z.string().trim().min(2).max(60).regex(/^[^\x00-\x1f/\\]+$/)}).safeParse(req.body);
  if(!p.success)return deny(res,400,'INVALID_FOLDER','Nama folder tidak valid.');
  const key=folderKey(a.tenantId,req.params.schoolId);
  const current=getSchoolFolders(a.tenantId,req.params.schoolId);
  if(!current.includes(p.data.name)){
   const existingCustom=schoolFoldersStore.get(key)||[];
   schoolFoldersStore.set(key,[...existingCustom,p.data.name]);
   db.addAuditLog({tenantId:a.tenantId,schoolId:req.params.schoolId,userId:a.user.id,userName:a.user.name,action:'MEDIA_FOLDER_CREATED',resource:'media',resourceId:p.data.name,details:{folder:p.data.name}});
  }
  return res.status(201).json({data:{folder:p.data.name,folders:getSchoolFolders(a.tenantId,req.params.schoolId)}});
 });
 router.patch('/schools/:schoolId/media/:id',requireAuth,(req,res)=>{
  const a=(req as any).auth as AuthContext;
  const row=db.mediaAssets.find(f=>f.id===req.params.id&&f.schoolId===req.params.schoolId&&f.tenantId===a.tenantId);
  if(!row)return deny(res,404,'NOT_FOUND','File tidak ditemukan.');
  const p=z.object({
   category:z.enum(['KURIKULUM','SOP','REGULASI','PANDUAN','LAPORAN','LAINNYA']).optional(),
   folder:z.string().trim().min(1).max(60).optional(),
   accessScope:z.enum(['ALL_STAFF','MANAGEMENT_ONLY','PUBLIC_LINK']).optional(),
  }).safeParse(req.body);
  if(!p.success)return deny(res,400,'INVALID_INPUT','Metadata dokumen tidak valid.');
  const cur=getFileMeta(row);
  const next:MediaMeta={
   category:p.data.category??cur.category,
   folder:p.data.folder??cur.folder,
   accessScope:p.data.accessScope??cur.accessScope,
  };
  mediaMetaStore.set(metaKey(a.tenantId,req.params.schoolId,row.id),next);
  db.addAuditLog({tenantId:a.tenantId,schoolId:row.schoolId,userId:a.user.id,userName:a.user.name,action:'MEDIA_METADATA_UPDATED',resource:'media',resourceId:row.id,details:{category:next.category,folder:next.folder,accessScope:next.accessScope}});
  const {objectKey:_,...clean}=row;
  return res.json({data:{...clean,...next}});
 });
 router.post('/schools/:schoolId/media',requireAuth,async(req,res)=>{
  const a=(req as any).auth as AuthContext;const {bucket,host,port}=config();
  const useDemoAdapter=!bucket&&!host&&demoMode();
  if(!useDemoAdapter&&(!bucket||!host))return deny(res,503,'MEDIA_NOT_CONFIGURED','Storage dan scanner belum dikonfigurasi.');
  const p=z.object({name:z.string().min(1).max(120).regex(/^[^\x00-\x1f/\\]+$/),contentType:z.enum(['application/pdf','image/png','image/jpeg']),base64:z.string().max(Math.ceil(max/3)*4+4).regex(/^[A-Za-z0-9+/]+={0,2}$/),category:z.enum(['KURIKULUM','SOP','REGULASI','PANDUAN','LAPORAN','LAINNYA']).optional(),folder:z.string().trim().min(1).max(60).optional(),accessScope:z.enum(['ALL_STAFF','MANAGEMENT_ONLY','PUBLIC_LINK']).optional()}).safeParse(req.body);
  if(!p.success)return deny(res,400,'INVALID_FILE','File tidak valid.');const buffer=Buffer.from(p.data.base64,'base64');
  if(!buffer.length||buffer.length>max||!validMedia(buffer,p.data.contentType))return deny(res,400,'INVALID_FILE','Jenis atau ukuran file tidak valid.');
  const sha256=createHash('sha256').update(buffer).digest('hex');const existing=db.mediaAssets.find(f=>f.tenantId===a.tenantId&&f.schoolId===req.params.schoolId&&f.sha256===sha256);
  if(existing?.deletedAt)return deny(res,409,'MEDIA_ARCHIVED','Pulihkan arsip terlebih dahulu.');
  if(existing)return res.json({data:{id:existing.id,duplicate:true}});
  if(db.mediaAssets.filter(f=>f.tenantId===a.tenantId).reduce((s,f)=>s+f.size,0)+buffer.length>quota[planFor(a.tenantId).code])return deny(res,409,'QUOTA_EXCEEDED','Kuota media habis.');
  try{
   const objectKey='tenant/'+a.tenantId+'/school/'+req.params.schoolId+'/'+sha256;
   if(useDemoAdapter){
    if(!scanMediaDemo(buffer))return deny(res,422,'MALWARE_DETECTED','File ditolak oleh scanner demo.');
    getDemoBlobStore().set(objectKey,buffer);
   }else{
    if(!await scanMedia(buffer,host!,port))return deny(res,422,'MALWARE_DETECTED','File ditolak oleh scanner.');
    const client=s3();
    try{await client.send(new PutObjectCommand({Bucket:bucket!,Key:objectKey,Body:buffer,ContentType:p.data.contentType,ServerSideEncryption:'AES256'}),{abortSignal:AbortSignal.timeout(10000)});}finally{client.destroy();}
   }
   const row={id:randomUUID(),tenantId:a.tenantId,schoolId:req.params.schoolId,objectKey,name:p.data.name,contentType:p.data.contentType,size:buffer.length,sha256,createdBy:a.user.id,createdAt:new Date().toISOString()};db.mediaAssets.push(row);
   const cat=p.data.category??inferCategory(row.name);
   mediaMetaStore.set(metaKey(a.tenantId,req.params.schoolId,row.id),{category:cat,folder:p.data.folder??inferFolder(cat),accessScope:p.data.accessScope??'ALL_STAFF'});
   return res.status(201).json({data:{id:row.id,name:row.name,size:row.size,storageAdapter:useDemoAdapter?'DEMO_STORAGE':'S3_CLAMAV'}});
  }catch{return deny(res,503,'MEDIA_UNAVAILABLE','Storage atau scanner tidak tersedia.');}
 });
 router.post('/schools/:schoolId/media/:id/archive',requireAuth,(req,res)=>{
  const a=(req as any).auth as AuthContext;
  const row=db.mediaAssets.find(f=>f.id===req.params.id&&f.schoolId===req.params.schoolId&&f.tenantId===a.tenantId);
  if(!row)return deny(res,404,'NOT_FOUND','File tidak ditemukan.');
  if(!row.deletedAt){
   const days=Number(process.env.EDUMORA_MEDIA_RETENTION_DAYS||30);
   if(!Number.isInteger(days)||days<30||days>3650)return deny(res,503,'RETENTION_NOT_CONFIGURED','Kebijakan retensi tidak valid.');
   row.deletedAt=new Date().toISOString();row.purgeAfter=new Date(Date.now()+days*86400000).toISOString();
   db.addAuditLog({tenantId:a.tenantId,schoolId:row.schoolId,userId:a.user.id,userName:a.user.name,action:'MEDIA_ARCHIVED',resource:'media',resourceId:row.id,details:{purgeAfter:row.purgeAfter}});
  }
  return res.json({data:{id:row.id,deletedAt:row.deletedAt,purgeAfter:row.purgeAfter}});
 });
 router.post('/schools/:schoolId/media/:id/restore',requireAuth,(req,res)=>{
  const a=(req as any).auth as AuthContext;
  const row=db.mediaAssets.find(f=>f.id===req.params.id&&f.schoolId===req.params.schoolId&&f.tenantId===a.tenantId);
  if(!row||!row.deletedAt||!row.purgeAfter||Date.parse(row.purgeAfter)<=Date.now())return deny(res,409,'RESTORE_UNAVAILABLE','Arsip tidak dapat dipulihkan.');
  delete row.deletedAt;delete row.purgeAfter;
  db.addAuditLog({tenantId:a.tenantId,schoolId:row.schoolId,userId:a.user.id,userName:a.user.name,action:'MEDIA_RESTORED',resource:'media',resourceId:row.id,details:{}});
  return res.json({data:{id:row.id}});
 });
 router.get('/schools/:schoolId/media/:id',requireAuth,async(req,res)=>{
  const a=(req as any).auth as AuthContext;const row=db.mediaAssets.find(f=>f.id===req.params.id&&f.schoolId===req.params.schoolId&&f.tenantId===a.tenantId);if(!row||row.deletedAt)return deny(res,404,'NOT_FOUND','File tidak ditemukan.');
  const {bucket}=config();
  if(!bucket&&demoMode()){
   const demoBuf=getDemoBlobStore().get(row.objectKey);
   if(!demoBuf)return deny(res,404,'NOT_FOUND','File demo tidak tersedia.');
   res.setHeader('Content-Disposition','attachment; filename*=UTF-8\'\''+encodeURIComponent(row.name));res.setHeader('Content-Type',row.contentType);res.setHeader('X-Content-Type-Options','nosniff');return res.send(demoBuf);
  }
  if(!bucket)return deny(res,503,'MEDIA_NOT_CONFIGURED','Storage belum dikonfigurasi.');
  const client=s3();try{
   const result=await client.send(new GetObjectCommand({Bucket:bucket,Key:row.objectKey}),{abortSignal:AbortSignal.timeout(10000)});
   if(!result.Body||Number(result.ContentLength)!==row.size||row.size>max)throw Error('Invalid object');
   const buffer=Buffer.from(await result.Body.transformToByteArray());if(buffer.length!==row.size||createHash('sha256').update(buffer).digest('hex')!==row.sha256)throw Error('Integrity mismatch');
   res.setHeader('Content-Disposition','attachment; filename*=UTF-8\'\''+encodeURIComponent(row.name));res.setHeader('Content-Type',row.contentType);res.setHeader('X-Content-Type-Options','nosniff');return res.send(buffer);
  }catch{return deny(res,503,'MEDIA_UNAVAILABLE','File tidak dapat dibaca.');}finally{client.destroy();}
 });
}

// Only explicitly enabled retention purges an expired tombstone. Never process
// arbitrary keys from request input. The control-plane lock prevents re-upload races.
export async function purgeExpiredMedia(now=Date.now()){
 if(process.env.EDUMORA_MEDIA_PURGE!=='true'||!config().bucket)return false;
 const row=db.mediaAssets.find(f=>f.deletedAt&&f.purgeAfter&&Date.parse(f.purgeAfter)<=now);
 if(!row)return false;
 const expected='tenant/'+row.tenantId+'/school/'+row.schoolId+'/'+row.sha256;
 if(row.objectKey!==expected||!/^[a-f0-9]{64}$/.test(row.sha256))throw Error('Invalid media object key');
 const client=s3();
 try{await client.send(new DeleteObjectCommand({Bucket:config().bucket,Key:row.objectKey}),{abortSignal:AbortSignal.timeout(10000)});}
 finally{client.destroy();}
 db.mediaAssets=db.mediaAssets.filter(f=>f.id!==row.id);return true;
}
export function orphanCandidates(objects:Array<{Key?:string;LastModified?:Date}>,known:Set<string>,now=Date.now()){
 return objects.filter(o=>o.Key&&/^tenant\/[^/]+\/school\/[^/]+\/[a-f0-9]{64}$/.test(o.Key)&&o.LastModified&&now-o.LastModified.getTime()>7*86400000&&!known.has(o.Key));
}
export async function scanOrphanMedia(known:Set<string>){
 const {bucket}=config();if(!bucket)throw Error('Private bucket required');
 const client=s3();let token:string|undefined,count=0;
 try{do{
  const result=await client.send(new ListObjectsV2Command({Bucket:bucket,Prefix:'tenant/',ContinuationToken:token,MaxKeys:1000}),{abortSignal:AbortSignal.timeout(15000)});
  count+=orphanCandidates(result.Contents||[],known).length;
  token=result.IsTruncated?result.NextContinuationToken:undefined;
 }while(token);return count;}finally{client.destroy();}
}

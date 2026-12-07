import {createHash,randomUUID} from 'node:crypto';
import {createConnection} from 'node:net';
import {S3Client,PutObjectCommand,GetObjectCommand} from '@aws-sdk/client-s3';
import {z} from 'zod';
import type {Router,RequestHandler} from 'express';
import type {AuthContext} from './auth.ts';
import {db} from './db.ts';
import {deny,planFor} from './scope.ts';
export interface MediaAsset {id:string;tenantId:string;schoolId:string;objectKey:string;name:string;contentType:string;size:number;sha256:string;createdBy:string;createdAt:string}
const max=5*1024*1024;
const quota:Record<string,number>={BASIC:100*1024**2,PRO:1024**3,FOUNDATION:5*1024**3,ENTERPRISE:20*1024**3};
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
const config=()=>({bucket:process.env.EDUMORA_S3_BUCKET,host:process.env.CLAMAV_HOST,port:Number(process.env.CLAMAV_PORT||3310)});
function s3(){return new S3Client({region:process.env.EDUMORA_S3_REGION||'us-east-1',endpoint:process.env.EDUMORA_S3_ENDPOINT||undefined,forcePathStyle:!!process.env.EDUMORA_S3_ENDPOINT,maxAttempts:2});}
export function attachMediaRoutes(router:Router,requireAuth:RequestHandler){
 router.get('/schools/:schoolId/media',requireAuth,(req,res)=>{const a=(req as any).auth as AuthContext;return res.json({data:{files:db.mediaAssets.filter(f=>f.tenantId===a.tenantId&&f.schoolId===req.params.schoolId).map(({objectKey,...row})=>row),usedBytes:db.mediaAssets.filter(f=>f.tenantId===a.tenantId).reduce((s,f)=>s+f.size,0),quotaBytes:quota[planFor(a.tenantId).code]}});});
 router.post('/schools/:schoolId/media',requireAuth,async(req,res)=>{
  const a=(req as any).auth as AuthContext;const {bucket,host,port}=config();if(!bucket||!host)return deny(res,503,'MEDIA_NOT_CONFIGURED','Storage dan scanner belum dikonfigurasi.');
  const p=z.object({name:z.string().min(1).max(120).regex(/^[^\x00-\x1f/\\]+$/),contentType:z.enum(['application/pdf','image/png','image/jpeg']),base64:z.string().max(Math.ceil(max/3)*4+4).regex(/^[A-Za-z0-9+/]+={0,2}$/)}).safeParse(req.body);
  if(!p.success)return deny(res,400,'INVALID_FILE','File tidak valid.');const buffer=Buffer.from(p.data.base64,'base64');
  if(!buffer.length||buffer.length>max||!validMedia(buffer,p.data.contentType))return deny(res,400,'INVALID_FILE','Jenis atau ukuran file tidak valid.');
  const sha256=createHash('sha256').update(buffer).digest('hex');const existing=db.mediaAssets.find(f=>f.tenantId===a.tenantId&&f.schoolId===req.params.schoolId&&f.sha256===sha256);
  if(existing)return res.json({data:{id:existing.id,duplicate:true}});
  if(db.mediaAssets.filter(f=>f.tenantId===a.tenantId).reduce((s,f)=>s+f.size,0)+buffer.length>quota[planFor(a.tenantId).code])return deny(res,409,'QUOTA_EXCEEDED','Kuota media habis.');
  try{
   if(!await scanMedia(buffer,host,port))return deny(res,422,'MALWARE_DETECTED','File ditolak oleh scanner.');
   const objectKey='tenant/'+a.tenantId+'/school/'+req.params.schoolId+'/'+sha256;const client=s3();
   try{await client.send(new PutObjectCommand({Bucket:bucket,Key:objectKey,Body:buffer,ContentType:p.data.contentType,ServerSideEncryption:'AES256'}),{abortSignal:AbortSignal.timeout(10000)});}finally{client.destroy();}
   const row={id:randomUUID(),tenantId:a.tenantId,schoolId:req.params.schoolId,objectKey,name:p.data.name,contentType:p.data.contentType,size:buffer.length,sha256,createdBy:a.user.id,createdAt:new Date().toISOString()};db.mediaAssets.push(row);
   return res.status(201).json({data:{id:row.id,name:row.name,size:row.size}});
  }catch{return deny(res,503,'MEDIA_UNAVAILABLE','Storage atau scanner tidak tersedia.');}
 });
 router.get('/schools/:schoolId/media/:id',requireAuth,async(req,res)=>{
  const a=(req as any).auth as AuthContext;const row=db.mediaAssets.find(f=>f.id===req.params.id&&f.schoolId===req.params.schoolId&&f.tenantId===a.tenantId);if(!row)return deny(res,404,'NOT_FOUND','File tidak ditemukan.');
  const {bucket}=config();if(!bucket)return deny(res,503,'MEDIA_NOT_CONFIGURED','Storage belum dikonfigurasi.');
  const client=s3();try{
   const result=await client.send(new GetObjectCommand({Bucket:bucket,Key:row.objectKey}),{abortSignal:AbortSignal.timeout(10000)});
   if(!result.Body||Number(result.ContentLength)!==row.size||row.size>max)throw Error('Invalid object');
   const buffer=Buffer.from(await result.Body.transformToByteArray());if(buffer.length!==row.size||createHash('sha256').update(buffer).digest('hex')!==row.sha256)throw Error('Integrity mismatch');
   res.setHeader('Content-Disposition','attachment; filename*=UTF-8\'\''+encodeURIComponent(row.name));res.setHeader('Content-Type',row.contentType);res.setHeader('X-Content-Type-Options','nosniff');return res.send(buffer);
  }catch{return deny(res,503,'MEDIA_UNAVAILABLE','File tidak dapat dibaca.');}finally{client.destroy();}
 });
}

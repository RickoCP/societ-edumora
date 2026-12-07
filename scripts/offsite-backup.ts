import 'dotenv/config';
import {S3Client,PutObjectCommand,GetObjectCommand} from '@aws-sdk/client-s3';
import {readFile,stat,writeFile} from 'node:fs/promises';
import {basename} from 'node:path';
import {createHash} from 'node:crypto';
const bucket=process.env.EDUMORA_BACKUP_S3_BUCKET,mode=process.argv[2],file=process.argv[3],name=mode==='download'?process.argv[4]:basename(file||'');
if(!bucket||bucket===process.env.EDUMORA_S3_BUCKET||!file||!name||!/^edumora-[\dTZ-]+\.enc$/.test(name)||!['upload','download'].includes(mode))throw Error('Dedicated backup bucket, mode, encrypted file and valid name required');
const max=256*1024*1024;
const magic=Buffer.from('EDUMORA-STAGING-1\n');
function assertEncrypted(body:Buffer){if(body.length<magic.length+29||!body.subarray(0,magic.length).equals(magic))throw Error('Not an Edumora encrypted backup');}
const client=new S3Client({region:process.env.EDUMORA_BACKUP_S3_REGION||'us-east-1',maxAttempts:3});
const key='encrypted-backups/'+name;
try{
 if(mode==='upload'){
  if((await stat(file)).size>max)throw Error('Backup too large');
  const body=await readFile(file);assertEncrypted(body);const sha256=createHash('sha256').update(body).digest('hex');
  await client.send(new PutObjectCommand({Bucket:bucket,Key:key,Body:body,ServerSideEncryption:'AES256',ContentType:'application/octet-stream',Metadata:{sha256},IfNoneMatch:'*'}),{abortSignal:AbortSignal.timeout(120000)});
  console.log('Encrypted backup uploaded:',name);
 }else{
  const result=await client.send(new GetObjectCommand({Bucket:bucket,Key:key}),{abortSignal:AbortSignal.timeout(120000)});
  if(!result.Body||!result.ContentLength||result.ContentLength>max||!result.Metadata?.sha256)throw Error('Invalid backup object');
  const body=Buffer.from(await result.Body.transformToByteArray());
  if(body.length!==result.ContentLength||createHash('sha256').update(body).digest('hex')!==result.Metadata.sha256)throw Error('Backup integrity failure');
  assertEncrypted(body);await writeFile(file,body,{flag:'wx',mode:0o600});console.log('Encrypted backup downloaded; run restore in empty recovery DB.');
 }
}finally{client.destroy();}

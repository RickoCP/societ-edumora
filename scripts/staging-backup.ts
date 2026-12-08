import 'dotenv/config';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { Pool } from 'pg';
import {createRelationalSchema,enterControlScope,hasRelational,readRelational,writeRelational} from '../src/server/storage/relational.ts';
const magic=Buffer.from('EDUMORA-STAGING-1\n');
function key(){
 const value=process.env.EDUMORA_BACKUP_KEY||'';
 if(!/^[0-9a-f]{64}$/i.test(value))throw new Error('EDUMORA_BACKUP_KEY must be 32 random bytes encoded as hex');
 return Buffer.from(value,'hex');
}
export function encryptBackup(payload:unknown,secret:Buffer){
 const nonce=randomBytes(12);const cipher=createCipheriv('aes-256-gcm',secret,nonce);cipher.setAAD(magic);
 const data=Buffer.concat([cipher.update(JSON.stringify(payload),'utf8'),cipher.final()]);
 return Buffer.concat([magic,nonce,cipher.getAuthTag(),data]);
}
export function decryptBackup(file:Buffer,secret:Buffer){
 if(file.length<magic.length+29||!file.subarray(0,magic.length).equals(magic))throw new Error('Invalid backup format');
 let offset=magic.length;
 const cipher=createDecipheriv('aes-256-gcm',secret,file.subarray(offset,offset+12));offset+=12;
 cipher.setAAD(magic);cipher.setAuthTag(file.subarray(offset,offset+16));offset+=16;
 const value=JSON.parse(Buffer.concat([cipher.update(file.subarray(offset)),cipher.final()]).toString('utf8'));
 if(!value||typeof value!=='object'||!['tenants','users','memberships','schools','plans','subscriptions','persistedSessions'].every(k=>Array.isArray(value[k])))throw new Error('Invalid backup structure');
 return value;
}
async function main(){
 const [mode,filename]=process.argv.slice(2);
 if(!['backup','restore'].includes(mode)||!filename)throw new Error('Usage: node scripts/staging-backup.ts backup|restore <encrypted-file>');
 if((process.env.EDUMORA_STORAGE_MODE!=='relational'&&process.env.EDUMORA_ALLOW_TRANSITIONAL_STORAGE!=='true')||!process.env.DATABASE_URL)throw new Error('Explicit staging bridge configuration required');
 const secret=key();const pool=new Pool({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:5000});
 try{
  if(mode==='backup'){
   const client=await pool.connect();
   try{
    await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    let payload;
    if(await hasRelational(client)){await enterControlScope(client);payload=await readRelational(client);}
    else{const r=await client.query('SELECT payload FROM edumora_state WHERE id=1');if(r.rowCount!==1)throw Error('No staging state found');payload=r.rows[0].payload;}
    await client.query('COMMIT');
    await writeFile(filename,encryptBackup(payload,secret),{flag:'wx',mode:0o600});
   }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}finally{client.release();}
   console.log('Encrypted staging backup created.');
  }else{
   if(process.env.EDUMORA_CONFIRM_EMPTY_RESTORE!=='true')throw new Error('Restore requires EDUMORA_CONFIRM_EMPTY_RESTORE=true and an empty destination database');
   const payload=decryptBackup(await readFile(filename),secret);
   // Invalidate all tokens on restore. Never restore into a live app database.
   payload.persistedSessions=[];payload.identityChallenges=[];payload.emailJobs=[];
   const client=await pool.connect();
   try{
    await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(82733001)');
    const r=await client.query("SELECT tablename FROM pg_tables WHERE schemaname IN (current_schema(),'edumora')");
    if(r.rowCount!==0)throw new Error('Restore refused: destination schema is not empty');
    if(process.env.EDUMORA_STORAGE_MODE==='relational'){await createRelationalSchema(client);await writeRelational(client,{},payload);}else{
    await client.query('CREATE TABLE edumora_state (id integer PRIMARY KEY CHECK(id=1), payload jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())');
    await client.query('INSERT INTO edumora_state(id,payload) VALUES(1,$1)',[JSON.stringify(payload)]);}
    await client.query('COMMIT');console.log('Restored to empty staging database; sessions invalidated.');
   }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  }
 }finally{await pool.end();}
}
if(process.argv[1]?.endsWith('staging-backup.ts')) main().catch(e=>{console.error(e instanceof Error?e.message:'Backup operation failed');process.exitCode=1;});

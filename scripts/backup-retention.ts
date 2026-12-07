import 'dotenv/config';
import {mkdir,readdir,stat,unlink} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';
const location=process.env.EDUMORA_BACKUP_DIRECTORY;
if(!location)throw Error('EDUMORA_BACKUP_DIRECTORY required');
const dir=resolve(location);await mkdir(dir,{recursive:true,mode:0o700});
const name='edumora-'+new Date().toISOString().replace(/[:.]/g,'-')+'.enc';
if(!process.argv.includes('--prune-only')){
 const result=spawnSync(process.execPath,['scripts/staging-backup.ts','backup',join(dir,name)],{env:process.env,stdio:'inherit'});
 if(result.status!==0)throw Error('Backup failed; retention skipped');
 if(process.env.EDUMORA_BACKUP_S3_BUCKET){
  const offsite=spawnSync(process.execPath,['scripts/offsite-backup.ts','upload',join(dir,name)],{env:process.env,stdio:'inherit'});
  if(offsite.status!==0)throw Error('Off-site backup failed; retention skipped');
 }
}
const days=Math.max(14,Number(process.env.EDUMORA_BACKUP_RETENTION_DAYS||30));if(!Number.isFinite(days))throw Error('Invalid retention');
const now=Date.now();
for(const entry of await readdir(dir,{withFileTypes:true})){
 if(!entry.isFile()||!/^edumora-\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z\.enc$/.test(entry.name))continue;
 const path=join(dir,entry.name);const metadata=await stat(path);
 if(now-metadata.mtimeMs>days*86400000){
  if(process.env.EDUMORA_BACKUP_PRUNE==='true'){await unlink(path);console.log('Pruned expired encrypted backup',entry.name);}
  else console.log('Retention candidate (dry run)',entry.name);
 }
}

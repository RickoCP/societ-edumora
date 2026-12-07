import 'dotenv/config';
const groups:Record<string,string[]>={
 database:['DATABASE_URL','EDUMORA_RUNTIME_DB_ROLE'],
 identity:['EDUMORA_IDENTITY_KEY','EDUMORA_EMAIL_WEBHOOK_URL','EDUMORA_EMAIL_WEBHOOK_SECRET'],
 distributed:['REDIS_URL'],
 media:['EDUMORA_S3_BUCKET','CLAMAV_HOST'],
 billing:['MIDTRANS_SERVER_KEY'],
 ai:['GEMINI_API_KEY','EDUMORA_AI_MODEL'],
 monitoring:['EDUMORA_METRICS_TOKEN'],
 backup:['EDUMORA_BACKUP_KEY','EDUMORA_BACKUP_S3_BUCKET','EDUMORA_BACKUP_DIRECTORY'],
 domain:['EDUMORA_PLATFORM_HOST'],
};
let failures=0;
for(const [group,keys] of Object.entries(groups)){
 const missing=keys.filter(k=>!process.env[k]?.trim()||process.env[k]?.includes('CHANGE_ME'));
 if(missing.length){failures++;console.log(group+': missing '+missing.join(', '));}
 else console.log(group+': configured (connectivity NOT verified)');
}
const checks:Record<string,boolean>={
 relational:process.env.EDUMORA_STORAGE_MODE==='relational',
 managedSchema:process.env.EDUMORA_SCHEMA_MANAGED==='true'&&!process.env.EDUMORA_MIGRATION_DATABASE_URL,
 demoDisabled:process.env.EDUMORA_DEMO_MODE==='false',
 identityKey:/^[a-f0-9]{64}$/i.test(process.env.EDUMORA_IDENTITY_KEY||''),
 backupKey:/^[a-f0-9]{64}$/i.test(process.env.EDUMORA_BACKUP_KEY||'')&&process.env.EDUMORA_BACKUP_KEY!==process.env.EDUMORA_IDENTITY_KEY,
 metricsToken:(process.env.EDUMORA_METRICS_TOKEN||'').length>=32,
 isolatedBuckets:!!process.env.EDUMORA_BACKUP_S3_BUCKET&&process.env.EDUMORA_BACKUP_S3_BUCKET!==process.env.EDUMORA_S3_BUCKET,
 emailHttps:!!process.env.EDUMORA_EMAIL_WEBHOOK_URL?.startsWith('https://'),
};
for(const [key,ok] of Object.entries(checks)){console.log(key+': '+(ok?'PASS':'FAIL'));if(!ok)failures++;}
if(failures)process.exitCode=1;
console.log('Configuration-only preflight; production approval requires actual integration, security and recovery tests.');

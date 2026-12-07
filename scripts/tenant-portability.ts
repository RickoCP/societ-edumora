import 'dotenv/config';
import {Pool} from 'pg';
import {writeFile} from 'node:fs/promises';
import {enterTenantScope,enterControlScope,readRelational,type Snapshot} from '../src/server/storage/relational.ts';
import {encryptBackup} from './staging-backup.ts';
import {schema} from '../src/server/storage/schema.ts';
// An isolated, disabled-account rehearsal snapshot, not live tenant routing or a production migration.
export function prepareTenantRehearsal(rows:Snapshot,tenantId:string):Snapshot{
 if(!rows.tenants?.some(t=>t.id===tenantId))throw Error('Tenant not found');
 const out=Object.fromEntries(Object.keys(schema).map(name=>[name,[]])) as Snapshot;
 const global=new Set(['plans','modules']);
 for(const [name,spec] of Object.entries(schema)){
  const source=rows[name]||[];
  if(name==='tenants')out[name]=source.filter(x=>x.id===tenantId);
  else if(global.has(name))out[name]=source;
  else if(spec.fields.tenantId)out[name]=source.filter(x=>x.tenantId===tenantId);
 }
 const members=new Set(out.memberships.map(x=>x.userId));
 out.users=(rows.users||[]).filter(x=>members.has(x.id)).map(x=>({...x,isActive:false,passwordHash:'REAUTH_REQUIRED'}));
 const studentIds=new Set(out.students.map(x=>x.id)),guardianIds=new Set(out.guardians.map(x=>x.id));
 out.studentGuardians=(rows.studentGuardians||[]).filter(x=>studentIds.has(x.studentId)&&guardianIds.has(x.guardianId));
 for(const key of ['persistedSessions','identityChallenges','emailJobs','mfaProfiles','ssoBindings','auditLogs','knowledgeChunks','broadcastOutbox','workspacePreferences','domainClaims','integrationConnectors'])out[key]=[];
 // Do not export pre-existing payment URLs or auto-activate customer subscriptions in a rehearsal.
 out.saasInvoices=[];out.tenantAddons=[];out.mediaAssets=[];
 out.tenants=out.tenants.map(x=>({...x,status:'SUSPENDED'}));out.subscriptions=out.subscriptions.map(x=>({...x,status:'SUSPENDED'}));
 return out;
}
async function main(){
 const [tenantId,file]=process.argv.slice(2);
 if(!tenantId||!process.env.DATABASE_URL||process.env.EDUMORA_STORAGE_MODE!=='relational')throw Error('Usage: node scripts/tenant-portability.ts <tenant-id> [encrypted-output]');
 if(file&&process.env.EDUMORA_CONFIRM_TENANT_REHEARSAL!=='true')throw Error('Explicit rehearsal export confirmation required');
 const key=process.env.EDUMORA_BACKUP_KEY||'';if(file&&!/^[a-f0-9]{64}$/i.test(key))throw Error('Encryption key required');
 const pool=new Pool({connectionString:process.env.DATABASE_URL});
 try{const c=await pool.connect();try{
  await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');await enterControlScope(c);
  const tenant=await c.query('SELECT id FROM edumora.tenants WHERE id=$1 AND slug<>$2',[tenantId,'edumora-platform']);if(!tenant.rowCount)throw Error('Tenant not found');
  await enterTenantScope(c,tenantId);
  const rehearsal=prepareTenantRehearsal(await readRelational(c,true),tenantId);await c.query('COMMIT');
  if(file)await writeFile(file,encryptBackup(rehearsal,Buffer.from(key,'hex')),{flag:'wx',mode:0o600});
  console.log(JSON.stringify({mode:file?'encrypted-rehearsal':'dry-run',tables:Object.keys(rehearsal).length,rows:Object.values(rehearsal).reduce((n,v)=>n+v.length,0),accountsDisabled:true}));
 }finally{await c.query('ROLLBACK').catch(()=>{});c.release();}}finally{await pool.end();}
}
if(process.argv[1]?.endsWith('tenant-portability.ts'))main().catch(e=>{console.error(e instanceof Error?e.message:'Tenant export failed');process.exitCode=1;});

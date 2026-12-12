import {workMovePayments} from '../src/server/move-payments.ts';
import {refreshNextTraffic} from '../src/server/move-intelligence.ts';
import {finalizeExpiredExams} from '../src/server/cbt.ts';
import {canteenPaymentConfigured,reconcileCanteen,createCanteenCheckout} from '../src/server/canteen-payments.ts';
import {assertDedicatedCell} from '../src/server/storage/dedicated-cell.ts';
import {deliverNotification,notificationConfig} from '../src/server/notifications.ts';
import {purgeExpiredMedia} from '../src/server/media.ts';
import 'dotenv/config';
import {Pool} from 'pg';
import {db} from '../src/server/db.ts';
import {readRelational,writeRelational,hasRelational,enterControlScope} from '../src/server/storage/relational.ts';
import {emailConfigured,unseal} from '../src/server/identity.ts';
import {applyProviderStatus,providerStatus} from '../src/server/saas.ts';
const url=process.env.DATABASE_URL;
if(!url||process.env.EDUMORA_STORAGE_MODE!=='relational')throw Error('Relational storage required for ops worker');
const pool=new Pool({connectionString:url,max:2,connectionTimeoutMillis:5000});
let stopping=false;process.on('SIGTERM',()=>{stopping=true;});process.on('SIGINT',()=>{stopping=true;});
async function tick(){
 const client=await pool.connect();
 try{
  await client.query('BEGIN');await client.query("SET LOCAL lock_timeout='15s'");
  await client.query('SELECT pg_advisory_xact_lock(82733001)');
  await enterControlScope(client);await assertDedicatedCell(client);
  if(!await hasRelational(client))throw Error('Initialize application schema first');
  const before=await readRelational(client);
  for(const [k,v] of Object.entries(before))if(Array.isArray((db as any)[k]))(db as any)[k]=structuredClone(v);
  const now=Date.now();
  finalizeExpiredExams(now);
  if(canteenPaymentConfigured()){
   const order=db.canteenPayments.filter(o=>o.status==='PENDING'||o.status==='PAID'&&now-Date.parse(o.paidAt||o.createdAt)<7*86400000).filter(o=>!o.checkedAt||now-Date.parse(o.checkedAt)>60000).sort((a,b)=>(a.checkedAt||'').localeCompare(b.checkedAt||''))[0];
   if(order)try{if(order.checkoutState==='CREATING')await createCanteenCheckout(order);else await reconcileCanteen(order);order.checkedAt=new Date(now).toISOString();}catch{order.checkedAt=new Date(now).toISOString();}
  }
  await workMovePayments(now);
  try{await refreshNextTraffic(now);}catch{console.warn('Move traffic provider unavailable');}
  db.moveDeviceEvents=db.moveDeviceEvents.filter(e=>e.at>now-7*86400000);
  db.moveOfflineReceipts=db.moveOfflineReceipts.filter(e=>Date.parse(e.createdAt)>now-7*86400000);
  db.moveTrafficEstimates=db.moveTrafficEstimates.filter(e=>e.updatedAt>now-10*60000&&db.shuttleTrips.some(t=>t.id===e.tripId&&t.status==='ACTIVE'));
  if(process.env.EDUMORA_MEDIA_PURGE==='true'){try{await purgeExpiredMedia(now);}catch{console.error('Media retention attempt failed');}}
  // One job per tick bounds lock duration. Provider must deduplicate the supplied idempotency key.
  if(emailConfigured()){
   const job=db.emailJobs.find(j=>j.status==='QUEUED'&&j.nextAttemptAt<=now);
   if(job){
    try{
     const payload=JSON.parse(unseal(job.encryptedPayload));
     const r=await fetch(process.env.EDUMORA_EMAIL_WEBHOOK_URL!,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+process.env.EDUMORA_EMAIL_WEBHOOK_SECRET,'Content-Type':'application/json','Idempotency-Key':job.id},body:JSON.stringify({recipient:job.recipient,template:job.template,...payload}),signal:AbortSignal.timeout(8000)});
     if(!r.ok)throw Error('Email provider rejected');job.status='SENT';job.encryptedPayload='';
    }catch{job.attempts++;job.status=job.attempts>=5?'FAILED':'QUEUED';job.nextAttemptAt=now+Math.min(3600000,60000*2**job.attempts);}
   }
  }
  const notification=db.broadcastOutbox.find(b=>b.deliveryMode==='GATEWAY'&&b.status==='QUEUED'&&(b.nextAttemptAt||0)<=now&&notificationConfig(b.channel));if(notification)await deliverNotification(notification,now);
  if(process.env.MIDTRANS_SERVER_KEY){
   const invoice=db.saasInvoices.filter(i=>i.status==='PENDING'||i.status==='PAID'&&now-Date.parse(i.paidAt||i.createdAt)<7*86400000).filter(i=>!i.lastReconciledAt||now-Date.parse(i.lastReconciledAt)>300000).sort((a,b)=>(a.lastReconciledAt||'').localeCompare(b.lastReconciledAt||''))[0];
   if(invoice){try{applyProviderStatus(invoice,await providerStatus(invoice));}catch{invoice.lastReconciledAt=new Date().toISOString();}}
  }
  for(const sub of db.subscriptions)if(['ACTIVE','TRIAL'].includes(sub.status)&&Date.parse(sub.periodEnd)<=now)sub.status='PAST_DUE';
  db.persistedSessions=db.persistedSessions.filter(s=>s.expiresAt>now);
  db.identityChallenges=db.identityChallenges.filter(c=>c.expiresAt>now&&!c.usedAt);
  const after=Object.fromEntries(Object.entries(db).filter(([,v])=>Array.isArray(v))) as Record<string,any[]>;
  await writeRelational(client,before,after);await client.query('COMMIT');
 }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}finally{client.release();}
}
try{do{try{await tick();}catch(e){console.error('Operations tick failed:',e instanceof Error?e.name:'unknown');if(process.argv.includes('--once'))throw e;}if(process.argv.includes('--once')||stopping)break;await new Promise(r=>setTimeout(r,15000));}while(!stopping);}finally{await pool.end();}

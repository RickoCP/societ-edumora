import {db,type BroadcastOutboxItem} from './db.ts';
import {tenantActive} from './scope.ts';
export function notificationConfig(channel:string){
 if(!['WHATSAPP','EMAIL','PUSH'].includes(channel))return null;
 const url=process.env['EDUMORA_'+channel+'_DELIVERY_URL'],secret=process.env['EDUMORA_'+channel+'_DELIVERY_SECRET'];
 try{if(url&&new URL(url).protocol==='https:'&&secret&&secret.length>=32)return {url,secret};}catch{}
 return null;
}
export async function deliverNotification(job:BroadcastOutboxItem,now=Date.now(),send=fetch){
 if(job.deliveryMode!=='GATEWAY'||job.status!=='QUEUED'||(job.nextAttemptAt||0)>now)return false;
 if(!tenantActive(job.tenantId)||!db.memberships.some(m=>m.tenantId===job.tenantId&&m.schoolId===job.schoolId&&m.userId===job.recipientTarget&&m.status==='ACTIVE')){job.status='FAILED';return true;}
 const prefs=db.workspacePreferences.find(p=>p.tenantId===job.tenantId&&p.schoolId===job.schoolId&&p.userId===job.recipientTarget);
 if(prefs?.channels[job.channel]===false){job.status='SUPPRESSED';return true;}
 const config=notificationConfig(job.channel);if(!config)return false;
 try{
  const r=await send(config.url,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+config.secret,'Content-Type':'application/json','Idempotency-Key':job.id},body:JSON.stringify({tenantId:job.tenantId,schoolId:job.schoolId,recipientUserId:job.recipientTarget,channel:job.channel,message:job.message}),signal:AbortSignal.timeout(8000)});
  if(!r.ok)throw Error('Gateway rejected');
  job.status='SENT';job.sentAt=new Date(now).toISOString();
 }catch{job.attempts=(job.attempts||0)+1;job.status=job.attempts>=5?'FAILED':'QUEUED';job.nextAttemptAt=now+Math.min(3600000,60000*2**job.attempts);}
 return true;
}

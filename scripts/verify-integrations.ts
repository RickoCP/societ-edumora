import 'dotenv/config';
import {randomUUID} from 'node:crypto';
import {resolveEnvProfile,validateEnvironment} from '../src/server/env.ts';
import {runAllIntegrationHealthChecks} from '../src/server/integrations-status.ts';
import {notificationConfig} from '../src/server/notifications.ts';
const profile=resolveEnvProfile();
if(profile!=='staging'&&profile!=='production')throw Error('Run with explicit staging/production profile, never demo.');
const report=validateEnvironment();
if(!report.ok){console.error(JSON.stringify({profile,errors:report.errors.map(e=>({key:e.key,code:e.code}))}));process.exit(1);}
const health=await runAllIntegrationHealthChecks({tenantId:'INTEGRATION_VALIDATION',userId:'SYSTEM',userName:'Validation CLI'});
console.log(JSON.stringify({profile,health:health.results},null,2));
const testDelivery=process.argv.includes('--send-test');
const outcomes:Record<string,string>={};
if(testDelivery){
 if(profile!=='staging'||process.env.EDUMORA_TEST_DELIVERY_CONFIRM!=='true')throw Error('Actual delivery test requires staging and explicit confirmation.');
 const target=process.env.EDUMORA_TEST_DELIVERY_USER_ID,tenant=process.env.EDUMORA_TEST_DELIVERY_TENANT_ID,school=process.env.EDUMORA_TEST_DELIVERY_SCHOOL_ID;
 if(!target||!tenant||!school)throw Error('Set synthetic recipient, tenant and school IDs.');
 for(const channel of ['EMAIL','WHATSAPP','PUSH']){
  const config=notificationConfig(channel);if(!config){outcomes[channel]='NOT_CONFIGURED';continue;}
  try{const r=await fetch(config.url,{method:'POST',redirect:'error',headers:{Authorization:'Bearer '+config.secret,'Content-Type':'application/json','Idempotency-Key':'integration-test-'+randomUUID()},body:JSON.stringify({tenantId:tenant,schoolId:school,recipientUserId:target,channel,message:'Edumora staging integration delivery test — no personal data'}),signal:AbortSignal.timeout(10000)});outcomes[channel]=r.ok?'GATEWAY_ACCEPTED_VERIFY_RECEIPT':'HTTP_'+r.status;}catch{outcomes[channel]='UNREACHABLE';}
 }
}
console.log(JSON.stringify({delivery:outcomes,manualEvidenceRequired:['Midtrans sandbox checkout + signed webhook + settlement/refund','SSO browser login + logout','Dapodik authenticated synthetic school sync','Confirm actual received EMAIL/WHATSAPP/PUSH','Backup restore & production readiness']},null,2));
if(Object.values(outcomes).some(v=>v!=='GATEWAY_ACCEPTED_VERIFY_RECEIPT')||health.results.some((r:any)=>r.status==='Error'||r.status==='Not Configured'))process.exitCode=1;

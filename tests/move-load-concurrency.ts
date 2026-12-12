import assert from 'node:assert/strict';
import express from 'express';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import type {AddressInfo} from 'node:net';
import {apiRouter} from '../src/server/api.ts';
import {schoolDay} from '../src/server/move-model.ts';

async function main(){
 process.env.EDUMORA_DEMO_MODE='true';
 const app=express();
 app.use(express.json());
 app.use('/api/v1',apiRouter);
 const server=app.listen(0,'127.0.0.1');
 await once(server,'listening');
 const {port}=server.address() as AddressInfo;
 const base=`http://127.0.0.1:${port}/api/v1`;
 const req=async(path:string,opts:{method?:string;token?:string;body?:unknown}={})=>{
  const r=await fetch(base+path,{method:opts.method||(opts.body!==undefined?'POST':'GET'),headers:{...(opts.token?{Authorization:'Bearer '+opts.token}:{}),...(opts.body!==undefined?{'Content-Type':'application/json'}:{})},body:opts.body!==undefined?JSON.stringify(opts.body):undefined});
  return {status:r.status,json:await r.json().catch(()=>({}))};
 };
 try{
  const loginRes=await req('/auth/login',{body:{email:'kepala.sd@yayasannusantara.org',password:'password123'}});
  assert.equal(loginRes.status,200);
  const adminToken=loginRes.json.data.token as string;
  const schoolId='sch_sd_nusantara';
  const moveBase=`/schools/${schoolId}/transport/move`;

  // Burst read load across overview, signage, SLA, health (40 concurrent requests)
  const started=Date.now();
  const burst=await Promise.all([
   ...Array.from({length:10},()=>req(moveBase,{token:adminToken})),
   ...Array.from({length:10},()=>req(`${moveBase}/signage`,{token:adminToken})),
   ...Array.from({length:10},()=>req(`${moveBase}/reports/sla?days=7`,{token:adminToken})),
   ...Array.from({length:10},()=>req(`${moveBase}/health`,{token:adminToken}))
  ]);
  const elapsedMs=Date.now()-started;
  assert.ok(burst.every(r=>r.status===200),'All 40 concurrent Move read requests must return HTTP 200');

  // Burst concurrent telemetry replay test (20 parallel calls on same device sequence -> 1 accepted, 19 duplicate/rate-limited, 0 5xx)
  const zRes=await req(`${moveBase}/zones`,{token:adminToken,body:{name:'Load Zone '+randomUUID().slice(0,5),capacity:5,active:true}});
  const dRes=await req(`${moveBase}/devices`,{token:adminToken,body:{name:'Load Sensor',kind:'PARKING',zoneId:zRes.json.data.id}});
  const devId=dRes.json.data.id as string,secret=dRes.json.data.secret as string;
  const teleBurst=await Promise.all(Array.from({length:20},()=>req(`/move-devices/${devId}/telemetry`,{token:secret,body:{sequence:1,at:Date.now(),event:{type:'PARKING',occupied:2}}})));
  assert.ok(teleBurst.every(r=>r.status<500),'Concurrent device telemetry must never produce 5xx errors');
  const acceptedCount=teleBurst.filter(r=>r.status===200&&r.json.data?.accepted===true).length;
  assert.equal(acceptedCount,1,'Exactly 1 concurrent identical telemetry sequence should be accepted');

  console.log(`PASS move-load-concurrency: 40 concurrent dashboard/signage/SLA/health reads (${elapsedMs}ms) + 20 concurrent telemetry replay test passed (${schoolDay()}).`);
 }finally{
  server.close();
 }
}

main().catch(err=>{console.error(err);process.exit(1);});

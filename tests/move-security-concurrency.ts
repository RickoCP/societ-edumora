import assert from 'node:assert/strict';
import express from 'express';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import type {AddressInfo} from 'node:net';
import {apiRouter} from '../src/server/api.ts';
import {db} from '../src/server/db.ts';
import {sessionStore} from '../src/server/auth.ts';
import {schoolDay} from '../src/server/move-model.ts';
import {applyMovePaymentStatus} from '../src/server/move-payments.ts';
import {optimizeStops,optimizeFleetVrp,predictQueue} from '../src/server/move-intelligence.ts';

async function main(){
 process.env.EDUMORA_DEMO_MODE='true';
 process.env.EDUMORA_MOVE_PAYMENT_ENABLED='false';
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
 const login=async(email:string,password='password123')=>{
  const r=await req('/auth/login',{body:{email,password}});
  assert.equal(r.status,200,`Login failed for ${email}: ${JSON.stringify(r.json)}`);
  return r.json.data.token as string;
 };

 try{
  const adminToken=await login('kepala.sd@yayasannusantara.org');
  const parentToken=await login('ortu.sarah@gmail.com');
  const otherTenantToken=await login('kepala@mandiriharapan.sch.id');
  const schoolId='sch_sd_nusantara';
  const tenantId='tnt_yayasan_nusantara';
  const today=schoolDay();
  const moveBase=`/schools/${schoolId}/transport/move`;

  // Cross-tenant isolation check on all new endpoints
  for(const ep of [`${moveBase}/signage`,`${moveBase}/reports/sla`,`${moveBase}/health`,`${moveBase}/billing/report`]){
   const cross=await req(ep,{token:otherTenantToken});
   assert.equal(cross.status,403,`Cross-tenant access to ${ep} must be denied`);
  }

  // 1. Setup geofence settings & capacity-1 zone & capacity-1 slot
  const setRes=await req(`${moveBase}/settings`,{token:adminToken,body:{schoolLocation:{latitude:-6.2088,longitude:106.8456},radiusMeters:300,averageSpeedKmh:24,trafficEnabled:false}});
  assert.equal(setRes.status,200);

  const zName='Zona Concurrency '+randomUUID().slice(0,6);
  const zoneRes=await req(`${moveBase}/zones`,{token:adminToken,body:{name:zName,capacity:1,active:true}});
  assert.equal(zoneRes.status,201);
  const zoneId=zoneRes.json.data.id as string;

  const slotRes=await req(`${moveBase}/slots`,{token:adminToken,body:{label:'Slot Uji '+randomUUID().slice(0,5),start:'14:00',end:'14:30',capacity:1,active:true}});
  assert.equal(slotRes.status,201);
  const slotId=slotRes.json.data.id as string;

  // 2. Concurrent pickup creation for same student / slot capacity=1
  const ovParent=await req(moveBase,{token:parentToken});
  const studentId=ovParent.json.data.students[0].id as string;
  const [p1,p2]=await Promise.all([
   req(`${moveBase}/pickups`,{token:parentToken,body:{studentIds:[studentId],collectorName:'Budi Santoso',collectorRelation:'Paman',plate:'B 7777 CON',date:today,slotId}}),
   req(`${moveBase}/pickups`,{token:parentToken,body:{studentIds:[studentId],collectorName:'Budi Santoso',plate:'B 7777 CON',date:today,slotId}})
  ]);
  const createdStatuses=[p1.status,p2.status].sort((a,b)=>a-b);
  assert.deepEqual(createdStatuses,[201,409],'Concurrent duplicate/slot pickup must strictly allow only 1');
  const created=p1.status===201?p1.json.data:p2.json.data;
  assert.match(created.queueCode,/^Q-\d{3}$/,'Digital queue code must be assigned');

  // 3. Privacy-safe Digital Signage (must NOT leak student names)
  await req(`${moveBase}/pickups/${created.id}/action`,{token:adminToken,body:{action:'ARRIVE'}});
  await req(`${moveBase}/pickups/${created.id}/action`,{token:adminToken,body:{action:'READY',studentId}});
  const signage=await req(`${moveBase}/signage`,{token:adminToken});
  assert.equal(signage.status,200);
  const signageStr=JSON.stringify(signage.json.data);
  assert.ok(!signageStr.includes(ovParent.json.data.students[0].name),'Digital signage must never leak student PII');
  assert.ok(signageStr.includes(created.queueCode),'Digital signage must show queue code');

  // 4. Device registration, ALL IoT smart-gate kinds, credential rotation & replay protection
  const gateDev=await req(`${moveBase}/devices`,{token:adminToken,body:{name:'Palang Gerbang Utama',kind:'GATE_BARRIER',zoneId}});
  assert.equal(gateDev.status,201);
  const oldSecret=gateDev.json.data.secret as string;
  const gateId=gateDev.json.data.id as string;

  const t1=await req(`/move-devices/${gateId}/telemetry`,{token:oldSecret,body:{sequence:10,at:Date.now(),event:{type:'GATE_BARRIER',state:'FAULT',trigger:'SENSOR'}}});
  assert.equal(t1.status,200);

  // Rotate secret -> old secret immediately fails 401, new secret succeeds and keeps replay guard
  const rot=await req(`${moveBase}/devices/${gateId}/rotate`,{token:adminToken,body:{}});
  assert.equal(rot.status,200);
  const newSecret=rot.json.data.secret as string;
  assert.notEqual(newSecret,oldSecret);

  const oldReject=await req(`/move-devices/${gateId}/telemetry`,{token:oldSecret,body:{sequence:11,at:Date.now(),event:{type:'GATE_BARRIER',state:'OPEN',trigger:'OPERATOR'}}});
  assert.equal(oldReject.status,401,'Rotated-out secret must be rejected immediately');

  const replay=await req(`/move-devices/${gateId}/telemetry`,{token:newSecret,body:{sequence:10,at:Date.now(),event:{type:'GATE_BARRIER',state:'OPEN',trigger:'OPERATOR'}}});
  assert.equal(replay.status,200);
  assert.equal(replay.json.data.duplicate,true,'Replay sequence after rotation must still be blocked as duplicate');

  // Register NVR_VMS, MQTT_GATEWAY, ESP32, LED_SIGNAGE and verify alerts & zero child release
  const espDev=await req(`${moveBase}/devices`,{token:adminToken,body:{name:'ESP32 Parkir 1',kind:'ESP32',zoneId}});
  assert.equal(espDev.status,201);
  await req(`/move-devices/${espDev.json.data.id}/telemetry`,{token:espDev.json.data.secret,body:{sequence:1,at:Date.now(),event:{type:'ESP32',sensorType:'ULTRASONIC_PARKING',value:15,batteryPct:12,rssi:-70}}});
  const nvrDev=await req(`${moveBase}/devices`,{token:adminToken,body:{name:'NVR Gerbang',kind:'NVR_VMS',zoneId,viewerUrl:'https://nvr.nusantara.sch.id/live'}});
  assert.equal(nvrDev.status,201);
  await req(`/move-devices/${nvrDev.json.data.id}/telemetry`,{token:nvrDev.json.data.secret,body:{sequence:1,at:Date.now(),event:{type:'NVR_VMS',event:'STORAGE_LOW',channel:'CH1',retentionHours:48}}});
  const mqttDev=await req(`${moveBase}/devices`,{token:adminToken,body:{name:'MQTT Bridge',kind:'MQTT_GATEWAY',zoneId}});
  assert.equal(mqttDev.status,201);
  await req(`/move-devices/${mqttDev.json.data.id}/telemetry`,{token:mqttDev.json.data.secret,body:{sequence:1,at:Date.now(),event:{type:'MQTT_GATEWAY',brokerStatus:'CONNECTED',connectedNodes:4}}});
  const ledDev=await req(`${moveBase}/devices`,{token:adminToken,body:{name:'LED Signage A',kind:'LED_SIGNAGE',zoneId}});
  assert.equal(ledDev.status,201);
  await req(`/move-devices/${ledDev.json.data.id}/telemetry`,{token:ledDev.json.data.secret,body:{sequence:1,at:Date.now(),event:{type:'LED_SIGNAGE',displayState:'SYNCED',displayedQueueCount:2,brightness:75}}});

  const devList=await req(`${moveBase}/devices`,{token:adminToken});
  assert.equal(devList.status,200);
  assert.ok(devList.json.data.alerts.length>=2,'Alerts should surface gate fault, low ESP32 battery, and NVR storage low');

  // Verify sensor events NEVER completed or called the pickup
  const ovAfterSensor=await req(moveBase,{token:adminToken});
  const pCheck=ovAfterSensor.json.data.pickups.find((p:any)=>p.id===created.id);
  assert.equal(pCheck.status,'ARRIVED','Sensors must never auto-call or release children');

  // 5. Call & complete pickup with physical verification, then check SLA report & Move Health
  await req(`${moveBase}/pickups/${created.id}/action`,{token:adminToken,body:{action:'CALL',zoneId}});
  const noVerify=await req(`${moveBase}/pickups/${created.id}/action`,{token:adminToken,body:{action:'COMPLETE',code:created.code,identityVerified:false}});
  assert.equal(noVerify.status,403,'Child handover without physical verification must fail');
  const okComplete=await req(`${moveBase}/pickups/${created.id}/action`,{token:adminToken,body:{action:'COMPLETE',code:created.code,identityVerified:true,handoverNote:'KTP sesuai'}});
  assert.equal(okComplete.status,200);

  const slaRes=await req(`${moveBase}/reports/sla?days=7`,{token:adminToken});
  assert.equal(slaRes.status,200);
  assert.ok(slaRes.json.data.summary.completedCount>=1);

  const healthRes=await req(`${moveBase}/health`,{token:adminToken});
  assert.equal(healthRes.status,200);
  assert.ok(['HEALTHY','DEGRADED'].includes(healthRes.json.data.status));

  // 6. Shuttle route CRUD, concurrent enrollment capacity=1, SOS/Breakdown/Delay/Resolve & Proximity Alert
  const routeRes=await req(`${moveBase}/routes`,{token:adminToken,body:{routeName:'Rute Uji C1',busNumber:'B 1111 SHU',driverName:'Pak Hadi',driverPhone:'0812000011',capacity:1}});
  assert.equal(routeRes.status,201);
  const routeId=routeRes.json.data.id as string;

  const patchRoute=await req(`${moveBase}/routes/${routeId}`,{method:'PATCH',token:adminToken,body:{routeName:'Rute Uji C1 Rev',busNumber:'B 1111 SHU',driverName:'Pak Hadi',driverPhone:'0812000011',capacity:1}});
  assert.equal(patchRoute.status,200);

  // Pick 2 students not yet enrolled on any route
  const existingEnrolled=new Set(db.busPassengers.filter(p=>p.schoolId===schoolId).map(p=>p.studentId));
  const freeStudents=(ovAfterSensor.json.data.students as {id:string;name:string}[]).filter(s=>!existingEnrolled.has(s.id));
  assert.ok(freeStudents.length>=2,'Need at least 2 unenrolled active students for capacity concurrency test');
  const [e1,e2]=await Promise.all([
   req(`${moveBase}/enrollments`,{token:adminToken,body:{routeId,studentId:freeStudents[0].id,pickupPoint:'Pos A',dropoffPoint:'Pos A',stopLocation:{latitude:-6.209,longitude:106.846}}}),
   req(`${moveBase}/enrollments`,{token:adminToken,body:{routeId,studentId:freeStudents[1].id,pickupPoint:'Pos B',dropoffPoint:'Pos B',stopLocation:{latitude:-6.215,longitude:106.85}}})
  ]);
  assert.deepEqual([e1.status,e2.status].sort((a,b)=>a-b),[201,409],'Shuttle vehicle capacity=1 must reject concurrent 2nd enrollment');

  // Create driver & start shuttle trip -> test SOS, BREAKDOWN, DELAY, ROUTE_CHANGE, RESOLVE_INCIDENT & proximity alert
  const drvId='drv-sec-'+randomUUID().slice(0,6);
  db.users.push({id:drvId,email:drvId+'@test.invalid',name:'Supir Uji',passwordHash:'x',isActive:true,createdAt:new Date().toISOString()});
  db.memberships.push({id:'mem-'+drvId,tenantId,schoolId,userId:drvId,role:'SHUTTLE_DRIVER',status:'ACTIVE',createdAt:new Date().toISOString()});
  const drvToken=sessionStore.createSession(drvId,tenantId,schoolId,'SHUTTLE_DRIVER');

  const tripRes=await req(`${moveBase}/trips`,{token:adminToken,body:{routeId,driverId:drvId,date:today,direction:'TO_SCHOOL'}});
  assert.equal(tripRes.status,201);
  const tripId=tripRes.json.data.id as string;
  assert.equal((await req(`${moveBase}/trips/${tripId}/action`,{token:drvToken,body:{action:'START',verified:true}})).status,200);
  const sos=await req(`${moveBase}/trips/${tripId}/action`,{token:drvToken,body:{action:'SOS',incident:'Kendaraan darurat di Jl Sudirman'}});
  assert.equal(sos.status,200);
  assert.ok(sos.json.data.incident.startsWith('[SOS]'));
  const brk=await req(`${moveBase}/trips/${tripId}/action`,{token:drvToken,body:{action:'BREAKDOWN',incident:'Ban bocor',replacementBus:'Bus Cadangan 02'}});
  assert.equal(brk.status,200);
  assert.ok(brk.json.data.incident.includes('Bus Cadangan 02'));
  assert.equal((await req(`${moveBase}/trips/${tripId}/action`,{token:drvToken,body:{action:'DELAY',delayMinutes:15}})).status,200);
  assert.equal((await req(`${moveBase}/trips/${tripId}/action`,{token:drvToken,body:{action:'ROUTE_CHANGE',incident:'Pengalihan jalan'}})).status,200);
  assert.equal((await req(`${moveBase}/trips/${tripId}/action`,{token:drvToken,body:{action:'RESOLVE_INCIDENT'}})).status,200);
  // Proximity alert when driver GPS is right next to stopLocation
  assert.equal((await req(`${moveBase}/trips/${tripId}/location`,{token:drvToken,body:{latitude:-6.209,longitude:106.846,accuracy:10,at:Date.now()}})).status,200);
  const tripRow=db.shuttleTrips.find(t=>t.id===tripId)!;
  assert.ok(tripRow.passengers[0].approachingNotifiedAt,'Proximity alert should trigger once vehicle approaches stop');

  // 7. Billing auto-invoice generation, payment reminders, revenue report & duplicate settlement guard
  const enrolledStudentId=(e1.status===201?freeStudents[0]:freeStudents[1]).id;
  if(!db.studentGuardians.some(l=>l.studentId===enrolledStudentId)){
   const g=db.guardians.find(x=>x.tenantId===tenantId);
   assert.ok(g,'Demo tenant must have a guardian record');
   db.studentGuardians.push({id:'sg-test-'+randomUUID().slice(0,6),studentId:enrolledStudentId,guardianId:g.id,isPrimary:true});
  }
  await req(`${moveBase}/billing/fares`,{token:adminToken,body:{routeId,monthlyAmount:450000,active:true}});
  const period=today.slice(0,7);
  const genRes=await req(`${moveBase}/billing/generate-monthly`,{token:adminToken,body:{period,packageType:'PICKUP_ONLY'}});
  assert.equal(genRes.status,201);
  assert.ok(genRes.json.data.created>=1,`Expected created>=1, got ${JSON.stringify(genRes.json.data)}`);
  const remRes=await req(`${moveBase}/billing/reminders`,{token:adminToken,body:{period}});
  assert.equal(remRes.status,200);
  const revRes=await req(`${moveBase}/billing/report?period=${period}`,{token:adminToken});
  assert.equal(revRes.status,200);
  assert.ok(revRes.json.data.totals.invoiceCount>=1);

  const pA={id:'pay-dup-a',tenantId,schoolId,studentId:freeStudents[0].id,guardianUserId:'usr-g',routeId,period:'2099-01',amount:270000,createdAt:new Date().toISOString(),status:'PAID' as const,checkoutState:'READY' as const};
  const pB={id:'pay-dup-b',tenantId,schoolId,studentId:freeStudents[0].id,guardianUserId:'usr-g',routeId,period:'2099-01',amount:270000,createdAt:new Date().toISOString(),status:'PENDING' as const,checkoutState:'READY' as const};
  db.movePayments.push(pA,pB);
  applyMovePaymentStatus(pB,{order_id:pB.id,gross_amount:'270000',currency:'IDR',transaction_status:'settlement'});
  assert.equal(pB.status,'REVIEW','Duplicate settlement for same student+period must flag REVIEW');

  // 8. Offline sync safety: cannot sync COMPLETE/DROP/END, idempotent duplicate & conflict detection
  const badOffline=await req(`${moveBase}/offline-sync`,{token:adminToken,body:{items:[{clientId:randomUUID(),kind:'COMPLETE',resourceId:created.id,studentId,at:Date.now(),verified:true}]}});
  assert.equal(badOffline.status,400,'Offline sync must reject child handover COMPLETE');
  const cid=randomUUID(),ts=Date.now();
  const off1=await req(`${moveBase}/offline-sync`,{token:adminToken,body:{items:[{clientId:cid,kind:'READY',resourceId:created.id,studentId,at:ts,verified:true}]}});
  assert.equal(off1.status,200);
  assert.equal(off1.json.data.results[0].result,'ALREADY_APPLIED','Offline READY on already-ready pickup must be idempotent ALREADY_APPLIED');
  const offDup=await req(`${moveBase}/offline-sync`,{token:adminToken,body:{items:[{clientId:cid,kind:'READY',resourceId:created.id,studentId,at:ts,verified:true}]}});
  assert.equal(offDup.json.data.results[0].result,'ALREADY_APPLIED','Exact idempotent replay must return ALREADY_APPLIED');
  const offTampered=await req(`${moveBase}/offline-sync`,{token:adminToken,body:{items:[{clientId:cid,kind:'READY',resourceId:created.id,studentId,at:ts+50,verified:true}]}});
  assert.equal(offTampered.json.data.results[0].result,'CONFLICT','Tampered payload with reused clientId must return CONFLICT');
  const offConflict=await req(`${moveBase}/offline-sync`,{token:adminToken,body:{items:[{clientId:randomUUID(),kind:'READY',resourceId:'missing-pickup-id',studentId,at:ts,verified:true}]}});
  assert.equal(offConflict.status,200);
  assert.equal(offConflict.json.data.results[0].result,'CONFLICT','Offline READY for missing/conflicting pickup must report CONFLICT');

  // 9. P2 AI Route Optimization (VRP + Fleet CVRP) & AI Assistant
  const fleetRes=await req(`${moveBase}/optimize/fleet`,{token:adminToken,body:{}});
  assert.equal(fleetRes.status,200);
  assert.equal(fleetRes.json.data.advisoryOnly,true);

  const aiRes=await req(`${moveBase}/ai/assistant`,{token:adminToken,body:{mode:'DAILY_SUMMARY',question:'Bagaimana status antrean?'}});
  assert.equal(aiRes.status,200);
  assert.equal(aiRes.json.data.advisoryOnly,true);
  assert.ok(aiRes.json.data.findings.length>=2);

  const opt=optimizeStops({latitude:-6.2,longitude:106.8},[
   {studentId:'s1',pickupPoint:'A',dropoffPoint:'A',stopLocation:{latitude:-6.25,longitude:106.85},status:'WAITING',timeWindow:{start:'06:30',end:'06:45'}},
   {studentId:'s2',pickupPoint:'B',dropoffPoint:'B',stopLocation:{latitude:-6.21,longitude:106.81},status:'WAITING',timeWindow:{start:'06:00',end:'06:15'}}
  ]);
  assert.equal(opt.ordered[0],'s2','Earlier time window + closer stop should be ordered first');
  const pred=predictQueue(db.pickupRequests.filter(r=>r.schoolId===schoolId),3);
  assert.equal(pred.intervals.length,3,'Queue prediction should emit 15m/30m/60m intervals');
  const vrp=optimizeFleetVrp({latitude:-6.2,longitude:106.8},[{id:'r1',routeName:'R1',busNumber:'B1',capacity:5},{id:'r2',routeName:'R2',busNumber:'B2',capacity:5}],[
   {id:'e1',routeId:'r1',studentId:'s1',pickupPoint:'P1',dropoffPoint:'P1',stopLocation:{latitude:-6.201,longitude:106.801}},
   {id:'e2',routeId:'r2',studentId:'s2',pickupPoint:'P2',dropoffPoint:'P2',stopLocation:{latitude:-6.25,longitude:106.85}}
  ]);
  assert.equal(vrp.summary.totalRoutes,2);

  console.log('PASS move-security-concurrency: all P0/P1/P2 security, concurrency, IoT, billing, shuttle SOS/proximity, AI, and offline invariants verified.');
 }finally{
  server.close();
 }
}

main().catch(err=>{console.error(err);process.exit(1);});

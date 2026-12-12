import assert from 'node:assert/strict';
import express from 'express';
import {once} from 'node:events';
import {randomUUID,createHash} from 'node:crypto';
import {apiRouter} from '../src/server/api.ts';
import {db} from '../src/server/db.ts';
import {sessionStore} from '../src/server/auth.ts';
import {schoolDay} from '../src/server/move-model.ts';
import {optimizeStops,predictQueue,fetchTrafficRoute,refreshNextTraffic,currentTraffic} from '../src/server/move-intelligence.ts';
import {applyMovePaymentStatus,createMoveCheckout,reconcileMovePayment} from '../src/server/move-payments.ts';
import {formatPickupQR,parsePickupQR} from '../src/features/move/qr-format.ts';
import QRCode from 'qrcode';
import jsQR from 'jsqr';
const app=express();app.use(express.json());app.use('/api/v1',apiRouter);
const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const address=server.address();assert(address&&typeof address==='object');
const base='http://127.0.0.1:'+address.port+'/api/v1',schoolId='sch_sd_nusantara',tenantId='tnt_yayasan_nusantara',root='/schools/'+schoolId+'/transport/move';
const realFetch=globalThis.fetch;let count=0;
async function request(path:string,status:number,token?:string,body?:unknown){
 const r=await realFetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
 const json=await r.json();assert.equal(r.status,status,path+': '+JSON.stringify(json));count++;return json.data;
}
const login=async(email:string)=>(await request('/auth/login',200,undefined,{email,password:'password123'})).token as string;
function crew(role:string,id:string){db.users.push({id,email:id+'@test.invalid',name:id,passwordHash:'not-used',isActive:true,createdAt:new Date().toISOString()});db.memberships.push({id:'mem-'+id,tenantId,schoolId,userId:id,role,status:'ACTIVE',createdAt:new Date().toISOString()});return sessionStore.createSession(id,tenantId,schoolId,role);}
const data=(event:object,sequence=Date.now())=>({sequence,at:Date.now(),event});
try{
 // Isolate Move collections in this deterministic contract fixture.
 db.pickupZones=db.pickupZones.filter(r=>r.schoolId!==schoolId);
 db.pickupSlots=db.pickupSlots.filter(r=>r.schoolId!==schoolId);
 db.pickupRequests=[];
 db.shuttleTrips=[];
 db.moveDevices=db.moveDevices.filter(r=>r.schoolId!==schoolId);
 db.moveDeviceEvents=db.moveDeviceEvents.filter(r=>r.schoolId!==schoolId);
 db.moveFares=db.moveFares.filter(r=>r.schoolId!==schoolId);
 db.movePayments=db.movePayments.filter(r=>r.schoolId!==schoolId);
 db.moveTrafficEstimates=[];
 const admin=await login('kepala.sd@yayasannusantara.org'),parent=await login('ortu.sarah@gmail.com'),teacher=await login('guru.budi@yayasannusantara.org'),other=await login('kepala@mandiriharapan.sch.id'),driver=crew('SHUTTLE_DRIVER','advanced-driver'),wrongDriver=crew('SHUTTLE_DRIVER','advanced-wrong'),assistant=crew('SHUTTLE_ASSISTANT','advanced-assistant'),officer=crew('PICKUP_OFFICER','advanced-officer');
 const zone=await request(root+'/zones',201,admin,{name:'IoT A',capacity:3});
 await request(root+'/settings',200,admin,{schoolLocation:{latitude:-6.3,longitude:107.3},radiusMeters:200,averageSpeedKmh:20,trafficEnabled:true});
 const route=await request(root+'/routes',201,admin,{routeName:'Advanced',busNumber:'T 001',driverName:'Test',driverPhone:'',capacity:3});
 db.busPassengers=db.busPassengers.filter(p=>!['std_001','std_002'].includes(p.studentId));
 await request(root+'/enrollments',201,admin,{routeId:route.id,studentId:'std_001',pickupPoint:'A',dropoffPoint:'A',stopLocation:{latitude:-6.31,longitude:107.31}});
 await request(root+'/enrollments',201,admin,{routeId:route.id,studentId:'std_002',pickupPoint:'B',dropoffPoint:'B',stopLocation:{latitude:-6.32,longitude:107.32}});
 const trip=await request(root+'/trips',201,admin,{routeId:route.id,driverId:'advanced-driver',assistantId:'advanced-assistant',date:schoolDay(),direction:'TO_SCHOOL'}),tripPath=root+'/trips/'+trip.id;
 const routeResult=await request(tripPath+'/optimize',200,admin,{apply:false});assert(routeResult.optimizedMeters<=routeResult.baselineMeters);
 assert.equal(routeResult.ordered.length,2);await request(tripPath+'/optimize',200,admin,{apply:true});await request(tripPath+'/optimize',403,parent,{apply:true});
 const native=await request(root+'/devices',201,driver,{name:'Android',kind:'NATIVE'}),nativePath='/move-devices/'+native.id+'/telemetry';
 const gps=await request(root+'/devices',201,admin,{name:'Tracker',kind:'GPS',routeId:route.id}),gpsPath='/move-devices/'+gps.id+'/telemetry';
 await request(root+'/devices',403,parent,{name:'Tracker',kind:'GPS',routeId:route.id});
 await request(root+'/devices',403,admin,{name:'Invalid impersonation',kind:'NATIVE'});
 await request(root+'/devices',409,admin,{name:'Duplicate',kind:'GPS',routeId:route.id});
 assert(!(await request(root+'/devices',200,admin)).devices.some((d:any)=>'secret' in d||'keyHash' in d));
 assert.equal((await request(root+'/devices',200,wrongDriver)).devices.length,0);
 const fix={type:'GPS',tripId:trip.id,latitude:-6.3,longitude:107.3,accuracy:5};
 await request(nativePath,409,native.secret,data(fix));await request(gpsPath,401,native.secret,data(fix));
 await request(tripPath+'/action',200,driver,{action:'START',verified:true});
 await request(nativePath,409,native.secret,data({...fix,tripId:'wrong'}));
 const gpsData=data(fix);await request(gpsPath,200,gps.secret,gpsData);assert((await request(gpsPath,200,gps.secret,gpsData)).duplicate);
 await request(nativePath,200,native.secret,data(fix));await request(nativePath,400,native.secret,data({type:'RFID',uid:'fake'}));
 assert.equal((await request(root,200,parent)).trips[0].location.latitude,-6.3);
 await request(root+'/devices/'+native.id+'/revoke',200,driver,{});await request(nativePath,401,native.secret,data(fix));
 const parking=await request(root+'/devices',201,admin,{name:'Parking',kind:'PARKING',zoneId:zone.id});
 await request('/move-devices/'+parking.id+'/telemetry',200,parking.secret,data({type:'PARKING',occupied:2}));
 const cctv=await request(root+'/devices',201,admin,{name:'Camera',kind:'CCTV',zoneId:zone.id});
 await request('/move-devices/'+cctv.id+'/telemetry',200,cctv.secret,data({type:'CCTV',event:'VEHICLE_DETECTED'}));
 const rfid=await request(root+'/devices',201,admin,{name:'Reader',kind:'RFID',zoneId:zone.id});
 const card=db.smartCards.find(c=>c.schoolId===schoolId&&c.studentId==='std_001')!;assert(card);card.status='ACTIVE';
 await request('/move-devices/'+rfid.id+'/telemetry',200,rfid.secret,data({type:'RFID',uid:card.cardUid}));
 const pickup=await request(root+'/pickups',201,parent,{studentIds:['std_001'],collectorName:'Wali',plate:'T 1234 ZZ',date:schoolDay()});
 const anpr=await request(root+'/devices',201,admin,{name:'Plate camera',kind:'ANPR',zoneId:zone.id});
 await request('/move-devices/'+anpr.id+'/telemetry',200,anpr.secret,data({type:'ANPR',plate:'T1234ZZ',confidence:.97}));
 const events=(await request(root+'/devices',200,officer)).events;assert.equal(events.length,4);assert(events.find((x:any)=>x.kind==='ANPR').payload.pickupIds.includes(pickup.id));assert(events.find((x:any)=>x.kind==='RFID').payload.studentIds.includes('std_001'));assert(!JSON.stringify(events).includes(card.cardUid));
 assert.equal(db.pickupRequests.find(p=>p.id===pickup.id)?.status,'REQUESTED');assert.equal(db.shuttleTrips.find(t=>t.id===trip.id)?.passengers[0].status,'WAITING');
 await request(root+'/devices',403,parent);await request(root+'/devices',403,other);
 // Offline readiness and boarding: immutable, role-scoped and idempotent; no release action.
 const ready={clientId:randomUUID(),kind:'READY',resourceId:pickup.id,studentId:'std_001',at:Date.now(),verified:true};
 const readyResult=await request(root+'/offline-sync',200,teacher,{items:[ready]});assert.equal(readyResult.results[0].result,'APPLIED');
 assert.equal((await request(root+'/offline-sync',200,teacher,{items:[ready]})).results[0].result,'ALREADY_APPLIED');
 assert.equal((await request(root+'/offline-sync',200,teacher,{items:[{...ready,studentId:'std_002'}]})).results[0].result,'CONFLICT');
 await request(root+'/offline-sync',400,teacher,{items:[{...ready,kind:'COMPLETE'}]});await request(root+'/offline-sync',403,parent,{items:[ready]});
 const boarding={clientId:randomUUID(),kind:'BOARD',resourceId:trip.id,studentId:'std_001',at:Date.now(),verified:true};
 assert.equal((await request(root+'/offline-sync',200,wrongDriver,{items:[boarding]})).results[0].result,'CONFLICT');
 assert.equal((await request(root+'/offline-sync',200,assistant,{items:[boarding]})).results[0].result,'APPLIED');
 assert.equal((await request(root+'/offline-sync',200,assistant,{items:[boarding]})).results[0].result,'ALREADY_APPLIED');
 // Traffic contract: only coordinates, traffic-aware field mask, valid provider response; no live charges.
 process.env.EDUMORA_MOVE_TRAFFIC_ENABLED='true';process.env.GOOGLE_ROUTES_API_KEY='synthetic-test-key';
 const fakeRoutes:typeof fetch=async(url,options)=>{assert.equal(String(url),'https://routes.googleapis.com/directions/v2:computeRoutes');const body=JSON.parse(String(options?.body));assert.equal(body.routingPreference,'TRAFFIC_AWARE');assert(!JSON.stringify(body).includes('std_001'));return new Response(JSON.stringify({routes:[{duration:'420s',staticDuration:'300s',distanceMeters:2400}]}));};
 await refreshNextTraffic(Date.now(),fakeRoutes);
 assert.equal(db.moveTrafficEstimates.length,1);
 const t=db.shuttleTrips.find(t=>t.id===trip.id)!,settings=db.moveSettings.find(s=>s.schoolId===schoolId)!;
 const estimate=db.moveTrafficEstimates[0],pax=t.passengers.find(p=>p.studentId===estimate.studentId)!;
 assert.equal(currentTraffic(t,pax,settings)?.durationSeconds,420);assert.equal(currentTraffic(t,pax,settings,Date.now()+240000),null);
 await assert.rejects(fetchTrafficRoute({latitude:0,longitude:0},{latitude:1,longitude:1},[],async()=>new Response(JSON.stringify({routes:[]}))));
 const model=predictQueue(db.pickupRequests,3);assert.equal(model.confidence,'INSUFFICIENT');
 const opt=optimizeStops({latitude:0,longitude:0},[{studentId:'a',pickupPoint:'A',dropoffPoint:'A',status:'WAITING',stopLocation:{latitude:1,longitude:1}},{studentId:'b',pickupPoint:'B',dropoffPoint:'B',status:'WAITING',stopLocation:{latitude:.1,longitude:.1}}]);assert.deepEqual(opt.ordered,['b','a']);assert(opt.optimizedMeters<=opt.baselineMeters);
 // QR image generates a decodable token bound to pickup ID, not release authority.
 const payload=formatPickupQR(pickup.id,pickup.code),qr=QRCode.create(payload,{errorCorrectionLevel:'M'}),scale=5,margin=4,size=(qr.modules.size+margin*2)*scale,bitmap=new Uint8ClampedArray(size*size*4).fill(255);
 for(let y=0;y<qr.modules.size;y++)for(let x=0;x<qr.modules.size;x++)if(qr.modules.get(y,x))for(let yy=0;yy<scale;yy++)for(let xx=0;xx<scale;xx++){const pos=(((y+margin)*scale+yy)*size+(x+margin)*scale+xx)*4;bitmap[pos]=bitmap[pos+1]=bitmap[pos+2]=0;}
 const decoded=jsQR(bitmap,size,size);assert(decoded);assert.equal(parsePickupQR(decoded.data,pickup.id),pickup.code);assert.equal(parsePickupQR(decoded.data,'wrong'),null);
 // Payment amount from server fare; sandbox provider calls mocked.
 await request(root+'/billing/fares',200,admin,{routeId:route.id,monthlyAmount:350000,active:true});
 await request(root+'/billing/fares',403,parent,{routeId:route.id,monthlyAmount:500,active:true});
 assert.equal((await request(root+'/billing',200,parent)).fares[0].monthlyAmount,350000);
 await request(root+'/billing/checkout',503,parent,{studentId:'std_001',period:schoolDay().slice(0,7),idempotencyKey:randomUUID()});
 process.env.EDUMORA_DEMO_MODE='false';process.env.EDUMORA_ENV_PROFILE='staging';process.env.EDUMORA_MOVE_PAYMENT_ENABLED='true';process.env.MIDTRANS_ENV='sandbox';process.env.MIDTRANS_SERVER_KEY='synthetic-test-key';
 if(!db.subscriptions.some(s=>s.tenantId===tenantId))db.subscriptions.push({id:'test-sub',tenantId,plan:'FOUNDATION',status:'ACTIVE',periodEnd:new Date(Date.now()+86400000).toISOString(),createdAt:new Date().toISOString()});
 else for(const s of db.subscriptions.filter(s=>s.tenantId===tenantId)){s.status='ACTIVE';s.periodEnd=new Date(Date.now()+86400000).toISOString();}
 const orderBody={studentId:'std_001',period:schoolDay().slice(0,7),idempotencyKey:randomUUID(),amount:500};
 const order=await request(root+'/billing/checkout',202,parent,orderBody);assert.equal(order.amount,350000);
 assert.equal((await request(root+'/billing/checkout',200,parent,orderBody)).id,order.id);
 await request(root+'/billing/checkout',409,parent,{...orderBody,idempotencyKey:randomUUID()});await request(root+'/billing/checkout',403,parent,{...orderBody,studentId:'std_002'});
 const payment=db.movePayments.find(p=>p.id===order.id)!;
 assert(await createMoveCheckout(payment,async(url,options)=>{assert(String(url).includes('sandbox.midtrans.com'));assert.equal(JSON.parse(String(options?.body)).transaction_details.gross_amount,350000);return new Response(JSON.stringify({redirect_url:'https://app.sandbox.midtrans.com/snap/v2/vtweb/test'}));}));
 assert.throws(()=>applyMovePaymentStatus(payment,{order_id:order.id,gross_amount:500,transaction_status:'settlement'}));
 const settlement={order_id:order.id,gross_amount:'350000.00',currency:'IDR',transaction_status:'settlement'};
 globalThis.fetch=async(url,options)=>String(url).startsWith('https://api.sandbox.midtrans.com/')?new Response(JSON.stringify(settlement)):realFetch(url,options);
 const signature=createHash('sha512').update(order.id+'200'+'350000.00'+process.env.MIDTRANS_SERVER_KEY).digest('hex');
 await request('/payments/shuttle/midtrans',403,undefined,{order_id:order.id,status_code:'200',gross_amount:'350000.00',signature_key:'0'.repeat(128)});
 await request('/payments/shuttle/midtrans',200,undefined,{order_id:order.id,status_code:'200',gross_amount:'350000.00',signature_key:signature});assert.equal(payment.status,'PAID');
 await reconcileMovePayment(payment,async()=>new Response(JSON.stringify({...settlement,transaction_status:'refund'})));assert.equal(payment.status,'REVIEW');
 const old={...payment,id:'late-old',status:'CANCELLED' as const};db.movePayments.push(old);
 applyMovePaymentStatus(old,{...settlement,order_id:old.id});assert.equal(old.status,'REVIEW');
 const concurrent={...payment,id:'next-pending',status:'PENDING' as const};db.movePayments.push(concurrent);
 applyMovePaymentStatus(concurrent,{...settlement,order_id:concurrent.id});assert.equal(concurrent.status,'REVIEW');
 console.log('PASS advanced Move: '+count+' HTTP checks + traffic, queue, optimization, QR and Midtrans provider contracts');
}finally{globalThis.fetch=realFetch;await new Promise<void>(resolve=>server.close(()=>resolve()));}

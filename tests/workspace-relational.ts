// Run only against a newly created, disposable PostgreSQL database.
import assert from 'node:assert/strict';
import {Pool} from 'pg';
import {createHash} from 'node:crypto';
import {createRelationalSchema,enterTenantScope,enterControlScope,lookupMoveDeviceScope,readRelational,writeRelational} from '../src/server/storage/relational.ts';
assert(process.env.EDUMORA_WORKSPACE_TEST_DATABASE_URL,'Supply disposable database URL');
const pool=new Pool({connectionString:process.env.EDUMORA_WORKSPACE_TEST_DATABASE_URL});
const client=await pool.connect();
try{
 assert.equal((await client.query("SELECT to_regclass('edumora.schema_version') AS name")).rows[0].name,null,'Requires empty database');
 await client.query('BEGIN');await createRelationalSchema(client);await client.query('COMMIT');
 assert.equal((await client.query('SELECT version FROM edumora.schema_version')).rows[0].version,14);
 // Simulate an installed v8 schema, then exercise the non-destructive v8→v14 migration.
 await client.query('BEGIN');await client.query('DROP TABLE edumora."workspacePreferences", edumora."canteenPayments", edumora."calendarExceptions", edumora."moveSettings", edumora."pickupZones", edumora."pickupSlots", edumora."pickupRequests", edumora."shuttleTrips", edumora."moveDevices", edumora."moveDeviceEvents", edumora."moveFares", edumora."movePayments", edumora."moveOfflineReceipts", edumora."moveTrafficEstimates", edumora."platformFeatureFlags", edumora."platformAnnouncements", edumora."platformCoupons", edumora."tenantSsoConfigs", edumora."platformSettings"');await client.query('UPDATE edumora.schema_version SET version=8');
 await createRelationalSchema(client);await client.query('COMMIT');
 assert.equal((await client.query('SELECT version FROM edumora.schema_version')).rows[0].version,14);
 await client.query('BEGIN');
 const now=new Date().toISOString();
 for(const id of ['alpha','beta']){
  await client.query('INSERT INTO edumora.tenants(id,name,slug,tier,status,"createdAt","updatedAt",_position) VALUES($1,$1,$1,$2,$3,$4,$4,0)',[id,'PRO','ACTIVE',now]);
  await client.query('INSERT INTO edumora.schools(id,"tenantId",name,npsn,level,address,phone,"createdAt",_position) VALUES($1,$2,$1,$1,$3,$4,$4,$5,0)',[id+'-school',id,'SD','',now]);
 }
 await client.query('COMMIT');
 await client.query('BEGIN');await enterTenantScope(client,'alpha');
 const before=await readRelational(client,true,new Set(['workspacePreferences','pickupZones']));
 const after={...before,pickupZones:[{id:'zone1',tenantId:'alpha',schoolId:'alpha-school',name:'A',capacity:2,active:true}],workspacePreferences:[{id:'pref1',tenantId:'alpha',schoolId:'alpha-school',userId:'user1',readIds:['announcement:a'],channels:{EMAIL:false,WHATSAPP:true,PUSH:true}}]};
 await writeRelational(client,before,after,new Set(['workspacePreferences','pickupZones']));await client.query('COMMIT');
 await client.query('BEGIN');await enterTenantScope(client,'beta');
 assert.equal((await readRelational(client,true,new Set(['workspacePreferences']))).workspacePreferences.length,0);assert.equal((await readRelational(client,true,new Set(['pickupZones']))).pickupZones.length,0);await client.query('ROLLBACK');
 await client.query('BEGIN');await enterTenantScope(client,'alpha');
 const stored=(await readRelational(client,true,new Set(['workspacePreferences']))).workspacePreferences;
 assert.equal((await readRelational(client,true,new Set(['pickupZones']))).pickupZones[0].name,'A');assert.equal(stored[0].channels.EMAIL,false);assert.deepEqual(stored[0].readIds,['announcement:a']);await client.query('ROLLBACK');
 // Exercise v12 upgrade without deleting existing Move core records.
 await client.query('BEGIN');
 await client.query('DROP TABLE edumora."moveDevices",edumora."moveDeviceEvents",edumora."moveFares",edumora."movePayments",edumora."moveOfflineReceipts",edumora."moveTrafficEstimates"');
 await client.query('ALTER TABLE edumora."moveSettings" DROP COLUMN "trafficEnabled"; ALTER TABLE edumora."pickupRequests" DROP COLUMN "calledAt"');
 await client.query('UPDATE edumora.schema_version SET version=12');await createRelationalSchema(client);await client.query('COMMIT');
 await client.query('BEGIN');await enterTenantScope(client,'alpha');
 const selected=new Set(['moveDevices','moveFares','pickupZones']),initial=await readRelational(client,true,selected);
 assert.equal(initial.pickupZones[0].name,'A');
 const secret='move_'+'a'.repeat(64);
 const device={id:'alpha-device',tenantId:'alpha',schoolId:'alpha-school',kind:'PARKING',name:'Sensor',keyHash:createHash('sha256').update(secret).digest('hex'),active:true,zoneId:'zone1',lastSequence:0,createdAt:now};
 await writeRelational(client,initial,{...initial,moveDevices:[device],moveFares:[{id:'fare1',tenantId:'alpha',schoolId:'alpha-school',routeId:'route1',monthlyAmount:300000,active:true,updatedAt:now}]},selected);
 await client.query('COMMIT');
 await client.query('BEGIN');await enterTenantScope(client,'beta');const isolated=await readRelational(client,true,selected);assert.equal(isolated.moveDevices.length,0);assert.equal(isolated.moveFares.length,0);await client.query('ROLLBACK');
 await client.query('BEGIN');await enterControlScope(client);assert.equal(await lookupMoveDeviceScope(client,'/move-devices/alpha-device/telemetry','Bearer '+secret),'alpha');assert.equal(await lookupMoveDeviceScope(client,'/move-devices/alpha-device/telemetry','Bearer move_'+'b'.repeat(64)),null);await client.query('ROLLBACK');
 console.log('PASS PostgreSQL v8→v13 and v12→v13 migration, device credential routing, persistence and tenant RLS');
}finally{await client.query('ROLLBACK').catch(()=>{});client.release();await pool.end();}

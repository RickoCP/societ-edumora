// Run only against a newly created, disposable PostgreSQL database.
import assert from 'node:assert/strict';
import {Pool} from 'pg';
import {createRelationalSchema,enterTenantScope,readRelational,writeRelational} from '../src/server/storage/relational.ts';
assert(process.env.EDUMORA_WORKSPACE_TEST_DATABASE_URL,'Supply disposable database URL');
const pool=new Pool({connectionString:process.env.EDUMORA_WORKSPACE_TEST_DATABASE_URL});
const client=await pool.connect();
try{
 assert.equal((await client.query("SELECT to_regclass('edumora.schema_version') AS name")).rows[0].name,null,'Requires empty database');
 await client.query('BEGIN');await createRelationalSchema(client);await client.query('COMMIT');
 assert.equal((await client.query('SELECT version FROM edumora.schema_version')).rows[0].version,11);
 // Simulate an installed v8 schema, then exercise the non-destructive v8→v11 migration.
 await client.query('BEGIN');await client.query('DROP TABLE edumora."workspacePreferences", edumora."canteenPayments", edumora."calendarExceptions"');await client.query('UPDATE edumora.schema_version SET version=8');
 await createRelationalSchema(client);await client.query('COMMIT');
 assert.equal((await client.query('SELECT version FROM edumora.schema_version')).rows[0].version,11);
 await client.query('BEGIN');
 const now=new Date().toISOString();
 for(const id of ['alpha','beta']){
  await client.query('INSERT INTO edumora.tenants(id,name,slug,tier,status,"createdAt","updatedAt",_position) VALUES($1,$1,$1,$2,$3,$4,$4,0)',[id,'PRO','ACTIVE',now]);
  await client.query('INSERT INTO edumora.schools(id,"tenantId",name,npsn,level,address,phone,"createdAt",_position) VALUES($1,$2,$1,$1,$3,$4,$4,$5,0)',[id+'-school',id,'SD','',now]);
 }
 await client.query('COMMIT');
 await client.query('BEGIN');await enterTenantScope(client,'alpha');
 const before=await readRelational(client,true,new Set(['workspacePreferences']));
 const after={...before,workspacePreferences:[{id:'pref1',tenantId:'alpha',schoolId:'alpha-school',userId:'user1',readIds:['announcement:a'],channels:{EMAIL:false,WHATSAPP:true,PUSH:true}}]};
 await writeRelational(client,before,after,new Set(['workspacePreferences']));await client.query('COMMIT');
 await client.query('BEGIN');await enterTenantScope(client,'beta');
 assert.equal((await readRelational(client,true,new Set(['workspacePreferences']))).workspacePreferences.length,0);await client.query('ROLLBACK');
 await client.query('BEGIN');await enterTenantScope(client,'alpha');
 const stored=(await readRelational(client,true,new Set(['workspacePreferences']))).workspacePreferences;
 assert.equal(stored[0].channels.EMAIL,false);assert.deepEqual(stored[0].readIds,['announcement:a']);await client.query('ROLLBACK');
 console.log('PASS PostgreSQL v8→v11 migration, persistence and tenant RLS');
}finally{await client.query('ROLLBACK').catch(()=>{});client.release();await pool.end();}

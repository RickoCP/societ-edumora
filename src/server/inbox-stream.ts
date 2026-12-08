import {Pool,type PoolClient} from 'pg';
import {EventEmitter} from 'node:events';
import {createHash} from 'node:crypto';
import type {RequestHandler} from 'express';
import {resolveAuthContext} from './auth.ts';
import {db,createRequestDatabase,withRequestDatabase} from './db.ts';
import {enterControlScope,enterTenantScope,lookupTenantScope,readRelational} from './storage/relational.ts';
import {assertDedicatedCell} from './storage/dedicated-cell.ts';
import {tenantActive,planFor,demoMode} from './scope.ts';
import {inboxSnapshot} from './workspace.ts';
const bus=new EventEmitter();bus.setMaxListeners(0);
export const signalInbox=(tenantId?:string)=>bus.emit('change',tenantId||'');
const tokenKey=(token:string)=>createHash('sha256').update(token).digest('hex');
let pool:Pool|undefined;
let listening=false;
const collections=new Set(['tenants','plans','subscriptions','tenantAddons','schools','users','memberships','persistedSessions','workspacePreferences','announcements','broadcastOutbox']);
function startListener(){
 if(listening||!pool)return;listening=true;
 void (async()=>{let client:PoolClient|undefined;
 try{client=await pool!.connect();const c=client;await c.query('LISTEN edumora_inbox');c.on('notification',msg=>signalInbox(msg.payload||''));
 const reconnect=()=>{if(!listening)return;listening=false;c.release(true);setTimeout(startListener,3000).unref();};
 c.once('error',reconnect);c.once('end',reconnect);
 }catch{client?.release(true);listening=false;setTimeout(startListener,3000).unref();}
 })();
}
async function snapshot(token:string,schoolId:string,headers?:{tenantId?:string;schoolId?:string}):Promise<{status:200;tenantId:string;payload:ReturnType<typeof inboxSnapshot>}|{status:401|403}>{
 const read=():{status:200;tenantId:string;payload:ReturnType<typeof inboxSnapshot>}|{status:401|403}=>{
  const a=resolveAuthContext(token,headers?.tenantId,headers?.schoolId);
  if(!a)return {status:401};
  if(!tenantActive(a.tenantId)||!planFor(a.tenantId).modules.includes('M20'))return {status:403};
  if(!db.schools.some(s=>s.id===schoolId&&s.tenantId===a.tenantId))return {status:403};
  if(a.schoolId&&a.schoolId!==schoolId)return {status:403};
  return {status:200,tenantId:a.tenantId,payload:inboxSnapshot(a,schoolId)};
 };
 if(demoMode()&&!process.env.DATABASE_URL)return read();
 if(process.env.EDUMORA_STORAGE_MODE!=='relational'||!process.env.DATABASE_URL)return {status:403};
 if(!pool){
  pool=new Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:5000});
  const closePool=()=>{const p=pool;pool=undefined;void p?.end().catch(()=>{});};
  process.once('SIGTERM',closePool);process.once('SIGINT',closePool);
 }
 startListener();
 const c=await pool.connect();try{
 await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');await enterControlScope(c);await assertDedicatedCell(c);
 const tenant=await lookupTenantScope(c,'Bearer '+token);if(!tenant)return {status:401};
 await enterTenantScope(c,tenant);const data=await readRelational(c,true,collections);
 return withRequestDatabase(createRequestDatabase(data),read);
 }finally{await c.query('ROLLBACK').catch(()=>{});c.release();}
}
const connections=new Map<string,number>();
export const inboxStream:RequestHandler=async(req,res)=>{
 const token=req.headers.authorization?.startsWith('Bearer ')?req.headers.authorization.slice(7):'';
 if(!token)return res.sendStatus(401);
 const key=tokenKey(token);
 if((connections.get(key)||0)>=3||bus.listenerCount('change')>=200)return res.sendStatus(429);
 const reqHeaders={tenantId:typeof req.headers['x-tenant-id']==='string'?req.headers['x-tenant-id']:undefined,schoolId:typeof req.headers['x-school-id']==='string'?req.headers['x-school-id']:undefined};
 let initial;try{initial=await snapshot(token,req.params.schoolId,reqHeaders);}catch{return res.sendStatus(503);}
 if(initial.status!==200)return res.sendStatus(initial.status);if(res.destroyed)return;
 if((connections.get(key)||0)>=3||bus.listenerCount('change')>=200)return res.sendStatus(429);
 const streamTenantId=initial.tenantId;
 connections.set(key,(connections.get(key)||0)+1);
 res.set({'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no','Connection':'keep-alive'});res.flushHeaders();
 let last='',busy=false,dirty=false,closed=false;
 const send=(data:unknown)=>{const next=JSON.stringify(data);if(next!==last){last=next;if(!res.write('event: inbox\ndata: '+next+'\n\n'))res.end();}};
 const refresh=async()=>{if(closed)return;if(busy){dirty=true;return;}busy=true;try{const data=await snapshot(token,req.params.schoolId,reqHeaders);if(data.status!==200){res.end();return;}if(!closed)send(data.payload);}catch{res.end();}finally{busy=false;if(dirty){dirty=false;void refresh();}}};
 const wake=(targetTenant?:string)=>{if(!targetTenant||targetTenant===streamTenantId)void refresh();};bus.on('change',wake);
 const heartbeat=setInterval(()=>{if(!res.write(': heartbeat\n\n'))res.end();else void refresh();},25000);
 res.once('close',()=>{closed=true;clearInterval(heartbeat);bus.off('change',wake);const n=(connections.get(key)||1)-1;if(n)connections.set(key,n);else connections.delete(key);});
 send(initial.payload);
};


import {Pool,type PoolClient} from 'pg';
import {EventEmitter} from 'node:events';
import type {RequestHandler} from 'express';
import {resolveAuthContext} from './auth.ts';
import {createRequestDatabase,withRequestDatabase} from './db.ts';
import {enterControlScope,enterTenantScope,lookupTenantScope,readRelational} from './storage/relational.ts';
import {assertDedicatedCell} from './storage/dedicated-cell.ts';
import {tenantActive,planFor,demoMode} from './scope.ts';
import {inboxSnapshot} from './workspace.ts';
const bus=new EventEmitter();bus.setMaxListeners(0);
export const signalInbox=()=>bus.emit('change');
let pool:Pool|undefined;
let listening=false;
const collections=new Set(['tenants','plans','subscriptions','tenantAddons','schools','users','memberships','persistedSessions','workspacePreferences','announcements','broadcastOutbox']);
function startListener(){
 if(listening||!pool)return;listening=true;
 void (async()=>{let client:PoolClient|undefined;
 try{client=await pool!.connect();const c=client;await c.query('LISTEN edumora_inbox');c.on('notification',signalInbox);
 const reconnect=()=>{if(!listening)return;listening=false;c.release(true);setTimeout(startListener,3000).unref();};
 c.once('error',reconnect);c.once('end',reconnect);
 }catch{client?.release(true);listening=false;setTimeout(startListener,3000).unref();}
 })();
}
async function snapshot(token:string,schoolId:string){
 const read=()=>{const a=resolveAuthContext(token,undefined,schoolId);return a&&tenantActive(a.tenantId)&&planFor(a.tenantId).modules.includes('M20')?inboxSnapshot(a,schoolId):null;};
 if(demoMode()&&!process.env.DATABASE_URL)return read();
 if(process.env.EDUMORA_STORAGE_MODE!=='relational'||!process.env.DATABASE_URL)return null;
 pool??=new Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:5000});startListener();
 const c=await pool.connect();try{
 await c.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');await enterControlScope(c);await assertDedicatedCell(c);
 const tenant=await lookupTenantScope(c,'Bearer '+token);if(!tenant)return null;
 await enterTenantScope(c,tenant);const data=await readRelational(c,true,collections);
 return withRequestDatabase(createRequestDatabase(data),read);
 }finally{await c.query('ROLLBACK').catch(()=>{});c.release();}
}
const connections=new Map<string,number>();
export const inboxStream:RequestHandler=async(req,res)=>{
 const token=req.headers.authorization?.startsWith('Bearer ')?req.headers.authorization.slice(7):'';
 if(!token)return res.sendStatus(401);
 if((connections.get(token)||0)>=3||bus.listenerCount('change')>=200)return res.sendStatus(429);
 let initial;try{initial=await snapshot(token,req.params.schoolId);}catch{return res.sendStatus(503);}
 if(!initial)return res.sendStatus(403);if(res.destroyed)return;
 if((connections.get(token)||0)>=3||bus.listenerCount('change')>=200)return res.sendStatus(429);
 connections.set(token,(connections.get(token)||0)+1);
 res.set({'Content-Type':'text/event-stream','Cache-Control':'no-store, no-transform','X-Accel-Buffering':'no','Connection':'keep-alive'});res.flushHeaders();
 let last='',busy=false,dirty=false,closed=false;
 const send=(data:unknown)=>{const next=JSON.stringify(data);if(next!==last){last=next;if(!res.write('event: inbox\ndata: '+next+'\n\n'))res.end();}};
 const refresh=async()=>{if(closed)return;if(busy){dirty=true;return;}busy=true;try{const data=await snapshot(token,req.params.schoolId);if(!data){res.end();return;}if(!closed)send(data);}catch{res.end();}finally{busy=false;if(dirty){dirty=false;void refresh();}}};
 const wake=()=>void refresh();bus.on('change',wake);
 const heartbeat=setInterval(()=>{if(!res.write(': heartbeat\n\n'))res.end();else void refresh();},25000);
 res.once('close',()=>{closed=true;clearInterval(heartbeat);bus.off('change',wake);const n=(connections.get(token)||1)-1;if(n)connections.set(token,n);else connections.delete(token);});
 send(initial);void refresh();
};

import {createClient} from 'redis';
import {createHash} from 'node:crypto';
import type {RequestHandler} from 'express';
import { normalizeEnvValue } from './env.ts';
const script="local n=redis.call('INCR', KEYS[1]); if n==1 then redis.call('PEXPIRE', KEYS[1],ARGV[1]); end; return n";
export async function createRateLimiter():Promise<RequestHandler>{
 const url=normalizeEnvValue(process.env.REDIS_URL);
 const client=url?createClient({url,disableOfflineQueue:true,socket:{connectTimeout:4000,reconnectStrategy:(n)=>Math.min(1000*n,10000)}}):null;
 if(client){client.on('error',()=>console.warn('[rate-limit] Redis unavailable'));void client.connect().catch(()=>{});}
 const local=new Map<string,{count:number;until:number}>();
 const digest=(v:string)=>createHash('sha256').update(v).digest('hex');
 const count=async(key:string)=>{
  if(client){if(!client.isReady)throw Error('Redis unavailable');return Number(await client.eval(script,{keys:['edumora:limit:'+key],arguments:['60000']}));}
  const now=Date.now();if(local.size>=10000)for(const [k,v] of local)if(v.until<now)local.delete(k);
  if(local.size>=10000&&!local.has(key))throw Error('Local limit capacity');
  let entry=local.get(key);if(!entry||entry.until<now){entry={count:0,until:now+60000};local.set(key,entry);}return ++entry.count;
 };
 return async(req,res,next)=>{
  if(req.method==='POST'&&/^\/move-devices\/[^/]+\/telemetry$/.test(req.path)){
   try{
    const hits=await count(digest('device:'+req.path+':'+req.ip));
    const ipHits=await count(digest('device-ip:'+req.ip));
    if(hits>120||ipHits>600){res.setHeader('Retry-After','60');return res.status(429).json({error:{code:'RATE_LIMIT',message:'Telemetri terlalu sering.'}});}
    // Track repeated unauthorized attempts per IP to stop credential brute-force.
    const failKey=digest('device-authfail:'+req.ip);
    const prevFail=local.get(failKey);
    if(!client&&prevFail&&prevFail.until>Date.now()&&prevFail.count>=25){res.setHeader('Retry-After','60');return res.status(429).json({error:{code:'RATE_LIMIT',message:'Terlalu banyak kegagalan autentikasi perangkat.'}});}
    res.on('finish',()=>{if(res.statusCode===401)void count(failKey).catch(()=>{});});
    return next();
   }catch{return res.status(503).json({error:{code:'RATE_LIMIT_UNAVAILABLE',message:'Layanan telemetri tidak tersedia.'}});}
  }
  if(req.method!=='POST'||(!/^\/(auth\/(login|request-verification|request-reset|reset-password|verify-email|accept-invite|mfa\/enable|mfa\/setup|sso\/(challenge|link|login|authorize|exchange|unlink))|saas\/register)$/.test(req.path)&&!/^\/public\/sites\/[^/]+\/[^/]+\/admissions$/.test(req.path)))return next();
  try{
   const ip=await count(digest('ip:'+req.ip));const email=typeof req.body?.email==='string'?req.body.email.toLowerCase().slice(0,254):'';
   const account=email?await count(digest('email:'+email)):0;
   if(ip>30||account>8){res.setHeader('Retry-After','60');return res.status(429).json({error:{code:'RATE_LIMIT',message:'Coba lagi dalam satu menit.'}});}
   next();
  }catch{return res.status(503).json({error:{code:'RATE_LIMIT_UNAVAILABLE',message:'Layanan autentikasi sementara tidak tersedia.'}});}
 };
}

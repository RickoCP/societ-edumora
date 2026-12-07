import assert from 'node:assert/strict';
import express from 'express';
import {once} from 'node:events';
import {observeRequests,prometheusMetrics} from '../src/server/monitoring.ts';
const app=express();app.use(observeRequests);app.get('/metrics',prometheusMetrics);app.get('/secret/:id',(_req,res)=>res.sendStatus(204));
const server=app.listen(0,'127.0.0.1');await once(server,'listening');
const base='http://127.0.0.1:'+(server.address() as any).port;
process.env.EDUMORA_METRICS_TOKEN='test-only-secret-token-abcdefghijklmnopqrstuvwxyz';
try{
 assert.equal((await fetch(base+'/metrics')).status,404);
 await fetch(base+'/secret/private-identifier');
 const r=await fetch(base+'/metrics',{headers:{Authorization:'Bearer '+process.env.EDUMORA_METRICS_TOKEN}});
 assert.equal(r.status,200);const text=await r.text();
 assert(text.includes('edumora_http_requests_total'));assert(!text.includes('private-identifier'));assert(!text.includes(process.env.EDUMORA_METRICS_TOKEN));
 console.log('Metrics authentication, bounded labels, and absence of request identifiers passed.');
}finally{server.close();await once(server,'close');}

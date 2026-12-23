import {timingSafeEqual} from 'node:crypto';
import type {RequestHandler} from 'express';
const counts=new Map<string,{total:number;duration:number}>();
let inFlight=0;
export const observeRequests:RequestHandler=(req,res,next)=>{
 const started=performance.now();inFlight++;
 let done=false;const record=()=>{
  if(done)return;done=true;inFlight--;
  const method=['GET','POST','PATCH','PUT','DELETE','HEAD','OPTIONS'].includes(req.method)?req.method:'OTHER';
  const status=res.writableFinished?Math.floor(res.statusCode/100)+'xx':'aborted';
  const key=method+'|'+status;const previous=counts.get(key)||{total:0,duration:0};
  previous.total++;previous.duration+=(performance.now()-started)/1000;counts.set(key,previous);
 };
 res.once('finish',record);res.once('close',record);next();
};
export const prometheusMetrics:RequestHandler=(req,res)=>{
 const configured=process.env.EDUMORA_METRICS_TOKEN,authorization=req.headers.authorization;
 if(!configured||configured.length<32||!authorization?.startsWith('Bearer '))return res.sendStatus(404);
 const actual=Buffer.from(authorization.slice(7)),expected=Buffer.from(configured);
 if(actual.length!==expected.length||!timingSafeEqual(actual,expected))return res.sendStatus(404);
 let output='# TYPE edumora_http_in_flight gauge\nedumora_http_in_flight '+inFlight+'\n# TYPE edumora_http_requests_total counter\n# TYPE edumora_http_duration_seconds_total counter\n';
 for(const [key,v] of counts){const [method,status]=key.split('|');const labels='{method="'+method+'",status="'+status+'"}';output+='edumora_http_requests_total'+labels+' '+v.total+'\nedumora_http_duration_seconds_total'+labels+' '+v.duration.toFixed(6)+'\n';}
 output+='process_resident_memory_bytes '+process.memoryUsage().rss+'\nprocess_uptime_seconds '+process.uptime()+'\n';
 res.setHeader('Cache-Control','no-store');return res.type('text/plain').send(output);
};
export function getHttpMetricsSummary(){
 let total=0,errors5xx=0,errors4xx=0,durationSum=0;
 const byStatus:Record<string,number>={};
 for(const [key,v] of counts){
  const status=key.split('|')[1];
  total+=v.total;durationSum+=v.duration;
  byStatus[status]=(byStatus[status]||0)+v.total;
  if(status==='5xx')errors5xx+=v.total;
  if(status==='4xx')errors4xx+=v.total;
 }
 return {inFlight,totalRequests:total,errors4xx,errors5xx,avgDurationMs:total?Math.round((durationSum/total)*10000)/10:0,byStatus};
}

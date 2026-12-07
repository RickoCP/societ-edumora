import {randomUUID} from 'node:crypto';
import {db} from './db.ts';
import type {AIUsageEntry} from './saas-model.ts';
type Usage={promptTokenCount?:number;candidatesTokenCount?:number;totalTokenCount?:number;thoughtsTokenCount?:number};
const nonnegative=(v:unknown)=>typeof v==='number'&&Number.isSafeInteger(v)&&v>=0;
export function usageReservation(input:string){
 // Upper-budget estimate for UTF-8 prompt; unknown provider usage is reserved,
 // not reported as measured usage. Additional reasoning tokens may be billed.
 return Buffer.byteLength(input,'utf8')+2400;
}
export function recordAiUsage(tenantId:string,model:string,status:AIUsageEntry['status'],reserve:number,usage?:Usage){
 const known=!!usage&&nonnegative(usage.promptTokenCount)&&nonnegative(usage.totalTokenCount)&&usage.totalTokenCount!>=usage.promptTokenCount!;
 const inputTokens=known?usage!.promptTokenCount!:0,totalTokens=known?usage!.totalTokenCount!:status==='DEMO'?0:reserve;
 const outputTokens=known?totalTokens-inputTokens:0;
 const inputRate=process.env.EDUMORA_AI_INPUT_USD_PER_MILLION,outputRate=process.env.EDUMORA_AI_OUTPUT_USD_PER_MILLION;
 const cost=known&&inputRate!==undefined&&outputRate!==undefined&&inputRate.trim()!==''&&outputRate.trim()!==''&&[Number(inputRate),Number(outputRate)].every(v=>Number.isFinite(v)&&v>=0)?Math.ceil(inputTokens*Number(inputRate)+outputTokens*Number(outputRate)):undefined;
 const row:AIUsageEntry={id:randomUUID(),tenantId,month:new Date().toISOString().slice(0,7),model,status,inputTokens,outputTokens,totalTokens,usageKnown:known,estimatedCostMicros:Number.isSafeInteger(cost)?cost:undefined,currency:Number.isSafeInteger(cost)?'USD':undefined,createdAt:new Date().toISOString()};
 db.aiUsageEntries.push(row);return row;
}
export function monthlyAiUsage(tenantId:string,month:string){
 const entries=db.aiUsageEntries.filter(x=>x.tenantId===tenantId&&x.month===month);
 return {requests:entries.length,measuredTokens:entries.filter(x=>x.usageKnown).reduce((n,x)=>n+x.totalTokens,0),budgetedTokens:entries.reduce((n,x)=>n+x.totalTokens,0),unknownUsage:entries.filter(x=>!x.usageKnown&&x.status!=='DEMO').length,estimatedCostMicros:entries.filter(x=>x.estimatedCostMicros!=null).reduce((n,x)=>n+x.estimatedCostMicros!,0),pricedRequests:entries.filter(x=>x.estimatedCostMicros!=null).length};
}

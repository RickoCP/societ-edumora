import {listKnowledge} from './storage/repositories.ts';
import {z} from 'zod';
import {randomUUID} from 'node:crypto';
import type {Router,RequestHandler} from 'express';
import {db,type KnowledgeDocument} from './db.ts';
import type {AuthContext} from './auth.ts';
import {embed,chunkDocument,replaceChunks,vectorConfigured} from './vector.ts';
import {recordAiUsage,monthlyAiUsage,usageReservation} from './ai-usage.ts';
import {deny,planFor} from './scope.ts';
const management=(a:AuthContext)=>['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN'].includes(a.role);
export function canReadKnowledge(a:AuthContext,d:KnowledgeDocument){
 return d.tenantId===a.tenantId&&(!a.schoolId||a.schoolId===d.schoolId)&&(d.accessRole==='ALL'||d.accessRole==='STAFF_ONLY'&&['TEACHER','HOMEROOM_TEACHER'].includes(a.role)||management(a));
}
const tokens=(s:string)=>new Set(s.toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}]{3,}/gu)||[]);
export function retrieveKnowledge(a:AuthContext,query:string,schoolId?:string){
 const terms=tokens(query);
 return db.knowledgeDocuments.filter(d=>canReadKnowledge(a,d)&&(!schoolId||d.schoolId===schoolId)).map(d=>{
  const title=tokens(d.title),body=tokens(d.content);let score=0;
  for(const t of terms)score+=(title.has(t)?3:0)+(body.has(t)?1:0);
  return {d,score};
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.d.id.localeCompare(b.d.id)).slice(0,4).map(({d})=>({id:d.id,title:d.title,excerpt:d.content.slice(0,2000)}));
}
export function attachKnowledgeRoutes(router:Router,auth:RequestHandler){
 router.get('/schools/:schoolId/knowledge/documents',auth,async(req,res,next)=>{
  const a=(req as any).auth as AuthContext;
  try{return res.json({data:await listKnowledge(a,req.params.schoolId)});}catch(e){next(e);}
 });
 router.post('/schools/:schoolId/knowledge/documents/:id/index',auth,async(req,res)=>{
  const a=(req as any).auth as AuthContext;if(!management(a))return deny(res,403,'FORBIDDEN','Admin sekolah diperlukan.');
  const row=db.knowledgeDocuments.find(d=>d.id===req.params.id&&d.tenantId===a.tenantId&&d.schoolId===req.params.schoolId);
  if(!row)return deny(res,404,'NOT_FOUND','Dokumen tidak ditemukan.');
  if(!vectorConfigured())return deny(res,503,'VECTOR_NOT_CONFIGURED','Embedding belum dikonfigurasi.');
  const chunks=chunkDocument(row.content),model=process.env.EDUMORA_EMBEDDING_MODEL!,month=new Date().toISOString().slice(0,7),reserve=chunks.reduce((n,c)=>n+usageReservation(c),0);
  const plan=planFor(a.tenantId);let usage=db.saasUsage.find(x=>x.tenantId===a.tenantId&&x.month===month);
  if(!usage){usage={tenantId:a.tenantId,month,ai:0};db.saasUsage.push(usage);}
  if(usage.ai>=plan.aiMonthly||monthlyAiUsage(a.tenantId,month).budgetedTokens+reserve>plan.aiMonthly*24000)return deny(res,429,'AI_QUOTA_EXCEEDED','Kuota AI habis.');
  usage.ai++;
  try{const vectors=await embed(chunks,'RETRIEVAL_DOCUMENT');replaceChunks(row,model,chunks,vectors);recordAiUsage(a.tenantId,model,'SUCCESS',reserve);return res.json({data:{id:row.id,chunks:chunks.length,model}});}
  catch{recordAiUsage(a.tenantId,model,'FAILED',reserve);return deny(res,424,'EMBEDDING_FAILED','Penyedia embedding belum tersedia.');}
 });
 router.post('/schools/:schoolId/knowledge/documents',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;if(!management(a))return deny(res,403,'FORBIDDEN','Admin sekolah diperlukan.');
  const parsed=z.object({title:z.string().trim().min(3).max(150),category:z.enum(['SOP','POLICY','REGULATION','CURRICULUM_GUIDE']),content:z.string().trim().min(20).max(30000),accessRole:z.enum(['ALL','STAFF_ONLY','MANAGEMENT_ONLY'])}).safeParse(req.body);
  if(!parsed.success)return deny(res,400,'INVALID_INPUT','Dokumen tidak valid.');
  const limit=Math.max(10,planFor(a.tenantId).maxSchools*100);
  if(db.knowledgeDocuments.filter(d=>d.tenantId===a.tenantId).length>=limit)return deny(res,409,'QUOTA_EXCEEDED','Kuota pengetahuan habis.');
  const row={id:randomUUID(),tenantId:a.tenantId,schoolId:req.params.schoolId,...parsed.data,updatedAt:new Date().toISOString()};
  db.knowledgeDocuments.push(row);return res.status(201).json({data:row});
 });
}

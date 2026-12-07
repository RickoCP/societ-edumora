import {createHash,randomUUID} from 'node:crypto';
import {db,type KnowledgeDocument} from './db.ts';
import type {AuthContext} from './auth.ts';
import {canReadKnowledge} from './knowledge.ts';
import {repositoryClient} from './storage/repositories.ts';
export interface KnowledgeChunk {id:string;tenantId:string;schoolId:string;documentId:string;model:string;documentHash:string;ordinal:number;text:string;embedding:number[]}
export const vectorDimension=768;
export const documentHash=(d:KnowledgeDocument)=>createHash('sha256').update(d.content).digest('hex');
export function chunkDocument(content:string){
 const chars=Array.from(content.trim()),chunks:string[]=[];
 for(let start=0;start<chars.length;start+=1400){chunks.push(chars.slice(start,start+1600).join(''));if(start+1600>=chars.length)break;}
 return chunks;
}
export function validateEmbedding(v:unknown):v is number[]{return Array.isArray(v)&&v.length===vectorDimension&&v.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=1e6)&&v.some(x=>x!==0);}
export function cosine(a:number[],b:number[]){let dot=0,aa=0,bb=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];aa+=a[i]*a[i];bb+=b[i]*b[i];}return dot/Math.sqrt(aa*bb);}
export function vectorConfigured(){return process.env.EDUMORA_VECTOR_ENABLED==='true'&&!!process.env.EDUMORA_EMBEDDING_MODEL&&!!process.env.GEMINI_API_KEY;}
export async function embed(contents:string[],task:'RETRIEVAL_DOCUMENT'|'RETRIEVAL_QUERY'){
 if(!vectorConfigured())throw Error('VECTOR_NOT_CONFIGURED');
 const {GoogleGenAI}=await import('@google/genai');
 const ai=new GoogleGenAI({apiKey:process.env.GEMINI_API_KEY!,httpOptions:{timeout:15000,headers:{'User-Agent':'aistudio-build'}}});
 const r=await ai.models.embedContent({model:process.env.EDUMORA_EMBEDDING_MODEL!,contents,config:{outputDimensionality:vectorDimension,taskType:task}});
 const vectors=r.embeddings?.map(e=>e.values)||[];
 if(vectors.length!==contents.length||!vectors.every(validateEmbedding))throw Error('INVALID_EMBEDDING');
 return vectors as number[][];
}
export function replaceChunks(d:KnowledgeDocument,model:string,chunks:string[],vectors:number[][]){
 if(chunks.length!==vectors.length||!vectors.every(validateEmbedding))throw Error('INVALID_EMBEDDING');
 db.knowledgeChunks=db.knowledgeChunks.filter(c=>c.documentId!==d.id||c.tenantId!==d.tenantId);
 const hash=documentHash(d);
 db.knowledgeChunks.push(...chunks.map((text,ordinal)=>({id:randomUUID(),tenantId:d.tenantId,schoolId:d.schoolId,documentId:d.id,model,documentHash:hash,ordinal,text,embedding:vectors[ordinal]})));
}
export async function retrieveSemantic(a:AuthContext,schoolId:string|undefined,model:string,query:number[]){
 if(!validateEmbedding(query))throw Error('INVALID_EMBEDDING');
 // Scope and current-content revision first; rank only authorized chunks.
 const eligible=db.knowledgeDocuments.filter(d=>canReadKnowledge(a,d)&&(!schoolId||d.schoolId===schoolId));
 if(!eligible.length)return [];
 const allowed=new Map(eligible.map(d=>[d.id,d]));const revisions=Object.fromEntries(eligible.map(d=>[d.id,documentHash(d)]));
 const client=repositoryClient();
 let rows:{documentId:string;text:string;score:number}[];
 if(client){
  const available=await client.query("SELECT 1 FROM pg_extension e JOIN pg_namespace n ON n.oid=e.extnamespace WHERE e.extname='vector' AND n.nspname='public'");
  if(!available.rowCount)throw Error('PGVECTOR_NOT_INSTALLED');
  await client.query('SAVEPOINT semantic_lookup');
  try{const result=await client.query(`WITH scoped AS MATERIALIZED (
   SELECT "documentId",text,embedding FROM edumora."knowledgeChunks"
   WHERE "tenantId"=$1 AND ($2::text IS NULL OR "schoolId"=$2) AND model=$3 AND "documentId"=ANY($4::text[]) AND "documentHash"=($5::jsonb->>"documentId")
  ) SELECT "documentId",text,1-((embedding::text)::public.vector <=> $6::public.vector) AS score FROM scoped ORDER BY (embedding::text)::public.vector <=> $6::public.vector, "documentId",text LIMIT 20`,
   [a.tenantId,schoolId||null,model,[...allowed.keys()],JSON.stringify(revisions),JSON.stringify(query)]);
  rows=result.rows;await client.query('RELEASE SAVEPOINT semantic_lookup');
  }catch(e){await client.query('ROLLBACK TO SAVEPOINT semantic_lookup');await client.query('RELEASE SAVEPOINT semantic_lookup');throw e;}
 }else rows=db.knowledgeChunks.filter(c=>c.tenantId===a.tenantId&&(!schoolId||c.schoolId===schoolId)&&c.model===model&&revisions[c.documentId]===c.documentHash&&validateEmbedding(c.embedding)).map(c=>({documentId:c.documentId,text:c.text,score:cosine(c.embedding,query)})).sort((a,b)=>b.score-a.score);
 const found=new Set<string>();
 return rows.filter(r=>r.score>0.2&&allowed.has(r.documentId)&&!found.has(r.documentId)&&found.add(r.documentId)).slice(0,4).map(r=>({id:r.documentId,title:allowed.get(r.documentId)!.title,excerpt:r.text.slice(0,2000)}));
}

import {AsyncLocalStorage} from 'node:async_hooks';
import type {PoolClient} from 'pg';
import {db,type School,type KnowledgeDocument} from '../db.ts';
import type {AuthContext} from '../auth.ts';
const requestClient=new AsyncLocalStorage<PoolClient>();
export function withRepositoryClient<T>(client:PoolClient,fn:()=>T):T{return requestClient.run(client,fn);}
export async function listSchools(auth:AuthContext):Promise<School[]>{
 const client=requestClient.getStore();
 if(!client)return db.schools.filter(s=>s.tenantId===auth.tenantId&&(!auth.schoolId||s.id===auth.schoolId));
 const result=await client.query<School>('SELECT id,"tenantId",name,npsn,level,address,phone,"createdAt" FROM edumora.schools WHERE "tenantId"=$1 AND ($2::text IS NULL OR id=$2) ORDER BY "_position",id',[auth.tenantId,auth.schoolId]);
 return result.rows;
}
export async function listKnowledge(auth:AuthContext,schoolId:string):Promise<KnowledgeDocument[]>{
 const client=requestClient.getStore();
 const management=['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN'].includes(auth.role),staff=['TEACHER','HOMEROOM_TEACHER'].includes(auth.role);
 const roles=management?['ALL','STAFF_ONLY','MANAGEMENT_ONLY']:staff?['ALL','STAFF_ONLY']:['ALL'];
 if(auth.schoolId&&auth.schoolId!==schoolId)return [];
 if(!client)return db.knowledgeDocuments.filter(d=>d.tenantId===auth.tenantId&&d.schoolId===schoolId&&roles.includes(d.accessRole));
 const result=await client.query<KnowledgeDocument>('SELECT id,"tenantId","schoolId",title,category,content,"accessRole","updatedAt" FROM edumora."knowledgeDocuments" WHERE "tenantId"=$1 AND "schoolId"=$2 AND "accessRole"=ANY($3::text[]) ORDER BY "_position",id',[auth.tenantId,schoolId,roles]);
 return result.rows;
}

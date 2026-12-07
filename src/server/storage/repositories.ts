import {schema} from './schema.ts';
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

export const directSchoolLists={
  "classrooms": "classrooms",
  "admissions/applications": "admissionApplications",
  "hr/leave-requests": "leaveRequests",
  "hr/payroll": "payrollSlips",
  "library/books": "books",
  "assets": "assetItems",
  "emergency/drills": "emergencyDrills",
  "wellbeing/reports": "bullyingReports",
  "budget/plans": "budgetPlans",
  "adaptive/skills": "adaptiveSkills",
  "portfolio/artifacts": "portfolioArtifacts",
  "pbl/projects": "pblProjects",
  "training/records": "teacherTrainings",
  "parent-conferences": "parentConferences",
  "alumni": "alumniMembers",
  "early-warning": "earlyWarningSignals",
  "offline-sync": "offlineQueueItems",
  "integrations": "integrationConnectors"
} as const;
const directCollections=new Set<string>(Object.values(directSchoolLists));
export function isDirectSchoolList(path:string){const m=path.match(/^\/schools\/[^/]+\/(.+)$/);return !!m&&Object.hasOwn(directSchoolLists,m[1]);}
export async function listSchoolCollection(auth:AuthContext,schoolId:string,name:string){
 if(!directCollections.has(name)||!schema[name]?.fields.tenantId||!schema[name].fields.schoolId)throw Error('Unsupported repository');
 if(auth.schoolId&&auth.schoolId!==schoolId)return [];
 const client=requestClient.getStore();
 if(!client)return ((db as any)[name] as any[]).filter(r=>r.tenantId===auth.tenantId&&r.schoolId===schoolId);
 const columns=Object.keys(schema[name].fields).map(c=>'"'+c+'"').join(',');
 const result=await client.query('SELECT '+columns+' FROM edumora."'+name+'" WHERE "tenantId"=$1 AND "schoolId"=$2 ORDER BY "_position",'+schema[name].key.map(c=>'"'+c+'"').join(','),[auth.tenantId,schoolId]);
 return result.rows;
}

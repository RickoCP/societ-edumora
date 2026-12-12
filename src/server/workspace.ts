import {db} from './db.ts';
import {classAccess,ownsStudent,planFor,deny} from './scope.ts';
import type {AuthContext} from './auth.ts';
import type {Router,RequestHandler} from 'express';
import {z} from 'zod';
import {randomUUID} from 'node:crypto';

export const messages=(a:AuthContext,schoolId:string)=>{
  const audience=a.role==='STUDENT'?'STUDENTS':a.role==='PARENT_GUARDIAN'?'PARENTS':['TEACHER','HOMEROOM_TEACHER'].includes(a.role)?'TEACHERS':'ALL';
  const same=(r:{tenantId:string;schoolId:string})=>r.tenantId===a.tenantId&&r.schoolId===schoolId;
  return [...db.announcements.filter(r=>same(r)&&(r.targetRole==='ALL'||r.targetRole===audience)).map(r=>({id:'announcement:'+r.id,title:r.title,body:r.content,date:r.publishedAt,channel:'ANNOUNCEMENT'})),
   ...db.broadcastOutbox.filter(r=>same(r)&&r.recipientTarget===a.user.id).map(r=>({id:'broadcast:'+r.id,title:'Pesan sekolah',body:r.message,date:r.sentAt||'',channel:r.channel}))].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,200);
 };
export const getPref=(a:AuthContext,schoolId:string)=>db.workspacePreferences.find(p=>p.tenantId===a.tenantId&&p.schoolId===schoolId&&p.userId===a.user.id);
export function inboxSnapshot(a:AuthContext,schoolId:string){
 const pref=getPref(a,schoolId);
 const isAdmin=['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN','PLATFORM_SUPER_ADMIN'].includes(a.role);
 const outbox=isAdmin?db.broadcastOutbox.filter(b=>b.tenantId===a.tenantId&&b.schoolId===schoolId):[];
 const deliverySummary=isAdmin?{queued:outbox.filter(b=>b.status==='QUEUED').length,sent:outbox.filter(b=>b.status==='SENT').length,failed:outbox.filter(b=>b.status==='FAILED').length,suppressed:outbox.filter(b=>b.status==='SUPPRESSED').length}:null;
 return {entries:messages(a,schoolId).map(m=>({...m,read:pref?.readIds.includes(m.id)||false})),preferences:pref?.channels||{EMAIL:true,WHATSAPP:true,PUSH:true},deliverySummary};
}
export function attachWorkspaceRoutes(router:Router,auth:RequestHandler){
 router.post('/schools/:schoolId/grades/bulk',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const schoolId=req.params.schoolId;
  const p=z.object({classroomId:z.string(),rows:z.array(z.object({studentId:z.string(),assessmentId:z.string(),score:z.number().finite().min(0)})).min(1).max(500)}).safeParse(req.body);
  if(!p.success)return deny(res,400,'INVALID_GRADE','Data nilai tidak valid.');
  const {classroomId,rows}=p.data;
  if(!classAccess(a,classroomId)||new Set(rows.map(r=>r.studentId+'|'+r.assessmentId)).size!==rows.length)return deny(res,400,'INVALID_GRADE','Kelas atau duplikasi nilai tidak valid.');
  const same=(x:{tenantId:string;schoolId:string;classroomId:string})=>x.tenantId===a.tenantId&&x.schoolId===schoolId&&x.classroomId===classroomId;
  if(rows.some(r=>!db.students.some(s=>same(s)&&s.id===r.studentId&&s.status==='ACTIVE')||!db.assessments.some(s=>same(s)&&s.id===r.assessmentId&&r.score<=s.maxScore)))return deny(res,400,'INVALID_GRADE','Siswa, asesmen atau nilai di luar kelas.');
  const now=new Date().toISOString();
  for(const r of rows){
   const existing=db.gradeEntries.find(g=>g.tenantId===a.tenantId&&g.schoolId===schoolId&&g.studentId===r.studentId&&g.assessmentId===r.assessmentId);
   if(existing)Object.assign(existing,{score:r.score,gradedBy:a.user.id,gradedAt:now});
   else db.gradeEntries.push({id:randomUUID(),tenantId:a.tenantId,schoolId,...r,feedback:'',gradedBy:a.user.id,gradedAt:now});
  }
  db.addAuditLog({tenantId:a.tenantId,schoolId,userId:a.user.id,userName:a.user.name,action:'GRADES_BULK_UPDATED',resource:'classroom',resourceId:classroomId,details:{count:rows.length}});
  res.json({data:{count:rows.length}});
 });
 router.get('/schools/:schoolId/library/borrowers',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;
  if(a.role==='STUDENT')return deny(res,403,'FORBIDDEN','Akses ditolak.');
  res.json({data:db.students.filter(s=>s.tenantId===a.tenantId&&s.schoolId===req.params.schoolId&&s.status==='ACTIVE').map(({id,fullName,nis})=>({id,fullName,nis}))});
 });
 router.get('/schools/:schoolId/students/:id/dossier',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const {schoolId,id}=req.params;
  const same=(r:{tenantId:string;schoolId:string})=>r.tenantId===a.tenantId&&r.schoolId===schoolId;
  const student=db.students.find(s=>same(s)&&s.id===id);
  if(!student||!classAccess(a,student.classroomId)||(['STUDENT','PARENT_GUARDIAN'].includes(a.role)&&!ownsStudent(a,id)))return deny(res,404,'NOT_FOUND','Siswa tidak tersedia.');
  const modules=planFor(a.tenantId).modules,teacher=['TEACHER','HOMEROOM_TEACHER'].includes(a.role),consumer=['STUDENT','PARENT_GUARDIAN'].includes(a.role);
  const own=<T extends {tenantId:string;schoolId:string;studentId:string}>(rows:T[])=>rows.filter(r=>same(r)&&r.studentId===id);
  const data={student:{id:student.id,fullName:student.fullName,nis:student.nis,nisn:student.nisn,status:student.status,classroomId:student.classroomId},
   attendance:modules.includes('M07')?own(db.attendanceRecords).map(r=>({id:r.id,status:r.status,date:db.attendanceSessions.find(s=>same(s)&&s.id===r.sessionId)?.date||r.checkInTime})):null,
   grades:modules.includes('M08')&&!consumer?own(db.gradeEntries).map(g=>({id:g.id,score:g.score,title:db.assessments.find(x=>same(x)&&x.id===g.assessmentId)?.title||''})):null,
   reportCards:modules.includes('M08')?own(db.reportCards).filter(r=>!consumer||r.status==='PUBLISHED'):null,
   invoices:modules.includes('M11')&&!teacher?own(db.invoices):null,
   loans:modules.includes('M17')&&!teacher?own(db.bookLoans).map(l=>({...l,title:db.books.find(b=>same(b)&&b.id===l.bookId)?.title||''})):null,
   wallet:modules.includes('M12')&&!teacher?own(db.walletAccounts)[0]||null:null,
  };
  return res.json({data});
 });
 router.get('/schools/:schoolId/workspace/inbox',auth,(req,res)=>{
  res.json({data:inboxSnapshot((req as any).auth,req.params.schoolId)});
 });
 router.patch('/schools/:schoolId/workspace/inbox',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const schoolId=req.params.schoolId;
  const input=z.object({readIds:z.array(z.string().max(200)).max(200).optional(),channels:z.object({EMAIL:z.boolean(),WHATSAPP:z.boolean(),PUSH:z.boolean()}).optional()}).safeParse(req.body);
  if(!input.success)return deny(res,400,'INVALID_INPUT','Pengaturan tidak valid.');
  const allowed=new Set(messages(a,schoolId).map(m=>m.id));
  if(input.data.readIds?.some(id=>!allowed.has(id)))return deny(res,400,'INVALID_MESSAGE','Pesan tidak tersedia.');
  let pref=getPref(a,schoolId);
  if(!pref){pref={id:randomUUID(),tenantId:a.tenantId,schoolId,userId:a.user.id,readIds:[],channels:{EMAIL:true,WHATSAPP:true,PUSH:true}};db.workspacePreferences.push(pref);}
  if(input.data.readIds)pref.readIds=[...new Set([...pref.readIds.filter(id=>allowed.has(id)),...input.data.readIds])];
  if(input.data.channels)pref.channels=input.data.channels;
  res.json({data:pref});
 });
 router.get('/schools/:schoolId/canteen/me',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;const schoolId=req.params.schoolId;
  const student=db.students.find(s=>s.tenantId===a.tenantId&&s.schoolId===schoolId&&s.userId===a.user.id&&s.status==='ACTIVE');
  if(a.role!=='STUDENT'||!student)return deny(res,403,'FORBIDDEN','Akses ditolak.');
  const modules=planFor(a.tenantId).modules;
  const wallet=modules.includes('M12')?db.walletAccounts.find(w=>w.tenantId===a.tenantId&&w.schoolId===schoolId&&w.studentId===student.id):undefined;
  const card=modules.includes('M14')?db.smartCards.find(c=>c.tenantId===a.tenantId&&c.schoolId===schoolId&&c.studentId===student.id):undefined;
  const classroom=db.classrooms.find(c=>c.id===student.classroomId&&c.schoolId===schoolId);
  const txs=modules.includes('M12')?db.walletTransactions.filter(t=>t.tenantId===a.tenantId&&t.schoolId===schoolId&&t.studentId===student.id).sort((x,y)=>String(y.createdAt||'').localeCompare(String(x.createdAt||''))):[];
  const day=(d:string|number)=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d));
  const today=day(Date.now());
  const spentToday=txs.filter(t=>t.type==='PAYMENT'&&Number.isFinite(Date.parse(t.createdAt))&&day(t.createdAt)===today).reduce((sum,t)=>sum+Number(t.amount||0),0);
  res.json({data:{
   studentId:student.id,
   studentName:student.fullName,
   nis:student.nis,
   classroomName:classroom?.name||'',
   wallet:wallet?{balance:wallet.balance,dailySpendingLimit:wallet.dailySpendingLimit,isFrozen:wallet.isFrozen}:null,
   spentToday,
   card:card?{id:card.id,cardUid:card.cardUid,qrToken:card.qrToken,status:card.status}:null,
   transactions:txs.slice(0,25),
   policy:{
    transferEnabled:false,
    transferNotice:'Transfer saldo antar siswa tidak diaktifkan sesuai kebijakan keamanan sekolah.',
    topupNotice:'Pengisian saldo dompet dilakukan oleh orang tua atau admin sekolah.',
   },
  }});
 });
 router.get('/schools/:schoolId/library/my-loans',auth,(req,res)=>{
  const a=(req as any).auth as AuthContext;
  const schoolId=req.params.schoolId;
  res.json({data:db.bookLoans.filter(l=>l.tenantId===a.tenantId&&l.schoolId===schoolId&&(a.role!=='STUDENT'||ownsStudent(a,l.studentId))).map(l=>{
   const book=db.books.find(b=>b.id===l.bookId&&b.tenantId===a.tenantId&&b.schoolId===schoolId);
   const student=db.students.find(s=>s.id===l.studentId&&s.tenantId===a.tenantId&&s.schoolId===schoolId);
   return {...l,title:book?.title||'',author:book?.author||'',category:book?.category||'',shelfLocation:book?.shelfLocation||'',studentName:student?.fullName||''};
  })});
 });
}

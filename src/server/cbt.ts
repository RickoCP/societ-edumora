import {z} from 'zod';
import {db,type ExamPaper,type ExamAttempt,type Question} from './db.ts';
import type {AuthContext} from './auth.ts';
import {classAccess,deny} from './scope.ts';
import type {Router,Request,Response,RequestHandler} from 'express';
import {randomBytes,randomUUID} from 'node:crypto';

export function examDeadline(exam:ExamPaper,attempt:ExamAttempt){return Date.parse(attempt.startedAt)+exam.durationMinutes*60_000;}
export function validAnswers(exam:ExamPaper,answers:unknown):answers is Record<string,number>{
 return !!answers&&typeof answers==='object'&&!Array.isArray(answers)&&Object.entries(answers).every(([id,v])=>{
  const q=db.questions.find(q=>q.id===id&&q.schoolId===exam.schoolId&&q.tenantId===exam.tenantId);
  return exam.questionIds.includes(id)&&!!q&&Number.isInteger(v)&&Number(v)>=0&&Number(v)<q.options.length;
 });
}
export function finalizeExam(exam:ExamPaper,attempt:ExamAttempt,auth:Pick<AuthContext,"tenantId"> & {user:{id:string;name:string}},now=Date.now()){
 if(attempt.isFinalized)return attempt;
 let points=0,max=0;
 for(const q of db.questions.filter(q=>q.tenantId===exam.tenantId&&q.schoolId===exam.schoolId&&exam.questionIds.includes(q.id))){
  max+=q.scoreWeight;if(attempt.answers[q.id]===q.correctOptionIndex)points+=q.scoreWeight;
 }
 attempt.autoScore=max?Math.round(points*100/max):0;attempt.isFinalized=true;
 attempt.submittedAt=new Date(Math.min(now,examDeadline(exam,attempt))).toISOString();
 db.addAuditLog({tenantId:auth.tenantId,schoolId:exam.schoolId,userId:auth.user.id,userName:auth.user.name,action:'CBT_EXAM_SUBMITTED',resource:'exam_attempt',resourceId:attempt.id,details:{examId:exam.id,studentId:attempt.studentId,autoScore:attempt.autoScore,expired:now>=examDeadline(exam,attempt)}});
 return attempt;
}
export function finalizeExpiredExams(now=Date.now(),limit=100){
 let count=0;
 for(const attempt of db.examAttempts){
  if(count>=limit)break;
  if(attempt.isFinalized)continue;
  const exam=db.examPapers.find(e=>e.id===attempt.examPaperId&&e.tenantId===attempt.tenantId&&e.schoolId===attempt.schoolId);
  if(!exam||!Number.isFinite(examDeadline(exam,attempt))||examDeadline(exam,attempt)>now)continue;
  finalizeExam(exam,attempt,{tenantId:attempt.tenantId,user:{id:'SYSTEM_CBT',name:'CBT worker'}},now);count++;
 }
 return count;
}
export function attachCbtRoutes(router:Router,authMiddleware:RequestHandler){
 const educatorRoles=['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN','TEACHER','HOMEROOM_TEACHER','PLATFORM_SUPER_ADMIN'];
 const adminRoles=['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN','PLATFORM_SUPER_ADMIN'];

 // Question Bank CRUD
 router.get('/schools/:schoolId/cbt/questions',authMiddleware,(req:Request,res:Response)=>{
  const auth=(req as any).auth as AuthContext;const {schoolId}=req.params;
  if(!educatorRoles.includes(auth.role))return deny(res,403,'FORBIDDEN_ROLE','Hanya guru atau admin yang dapat mengakses bank soal.');
  const subjectId=typeof req.query.subjectId==='string'?req.query.subjectId:'';
  const rows=db.questions
   .filter(q=>q.tenantId===auth.tenantId&&q.schoolId===schoolId&&(!subjectId||q.subjectId===subjectId))
   .map(q=>({...q,subjectName:db.subjects.find(s=>s.id===q.subjectId)?.name||'Mata Pelajaran'}));
  return res.json({data:rows});
 });

 router.post('/schools/:schoolId/cbt/questions',authMiddleware,(req:Request,res:Response)=>{
  const auth=(req as any).auth as AuthContext;const {schoolId}=req.params;
  if(!educatorRoles.includes(auth.role))return deny(res,403,'FORBIDDEN_ROLE','Hak akses tidak mencukupi.');
  const parsed=z.object({
   subjectId:z.string().trim().min(1).max(120),
   prompt:z.string().trim().min(5).max(2000),
   options:z.array(z.string().trim().min(1).max(500)).min(2).max(6),
   correctOptionIndex:z.coerce.number().int().min(0),
   scoreWeight:z.coerce.number().int().min(1).max(100).default(10),
  }).safeParse(req.body);
  if(!parsed.success||parsed.data.correctOptionIndex>=parsed.data.options.length){
   return deny(res,400,'INVALID_QUESTION','Soal, pilihan jawaban (2-6 opsi), kunci jawaban, dan bobot harus valid.');
  }
  const q:Question={id:'qst_'+randomUUID(),tenantId:auth.tenantId,schoolId,type:'MULTIPLE_CHOICE',...parsed.data};
  db.questions.push(q);
  db.addAuditLog({tenantId:auth.tenantId,schoolId,userId:auth.user.id,userName:auth.user.name,action:'CBT_QUESTION_CREATED',resource:'question',resourceId:q.id,details:{subjectId:q.subjectId}});
  return res.status(201).json({data:q});
 });

 router.delete('/schools/:schoolId/cbt/questions/:id',authMiddleware,(req:Request,res:Response)=>{
  const auth=(req as any).auth as AuthContext;const {schoolId,id}=req.params;
  if(!adminRoles.includes(auth.role))return deny(res,403,'FORBIDDEN_ROLE','Hanya admin sekolah yang dapat menghapus butir soal.');
  const idx=db.questions.findIndex(q=>q.id===id&&q.tenantId===auth.tenantId&&q.schoolId===schoolId);
  if(idx===-1)return deny(res,404,'NOT_FOUND','Soal tidak ditemukan.');
  if(db.examPapers.some(e=>e.tenantId===auth.tenantId&&e.schoolId===schoolId&&e.questionIds.includes(id))){
   return deny(res,409,'QUESTION_IN_USE','Soal masih terpasang pada paket ujian. Lepas dari paket ujian terlebih dahulu.');
  }
  const [removed]=db.questions.splice(idx,1);
  db.addAuditLog({tenantId:auth.tenantId,schoolId,userId:auth.user.id,userName:auth.user.name,action:'CBT_QUESTION_DELETED',resource:'question',resourceId:removed.id,details:{}});
  return res.json({data:{id:removed.id,deleted:true}});
 });

 // Exam Paper CRUD
 router.post('/schools/:schoolId/cbt/exams',authMiddleware,(req:Request,res:Response)=>{
  const auth=(req as any).auth as AuthContext;const {schoolId}=req.params;
  if(!educatorRoles.includes(auth.role))return deny(res,403,'FORBIDDEN_ROLE','Hak akses tidak mencukupi.');
  const parsed=z.object({
   title:z.string().trim().min(3).max(200),
   classroomId:z.string().trim().min(1).max(120),
   subjectId:z.string().trim().min(1).max(120),
   durationMinutes:z.coerce.number().int().min(5).max(300).default(45),
   token:z.string().trim().min(4).max(24).optional(),
   questionIds:z.array(z.string().trim().min(1)).max(200).default([]),
   isActive:z.boolean().default(false),
  }).safeParse(req.body);
  if(!parsed.success)return deny(res,400,'INVALID_EXAM','Data paket ujian CBT tidak valid.');
  if(!classAccess(auth,parsed.data.classroomId))return deny(res,403,'FORBIDDEN_CLASS','Kelas tidak ditugaskan.');
  const validQuestionIds=parsed.data.questionIds.filter(qid=>db.questions.some(q=>q.id===qid&&q.tenantId===auth.tenantId&&q.schoolId===schoolId));
  const exam:ExamPaper={
   id:'exm_'+randomUUID(),
   tenantId:auth.tenantId,
   schoolId,
   classroomId:parsed.data.classroomId,
   subjectId:parsed.data.subjectId,
   title:parsed.data.title,
   durationMinutes:parsed.data.durationMinutes,
   token:(parsed.data.token||randomBytes(3).toString('hex')).toUpperCase(),
   questionIds:validQuestionIds,
   isActive:parsed.data.isActive,
   createdAt:new Date().toISOString(),
  };
  db.examPapers.push(exam);
  db.addAuditLog({tenantId:auth.tenantId,schoolId,userId:auth.user.id,userName:auth.user.name,action:'CBT_EXAM_CREATED',resource:'exam_paper',resourceId:exam.id,details:{title:exam.title,questionsCount:exam.questionIds.length}});
  return res.status(201).json({data:exam});
 });

 router.patch('/schools/:schoolId/cbt/exams/:id',authMiddleware,(req:Request,res:Response)=>{
  const auth=(req as any).auth as AuthContext;const {schoolId,id}=req.params;
  if(!educatorRoles.includes(auth.role))return deny(res,403,'FORBIDDEN_ROLE','Hak akses tidak mencukupi.');
  const exam=db.examPapers.find(e=>e.id===id&&e.tenantId===auth.tenantId&&e.schoolId===schoolId);
  if(!exam)return deny(res,404,'NOT_FOUND','Paket ujian tidak ditemukan.');
  if(!classAccess(auth,exam.classroomId))return deny(res,403,'FORBIDDEN_CLASS','Kelas tidak ditugaskan.');
  const parsed=z.object({
   title:z.string().trim().min(3).max(200).optional(),
   durationMinutes:z.coerce.number().int().min(5).max(300).optional(),
   token:z.string().trim().min(4).max(24).optional(),
   questionIds:z.array(z.string().trim().min(1)).max(200).optional(),
   isActive:z.boolean().optional(),
  }).safeParse(req.body);
  if(!parsed.success)return deny(res,400,'INVALID_EXAM','Pembaruan paket ujian tidak valid.');
  if(parsed.data.title!==undefined)exam.title=parsed.data.title;
  if(parsed.data.durationMinutes!==undefined)exam.durationMinutes=parsed.data.durationMinutes;
  if(parsed.data.token!==undefined)exam.token=parsed.data.token.toUpperCase();
  if(parsed.data.isActive!==undefined)exam.isActive=parsed.data.isActive;
  if(parsed.data.questionIds!==undefined){
   exam.questionIds=parsed.data.questionIds.filter(qid=>db.questions.some(q=>q.id===qid&&q.tenantId===auth.tenantId&&q.schoolId===schoolId));
  }
  db.addAuditLog({tenantId:auth.tenantId,schoolId,userId:auth.user.id,userName:auth.user.name,action:'CBT_EXAM_UPDATED',resource:'exam_paper',resourceId:exam.id,details:{isActive:exam.isActive,questionsCount:exam.questionIds.length}});
  return res.json({data:exam});
 });

 router.delete('/schools/:schoolId/cbt/exams/:id',authMiddleware,(req:Request,res:Response)=>{
  const auth=(req as any).auth as AuthContext;const {schoolId,id}=req.params;
  if(!adminRoles.includes(auth.role))return deny(res,403,'FORBIDDEN_ROLE','Hanya admin sekolah yang dapat menghapus paket ujian.');
  const idx=db.examPapers.findIndex(e=>e.id===id&&e.tenantId===auth.tenantId&&e.schoolId===schoolId);
  if(idx===-1)return deny(res,404,'NOT_FOUND','Paket ujian tidak ditemukan.');
  if(db.examAttempts.some(a=>a.examPaperId===id&&a.tenantId===auth.tenantId&&a.schoolId===schoolId)){
   return deny(res,409,'EXAM_HAS_ATTEMPTS','Paket ujian yang sudah dikerjakan siswa tidak dapat dihapus. Nonaktifkan ujian sebagai gantinya.');
  }
  const [removed]=db.examPapers.splice(idx,1);
  db.addAuditLog({tenantId:auth.tenantId,schoolId,userId:auth.user.id,userName:auth.user.name,action:'CBT_EXAM_DELETED',resource:'exam_paper',resourceId:removed.id,details:{title:removed.title}});
  return res.json({data:{id:removed.id,deleted:true}});
 });

 router.get('/schools/:schoolId/cbt/exams/:id/attempts',authMiddleware,(req:Request,res:Response)=>{
  const auth=(req as any).auth as AuthContext;const {schoolId,id}=req.params;
  if(!educatorRoles.includes(auth.role))return deny(res,403,'FORBIDDEN_ROLE','Hanya guru atau admin yang dapat melihat rekap hasil CBT.');
  const exam=db.examPapers.find(e=>e.id===id&&e.tenantId===auth.tenantId&&e.schoolId===schoolId);
  if(!exam)return deny(res,404,'NOT_FOUND','Paket ujian tidak ditemukan.');
  if(!classAccess(auth,exam.classroomId))return deny(res,403,'FORBIDDEN_CLASS','Kelas tidak ditugaskan.');
  const rows=db.examAttempts
   .filter(a=>a.examPaperId===id&&a.tenantId===auth.tenantId&&a.schoolId===schoolId)
   .map(a=>{
    const st=db.students.find(s=>s.id===a.studentId&&s.schoolId===schoolId);
    return {...a,studentName:st?.fullName||'Siswa',studentNis:st?.nis||'',answeredCount:Object.keys(a.answers||{}).length};
   });
  return res.json({data:{exam:{id:exam.id,title:exam.title,questionsCount:exam.questionIds.length},attempts:rows}});
 });

 const handler=(action:'start'|'save'|'submit')=>(req:Request,res:Response)=>{
  const auth=(req as any).auth as AuthContext;const {schoolId,id}=req.params;
  const exam=db.examPapers.find(e=>e.id===id&&e.tenantId===auth.tenantId&&e.schoolId===schoolId);
  const student=db.students.find(s=>s.userId===auth.user.id&&s.tenantId===auth.tenantId&&s.schoolId===schoolId&&s.status==='ACTIVE');
  if(auth.role!=='STUDENT'||!exam||!student||student.classroomId!==exam.classroomId)return deny(res,403,'FORBIDDEN_EXAM','Ujian tidak tersedia.');
  const now=Date.now();
  let attempt=db.examAttempts.find(a=>a.tenantId===auth.tenantId&&a.schoolId===schoolId&&a.examPaperId===id&&a.studentId===student.id);
  if(!attempt){
   if(action!=='start')return deny(res,409,'EXAM_NOT_STARTED','Mulai ujian terlebih dahulu.');
   if(!exam.isActive||req.body?.token!==exam.token||!Number.isFinite(exam.durationMinutes)||exam.durationMinutes<=0)return deny(res,401,'INVALID_EXAM_TOKEN','Ujian atau token tidak valid.');
   attempt={id:'attm_'+randomUUID(),tenantId:auth.tenantId,schoolId,examPaperId:id,studentId:student.id,startedAt:new Date(now).toISOString(),answers:{},autoScore:0,isFinalized:false};
   db.examAttempts.push(attempt);
  }
  const deadline=examDeadline(exam,attempt);
  if(!attempt.isFinalized&&now>=deadline)finalizeExam(exam,attempt,auth,now);
  if(!attempt.isFinalized&&action!=='start'){
   const incoming=action==='submit'&&req.body?.answers===undefined?{}:req.body?.answers;
   if(!validAnswers(exam,incoming))return deny(res,400,'INVALID_ANSWERS','Jawaban tidak valid.');
   attempt.answers={...attempt.answers,...incoming};
   if(action==='submit')finalizeExam(exam,attempt,auth,now);
  }
  const questions=action==='start'&&!attempt.isFinalized?db.questions.filter(q=>q.tenantId===auth.tenantId&&q.schoolId===schoolId&&exam.questionIds.includes(q.id)).map(({id,prompt,options,scoreWeight})=>({id,prompt,options,scoreWeight})):[];
  return res.json({data:{...attempt,questions,deadlineAt:new Date(deadline).toISOString(),serverNow:new Date(now).toISOString()}});
 };
 for(const action of ['start','save','submit'] as const)router.post('/schools/:schoolId/cbt/exams/:id/'+action,authMiddleware,handler(action));
}

import {db,type ExamPaper,type ExamAttempt} from './db.ts';
import type {AuthContext} from './auth.ts';
import {deny} from './scope.ts';
import type {Router,Request,Response,RequestHandler} from 'express';
import {randomUUID} from 'node:crypto';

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
   if(!validAnswers(exam,req.body?.answers))return deny(res,400,'INVALID_ANSWERS','Jawaban tidak valid.');
   attempt.answers={...attempt.answers,...req.body.answers};
   if(action==='submit')finalizeExam(exam,attempt,auth,now);
  }
  const questions=action==='start'&&!attempt.isFinalized?db.questions.filter(q=>q.tenantId===auth.tenantId&&q.schoolId===schoolId&&exam.questionIds.includes(q.id)).map(({id,prompt,options,scoreWeight})=>({id,prompt,options,scoreWeight})):[];
  return res.json({data:{...attempt,questions,deadlineAt:new Date(deadline).toISOString(),serverNow:new Date(now).toISOString()}});
 };
 for(const action of ['start','save','submit'] as const)router.post('/schools/:schoolId/cbt/exams/:id/'+action,authMiddleware,handler(action));
}

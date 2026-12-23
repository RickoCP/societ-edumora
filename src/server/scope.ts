import { db } from './db.ts';
import type { AuthContext } from './auth.ts';
import { defaultPlans } from './saas-model.ts';
import { isPlatformRole } from './platform-roles.ts';
import { dapodikConfig } from './integrations-status.ts';
import type { Request, Response } from 'express';

import { normalizeEnvValue } from './env.ts';

export const demoMode = () => {
 const profile = normalizeEnvValue(process.env.EDUMORA_ENV_PROFILE)?.toLowerCase();
 if (profile === 'production' || profile === 'staging') return false;
 if (profile === 'preview') return normalizeEnvValue(process.env.EDUMORA_DEMO_MODE)?.toLowerCase() !== 'false';
 return process.env.EDUMORA_DEMO_MODE === 'true' || (process.env.NODE_ENV !== 'production' && !process.env.K_SERVICE && !normalizeEnvValue(process.env.DATABASE_URL) && process.env.EDUMORA_DEMO_MODE !== 'false');
};
export const deny = (res:Response,status:number,code:string,message:string) => res.status(status).json({error:{code,message}});
export function planFor(tenantId:string) {
 const tenant=db.tenants.find(t=>t.id===tenantId);
 const plan=db.plans.find(p=>p.code===tenant?.tier) ?? defaultPlans[0];
 const active=db.tenantAddons.filter(a=>a.tenantId===tenantId&&!a.revokedAt&&Date.parse(a.expiresAt)>Date.now());
 const extra=(kind:string)=>active.filter(a=>a.kind===kind).reduce((n,a)=>n+a.quantity,0);
 const custom=tenant?.customLimits;
 return {
  ...plan,
  maxSchools:(custom?.maxSchools??plan.maxSchools)+extra('SCHOOLS'),
  maxStudents:(custom?.maxStudents??plan.maxStudents)+extra('STUDENTS'),
  maxUsers:(custom?.maxUsers??plan.maxUsers)+extra('USERS'),
  aiMonthly:(custom?.aiMonthly??plan.aiMonthly)+extra('AI_REQUESTS'),
 };
}
export function tenantActive(tenantId:string) {
 const tenant=db.tenants.find(t=>t.id===tenantId);
 const subscription=db.subscriptions.find(s=>s.tenantId===tenantId);
 return !!tenant && ['ACTIVE','TRIAL'].includes(tenant.status) && (demoMode()&&!subscription || !!subscription && ['ACTIVE','TRIAL'].includes(subscription.status) && Date.parse(subscription.periodEnd)>Date.now());
}
export function ownsStudent(auth:AuthContext,studentId:string) {
 const student=db.students.find(s=>s.id===studentId&&s.tenantId===auth.tenantId&&(!auth.schoolId||s.schoolId===auth.schoolId));
 if(!student)return false;
 if(auth.role==='STUDENT')return student.userId===auth.user.id;
 if(auth.role==='PARENT_GUARDIAN')return db.guardians.some(g=>g.userId===auth.user.id&&g.tenantId===auth.tenantId&&db.studentGuardians.some(l=>l.guardianId===g.id&&l.studentId===studentId));
 return false;
}
export const schoolModulePolicy:Readonly<Record<string,string>>={workspace:'M20',overview:'M04',students:'M05',attendance:'M07',invoices:'M11','audit-logs':'M46',subjects:'M04',classrooms:'M04',timetables:'M06',assessments:'M08',grades:'M08','report-cards':'M08',lms:'M09',cbt:'M10',announcements:'M20',broadcasts:'M20',website:'M24',admissions:'M15',wallets:'M12',canteen:'M13','smart-cards':'M14',hr:'M16',library:'M17',assets:'M18',counseling:'M19',transport:'M26',health:'M27',scholarships:'M40',cooperative:'M41',facilities:'M42',documents:'M45',media:'M45',events:'M25',emergency:'M35',wellbeing:'M36',inclusive:'M37',accreditation:'M43',budget:'M44',analytics:'M28',knowledge:'M47',automation:'M30',adaptive:'M31',portfolio:'M32',pbl:'M33',training:'M34','parent-conferences':'M38',alumni:'M39','early-warning':'M48','offline-sync':'M49',integrations:'M50'};
const collectionNames:Record<string,keyof typeof db>={classroomId:'classrooms',studentId:'students',subjectId:'subjects',academicYearId:'academicYears',teacherId:'users',sessionId:'attendanceSessions',assessmentId:'assessments',employeeId:'employees',bookId:'books',loanId:'bookLoans',facilityId:'facilityRooms',periodId:'admissionPeriods',invoiceId:'invoices',connectorId:'integrationConnectors',itemId:'canteenItems'};
const objectCollections:Record<string,keyof typeof db>={'invoices':'invoices','report-cards':'reportCards','cbt':'examPapers','admissions':'admissionApplications','smart-cards':'smartCards','hr':'leaveRequests','parent-conferences':'parentConferences'};
export function authorize(req:Request,res:Response,auth:AuthContext):boolean {
 const path=req.path;
 const isMutation=!['GET','HEAD','OPTIONS'].includes(req.method);
 if(auth.impersonationReadOnly&&isMutation&&path!=='/auth/logout'&&path!=='/saas/platform/impersonate/end'){
  deny(res,403,'IMPERSONATION_READ_ONLY','Sesi dukungan bersifat baca-saja (read-only). Akhiri sesi dukungan untuk melakukan perubahan.');
  return false;
 }
 const pSettings=db.platformSettings[0];
 if(pSettings?.maintenanceMode&&isMutation&&!isPlatformRole(auth.role)&&!path.startsWith('/auth/')&&!path.startsWith('/saas/platform/')){
  deny(res,503,'MAINTENANCE_MODE',pSettings.maintenanceMessage||'Sistem sedang dalam pemeliharaan terjadwal. Silakan coba lagi nanti.');
  return false;
 }
 if(path.startsWith('/auth/'))return true;
 if(path.startsWith('/platform/')||path.startsWith('/test/')){
  if(path.startsWith('/test/')&&(auth.role!=='PLATFORM_SUPER_ADMIN'||!demoMode())){deny(res,403,'FORBIDDEN','Platform administrator only.');return false;}
  if(path.startsWith('/platform/')&&!isPlatformRole(auth.role)){deny(res,403,'FORBIDDEN','Platform administrator only.');return false;}
  return true;
 }
 if(path.startsWith('/saas/'))return true; // dedicated route-level policies
 if(!tenantActive(auth.tenantId)){deny(res,403,'SUBSCRIPTION_INACTIVE','Langganan tidak aktif.');return false;}
 const schoolMatch=path.match(/^\/schools\/([^/]+)\/([^/]+)/);
 if(schoolMatch){
  const schoolId=req.params.schoolId || decodeURIComponent(schoolMatch[1]);const segment=schoolMatch[2];
  if(!db.schools.some(s=>s.id===schoolId&&s.tenantId===auth.tenantId)||auth.schoolId&&auth.schoolId!==schoolId){deny(res,403,'FORBIDDEN_SCHOOL','Akses sekolah ditolak.');return false;}
  if(segment==='data-tools')return true; // route-specific roles and entitlement, after tenant/school validation
  const module=schoolModulePolicy[segment];
  if(!module||!planFor(auth.tenantId).modules.includes(module)){deny(res,403,'PLAN_REQUIRED','Modul tidak tersedia pada paket.');return false;}
  if(segment==='transport'&&/^\/schools\/[^/]+\/transport\/move(?:\/|$)/.test(path))return true; // Edumora Move enforces per-action and per-student scopes.
  const admin=['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN'].includes(auth.role)||(demoMode()&&auth.role==='PLATFORM_SUPER_ADMIN');
  const teacher=['TEACHER','HOMEROOM_TEACHER'].includes(auth.role);
  const teacherRead=['overview','subjects','classrooms','timetables','announcements','lms','students','attendance','assessments','grades','report-cards','cbt','events','adaptive','pbl'].includes(segment)&&req.method==='GET';
  const teacherWrite=(['attendance','assessments','grades','lms'].includes(segment)&&req.method==='POST')||(segment==='cbt'&&['POST','PATCH'].includes(req.method)&&!path.endsWith('/start')&&!path.endsWith('/save')&&!path.endsWith('/submit'))||(segment==='report-cards'&&req.method==='POST'&&path.endsWith('/report-cards'))||(['adaptive','pbl'].includes(segment)&&['POST','PATCH'].includes(req.method));
  const ownRead=['students','invoices','report-cards'].includes(segment)&&req.method==='GET'&&['PARENT_GUARDIAN','STUDENT'].includes(auth.role);
  const parentInfo=auth.role==='PARENT_GUARDIAN'&&segment==='announcements'&&req.method==='GET';
  const parentConference=auth.role==='PARENT_GUARDIAN'&&segment==='parent-conferences'&&(req.method==='GET'||(req.method==='POST'&&/\/parent-conferences\/[^/]+\/book$/.test(path)));
  const wellbeingReport=['STUDENT','PARENT_GUARDIAN','TEACHER','HOMEROOM_TEACHER'].includes(auth.role)&&segment==='wellbeing'&&req.method==='POST'&&path.endsWith('/wellbeing/report');
  const learnerRead=auth.role==='STUDENT'&&['lms','timetables','cbt','announcements'].includes(segment)&&req.method==='GET';
  const learner=(auth.role==='STUDENT'&&segment==='cbt'&&/\/(start|save|submit)$/.test(path))||(auth.role==='STUDENT'&&segment==='lms'&&req.method==='POST'&&/\/lms\/assignments\/[^/]+\/submit$/.test(path));
  const eventLearner=segment==='events'&&['STUDENT','PARENT_GUARDIAN'].includes(auth.role)&&(req.method==='GET'||req.method==='POST'&&path.endsWith('/register')||req.method==='PATCH'&&/\/registrations\/[^/]+$/.test(path));
  const inbox=segment==='workspace'&&/\/workspace\/inbox$/.test(path)&&['GET','PATCH'].includes(req.method);
  const finance=auth.role==='FINANCE_OFFICER'&&(segment==='invoices'&&(path.endsWith('/invoices')&&['GET','POST'].includes(req.method)||/\/invoices\/[^/]+\/pay$/.test(path)&&req.method==='POST')||segment==='students'&&path.endsWith('/students')&&req.method==='GET'||segment==='hr'&&(req.method==='GET'&&/\/hr\/(employees|attendances|leave-requests|payroll)$/.test(path)||req.method==='POST'&&(/\/hr\/payroll\/generate$/.test(path)||/\/hr\/payroll\/[^/]+\/pay$/.test(path))));
  const librarian=auth.role==='LIBRARIAN'&&segment==='library';
  const canteen=auth.role==='CANTEEN_OPERATOR'&&(segment==='canteen'||segment==='wallets'&&req.method==='GET'&&path.endsWith('/wallets'));
  const learnerServices=auth.role==='STUDENT'&&(segment==='library'&&req.method==='GET'&&(/\/library\/(books|my-loans)$/.test(path))||segment==='canteen'&&(req.method==='GET'&&/\/canteen\/(items|me|payment-config|payments)$/.test(path)||req.method==='POST'&&(/\/canteen\/(order|checkout|payments\/[^/]+\/reconcile)$/.test(path))));
  if(!admin&&!finance&&!parentInfo&&!parentConference&&!wellbeingReport&&!inbox&&!librarian&&!canteen&&!learnerServices&&!eventLearner&&!(teacher&&(teacherRead||teacherWrite))&&!learner&&!ownRead&&!learnerRead){deny(res,403,'FORBIDDEN_ROLE','Hak akses tidak mencukupi.');return false;}
  const inScope=(row:any)=>row&&row.tenantId===auth.tenantId&&row.schoolId===schoolId;
  for(const [key,collection] of Object.entries(collectionNames)){
   const value=req.params[key]??req.body?.[key];
   if(value===undefined||value===null||value==='')continue;
   const rows=db[collection] as any[];
   const valid=key==='teacherId'?db.memberships.some(m=>m.userId===value&&m.tenantId===auth.tenantId&&m.schoolId===schoolId&&m.status==='ACTIVE'):rows.some(r=>r.id===value&&inScope(r));
   if(!valid){deny(res,400,'INVALID_REFERENCE','Referensi tidak berada dalam sekolah aktif.');return false;}
  }
  if(segment==='cbt'&&path.endsWith('/submit')&&auth.role!=='STUDENT'){deny(res,403,'FORBIDDEN_ROLE','Hanya siswa yang dapat mengirim ujian.');return false;}
  if(teacher&&segment==='cbt'&&req.params.id&&!path.includes('/questions/')){const ex=db.examPapers.find(e=>e.id===req.params.id);if(ex&&!classAccess(auth,ex.classroomId)){deny(res,403,'FORBIDDEN_CLASS','Kelas tidak ditugaskan.');return false;}}
  if(teacher&&teacherWrite&&!path.endsWith('/attendance/offline-batch')&&!path.includes('/cbt/questions')&&!path.includes('/lms/submissions/')&&!path.includes('/lms/questions')&&!path.includes('/lms/quizzes/')){
   const classroomIds=[req.body?.classroomId,db.attendanceSessions.find(x=>x.id===req.body?.sessionId)?.classroomId,db.assessments.find(x=>x.id===req.body?.assessmentId)?.classroomId,db.students.find(x=>x.id===req.body?.studentId)?.classroomId,req.params.id&&segment==='cbt'?db.examPapers.find(x=>x.id===req.params.id)?.classroomId:undefined,req.params.id&&segment==='pbl'?db.pblProjects.find(x=>x.id===req.params.id)?.classroomId:undefined,req.params.id&&segment==='adaptive'?db.students.find(s=>s.id===db.adaptiveSkills.find(x=>x.id===req.params.id)?.studentId)?.classroomId:undefined].filter(Boolean);
   if(!classroomIds.length||new Set(classroomIds).size!==1||classroomIds.some(id=>!classAccess(auth,id))){deny(res,403,'FORBIDDEN_CLASS','Kelas tidak ditugaskan.');return false;}
  }
  if(segment==='attendance'&&req.method==='POST'&&path.endsWith('/sessions')&&(!req.body?.classroomId||!['DAILY_MORNING','SUBJECT'].includes(req.body?.sessionType||'DAILY_MORNING'))){deny(res,400,'INVALID_ATTENDANCE','Kelas atau tipe sesi tidak valid.');return false;}
  if(segment==='attendance'&&req.method==='POST'&&path.endsWith('/records')&&(!req.body?.studentId||!req.body?.sessionId||!['HADIR','TERLAMBAT','SAKIT','IZIN','ALFA'].includes(req.body?.status)||!['MANUAL','QR_SCAN','RFID','BIOMETRIC'].includes(req.body?.method||'MANUAL'))){deny(res,400,'INVALID_ATTENDANCE','Data presensi tidak valid.');return false;}
  if(segment==='attendance'&&req.body?.studentId&&req.body?.sessionId){
   const student=db.students.find(x=>x.id===req.body.studentId),session=db.attendanceSessions.find(x=>x.id===req.body.sessionId);
   if(!student||student.status!=='ACTIVE'||!session||student.classroomId!==session.classroomId||session.isClosed){deny(res,400,'INVALID_ATTENDANCE','Siswa atau sesi tidak valid.');return false;}
  }
  if(segment==='grades'&&req.method==='POST'&&!path.endsWith('/bulk')){
   const student=db.students.find(x=>x.id===req.body?.studentId),assessment=db.assessments.find(x=>x.id===req.body?.assessmentId);
   if(!student||!assessment||student.classroomId!==assessment.classroomId||typeof req.body?.score!=='number'||!Number.isFinite(req.body.score)||req.body.score<0||req.body.score>assessment.maxScore){deny(res,400,'INVALID_GRADE','Nilai atau kelas tidak valid.');return false;}
  }
  const id=req.params.id;
  const resolvedCollection:keyof typeof db|undefined=segment==='hr'&&path.includes('/employees/')?'employees':segment==='hr'&&path.includes('/payroll/')?'payrollSlips':segment==='library'&&path.includes('/books/')?'books':segment==='canteen'&&path.includes('/items/')?'canteenItems':segment==='facilities'&&path.includes('/reserve/')?'facilityReservations':segment==='lms'&&path.includes('/modules/')?'courseModules':segment==='lms'&&path.includes('/assignments/')?'assignments':segment==='lms'&&path.includes('/submissions/')?'assignmentSubmissions':segment==='cbt'&&path.includes('/questions/')?'questions':segment==='subjects'?'subjects':segment==='classrooms'?'classrooms':segment==='assessments'?'assessments':segment==='wellbeing'&&path.includes('/reports/')?'bullyingReports':segment==='assets'?'assetItems':segment==='students'?'students':segment==='timetables'?'timetableSlots':segment==='announcements'?'announcements':objectCollections[segment];
  if(id&&resolvedCollection&&!(db[resolvedCollection] as any[]).some(r=>r.id===id&&inScope(r))){deny(res,404,'NOT_FOUND','Data tidak ditemukan.');return false;}
  if(learner&&segment==='cbt'){
   const student=db.students.find(s=>s.userId===auth.user.id&&inScope(s));
   const exam=db.examPapers.find(e=>e.id===id&&inScope(e));
   if(!student||!exam||student.status!=='ACTIVE'||student.classroomId!==exam.classroomId||(req.body?.studentId&&req.body.studentId!==student.id)){deny(res,403,'FORBIDDEN_EXAM','Ujian tidak tersedia.');return false;}
  }
  if(req.method==='POST'&&(segment==='students'||path.endsWith('/enroll'))){
   if(db.students.filter(s=>s.tenantId===auth.tenantId&&s.status==='ACTIVE').length>=planFor(auth.tenantId).maxStudents){deny(res,409,'QUOTA_EXCEEDED','Kuota siswa habis.');return false;}
  }
  const dapodikReady = segment === 'integrations' && path.endsWith('/sync') && !!dapodikConfig();
  const realCanteen=segment==='canteen'&&(/\/canteen\/(checkout|payments\/[^/]+\/reconcile|items(?:\/[^/]+)?)$/.test(path));
  if(!demoMode() && !realCanteen && req.method!=='GET' && !dapodikReady && (['wallets','canteen','integrations'].includes(segment)||path.endsWith('/pay'))){deny(res,503,'INTEGRATION_NOT_CONFIGURED','Integrasi produksi belum tersedia; tidak ada transaksi simulasi.');return false;}
  return true;
 }
 if(path.startsWith('/student-portal/')){if(auth.role==='STUDENT'&&planFor(auth.tenantId).modules.includes('M22'))return true;}
 else if(path.startsWith('/parent-portal/')){const modules=planFor(auth.tenantId).modules;if(auth.role==='PARENT_GUARDIAN'&&modules.includes('M21')&&(!path.includes('/wallet/')||modules.includes('M12'))&&(!path.includes('/invoices/')||modules.includes('M11')))return true;}
 else if(path.startsWith('/teacher-portal/')){if(['TEACHER','HOMEROOM_TEACHER','SCHOOL_PRINCIPAL','SCHOOL_ADMIN','YAYASAN_ADMIN'].includes(auth.role)&&planFor(auth.tenantId).modules.includes('M23'))return true;}
 else if(path.startsWith('/ai/')){if(['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN','TEACHER','HOMEROOM_TEACHER'].includes(auth.role)&&planFor(auth.tenantId).modules.includes('M29'))return true;}
 else if(path==='/schools')return true;
 deny(res,403,'FORBIDDEN','Akses ditolak.');return false;
}

export function classAccess(auth:AuthContext,classroomId:string) {
 const classroom=db.classrooms.find(c=>c.id===classroomId&&c.tenantId===auth.tenantId&&(!auth.schoolId||c.schoolId===auth.schoolId));
 if(!classroom)return false;
 if(!['STUDENT','PARENT_GUARDIAN','TEACHER','HOMEROOM_TEACHER'].includes(auth.role))return true;
 if(auth.role==='STUDENT'||auth.role==='PARENT_GUARDIAN')return db.students.some(s=>s.classroomId===classroomId&&ownsStudent(auth,s.id));
 return classroom.homeroomTeacherId===auth.user.id||db.timetableSlots.some(t=>t.classroomId===classroomId&&t.teacherId===auth.user.id&&t.tenantId===auth.tenantId);
}

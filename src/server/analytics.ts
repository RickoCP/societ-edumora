import {db} from './db.ts';
const percent=(n:number,d:number)=>d>0?Math.round(n/d*10000)/100:null;
export function schoolAnalytics(tenantId:string,schoolId:string,from:string,to:string,modules:string[]){
 const scoped=(r:{tenantId:string;schoolId:string})=>r.tenantId===tenantId&&r.schoolId===schoolId;
 const within=(d:string)=>d.slice(0,10)>=from&&d.slice(0,10)<=to;
 const enabled=(m:string)=>modules.includes(m);
 const sessions=enabled('M07')?db.attendanceSessions.filter(s=>scoped(s)&&within(s.date)):[];
 const sessionMap=new Map(sessions.map(s=>[s.id,s.date]));
 const records=db.attendanceRecords.filter(r=>scoped(r)&&sessionMap.has(r.sessionId));
 const daily=new Map<string,{date:string;recorded:number;present:number}>();
 for(const r of records){const date=sessionMap.get(r.sessionId)!;const d=daily.get(date)||{date,recorded:0,present:0};d.recorded++;if(r.status==='HADIR'||r.status==='TERLAMBAT')d.present++;daily.set(date,d);}
 const invoices=enabled('M11')?db.invoices.filter(i=>scoped(i)&&i.status!=='VOID'&&within(i.dueDate)):[];
 const due=invoices.reduce((n,i)=>n+i.amountDue,0),paid=invoices.reduce((n,i)=>n+i.amountPaid,0);
 const assessments=new Map(db.assessments.filter(a=>scoped(a)&&a.maxScore>0).map(a=>[a.id,a.maxScore]));
 const grades=enabled('M08')?db.gradeEntries.filter(g=>scoped(g)&&within(g.gradedAt)&&assessments.has(g.assessmentId)):[];
 const scores=grades.map(g=>g.score/assessments.get(g.assessmentId)!*100);
 return {id:'live:'+schoolId,tenantId,schoolId,snapshotDate:new Date().toISOString().slice(0,10),from,to,source:'RECORDED_DATA',
  studentCount:enabled('M05')?db.students.filter(s=>scoped(s)&&s.status==='ACTIVE').length:null,
  teacherCount:new Set(db.memberships.filter(m=>m.tenantId===tenantId&&m.schoolId===schoolId&&m.status==='ACTIVE'&&['TEACHER','HOMEROOM_TEACHER'].includes(m.role)).map(m=>m.userId)).size,
  attendanceRate:percent(records.filter(r=>r.status==='HADIR'||r.status==='TERLAMBAT').length,records.length),
  attendanceRecorded:enabled('M07')?records.length:null,dailyAttendance:[...daily.values()].sort((a,b)=>a.date.localeCompare(b.date)).map(d=>({...d,rate:percent(d.present,d.recorded)})),
  feeCollectionRate:percent(paid,due),invoiced:enabled('M11')?due:null,paid:enabled('M11')?paid:null,
  averageGpa:scores.length?Math.round(scores.reduce((n,v)=>n+v,0)/scores.length*100)/100:null,gradedEntries:enabled('M08')?grades.length:null};
}

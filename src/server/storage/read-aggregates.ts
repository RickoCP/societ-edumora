// Read-only routes must include every collection used by handler AND authorize/classAccess.
// Unknown routes deliberately retain compatibility hydration. Writes never use this map.
import {isDirectSchoolList} from './repositories.ts';
const base=['tenants','plans','subscriptions','tenantAddons','users','memberships','persistedSessions','schools','auditLogs'];
const classes=['classrooms','timetableSlots','students','guardians','studentGuardians'];
const reads:Record<string,string[]>={
 overview:[...classes,'invoices','attendanceSessions','attendanceRecords'],
 students:classes,'attendance/sessions':[...classes,'attendanceSessions','attendanceRecords'],
 invoices:[...classes,'invoices'],'audit-logs':[],
 timetables:[...classes,'subjects'],assessments:[...classes,'assessments','subjects','gradeEntries'],
 grades:[...classes,'gradeEntries','assessments'],'report-cards':[...classes,'reportCards'],
 'lms/modules':[...classes,'courseModules','subjects'],'lms/assignments':[...classes,'assignments','assignmentSubmissions','subjects'],
 'cbt/exams':[...classes,'examPapers','examAttempts','subjects'],'cbt/exams/:id/questions':[...classes,'examPapers','questions'],
 announcements:['announcements'],broadcasts:['broadcastOutbox'],website:['schoolWebsites'],
 wallets:['students','walletAccounts'],'wallets/:studentId/transactions':['students','walletTransactions'],
 'canteen/items':['canteenItems'],'smart-cards':['smartCards','students'],'hr/employees':['employees'],
 'counseling/cases':['counselingCases','students'],'counseling/behavior':['behaviorRecords','students'],
 'transport/manifest':['busPassengers','students'],'health/profiles':['healthProfiles','students'],'health/clinic-visits':['clinicVisits','students'],
 scholarships:['scholarshipPrograms','scholarshipApplications'],facilities:['facilityRooms','facilityReservations'],
 'inclusive/iep-plans':['inclusiveIepPlans','students'],'analytics/snapshot':['students','attendanceSessions','attendanceRecords','invoices','gradeEntries','assessments'],
 'knowledge/documents':[],
};
export function readAggregate(path:string):ReadonlySet<string>|undefined{
 if(path==='/saas/integrations/status')return new Set([...base,'integrationConnectors']);
 if(path==='/schools'||isDirectSchoolList(path))return new Set(base);
 if(path==='/teacher-portal/me')return new Set([...base,...classes,'subjects','attendanceSessions','attendanceRecords','assessments','courseModules','assignments','examPapers']);
 if(path==='/student-portal/me')return new Set([...base,...classes,'subjects','attendanceRecords','reportCards','walletAccounts','walletTransactions','smartCards','bookLoans','books','courseModules','assignments','examPapers','examAttempts']);
 if(path==='/parent-portal/my-children')return new Set([...base,...classes,'invoices','reportCards','walletAccounts','attendanceRecords','parentConferences']);
 const match=path.match(/^\/schools\/[^/]+\/(.+)$/);if(!match)return;
 const normalized=match[1].replace(/^cbt\/exams\/[^/]+\/questions$/,'cbt/exams/:id/questions').replace(/^wallets\/[^/]+\/transactions$/,'wallets/:studentId/transactions');
 return Object.hasOwn(reads,normalized)?new Set([...base,...reads[normalized]]):undefined;
}

// Read-only routes must include every collection used by handler AND authorize/classAccess.
// Unknown routes deliberately retain compatibility hydration. Writes never use this map.
import {isDirectSchoolList} from './repositories.ts';
const base=['tenants','plans','subscriptions','tenantAddons','users','memberships','persistedSessions','schools','auditLogs'];
const classes=['classrooms','timetableSlots','students','guardians','studentGuardians'];
const reads:Record<string,string[]>={
 overview:[...classes,'invoices','attendanceSessions','attendanceRecords','employees','subjects','assignments','examPapers','gradeEntries','assessments','reportCards','announcements','schoolEvents'],
 students:classes,'attendance/sessions':[...classes,'attendanceSessions','attendanceRecords'],'attendance/records':[...classes,'attendanceSessions','attendanceRecords'],
 invoices:[...classes,'invoices'],'audit-logs':['mfaProfiles'],
 timetables:[...classes,'subjects'],assessments:[...classes,'assessments','subjects','gradeEntries'],
 grades:[...classes,'gradeEntries','assessments'],'report-cards':[...classes,'reportCards','academicYears','assessments','gradeEntries','subjects','attendanceRecords','behaviorRecords','schoolEvents','eventRegistrations'],
 'lms/modules':[...classes,'courseModules','subjects'],'lms/assignments':[...classes,'assignments','assignmentSubmissions','subjects'],'lms/assignments/:id/submissions':[...classes,'assignments','assignmentSubmissions'],
 'lms/overview':[...classes,'subjects','courseModules','assignments','assignmentSubmissions','examPapers','examAttempts','questions','gradeEntries','assessments'],
 'cbt/exams':[...classes,'examPapers','examAttempts','subjects'],'cbt/exams/:id/questions':[...classes,'examPapers','questions'],'cbt/questions':['questions','subjects'],'cbt/exams/:id/attempts':[...classes,'examPapers','examAttempts'],
 'cbt/results':[...classes,'examPapers','examAttempts','subjects'],
 announcements:['announcements'],broadcasts:['broadcastOutbox'],website:['schoolWebsites'],
 wallets:['students','walletAccounts'],'wallets/:studentId/transactions':['students','walletTransactions'],
 'canteen/items':['canteenItems'],'smart-cards':['smartCards','students'],'hr/employees':['employees'],
 'counseling/cases':['counselingCases','students'],'counseling/behavior':['behaviorRecords','students'],
 'transport/move':[...classes,'moveTrafficEstimates','moveSettings','pickupZones','pickupSlots','pickupRequests','shuttleTrips','transportRoutes','busPassengers','calendarExceptions','schoolEvents','moveDevices','movePayments'],
 'transport/move/signage':['pickupZones','pickupRequests','moveSettings'],
 'transport/move/reports/sla':['pickupZones','pickupRequests'],
 'transport/move/health':['pickupZones','pickupRequests','shuttleTrips','moveDevices','moveDeviceEvents','movePayments','moveSettings'],
 'transport/move/billing/report':['transportRoutes','busPassengers','moveFares','movePayments','students'],
 'transport/manifest':['busPassengers','students'],'health/profiles':['healthProfiles','students'],'health/clinic-visits':['clinicVisits','students'],
 scholarships:['scholarshipPrograms','scholarshipApplications'],facilities:['facilityRooms','facilityReservations'],
 'inclusive/iep-plans':['inclusiveIepPlans','students'],'analytics/snapshot':['classrooms','subjects','students','attendanceSessions','attendanceRecords','invoices','gradeEntries','assessments'],
 'knowledge/documents':[],
};
export function readAggregate(path:string):ReadonlySet<string>|undefined{
 if(path==='/saas/integrations/status')return new Set([...base,'integrationConnectors']);
 if(path==='/schools'||isDirectSchoolList(path))return new Set(base);
 if(path==='/teacher-portal/me')return new Set([...base,...classes,'subjects','attendanceSessions','attendanceRecords','assessments','courseModules','assignments','examPapers','announcements','schoolEvents']);
 if(path==='/student-portal/me')return new Set([...base,...classes,'academicYears','subjects','attendanceRecords','reportCards','walletAccounts','walletTransactions','smartCards','bookLoans','books','courseModules','assignments','assignmentSubmissions','examPapers','examAttempts','announcements','saasUsage']);
 if(path==='/student-portal/study-buddy/status')return new Set([...base,...classes,'examPapers','examAttempts','saasUsage']);
 if(path==='/parent-portal/my-children')return new Set([...base,...classes,'invoices','reportCards','walletAccounts','smartCards','attendanceRecords','parentConferences','subjects','assignments','assignmentSubmissions','behaviorRecords','healthProfiles','clinicVisits','announcements','schoolEvents','eventRegistrations']);
 const match=path.match(/^\/schools\/[^/]+\/(.+)$/);if(!match)return;
 const normalized=match[1].replace(/^cbt\/exams\/[^/]+\/questions$/,'cbt/exams/:id/questions').replace(/^cbt\/exams\/[^/]+\/attempts$/,'cbt/exams/:id/attempts').replace(/^lms\/assignments\/[^/]+\/submissions$/,'lms/assignments/:id/submissions').replace(/^wallets\/[^/]+\/transactions$/,'wallets/:studentId/transactions');
 return Object.hasOwn(reads,normalized)?new Set([...base,...reads[normalized]]):undefined;
}

// Read-only routes must include every collection used by handler AND authorize/classAccess.
// Unknown routes deliberately retain compatibility hydration. Writes never use this map.
import {isDirectSchoolList} from './repositories.ts';
const base=['tenants','plans','subscriptions','tenantAddons','users','memberships','persistedSessions','schools','auditLogs','platformSettings'];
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
const pAuth=['persistedSessions','users','memberships','tenants','schools','platformSettings'];
export function platformReadAggregate(path:string):ReadonlySet<string>|undefined{
 if(path==='/saas/platform/overview')return new Set([...pAuth,'subscriptions','plans','saasInvoices','supportTickets','tenantAddons','students','emailJobs','broadcastOutbox','canteenPayments','movePayments','shuttleTrips','aiUsageEntries','saasUsage','mediaAssets','privacyRequests','domainClaims','platformAnnouncements','platformFeatureFlags','platformCoupons','tenantSsoConfigs','moveOfflineReceipts']);
 if(path==='/saas/platform/tenants'||/^\/saas\/platform\/tenants\/[^/]+$/.test(path))return new Set([...pAuth,'subscriptions','plans','students','classrooms','academicYears','subjects','domainClaims','saasInvoices','tenantAddons','supportTickets','aiUsageEntries','saasUsage','mediaAssets','privacyRequests','saasSettings','tenantSsoConfigs','auditLogs']);
 if(path==='/saas/platform/invoices'||/^\/saas\/platform\/invoices\/[^/]+\/receipt$/.test(path))return new Set([...pAuth,'saasInvoices','subscriptions','plans','platformCoupons']);
 if(path==='/saas/platform/audit-logs')return new Set([...pAuth,'auditLogs']);
 if(path==='/saas/platform/tickets')return new Set([...pAuth,'supportTickets']);
 if(path==='/saas/platform/queues')return new Set([...pAuth,'emailJobs','broadcastOutbox','saasInvoices','canteenPayments','movePayments']);
 if(path==='/saas/platform/users'||path==='/saas/platform/sessions'||path==='/saas/platform/team')return new Set([...pAuth,'mfaProfiles']);
 if(path==='/saas/platform/ai-usage')return new Set([...pAuth,'aiUsageEntries','saasUsage','subscriptions','plans','tenantAddons']);
 if(path==='/saas/platform/storage')return new Set([...pAuth,'mediaAssets']);
 if(path==='/saas/platform/domains')return new Set([...pAuth,'domainClaims']);
 if(path==='/saas/platform/privacy')return new Set([...pAuth,'privacyRequests']);
 if(path==='/saas/platform/announcements')return new Set([...pAuth,'platformAnnouncements']);
 if(path==='/saas/platform/feature-flags')return new Set([...pAuth,'platformFeatureFlags']);
 if(path==='/saas/platform/coupons')return new Set([...pAuth,'platformCoupons']);
 if(path==='/saas/platform/settings'||path==='/saas/platform/operations/readiness')return new Set([...pAuth,'shuttleTrips','movePayments','moveOfflineReceipts','privacyRequests','emailJobs','broadcastOutbox','saasInvoices','canteenPayments']);
 if(/^\/saas\/platform\/sso(?:\/[^/]+)?$/.test(path))return new Set([...pAuth,'tenantSsoConfigs']);
 if(path==='/saas/platform/addons')return new Set([...pAuth,'tenantAddons']);
 if(path==='/platform/tenants')return new Set([...pAuth,'subscriptions','plans']);
 if(path==='/saas/announcements/active')return new Set([...pAuth,'platformAnnouncements']);
 if(path==='/saas/integrations/status')return new Set([...pAuth,'integrationConnectors']);
 return undefined;
}
export function readAggregate(path:string):ReadonlySet<string>|undefined{
 if(path==='/saas/announcements/active')return new Set([...base,'platformAnnouncements']);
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

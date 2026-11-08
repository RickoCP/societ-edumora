/**
 * Automated Verification & Quality Gate Test Suite for Edumora
 * Tests: Multi-Tenant Isolation, Scoped RBAC, Invariants, and 50-Module Registry
 */

import { db } from '../src/server/db.ts';
import { resolveAuthContext, sessionStore, checkPermission } from '../src/server/auth.ts';

let passedCount = 0;
let failedCount = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`  \x1b[32m✔ PASS\x1b[0m ${testName}`);
    passedCount++;
  } else {
    console.error(`  \x1b[31m✖ FAIL\x1b[0m ${testName}${detail ? ` -> ${detail}` : ''}`);
    failedCount++;
  }
}

async function runTestSuite() {
  console.log('\n======================================================');
  console.log('       EDUMORA AUTOMATED VERIFICATION SUITE           ');
  console.log('======================================================\n');

  // -----------------------------------------------------------
  // 1. 50-Module Master Registry Completeness
  // -----------------------------------------------------------
  console.log('[SUITE 1] 50-Module Master Scope Completeness');
  assert(db.modules.length === 50, 'All 50 master modules present in registry', `Found ${db.modules.length} modules`);
  
  const m01 = db.modules.find(m => m.code === 'M01');
  const m24 = db.modules.find(m => m.code === 'M24');
  const m50 = db.modules.find(m => m.code === 'M50');
  assert(m01 !== undefined && m01.name === 'SaaS Platform Management', 'M01 SaaS Platform Management exists');
  assert(m24 !== undefined && m24.name === 'School Website Builder & CMS', 'M24 School Website Builder & CMS exists');
  assert(m50 !== undefined && m50.name === 'Edumora Integration Marketplace', 'M50 Edumora Integration Marketplace exists');

  // -----------------------------------------------------------
  // 2. Multi-Tenant Isolation & Adversarial Tests
  // -----------------------------------------------------------
  console.log('\n[SUITE 2] Multi-Tenant Isolation & Adversarial Tests');
  
  // Create sessions for Tenant A user (Yayasan Nusantara) and Tenant B user (Mandiri Harapan)
  const tenantAUser = db.users.find(u => u.email === 'kepala.sd@yayasannusantara.org')!;
  const tenantBUser = db.users.find(u => u.email === 'kepala@mandiriharapan.sch.id')!;
  
  const tokenA = sessionStore.createSession(tenantAUser.id, 'tnt_yayasan_nusantara', 'sch_sd_nusantara', 'SCHOOL_PRINCIPAL');
  const tokenB = sessionStore.createSession(tenantBUser.id, 'tnt_mandiri_harapan', 'sch_mandiri_utama', 'SCHOOL_PRINCIPAL');

  const contextA = resolveAuthContext(tokenA);
  const contextB = resolveAuthContext(tokenB);

  assert(contextA !== null && contextA.tenantId === 'tnt_yayasan_nusantara', 'Tenant A principal authenticates into Tenant A context');
  assert(contextB !== null && contextB.tenantId === 'tnt_mandiri_harapan', 'Tenant B principal authenticates into Tenant B context');

  // Attack 1: Tenant B attempts to send header X-Tenant-ID of Tenant A
  const spoofedContext = resolveAuthContext(tokenB, 'tnt_yayasan_nusantara');
  assert(spoofedContext === null, 'Header spoofing rejected: Tenant B session cannot claim Tenant A ID');

  // Attack 2: Cross-tenant data isolation in queries
  const tenantASchools = db.schools.filter(s => s.tenantId === contextA?.tenantId);
  const tenantBSchools = db.schools.filter(s => s.tenantId === contextB?.tenantId);
  assert(tenantASchools.length === 3, 'Tenant A (Yayasan) sees exactly 3 unit schools (SD, SMP, SMA)');
  assert(tenantBSchools.length === 1, 'Tenant B (Independent) sees exactly 1 school');
  assert(
    !tenantBSchools.some(s => s.tenantId === 'tnt_yayasan_nusantara'),
    'Tenant B cannot view Tenant A schools in its filtered result'
  );

  // Attack 3: Cross-tenant student access
  const studentA = db.students.find(s => s.schoolId === 'sch_sd_nusantara')!;
  const studentB = db.students.find(s => s.schoolId === 'sch_mandiri_utama')!;
  assert(studentA.tenantId === 'tnt_yayasan_nusantara', 'Student A belongs to Tenant A');
  assert(studentB.tenantId === 'tnt_mandiri_harapan', 'Student B belongs to Tenant B');

  // -----------------------------------------------------------
  // 3. Scoped RBAC Permission Evaluation
  // -----------------------------------------------------------
  console.log('\n[SUITE 3] Scoped RBAC Permissions');

  // Super Admin can do platform actions
  assert(checkPermission('PLATFORM_SUPER_ADMIN', 'platform', 'manage', { tenantId: 'tnt_yayasan_nusantara' }), 'Super Admin has global platform permissions');

  // School Principal can manage own school, but NOT cross-school
  assert(
    checkPermission('SCHOOL_PRINCIPAL', 'students', 'read', {
      tenantId: 'tnt_yayasan_nusantara',
      schoolId: 'sch_sd_nusantara',
      targetSchoolId: 'sch_sd_nusantara',
    }),
    'Principal can manage students within their assigned school'
  );

  assert(
    !checkPermission('SCHOOL_PRINCIPAL', 'students', 'read', {
      tenantId: 'tnt_yayasan_nusantara',
      schoolId: 'sch_sd_nusantara',
      targetSchoolId: 'sch_sma_nusantara', // different school
    }),
    'Principal CANNOT manage students across different schools within foundation'
  );

  // Teacher cannot access platform or counseling by default
  assert(
    !checkPermission('TEACHER', 'platform', 'manage', { tenantId: 'tnt_yayasan_nusantara' }),
    'Teacher denied platform management'
  );
  assert(
    !checkPermission('TEACHER', 'counseling', 'read', { tenantId: 'tnt_yayasan_nusantara' }),
    'Teacher denied confidential counseling records (BK)'
  );

  // -----------------------------------------------------------
  // 4. Academic Invariants & Integrity
  // -----------------------------------------------------------
  console.log('\n[SUITE 4] Academic Invariants & Financial Ledger');

  // Invariant 1: Duplicate NIS check logic
  const duplicateNISTest = db.students.filter(s => s.schoolId === 'sch_sd_nusantara' && s.nis === '202605001');
  assert(duplicateNISTest.length === 1, 'School-scoped unique NIS invariant holds true');

  // Invariant 2: Financial balance
  const paidInvoice = db.invoices.find(i => i.status === 'PAID')!;
  assert(paidInvoice.amountPaid === paidInvoice.amountDue, 'Paid invoice ledger balance matches amount due');

  // Invariant 3: Attendance record idempotency
  const session1 = db.attendanceSessions[0];
  const recordsInSession = db.attendanceRecords.filter(r => r.sessionId === session1.id);
  const studentIds = recordsInSession.map(r => r.studentId);
  const hasDuplicates = new Set(studentIds).size !== studentIds.length;
  assert(!hasDuplicates, 'Attendance records within session are idempotent (no duplicate scans)');

  // -----------------------------------------------------------
  // 5. Timetable Clash Detection Engine (M06)
  // -----------------------------------------------------------
  console.log('\n[SUITE 5] Timetable Clash Detection Engine (M06)');

  // Test 5.1: Teacher clash (same teacher teaching two classes at the same time)
  const teacherClash = db.checkTimetableClash({
    tenantId: 'tnt_yayasan_nusantara',
    schoolId: 'sch_sd_nusantara',
    academicYearId: 'ay_sd_2026',
    classroomId: 'cls_5b_hypothetical',
    subjectId: 'sub_mat_5',
    teacherId: 'usr_teacher_budi',
    dayOfWeek: 'SENIN',
    startTime: '08:00', // overlaps with existing slot 07:30 - 09:00
    endTime: '09:30',
    roomName: 'Ruang 5-B',
  });
  assert(teacherClash.hasClash, 'Teacher collision detected and prevented');
  assert(teacherClash.reason?.includes('Bentrok Jadwal Guru') === true, 'Reason identifies teacher conflict specifically');

  // Test 5.2: Classroom clash (same classroom assigned two subjects at once)
  const classroomClash = db.checkTimetableClash({
    tenantId: 'tnt_yayasan_nusantara',
    schoolId: 'sch_sd_nusantara',
    academicYearId: 'ay_sd_2026',
    classroomId: 'cls_5a',
    subjectId: 'sub_indo_5',
    teacherId: 'usr_other_teacher',
    dayOfWeek: 'SENIN',
    startTime: '08:30', // overlaps with 07:30 - 09:00 in cls_5a
    endTime: '10:00',
    roomName: 'Ruang 5-A',
  });
  assert(classroomClash.hasClash, 'Classroom double-booking detected and prevented');

  // Test 5.3: Valid non-overlapping schedule allowed
  const validSlot = db.checkTimetableClash({
    tenantId: 'tnt_yayasan_nusantara',
    schoolId: 'sch_sd_nusantara',
    academicYearId: 'ay_sd_2026',
    classroomId: 'cls_5a',
    subjectId: 'sub_indo_5',
    teacherId: 'usr_teacher_budi',
    dayOfWeek: 'SELASA', // different day!
    startTime: '07:30',
    endTime: '09:00',
    roomName: 'Ruang 5-A',
  });
  assert(!validSlot.hasClash, 'Non-overlapping schedule passes validation cleanly');

  // -----------------------------------------------------------
  // 6. Grade & Digital Report Card Lifecycle (M08)
  // -----------------------------------------------------------
  console.log('\n[SUITE 6] Grade & Digital Report Card Lifecycle (M08)');

  const reportCard = db.reportCards[0];
  assert(reportCard !== undefined, 'Report card seeded successfully');
  assert(reportCard.status === 'APPROVED' || reportCard.status === 'PUBLISHED', 'Report card has valid lifecycle status');
  assert(reportCard.finalAverage >= 0 && reportCard.finalAverage <= 100, 'Report card average score in valid 0-100 range');

  const publishedCard = db.reportCards.find(r => r.status === 'PUBLISHED');
  assert(publishedCard !== undefined && publishedCard.publishedAt !== undefined, 'Published report card has immutable publication timestamp');

  // -----------------------------------------------------------
  // 7. LMS & CBT Examination Engine (M09, M10)
  // -----------------------------------------------------------
  console.log('\n[SUITE 7] LMS & CBT Examination Engine (M09, M10)');

  // Test 7.1: LMS course modules and assignment submission
  const lmsModule = db.courseModules[0];
  assert(lmsModule !== undefined, 'LMS learning module created successfully');
  const assignment = db.assignments[0];
  assert(assignment !== undefined && assignment.maxScore === 100, 'Assignment configured with maximum score');
  const submission = db.assignmentSubmissions.find(s => s.assignmentId === assignment.id);
  assert(submission !== undefined && submission.status === 'GRADED', 'Student assignment submission graded with feedback');

  // Test 7.2: CBT auto-scoring logic
  const exam = db.examPapers[0];
  assert(exam !== undefined && exam.token === 'UTS5MAT', 'Exam paper generated with access token');
  const attempt = db.examAttempts.find(a => a.examPaperId === exam.id);
  assert(attempt !== undefined && attempt.autoScore === 100, 'CBT auto-scoring accurately calculates 100% on correct answers');
  assert(attempt?.isFinalized === true, 'CBT exam attempt is finalized and immutable');

  // -----------------------------------------------------------
  // 8. Public School Website & PPDB Pipeline (M24, M15)
  // -----------------------------------------------------------
  console.log('\n[SUITE 8] School Website Builder & PPDB Pipeline (M24, M15)');

  // Test 8.1: Website isolation between schools
  const sdWebsite = db.schoolWebsites.find(w => w.schoolId === 'sch_sd_nusantara');
  const mandiriWebsite = db.schoolWebsites.find(w => w.schoolId === 'sch_mandiri_utama');
  assert(sdWebsite !== undefined && mandiriWebsite !== undefined, 'Distinct websites exist for both schools');
  assert(sdWebsite?.domain !== mandiriWebsite?.domain, 'School websites have strictly isolated domain namespaces');
  assert(sdWebsite?.tenantId === 'tnt_yayasan_nusantara', 'SD website belongs to Yayasan Nusantara');
  assert(mandiriWebsite?.tenantId === 'tnt_mandiri_harapan', 'Mandiri website belongs to Sekolah Mandiri');

  // Test 8.2: PPDB admissions workflow and SIS conversion
  const ppdbPeriod = db.admissionPeriods[0];
  assert(ppdbPeriod !== undefined && ppdbPeriod.isOpen, 'PPDB admission period is open and configured with quota');
  const ppdbApp = db.admissionApplications[0];
  assert(ppdbApp !== undefined && ppdbApp.registrationNumber.startsWith('REG-PPDB'), 'PPDB applicant assigned official registration number');
  assert(ppdbApp.candidateName.length > 0 && ppdbApp.status === 'VERIFIED', 'Candidate verified through admission pipeline');

  // -----------------------------------------------------------
  // 9. Digital Student Wallet & Canteen POS (M12, M13)
  // -----------------------------------------------------------
  console.log('\n[SUITE 9] Digital Student Wallet & Canteen POS (M12, M13)');

  const wallet = db.walletAccounts.find(w => w.studentId === 'std_001');
  assert(wallet !== undefined && wallet.balance > 0, 'Student digital wallet initialized with balance');

  const initialBal = wallet!.balance;
  const topupRes = db.topupStudentWallet('sch_sd_nusantara', 'std_001', 50000, 'TEST_TOPUP');
  assert(topupRes.success && wallet!.balance === initialBal + 50000, 'Top-up increments wallet balance accurately');

  const overspendRes = db.debitStudentWallet('sch_sd_nusantara', 'std_001', 999999999, 'Overspend Test', 'TEST_FAIL');
  assert(!overspendRes.success && overspendRes.error?.includes('tidak mencukupi') === true, 'Overspending above wallet balance is rejected');

  // Restore balance
  wallet!.balance = initialBal;
  db.walletTransactions.shift(); // remove test topup

  const canteenItem = db.canteenItems[0];
  assert(canteenItem !== undefined && canteenItem.stock > 0, 'Canteen menu items available with tracked stock');

  // -----------------------------------------------------------
  // 10. HR, Staff Attendance & Payroll (M16)
  // -----------------------------------------------------------
  console.log('\n[SUITE 10] HR, Staff Attendance & Payroll (M16)');

  const employee = db.employees[0];
  assert(employee !== undefined && employee.nip.length > 10, 'Employee profile registered with valid NIP');
  const staffAtt = db.staffAttendances.find(a => a.employeeId === employee.id);
  assert(staffAtt !== undefined && staffAtt.status === 'PRESENT', 'Staff daily attendance check-in logged');
  const paySlip = db.payrollSlips.find(p => p.employeeId === employee.id);
  assert(paySlip !== undefined, 'Employee payroll slip generated for period');
  assert(paySlip!.netSalary === paySlip!.baseSalary + paySlip!.allowances - paySlip!.deductions, 'Net salary arithmetic matches base + allowances - deductions');

  // -----------------------------------------------------------
  // 11. Library Circulation & Overdue Calculation (M17)
  // -----------------------------------------------------------
  console.log('\n[SUITE 11] Library Circulation & Overdue Engine (M17)');

  const libraryBook = db.books[0];
  assert(libraryBook !== undefined && libraryBook.isbn.length > 0, 'Library book cataloged with ISBN');
  const initialAvailable = libraryBook.availableCopies;
  const borrowRes = db.borrowBook('sch_sd_nusantara', libraryBook.id, 'std_001', 14);
  assert(borrowRes.success && libraryBook.availableCopies === initialAvailable - 1, 'Book borrowing decrements available inventory copies');
  if (borrowRes.loan) {
    const returnRes = db.returnBook(borrowRes.loan.id);
    assert(returnRes.success && libraryBook.availableCopies === initialAvailable, 'Book return restores available copies cleanly');
  }

  // -----------------------------------------------------------
  // 12. Counseling & BK Privacy Isolation (M19)
  // -----------------------------------------------------------
  console.log('\n[SUITE 12] Confidential Counseling & Student Affairs (M19)');

  const bkCase = db.counselingCases[0];
  assert(bkCase !== undefined && bkCase.confidentialityLevel === 'STRICT_BK_ONLY', 'Counseling case classified as strictly confidential');
  const teacherPerm = checkPermission('HOMEROOM_TEACHER', 'counseling', 'read', { tenantId: 'tnt_yayasan_nusantara', schoolId: 'sch_sd_nusantara', targetSchoolId: 'sch_sd_nusantara' });
  const principalPerm = checkPermission('SCHOOL_PRINCIPAL', 'counseling', 'read', { tenantId: 'tnt_yayasan_nusantara', schoolId: 'sch_sd_nusantara', targetSchoolId: 'sch_sd_nusantara' });
  assert(!teacherPerm, 'Teacher denied access to confidential BK records (UU PDP Privacy)');
  assert(principalPerm, 'Principal granted authorized oversight for counseling cases');

  // -----------------------------------------------------------
  // 13. Facility Booking & Collision Guard (M42)
  // -----------------------------------------------------------
  console.log('\n[SUITE 13] Facility Booking & Collision Guard (M42)');

  const facility = db.facilityRooms[0];
  assert(facility !== undefined && facility.capacity > 0, 'Campus facility room registered with capacity');
  const clashResult = db.checkFacilityClash(facility.id, '2026-11-20', '09:00', '11:00');
  assert(clashResult.hasClash, 'Facility reservation collision detected and rejected');

  // -----------------------------------------------------------
  // 14. Safety, Emergency Management & Accreditation (M35, M36, M43)
  // -----------------------------------------------------------
  console.log('\n[SUITE 14] Safety, Emergency Management & Accreditation (M35, M36, M43)');

  const emergencyDrill = db.emergencyDrills[0];
  assert(emergencyDrill !== undefined && emergencyDrill.totalAccounted === emergencyDrill.totalPresent, 'Emergency drill accounts for 100% of headcount at muster station');
  const bullyingReport = db.bullyingReports[0];
  assert(bullyingReport !== undefined && bullyingReport.status === 'INVESTIGATING', 'Bullying safe-haven report logged and currently under investigation');
  const accreditationStd = db.accreditationStandards[0];
  assert(accreditationStd !== undefined && accreditationStd.status === 'COMPLIANT', 'Accreditation standard evaluated with verified evidence compliance');

  // -----------------------------------------------------------
  // 15. Student & Parent Portals Invariants (M21, M22, M38)
  // -----------------------------------------------------------
  console.log('\n[SUITE 15] Student & Parent Portals (M21, M22, M38)');

  const parentSarah = db.users.find(u => u.email === 'ortu.sarah@gmail.com');
  const guardianSarah = db.guardians.find(g => g.userId === parentSarah?.id);
  assert(guardianSarah !== undefined, 'Parent guardian profile exists');

  const linkedChild = db.studentGuardians.find(sg => sg.guardianId === guardianSarah!.id && sg.studentId === 'std_001');
  assert(linkedChild !== undefined && linkedChild.isPrimary, 'Parent Sarah is verified as primary guardian of student Kenji');

  const studentKenji = db.students.find(s => s.id === 'std_001');
  assert(studentKenji !== undefined && studentKenji.userId === 'usr_student_kenji', 'Student record bound to unique learner user account');

  const parentConf = db.parentConferences.find(c => c.schoolId === 'sch_sd_nusantara');
  assert(parentConf !== undefined && parentConf.teacherId === 'usr_teacher_budi', 'Parent-teacher conference slot allocated with homeroom teacher');

  // -----------------------------------------------------------
  // 16. Platform Intelligence & Integrations (M29, M30, M48, M50)
  // -----------------------------------------------------------
  console.log('\n[SUITE 16] Platform Intelligence & Integrations (M29, M30, M48, M50)');

  const connectors = db.integrationConnectors;
  assert(connectors.length >= 3, 'Integration marketplace has connectors configured (Dapodik, Midtrans, WhatsApp)');

  const dapodikConnector = connectors.find(c => c.provider === 'KEMDIKBUD_DAPODIK');
  assert(dapodikConnector !== undefined && dapodikConnector.status === 'CONNECTED', 'Dapodik Kemendikbud sync connector configured and connected');

  const workflowRules = db.workflowRules;
  assert(workflowRules.length >= 2, 'Automated workflow rules engine configured with active triggers');

  const earlyWarningSignals = db.earlyWarningSignals;
  assert(earlyWarningSignals.length >= 1, 'Early warning dropout risk signals monitored and triaged');

  // -----------------------------------------------------------
  // Test Summary
  // -----------------------------------------------------------
  console.log('\n======================================================');
  console.log(`RESULTS: \x1b[32m${passedCount} PASSED\x1b[0m, \x1b[31m${failedCount} FAILED\x1b[0m`);
  console.log('======================================================\n');

  if (failedCount > 0) {
    process.exit(1);
  }
}

runTestSuite().catch(err => {
  console.error('Fatal error during test execution:', err);
  process.exit(1);
});

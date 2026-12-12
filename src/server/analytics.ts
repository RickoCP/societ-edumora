import { db } from './db.ts';

const percent = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 10000) / 100 : null);

interface GradeBand {
  count: number;
  pct: number;
}

interface GradeDistGroup {
  average: number | null;
  total: number;
  bands: {
    gte90: GradeBand;
    b80_89: GradeBand;
    b70_79: GradeBand;
    lt70: GradeBand;
  };
}

function buildGradeDist(scores: number[]): GradeDistGroup {
  const total = scores.length;
  let gte90 = 0;
  let b80_89 = 0;
  let b70_79 = 0;
  let lt70 = 0;
  let sum = 0;
  for (const s of scores) {
    sum += s;
    if (s >= 90) gte90++;
    else if (s >= 80) b80_89++;
    else if (s >= 70) b70_79++;
    else lt70++;
  }
  const pct = (c: number) => (total > 0 ? Math.round((c / total) * 100) : 0);
  return {
    average: total > 0 ? Math.round((sum / total) * 100) / 100 : null,
    total,
    bands: {
      gte90: { count: gte90, pct: pct(gte90) },
      b80_89: { count: b80_89, pct: pct(b80_89) },
      b70_79: { count: b70_79, pct: pct(b70_79) },
      lt70: { count: lt70, pct: pct(lt70) },
    },
  };
}

function mondayKey(isoDate: string): string {
  const d = new Date(isoDate + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return isoDate;
  const day = d.getUTCDay();
  const diff = (day + 6) % 7;
  d.setUTCDate(d.getUTCDate() - diff);
  return d.toISOString().slice(0, 10);
}

export function schoolAnalytics(
  tenantId: string,
  schoolId: string,
  from: string,
  to: string,
  modules: string[]
) {
  const scoped = (r: { tenantId: string; schoolId: string }) =>
    r.tenantId === tenantId && r.schoolId === schoolId;
  const within = (d: string) => d.slice(0, 10) >= from && d.slice(0, 10) <= to;
  const enabled = (m: string) => modules.includes(m);

  const classrooms = db.classrooms
    .filter(c => scoped(c))
    .sort((a, b) => a.gradeLevel - b.gradeLevel || a.name.localeCompare(b.name));
  const classroomMap = new Map(classrooms.map(c => [c.id, c]));

  const activeStudents = enabled('M05')
    ? db.students.filter(s => scoped(s) && s.status === 'ACTIVE')
    : [];
  const allSchoolStudents = db.students.filter(s => scoped(s));
  const studentMap = new Map(allSchoolStudents.map(s => [s.id, s]));

  const subjects = db.subjects.filter(s => scoped(s));
  const subjectMap = new Map(subjects.map(s => [s.id, s]));

  // Attendance
  const sessions = enabled('M07')
    ? db.attendanceSessions.filter(s => scoped(s) && within(s.date))
    : [];
  const sessionMap = new Map(sessions.map(s => [s.id, s]));
  const records = db.attendanceRecords.filter(r => scoped(r) && sessionMap.has(r.sessionId));

  const daily = new Map<string, { date: string; recorded: number; present: number }>();
  const classAttendance = new Map<string, { recorded: number; present: number }>();
  const breakdown = { hadir: 0, terlambat: 0, sakit: 0, izin: 0, alfa: 0 };

  for (const r of records) {
    const sess = sessionMap.get(r.sessionId)!;
    const date = sess.date;
    const d = daily.get(date) || { date, recorded: 0, present: 0 };
    d.recorded++;
    const isPresent = r.status === 'HADIR' || r.status === 'TERLAMBAT';
    if (isPresent) d.present++;
    daily.set(date, d);

    if (r.status === 'HADIR') breakdown.hadir++;
    else if (r.status === 'TERLAMBAT') breakdown.terlambat++;
    else if (r.status === 'SAKIT') breakdown.sakit++;
    else if (r.status === 'IZIN') breakdown.izin++;
    else if (r.status === 'ALFA') breakdown.alfa++;

    const clsId = sess.classroomId || studentMap.get(r.studentId)?.classroomId || '';
    if (clsId) {
      const ca = classAttendance.get(clsId) || { recorded: 0, present: 0 };
      ca.recorded++;
      if (isPresent) ca.present++;
      classAttendance.set(clsId, ca);
    }
  }

  const dailyAttendance = [...daily.values()]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(d => ({ ...d, rate: percent(d.present, d.recorded) }));

  const weeklyMap = new Map<
    string,
    { weekStart: string; weekEnd: string; recorded: number; present: number }
  >();
  for (const d of dailyAttendance) {
    const wk = mondayKey(d.date);
    const cur = weeklyMap.get(wk) || {
      weekStart: d.date,
      weekEnd: d.date,
      recorded: 0,
      present: 0,
    };
    if (d.date < cur.weekStart) cur.weekStart = d.date;
    if (d.date > cur.weekEnd) cur.weekEnd = d.date;
    cur.recorded += d.recorded;
    cur.present += d.present;
    weeklyMap.set(wk, cur);
  }
  const weeklyAttendance = [...weeklyMap.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, w], idx) => ({
      label: `M${idx + 1}`,
      date: w.weekStart,
      weekStart: w.weekStart,
      weekEnd: w.weekEnd,
      recorded: w.recorded,
      present: w.present,
      rate: percent(w.present, w.recorded),
    }));

  // Invoices & payments
  const invoices = enabled('M11')
    ? db.invoices.filter(i => scoped(i) && i.status !== 'VOID' && within(i.dueDate))
    : [];
  const due = invoices.reduce((n, i) => n + i.amountDue, 0);
  const paid = invoices.reduce((n, i) => n + i.amountPaid, 0);
  const paymentSummary = {
    totalInvoices: invoices.length,
    paidCount: invoices.filter(i => i.status === 'PAID').length,
    partialCount: invoices.filter(i => i.status === 'PARTIAL').length,
    unpaidCount: invoices.filter(i => i.status === 'UNPAID').length,
    invoiced: enabled('M11') ? due : null,
    paid: enabled('M11') ? paid : null,
    outstanding: enabled('M11') ? Math.max(0, due - paid) : null,
  };
  const paymentRows = invoices
    .slice()
    .sort((a, b) => b.dueDate.localeCompare(a.dueDate))
    .slice(0, 200)
    .map(i => {
      const st = studentMap.get(i.studentId);
      const cls = st ? classroomMap.get(st.classroomId) : undefined;
      return {
        invoiceNumber: i.invoiceNumber,
        studentName: st?.fullName || i.studentId,
        classroomName: cls?.name || '—',
        title: i.title,
        dueDate: i.dueDate,
        amountDue: i.amountDue,
        amountPaid: i.amountPaid,
        status: i.status,
      };
    });

  // Grades & assessments
  const assessmentList = db.assessments.filter(a => scoped(a) && a.maxScore > 0);
  const assessmentMap = new Map(assessmentList.map(a => [a.id, a]));
  const grades = enabled('M08')
    ? db.gradeEntries.filter(
        g => scoped(g) && within(g.gradedAt) && assessmentMap.has(g.assessmentId)
      )
    : [];

  const allScores: number[] = [];
  const scoresByClassroom = new Map<string, number[]>();
  const gradesRows: Array<{
    studentName: string;
    nis: string;
    classroomName: string;
    subjectName: string;
    assessmentTitle: string;
    score: number;
    maxScore: number;
    normalized: number;
    gradedAt: string;
  }> = [];

  for (const g of grades) {
    const ass = assessmentMap.get(g.assessmentId)!;
    const norm = Math.round(((g.score / ass.maxScore) * 100) * 100) / 100;
    allScores.push(norm);
    const st = studentMap.get(g.studentId);
    const clsId = ass.classroomId || st?.classroomId || '';
    if (clsId) {
      const arr = scoresByClassroom.get(clsId) || [];
      arr.push(norm);
      scoresByClassroom.set(clsId, arr);
    }
    if (gradesRows.length < 200) {
      gradesRows.push({
        studentName: st?.fullName || g.studentId,
        nis: st?.nis || '—',
        classroomName: classroomMap.get(clsId)?.name || '—',
        subjectName: subjectMap.get(ass.subjectId)?.name || '—',
        assessmentTitle: ass.title,
        score: g.score,
        maxScore: ass.maxScore,
        normalized: norm,
        gradedAt: g.gradedAt.slice(0, 10),
      });
    }
  }

  const byClassroomDist: Record<string, GradeDistGroup> = {};
  for (const c of classrooms) {
    byClassroomDist[c.id] = buildGradeDist(scoresByClassroom.get(c.id) || []);
  }

  const classroomSummaries = classrooms.map(c => {
    const stCount = activeStudents.filter(s => s.classroomId === c.id).length;
    const cScores = scoresByClassroom.get(c.id) || [];
    const cAtt = classAttendance.get(c.id) || { recorded: 0, present: 0 };
    return {
      id: c.id,
      name: c.name,
      gradeLevel: c.gradeLevel,
      studentCount: stCount,
      attendanceRecorded: cAtt.recorded,
      attendanceRate: percent(cAtt.present, cAtt.recorded),
      gradedEntries: cScores.length,
      averageScore: cScores.length
        ? Math.round((cScores.reduce((n, v) => n + v, 0) / cScores.length) * 100) / 100
        : null,
    };
  });

  // Audit & compliance summary (strictly tenant + school scoped)
  const schoolAuditLogs = db.auditLogs
    .filter(l => l.tenantId === tenantId && (l.schoolId === schoolId || l.schoolId === null))
    .slice()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return {
    id: 'live:' + schoolId,
    tenantId,
    schoolId,
    snapshotDate: new Date().toISOString().slice(0, 10),
    from,
    to,
    source: 'RECORDED_DATA',
    studentCount: enabled('M05') ? activeStudents.length : null,
    teacherCount: new Set(
      db.memberships
        .filter(
          m =>
            m.tenantId === tenantId &&
            m.schoolId === schoolId &&
            m.status === 'ACTIVE' &&
            ['TEACHER', 'HOMEROOM_TEACHER'].includes(m.role)
        )
        .map(m => m.userId)
    ).size,
    classroomCount: classrooms.length,
    attendanceRate: percent(
      records.filter(r => r.status === 'HADIR' || r.status === 'TERLAMBAT').length,
      records.length
    ),
    attendanceRecorded: enabled('M07') ? records.length : null,
    attendanceBreakdown: breakdown,
    dailyAttendance,
    weeklyAttendance,
    feeCollectionRate: percent(paid, due),
    invoiced: enabled('M11') ? due : null,
    paid: enabled('M11') ? paid : null,
    averageGpa: allScores.length
      ? Math.round((allScores.reduce((n, v) => n + v, 0) / allScores.length) * 100) / 100
      : null,
    gradedEntries: enabled('M08') ? grades.length : null,
    classrooms: classroomSummaries,
    gradeDistribution: {
      all: buildGradeDist(allScores),
      byClassroom: byClassroomDist,
    },
    quickReports: {
      gradesRows,
      paymentRows,
      paymentSummary,
      classRecapRows: classroomSummaries,
    },
    auditSummary: {
      totalLogs: schoolAuditLogs.length,
      recentLogs: schoolAuditLogs.slice(0, 8).map(l => ({
        id: l.id,
        action: l.action,
        resource: l.resource,
        userName: l.userName,
        createdAt: l.createdAt,
      })),
    },
  };
}

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import express from 'express';
import { once } from 'node:events';
import { apiRouter } from '../src/server/api.ts';
import { db } from '../src/server/db.ts';
import { writeRelational, readRelational } from '../src/server/storage/relational.ts';

function decodeBase32(str: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = 0, val = 0;
  const out: number[] = [];
  for (const ch of str.toUpperCase()) {
    const idx = alphabet.indexOf(ch);
    if (idx < 0) continue;
    val = (val << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((val >>> bits) & 255);
    }
  }
  return Buffer.from(out);
}
function createTOTP(base32Secret: string): string {
  const secret = decodeBase32(base32Secret);
  const counter = Math.floor(Date.now() / 30000);
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const digest = crypto.createHmac('sha1', secret).update(buf).digest();
  return String((digest.readUInt32BE(digest[digest.length - 1] & 15) & 0x7fffffff) % 1000000).padStart(6, '0');
}

process.env.EDUMORA_DEMO_MODE = 'true';

const app = express();
app.use(express.json());
app.use('/api/v1', apiRouter);

const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${(server.address() as any).port}/api/v1`;

async function req(path: string, opts: { method?: string; token?: string; body?: unknown; headers?: Record<string, string> } = {}) {
  const res = await fetch(base + path, {
    method: opts.method || (opts.body === undefined ? 'GET' : 'POST'),
    headers: {
      'Content-Type': 'application/json',
      ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
      ...(opts.headers || {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, data: json.data, error: json.error, json };
}

try {
  // 1. Login accounts across roles
  const login = async (email: string) => {
    const r = await req('/auth/login', { method: 'POST', body: { email, password: 'password123' } });
    assert.equal(r.status, 200, `Login failed for ${email}: ${JSON.stringify(r)}`);
    return r.data.token as string;
  };
  const ownerToken = await login('ketua@yayasannusantara.org');
  const principalToken = await login('kepala.sd@yayasannusantara.org');
  const teacherToken = await login('guru.budi@yayasannusantara.org');
  const studentToken = await login('kenji@siswa.yayasannusantara.org');
  const parentToken = await login('ortu.sarah@gmail.com');

  const schoolId = 'sch_sd_nusantara';

  // 2. Phase 1: Student & Parent Portal aggregates
  const sp = await req('/student-portal/me', { token: studentToken });
  assert.equal(sp.status, 200);
  assert(Array.isArray(sp.data.assignments), 'student-portal/me assignments missing');
  const pp = await req('/parent-portal/my-children', { token: parentToken });
  assert.equal(pp.status, 200);
  assert(Array.isArray(pp.data.children) && pp.data.children.length > 0);
  assert(Array.isArray(pp.data.upcomingConferences), 'parent upcomingConferences missing');

  // 3. Phase 1: HR Employee stores fullName/email directly without touching db.users
  const usersBefore = db.users.length;
  const empRes = await req(`/schools/${schoolId}/hr/employees`, {
    method: 'POST',
    token: principalToken,
    body: { name: 'Ibu Sari Dewi', nip: '198812122020012009', position: 'Guru IPA', employmentType: 'TETAP' },
  });
  assert.equal(empRes.status, 201, JSON.stringify(empRes));
  assert.equal(db.users.length, usersBefore, 'HR employee create must not mutate db.users');
  assert.equal(empRes.data.name, 'Ibu Sari Dewi');

  // 4. Phase 1 & 2: Attendance session + check-in + GET records
  const sessRes = await req(`/schools/${schoolId}/attendance/sessions`, {
    method: 'POST',
    token: teacherToken,
    body: { classroomId: 'cls_5a', date: '2026-12-10', sessionType: 'DAILY_MORNING' },
  });
  assert.equal(sessRes.status, 201, JSON.stringify(sessRes));
  const recPost = await req(`/schools/${schoolId}/attendance/records`, {
    method: 'POST',
    token: teacherToken,
    body: { sessionId: sessRes.data.id, studentId: 'std_001', status: 'HADIR', method: 'MANUAL' },
  });
  assert.equal(recPost.status, 201, JSON.stringify(recPost));
  const recList = await req(`/schools/${schoolId}/attendance/records?sessionId=${encodeURIComponent(sessRes.data.id)}`, {
    token: teacherToken,
  });
  assert.equal(recList.status, 200);
  assert(recList.data.some((r: any) => r.studentId === 'std_001' && r.status === 'HADIR'));

  // 5. Phase 2: Subject create & delete (unused vs in-use)
  const subRes = await req(`/schools/${schoolId}/subjects`, {
    method: 'POST',
    token: principalToken,
    body: { code: 'SENI-99', name: 'Seni Musik', category: 'UMUM' },
  });
  assert.equal(subRes.status, 201);
  const subDel = await req(`/schools/${schoolId}/subjects/${subRes.data.id}`, {
    method: 'DELETE',
    token: principalToken,
  });
  assert.equal(subDel.status, 200);

  // 6. Phase 2: Assessment create & delete + Report Card create -> approve -> publish state machine
  const asmRes = await req(`/schools/${schoolId}/assessments`, {
    method: 'POST',
    token: teacherToken,
    body: { classroomId: 'cls_5a', subjectId: 'sub_mat_5', title: 'UH Pecahan Test', type: 'FORMATIF', weight: 20, maxScore: 100 },
  });
  assert.equal(asmRes.status, 201, JSON.stringify(asmRes));
  const asmDel = await req(`/schools/${schoolId}/assessments/${asmRes.data.id}`, {
    method: 'DELETE',
    token: principalToken,
  });
  assert.equal(asmDel.status, 200);

  // Published report card cannot be overwritten
  const rcAlreadyPub = await req(`/schools/${schoolId}/report-cards`, {
    method: 'POST',
    token: teacherToken,
    body: { studentId: 'std_002', homeroomNotes: 'Sudah terbit' },
  });
  assert.equal(rcAlreadyPub.status, 409);

  // Enroll fresh student and test DRAFT -> APPROVED -> PUBLISHED state machine
  const freshStd = await req(`/schools/${schoolId}/students`, {
    method: 'POST',
    token: principalToken,
    body: { nis: '20269991', nisn: '0099999991', fullName: 'Rani Audit', gender: 'P', classroomId: 'cls_5a' },
  });
  assert.equal(freshStd.status, 201, JSON.stringify(freshStd));
  const rcCreate = await req(`/schools/${schoolId}/report-cards`, {
    method: 'POST',
    token: teacherToken,
    body: { studentId: freshStd.data.id, homeroomNotes: 'Sangat baik' },
  });
  assert.equal(rcCreate.status, 201, JSON.stringify(rcCreate));
  assert.equal(rcCreate.data.status, 'DRAFT');
  // Publishing a DRAFT directly must fail (state machine guard)
  const rcPubDraft = await req(`/schools/${schoolId}/report-cards/${rcCreate.data.id}/publish`, {
    method: 'POST',
    token: principalToken,
  });
  assert.equal(rcPubDraft.status, 409);
  const rcApprove = await req(`/schools/${schoolId}/report-cards/${rcCreate.data.id}/approve`, {
    method: 'POST',
    token: principalToken,
  });
  assert.equal(rcApprove.status, 200);
  const rcPublish = await req(`/schools/${schoolId}/report-cards/${rcCreate.data.id}/publish`, {
    method: 'POST',
    token: principalToken,
  });
  assert.equal(rcPublish.status, 200);
  assert.equal(rcPublish.data.status, 'PUBLISHED');

  // 7. Phase 2: LMS assignment create -> student submit -> teacher grade -> admin delete
  const asgRes = await req(`/schools/${schoolId}/lms/assignments`, {
    method: 'POST',
    token: teacherToken,
    body: { classroomId: 'cls_5a', subjectId: 'sub_mat_5', title: 'PR Aljabar', instructions: 'Kerjakan 5 soal', dueDate: '2026-12-20', maxScore: 100 },
  });
  assert.equal(asgRes.status, 201, JSON.stringify(asgRes));
  const subMit = await req(`/schools/${schoolId}/lms/assignments/${asgRes.data.id}/submit`, {
    method: 'POST',
    token: studentToken,
    body: { content: 'Jawaban nomor 1 sampai 5 sudah selesai.' },
  });
  assert.equal(subMit.status, 201, JSON.stringify(subMit));
  const listSubs = await req(`/schools/${schoolId}/lms/assignments/${asgRes.data.id}/submissions`, {
    token: teacherToken,
  });
  assert.equal(listSubs.status, 200);
  assert.equal(listSubs.data.length, 1);
  const graded = await req(`/schools/${schoolId}/lms/submissions/${subMit.data.id}/grade`, {
    method: 'POST',
    token: teacherToken,
    body: { score: 94, feedback: 'Rapi dan tepat' },
  });
  assert.equal(graded.status, 200);
  assert.equal(graded.data.score, 94);
  const delAsg = await req(`/schools/${schoolId}/lms/assignments/${asgRes.data.id}`, {
    method: 'DELETE',
    token: principalToken,
  });
  assert.equal(delAsg.status, 200);

  // 8. Phase 2: CBT Question Bank & Exam Paper CRUD + Attempts
  const qRes = await req(`/schools/${schoolId}/cbt/questions`, {
    method: 'POST',
    token: teacherToken,
    body: { subjectId: 'sub_mat_5', prompt: 'Berapakah 7 x 8?', options: ['54', '56', '58', '64'], correctOptionIndex: 1, points: 25 },
  });
  assert.equal(qRes.status, 201, JSON.stringify(qRes));
  const examRes = await req(`/schools/${schoolId}/cbt/exams`, {
    method: 'POST',
    token: teacherToken,
    body: { classroomId: 'cls_5a', subjectId: 'sub_mat_5', title: 'Kuis Perkalian', durationMinutes: 30, questionIds: [qRes.data.id], isActive: false },
  });
  assert.equal(examRes.status, 201, JSON.stringify(examRes));
  // Staff preview inactive exam returns correctOptionIndex
  const previewQ = await req(`/schools/${schoolId}/cbt/exams/${examRes.data.id}/questions`, { token: teacherToken });
  assert.equal(previewQ.status, 200);
  assert.equal(previewQ.data.questions[0].correctOptionIndex, 1);
  // Activate exam via PATCH
  const patchExam = await req(`/schools/${schoolId}/cbt/exams/${examRes.data.id}`, {
    method: 'PATCH',
    token: teacherToken,
    body: { isActive: true },
  });
  assert.equal(patchExam.status, 200);
  assert.equal(patchExam.data.isActive, true);
  // Student GET /questions returns 405 START_REQUIRED (must use POST /start)
  const studentQ = await req(`/schools/${schoolId}/cbt/exams/${examRes.data.id}/questions`, {
    token: studentToken,
    headers: { 'X-Exam-Token': examRes.data.token },
  });
  assert.equal(studentQ.status, 405);
  const startAtt = await req(`/schools/${schoolId}/cbt/exams/${examRes.data.id}/start`, {
    method: 'POST',
    token: studentToken,
    body: { token: examRes.data.token },
  });
  assert.equal(startAtt.status, 200, JSON.stringify(startAtt));
  assert.equal(startAtt.data.questions[0].correctOptionIndex, undefined, 'Student must not see answer key');
  const submitAtt = await req(`/schools/${schoolId}/cbt/exams/${examRes.data.id}/submit`, {
    method: 'POST',
    token: studentToken,
    body: { answers: { [qRes.data.id]: 1 } },
  });
  assert.equal(submitAtt.status, 200, JSON.stringify(submitAtt));
  assert.equal(submitAtt.data.autoScore, 100);
  const attempts = await req(`/schools/${schoolId}/cbt/exams/${examRes.data.id}/attempts`, { token: teacherToken });
  assert.equal(attempts.status, 200);
  const attList = Array.isArray(attempts.data) ? attempts.data : attempts.data.attempts;
  assert.equal(attList.length, 1);
  assert.equal(attList[0].autoScore, 100);
  // Taken exam cannot be deleted (409 integrity guard)
  const delTakenExam = await req(`/schools/${schoolId}/cbt/exams/${examRes.data.id}`, { method: 'DELETE', token: principalToken });
  assert.equal(delTakenExam.status, 409);
  // Unused question and unused exam CAN be deleted
  const qUnused = await req(`/schools/${schoolId}/cbt/questions`, {
    method: 'POST',
    token: teacherToken,
    body: { subjectId: 'sub_mat_5', prompt: 'Soal sementara?', options: ['A', 'B'], correctOptionIndex: 0, points: 10 },
  });
  assert.equal(qUnused.status, 201);
  const examUnused = await req(`/schools/${schoolId}/cbt/exams`, {
    method: 'POST',
    token: teacherToken,
    body: { classroomId: 'cls_5a', subjectId: 'sub_mat_5', title: 'Draft Ujian', durationMinutes: 15, questionIds: [qUnused.data.id], isActive: false },
  });
  assert.equal(examUnused.status, 201);
  assert.equal((await req(`/schools/${schoolId}/cbt/exams/${examUnused.data.id}`, { method: 'DELETE', token: principalToken })).status, 200);
  assert.equal((await req(`/schools/${schoolId}/cbt/questions/${qUnused.data.id}`, { method: 'DELETE', token: principalToken })).status, 200);

  // 9. Phase 2: Wellbeing report by student + TPPK triage by principal
  const wbCreate = await req(`/schools/${schoolId}/wellbeing/report`, {
    method: 'POST',
    token: studentToken,
    body: { incidentType: 'VERBAL', incidentDetails: 'Ejekan di koridor kantin', severity: 'MEDIUM', isAnonymous: true },
  });
  assert.equal(wbCreate.status, 201, JSON.stringify(wbCreate));
  const wbTriage = await req(`/schools/${schoolId}/wellbeing/reports/${wbCreate.data.id}`, {
    method: 'PATCH',
    token: principalToken,
    body: { status: 'INVESTIGATING' },
  });
  assert.equal(wbTriage.status, 200);
  assert.equal(wbTriage.data.status, 'INVESTIGATING');

  // 10. Phase 2: Custom domain create & delete
  const domCreate = await req('/saas/domains', {
    method: 'POST',
    token: ownerToken,
    body: { schoolId, domain: 'portal-audit-test.example.org' },
  });
  assert.equal(domCreate.status, 201, JSON.stringify(domCreate));
  const domDel = await req(`/saas/domains/${domCreate.data.id}`, { method: 'DELETE', token: ownerToken });
  assert.equal(domDel.status, 200);

  // 11. Phase 2: Membership status toggle + last-owner protection
  const setupRes = await req('/saas/setup', { token: ownerToken });
  assert.equal(setupRes.status, 200);
  const ownerMembership = setupRes.data.users.find((m: any) => m.role === 'YAYASAN_ADMIN');
  const lastOwnerBlock = await req(`/saas/memberships/${ownerMembership.id}/status`, {
    method: 'PATCH',
    token: ownerToken,
    body: { status: 'REVOKED' },
  });
  assert.equal(lastOwnerBlock.status, 409, 'Revoking last active YAYASAN_ADMIN must be blocked');
  const staffMembership = setupRes.data.users.find((m: any) => m.role === 'TEACHER' || m.role === 'HOMEROOM_TEACHER');
  const suspendStaff = await req(`/saas/memberships/${staffMembership.id}/status`, {
    method: 'PATCH',
    token: ownerToken,
    body: { status: 'REVOKED' },
  });
  assert.equal(suspendStaff.status, 200);
  assert.equal(suspendStaff.data.status, 'REVOKED');
  const reactivateStaff = await req(`/saas/memberships/${staffMembership.id}/status`, {
    method: 'PATCH',
    token: ownerToken,
    body: { status: 'ACTIVE' },
  });
  assert.equal(reactivateStaff.status, 200);

  // 12. Phase 2: MFA status, setup, enable, and disable
  const mfaStatus0 = await req('/auth/mfa/status', { token: ownerToken });
  assert.equal(mfaStatus0.status, 200);
  assert.equal(mfaStatus0.data.enabled, false);
  const mfaSetup = await req('/auth/mfa/setup', { method: 'POST', token: ownerToken, body: { password: 'password123' } });
  assert.equal(mfaSetup.status, 200);
  const otp = createTOTP(mfaSetup.data.secret);
  const mfaEnable = await req('/auth/mfa/enable', { method: 'POST', token: ownerToken, body: { code: otp } });
  assert.equal(mfaEnable.status, 200);
  // Enabling MFA revokes existing tokens; re-login with recovery code
  const ownerTokenMfa = (await req('/auth/login', {
    method: 'POST',
    body: { email: 'ketua@yayasannusantara.org', password: 'password123', mfaCode: mfaEnable.data.recoveryCodes[0] },
  })).data.token;
  const mfaStatus1 = await req('/auth/mfa/status', { token: ownerTokenMfa });
  assert.equal(mfaStatus1.status, 200);
  assert.equal(mfaStatus1.data.enabled, true);
  const mfaDisable = await req('/auth/mfa/disable', {
    method: 'POST',
    token: ownerTokenMfa,
    body: { password: 'password123', code: mfaEnable.data.recoveryCodes[1] },
  });
  assert.equal(mfaDisable.status, 200);
  const mfaStatus2 = await req('/auth/mfa/status', { token: ownerTokenMfa });
  assert.equal(mfaStatus2.status, 200);
  assert.equal(mfaStatus2.data.enabled, false);

  // 13. Phase 3: Verify O(1) prepend/append diffing in writeRelational() using a mock PoolClient
  const executedSql: Array<{ sql: string; params: any[] }> = [];
  const mockClient: any = {
    query: async (sql: string, params: any[] = []) => {
      if (sql.startsWith('SELECT ')) {
        return {
          rows: [
            { id: 'log_2', tenantId: 'ten_1', schoolId: 'sch_1', userId: 'u1', userName: 'A', action: 'A', resource: 'R', resourceId: '1', details: 'd', ipAddress: '127.0.0.1', createdAt: '2026-01-02', __edumora_pos: 10 },
            { id: 'log_1', tenantId: 'ten_1', schoolId: 'sch_1', userId: 'u1', userName: 'A', action: 'A', resource: 'R', resourceId: '1', details: 'd', ipAddress: '127.0.0.1', createdAt: '2026-01-01', __edumora_pos: 11 },
          ],
        };
      }
      executedSql.push({ sql, params });
      return { rows: [], rowCount: 1 };
    },
  };
  const beforeSnap = await readRelational(mockClient, false, new Set(['auditLogs']));
  const afterSnap = {
    ...beforeSnap,
    auditLogs: [
      { id: 'log_3', tenantId: 'ten_1', schoolId: 'sch_1', userId: 'u1', userName: 'A', action: 'NEW', resource: 'R', resourceId: '3', details: 'prepended', ipAddress: '127.0.0.1', createdAt: '2026-01-03' },
      ...beforeSnap.auditLogs,
    ],
  };
  await writeRelational(mockClient, beforeSnap, afterSnap, new Set(['auditLogs']));
  assert.equal(executedSql.length, 1, `Expected O(1) single INSERT on unshift, got ${executedSql.length} SQL statements`);
  assert.equal(executedSql[0].params.at(-1), 9, 'Prepended row should get minPos - 1 (9) to keep newest-first order');

  console.log('PASS phase123-audit-fixes: all Phase 1, 2, and 3 CRUD, RBAC, MFA, and O(1) relational diff checks passed.');
} finally {
  server.close();
}

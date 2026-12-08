import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createHash } from 'node:crypto';
import express from 'express';
import { apiRouter } from '../src/server/api.ts';
import { db } from '../src/server/db.ts';
import { resolveAuthContext } from '../src/server/auth.ts';
import { inboxStream, signalInbox } from '../src/server/inbox-stream.ts';
import { applyCanteenStatus, createCanteenCheckout } from '../src/server/canteen-payments.ts';
import { finalizeExpiredExams } from '../src/server/cbt.ts';

process.env.EDUMORA_DEMO_MODE = 'true';

const app = express();
app.use(express.json());
app.get('/api/v1/schools/:schoolId/workspace/inbox/stream', inboxStream);
app.use('/api/v1', (req, res, next) => {
  if (req.method !== 'GET') res.once('finish', () => { if (res.statusCode < 400) signalInbox((req as any).auth?.tenantId); });
  next();
});
app.use('/api/v1', apiRouter);

const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const port = (server.address() as any).port;
const base = `http://127.0.0.1:${port}/api/v1`;

async function req(path: string, expectedStatus: number, body?: unknown, token?: string, method?: string) {
  const res = await fetch(base + path, {
    method: method || (body === undefined ? 'GET' : 'POST'),
    headers: {
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { json = text; }
  assert.equal(res.status, expectedStatus, `${method || 'REQ'} ${path}: ${text}`);
  return json?.data ?? json;
}

try {
  const login = async (email: string) =>
    (await req('/auth/login', 200, { email, password: 'password123' })).token as string;

  const ownerToken = await login('ketua@yayasannusantara.org');
  const adminToken = await login('kepala.sd@yayasannusantara.org');
  const teacherToken = await login('guru.budi@yayasannusantara.org');
  const studentToken = await login('kenji@siswa.yayasannusantara.org');
  const otherTenantToken = await login('kepala@mandiriharapan.sch.id');

  const adminCtx = resolveAuthContext(adminToken)!;
  const studentCtx = resolveAuthContext(studentToken)!;
  const schoolId = adminCtx.schoolId!;
  const tenantId = adminCtx.tenantId;

  // 1. REAL-TIME SSE INBOX: auth, cross-tenant, Yayasan Admin tenant-wide access, live push, connection cap
  const unauthStream = await fetch(`${base}/schools/${schoolId}/workspace/inbox/stream`);
  assert.equal(unauthStream.status, 401, 'SSE must reject unauthenticated requests');

  const crossTenantStream = await fetch(`${base}/schools/${schoolId}/workspace/inbox/stream`, {
    headers: { Authorization: 'Bearer ' + otherTenantToken },
  });
  assert.equal(crossTenantStream.status, 403, 'SSE must reject cross-tenant access');

  const acYayasan = new AbortController();
  const yayasanStream = await fetch(`${base}/schools/${schoolId}/workspace/inbox/stream`, {
    headers: { Authorization: 'Bearer ' + ownerToken, Accept: 'text/event-stream' },
    signal: acYayasan.signal,
  });
  assert.equal(yayasanStream.status, 200, 'Yayasan Admin must be allowed to open school SSE stream');
  const reader = yayasanStream.body!.getReader();
  const decoder = new TextDecoder();
  const firstChunk = await reader.read();
  const firstFrame = decoder.decode(firstChunk.value);
  assert(firstFrame.includes('event: inbox') && firstFrame.includes('deliverySummary'), 'Initial SSE frame must include inbox and admin deliverySummary');

  // Trigger live SSE update by posting a new announcement
  const liveTitle = 'Pengumuman SSE Live ' + Date.now();
  await req(`/schools/${schoolId}/announcements`, 201, {
    title: liveTitle,
    content: 'Uji dorongan real-time ke inbox sekolah.',
    targetRole: 'ALL',
  }, adminToken);

  let gotLiveUpdate = false;
  for (let i = 0; i < 6; i++) {
    const next = await Promise.race([
      reader.read(),
      new Promise<{ done: boolean; value?: Uint8Array }>(r => setTimeout(() => r({ done: true }), 1500)),
    ]);
    if (next.value && decoder.decode(next.value).includes(liveTitle)) {
      gotLiveUpdate = true;
      break;
    }
    if (next.done) break;
  }
  assert(gotLiveUpdate, 'SSE stream must push live announcement update');
  await reader.cancel();
  acYayasan.abort();

  // Verify per-session SSE connection cap (max 3 concurrent, 4th returns 429)
  const controllers = [new AbortController(), new AbortController(), new AbortController()];
  const opened = await Promise.all(
    controllers.map(c =>
      fetch(`${base}/schools/${schoolId}/workspace/inbox/stream`, {
        headers: { Authorization: 'Bearer ' + studentToken },
        signal: c.signal,
      }),
    ),
  );
  assert(opened.every(r => r.status === 200), 'Up to 3 concurrent SSE connections per session allowed');
  const fourth = await fetch(`${base}/schools/${schoolId}/workspace/inbox/stream`, {
    headers: { Authorization: 'Bearer ' + studentToken },
  });
  assert.equal(fourth.status, 429, '4th concurrent SSE connection for same session must return 429');
  for (const r of opened) await r.body?.cancel().catch(() => {});
  controllers.forEach(c => c.abort());

  // 2. ACADEMIC CALENDAR: holiday conflict guard & sanitized ICS export
  const slot = db.timetableSlots.find(s => s.tenantId === tenantId && s.schoolId === schoolId)!;
  const dayNames = ['MINGGU', 'SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
  const slotDayIndex = dayNames.indexOf(slot.dayOfWeek);
  const targetDate = new Date('2026-10-05T12:00:00Z');
  while (targetDate.getUTCDay() !== slotDayIndex) targetDate.setUTCDate(targetDate.getUTCDate() + 1);
  const holidayDate = targetDate.toISOString().slice(0, 10);

  const holiday = await req(`/schools/${schoolId}/timetables/exceptions`, 201, {
    kind: 'HOLIDAY',
    date: holidayDate,
    title: 'Libur Nasional Uji',
  }, adminToken);
  await req(`/schools/${schoolId}/timetables/exceptions`, 409, {
    kind: 'CANCEL',
    date: holidayDate,
    title: 'Batal di hari libur',
    slotId: slot.id,
  }, adminToken);

  const icsRes = await fetch(`${base}/schools/${schoolId}/timetables/export.ics?from=${holidayDate}&to=${holidayDate}`, {
    headers: { Authorization: 'Bearer ' + adminToken },
  });
  assert.equal(icsRes.status, 200);
  const icsBody = await icsRes.text();
  assert(icsBody.includes('BEGIN:VCALENDAR') && icsBody.includes('Libur Nasional Uji (Libur)'), 'ICS export must include holiday');
  await req(`/schools/${schoolId}/timetables/exceptions/${holiday.id}`, 200, undefined, adminToken, 'DELETE');

  // 3. DATA TOOLS: RBAC denial for teacher/student + validated CSV import preview & commit
  await req(`/schools/${schoolId}/data-tools/catalog`, 403, undefined, teacherToken);
  await req(`/schools/${schoolId}/data-tools/catalog`, 403, undefined, studentToken);

  const previewBad = await req(`/schools/${schoolId}/data-tools/import/books`, 200, {
    confirm: false,
    rows: [
      { title: 'Buku Uji Valid', author: 'Penulis Uji', isbn: '978-999-8881', totalCopies: 3 },
      { title: '', author: 'Invalid', isbn: '1', totalCopies: 0 },
    ],
  }, adminToken);
  assert.equal(previewBad.validCount, 1);
  assert.equal(previewBad.errorCount, 1);

  await req(`/schools/${schoolId}/data-tools/import/books`, 409, {
    confirm: true,
    rows: [{ title: '', author: 'Invalid', isbn: '1', totalCopies: 0 }],
  }, adminToken);

  const uniqueIsbn = '978-999-' + String(Date.now()).slice(-6);
  const imported = await req(`/schools/${schoolId}/data-tools/import/books`, 201, {
    confirm: true,
    rows: [{ title: 'Ensiklopedia Sains', author: 'Tim Akademik', isbn: uniqueIsbn, totalCopies: 4 }],
  }, adminToken);
  assert.equal(imported.importedCount, 1);
  assert(db.books.some(b => b.isbn === uniqueIsbn && b.tenantId === tenantId), 'Imported book must persist in tenant scope');

  // 4. CBT FULL LIFECYCLE + CONCURRENCY + WORKER EXPIRY
  const student = db.students.find(s => s.tenantId === tenantId && s.schoolId === schoolId && s.userId === studentCtx.user.id)!;
  const q1 = db.questions.find(q => q.tenantId === tenantId && q.schoolId === schoolId)!;
  const freshExam = {
    id: 'exam_pr_' + Date.now(),
    tenantId,
    schoolId,
    classroomId: student.classroomId,
    subjectId: q1.subjectId,
    title: 'Ujian Kesiapan Produksi',
    token: 'PRD999',
    durationMinutes: 15,
    questionIds: [q1.id],
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  db.examPapers.push(freshExam);

  await req(`/schools/${schoolId}/cbt/exams/${freshExam.id}/start`, 401, { token: 'SALAH' }, studentToken);
  const started = await req(`/schools/${schoolId}/cbt/exams/${freshExam.id}/start`, 200, { token: 'PRD999' }, studentToken);
  assert.equal(started.isFinalized, false);
  const originalDeadline = started.deadlineAt;

  // Invalid answer index must be rejected
  await req(`/schools/${schoolId}/cbt/exams/${freshExam.id}/save`, 400, { answers: { [q1.id]: 999 } }, studentToken);

  // 20x parallel concurrent saves
  const parallelSaves = await Promise.all(
    Array.from({ length: 20 }, () =>
      req(`/schools/${schoolId}/cbt/exams/${freshExam.id}/save`, 200, { answers: { [q1.id]: q1.correctOptionIndex } }, studentToken),
    ),
  );
  assert(parallelSaves.every(s => s.answers[q1.id] === q1.correctOptionIndex));

  // Resume exam must keep original server deadline and saved answers
  const resumed = await req(`/schools/${schoolId}/cbt/exams/${freshExam.id}/start`, 200, { token: 'PRD999' }, studentToken);
  assert.equal(resumed.deadlineAt, originalDeadline, 'Resuming CBT must not reset server deadline');
  assert.equal(resumed.answers[q1.id], q1.correctOptionIndex);

  // Duplicate concurrent submissions must be idempotent
  const [sub1, sub2] = await Promise.all([
    req(`/schools/${schoolId}/cbt/exams/${freshExam.id}/submit`, 200, { answers: { [q1.id]: q1.correctOptionIndex } }, studentToken),
    req(`/schools/${schoolId}/cbt/exams/${freshExam.id}/submit`, 200, { answers: { [q1.id]: q1.correctOptionIndex } }, studentToken),
  ]);
  assert.equal(sub1.isFinalized, true);
  assert.equal(sub1.autoScore, 100);
  assert.equal(sub2.autoScore, 100);
  assert.equal(db.auditLogs.filter(a => a.action === 'CBT_EXAM_SUBMITTED' && a.resourceId === sub1.id).length, 1, 'Duplicate submit must emit exactly one audit log');

  // Background worker expiry finalization after student disconnect
  const expiredExam = { ...freshExam, id: 'exam_exp_' + Date.now(), token: 'EXP123', durationMinutes: 1 };
  db.examPapers.push(expiredExam);
  const expStart = await req(`/schools/${schoolId}/cbt/exams/${expiredExam.id}/start`, 200, { token: 'EXP123' }, studentToken);
  await req(`/schools/${schoolId}/cbt/exams/${expiredExam.id}/save`, 200, { answers: { [q1.id]: q1.correctOptionIndex } }, studentToken);
  const finalizedCount = finalizeExpiredExams(Date.parse(expStart.deadlineAt) + 5000);
  assert.equal(finalizedCount, 1);
  const finalizedAttempt = db.examAttempts.find(a => a.id === expStart.id)!;
  assert.equal(finalizedAttempt.isFinalized, true);
  assert.equal(finalizedAttempt.autoScore, 100);

  // 5. CANTEEN MIDTRANS SNAP LIFECYCLE, REPORT & STOCK CONTENTION CONCURRENCY
  const limitedItem = {
    id: 'item_race_' + Date.now(),
    tenantId,
    schoolId,
    name: 'Roti Bakar Terbatas',
    category: 'SNACK' as const,
    price: 5000,
    stock: 3,
    isAvailable: true,
  };
  db.canteenItems.push(limitedItem);

  // Switch temporarily to staging sandbox mode to verify Midtrans Snap checkout, webhook, expiry, refund, and concurrency
  const prevDemo = process.env.EDUMORA_DEMO_MODE;
  const prevProfile = process.env.EDUMORA_ENV_PROFILE;
  const prevEnabled = process.env.EDUMORA_CANTEEN_PAYMENT_ENABLED;
  const prevKey = process.env.MIDTRANS_SERVER_KEY;
  const prevEnv = process.env.MIDTRANS_ENV;

  process.env.EDUMORA_DEMO_MODE = 'false';
  process.env.EDUMORA_ENV_PROFILE = 'staging';
  process.env.EDUMORA_CANTEEN_PAYMENT_ENABLED = 'true';
  process.env.MIDTRANS_SERVER_KEY = 'SB-Mid-server-synthetic-test-key';
  process.env.MIDTRANS_ENV = 'sandbox';
  const tempSub = !db.subscriptions.some(s => s.tenantId === tenantId)
    ? { id: 'sub_pr_test', tenantId, plan: 'ENTERPRISE' as const, status: 'ACTIVE' as const, periodStart: new Date(Date.now() - 86400000).toISOString(), periodEnd: new Date(Date.now() + 30 * 86400000).toISOString(), createdAt: new Date().toISOString() }
    : null;
  if (tempSub) db.subscriptions.push(tempSub);

  try {
    // 20x parallel checkouts for the same student + distinct idempotency keys contending for stock=3
    const raceResponses = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        fetch(`${base}/schools/${schoolId}/canteen/checkout`, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + studentToken, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            studentId: student.id,
            idempotencyKey: `race-key-00000000000${i}`,
            items: [{ itemId: limitedItem.id, qty: 2 }],
          }),
        }).then(async r => ({ status: r.status, body: await r.json() })),
      ),
    );
    const accepted = raceResponses.filter(r => r.status === 202);
    assert.equal(accepted.length, 1, 'Exactly one pending checkout should succeed under 20x concurrency');
    assert.equal(limitedItem.stock, 1, 'Stock must decrement atomically from 3 to 1 without overselling');

    const order = db.canteenPayments.find(o => o.id === accepted[0].body.data.id)!;
    assert.equal(order.amount, 10000, 'Backend must calculate total authoritatively');

    // Verify Snap checkout creation validates provider origin
    const createdSnap = await createCanteenCheckout(order, async () =>
      new Response(JSON.stringify({ redirect_url: 'https://app.sandbox.midtrans.com/snap/v2/vtweb/test-token' }), { status: 201 }),
    );
    assert.equal(createdSnap, true);
    assert.equal(order.checkoutState, 'READY');

    // Webhook signature verification must reject bad signature with 403
    const badSig = '0'.repeat(128);
    await req('/payments/canteen/midtrans', 403, {
      order_id: order.id,
      status_code: '200',
      gross_amount: '10000.00',
      signature_key: badSig,
    });

    // Expiry restores stock & logs CANTEEN_PAYMENT_CANCELLED
    applyCanteenStatus(order, { order_id: order.id, gross_amount: '10000', currency: 'IDR', transaction_status: 'expire' });
    assert.equal(order.status, 'CANCELLED');
    assert.equal(limitedItem.stock, 3, 'Expired order must restore reserved stock');
    assert(db.auditLogs.some(a => a.action === 'CANTEEN_PAYMENT_CANCELLED' && a.resourceId === order.id));

    // Late settlement after cancellation triggers REVIEW & logs CANTEEN_PAYMENT_REVIEW
    applyCanteenStatus(order, { order_id: order.id, gross_amount: '10000', currency: 'IDR', transaction_status: 'settlement' });
    assert.equal(order.status, 'REVIEW', 'Late settlement after stock release must require manual review');
    assert(db.auditLogs.some(a => a.action === 'CANTEEN_PAYMENT_REVIEW' && a.resourceId === order.id));

    // Fresh order settled -> refunded -> REVIEW
    const paidResp = await req(`/schools/${schoolId}/canteen/checkout`, 202, {
      studentId: student.id,
      idempotencyKey: 'valid-settlement-key-123456',
      items: [{ itemId: limitedItem.id, qty: 1 }],
    }, studentToken);
    const paidOrder = db.canteenPayments.find(o => o.id === paidResp.id)!;
    applyCanteenStatus(paidOrder, { order_id: paidOrder.id, gross_amount: '5000', currency: 'IDR', transaction_status: 'settlement' });
    assert.equal(paidOrder.status, 'PAID');
    assert(db.auditLogs.some(a => a.action === 'CANTEEN_PAYMENT_PAID' && a.resourceId === paidOrder.id));

    // Canteen report endpoint returns accurate settled totals
    const report = await req(`/schools/${schoolId}/canteen/report`, 200, undefined, adminToken);
    assert(report.gateway.PAID.count >= 1);
    assert(report.gateway.REVIEW.count >= 1);
    assert.equal(report.gatewayEnabled, true);

    // Refund transitions PAID -> REVIEW
    applyCanteenStatus(paidOrder, { order_id: paidOrder.id, gross_amount: '5000', currency: 'IDR', transaction_status: 'refund' });
    assert.equal(paidOrder.status, 'REVIEW');
  } finally {
    process.env.EDUMORA_DEMO_MODE = prevDemo;
    if (prevProfile === undefined) delete process.env.EDUMORA_ENV_PROFILE; else process.env.EDUMORA_ENV_PROFILE = prevProfile;
    if (prevEnabled === undefined) delete process.env.EDUMORA_CANTEEN_PAYMENT_ENABLED; else process.env.EDUMORA_CANTEEN_PAYMENT_ENABLED = prevEnabled;
    if (prevKey === undefined) delete process.env.MIDTRANS_SERVER_KEY; else process.env.MIDTRANS_SERVER_KEY = prevKey;
    if (prevEnv === undefined) delete process.env.MIDTRANS_ENV; else process.env.MIDTRANS_ENV = prevEnv;
  }

  console.log('PASS production-readiness: SSE tenant/Yayasan/cap, calendar ICS/holiday guard, data-tools import/RBAC, CBT concurrency/worker, canteen Midtrans Snap/stock race/audit/report.');
} finally {
  server.close();
  await once(server, 'close');
}

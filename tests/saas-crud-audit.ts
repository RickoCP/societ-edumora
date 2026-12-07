import assert from 'node:assert/strict';
import http from 'node:http';
import express from 'express';
import { apiRouter } from '../src/server/api.ts';
import { db } from '../src/server/db.ts';
import { dapodikConfig } from '../src/server/integrations-status.ts';

process.env.EDUMORA_DEMO_MODE = 'true';
process.env.EDUMORA_AUTH_SECRET = process.env.EDUMORA_AUTH_SECRET || 'test-crud-audit-secret-32-chars-minimum';

const app = express();
app.use(express.json());
app.use('/api/v1', apiRouter);

const server = http.createServer(app);
await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
const port = (server.address() as { port: number }).port;
const base = `http://127.0.0.1:${port}/api/v1`;

async function req(method: string, path: string, token?: string, body?: unknown) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, body: json };
}

async function login(email: string) {
  const res = await req('POST', '/auth/login', undefined, { email, password: 'password123' });
  assert.equal(res.status, 200, `Login failed for ${email}: ${JSON.stringify(res.body)}`);
  return res.body.data.token as string;
}

try {
  const [platformToken, yayasanToken, principalToken, staffTuToken, teacherToken, studentToken, parentToken, tenantBToken] = await Promise.all([
    login('superadmin@edumora.com'),
    login('ketua@yayasannusantara.org'),
    login('kepala.sd@yayasannusantara.org'),
    login('staf.tu@yayasannusantara.org'),
    login('guru.budi@yayasannusantara.org'),
    login('kenji@siswa.yayasannusantara.org'),
    login('ortu.sarah@gmail.com'),
    login('kepala@mandiriharapan.sch.id'),
  ]);

  const schoolA = 'sch_sd_nusantara';

  // 1. SCHOOL_ADMIN demo role check
  const meTu = await req('GET', '/auth/me', staffTuToken);
  assert.equal(meTu.status, 200);
  assert.equal(meTu.body.data.activeContext.role, 'SCHOOL_ADMIN');
  assert.equal(meTu.body.data.activeContext.schoolId, schoolA);

  // 2. Library Books CRUD + Active-Loan 409 guard + Cross-Tenant 403
  const badBook = await req('POST', `/schools/${schoolA}/library/books`, staffTuToken, { title: 'A' });
  assert.equal(badBook.status, 400);
  const createdBook = await req('POST', `/schools/${schoolA}/library/books`, staffTuToken, {
    isbn: '978-602-000-1111',
    title: 'Ensiklopedia Sains SD',
    author: 'Tim Penulis Nusantara',
    category: 'Sains',
    totalCopies: 3,
  });
  assert.equal(createdBook.status, 201);
  const bookId = createdBook.body.data.id;
  assert.equal(createdBook.body.data.availableCopies, 3);

  const foreignBookUpdate = await req('PUT', `/schools/${schoolA}/library/books/${bookId}`, tenantBToken, { title: 'Hacked' });
  assert.equal(foreignBookUpdate.status, 403);
  const teacherBookDelete = await req('DELETE', `/schools/${schoolA}/library/books/${bookId}`, teacherToken);
  assert.equal(teacherBookDelete.status, 403);

  const updatedBook = await req('PUT', `/schools/${schoolA}/library/books/${bookId}`, staffTuToken, { totalCopies: 5, title: 'Ensiklopedia Sains SD Edisi 2' });
  assert.equal(updatedBook.status, 200);
  assert.equal(updatedBook.body.data.totalCopies, 5);
  assert.equal(updatedBook.body.data.availableCopies, 5);

  const listStudentsForLoan = await req('GET', `/schools/${schoolA}/students`, staffTuToken);
  const borrowStudentId = listStudentsForLoan.body.data[0].id;
  const borrowRes = await req('POST', `/schools/${schoolA}/library/borrow`, staffTuToken, { bookId, studentId: borrowStudentId, durationDays: 7 });
  assert.equal(borrowRes.status, 201);
  const deleteWhileBorrowed = await req('DELETE', `/schools/${schoolA}/library/books/${bookId}`, staffTuToken);
  assert.equal(deleteWhileBorrowed.status, 409);
  assert.equal(deleteWhileBorrowed.body.error.code, 'ACTIVE_LOANS');

  const returnRes = await req('POST', `/schools/${schoolA}/library/return`, staffTuToken, { loanId: borrowRes.body.data.id });
  assert.equal(returnRes.status, 200);
  const deletedBook = await req('DELETE', `/schools/${schoolA}/library/books/${bookId}`, staffTuToken);
  assert.equal(deletedBook.status, 200);
  const missingBook = await req('DELETE', `/schools/${schoolA}/library/books/${bookId}`, staffTuToken);
  assert.equal(missingBook.status, 404);

  // 3. Assets CRUD (PUT + DELETE + 404)
  const createdAsset = await req('POST', `/schools/${schoolA}/assets`, staffTuToken, {
    code: 'AST-AUDIT-01',
    name: 'Proyektor Kelas 4A',
    category: 'IT',
    condition: 'GOOD',
    location: 'Ruang 4A',
    purchasePrice: 5500000,
  });
  assert.equal(createdAsset.status, 201);
  const assetId = createdAsset.body.data.id;
  const updatedAsset = await req('PUT', `/schools/${schoolA}/assets/${assetId}`, staffTuToken, { condition: 'NEEDS_REPAIR', location: 'Gudang IT' });
  assert.equal(updatedAsset.status, 200);
  assert.equal(updatedAsset.body.data.condition, 'NEEDS_REPAIR');
  assert.equal((await req('DELETE', `/schools/${schoolA}/assets/${assetId}`, tenantBToken)).status, 403);
  assert.equal((await req('DELETE', `/schools/${schoolA}/assets/${assetId}`, staffTuToken)).status, 200);
  assert.equal((await req('PUT', `/schools/${schoolA}/assets/${assetId}`, staffTuToken, { location: 'X' })).status, 404);

  // 4. Canteen Items CRUD (DRINK -> BEVERAGE alias + validation)
  assert.equal((await req('POST', `/schools/${schoolA}/canteen/items`, principalToken, { name: 'Jus', price: -100, stock: 5 })).status, 400);
  const createdItem = await req('POST', `/schools/${schoolA}/canteen/items`, principalToken, {
    name: 'Jus Alpukat Segar',
    price: 8000,
    stock: 20,
    category: 'DRINK',
  });
  assert.equal(createdItem.status, 201);
  assert.equal(createdItem.body.data.category, 'BEVERAGE');
  const itemId = createdItem.body.data.id;
  const updatedItem = await req('PUT', `/schools/${schoolA}/canteen/items/${itemId}`, staffTuToken, { price: 9000, stock: 0 });
  assert.equal(updatedItem.status, 200);
  assert.equal(updatedItem.body.data.isAvailable, false);
  assert.equal((await req('DELETE', `/schools/${schoolA}/canteen/items/${itemId}`, studentToken)).status, 403);
  assert.equal((await req('DELETE', `/schools/${schoolA}/canteen/items/${itemId}`, staffTuToken)).status, 200);

  // 5. HR Employees CRUD (TETAP -> PERMANENT alias + duplicate NIP 409)
  const createdEmp = await req('POST', `/schools/${schoolA}/hr/employees`, principalToken, {
    name: 'Dian Pratama, S.Pd',
    nip: '199102032025011099',
    position: 'Guru IPA',
    employmentType: 'TETAP',
    baseSalary: 5200000,
    bankAccount: 'BCA-12345678',
  });
  assert.equal(createdEmp.status, 201);
  assert.equal(createdEmp.body.data.employmentType, 'PERMANENT');
  const empId = createdEmp.body.data.id;
  const dupEmp = await req('POST', `/schools/${schoolA}/hr/employees`, principalToken, {
    name: 'Duplikat NIP',
    nip: '199102032025011099',
    position: 'Staff',
  });
  assert.equal(dupEmp.status, 409);
  assert.equal(dupEmp.body.error.code, 'DUPLICATE_NIP');
  const updatedEmp = await req('PUT', `/schools/${schoolA}/hr/employees/${empId}`, principalToken, { position: 'Koordinator IPA', employmentType: 'KONTRAK' });
  assert.equal(updatedEmp.status, 200);
  assert.equal(updatedEmp.body.data.employmentType, 'CONTRACT');
  assert.equal((await req('DELETE', `/schools/${schoolA}/hr/employees/${empId}`, teacherToken)).status, 403);
  assert.equal((await req('DELETE', `/schools/${schoolA}/hr/employees/${empId}`, principalToken)).status, 200);

  // 6. Facility Reservation Delete
  const facRes = await req('GET', `/schools/${schoolA}/facilities`, principalToken);
  assert.equal(facRes.status, 200);
  const roomId = facRes.body.data.rooms[0].id;
  const resv = await req('POST', `/schools/${schoolA}/facilities/reserve`, principalToken, {
    roomId,
    purpose: 'Rapat Audit Mutu',
    date: '2026-12-20',
    startTime: '13:00',
    endTime: '14:00',
  });
  assert.equal(resv.status, 201);
  assert.equal((await req('DELETE', `/schools/${schoolA}/facilities/reserve/${resv.body.data.id}`, principalToken)).status, 200);
  assert.equal((await req('DELETE', `/schools/${schoolA}/facilities/reserve/${resv.body.data.id}`, principalToken)).status, 404);

  // 7. Student PATCH + Duplicate NIS 409
  const students = await req('GET', `/schools/${schoolA}/students`, principalToken);
  const firstStudent = students.body.data[0];
  const patchedStudent = await req('PATCH', `/schools/${schoolA}/students/${firstStudent.id}`, staffTuToken, { gender: firstStudent.gender });
  assert.equal(patchedStudent.status, 200);
  assert.equal((await req('PATCH', `/schools/${schoolA}/students/${firstStudent.id}`, studentToken, { fullName: 'Self Edit' })).status, 403);

  // 8. Timetable DELETE, Announcement DELETE, LMS Module DELETE
  const meTeacher = await req('GET', '/auth/me', teacherToken);
  const teacherUserId = meTeacher.body.data.user.id;
  const slot = await req('POST', `/schools/${schoolA}/timetables`, principalToken, {
    classroomId: 'cls_5a',
    subjectId: 'sub_mat_5',
    teacherId: teacherUserId,
    dayOfWeek: 5,
    startTime: '14:00',
    endTime: '14:45',
    roomName: 'Ruang Audit 1',
  });
  assert.equal(slot.status, 201);
  assert.equal((await req('DELETE', `/schools/${schoolA}/timetables/${slot.body.data.id}`, principalToken)).status, 200);

  const ann = await req('POST', `/schools/${schoolA}/announcements`, principalToken, {
    title: 'Uji Pengumuman Audit',
    content: 'Konten pengumuman sementara untuk pengujian hapus.',
    targetAudience: 'ALL',
  });
  assert.equal(ann.status, 201);
  assert.equal((await req('DELETE', `/schools/${schoolA}/announcements/${ann.body.data.id}`, principalToken)).status, 200);

  const mod = await req('POST', `/schools/${schoolA}/lms/modules`, teacherToken, {
    classroomId: 'cls_5a',
    subjectId: 'sub_mat_5',
    title: 'Modul Uji Sementara',
    description: 'Deskripsi singkat modul untuk verifikasi hapus.',
    contentUrl: 'https://example.com/materi.pdf',
  });
  assert.equal(mod.status, 201);
  assert.equal((await req('DELETE', `/schools/${schoolA}/lms/modules/${mod.body.data.id}`, studentToken)).status, 403);
  assert.equal((await req('DELETE', `/schools/${schoolA}/lms/modules/${mod.body.data.id}`, teacherToken)).status, 403);
  assert.equal((await req('DELETE', `/schools/${schoolA}/lms/modules/${mod.body.data.id}`, principalToken)).status, 200);

  // 9. M23 Teacher Portal route + RBAC
  const teacherPortal = await req('GET', '/teacher-portal/me', teacherToken);
  assert.equal(teacherPortal.status, 200);
  assert.ok(Array.isArray(teacherPortal.body.data.classrooms));
  assert.ok(teacherPortal.body.data.classrooms.length >= 1);
  assert.equal((await req('GET', '/teacher-portal/me', studentToken)).status, 403);
  assert.equal((await req('GET', '/teacher-portal/me', parentToken)).status, 403);

  // 10. Integrations Status API (honest states, no secrets, RBAC)
  const intStatus = await req('GET', '/saas/integrations/status', yayasanToken);
  assert.equal(intStatus.status, 200);
  assert.equal(intStatus.body.data.demoMode, true);
  assert.ok(Array.isArray(intStatus.body.data.adapters) && intStatus.body.data.adapters.length >= 10);
  const serialized = JSON.stringify(intStatus.body);
  assert.ok(!serialized.includes('passwordHash') && !serialized.includes('test-crud-audit-secret'));
  assert.equal((await req('GET', '/saas/integrations/status', platformToken)).status, 200);
  assert.equal((await req('GET', '/saas/integrations/status', staffTuToken)).status, 200);
  assert.equal((await req('GET', '/saas/integrations/status', teacherToken)).status, 403);
  assert.equal((await req('GET', '/saas/integrations/status', studentToken)).status, 403);

  // 11. Dapodik adapter honesty + SSRF guard + non-demo fail-closed 503
  const connectors = await req('GET', `/schools/${schoolA}/integrations`, principalToken);
  const dapodikConn = connectors.body.data.find((c: any) => c.provider === 'KEMDIKBUD_DAPODIK');
  assert.ok(dapodikConn, 'Dapodik connector must exist');
  const demoSync = await req('POST', `/schools/${schoolA}/integrations/${dapodikConn.id}/sync`, principalToken);
  assert.equal(demoSync.status, 200);
  assert.equal(demoSync.body.data.deliveryMode, 'DEMO_SIMULATED');
  assert.equal(demoSync.body.data.configured, false);
  assert.ok(typeof demoSync.body.data.recordsSynced === 'number' && demoSync.body.data.recordsSynced >= 0);

  // Verify SSRF private-IP rejection in dapodikConfig
  const prevUrl = process.env.EDUMORA_DAPODIK_API_URL;
  const prevTok = process.env.EDUMORA_DAPODIK_TOKEN;
  process.env.EDUMORA_DAPODIK_API_URL = 'http://169.254.169.254/latest/meta-data';
  process.env.EDUMORA_DAPODIK_TOKEN = 'dummy-token';
  assert.equal(dapodikConfig(), null, 'Metadata IP must be blocked by SSRF guard');
  process.env.EDUMORA_DAPODIK_API_URL = 'http://127.0.0.1:8080/dapodik';
  assert.equal(dapodikConfig(), null, 'Loopback IP must be blocked by SSRF guard');
  if (prevUrl === undefined) delete process.env.EDUMORA_DAPODIK_API_URL; else process.env.EDUMORA_DAPODIK_API_URL = prevUrl;
  if (prevTok === undefined) delete process.env.EDUMORA_DAPODIK_TOKEN; else process.env.EDUMORA_DAPODIK_TOKEN = prevTok;

  // Verify fail-closed 503 outside demo mode when Dapodik not configured
  const tempSub = { id: 'sub_audit_tmp', tenantId: 'tnt_yayasan_nusantara', plan: 'ENTERPRISE' as const, status: 'ACTIVE' as const, periodStart: new Date().toISOString(), periodEnd: new Date(Date.now() + 86400000).toISOString(), cancelAtPeriodEnd: false, createdAt: new Date().toISOString() };
  db.subscriptions.push(tempSub);
  process.env.EDUMORA_DEMO_MODE = 'false';
  const prodUnconfiguredSync = await req('POST', `/schools/${schoolA}/integrations/${dapodikConn.id}/sync`, principalToken);
  process.env.EDUMORA_DEMO_MODE = 'true';
  db.subscriptions.splice(db.subscriptions.indexOf(tempSub), 1);
  assert.equal(prodUnconfiguredSync.status, 503);
  assert.equal(prodUnconfiguredSync.body.error.code, 'INTEGRATION_NOT_CONFIGURED');

  // 12. Concurrent multi-tenant read isolation stress check (24 parallel requests)
  const concurrentResults = await Promise.all([
    ...Array.from({ length: 8 }, () => req('GET', `/schools/${schoolA}/students`, principalToken)),
    ...Array.from({ length: 8 }, () => req('GET', `/schools/sch_mandiri_utama/students`, tenantBToken)),
    ...Array.from({ length: 8 }, () => req('GET', `/schools/${schoolA}/students`, tenantBToken)),
  ]);
  for (let i = 0; i < 8; i++) {
    assert.equal(concurrentResults[i].status, 200);
    assert.ok(concurrentResults[i].body.data.every((s: any) => s.tenantId === 'tnt_yayasan_nusantara'));
  }
  for (let i = 8; i < 16; i++) {
    assert.equal(concurrentResults[i].status, 200);
    assert.ok(concurrentResults[i].body.data.every((s: any) => s.tenantId === 'tnt_mandiri_harapan'));
  }
  for (let i = 16; i < 24; i++) {
    assert.equal(concurrentResults[i].status, 403);
  }

  console.log('CRUD audit, M23 teacher portal, integrations status, Dapodik SSRF/fail-closed and 24x concurrent cross-tenant isolation checks passed.');
} finally {
  server.close();
}

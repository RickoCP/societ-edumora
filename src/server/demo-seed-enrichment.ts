import crypto from 'node:crypto';
import type { RelationalDatabase } from './db.ts';
import { seedDemoMediaBlob } from './media.ts';
import { enrichMoveDemoData } from './demo-move-seed.ts';

function isoDay(offsetDays: number): string {
  return new Date(Date.now() + offsetDays * 86400000).toISOString().slice(0, 10);
}

function isoAt(offsetDays: number, hourUtc = 2, minuteUtc = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  d.setUTCHours(hourUtc, minuteUtc, 0, 0);
  return d.toISOString();
}

/**
 * Returns an ISO timestamp guaranteed to stay inside the current UTC month
 * so EventsPanel (which defaults to the current YYYY-MM) always displays seeded events.
 */
function currentMonthIso(dayOfMonth: number, hourUtc: number, minuteUtc = 0): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const clampedDay = Math.max(1, Math.min(lastDay, dayOfMonth));
  return new Date(Date.UTC(year, month, clampedDay, hourUtc, minuteUtc, 0, 0)).toISOString();
}

/**
 * Finds the next calendar date matching a specific Indonesian weekday (0=Sun..6=Sat)
 * starting from today + minOffsetDays.
 */
function upcomingWeekdayDate(targetUtcDay: number, minOffsetDays = 1): string {
  for (let offset = minOffsetDays; offset < minOffsetDays + 14; offset++) {
    const d = new Date(Date.now() + offset * 86400000);
    if (d.getUTCDay() === targetUtcDay) {
      return d.toISOString().slice(0, 10);
    }
  }
  return isoDay(minOffsetDays);
}

function makeMinimalPdf(title: string, bodyLine: string): Buffer {
  const safeTitle = title.replace(/[()\\]/g, '');
  const safeBody = bodyLine.replace(/[()\\]/g, '');
  const content = `BT /F1 14 Tf 50 750 Td (${safeTitle}) Tj 0 -24 Td /F1 10 Tf (${safeBody}) Tj ET`;
  const pdf = [
    '%PDF-1.4',
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${Buffer.byteLength(content, 'utf8')} >> stream\n${content}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    'trailer << /Root 1 0 R >>',
    '%%EOF\n',
  ].join('\n');
  return Buffer.from(pdf, 'utf8');
}

// Valid 1x1 indigo PNG binary
const DEMO_PNG_BUFFER = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

/**
 * Enriches the isolated demo database so EVERY module, tab, role, and school
 * has rich, realistic, interconnected synthetic data with zero empty states.
 * Preserves all existing baseline IDs and test invariants.
 */
export function enrichDemoDatabase(db: RelationalDatabase): void {
  const now = new Date().toISOString();
  const currentMonth = now.slice(0, 7);
  const prevMonthDate = new Date();
  prevMonthDate.setUTCMonth(prevMonthDate.getUTCMonth() - 1);
  const prevMonth = prevMonthDate.toISOString().slice(0, 7);
  const passHash = db.users[0]?.passwordHash || db.hashPassword('password123');

  const tenantA = 'tnt_yayasan_nusantara';
  const tenantB = 'tnt_mandiri_harapan';
  const sdId = 'sch_sd_nusantara';
  const smpId = 'sch_smp_nusantara';
  const smaId = 'sch_sma_nusantara';
  const mandiriId = 'sch_mandiri_utama';

  // Mark modules accurately as VERIFIED / FOUNDATION_ACTIVE in demo registry
  for (const mod of db.modules) {
    mod.status = ['M01', 'M02', 'M03', 'M04', 'M46'].includes(mod.code) ? 'FOUNDATION_ACTIVE' : 'VERIFIED';
  }

  // Ensure baseline users have emailVerifiedAt populated for realistic profiles
  for (const u of db.users) {
    if (!u.emailVerifiedAt) u.emailVerifiedAt = now;
  }

  // ---------------------------------------------------------------------------
  // 1. Additional Staff, Teachers, Principals & School Role Users
  // ---------------------------------------------------------------------------
  const extraUsers = [
    { id: 'usr_teacher_siti', email: 'guru.siti@yayasannusantara.org', name: 'Siti Rahmawati, S.Pd.', phone: '081211002201' },
    { id: 'usr_teacher_ahmad', email: 'guru.ahmad@yayasannusantara.org', name: 'Ahmad Fauzi, M.Pd.', phone: '081211002202' },
    { id: 'usr_librarian_dewi', email: 'pustaka.dewi@yayasannusantara.org', name: 'Dewi Kartika, S.I.Pust.', phone: '081211002203' },
    { id: 'usr_canteen_joko', email: 'kantin.joko@yayasannusantara.org', name: 'Joko Santoso', phone: '081211002204' },
    { id: 'usr_finance_maya', email: 'keuangan.maya@yayasannusantara.org', name: 'Maya Puspita, S.Ak.', phone: '081211002205' },
    { id: 'usr_counselor_sd', email: 'bk.anita@yayasannusantara.org', name: 'Anita Wijaya, M.Psi.', phone: '081211002206' },
    { id: 'usr_smp_principal', email: 'kepala.smp@yayasannusantara.org', name: 'Drs. H. Suryadi, M.Pd.', phone: '081211002207' },
    { id: 'usr_smp_teacher', email: 'guru.smp@yayasannusantara.org', name: 'Novi Anggraini, S.Pd.', phone: '081211002208' },
    { id: 'usr_sma_principal', email: 'kepala.sma@yayasannusantara.org', name: 'Dr. Ratna Dewi, M.Si.', phone: '081211002209' },
    { id: 'usr_sma_teacher', email: 'guru.sma@yayasannusantara.org', name: 'Fajar Nugroho, M.Si.', phone: '081211002210' },
    { id: 'usr_mandiri_teacher', email: 'guru@mandiriharapan.sch.id', name: 'Dedi Kurniawan, S.Pd.', phone: '081322003301' },
    { id: 'usr_mandiri_admin', email: 'yayasan@mandiriharapan.sch.id', name: 'Ir. Bagus Prasetyo', phone: '081322003302' },
    { id: 'usr_parent_nadia', email: 'ortu.nadia@gmail.com', name: 'Hendra Gunawan', phone: '081288990011' },
    { id: 'usr_parent_bagas', email: 'ortu.bagas@gmail.com', name: 'Lestari Handayani', phone: '081288990022' },
  ];
  for (const u of extraUsers) {
    if (!db.users.some(existing => existing.id === u.id)) {
      db.users.push({ ...u, passwordHash: passHash, emailVerifiedAt: now, isActive: true, createdAt: now });
    }
  }

  const extraMemberships = [
    { id: 'mem_9', userId: 'usr_teacher_siti', tenantId: tenantA, schoolId: sdId, role: 'HOMEROOM_TEACHER' },
    { id: 'mem_10', userId: 'usr_teacher_ahmad', tenantId: tenantA, schoolId: sdId, role: 'HOMEROOM_TEACHER' },
    { id: 'mem_11', userId: 'usr_librarian_dewi', tenantId: tenantA, schoolId: sdId, role: 'LIBRARIAN' },
    { id: 'mem_12', userId: 'usr_canteen_joko', tenantId: tenantA, schoolId: sdId, role: 'CANTEEN_OPERATOR' },
    { id: 'mem_13', userId: 'usr_finance_maya', tenantId: tenantA, schoolId: sdId, role: 'FINANCE_OFFICER' },
    { id: 'mem_14', userId: 'usr_counselor_sd', tenantId: tenantA, schoolId: sdId, role: 'TEACHER' },
    { id: 'mem_15', userId: 'usr_smp_principal', tenantId: tenantA, schoolId: smpId, role: 'SCHOOL_PRINCIPAL' },
    { id: 'mem_16', userId: 'usr_smp_teacher', tenantId: tenantA, schoolId: smpId, role: 'HOMEROOM_TEACHER' },
    { id: 'mem_17', userId: 'usr_sma_principal', tenantId: tenantA, schoolId: smaId, role: 'SCHOOL_PRINCIPAL' },
    { id: 'mem_18', userId: 'usr_sma_teacher', tenantId: tenantA, schoolId: smaId, role: 'HOMEROOM_TEACHER' },
    { id: 'mem_19', userId: 'usr_mandiri_teacher', tenantId: tenantB, schoolId: mandiriId, role: 'HOMEROOM_TEACHER' },
    { id: 'mem_20', userId: 'usr_mandiri_admin', tenantId: tenantB, schoolId: null, role: 'YAYASAN_ADMIN' },
    { id: 'mem_21', userId: 'usr_parent_nadia', tenantId: tenantA, schoolId: sdId, role: 'PARENT_GUARDIAN' },
    { id: 'mem_22', userId: 'usr_parent_bagas', tenantId: tenantA, schoolId: sdId, role: 'PARENT_GUARDIAN' },
  ];
  for (const m of extraMemberships) {
    db.memberships.push({ ...m, status: 'ACTIVE', createdAt: now });
  }

  // ---------------------------------------------------------------------------
  // 2. SaaS Platform, Subscriptions, Billing, Add-ons, AI Usage, Support & Governance
  // ---------------------------------------------------------------------------
  db.subscriptions.push(
    {
      id: 'sub_nusantara_001',
      tenantId: tenantA,
      plan: 'ENTERPRISE',
      status: 'ACTIVE',
      periodEnd: isoAt(180, 0, 0),
      createdAt: isoAt(-185, 0, 0),
    },
    {
      id: 'sub_mandiri_001',
      tenantId: tenantB,
      plan: 'PRO',
      status: 'ACTIVE',
      periodEnd: isoAt(90, 0, 0),
      createdAt: isoAt(-60, 0, 0),
    }
  );

  // Paid historical invoices only (keep zero PENDING so billing checkout tests work cleanly)
  db.saasInvoices.push(
    {
      id: 'edumora_inv_2026_01',
      tenantId: tenantA,
      plan: 'ENTERPRISE',
      amount: 14990000,
      status: 'PAID',
      createdAt: isoAt(-120, 3, 0),
      paidAt: isoAt(-119, 4, 15),
      providerStatus: 'settlement',
      billingCycle: 'ANNUAL',
      durationDays: 365,
      planVersion: 1,
      checkoutState: 'READY',
      lastReconciledAt: isoAt(-119, 4, 20),
      appliedPeriodStart: isoAt(-119, 0, 0),
      appliedPeriodEnd: isoAt(246, 0, 0),
    },
    {
      id: 'edumora_inv_2026_02',
      tenantId: tenantA,
      plan: 'ENTERPRISE',
      amount: 750000,
      status: 'PAID',
      createdAt: isoAt(-25, 2, 0),
      paidAt: isoAt(-25, 2, 30),
      providerStatus: 'settlement',
      checkoutState: 'READY',
      lastReconciledAt: isoAt(-25, 2, 35),
      addonKind: 'AI_REQUESTS',
      addonQuantity: 500,
      addonDays: 30,
    },
    {
      id: 'edumora_inv_mnd_2026_01',
      tenantId: tenantB,
      plan: 'PRO',
      amount: 699000,
      status: 'PAID',
      createdAt: isoAt(-32, 3, 0),
      paidAt: isoAt(-32, 3, 45),
      providerStatus: 'settlement',
      billingCycle: 'MONTHLY',
      durationDays: 30,
      planVersion: 1,
      checkoutState: 'READY',
      lastReconciledAt: isoAt(-32, 4, 0),
      appliedPeriodStart: isoAt(-32, 0, 0),
      appliedPeriodEnd: isoAt(-2, 0, 0),
    },
    {
      id: 'edumora_inv_mnd_2026_02',
      tenantId: tenantB,
      plan: 'PRO',
      amount: 699000,
      status: 'PAID',
      createdAt: isoAt(-5, 3, 0),
      paidAt: isoAt(-5, 3, 20),
      providerStatus: 'settlement',
      billingCycle: 'MONTHLY',
      durationDays: 30,
      planVersion: 1,
      checkoutState: 'READY',
      lastReconciledAt: isoAt(-5, 3, 25),
      appliedPeriodStart: isoAt(-2, 0, 0),
      appliedPeriodEnd: isoAt(28, 0, 0),
    }
  );

  db.tenantAddons.push(
    {
      id: 'addon_nusantara_ai',
      tenantId: tenantA,
      kind: 'AI_REQUESTS',
      quantity: 500,
      reference: 'contract:nusantara-ai-boost-2026',
      createdAt: isoAt(-25, 2, 30),
      expiresAt: isoAt(155, 0, 0),
    },
    {
      id: 'addon_nusantara_students',
      tenantId: tenantA,
      kind: 'STUDENTS',
      quantity: 1000,
      reference: 'contract:nusantara-growth-2026',
      createdAt: isoAt(-45, 2, 0),
      expiresAt: isoAt(180, 0, 0),
    },
    {
      id: 'addon_mandiri_ai',
      tenantId: tenantB,
      kind: 'AI_REQUESTS',
      quantity: 200,
      reference: 'contract:mandiri-ai-starter-2026',
      createdAt: isoAt(-12, 2, 0),
      expiresAt: isoAt(90, 0, 0),
    }
  );

  db.saasUsage.push(
    { tenantId: tenantA, month: currentMonth, ai: 48 },
    { tenantId: tenantA, month: prevMonth, ai: 134 },
    { tenantId: tenantB, month: currentMonth, ai: 19 },
    { tenantId: tenantB, month: prevMonth, ai: 41 }
  );

  // Current-month Tenant A entries use DEMO (0 tokens) so saas-addons-media-usage token math stays exact;
  // previous month & Tenant B include full measured token & cost telemetry.
  db.aiUsageEntries.push(
    { id: 'aiu_001', tenantId: tenantA, month: currentMonth, model: 'gemini-2.5-flash-demo', status: 'DEMO', inputTokens: 0, outputTokens: 0, totalTokens: 0, usageKnown: false, createdAt: isoAt(-4, 3, 10) },
    { id: 'aiu_002', tenantId: tenantA, month: currentMonth, model: 'gemini-2.5-flash-demo', status: 'DEMO', inputTokens: 0, outputTokens: 0, totalTokens: 0, usageKnown: false, createdAt: isoAt(-3, 5, 20) },
    { id: 'aiu_003', tenantId: tenantA, month: currentMonth, model: 'gemini-2.5-flash-demo', status: 'DEMO', inputTokens: 0, outputTokens: 0, totalTokens: 0, usageKnown: false, createdAt: isoAt(-2, 4, 15) },
    { id: 'aiu_004', tenantId: tenantA, month: currentMonth, model: 'gemini-2.5-flash-demo', status: 'DEMO', inputTokens: 0, outputTokens: 0, totalTokens: 0, usageKnown: false, createdAt: isoAt(-1, 6, 40) },
    { id: 'aiu_prev_001', tenantId: tenantA, month: prevMonth, model: 'gemini-2.5-flash', status: 'SUCCESS', inputTokens: 4200, outputTokens: 1850, totalTokens: 6050, usageKnown: true, estimatedCostMicros: 3910, currency: 'USD', createdAt: isoAt(-38, 3, 0) },
    { id: 'aiu_prev_002', tenantId: tenantA, month: prevMonth, model: 'gemini-2.5-flash', status: 'SUCCESS', inputTokens: 3100, outputTokens: 1420, totalTokens: 4520, usageKnown: true, estimatedCostMicros: 2940, currency: 'USD', createdAt: isoAt(-35, 5, 0) },
    { id: 'aiu_mnd_001', tenantId: tenantB, month: currentMonth, model: 'gemini-2.5-flash', status: 'SUCCESS', inputTokens: 1850, outputTokens: 920, totalTokens: 2770, usageKnown: true, estimatedCostMicros: 1940, currency: 'USD', createdAt: isoAt(-3, 2, 0) },
    { id: 'aiu_mnd_002', tenantId: tenantB, month: currentMonth, model: 'gemini-2.5-flash', status: 'SUCCESS', inputTokens: 2140, outputTokens: 1180, totalTokens: 3320, usageKnown: true, estimatedCostMicros: 2430, currency: 'USD', createdAt: isoAt(-1, 4, 0) }
  );

  db.saasSettings.push(
    {
      tenantId: tenantA,
      displayName: 'Yayasan Pendidikan Nusantara',
      primaryColor: '#1e1b4b',
      logoUrl: '',
      customDomain: 'sd.yayasannusantara.sch.id',
    },
    {
      tenantId: tenantB,
      displayName: 'Sekolah Mandiri Harapan',
      primaryColor: '#0f766e',
      logoUrl: '',
      customDomain: 'mandiriharapan.sch.id',
    }
  );

  db.supportTickets.push(
    {
      id: 'tkt_001',
      tenantId: tenantA,
      userId: 'usr_sd_principal',
      subject: 'Aktivasi Integrasi Sinkronisasi Dapodik Semester Ganjil',
      message: 'Mohon bantuan pengecekan mapping rombongan belajar Kelas 5-B dan 6-A untuk penarikan data Dapodik otomatis.',
      status: 'OPEN',
      createdAt: isoAt(-3, 3, 30),
    },
    {
      id: 'tkt_002',
      tenantId: tenantA,
      userId: 'usr_yayasan_admin',
      subject: 'Permintaan Penambahan Kuota Siswa Unit SMP & SMA',
      message: 'Menjelang pembukaan PPDB Gelombang 2, mohon konfirmasi aktivasi add-on kuota +1.000 siswa untuk Yayasan Pendidikan Nusantara.',
      status: 'RESOLVED',
      createdAt: isoAt(-14, 2, 0),
    },
    {
      id: 'tkt_003',
      tenantId: tenantA,
      userId: 'usr_sd_staff_tu',
      subject: 'Format Ekspor CSV Rapor Digital & Tagihan SPP',
      message: 'Apakah laporan tunggakan SPP dapat difilter berdasarkan kelas sebelum diunduh dalam format CSV untuk rekonsiliasi bendahara?',
      status: 'OPEN',
      createdAt: isoAt(-1, 5, 15),
    },
    {
      id: 'tkt_004',
      tenantId: tenantB,
      userId: 'usr_mandiri_principal',
      subject: 'Upgrade Paket PRO ke Foundation untuk Unit SMP Baru',
      message: 'Sekolah Mandiri Harapan berencana membuka unit SMP tahun ajaran depan dan ingin mendiskusikan skema migrasi paket Foundation.',
      status: 'OPEN',
      createdAt: isoAt(-2, 4, 0),
    }
  );

  db.privacyRequests.push(
    {
      id: 'prv_001',
      tenantId: tenantA,
      userId: 'usr_parent_sarah',
      kind: 'ACCESS',
      description: 'Permintaan salinan data pribadi akun wali murid dan riwayat persetujuan kegiatan ananda sesuai UU PDP.',
      status: 'RESOLVED',
      decision: 'Identitas wali terverifikasi; ekspor data akun tersedia untuk diunduh secara aman.',
      createdAt: isoAt(-10, 3, 0),
      updatedAt: isoAt(-8, 4, 0),
    },
    {
      id: 'prv_002',
      tenantId: tenantA,
      userId: 'usr_sd_principal',
      kind: 'ACCESS',
      description: 'Audit transparansi salinan data akun pengelola sekolah untuk pelaporan tata kelola privasi yayasan.',
      status: 'RESOLVED',
      decision: 'Disetujui oleh DPO Yayasan Pendidikan Nusantara; file ekspor dapat diunduh.',
      createdAt: isoAt(-7, 2, 0),
      updatedAt: isoAt(-6, 3, 0),
    },
    {
      id: 'prv_003',
      tenantId: tenantA,
      userId: 'usr_teacher_budi',
      kind: 'RECTIFY',
      description: 'Pembaruan nomor telepon darurat dan alamat korespondensi kepegawaian pada profil guru.',
      status: 'IN_REVIEW',
      decision: 'Sedang diverifikasi oleh bagian SDM & Tata Usaha.',
      createdAt: isoAt(-2, 2, 30),
      updatedAt: isoAt(-1, 3, 0),
    },
    {
      id: 'prv_004',
      tenantId: tenantA,
      userId: 'usr_parent_nadia',
      kind: 'WITHDRAW_CONSENT',
      description: 'Pencabutan persetujuan publikasi dokumentasi foto kegiatan ekstrakurikuler di website publik sekolah.',
      status: 'OPEN',
      createdAt: isoAt(-1, 4, 0),
      updatedAt: isoAt(-1, 4, 0),
    },
    {
      id: 'prv_mnd_001',
      tenantId: tenantB,
      userId: 'usr_mandiri_principal',
      kind: 'ACCESS',
      description: 'Permintaan ekspor berkala data akun administrator untuk dokumentasi kepatuhan UU PDP.',
      status: 'RESOLVED',
      decision: 'Disetujui dan siap diunduh.',
      createdAt: isoAt(-5, 3, 0),
      updatedAt: isoAt(-4, 3, 0),
    }
  );

  db.domainClaims.push(
    {
      id: 'dom_001',
      tenantId: tenantA,
      schoolId: sdId,
      domain: 'sd.yayasannusantara.sch.id',
      challenge: 'edumora-verification=a1b2c3d4e5f60718293a4b5c6d7e8f90123456789abcdef0',
      status: 'VERIFIED',
      createdAt: isoAt(-60, 2, 0),
      verifiedAt: isoAt(-59, 3, 0),
    },
    {
      id: 'dom_002',
      tenantId: tenantA,
      schoolId: smpId,
      domain: 'smp.yayasannusantara.sch.id',
      challenge: 'edumora-verification=f0e1d2c3b4a5968778695a4b3c2d1e0f123456789abcdef1',
      status: 'PENDING',
      createdAt: isoAt(-4, 2, 0),
    },
    {
      id: 'dom_003',
      tenantId: tenantA,
      schoolId: smaId,
      domain: 'sma.yayasannusantara.sch.id',
      challenge: 'edumora-verification=99887766554433221100aabbccddeeff123456789abcdef2',
      status: 'VERIFIED',
      createdAt: isoAt(-40, 2, 0),
      verifiedAt: isoAt(-39, 2, 30),
    },
    {
      id: 'dom_mnd_001',
      tenantId: tenantB,
      schoolId: mandiriId,
      domain: 'mandiriharapan.sch.id',
      challenge: 'edumora-verification=11223344556677889900ffeeddccbbaa123456789abcdef3',
      status: 'VERIFIED',
      createdAt: isoAt(-35, 2, 0),
      verifiedAt: isoAt(-34, 4, 0),
    }
  );

  db.emailJobs.push(
    { id: 'emj_001', recipient: 'ortu.sarah@gmail.com', template: 'INVOICE_RECEIPT', encryptedPayload: 'demo:enc:v1:inv_001', status: 'SENT', attempts: 1, nextAttemptAt: Date.now(), createdAt: isoAt(-5, 2, 0) },
    { id: 'emj_002', recipient: 'kepala.sd@yayasannusantara.org', template: 'WEEKLY_EXECUTIVE_DIGEST', encryptedPayload: 'demo:enc:v1:digest_sd', status: 'SENT', attempts: 1, nextAttemptAt: Date.now(), createdAt: isoAt(-2, 1, 0) },
    { id: 'emj_003', recipient: 'ketua@yayasannusantara.org', template: 'SAAS_INVOICE_SETTLED', encryptedPayload: 'demo:enc:v1:saas_02', status: 'SENT', attempts: 1, nextAttemptAt: Date.now(), createdAt: isoAt(-1, 3, 0) }
  );

  // ---------------------------------------------------------------------------
  // 3. Academic Years, Classrooms & Students Across All 4 Schools
  // ---------------------------------------------------------------------------
  db.academicYears.push(
    { id: 'ay_smp_2026', tenantId: tenantA, schoolId: smpId, name: '2026/2027', semester: 'GANJIL', isActive: true, startDate: '2026-07-15', endDate: '2026-12-20' },
    { id: 'ay_sma_2026', tenantId: tenantA, schoolId: smaId, name: '2026/2027', semester: 'GANJIL', isActive: true, startDate: '2026-07-15', endDate: '2026-12-20' },
    { id: 'ay_mandiri_2026', tenantId: tenantB, schoolId: mandiriId, name: '2026/2027', semester: 'GANJIL', isActive: true, startDate: '2026-07-15', endDate: '2026-12-20' }
  );

  db.classrooms.push(
    { id: 'cls_5b', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', name: 'Kelas 5-B', gradeLevel: 5, homeroomTeacherId: 'usr_teacher_siti' },
    { id: 'cls_6a', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', name: 'Kelas 6-A', gradeLevel: 6, homeroomTeacherId: 'usr_teacher_ahmad' },
    { id: 'cls_smp_7a', tenantId: tenantA, schoolId: smpId, academicYearId: 'ay_smp_2026', name: 'Kelas 7-A Unggulan', gradeLevel: 7, homeroomTeacherId: 'usr_smp_teacher' },
    { id: 'cls_smp_8a', tenantId: tenantA, schoolId: smpId, academicYearId: 'ay_smp_2026', name: 'Kelas 8-A Sains', gradeLevel: 8, homeroomTeacherId: 'usr_smp_teacher' },
    { id: 'cls_sma_10a', tenantId: tenantA, schoolId: smaId, academicYearId: 'ay_sma_2026', name: 'Kelas X-1 Merdeka', gradeLevel: 10, homeroomTeacherId: 'usr_sma_teacher' },
    { id: 'cls_sma_11ipa', tenantId: tenantA, schoolId: smaId, academicYearId: 'ay_sma_2026', name: 'Kelas XI-MIPA 1', gradeLevel: 11, homeroomTeacherId: 'usr_sma_teacher' },
    { id: 'cls_mandiri_10a', tenantId: tenantB, schoolId: mandiriId, academicYearId: 'ay_mandiri_2026', name: 'Kelas X-A Riset', gradeLevel: 10, homeroomTeacherId: 'usr_mandiri_teacher' },
    { id: 'cls_mandiri_11a', tenantId: tenantB, schoolId: mandiriId, academicYearId: 'ay_mandiri_2026', name: 'Kelas XI-A STEM', gradeLevel: 11, homeroomTeacherId: 'usr_mandiri_teacher' }
  );

  db.students.push(
    // SD Nusantara (6 additional students -> 8 total across 5-A, 5-B, 6-A)
    { id: 'std_003', tenantId: tenantA, schoolId: sdId, userId: null, nis: '202605003', nisn: '0123456791', fullName: 'Bagas Arya Wibowo', gender: 'L', classroomId: 'cls_5a', status: 'ACTIVE', createdAt: now },
    { id: 'std_004', tenantId: tenantA, schoolId: sdId, userId: null, nis: '202605004', nisn: '0123456792', fullName: 'Kirana Putri Lestari', gender: 'P', classroomId: 'cls_5a', status: 'ACTIVE', createdAt: now },
    { id: 'std_005', tenantId: tenantA, schoolId: sdId, userId: null, nis: '202605005', nisn: '0123456793', fullName: 'Rafi Ramadhan Putra', gender: 'L', classroomId: 'cls_5b', status: 'ACTIVE', createdAt: now },
    { id: 'std_006', tenantId: tenantA, schoolId: sdId, userId: null, nis: '202605006', nisn: '0123456794', fullName: 'Zahra Aurelia Hakim', gender: 'P', classroomId: 'cls_5b', status: 'ACTIVE', createdAt: now },
    { id: 'std_007', tenantId: tenantA, schoolId: sdId, userId: null, nis: '202606001', nisn: '0123456795', fullName: 'Danendra Mahesa', gender: 'L', classroomId: 'cls_6a', status: 'ACTIVE', createdAt: now },
    { id: 'std_008', tenantId: tenantA, schoolId: sdId, userId: null, nis: '202606002', nisn: '0123456796', fullName: 'Calista Dewi Anjani', gender: 'P', classroomId: 'cls_6a', status: 'ACTIVE', createdAt: now },
    // SMP Nusantara
    { id: 'std_smp_001', tenantId: tenantA, schoolId: smpId, userId: null, nis: '202607001', nisn: '0108112201', fullName: 'Alvaro Bintang Pratama', gender: 'L', classroomId: 'cls_smp_7a', status: 'ACTIVE', createdAt: now },
    { id: 'std_smp_002', tenantId: tenantA, schoolId: smpId, userId: null, nis: '202607002', nisn: '0108112202', fullName: 'Keisha Maharani', gender: 'P', classroomId: 'cls_smp_7a', status: 'ACTIVE', createdAt: now },
    { id: 'std_smp_003', tenantId: tenantA, schoolId: smpId, userId: null, nis: '202608001', nisn: '0108112203', fullName: 'Raka Aditya Saputra', gender: 'L', classroomId: 'cls_smp_8a', status: 'ACTIVE', createdAt: now },
    { id: 'std_smp_004', tenantId: tenantA, schoolId: smpId, userId: null, nis: '202608002', nisn: '0108112204', fullName: 'Nayla Azzahra Putri', gender: 'P', classroomId: 'cls_smp_8a', status: 'ACTIVE', createdAt: now },
    // SMA Nusantara
    { id: 'std_sma_001', tenantId: tenantA, schoolId: smaId, userId: null, nis: '202610101', nisn: '0095113301', fullName: 'Muhammad Farrel Hakim', gender: 'L', classroomId: 'cls_sma_10a', status: 'ACTIVE', createdAt: now },
    { id: 'std_sma_002', tenantId: tenantA, schoolId: smaId, userId: null, nis: '202610102', nisn: '0095113302', fullName: 'Salsabila Khairunnisa', gender: 'P', classroomId: 'cls_sma_10a', status: 'ACTIVE', createdAt: now },
    { id: 'std_sma_003', tenantId: tenantA, schoolId: smaId, userId: null, nis: '202611101', nisn: '0095113303', fullName: 'Daffa Rizky Santoso', gender: 'L', classroomId: 'cls_sma_11ipa', status: 'ACTIVE', createdAt: now },
    { id: 'std_sma_004', tenantId: tenantA, schoolId: smaId, userId: null, nis: '202611102', nisn: '0095113304', fullName: 'Aurel Natasya Wijaya', gender: 'P', classroomId: 'cls_sma_11ipa', status: 'ACTIVE', createdAt: now },
    // Tenant B: SMA Mandiri Harapan
    { id: 'std_mandiri_002', tenantId: tenantB, schoolId: mandiriId, userId: null, nis: '202610002', nisn: '0129876544', fullName: 'Tiara Kusumawardhani', gender: 'P', classroomId: 'cls_mandiri_10a', status: 'ACTIVE', createdAt: now },
    { id: 'std_mandiri_003', tenantId: tenantB, schoolId: mandiriId, userId: null, nis: '202610003', nisn: '0129876545', fullName: 'Reza Pahlevi Nugraha', gender: 'L', classroomId: 'cls_mandiri_10a', status: 'ACTIVE', createdAt: now },
    { id: 'std_mandiri_004', tenantId: tenantB, schoolId: mandiriId, userId: null, nis: '202611001', nisn: '0129876546', fullName: 'Nabila Fitria Rahma', gender: 'P', classroomId: 'cls_mandiri_11a', status: 'ACTIVE', createdAt: now }
  );

  // Guardians (keep grd_sarah strictly linked only to std_001 per saas-http invariant)
  db.guardians.push(
    { id: 'grd_hendra', tenantId: tenantA, userId: 'usr_parent_nadia', fullName: 'Hendra Gunawan', relationship: 'AYAH', phone: '081288990011' },
    { id: 'grd_lestari', tenantId: tenantA, userId: 'usr_parent_bagas', fullName: 'Lestari Handayani', relationship: 'IBU', phone: '081288990022' }
  );
  db.studentGuardians.push(
    { id: 'sg_2', studentId: 'std_002', guardianId: 'grd_hendra', isPrimary: true },
    { id: 'sg_3', studentId: 'std_003', guardianId: 'grd_lestari', isPrimary: true }
  );

  // ---------------------------------------------------------------------------
  // 4. Subjects, Clash-Free Weekly Timetables, Calendar Exceptions & Journals (M06)
  // ---------------------------------------------------------------------------
  db.subjects.push(
    { id: 'sub_eng_5', tenantId: tenantA, schoolId: sdId, code: 'ENG-SD5', name: 'Bahasa Inggris', category: 'UMUM', kkm: 75 },
    { id: 'sub_ips_5', tenantId: tenantA, schoolId: sdId, code: 'IPS-SD5', name: 'IPAS & Kewarganegaraan', category: 'UMUM', kkm: 76 },
    { id: 'sub_pai_5', tenantId: tenantA, schoolId: sdId, code: 'PAI-SD5', name: 'Pendidikan Agama & Budi Pekerti', category: 'PAI', kkm: 80 },
    { id: 'sub_tik_5', tenantId: tenantA, schoolId: sdId, code: 'TIK-SD5', name: 'Informatika & Koding Anak', category: 'MUATAN_LOKAL', kkm: 78 },
    { id: 'sub_pjok_5', tenantId: tenantA, schoolId: sdId, code: 'PJOK-SD5', name: 'Pendidikan Jasmani & Kesehatan', category: 'UMUM', kkm: 78 },
    // SMP
    { id: 'sub_smp_mat', tenantId: tenantA, schoolId: smpId, code: 'MAT-SMP7', name: 'Matematika Terpadu', category: 'UMUM', kkm: 75 },
    { id: 'sub_smp_ipa', tenantId: tenantA, schoolId: smpId, code: 'IPA-SMP7', name: 'IPA Fisika & Biologi', category: 'UMUM', kkm: 76 },
    { id: 'sub_smp_tik', tenantId: tenantA, schoolId: smpId, code: 'INF-SMP7', name: 'Informatika & Robotika', category: 'MUATAN_LOKAL', kkm: 78 },
    // SMA
    { id: 'sub_sma_fis', tenantId: tenantA, schoolId: smaId, code: 'FIS-SMA10', name: 'Fisika Eksperimental', category: 'UMUM', kkm: 78 },
    { id: 'sub_sma_mat', tenantId: tenantA, schoolId: smaId, code: 'MAT-SMA10', name: 'Matematika Peminatan', category: 'UMUM', kkm: 76 },
    { id: 'sub_sma_ing', tenantId: tenantA, schoolId: smaId, code: 'ENG-SMA10', name: 'English Academic Writing', category: 'UMUM', kkm: 80 },
    // Tenant B
    { id: 'sub_mnd_mat', tenantId: tenantB, schoolId: mandiriId, code: 'MAT-MND10', name: 'Matematika Riset', category: 'UMUM', kkm: 78 },
    { id: 'sub_mnd_kim', tenantId: tenantB, schoolId: mandiriId, code: 'KIM-MND10', name: 'Kimia & Sains Material', category: 'UMUM', kkm: 76 },
    { id: 'sub_mnd_inf', tenantId: tenantB, schoolId: mandiriId, code: 'INF-MND10', name: 'Algoritma & Pemrograman', category: 'KEJURUAN', kkm: 80 }
  );

  // IMPORTANT: Keep cls_5a / usr_teacher_budi / Ruang 5-A FREE on SELASA 07:30-09:00 (run-all-tests.ts invariant)
  // and keep usr_teacher_budi teaching ONLY cls_5a (saas-p03.ts invariant)
  db.timetableSlots.push(
    // SD Nusantara - Kelas 5-A (Senin..Jumat)
    { id: 'slot_selasa_indo', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', classroomId: 'cls_5a', subjectId: 'sub_indo_5', teacherId: 'usr_teacher_budi', dayOfWeek: 'SELASA', startTime: '09:15', endTime: '10:45', roomName: 'Ruang Kelas 5-A' },
    { id: 'slot_selasa_eng', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', classroomId: 'cls_5a', subjectId: 'sub_eng_5', teacherId: 'usr_teacher_siti', dayOfWeek: 'SELASA', startTime: '11:00', endTime: '12:15', roomName: 'Ruang Bahasa' },
    { id: 'slot_rabu_mat', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', classroomId: 'cls_5a', subjectId: 'sub_mat_5', teacherId: 'usr_teacher_budi', dayOfWeek: 'RABU', startTime: '07:30', endTime: '09:00', roomName: 'Ruang Kelas 5-A' },
    { id: 'slot_rabu_tik', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', classroomId: 'cls_5a', subjectId: 'sub_tik_5', teacherId: 'usr_teacher_ahmad', dayOfWeek: 'RABU', startTime: '09:15', endTime: '10:45', roomName: 'Lab Komputer & Robotika' },
    { id: 'slot_kamis_ips', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', classroomId: 'cls_5a', subjectId: 'sub_ips_5', teacherId: 'usr_teacher_budi', dayOfWeek: 'KAMIS', startTime: '07:30', endTime: '09:00', roomName: 'Ruang Kelas 5-A' },
    { id: 'slot_kamis_pai', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', classroomId: 'cls_5a', subjectId: 'sub_pai_5', teacherId: 'usr_teacher_siti', dayOfWeek: 'KAMIS', startTime: '09:15', endTime: '10:45', roomName: 'Ruang Kelas 5-A' },
    { id: 'slot_jumat_pjok', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', classroomId: 'cls_5a', subjectId: 'sub_pjok_5', teacherId: 'usr_teacher_ahmad', dayOfWeek: 'JUMAT', startTime: '07:30', endTime: '09:00', roomName: 'Lapangan Olahraga Utama' },
    { id: 'slot_jumat_indo', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', classroomId: 'cls_5a', subjectId: 'sub_indo_5', teacherId: 'usr_teacher_budi', dayOfWeek: 'JUMAT', startTime: '09:15', endTime: '10:45', roomName: 'Ruang Kelas 5-A' },
    // SD Nusantara - Kelas 5-B & 6-A
    { id: 'slot_5b_senin_mat', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', classroomId: 'cls_5b', subjectId: 'sub_mat_5', teacherId: 'usr_teacher_siti', dayOfWeek: 'SENIN', startTime: '07:30', endTime: '09:00', roomName: 'Ruang Kelas 5-B' },
    { id: 'slot_5b_rabu_ipa', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', classroomId: 'cls_5b', subjectId: 'sub_ipa_5', teacherId: 'usr_teacher_siti', dayOfWeek: 'RABU', startTime: '07:30', endTime: '09:00', roomName: 'Ruang Kelas 5-B' },
    { id: 'slot_6a_senin_ipa', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', classroomId: 'cls_6a', subjectId: 'sub_ipa_5', teacherId: 'usr_teacher_ahmad', dayOfWeek: 'SENIN', startTime: '07:30', endTime: '09:00', roomName: 'Ruang Kelas 6-A' },
    { id: 'slot_6a_kamis_tik', tenantId: tenantA, schoolId: sdId, academicYearId: 'ay_sd_2026', classroomId: 'cls_6a', subjectId: 'sub_tik_5', teacherId: 'usr_teacher_ahmad', dayOfWeek: 'KAMIS', startTime: '09:15', endTime: '10:45', roomName: 'Lab Komputer & Robotika' },
    // SMP, SMA & Tenant B
    { id: 'slot_smp_senin', tenantId: tenantA, schoolId: smpId, academicYearId: 'ay_smp_2026', classroomId: 'cls_smp_7a', subjectId: 'sub_smp_mat', teacherId: 'usr_smp_teacher', dayOfWeek: 'SENIN', startTime: '07:30', endTime: '09:00', roomName: 'Ruang 7-A' },
    { id: 'slot_smp_rabu', tenantId: tenantA, schoolId: smpId, academicYearId: 'ay_smp_2026', classroomId: 'cls_smp_7a', subjectId: 'sub_smp_ipa', teacherId: 'usr_smp_teacher', dayOfWeek: 'RABU', startTime: '09:15', endTime: '10:45', roomName: 'Lab Sains SMP' },
    { id: 'slot_sma_senin', tenantId: tenantA, schoolId: smaId, academicYearId: 'ay_sma_2026', classroomId: 'cls_sma_10a', subjectId: 'sub_sma_fis', teacherId: 'usr_sma_teacher', dayOfWeek: 'SENIN', startTime: '07:30', endTime: '09:00', roomName: 'Lab Fisika SMA' },
    { id: 'slot_sma_kamis', tenantId: tenantA, schoolId: smaId, academicYearId: 'ay_sma_2026', classroomId: 'cls_sma_11ipa', subjectId: 'sub_sma_mat', teacherId: 'usr_sma_teacher', dayOfWeek: 'KAMIS', startTime: '09:15', endTime: '10:45', roomName: 'Ruang XI-MIPA 1' },
    { id: 'slot_mnd_senin', tenantId: tenantB, schoolId: mandiriId, academicYearId: 'ay_mandiri_2026', classroomId: 'cls_mandiri_10a', subjectId: 'sub_mnd_mat', teacherId: 'usr_mandiri_teacher', dayOfWeek: 'SENIN', startTime: '07:30', endTime: '09:00', roomName: 'Ruang Riset X-A' },
    { id: 'slot_mnd_rabu', tenantId: tenantB, schoolId: mandiriId, academicYearId: 'ay_mandiri_2026', classroomId: 'cls_mandiri_10a', subjectId: 'sub_mnd_inf', teacherId: 'usr_mandiri_teacher', dayOfWeek: 'RABU', startTime: '09:15', endTime: '10:45', roomName: 'Lab Komputasi' }
  );

  // Calendar Exceptions (M06) — dynamic upcoming dates
  const nextMonday = upcomingWeekdayDate(1, 2);
  const nextFriday = upcomingWeekdayDate(5, 2);
  const holidayDate = upcomingWeekdayDate(3, 8);
  db.calendarExceptions.push(
    {
      id: 'cexc_001',
      tenantId: tenantA,
      schoolId: sdId,
      date: holidayDate,
      kind: 'HOLIDAY',
      title: 'Rapat Kerja Kurikulum & Hari Belajar Mandiri',
      createdBy: 'usr_sd_principal',
      createdAt: now,
    },
    {
      id: 'cexc_002',
      tenantId: tenantA,
      schoolId: sdId,
      date: nextMonday,
      kind: 'REPLACE',
      title: 'Praktikum Ekosistem di Laboratorium IPA Terpadu',
      slotId: 'slot_senin_ipa',
      startTime: '09:30',
      endTime: '11:00',
      roomName: 'Lab IPA Terpadu Lantai 2',
      createdBy: 'usr_sd_principal',
      createdAt: now,
    },
    {
      id: 'cexc_003',
      tenantId: tenantA,
      schoolId: sdId,
      date: nextFriday,
      kind: 'CANCEL',
      title: 'Digantikan Gelar Karya P5 & Senam Pagi Bersama',
      slotId: 'slot_jumat_indo',
      createdBy: 'usr_sd_principal',
      createdAt: now,
    },
    {
      id: 'cexc_smp_001',
      tenantId: tenantA,
      schoolId: smpId,
      date: holidayDate,
      kind: 'HOLIDAY',
      title: 'Hari Evaluasi Akademik Tengah Semester SMP',
      createdBy: 'usr_smp_principal',
      createdAt: now,
    },
    {
      id: 'cexc_sma_001',
      tenantId: tenantA,
      schoolId: smaId,
      date: holidayDate,
      kind: 'HOLIDAY',
      title: 'Simulasi Tryout UTBK-SNBT & Konseling Karir SMA',
      createdBy: 'usr_sma_principal',
      createdAt: now,
    },
    {
      id: 'cexc_mnd_001',
      tenantId: tenantB,
      schoolId: mandiriId,
      date: holidayDate,
      kind: 'HOLIDAY',
      title: 'Simposium Riset Pelajar Bandung',
      createdBy: 'usr_mandiri_principal',
      createdAt: now,
    }
  );

  db.teachingJournals.push(
    {
      id: 'jrn_002',
      tenantId: tenantA,
      schoolId: sdId,
      timetableSlotId: 'slot_senin_ipa',
      teacherId: 'usr_teacher_budi',
      classroomId: 'cls_5a',
      date: isoDay(-1),
      topic: 'Rantai Makanan & Keseimbangan Ekosistem',
      activitySummary: 'Observasi diorama ekosistem sawah serta diskusi peran produsen, konsumen, dan dekomposer.',
      studentAttendanceNotes: 'Semua 4 siswa inti kelas 5-A hadir dan aktif mempresentasikan hasil observasi.',
      createdAt: isoAt(-1, 4, 0),
    },
    {
      id: 'jrn_003',
      tenantId: tenantA,
      schoolId: sdId,
      timetableSlotId: 'slot_selasa_indo',
      teacherId: 'usr_teacher_budi',
      classroomId: 'cls_5a',
      date: isoDay(-2),
      topic: 'Menulis Teks Eksplanasi Ilmiah Populer',
      activitySummary: 'Latihan menyusun kerangka paragraf sebab-akibat mengenai siklus air hujan.',
      studentAttendanceNotes: '1 siswa izin sakit ringan, materi dikirimkan via LMS.',
      createdAt: isoAt(-2, 4, 30),
    },
    {
      id: 'jrn_004',
      tenantId: tenantA,
      schoolId: sdId,
      timetableSlotId: 'slot_rabu_tik',
      teacherId: 'usr_teacher_ahmad',
      classroomId: 'cls_5a',
      date: isoDay(-3),
      topic: 'Logika Perulangan Blok pada Scratch Edukasi',
      activitySummary: 'Siswa membuat animasi simulasi tata surya menggunakan blok loop dan kondisi.',
      studentAttendanceNotes: 'Antusiasme sangat tinggi, 100% proyek mini berhasil dijalankan.',
      createdAt: isoAt(-3, 5, 0),
    },
    {
      id: 'jrn_005',
      tenantId: tenantA,
      schoolId: sdId,
      timetableSlotId: 'slot_5b_senin_mat',
      teacherId: 'usr_teacher_siti',
      classroomId: 'cls_5b',
      date: isoDay(-1),
      topic: 'Perbandingan & Skala Peta',
      activitySummary: 'Menghitung jarak sebenarnya menggunakan denah halaman sekolah secara berkelompok.',
      studentAttendanceNotes: 'Seluruh siswa hadir tepat waktu.',
      createdAt: isoAt(-1, 3, 30),
    }
  );

  // ---------------------------------------------------------------------------
  // 5. Multi-Day Attendance History (M07) — Populates AnalyticsPanel 30-day Chart!
  // ---------------------------------------------------------------------------
  const today = isoDay(0);
  // Complete today's baseline session with std_003 and std_004
  db.attendanceRecords.push(
    { id: 'att_rec_003', tenantId: tenantA, schoolId: sdId, sessionId: 'att_sess_001', studentId: 'std_003', status: 'TERLAMBAT', checkInTime: `${today}T07:18:00Z`, method: 'RFID', recordedBy: 'usr_teacher_budi' },
    { id: 'att_rec_004', tenantId: tenantA, schoolId: sdId, sessionId: 'att_sess_001', studentId: 'std_004', status: 'HADIR', checkInTime: `${today}T06:50:00Z`, method: 'QR_SCAN', recordedBy: 'usr_teacher_budi' }
  );

  // Today's sessions for 5-B & 6-A
  db.attendanceSessions.push(
    { id: 'att_sess_5b_today', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_5b', date: today, sessionType: 'DAILY_MORNING', openedBy: 'usr_teacher_siti', isClosed: false, createdAt: now },
    { id: 'att_sess_6a_today', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_6a', date: today, sessionType: 'DAILY_MORNING', openedBy: 'usr_teacher_ahmad', isClosed: true, createdAt: now }
  );
  db.attendanceRecords.push(
    { id: 'att_rec_5b_01', tenantId: tenantA, schoolId: sdId, sessionId: 'att_sess_5b_today', studentId: 'std_005', status: 'HADIR', checkInTime: `${today}T06:52:00Z`, method: 'RFID', recordedBy: 'usr_teacher_siti' },
    { id: 'att_rec_5b_02', tenantId: tenantA, schoolId: sdId, sessionId: 'att_sess_5b_today', studentId: 'std_006', status: 'IZIN', checkInTime: `${today}T07:00:00Z`, method: 'MANUAL', recordedBy: 'usr_teacher_siti' },
    { id: 'att_rec_6a_01', tenantId: tenantA, schoolId: sdId, sessionId: 'att_sess_6a_today', studentId: 'std_007', status: 'HADIR', checkInTime: `${today}T06:48:00Z`, method: 'BIOMETRIC', recordedBy: 'usr_teacher_ahmad' },
    { id: 'att_rec_6a_02', tenantId: tenantA, schoolId: sdId, sessionId: 'att_sess_6a_today', studentId: 'std_008', status: 'HADIR', checkInTime: `${today}T06:54:00Z`, method: 'QR_SCAN', recordedBy: 'usr_teacher_ahmad' }
  );

  // 10 historical days within the last 18 days so AnalyticsPanel daily attendance chart is rich
  const sd5aStudents = ['std_001', 'std_002', 'std_003', 'std_004'];
  const histOffsets = [-3, -4, -5, -6, -7, -8, -9, -10, -14, -15].filter(off => isoDay(off) !== '2026-12-10');
  histOffsets.forEach((off, idx) => {
    const d = isoDay(off);
    const sid = `att_sess_hist_${idx + 1}`;
    db.attendanceSessions.push({
      id: sid,
      tenantId: tenantA,
      schoolId: sdId,
      classroomId: 'cls_5a',
      date: d,
      sessionType: 'DAILY_MORNING',
      openedBy: 'usr_teacher_budi',
      isClosed: true,
      createdAt: `${d}T00:05:00Z`,
    });
    sd5aStudents.forEach((studentId, sIdx) => {
      let status: 'HADIR' | 'TERLAMBAT' | 'SAKIT' | 'IZIN' | 'ALFA' = 'HADIR';
      if (idx === 2 && sIdx === 1) status = 'SAKIT';
      else if (idx === 5 && sIdx === 2) status = 'IZIN';
      else if (idx === 7 && sIdx === 2) status = 'TERLAMBAT';
      else if (idx === 8 && sIdx === 3) status = 'SAKIT';
      db.attendanceRecords.push({
        id: `att_rec_h_${idx + 1}_${sIdx + 1}`,
        tenantId: tenantA,
        schoolId: sdId,
        sessionId: sid,
        studentId,
        status,
        checkInTime: `${d}T06:${50 + sIdx * 3}:00Z`,
        method: sIdx % 2 === 0 ? 'QR_SCAN' : 'RFID',
        recordedBy: 'usr_teacher_budi',
      });
    });
  });

  // Attendance for SMP, SMA, and Tenant B
  const otherSchoolSessions: Array<[string, string, string, string, string[]]> = [
    [tenantA, smpId, 'cls_smp_7a', 'usr_smp_teacher', ['std_smp_001', 'std_smp_002']],
    [tenantA, smaId, 'cls_sma_10a', 'usr_sma_teacher', ['std_sma_001', 'std_sma_002']],
    [tenantB, mandiriId, 'cls_mandiri_10a', 'usr_mandiri_teacher', ['std_mandiri_001', 'std_mandiri_002', 'std_mandiri_003']],
  ];
  otherSchoolSessions.forEach(([tId, sId, cId, teacherId, stds], groupIdx) => {
    [-3, -2, -1, 0].forEach((off, dIdx) => {
      const d = isoDay(off);
      const sessId = `att_other_${groupIdx}_${dIdx}`;
      db.attendanceSessions.push({
        id: sessId, tenantId: tId, schoolId: sId, classroomId: cId, date: d,
        sessionType: 'DAILY_MORNING', openedBy: teacherId, isClosed: off < 0, createdAt: `${d}T00:10:00Z`,
      });
      stds.forEach((stdId, k) => {
        db.attendanceRecords.push({
          id: `att_orec_${groupIdx}_${dIdx}_${k}`, tenantId: tId, schoolId: sId, sessionId: sessId, studentId: stdId,
          status: dIdx === 1 && k === 1 ? 'TERLAMBAT' : 'HADIR',
          checkInTime: `${d}T06:${52 + k * 4}:00Z`, method: 'RFID', recordedBy: teacherId,
        });
      });
    });
  });

  // ---------------------------------------------------------------------------
  // 6. Assessments, Grades & Report Cards (M08)
  // ---------------------------------------------------------------------------
  db.assessments.push(
    { id: 'ass_003', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_5a', subjectId: 'sub_ipa_5', teacherId: 'usr_teacher_budi', title: 'Sumatif Lingkup Materi 1: Sistem Pencernaan & Ekosistem', type: 'SUMATIF_LINGKUP_MATERI', weight: 30, maxScore: 100, dueDate: isoDay(-4) },
    { id: 'ass_004', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_5a', subjectId: 'sub_indo_5', teacherId: 'usr_teacher_budi', title: 'Asesmen Menulis Teks Eksplanasi Ilmiah', type: 'FORMATIF', weight: 25, maxScore: 100, dueDate: isoDay(-2) },
    { id: 'ass_005', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_5a', subjectId: 'sub_tik_5', teacherId: 'usr_teacher_ahmad', title: 'Proyek Mini Animasi Scratch Tata Surya', type: 'SUMATIF_AKHIR_SEMESTER', weight: 40, maxScore: 100, dueDate: isoDay(5) },
    { id: 'ass_006', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_5b', subjectId: 'sub_mat_5', teacherId: 'usr_teacher_siti', title: 'Sumatif Perbandingan & Skala Peta', type: 'SUMATIF_LINGKUP_MATERI', weight: 30, maxScore: 100, dueDate: isoDay(-1) },
    { id: 'ass_smp_001', tenantId: tenantA, schoolId: smpId, classroomId: 'cls_smp_7a', subjectId: 'sub_smp_mat', teacherId: 'usr_smp_teacher', title: 'Sumatif Aljabar Linear Kelas 7', type: 'SUMATIF_LINGKUP_MATERI', weight: 30, maxScore: 100, dueDate: isoDay(-3) },
    { id: 'ass_sma_001', tenantId: tenantA, schoolId: smaId, classroomId: 'cls_sma_10a', subjectId: 'sub_sma_fis', teacherId: 'usr_sma_teacher', title: 'Praktikum Kinematika & Hukum Newton', type: 'SUMATIF_LINGKUP_MATERI', weight: 35, maxScore: 100, dueDate: isoDay(-2) },
    { id: 'ass_mnd_001', tenantId: tenantB, schoolId: mandiriId, classroomId: 'cls_mandiri_10a', subjectId: 'sub_mnd_mat', teacherId: 'usr_mandiri_teacher', title: 'Asesmen Fungsi Eksponen & Logaritma', type: 'SUMATIF_LINGKUP_MATERI', weight: 30, maxScore: 100, dueDate: isoDay(-2) }
  );

  db.gradeEntries.push(
    { id: 'grd_003', tenantId: tenantA, schoolId: sdId, assessmentId: 'ass_001', studentId: 'std_003', score: 82, feedback: 'Teliti dalam soal cerita, tingkatkan kecepatan pengerjaan.', gradedBy: 'usr_teacher_budi', gradedAt: isoAt(-5, 4, 0) },
    { id: 'grd_004', tenantId: tenantA, schoolId: sdId, assessmentId: 'ass_001', studentId: 'std_004', score: 90, feedback: 'Pemahaman konseptual pecahan sangat baik.', gradedBy: 'usr_teacher_budi', gradedAt: isoAt(-5, 4, 5) },
    { id: 'grd_005', tenantId: tenantA, schoolId: sdId, assessmentId: 'ass_002', studentId: 'std_001', score: 94, feedback: 'Presentasi proyek matematika terapan sangat kreatif dan akurat.', gradedBy: 'usr_teacher_budi', gradedAt: isoAt(-3, 5, 0) },
    { id: 'grd_006', tenantId: tenantA, schoolId: sdId, assessmentId: 'ass_002', studentId: 'std_002', score: 95, feedback: 'Laporan sistematis dan argumentasi logis.', gradedBy: 'usr_teacher_budi', gradedAt: isoAt(-3, 5, 5) },
    { id: 'grd_007', tenantId: tenantA, schoolId: sdId, assessmentId: 'ass_002', studentId: 'std_003', score: 85, feedback: 'Kerja sama kelompok solid dan rapi.', gradedBy: 'usr_teacher_budi', gradedAt: isoAt(-3, 5, 10) },
    { id: 'grd_008', tenantId: tenantA, schoolId: sdId, assessmentId: 'ass_003', studentId: 'std_001', score: 91, feedback: 'Analisa rantai makanan sangat mendalam.', gradedBy: 'usr_teacher_budi', gradedAt: isoAt(-2, 4, 0) },
    { id: 'grd_009', tenantId: tenantA, schoolId: sdId, assessmentId: 'ass_003', studentId: 'std_002', score: 89, feedback: 'Menguasai seluruh indikator kompetensi IPA.', gradedBy: 'usr_teacher_budi', gradedAt: isoAt(-2, 4, 10) },
    { id: 'grd_010', tenantId: tenantA, schoolId: sdId, assessmentId: 'ass_004', studentId: 'std_001', score: 87, feedback: 'Struktur teks eksplanasi jelas dan penggunaan EYD tepat.', gradedBy: 'usr_teacher_budi', gradedAt: isoAt(-1, 3, 30) },
    { id: 'grd_011', tenantId: tenantA, schoolId: sdId, assessmentId: 'ass_006', studentId: 'std_005', score: 86, feedback: 'Perhitungan skala sudah tepat.', gradedBy: 'usr_teacher_siti', gradedAt: isoAt(-1, 4, 0) },
    { id: 'grd_012', tenantId: tenantA, schoolId: sdId, assessmentId: 'ass_006', studentId: 'std_006', score: 93, feedback: 'Sangat teliti dan rapi.', gradedBy: 'usr_teacher_siti', gradedAt: isoAt(-1, 4, 5) },
    { id: 'grd_smp_01', tenantId: tenantA, schoolId: smpId, assessmentId: 'ass_smp_001', studentId: 'std_smp_001', score: 90, feedback: 'Penguasaan aljabar sangat baik.', gradedBy: 'usr_smp_teacher', gradedAt: isoAt(-2, 4, 0) },
    { id: 'grd_smp_02', tenantId: tenantA, schoolId: smpId, assessmentId: 'ass_smp_001', studentId: 'std_smp_002', score: 88, feedback: 'Konsisten dan teliti.', gradedBy: 'usr_smp_teacher', gradedAt: isoAt(-2, 4, 5) },
    { id: 'grd_sma_01', tenantId: tenantA, schoolId: smaId, assessmentId: 'ass_sma_001', studentId: 'std_sma_001', score: 92, feedback: 'Analisis vektor gaya sangat presisi.', gradedBy: 'usr_sma_teacher', gradedAt: isoAt(-1, 5, 0) },
    { id: 'grd_mnd_01', tenantId: tenantB, schoolId: mandiriId, assessmentId: 'ass_mnd_001', studentId: 'std_mandiri_001', score: 89, feedback: 'Pembuktian matematis runtut.', gradedBy: 'usr_mandiri_teacher', gradedAt: isoAt(-1, 4, 0) },
    { id: 'grd_mnd_02', tenantId: tenantB, schoolId: mandiriId, assessmentId: 'ass_mnd_001', studentId: 'std_mandiri_002', score: 94, feedback: 'Sangat unggul dalam pemecahan masalah.', gradedBy: 'usr_mandiri_teacher', gradedAt: isoAt(-1, 4, 10) }
  );

  // Publish std_001's report card or add a published semester card? Keep rep_std_001 APPROVED (satisfies run-all-tests),
  // add a PUBLISHED card for std_001 for parent/student portal visibility AND DRAFT/SUBMITTED cards for other students
  db.reportCards.push(
    {
      id: 'rep_std_001_pub',
      tenantId: tenantA,
      schoolId: sdId,
      studentId: 'std_001',
      academicYearId: 'ay_sd_2026',
      classroomId: 'cls_5a',
      finalAverage: 90.5,
      predicate: 'SANGAT_BAIK',
      status: 'PUBLISHED',
      homeroomNotes: 'Rapor Tengah Semester: Kenji unggul di Matematika dan IPA serta aktif memimpin proyek P5 kelas 5-A.',
      headmasterApprovedAt: isoAt(-4, 2, 0),
      publishedAt: isoAt(-3, 3, 0),
      version: 2,
    },
    { id: 'rep_std_003', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', academicYearId: 'ay_sd_2026', classroomId: 'cls_5a', finalAverage: 83.5, predicate: 'BAIK', status: 'SUBMITTED', homeroomNotes: 'Bagas menunjukkan kemajuan pesat dalam diskusi kelompok dan proyek sains.', version: 1 },
    { id: 'rep_std_004', tenantId: tenantA, schoolId: sdId, studentId: 'std_004', academicYearId: 'ay_sd_2026', classroomId: 'cls_5a', finalAverage: 90.0, predicate: 'SANGAT_BAIK', status: 'PUBLISHED', homeroomNotes: 'Kirana sangat tekun, kreatif, dan menjadi teladan literasi kelas.', headmasterApprovedAt: isoAt(-3, 2, 0), publishedAt: isoAt(-2, 2, 0), version: 1 },
    { id: 'rep_std_005', tenantId: tenantA, schoolId: sdId, studentId: 'std_005', academicYearId: 'ay_sd_2026', classroomId: 'cls_5b', finalAverage: 86.0, predicate: 'BAIK', status: 'DRAFT', homeroomNotes: 'Rafi aktif di kegiatan robotika dan terus meningkatkan ketelitian berhitung.', version: 1 },
    { id: 'rep_std_006', tenantId: tenantA, schoolId: sdId, studentId: 'std_006', academicYearId: 'ay_sd_2026', classroomId: 'cls_5b', finalAverage: 93.0, predicate: 'SANGAT_BAIK', status: 'APPROVED', homeroomNotes: 'Zahra meraih peringkat teratas pada asesmen sumatif Matematika dan IPA.', headmasterApprovedAt: isoAt(-1, 3, 0), version: 1 },
    { id: 'rep_smp_001', tenantId: tenantA, schoolId: smpId, studentId: 'std_smp_001', academicYearId: 'ay_smp_2026', classroomId: 'cls_smp_7a', finalAverage: 90.0, predicate: 'SANGAT_BAIK', status: 'PUBLISHED', homeroomNotes: 'Alvaro berprestasi tinggi di bidang STEM dan aktif di OSIS.', headmasterApprovedAt: isoAt(-2, 2, 0), publishedAt: isoAt(-1, 2, 0), version: 1 },
    { id: 'rep_sma_001', tenantId: tenantA, schoolId: smaId, studentId: 'std_sma_001', academicYearId: 'ay_sma_2026', classroomId: 'cls_sma_10a', finalAverage: 92.0, predicate: 'SANGAT_BAIK', status: 'PUBLISHED', homeroomNotes: 'Farrel sangat menonjol di Fisika Eksperimental.', headmasterApprovedAt: isoAt(-2, 2, 0), publishedAt: isoAt(-1, 2, 0), version: 1 },
    { id: 'rep_mnd_001', tenantId: tenantB, schoolId: mandiriId, studentId: 'std_mandiri_001', academicYearId: 'ay_mandiri_2026', classroomId: 'cls_mandiri_10a', finalAverage: 89.0, predicate: 'SANGAT_BAIK', status: 'PUBLISHED', homeroomNotes: 'Farhan sangat antusias dalam riset matematika terapan.', headmasterApprovedAt: isoAt(-2, 2, 0), publishedAt: isoAt(-1, 2, 0), version: 1 }
  );

  // ---------------------------------------------------------------------------
  // 7. LMS Modules, Assignments, Submissions (M09) & CBT Exam Engine (M10)
  // ---------------------------------------------------------------------------
  db.courseModules.push(
    { id: 'mod_ipa_01', tenantId: tenantA, schoolId: sdId, subjectId: 'sub_ipa_5', classroomId: 'cls_5a', title: 'Bab 2: Ekosistem & Jaring-Jaring Makanan', description: 'Memahami interaksi biotik-abiotik serta menjaga keseimbangan lingkungan.', content: 'Ekosistem tersusun atas komponen biotik (produsen, konsumen, pengurai) dan abiotik (cahaya, air, udara, tanah). Perubahan pada satu populasi dapat memengaruhi seluruh rantai makanan.', createdAt: isoAt(-7, 2, 0) },
    { id: 'mod_indo_01', tenantId: tenantA, schoolId: sdId, subjectId: 'sub_indo_5', classroomId: 'cls_5a', title: 'Bab 3: Teks Eksplanasi & Ide Pokok Paragraf', description: 'Teknik membaca cepat dan menyusun teks eksplanasi fenomena alam.', content: 'Teks eksplanasi terdiri dari pernyataan umum, deretan penjelas sebab-akibat, dan interpretasi penutup. Gunakan kata hubung kausalitas seperti karena, sehingga, dan mengakibatkan.', createdAt: isoAt(-5, 2, 0) },
    { id: 'mod_eng_01', tenantId: tenantA, schoolId: sdId, subjectId: 'sub_eng_5', classroomId: 'cls_5a', title: 'Unit 4: Daily Routines & Present Simple', description: 'Kosakata aktivitas harian di sekolah dan rumah dalam bahasa Inggris.', content: 'Use Present Simple to describe habits and timetables: "I wake up at 05:30 AM", "She studies Science on Monday morning".', createdAt: isoAt(-4, 2, 0) },
    { id: 'mod_tik_01', tenantId: tenantA, schoolId: sdId, subjectId: 'sub_tik_5', classroomId: 'cls_5a', title: 'Modul Koding 1: Algoritma & Perulangan Scratch', description: 'Pengantar berpikir komputasional dengan blok visual interaktif.', content: 'Algoritma adalah urutan langkah logis untuk menyelesaikan masalah. Blok Repeat dan Forever memungkinkan karakter bergerak otomatis sesuai pola.', createdAt: isoAt(-2, 2, 0) },
    { id: 'mod_smp_01', tenantId: tenantA, schoolId: smpId, subjectId: 'sub_smp_mat', classroomId: 'cls_smp_7a', title: 'Bab 1: Persamaan Linear Satu Variabel', description: 'Konsep variabel, koefisien, konstanta, dan pemodelan soal cerita.', content: 'Persamaan linear satu variabel memiliki bentuk umum ax + b = c dengan a ≠ 0.', createdAt: isoAt(-4, 2, 0) },
    { id: 'mod_mnd_01', tenantId: tenantB, schoolId: mandiriId, subjectId: 'sub_mnd_inf', classroomId: 'cls_mandiri_10a', title: 'Modul Riset 1: Struktur Data & Kompleksitas Algoritma', description: 'Analisis efisiensi pencarian biner dan pengurutan data.', content: 'Binary search mengurangi ruang pencarian menjadi setengah pada setiap iterasi dengan kompleksitas O(log n).', createdAt: isoAt(-3, 2, 0) }
  );

  db.assignments.push(
    { id: 'asg_ipa_01', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_5a', subjectId: 'sub_ipa_5', teacherId: 'usr_teacher_budi', title: 'Laporan Pengamatan Ekosistem Taman Sekolah', instructions: 'Buat bagan rantai makanan dari minimal 4 makhluk hidup yang ditemukan di taman sekolah beserta perannya.', dueDate: isoDay(3), maxScore: 100, createdAt: isoAt(-4, 2, 0) },
    { id: 'asg_indo_01', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_5a', subjectId: 'sub_indo_5', teacherId: 'usr_teacher_budi', title: 'Esai Mini: Bagaimana Terjadinya Pelangi?', instructions: 'Tulis 3 paragraf teks eksplanasi menggunakan bahasa Indonesia yang baku dan ejaan yang benar.', dueDate: isoDay(5), maxScore: 100, createdAt: isoAt(-3, 2, 0) },
    { id: 'asg_tik_01', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_5a', subjectId: 'sub_tik_5', teacherId: 'usr_teacher_ahmad', title: 'Proyek Scratch: Simulasi Planet Mengelilingi Matahari', instructions: 'Kumpulkan tautan proyek atau ringkasan algoritma blok yang digunakan pada proyek animasi.', dueDate: isoDay(7), maxScore: 100, createdAt: isoAt(-1, 2, 0) },
    { id: 'asg_mnd_01', tenantId: tenantB, schoolId: mandiriId, classroomId: 'cls_mandiri_10a', subjectId: 'sub_mnd_inf', teacherId: 'usr_mandiri_teacher', title: 'Implementasi Binary Search & Benchmark Dataset', instructions: 'Bandingkan waktu eksekusi linear search dan binary search untuk 10.000 data terurut.', dueDate: isoDay(4), maxScore: 100, createdAt: isoAt(-2, 2, 0) }
  );

  db.assignmentSubmissions.push(
    { id: 'subm_002', tenantId: tenantA, schoolId: sdId, assignmentId: 'asg_mat_01', studentId: 'std_002', content: '1) 3/4 + 1/2 = 1 1/4 kg. 2) Sisa pita = 2/3 meter. Dilengkapi diagram batang pecahan.', submittedAt: isoAt(-2, 5, 0), score: 96, feedback: 'Luar biasa lengkap dengan ilustrasi visual!', status: 'GRADED' },
    { id: 'subm_003', tenantId: tenantA, schoolId: sdId, assignmentId: 'asg_mat_01', studentId: 'std_003', content: '1) 3/4 + 2/4 = 5/4 kg. 2) Sisa pita 2/3 m.', submittedAt: isoAt(-1, 6, 0), status: 'SUBMITTED' },
    { id: 'subm_004', tenantId: tenantA, schoolId: sdId, assignmentId: 'asg_ipa_01', studentId: 'std_001', content: 'Rumput (Produsen) -> Belalang (Konsumen I) -> Katak (Konsumen II) -> Burung Pipit -> Jamur (Pengurai).', submittedAt: isoAt(-1, 7, 0), score: 95, feedback: 'Identifikasi peran tiap organisme sangat akurat.', status: 'GRADED' },
    { id: 'subm_005', tenantId: tenantA, schoolId: sdId, assignmentId: 'asg_ipa_01', studentId: 'std_004', content: 'Daun bayam -> Ulat -> Burung Gereja -> Bakteri Pengurai.', submittedAt: isoAt(0, 1, 30), status: 'SUBMITTED' }
  );

  db.questions.push(
    { id: 'q_mat_03', tenantId: tenantA, schoolId: sdId, subjectId: 'sub_mat_5', type: 'MULTIPLE_CHOICE', prompt: 'Bentuk persen dari pecahan 4/5 adalah ...', options: ['40%', '60%', '75%', '80%'], correctOptionIndex: 3, scoreWeight: 50 },
    { id: 'q_ipa_01', tenantId: tenantA, schoolId: sdId, subjectId: 'sub_ipa_5', type: 'MULTIPLE_CHOICE', prompt: 'Organisme yang berperan sebagai produsen dalam rantai makanan adalah ...', options: ['Belalang', 'Tumbuhan hijau', 'Jamur pengurai', 'Elang'], correctOptionIndex: 1, scoreWeight: 34 },
    { id: 'q_ipa_02', tenantId: tenantA, schoolId: sdId, subjectId: 'sub_ipa_5', type: 'MULTIPLE_CHOICE', prompt: 'Proses perubahan wujud zat dari cair menjadi gas disebut ...', options: ['Membeku', 'Mencair', 'Menguap', 'Menyublim'], correctOptionIndex: 2, scoreWeight: 33 },
    { id: 'q_ipa_03', tenantId: tenantA, schoolId: sdId, subjectId: 'sub_ipa_5', type: 'MULTIPLE_CHOICE', prompt: 'Planet terdekat dari Matahari dalam tata surya kita adalah ...', options: ['Venus', 'Merkurius', 'Mars', 'Bumi'], correctOptionIndex: 1, scoreWeight: 33 },
    { id: 'q_indo_01', tenantId: tenantA, schoolId: sdId, subjectId: 'sub_indo_5', type: 'MULTIPLE_CHOICE', prompt: 'Bagian awal teks eksplanasi yang memperkenalkan fenomena disebut ...', options: ['Interpretasi', 'Pernyataan umum', 'Konflik', 'Orientasi tokoh'], correctOptionIndex: 1, scoreWeight: 50 },
    { id: 'q_indo_02', tenantId: tenantA, schoolId: sdId, subjectId: 'sub_indo_5', type: 'MULTIPLE_CHOICE', prompt: 'Kata hubung yang menyatakan hubungan sebab-akibat adalah ...', options: ['Sehingga', 'Sedangkan', 'Kemudian', 'Serta'], correctOptionIndex: 0, scoreWeight: 50 },
    { id: 'q_mnd_01', tenantId: tenantB, schoolId: mandiriId, subjectId: 'sub_mnd_inf', type: 'MULTIPLE_CHOICE', prompt: 'Kompleksitas waktu rata-rata algoritma Binary Search adalah ...', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n^2)'], correctOptionIndex: 1, scoreWeight: 100 }
  );

  // Leave exam_uts_ipa and exam_uts_indo unattempted by std_001 so student demo can immediately try taking a live CBT!
  db.examPapers.push(
    { id: 'exam_uts_ipa', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_5a', subjectId: 'sub_ipa_5', title: 'CBT Asesmen Sumatif IPA — Ekosistem & Tata Surya', token: 'UTS5IPA', durationMinutes: 45, questionIds: ['q_ipa_01', 'q_ipa_02', 'q_ipa_03'], isActive: true, createdAt: isoAt(-2, 2, 0) },
    { id: 'exam_uts_indo', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_5a', subjectId: 'sub_indo_5', title: 'CBT Literasi Bahasa Indonesia — Teks Eksplanasi', token: 'UTS5IND', durationMinutes: 40, questionIds: ['q_indo_01', 'q_indo_02'], isActive: true, createdAt: isoAt(-1, 2, 0) },
    { id: 'exam_mnd_inf', tenantId: tenantB, schoolId: mandiriId, classroomId: 'cls_mandiri_10a', subjectId: 'sub_mnd_inf', title: 'CBT Evaluasi Algoritma & Struktur Data', token: 'MND10INF', durationMinutes: 60, questionIds: ['q_mnd_01'], isActive: true, createdAt: isoAt(-1, 2, 0) }
  );

  db.examAttempts.push(
    { id: 'attm_002', tenantId: tenantA, schoolId: sdId, examPaperId: 'exam_uts_mat', studentId: 'std_002', startedAt: isoAt(-3, 2, 0), submittedAt: isoAt(-3, 2, 35), answers: { q_mat_01: 2, q_mat_02: 2 }, autoScore: 100, isFinalized: true },
    { id: 'attm_003', tenantId: tenantA, schoolId: sdId, examPaperId: 'exam_uts_mat', studentId: 'std_003', startedAt: isoAt(-3, 2, 5), submittedAt: isoAt(-3, 2, 42), answers: { q_mat_01: 2, q_mat_02: 1 }, autoScore: 50, isFinalized: true },
    { id: 'attm_004', tenantId: tenantA, schoolId: sdId, examPaperId: 'exam_uts_ipa', studentId: 'std_002', startedAt: isoAt(-1, 3, 0), submittedAt: isoAt(-1, 3, 28), answers: { q_ipa_01: 1, q_ipa_02: 2, q_ipa_03: 1 }, autoScore: 100, isFinalized: true }
  );

  // ---------------------------------------------------------------------------
  // 8. School Finance Invoices (M11) — Dynamic dates within Analytics 30-day window
  // ---------------------------------------------------------------------------
  db.invoices.push(
    { id: 'inv_003', tenantId: tenantA, schoolId: sdId, studentId: 'std_001', invoiceNumber: 'INV/2026/12/001', title: 'SPP Bulan Desember 2026 & Kegiatan Ekstrakurikuler', amountDue: 850000, amountPaid: 0, status: 'UNPAID', dueDate: isoDay(3), createdAt: isoAt(-5, 2, 0) },
    { id: 'inv_004', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', invoiceNumber: 'INV/2026/12/003', title: 'SPP Bulan Desember 2026', amountDue: 850000, amountPaid: 850000, status: 'PAID', dueDate: isoDay(-4), createdAt: isoAt(-10, 2, 0), paidAt: isoAt(-5, 3, 0) },
    { id: 'inv_005', tenantId: tenantA, schoolId: sdId, studentId: 'std_004', invoiceNumber: 'INV/2026/12/004', title: 'SPP Bulan Desember 2026', amountDue: 850000, amountPaid: 850000, status: 'PAID', dueDate: isoDay(-3), createdAt: isoAt(-10, 2, 0), paidAt: isoAt(-4, 4, 0) },
    { id: 'inv_006', tenantId: tenantA, schoolId: sdId, studentId: 'std_005', invoiceNumber: 'INV/2026/12/005', title: 'SPP & Modul Praktikum STEM', amountDue: 1050000, amountPaid: 600000, status: 'PARTIAL', dueDate: isoDay(-2), createdAt: isoAt(-9, 2, 0) },
    { id: 'inv_007', tenantId: tenantA, schoolId: sdId, studentId: 'std_006', invoiceNumber: 'INV/2026/12/006', title: 'SPP Bulan Desember 2026', amountDue: 850000, amountPaid: 850000, status: 'PAID', dueDate: isoDay(-1), createdAt: isoAt(-8, 2, 0), paidAt: isoAt(-2, 3, 0) },
    { id: 'inv_008', tenantId: tenantA, schoolId: sdId, studentId: 'std_007', invoiceNumber: 'INV/2026/12/007', title: 'SPP & Persiapan Ujian Akhir Kelas 6', amountDue: 1150000, amountPaid: 1150000, status: 'PAID', dueDate: isoDay(-6), createdAt: isoAt(-12, 2, 0), paidAt: isoAt(-6, 5, 0) },
    { id: 'inv_009', tenantId: tenantA, schoolId: sdId, studentId: 'std_008', invoiceNumber: 'INV/2026/12/008', title: 'SPP Bulan Desember 2026', amountDue: 850000, amountPaid: 0, status: 'UNPAID', dueDate: isoDay(0), createdAt: isoAt(-7, 2, 0) },
    // SMP, SMA & Tenant B
    { id: 'inv_smp_001', tenantId: tenantA, schoolId: smpId, studentId: 'std_smp_001', invoiceNumber: 'INV-SMP/2026/12/001', title: 'SPP SMP Nusantara Desember 2026', amountDue: 1100000, amountPaid: 1100000, status: 'PAID', dueDate: isoDay(-5), createdAt: isoAt(-10, 2, 0), paidAt: isoAt(-5, 2, 0) },
    { id: 'inv_smp_002', tenantId: tenantA, schoolId: smpId, studentId: 'std_smp_002', invoiceNumber: 'INV-SMP/2026/12/002', title: 'SPP SMP Nusantara Desember 2026', amountDue: 1100000, amountPaid: 0, status: 'UNPAID', dueDate: isoDay(-1), createdAt: isoAt(-10, 2, 0) },
    { id: 'inv_sma_001', tenantId: tenantA, schoolId: smaId, studentId: 'std_sma_001', invoiceNumber: 'INV-SMA/2026/12/001', title: 'SPP SMA Nusantara Desember 2026', amountDue: 1350000, amountPaid: 1350000, status: 'PAID', dueDate: isoDay(-4), createdAt: isoAt(-9, 2, 0), paidAt: isoAt(-4, 2, 0) },
    { id: 'inv_mnd_002', tenantId: tenantB, schoolId: mandiriId, studentId: 'std_mandiri_002', invoiceNumber: 'INV-MND/2026/12/002', title: 'SPP SMA Mandiri Harapan Desember 2026', amountDue: 1200000, amountPaid: 1200000, status: 'PAID', dueDate: isoDay(-3), createdAt: isoAt(-8, 2, 0), paidAt: isoAt(-3, 2, 0) },
    { id: 'inv_mnd_003', tenantId: tenantB, schoolId: mandiriId, studentId: 'std_mandiri_003', invoiceNumber: 'INV-MND/2026/12/003', title: 'SPP & Lab Riset Desember 2026', amountDue: 1450000, amountPaid: 750000, status: 'PARTIAL', dueDate: isoDay(-1), createdAt: isoAt(-8, 2, 0) }
  );

  // ---------------------------------------------------------------------------
  // 9. Wallets, Canteen Menu, Orders, Canteen Gateway Payments & Smart Cards (M12-M14)
  // ---------------------------------------------------------------------------
  const extraWallets: Array<[string, string, string, number, number, boolean]> = [
    ['wal_sd_002', tenantA, 'std_002', 185000, 50000, false],
    ['wal_sd_003', tenantA, 'std_003', 92000, 40000, false],
    ['wal_sd_004', tenantA, 'std_004', 240000, 60000, false],
    ['wal_sd_005', tenantA, 'std_005', 110000, 45000, false],
    ['wal_sd_006', tenantA, 'std_006', 175000, 50000, false],
    ['wal_sd_007', tenantA, 'std_007', 210000, 65000, false],
    ['wal_sd_008', tenantA, 'std_008', 45000, 35000, true],
  ];
  for (const [id, tId, studentId, balance, dailySpendingLimit, isFrozen] of extraWallets) {
    db.walletAccounts.push({ id, tenantId: tId, schoolId: sdId, studentId, balance, dailySpendingLimit, isFrozen, updatedAt: now });
  }
  db.walletAccounts.push(
    { id: 'wal_smp_001', tenantId: tenantA, schoolId: smpId, studentId: 'std_smp_001', balance: 220000, dailySpendingLimit: 75000, isFrozen: false, updatedAt: now },
    { id: 'wal_sma_001', tenantId: tenantA, schoolId: smaId, studentId: 'std_sma_001', balance: 310000, dailySpendingLimit: 100000, isFrozen: false, updatedAt: now },
    { id: 'wal_mnd_002', tenantId: tenantB, schoolId: mandiriId, studentId: 'std_mandiri_002', balance: 275000, dailySpendingLimit: 80000, isFrozen: false, updatedAt: now }
  );

  db.walletTransactions.push(
    { id: 'wtx_003', tenantId: tenantA, schoolId: sdId, walletId: 'wal_sd_002', studentId: 'std_002', type: 'TOPUP', amount: 250000, description: 'Top-up Virtual Account BCA oleh Wali Murid', referenceId: 'VA-BCA-20261201', createdAt: isoAt(-4, 2, 0) },
    { id: 'wtx_004', tenantId: tenantA, schoolId: sdId, walletId: 'wal_sd_002', studentId: 'std_002', type: 'PAYMENT', amount: 23000, description: 'Pembelian Makan Siang Kantin Sehat', referenceId: 'CANTEEN/202612/012', createdAt: isoAt(-2, 5, 10) },
    { id: 'wtx_005', tenantId: tenantA, schoolId: sdId, walletId: 'wal_kenji_001', studentId: 'std_001', type: 'PAYMENT', amount: 18000, description: 'Pembelian Soto Ayam & Jus Mangga', referenceId: 'CANTEEN/202612/018', createdAt: isoAt(-1, 5, 20) },
    { id: 'wtx_006', tenantId: tenantA, schoolId: sdId, walletId: 'wal_sd_003', studentId: 'std_003', type: 'TOPUP', amount: 150000, description: 'Top-up Tunai di Loket Tata Usaha', referenceId: 'TU-CASH-20261202', createdAt: isoAt(-3, 1, 45) },
    { id: 'wtx_007', tenantId: tenantA, schoolId: sdId, walletId: 'wal_sd_004', studentId: 'std_004', type: 'REFUND', amount: 12000, description: 'Pengembalian pesanan kantin batal (stok habis)', referenceId: 'REFUND/202612/002', createdAt: isoAt(-1, 6, 0) },
    { id: 'wtx_mnd_001', tenantId: tenantB, schoolId: mandiriId, walletId: 'wal_mandiri_001', studentId: 'std_mandiri_001', type: 'TOPUP', amount: 200000, description: 'Top-up Dompet Kantin Tenant B', referenceId: 'MND-TOP-001', createdAt: isoAt(-2, 2, 0) }
  );

  db.canteenItems.push(
    { id: 'can_005', tenantId: tenantA, schoolId: sdId, name: 'Soto Ayam Kampung + Nasi Hangat', price: 16000, stock: 35, category: 'FOOD', isAvailable: true },
    { id: 'can_006', tenantId: tenantA, schoolId: sdId, name: 'Bento Ayam Teriyaki & Sayur Brokoli', price: 18000, stock: 30, category: 'FOOD', isAvailable: true },
    { id: 'can_007', tenantId: tenantA, schoolId: sdId, name: 'Jus Mangga Harum Manis Tanpa Gula Tambahan', price: 9000, stock: 45, category: 'BEVERAGE', isAvailable: true },
    { id: 'can_008', tenantId: tenantA, schoolId: sdId, name: 'Roti Bakar Keju Susu Gandum', price: 8000, stock: 50, category: 'SNACK', isAvailable: true },
    { id: 'can_009', tenantId: tenantA, schoolId: sdId, name: 'Salad Buah Segar Yogurt Madu', price: 10000, stock: 28, category: 'SNACK', isAvailable: true },
    { id: 'can_010', tenantId: tenantA, schoolId: sdId, name: 'Puding Coklat Susu Rendah Gula', price: 5000, stock: 40, category: 'SNACK', isAvailable: true },
    // SMP, SMA & Tenant B
    { id: 'can_smp_001', tenantId: tenantA, schoolId: smpId, name: 'Nasi Ayam Geprek Sambal Matah', price: 18000, stock: 50, category: 'FOOD', isAvailable: true },
    { id: 'can_smp_002', tenantId: tenantA, schoolId: smpId, name: 'Es Jeruk Peras Murni', price: 7000, stock: 60, category: 'BEVERAGE', isAvailable: true },
    { id: 'can_sma_001', tenantId: tenantA, schoolId: smaId, name: 'Rice Bowl Chicken Katsu', price: 22000, stock: 45, category: 'FOOD', isAvailable: true },
    { id: 'can_mnd_001', tenantId: tenantB, schoolId: mandiriId, name: 'Nasi Goreng Kampung Sehat', price: 17000, stock: 40, category: 'FOOD', isAvailable: true },
    { id: 'can_mnd_002', tenantId: tenantB, schoolId: mandiriId, name: 'Matcha Latte Rendah Gula', price: 12000, stock: 35, category: 'BEVERAGE', isAvailable: true }
  );

  db.canteenOrders.push(
    { id: 'cord_002', tenantId: tenantA, schoolId: sdId, studentId: 'std_002', items: [{ itemId: 'can_005', name: 'Soto Ayam Kampung + Nasi Hangat', qty: 1, price: 16000 }, { itemId: 'can_007', name: 'Jus Mangga Harum Manis Tanpa Gula Tambahan', qty: 1, price: 9000 }], totalAmount: 25000, paymentMethod: 'WALLET', paymentStatus: 'PAID', createdAt: isoAt(-2, 5, 10) },
    { id: 'cord_003', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', items: [{ itemId: 'can_006', name: 'Bento Ayam Teriyaki & Sayur Brokoli', qty: 1, price: 18000 }, { itemId: 'can_004', name: 'Air Mineral Pegunungan 600ml', qty: 1, price: 4000 }], totalAmount: 22000, paymentMethod: 'WALLET', paymentStatus: 'PAID', createdAt: isoAt(-1, 5, 15) },
    { id: 'cord_004', tenantId: tenantA, schoolId: sdId, studentId: 'std_004', items: [{ itemId: 'can_009', name: 'Salad Buah Segar Yogurt Madu', qty: 1, price: 10000 }, { itemId: 'can_008', name: 'Roti Bakar Keju Susu Gandum', qty: 1, price: 8000 }], totalAmount: 18000, paymentMethod: 'CASH', paymentStatus: 'PAID', createdAt: isoAt(-1, 5, 40) },
    { id: 'cord_005', tenantId: tenantA, schoolId: sdId, studentId: 'std_001', items: [{ itemId: 'can_002', name: 'Sandwich Gandum Isi Daging & Selada', qty: 1, price: 12000 }, { itemId: 'can_010', name: 'Puding Coklat Susu Rendah Gula', qty: 1, price: 5000 }], totalAmount: 17000, paymentMethod: 'WALLET', paymentStatus: 'PAID', createdAt: isoAt(0, 3, 20) },
    { id: 'cord_mnd_001', tenantId: tenantB, schoolId: mandiriId, studentId: 'std_mandiri_001', items: [{ itemId: 'can_mnd_001', name: 'Nasi Goreng Kampung Sehat', qty: 1, price: 17000 }], totalAmount: 17000, paymentMethod: 'WALLET', paymentStatus: 'PAID', createdAt: isoAt(-1, 5, 0) }
  );

  // Settled & cancelled Canteen Gateway payments (NO PENDING for std_001 so checkout concurrency tests pass)
  db.canteenPayments.push(
    {
      id: 'canpay-demo-001',
      tenantId: tenantA,
      schoolId: sdId,
      studentId: 'std_001',
      items: [{ itemId: 'can_006', name: 'Bento Ayam Teriyaki & Sayur Brokoli', price: 18000, qty: 1 }, { itemId: 'can_007', name: 'Jus Mangga Harum Manis Tanpa Gula Tambahan', price: 9000, qty: 1 }],
      amount: 27000,
      status: 'PAID',
      checkoutState: 'READY',
      providerStatus: 'settlement',
      createdAt: isoAt(-3, 4, 30),
      checkedAt: isoAt(-3, 4, 32),
      paidAt: isoAt(-3, 4, 32),
    },
    {
      id: 'canpay-demo-002',
      tenantId: tenantA,
      schoolId: sdId,
      studentId: 'std_002',
      items: [{ itemId: 'can_001', name: 'Nasi Kuning Komplit + Telur Balado', price: 15000, qty: 1 }, { itemId: 'can_003', name: 'Susu UHT Coklat 200ml', price: 6000, qty: 1 }],
      amount: 21000,
      status: 'PAID',
      checkoutState: 'READY',
      providerStatus: 'settlement',
      createdAt: isoAt(-2, 4, 50),
      checkedAt: isoAt(-2, 4, 52),
      paidAt: isoAt(-2, 4, 52),
    },
    {
      id: 'canpay-demo-003',
      tenantId: tenantA,
      schoolId: sdId,
      studentId: 'std_004',
      items: [{ itemId: 'can_008', name: 'Roti Bakar Keju Susu Gandum', price: 8000, qty: 2 }],
      amount: 16000,
      status: 'CANCELLED',
      checkoutState: 'READY',
      providerStatus: 'expire',
      createdAt: isoAt(-1, 3, 0),
      checkedAt: isoAt(-1, 3, 20),
      releasedAt: isoAt(-1, 3, 20),
    }
  );

  db.smartCards.push(
    { id: 'sc_002', tenantId: tenantA, schoolId: sdId, studentId: 'std_002', cardUid: 'NFC-SDN-882191', qrToken: 'EDUMORA_TOKEN_NADIA_2026', status: 'ACTIVE', issuedAt: isoAt(-90, 2, 0), lastUsedAt: isoAt(0, 0, 5) },
    { id: 'sc_003', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', cardUid: 'NFC-SDN-882192', qrToken: 'EDUMORA_TOKEN_BAGAS_2026', status: 'ACTIVE', issuedAt: isoAt(-90, 2, 0), lastUsedAt: isoAt(0, 0, 18) },
    { id: 'sc_004', tenantId: tenantA, schoolId: sdId, studentId: 'std_004', cardUid: 'NFC-SDN-882193', qrToken: 'EDUMORA_TOKEN_KIRANA_2026', status: 'ACTIVE', issuedAt: isoAt(-90, 2, 0), lastUsedAt: isoAt(-1, 5, 40) },
    { id: 'sc_005', tenantId: tenantA, schoolId: sdId, studentId: 'std_005', cardUid: 'NFC-SDN-882194', qrToken: 'EDUMORA_TOKEN_RAFI_2026', status: 'ACTIVE', issuedAt: isoAt(-90, 2, 0), lastUsedAt: isoAt(0, 0, 2) },
    { id: 'sc_006', tenantId: tenantA, schoolId: sdId, studentId: 'std_008', cardUid: 'NFC-SDN-882197', qrToken: 'EDUMORA_TOKEN_CALISTA_2026', status: 'BLOCKED', issuedAt: isoAt(-90, 2, 0), lastUsedAt: isoAt(-5, 3, 0) },
    { id: 'sc_mnd_001', tenantId: tenantB, schoolId: mandiriId, studentId: 'std_mandiri_001', cardUid: 'NFC-MND-441001', qrToken: 'EDUMORA_TOKEN_FARHAN_2026', status: 'ACTIVE', issuedAt: isoAt(-60, 2, 0), lastUsedAt: isoAt(-1, 4, 0) }
  );

  // ---------------------------------------------------------------------------
  // 10. School Events & Extracurriculars (M25) — Anchored in Current Month!
  // ---------------------------------------------------------------------------
  const todayDay = new Date().getUTCDate();
  const pastDay = Math.max(1, todayDay - 2);
  const laterDay1 = Math.min(28, todayDay + 7 <= 28 ? todayDay + 7 : Math.max(1, todayDay - 4));
  const laterDay2 = Math.min(28, todayDay + 9 <= 28 ? todayDay + 9 : Math.max(1, todayDay - 3));
  const laterDay3 = Math.min(28, todayDay + 12 <= 28 ? todayDay + 12 : Math.max(1, todayDay - 1));
  const laterDay4 = Math.min(28, todayDay + 15 <= 28 ? todayDay + 15 : 28);

  db.schoolEvents.push(
    {
      id: 'evt_sd_001',
      tenantId: tenantA,
      schoolId: sdId,
      title: 'Olimpiade Sains & Robotika Nusantara 2026',
      description: 'Kompetisi eksperimen STEM, perakitan robot edukasi, dan cerdas cermat sains antar kelas dengan juri dosen ITB & UI.',
      kind: 'EVENT',
      startAt: currentMonthIso(laterDay1, 1, 0),
      endAt: currentMonthIso(laterDay1, 7, 0),
      capacity: 60,
      ticketPrice: 25000,
      requiresGuardianConsent: true,
      status: 'OPEN',
      createdAt: isoAt(-10, 2, 0),
    },
    {
      id: 'evt_sd_002',
      tenantId: tenantA,
      schoolId: sdId,
      title: 'Ekstrakurikuler Klub Koding & Robotika Anak',
      description: 'Pertemuan mingguan pemrograman visual Scratch, micro:bit, dan logika komputasional untuk siswa kelas 4–6.',
      kind: 'EXTRACURRICULAR',
      startAt: currentMonthIso(laterDay2, 7, 0),
      endAt: currentMonthIso(laterDay2, 9, 0),
      capacity: 30,
      ticketPrice: 0,
      requiresGuardianConsent: false,
      status: 'OPEN',
      createdAt: isoAt(-12, 2, 0),
    },
    {
      id: 'evt_sd_003',
      tenantId: tenantA,
      schoolId: sdId,
      title: 'Festival Literasi & Pentas Seni Akhir Semester',
      description: 'Pameran karya tulis siswa, bedah buku cerita anak, paduan suara, dan tari tradisional Nusantara bersama orang tua.',
      kind: 'EVENT',
      startAt: currentMonthIso(laterDay3, 1, 30),
      endAt: currentMonthIso(laterDay3, 6, 30),
      capacity: 200,
      ticketPrice: 0,
      requiresGuardianConsent: true,
      status: 'OPEN',
      createdAt: isoAt(-8, 2, 0),
    },
    {
      id: 'evt_sd_004',
      tenantId: tenantA,
      schoolId: sdId,
      title: 'Kemah Bakti Pramuka Penggalang & Jelajah Alam',
      description: 'Pelatihan kemandirian, tali-temali, P3K, dan api unggun di Bumi Perkemahan Cibubur dengan pendampingan pembina.',
      kind: 'EXTRACURRICULAR',
      startAt: currentMonthIso(laterDay4, 0, 30),
      endAt: currentMonthIso(laterDay4, 10, 0),
      capacity: 80,
      ticketPrice: 50000,
      requiresGuardianConsent: true,
      status: 'OPEN',
      createdAt: isoAt(-6, 2, 0),
    },
    {
      id: 'evt_sd_005',
      tenantId: tenantA,
      schoolId: sdId,
      title: 'Market Day P5 Kewirausahaan Siswa',
      description: 'Praktik kewirausahaan kuliner sehat dan kerajinan daur ulang menggunakan transaksi dompet digital Edumora.',
      kind: 'EVENT',
      startAt: currentMonthIso(pastDay, 1, 0),
      endAt: currentMonthIso(pastDay, 5, 0),
      capacity: 150,
      ticketPrice: 0,
      requiresGuardianConsent: true,
      status: 'CLOSED',
      createdAt: isoAt(-15, 2, 0),
    },
    {
      id: 'evt_smp_001',
      tenantId: tenantA,
      schoolId: smpId,
      title: 'Science Fair & Debat Bahasa Inggris SMP Nusantara',
      description: 'Ajang presentasi riset ilmiah remaja dan lomba debat parlementer tingkat sekolah.',
      kind: 'EVENT',
      startAt: currentMonthIso(laterDay2, 2, 0),
      endAt: currentMonthIso(laterDay2, 7, 0),
      capacity: 100,
      ticketPrice: 0,
      requiresGuardianConsent: true,
      status: 'OPEN',
      createdAt: isoAt(-5, 2, 0),
    },
    {
      id: 'evt_mnd_001',
      tenantId: tenantB,
      schoolId: mandiriId,
      title: 'Hackathon Inovasi Pelajar Mandiri Harapan',
      description: 'Kompetisi pengembangan aplikasi solusi lingkungan dan edukasi selama 8 jam.',
      kind: 'EVENT',
      startAt: currentMonthIso(laterDay2, 1, 0),
      endAt: currentMonthIso(laterDay2, 9, 0),
      capacity: 60,
      ticketPrice: 0,
      requiresGuardianConsent: true,
      status: 'OPEN',
      createdAt: isoAt(-4, 2, 0),
    }
  );

  // NOTE: Index [0] MUST have status: 'CANCELLED' to preserve tests/saas-events.ts line 35 invariant,
  // and std_001 registrations are placed outside [+1d..+5d] so studentConflict never triggers in tests.
  db.eventRegistrations.push(
    {
      id: 'evreg_000',
      tenantId: tenantA,
      schoolId: sdId,
      eventId: 'evt_sd_005',
      studentId: 'std_003',
      registeredBy: 'usr_parent_bagas',
      guardianId: 'grd_lestari',
      consentAt: isoAt(-14, 2, 0),
      status: 'CANCELLED',
      createdAt: isoAt(-14, 2, 0),
    },
    {
      id: 'evreg_001',
      tenantId: tenantA,
      schoolId: sdId,
      eventId: 'evt_sd_005',
      studentId: 'std_001',
      registeredBy: 'usr_parent_sarah',
      guardianId: 'grd_sarah',
      consentAt: isoAt(-12, 3, 0),
      status: 'ATTENDED',
      createdAt: isoAt(-12, 3, 0),
    },
    {
      id: 'evreg_002',
      tenantId: tenantA,
      schoolId: sdId,
      eventId: 'evt_sd_005',
      studentId: 'std_002',
      registeredBy: 'usr_parent_nadia',
      guardianId: 'grd_hendra',
      consentAt: isoAt(-12, 4, 0),
      status: 'ATTENDED',
      createdAt: isoAt(-12, 4, 0),
    },
    {
      id: 'evreg_003',
      tenantId: tenantA,
      schoolId: sdId,
      eventId: 'evt_sd_001',
      studentId: 'std_002',
      registeredBy: 'usr_parent_nadia',
      guardianId: 'grd_hendra',
      consentAt: isoAt(-5, 2, 0),
      status: 'REGISTERED',
      createdAt: isoAt(-5, 2, 0),
    },
    {
      id: 'evreg_004',
      tenantId: tenantA,
      schoolId: sdId,
      eventId: 'evt_sd_002',
      studentId: 'std_001',
      registeredBy: 'usr_student_kenji',
      status: 'REGISTERED',
      createdAt: isoAt(-4, 3, 0),
    },
    {
      id: 'evreg_005',
      tenantId: tenantA,
      schoolId: sdId,
      eventId: 'evt_sd_003',
      studentId: 'std_004',
      registeredBy: 'usr_sd_principal',
      status: 'REGISTERED',
      createdAt: isoAt(-3, 2, 0),
    },
    {
      id: 'evreg_mnd_001',
      tenantId: tenantB,
      schoolId: mandiriId,
      eventId: 'evt_mnd_001',
      studentId: 'std_mandiri_001',
      registeredBy: 'usr_mandiri_principal',
      status: 'REGISTERED',
      createdAt: isoAt(-2, 2, 0),
    }
  );

  // ---------------------------------------------------------------------------
  // 11. Secure Media Storage Assets (M45) — Real Downloadable PDF & PNG Blobs
  // ---------------------------------------------------------------------------
  const registerDemoMedia = (
    id: string,
    tenantId: string,
    schoolId: string,
    name: string,
    contentType: 'application/pdf' | 'image/png',
    buffer: Buffer,
    createdBy: string,
    offsetDays: number,
    archived = false
  ) => {
    const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
    const objectKey = `tenant/${tenantId}/school/${schoolId}/${sha256}`;
    seedDemoMediaBlob(objectKey, buffer);
    db.mediaAssets.push({
      id,
      tenantId,
      schoolId,
      objectKey,
      name,
      contentType,
      size: buffer.length,
      sha256,
      createdBy,
      createdAt: isoAt(offsetDays, 3, 0),
      ...(archived ? { deletedAt: isoAt(-2, 4, 0), purgeAfter: isoAt(28, 4, 0) } : {}),
    });
  };

  registerDemoMedia(
    'med_sd_001', tenantA, sdId,
    'Kalender-Akademik-SD-Nusantara-2026-2027.pdf', 'application/pdf',
    makeMinimalPdf('Kalender Akademik SD Nusantara 2026/2027', 'Semester Ganjil dan Genap - Yayasan Pendidikan Nusantara'),
    'usr_sd_principal', -18
  );
  registerDemoMedia(
    'med_sd_002', tenantA, sdId,
    'Pedoman-Kurikulum-Merdeka-dan-P5.pdf', 'application/pdf',
    makeMinimalPdf('Pedoman Kurikulum Merdeka & P5', 'Panduan asesmen formatif, proyek penguatan profil pelajar Pancasila'),
    'usr_teacher_budi', -12
  );
  registerDemoMedia(
    'med_sd_003', tenantA, sdId,
    'SOP-Keselamatan-dan-Evakuasi-Sekolah.pdf', 'application/pdf',
    makeMinimalPdf('SOP Keselamatan & Evakuasi Sekolah', 'Prosedur tanggap darurat gempa, kebakaran, dan titik kumpul lapangan'),
    'usr_sd_staff_tu', -7
  );
  registerDemoMedia(
    'med_sd_004', tenantA, sdId,
    'Banner-PPDB-SD-Nusantara-2027.png', 'image/png',
    DEMO_PNG_BUFFER,
    'usr_sd_staff_tu', -3
  );
  registerDemoMedia(
    'med_sd_005', tenantA, sdId,
    'Arsip-Edaran-Rapat-Wali-2025.pdf', 'application/pdf',
    makeMinimalPdf('Arsip Edaran Rapat Wali 2025', 'Dokumen arsip tahun ajaran sebelumnya dalam masa retensi 30 hari'),
    'usr_sd_principal', -25, true
  );
  registerDemoMedia(
    'med_smp_001', tenantA, smpId,
    'Panduan-Ekstrakurikuler-SMP-Nusantara.pdf', 'application/pdf',
    makeMinimalPdf('Panduan Ekstrakurikuler SMP Nusantara', 'Daftar klub sains, robotika, debat bahasa Inggris, dan pramuka'),
    'usr_smp_principal', -9
  );
  registerDemoMedia(
    'med_mnd_001', tenantB, mandiriId,
    'Silabus-Riset-STEM-SMA-Mandiri-Harapan.pdf', 'application/pdf',
    makeMinimalPdf('Silabus Riset STEM SMA Mandiri Harapan', 'Kurikulum laboratorium sains dan pemrograman terapan'),
    'usr_mandiri_principal', -6
  );

  // ---------------------------------------------------------------------------
  // 12. Announcements, Broadcast Outbox & Workspace Preferences (M20)
  // ---------------------------------------------------------------------------
  db.announcements.push(
    { id: 'anc_003', tenantId: tenantA, schoolId: sdId, title: 'Rapat Koordinasi Kurikulum & Persiapan Rapor Digital', content: 'Seluruh wali kelas dan guru bidang studi dimohon melengkapi entri nilai sumatif sebelum hari Jumat pukul 15:00 WIB.', targetRole: 'TEACHERS', authorName: 'Dra. Sri Wahyuni, M.Pd.', publishedAt: isoAt(-2, 2, 0), isPinned: true },
    { id: 'anc_004', tenantId: tenantA, schoolId: sdId, title: 'Lomba Literasi & Tantangan Membaca 5 Buku Bulan Ini', content: 'Siswa dengan jumlah bacaan dan ulasan buku terbaik di perpustakaan akan mendapatkan piala Duta Literasi SD Nusantara.', targetRole: 'STUDENTS', authorName: 'Dewi Kartika, S.I.Pust.', publishedAt: isoAt(-1, 3, 0), isPinned: false },
    { id: 'anc_005', tenantId: tenantA, schoolId: sdId, title: 'Pembayaran SPP & Top-Up Dompet Kantin Tanpa Antre', content: 'Wali murid kini dapat memantau tagihan SPP dan mengatur limit harian dompet digital anak langsung melalui Portal Orang Tua.', targetRole: 'PARENTS', authorName: 'Maya Puspita, S.Ak.', publishedAt: isoAt(-1, 4, 30), isPinned: false },
    { id: 'anc_smp_001', tenantId: tenantA, schoolId: smpId, title: 'Pembukaan Pendaftaran Science Fair SMP Nusantara', content: 'Setiap tim kelas 7 dan 8 wajib mengajukan proposal riset paling lambat akhir pekan ini.', targetRole: 'ALL', authorName: 'Drs. H. Suryadi, M.Pd.', publishedAt: isoAt(-2, 2, 0), isPinned: true },
    { id: 'anc_sma_001', tenantId: tenantA, schoolId: smaId, title: 'Tryout UTBK-SNBT Berbasis CBT Gelombang 1', content: 'Siswa kelas XI dan XII mengikuti simulasi CBT di laboratorium komputer sesuai jadwal sesi.', targetRole: 'ALL', authorName: 'Dr. Ratna Dewi, M.Si.', publishedAt: isoAt(-1, 2, 0), isPinned: true },
    { id: 'anc_mnd_001', tenantId: tenantB, schoolId: mandiriId, title: 'Jadwal Seminar Riset Pelajar SMA Mandiri Harapan', content: 'Seluruh peserta kelas X-A Riset dan XI-A STEM mempresentasikan prototipe di Auditorium Utama.', targetRole: 'ALL', authorName: 'H. Ridwan Kamil, M.Ed.', publishedAt: isoAt(-1, 2, 0), isPinned: true }
  );

  // Include direct messages targeted by userId so Workspace Inbox SSE bell has unread messages for every demo role!
  db.broadcastOutbox.push(
    { id: 'bc_002', tenantId: tenantA, schoolId: sdId, channel: 'EMAIL', recipientName: 'Dra. Sri Wahyuni, M.Pd.', recipientTarget: 'usr_sd_principal', message: 'Rekap kehadiran harian SD Nusantara hari ini mencapai 96.8% dengan 2 pengajuan cuti staf menunggu persetujuan.', status: 'SENT', deliveryMode: 'DEMO', sentAt: isoAt(0, 1, 15) },
    { id: 'bc_003', tenantId: tenantA, schoolId: sdId, channel: 'PUSH', recipientName: 'Budi Pratama, S.Pd.', recipientTarget: 'usr_teacher_budi', message: 'Pengingat: 2 pengumpulan tugas LMS Kelas 5-A siap dinilai dan jadwal pertemuan wali murid telah terkonfirmasi.', status: 'SENT', deliveryMode: 'DEMO', sentAt: isoAt(0, 1, 30) },
    { id: 'bc_004', tenantId: tenantA, schoolId: sdId, channel: 'PUSH', recipientName: 'Kenji Pratama', recipientTarget: 'usr_student_kenji', message: 'Ujian CBT IPA & Bahasa Indonesia telah dibuka! Cek jadwal pelajaran dan tugas proyek Scratch di portalmu.', status: 'SENT', deliveryMode: 'DEMO', sentAt: isoAt(0, 1, 45) },
    { id: 'bc_005', tenantId: tenantA, schoolId: sdId, channel: 'WHATSAPP', recipientName: 'Sarah Marlina', recipientTarget: 'usr_parent_sarah', message: 'Rapor Tengah Semester ananda Kenji Pratama telah diterbitkan (Rata-rata 90.5 / Sangat Baik). Silakan lihat di Portal Orang Tua.', status: 'SENT', deliveryMode: 'DEMO', sentAt: isoAt(0, 2, 0) },
    { id: 'bc_006', tenantId: tenantA, schoolId: sdId, channel: 'EMAIL', recipientName: 'Prof. Bambang Sudirman', recipientTarget: 'usr_yayasan_admin', message: 'Laporan konsolidasi keuangan dan keterisian kuota PPDB 3 unit sekolah Yayasan Pendidikan Nusantara telah diperbarui.', status: 'SENT', deliveryMode: 'DEMO', sentAt: isoAt(-1, 6, 0) },
    { id: 'bc_007', tenantId: tenantA, schoolId: sdId, channel: 'WHATSAPP', recipientName: 'Hendra Gunawan (Wali Nadia)', recipientTarget: '081288990011', message: 'Pengingat SPP November 2026 untuk ananda Nadia Salsabila sebesar Rp 850.000.', status: 'QUEUED', deliveryMode: 'DEMO', sentAt: isoAt(-1, 3, 0) },
    { id: 'bc_mnd_001', tenantId: tenantB, schoolId: mandiriId, channel: 'EMAIL', recipientName: 'H. Ridwan Kamil, M.Ed.', recipientTarget: 'usr_mandiri_principal', message: 'Ringkasan akademik mingguan SMA Mandiri Harapan Bandung: rata-rata kehadiran 97.4%.', status: 'SENT', deliveryMode: 'DEMO', sentAt: isoAt(0, 1, 20) }
  );

  db.workspacePreferences.push(
    { id: 'wpref_001', tenantId: tenantA, schoolId: sdId, userId: 'usr_sd_principal', readIds: ['announcement:anc_002'], channels: { EMAIL: true, WHATSAPP: true, PUSH: true } },
    { id: 'wpref_002', tenantId: tenantA, schoolId: sdId, userId: 'usr_teacher_budi', readIds: [], channels: { EMAIL: true, WHATSAPP: true, PUSH: true } },
    { id: 'wpref_003', tenantId: tenantA, schoolId: sdId, userId: 'usr_student_kenji', readIds: [], channels: { EMAIL: true, WHATSAPP: false, PUSH: true } },
    { id: 'wpref_004', tenantId: tenantA, schoolId: sdId, userId: 'usr_parent_sarah', readIds: [], channels: { EMAIL: true, WHATSAPP: true, PUSH: true } }
  );

  // ---------------------------------------------------------------------------
  // 13. School Websites (M24) & PPDB Admissions (M15)
  // ---------------------------------------------------------------------------
  db.schoolWebsites.push(
    {
      id: 'web_smp_nusantara',
      tenantId: tenantA,
      schoolId: smpId,
      domain: 'smp.yayasannusantara.sch.id',
      theme: 'MODERN',
      siteTitle: 'SMP Nusantara Jakarta — Unggul dalam Sains, Bahasa, dan Karakter',
      heroTitle: 'Membentuk Pelajar Kritis, Kolaboratif, dan Berwawasan Global',
      heroSubtitle: 'Program unggulan riset remaja, robotika terapan, dan pembinaan karakter berbasis Kurikulum Merdeka.',
      aboutText: 'SMP Nusantara Jakarta mengintegrasikan pembelajaran berbasis proyek STEM, penguasaan literasi bilingual, serta pembinaan prestasi akademik dan non-akademik tingkat nasional.',
      contactPhone: '021-3456790',
      contactEmail: 'info@smp.yayasannusantara.sch.id',
      publishedVersion: 2,
      isPublished: true,
      updatedAt: now,
    },
    {
      id: 'web_sma_nusantara',
      tenantId: tenantA,
      schoolId: smaId,
      domain: 'sma.yayasannusantara.sch.id',
      theme: 'FORMAL',
      siteTitle: 'SMA Nusantara Jakarta — Sekolah Riset & Persiapan Perguruan Tinggi Terbaik',
      heroTitle: 'Meraih Masa Depan Akademik Gemilang di Kampus Impian',
      heroSubtitle: 'Pendampingan karier, laboratorium sains berstandar universitas, dan 96% lulusan diterima di PTN/kampus luar negeri.',
      aboutText: 'SMA Nusantara Jakarta membekali peserta didik dengan kompetensi riset ilmiah, kepemimpinan organisasi, dan kesiapan karier global.',
      contactPhone: '021-3456791',
      contactEmail: 'admisi@sma.yayasannusantara.sch.id',
      publishedVersion: 1,
      isPublished: true,
      updatedAt: now,
    }
  );

  db.admissionPeriods.push(
    { id: 'adm_per_2027_g2', tenantId: tenantA, schoolId: sdId, title: 'PPDB Gelombang 2 & Jalur Prestasi 2027/2028', academicYear: '2027/2028', startDate: '2027-01-05', endDate: '2027-03-31', quota: 60, isOpen: true },
    { id: 'adm_per_smp_2027', tenantId: tenantA, schoolId: smpId, title: 'PPDB SMP Nusantara Jakarta 2027/2028', academicYear: '2027/2028', startDate: '2026-11-01', endDate: '2027-02-28', quota: 160, isOpen: true },
    { id: 'adm_per_mnd_2027', tenantId: tenantB, schoolId: mandiriId, title: 'PPDB SMA Mandiri Harapan Bandung 2027/2028', academicYear: '2027/2028', startDate: '2026-11-01', endDate: '2027-03-15', quota: 140, isOpen: true }
  );

  db.admissionApplications.push(
    { id: 'app_003', tenantId: tenantA, schoolId: sdId, periodId: 'adm_per_2027', registrationNumber: 'REG-PPDB/2027/003', candidateName: 'Mikhail Zidan Pratama', candidateNisn: '0139887768', guardianName: 'Faisal Hakim', guardianPhone: '081399887769', chosenLevel: 'SD', status: 'SUBMITTED', submittedAt: isoAt(-2, 3, 0) },
    { id: 'app_004', tenantId: tenantA, schoolId: sdId, periodId: 'adm_per_2027', registrationNumber: 'REG-PPDB/2027/004', candidateName: 'Clarissa Anindya Putri', candidateNisn: '0139887769', guardianName: 'Bambang Trihatmodjo', guardianPhone: '081399887770', chosenLevel: 'SD', status: 'ENROLLED', enrolledStudentId: 'std_004', submittedAt: isoAt(-15, 2, 0) },
    { id: 'app_005', tenantId: tenantA, schoolId: sdId, periodId: 'adm_per_2027', registrationNumber: 'REG-PPDB/2027/005', candidateName: 'Galang Prakoso', candidateNisn: '0139887770', guardianName: 'Agus Setiawan', guardianPhone: '081399887771', chosenLevel: 'SD', status: 'SUBMITTED', submittedAt: isoAt(-1, 4, 0) },
    { id: 'app_006', tenantId: tenantA, schoolId: sdId, periodId: 'adm_per_2027', registrationNumber: 'REG-PPDB/2027/006', candidateName: 'Hana Safira Ramadhani', candidateNisn: '0139887771', guardianName: 'Dian Permatasari', guardianPhone: '081399887772', chosenLevel: 'SD', status: 'REJECTED', submittedAt: isoAt(-9, 3, 0) },
    { id: 'app_smp_001', tenantId: tenantA, schoolId: smpId, periodId: 'adm_per_smp_2027', registrationNumber: 'REG-SMP/2027/001', candidateName: 'Naufal Dzaky Rahman', candidateNisn: '0119001122', guardianName: 'Yusuf Rahman', guardianPhone: '081255667788', chosenLevel: 'SMP', status: 'VERIFIED', submittedAt: isoAt(-3, 2, 0) },
    { id: 'app_mnd_001', tenantId: tenantB, schoolId: mandiriId, periodId: 'adm_per_mnd_2027', registrationNumber: 'REG-MND/2027/001', candidateName: 'Kayla Salsabila Putri', candidateNisn: '0109003344', guardianName: 'Rudi Hartono', guardianPhone: '081366778899', chosenLevel: 'SMA', status: 'ACCEPTED', submittedAt: isoAt(-4, 2, 0) }
  );

  // ---------------------------------------------------------------------------
  // 14. HR & Payroll (M16)
  // ---------------------------------------------------------------------------
  db.employees.push(
    { id: 'emp_002', tenantId: tenantA, schoolId: sdId, userId: 'usr_sd_principal', nip: '197608142002122001', position: 'Kepala Sekolah SD Nusantara', employmentType: 'PERMANENT', baseSalary: 11500000, bankAccount: 'Bank Mandiri 123-00-1122334-5', joinedDate: '2012-07-01' },
    { id: 'emp_003', tenantId: tenantA, schoolId: sdId, userId: 'usr_teacher_siti', nip: '198811202014022003', position: 'Guru Kelas 5 / Wali Kelas 5-B', employmentType: 'PERMANENT', baseSalary: 6200000, bankAccount: 'Bank BCA 522-0441122', joinedDate: '2019-07-01' },
    { id: 'emp_004', tenantId: tenantA, schoolId: sdId, userId: 'usr_teacher_ahmad', nip: '199103092017011004', position: 'Guru IPA, Koding & Wali Kelas 6-A', employmentType: 'PERMANENT', baseSalary: 6800000, bankAccount: 'Bank BNI 0441122990', joinedDate: '2020-07-01' },
    { id: 'emp_005', tenantId: tenantA, schoolId: sdId, userId: 'usr_sd_staff_tu', nip: '199004182018082005', position: 'Kepala Tata Usaha & Administrasi', employmentType: 'PERMANENT', baseSalary: 5800000, bankAccount: 'Bank Mandiri 123-00-5566778-9', joinedDate: '2021-01-04' },
    { id: 'emp_006', tenantId: tenantA, schoolId: sdId, userId: 'usr_librarian_dewi', nip: '199307252021012006', position: 'Pustakawan & Pengelola Literasi', employmentType: 'CONTRACT', baseSalary: 4800000, bankAccount: 'Bank BRI 0206-01-009911-50-1', joinedDate: '2022-07-01' },
    { id: 'emp_007', tenantId: tenantA, schoolId: sdId, userId: 'usr_finance_maya', nip: '199209122020032007', position: 'Bendahara & Analis Keuangan Sekolah', employmentType: 'PERMANENT', baseSalary: 6000000, bankAccount: 'Bank BCA 522-0887766', joinedDate: '2021-07-01' },
    { id: 'emp_mnd_001', tenantId: tenantB, schoolId: mandiriId, userId: 'usr_mandiri_teacher', nip: '198902152016011008', position: 'Koordinator Kurikulum & Guru Riset', employmentType: 'PERMANENT', baseSalary: 7200000, bankAccount: 'Bank Mandiri 130-00-8877665-1', joinedDate: '2019-07-01' }
  );

  db.staffAttendances.push(
    { id: 'satt_002', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_001', date: today, checkInTime: '06:42', checkOutTime: '15:15', status: 'PRESENT' },
    { id: 'satt_003', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_002', date: today, checkInTime: '06:35', checkOutTime: '16:00', status: 'PRESENT' },
    { id: 'satt_004', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_003', date: today, checkInTime: '06:50', checkOutTime: '15:20', status: 'PRESENT' },
    { id: 'satt_005', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_004', date: today, checkInTime: '07:12', checkOutTime: '15:40', status: 'LATE' },
    { id: 'satt_006', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_005', date: today, checkInTime: '06:58', checkOutTime: '15:30', status: 'PRESENT' },
    { id: 'satt_007', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_006', date: today, checkInTime: '07:02', checkOutTime: '15:10', status: 'PRESENT' },
    { id: 'satt_mnd_001', tenantId: tenantB, schoolId: mandiriId, employeeId: 'emp_mnd_001', date: today, checkInTime: '06:48', checkOutTime: '15:30', status: 'PRESENT' }
  );

  db.leaveRequests.push(
    { id: 'lvr_002', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_003', type: 'SICK', startDate: isoDay(2), endDate: isoDay(3), reason: 'Kontrol kesehatan rutin ke rumah sakit rujukan', status: 'PENDING' },
    { id: 'lvr_003', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_006', type: 'IMPORTANT', startDate: isoDay(5), endDate: isoDay(6), reason: 'Menghadiri wisuda saudara kandung di luar kota', status: 'PENDING' },
    { id: 'lvr_004', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_004', type: 'ANNUAL', startDate: isoDay(-10), endDate: isoDay(-9), reason: 'Cuti tahunan keperluan administrasi keluarga', status: 'APPROVED', approvedBy: 'Dra. Sri Wahyuni, M.Pd.' },
    { id: 'lvr_mnd_001', tenantId: tenantB, schoolId: mandiriId, employeeId: 'emp_mnd_001', type: 'ANNUAL', startDate: isoDay(8), endDate: isoDay(9), reason: 'Cuti pribadi akhir semester', status: 'PENDING' }
  );

  db.payrollSlips.push(
    { id: 'pay_cur_002', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_002', periodMonth: currentMonth, baseSalary: 11500000, allowances: 2800000, deductions: 550000, netSalary: 13750000, status: 'PAID', paidAt: isoAt(-2, 4, 0) },
    { id: 'pay_cur_003', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_003', periodMonth: currentMonth, baseSalary: 6200000, allowances: 1100000, deductions: 220000, netSalary: 7080000, status: 'PAID', paidAt: isoAt(-2, 4, 0) },
    { id: 'pay_cur_004', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_004', periodMonth: currentMonth, baseSalary: 6800000, allowances: 1450000, deductions: 260000, netSalary: 7990000, status: 'PAID', paidAt: isoAt(-2, 4, 0) },
    { id: 'pay_cur_005', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_005', periodMonth: currentMonth, baseSalary: 5800000, allowances: 950000, deductions: 210000, netSalary: 6540000, status: 'DRAFT' },
    { id: 'pay_cur_006', tenantId: tenantA, schoolId: sdId, employeeId: 'emp_006', periodMonth: currentMonth, baseSalary: 4800000, allowances: 700000, deductions: 180000, netSalary: 5320000, status: 'DRAFT' },
    { id: 'pay_mnd_001', tenantId: tenantB, schoolId: mandiriId, employeeId: 'emp_mnd_001', periodMonth: currentMonth, baseSalary: 7200000, allowances: 1500000, deductions: 300000, netSalary: 8400000, status: 'PAID', paidAt: isoAt(-1, 4, 0) }
  );

  // ---------------------------------------------------------------------------
  // 15. Library Management (M17) & Inventory Assets (M18)
  // ---------------------------------------------------------------------------
  db.books.push(
    { id: 'bk_003', tenantId: tenantA, schoolId: sdId, isbn: '978-602-291-452-1', title: 'Bumi Manusia (Edisi Pelajar)', author: 'Pramoedya Ananta Toer', publisher: 'Lentera Dipantara', category: 'Fiksi & Sastra', totalCopies: 6, availableCopies: 5, shelfLocation: 'Rak Sastra A-05' },
    { id: 'bk_004', tenantId: tenantA, schoolId: sdId, isbn: '978-602-424-694-5', title: 'Matematika Gasing: Pecahan & Logika Menyenangkan', author: 'Prof. Yohanes Surya', publisher: 'Kandel Edukasi', category: 'Matematika', totalCopies: 12, availableCopies: 10, shelfLocation: 'Rak MIPA C-02' },
    { id: 'bk_005', tenantId: tenantA, schoolId: sdId, isbn: '978-623-00-2104-8', title: 'Coding untuk Anak: Belajar Logika dengan Scratch', author: 'Dr. Rinaldi Munir', publisher: 'Informatika Bandung', category: 'Teknologi & Koding', totalCopies: 8, availableCopies: 6, shelfLocation: 'Rak Teknologi D-01' },
    { id: 'bk_006', tenantId: tenantA, schoolId: sdId, isbn: '978-979-433-912-3', title: 'Atlas Sejarah & Budaya Nusantara Bergambar', author: 'Tim Geografi Indonesia', publisher: 'Gramedia Pustaka Utama', category: 'Sejarah & Budaya', totalCopies: 7, availableCopies: 7, shelfLocation: 'Rak IPS E-04' },
    { id: 'bk_007', tenantId: tenantA, schoolId: sdId, isbn: '978-602-06-3881-2', title: 'Biografi Ki Hajar Dewantara: Bapak Pendidikan Nasional', author: 'Suparto Brata', publisher: 'Kompas Penerbit Buku', category: 'Biografi', totalCopies: 5, availableCopies: 4, shelfLocation: 'Rak Biografi F-02' },
    { id: 'bk_008', tenantId: tenantA, schoolId: sdId, isbn: '978-602-385-771-4', title: 'Kamus Visual Bilingual Indonesia — Inggris', author: 'Tim Oxford Nusantara', publisher: 'Erlangga', category: 'Bahasa', totalCopies: 15, availableCopies: 14, shelfLocation: 'Rak Bahasa G-01' },
    { id: 'bk_smp_001', tenantId: tenantA, schoolId: smpId, isbn: '978-602-03-8810-1', title: 'Olimpiade Sains Nasional Fisika & Matematika SMP', author: 'Tim Pembina OSN', publisher: 'Erlangga', category: 'Sains & Teknologi', totalCopies: 10, availableCopies: 9, shelfLocation: 'Rak OSN A-01' },
    { id: 'bk_mnd_001', tenantId: tenantB, schoolId: mandiriId, isbn: '978-602-441-990-2', title: 'Pengantar Kecerdasan Buatan & Data Science SMA', author: 'Dr. Budi Rahardjo', publisher: 'ITB Press', category: 'Teknologi & Koding', totalCopies: 8, availableCopies: 7, shelfLocation: 'Rak Riset R-01' }
  );

  db.bookLoans.push(
    { id: 'bloan_002', tenantId: tenantA, schoolId: sdId, bookId: 'bk_005', studentId: 'std_001', borrowDate: isoDay(-4), dueDate: isoDay(3), overdueFine: 0, status: 'BORROWED' },
    { id: 'bloan_003', tenantId: tenantA, schoolId: sdId, bookId: 'bk_004', studentId: 'std_002', borrowDate: isoDay(-6), dueDate: isoDay(1), overdueFine: 0, status: 'BORROWED' },
    { id: 'bloan_004', tenantId: tenantA, schoolId: sdId, bookId: 'bk_007', studentId: 'std_003', borrowDate: isoDay(-12), dueDate: isoDay(-3), overdueFine: 3000, status: 'OVERDUE' },
    { id: 'bloan_005', tenantId: tenantA, schoolId: sdId, bookId: 'bk_002', studentId: 'std_004', borrowDate: isoDay(-14), dueDate: isoDay(-7), returnDate: isoDay(-8), overdueFine: 0, status: 'RETURNED' },
    { id: 'bloan_mnd_001', tenantId: tenantB, schoolId: mandiriId, bookId: 'bk_mnd_001', studentId: 'std_mandiri_001', borrowDate: isoDay(-3), dueDate: isoDay(4), overdueFine: 0, status: 'BORROWED' }
  );

  db.assetItems.push(
    { id: 'ast_003', tenantId: tenantA, schoolId: sdId, assetCode: 'AST-SDN-2025-003', name: 'Interactive Smartboard 75" 4K Touch', category: 'IT_EQUIPMENT', roomName: 'Ruang Kelas 5-A', condition: 'EXCELLENT', purchaseValue: 28500000, acquiredYear: 2025 },
    { id: 'ast_004', tenantId: tenantA, schoolId: sdId, assetCode: 'AST-SDN-2024-022', name: 'Mikroskop Binokuler Digital Olympus (Set 10 Unit)', category: 'LAB_INSTRUMENT', roomName: 'Lab IPA Terpadu', condition: 'GOOD', purchaseValue: 18000000, acquiredYear: 2024 },
    { id: 'ast_005', tenantId: tenantA, schoolId: sdId, assetCode: 'AST-SDN-2023-045', name: 'Printer Laser Warna HP Color Pro', category: 'IT_EQUIPMENT', roomName: 'Ruang Tata Usaha', condition: 'REPAIR_NEEDED', purchaseValue: 5400000, acquiredYear: 2023 },
    { id: 'ast_006', tenantId: tenantA, schoolId: sdId, assetCode: 'AST-SDN-2022-008', name: 'Minibus Isuzu Elf Long 25 Kursi (Armada 01)', category: 'VEHICLE', roomName: 'Garasi Armada Sekolah', condition: 'GOOD', purchaseValue: 485000000, acquiredYear: 2022 },
    { id: 'ast_007', tenantId: tenantA, schoolId: sdId, assetCode: 'AST-SDN-2024-031', name: 'Set Meja & Kursi Ergonomis Siswa (30 Set)', category: 'FURNITURE', roomName: 'Ruang Kelas 5-B', condition: 'EXCELLENT', purchaseValue: 24000000, acquiredYear: 2024 },
    { id: 'ast_mnd_001', tenantId: tenantB, schoolId: mandiriId, assetCode: 'AST-MND-2025-001', name: 'Workstation Lab AI & 3D Printer Bambu Lab', category: 'LAB_INSTRUMENT', roomName: 'Lab Riset STEM', condition: 'EXCELLENT', purchaseValue: 32000000, acquiredYear: 2025 }
  );

  db.assetMaintenances.push(
    { id: 'maint_002', tenantId: tenantA, schoolId: sdId, assetId: 'ast_005', issueDescription: 'Paper jam berkala pada tray 2 dan penggantian fuser roller', cost: 650000, status: 'IN_REPAIR', requestedAt: isoAt(-2, 3, 0) },
    { id: 'maint_003', tenantId: tenantA, schoolId: sdId, assetId: 'ast_006', issueDescription: 'Servis berkala 40.000 km, pengecekan rem, dan ganti oli transmisi', cost: 2400000, status: 'PENDING', requestedAt: isoAt(-1, 2, 0) },
    { id: 'maint_004', tenantId: tenantA, schoolId: sdId, assetId: 'ast_004', issueDescription: 'Kalibrasi lensa objektif sebelum pekan praktikum IPA', cost: 450000, status: 'COMPLETED', requestedAt: isoAt(-8, 4, 0) }
  );

  // ---------------------------------------------------------------------------
  // 16. Counseling, Behavior, Health/UKS, Safety, Wellbeing & Inclusive (M19, M27, M35-M37)
  // ---------------------------------------------------------------------------
  db.counselingCases.push(
    { id: 'bk_case_002', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', counselorId: 'usr_counselor_sd', caseTitle: 'Pendampingan Manajemen Waktu & Kedisiplinan Pagi', confidentialNotes: 'Koordinasi hangat bersama orang tua terkait rutinitas tidur malam agar siswa hadir sebelum bel masuk pukul 07:00.', confidentialityLevel: 'MANAGEMENT_SHARED', status: 'OPEN', openedAt: isoAt(-3, 2, 0) },
    { id: 'bk_case_003', tenantId: tenantA, schoolId: sdId, studentId: 'std_006', counselorId: 'usr_counselor_sd', caseTitle: 'Penguatan Kepercayaan Diri Presentasi di Depan Kelas', confidentialNotes: 'Sesi latihan berbicara bertahap dalam kelompok kecil berhasil meningkatkan partisipasi aktif siswa.', confidentialityLevel: 'STRICT_BK_ONLY', status: 'RESOLVED', openedAt: isoAt(-20, 3, 0), resolvedAt: isoAt(-5, 4, 0) },
    { id: 'bk_mnd_001', tenantId: tenantB, schoolId: mandiriId, studentId: 'std_mandiri_001', counselorId: 'usr_mandiri_teacher', caseTitle: 'Konseling Peminatan Jurusan Teknik & Riset Perguruan Tinggi', confidentialNotes: 'Siswa diarahkan menyusun portofolio riset sains untuk jalur prestasi.', confidentialityLevel: 'MANAGEMENT_SHARED', status: 'IN_PROGRESS', openedAt: isoAt(-4, 3, 0) }
  );

  db.behaviorRecords.push(
    { id: 'beh_002', tenantId: tenantA, schoolId: sdId, studentId: 'std_002', reporterId: 'usr_teacher_budi', type: 'MERIT', points: 20, description: 'Membantu teman sekelas memahami materi pecahan saat jam belajar kelompok', date: isoDay(-3) },
    { id: 'beh_003', tenantId: tenantA, schoolId: sdId, studentId: 'std_004', reporterId: 'usr_librarian_dewi', type: 'MERIT', points: 15, description: 'Duta Literasi Bulan Ini — menyelesaikan 6 ulasan buku perpustakaan', date: isoDay(-2) },
    { id: 'beh_004', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', reporterId: 'usr_teacher_budi', type: 'DEMERIT', points: 5, description: 'Terlambat hadir 18 menit tanpa keterangan sebelumnya (telah dibina secara positif)', date: today },
    { id: 'beh_005', tenantId: tenantA, schoolId: sdId, studentId: 'std_007', reporterId: 'usr_teacher_ahmad', type: 'MERIT', points: 30, description: 'Juara 2 Lomba Robotika Pelajar Tingkat DKI Jakarta', date: isoDay(-6) },
    { id: 'beh_mnd_001', tenantId: tenantB, schoolId: mandiriId, studentId: 'std_mandiri_002', reporterId: 'usr_mandiri_teacher', type: 'MERIT', points: 25, description: 'Finalis Karya Ilmiah Remaja Tingkat Provinsi Jawa Barat', date: isoDay(-4) }
  );

  db.healthProfiles.push(
    { id: 'hlth_002', tenantId: tenantA, schoolId: sdId, studentId: 'std_002', bloodType: 'A', allergies: ['Debu rumah (Rhinitis ringan)'], emergencyContact: 'Hendra Gunawan (Ayah)', emergencyPhone: '081288990011' },
    { id: 'hlth_003', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', bloodType: 'B', allergies: ['Tidak ada alergi tercatat'], emergencyContact: 'Lestari Handayani (Ibu)', emergencyPhone: '081288990022' },
    { id: 'hlth_004', tenantId: tenantA, schoolId: sdId, studentId: 'std_004', bloodType: 'AB', allergies: ['Udang & kerang'], emergencyContact: 'Bambang Trihatmodjo (Ayah)', emergencyPhone: '081399887770' },
    { id: 'hlth_005', tenantId: tenantA, schoolId: sdId, studentId: 'std_005', bloodType: 'O', allergies: ['Susu sapi murni (Intoleransi laktosa ringan)'], emergencyContact: 'Dewi Anggraini (Ibu)', emergencyPhone: '081277665544' },
    { id: 'hlth_mnd_001', tenantId: tenantB, schoolId: mandiriId, studentId: 'std_mandiri_001', bloodType: 'A', allergies: ['Tidak ada'], emergencyContact: 'Darmawan Maulana (Ayah)', emergencyPhone: '081322114455' }
  );

  db.clinicVisits.push(
    { id: 'cln_002', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', complaint: 'Lecet ringan pada lutut saat bermain sepak bola', diagnosis: 'Luka abrasi superfisial ringan', treatment: 'Dibersihkan dengan larutan NaCl, antiseptik povidone iodine, dan plester steril', restedInClinic: false, visitedAt: isoAt(-3, 4, 15) },
    { id: 'cln_003', tenantId: tenantA, schoolId: sdId, studentId: 'std_006', complaint: 'Sakit perut ringan sebelum makan siang', diagnosis: 'Asam lambung ringan karena belum sarapan', treatment: 'Diberikan air hangat, roti gandum, dan istirahat 20 menit di UKS', restedInClinic: true, visitedAt: isoAt(-1, 3, 40) },
    { id: 'cln_004', tenantId: tenantA, schoolId: sdId, studentId: 'std_002', complaint: 'Mata lelah setelah membaca lama', diagnosis: 'Kelelahan akomodasi mata ringan', treatment: 'Kompres hangat 10 menit dan istirahat tanpa layar', restedInClinic: true, visitedAt: isoAt(-5, 5, 0) }
  );

  db.emergencyDrills.push(
    { id: 'drill_002', tenantId: tenantA, schoolId: sdId, drillType: 'FIRE', musterPoint: 'Lapangan Parkir Timur & Gerbang Selatan', totalPresent: 382, totalAccounted: 382, status: 'RESOLVED', initiatedAt: isoAt(-14, 2, 0) },
    { id: 'drill_003', tenantId: tenantA, schoolId: sdId, drillType: 'LOCKDOWN', musterPoint: 'Ruang Kelas Terkunci — Protokol Aman Dalam Ruang', totalPresent: 380, totalAccounted: 380, status: 'RESOLVED', initiatedAt: isoAt(-30, 3, 0) },
    { id: 'drill_mnd_001', tenantId: tenantB, schoolId: mandiriId, drillType: 'EARTHQUAKE', musterPoint: 'Lapangan Basket Utama', totalPresent: 420, totalAccounted: 420, status: 'RESOLVED', initiatedAt: isoAt(-10, 2, 0) }
  );

  db.bullyingReports.push(
    { id: 'bully_002', tenantId: tenantA, schoolId: sdId, isAnonymous: false, complainantName: 'Budi Pratama, S.Pd.', incidentType: 'SOCIAL', incidentDetails: 'Pengucilan satu siswa saat pembagian kelompok bermain di jam istirahat; mediasi kelas telah dilakukan.', severity: 'LOW', status: 'RESOLVED', reportedAt: isoAt(-12, 4, 0) },
    { id: 'bully_003', tenantId: tenantA, schoolId: sdId, isAnonymous: true, incidentType: 'CYBER', incidentDetails: 'Komentar kurang sopan pada grup obrolan ekstrakurikuler di luar jam sekolah; sedang ditindaklanjuti BK dan wali.', severity: 'HIGH', status: 'TRIAGED', reportedAt: isoAt(-2, 6, 0) },
    { id: 'bully_mnd_001', tenantId: tenantB, schoolId: mandiriId, isAnonymous: true, incidentType: 'VERBAL', incidentDetails: 'Laporan ejekan di area kantin, telah masuk proses klarifikasi tim kesiswaan.', severity: 'MEDIUM', status: 'REPORTED', reportedAt: isoAt(-1, 4, 0) }
  );

  db.inclusiveIepPlans.push(
    {
      id: 'iep_002',
      tenantId: tenantA,
      schoolId: sdId,
      studentId: 'std_005',
      diagnosis: 'Disleksia ringan dengan kekuatan berpikir visual-spasial tinggi',
      accommodations: ['Instruksi tugas dibacakan secara lisan & visual', 'Penggunaan font sans-serif spasi lebar (OpenDyslexic/Plus Jakarta)', 'Penilaian alternatif berbasis presentasi lisan & proyek'],
      learningGoals: 'Meningkatkan kelancaran membaca pemahaman teks narasi dengan dukungan media audio-visual',
      caseManagerTeacherId: 'usr_teacher_siti',
      reviewDate: isoDay(30),
    },
    {
      id: 'iep_003',
      tenantId: tenantA,
      schoolId: sdId,
      studentId: 'std_007',
      diagnosis: 'Peserta didik cerdas istimewa (Gifted) bidang Matematika & Pemrograman',
      accommodations: ['Modul pengayaan olimpiade sains terstruktur', 'Kesempatan proyek riset mandiri bersama mentor alumni', 'Fleksibilitas pendalaman lab robotika'],
      learningGoals: 'Menyelesaikan proyek inovasi STEM tingkat provinsi pada akhir tahun ajaran',
      caseManagerTeacherId: 'usr_teacher_ahmad',
      reviewDate: isoDay(45),
    }
  );

  // ---------------------------------------------------------------------------
  // 17. Transport, Facilities, Documents, Scholarships, Cooperative Store (M26, M40-M42, M45)
  // ---------------------------------------------------------------------------
  db.transportRoutes.push(
    { id: 'trp_002', tenantId: tenantA, schoolId: sdId, routeName: 'Rute 02: Menteng — Cikini — Kemayoran — Sekolah', busNumber: 'Bus B 7124 SAB (Armada 02)', driverName: 'Pak Agus Supriadi', driverPhone: '081299887722', capacity: 25, activePassengers: 21 },
    { id: 'trp_003', tenantId: tenantA, schoolId: sdId, routeName: 'Rute 03: Kelapa Gading — Sunter — Sekolah', busNumber: 'Bus B 7125 SAC (Armada 03)', driverName: 'Pak Darto Wahyudi', driverPhone: '081299887733', capacity: 20, activePassengers: 16 },
    { id: 'trp_mnd_001', tenantId: tenantB, schoolId: mandiriId, routeName: 'Rute Bandung Utara: Setiabudi — Dago — Sekolah', busNumber: 'Bus D 7801 MND', driverName: 'Kang Asep Sunandar', driverPhone: '081322446688', capacity: 24, activePassengers: 19 }
  );

  db.busPassengers.push(
    { id: 'bpax_002', tenantId: tenantA, schoolId: sdId, routeId: 'trp_001', studentId: 'std_002', pickupPoint: 'Bintaro Sektor 1 (Halte Utama)', dropoffPoint: 'Bintaro Sektor 1 (Halte Utama)', status: 'BOARDED' },
    { id: 'bpax_003', tenantId: tenantA, schoolId: sdId, routeId: 'trp_002', studentId: 'std_003', pickupPoint: 'Taman Menteng Sisi Timur', dropoffPoint: 'Taman Menteng Sisi Timur', status: 'WAITING' },
    { id: 'bpax_004', tenantId: tenantA, schoolId: sdId, routeId: 'trp_002', studentId: 'std_004', pickupPoint: 'Stasiun Cikini Pintu Selatan', dropoffPoint: 'Stasiun Cikini Pintu Selatan', status: 'DROPPED_OFF' },
    { id: 'bpax_005', tenantId: tenantA, schoolId: sdId, routeId: 'trp_003', studentId: 'std_005', pickupPoint: 'Boulevard Kelapa Gading Blok M', dropoffPoint: 'Boulevard Kelapa Gading Blok M', status: 'BOARDED' }
  );

  db.facilityRooms.push(
    { id: 'fac_003', tenantId: tenantA, schoolId: sdId, name: 'Lapangan Olahraga & Basket Indoor', capacity: 200, description: 'Lantai vinyl standar FIBA, papan skor digital, dan ventilasi silang', isAvailable: true },
    { id: 'fac_004', tenantId: tenantA, schoolId: sdId, name: 'Perpustakaan & Studio Literasi Digital', capacity: 60, description: 'Koleksi 5.200 judul buku, sudut baca lesehan, dan 12 tablet katalog digital', isAvailable: true },
    { id: 'fac_005', tenantId: tenantA, schoolId: sdId, name: 'Ruang Rapat Yayasan & Konferensi Orang Tua', capacity: 35, description: 'Smart TV 85", sistem video konferensi hybrid, dan papan tulis kaca', isAvailable: true },
    { id: 'fac_mnd_001', tenantId: tenantB, schoolId: mandiriId, name: 'Auditorium Riset Mandiri Harapan', capacity: 300, description: 'Ruang seminar ber-AC dengan layar LED 4K dan akustik konser', isAvailable: true }
  );

  db.facilityReservations.push(
    { id: 'fres_002', tenantId: tenantA, schoolId: sdId, facilityId: 'fac_002', bookedByUserId: 'usr_teacher_ahmad', purpose: 'Latihan Tim Olimpiade Robotika & Pemrograman Scratch', date: isoDay(2), startTime: '13:30', endTime: '15:30', status: 'APPROVED' },
    { id: 'fres_003', tenantId: tenantA, schoolId: sdId, facilityId: 'fac_004', bookedByUserId: 'usr_librarian_dewi', purpose: 'Bedah Buku & Lomba Dongeng Pekan Literasi', date: isoDay(4), startTime: '09:00', endTime: '11:30', status: 'PENDING' },
    { id: 'fres_004', tenantId: tenantA, schoolId: sdId, facilityId: 'fac_005', bookedByUserId: 'usr_yayasan_admin', purpose: 'Rapat Evaluasi RKAS & Akreditasi Triwulan IV', date: isoDay(6), startTime: '10:00', endTime: '12:00', status: 'APPROVED' },
    { id: 'fres_mnd_001', tenantId: tenantB, schoolId: mandiriId, facilityId: 'fac_mnd_001', bookedByUserId: 'usr_mandiri_principal', purpose: 'Simposium Riset Pelajar SMA Mandiri Harapan', date: isoDay(5), startTime: '08:30', endTime: '12:30', status: 'APPROVED' }
  );

  db.documentWorkflows.push(
    { id: 'doc_002', tenantId: tenantA, schoolId: sdId, referenceNumber: '043/YPN-SD/PROP/XII/2026', title: 'Proposal Kegiatan Kemah Bakti Pramuka & Jelajah Alam', category: 'PROPOSAL', content: 'Pengajuan rencana anggaran dan jadwal pendampingan kegiatan Pramuka Penggalang untuk 80 peserta didik.', initiatorId: 'usr_teacher_ahmad', currentApproverRole: 'SCHOOL_PRINCIPAL', status: 'IN_REVIEW', createdAt: isoAt(-3, 2, 0) },
    { id: 'doc_003', tenantId: tenantA, schoolId: sdId, referenceNumber: '044/YPN-SD/SK/XII/2026', title: 'SK Panitia Penerimaan Peserta Didik Baru (PPDB) 2027/2028', category: 'DECREE', content: 'Penetapan susunan tim seleksi administrasi, wawancara wali murid, dan verifikasi data NISN PPDB.', initiatorId: 'usr_sd_staff_tu', currentApproverRole: 'YAYASAN_ADMIN', status: 'APPROVED', createdAt: isoAt(-6, 3, 0) },
    { id: 'doc_004', tenantId: tenantA, schoolId: sdId, referenceNumber: '045/YPN-SD/IZIN/XII/2026', title: 'Surat Keterangan Dispensasi Peserta Olimpiade Sains DKI', category: 'STUDENT_LEAVE_CERT', content: 'Pemberian izin dispensasi belajar bagi perwakilan tim sains kelas 5 dan 6 untuk mengikuti babak final provinsi.', initiatorId: 'usr_teacher_budi', currentApproverRole: 'SCHOOL_PRINCIPAL', status: 'DRAFT', createdAt: isoAt(-1, 3, 0) },
    { id: 'doc_mnd_001', tenantId: tenantB, schoolId: mandiriId, referenceNumber: '019/MND-SMA/MEMO/XII/2026', title: 'Memo Dinas: Pengadaan Sensor IoT Laboratorium Riset', category: 'OFFICIAL_MEMO', content: 'Usulan pembelian 15 paket sensor lingkungan untuk praktikum kelas X-A Riset.', initiatorId: 'usr_mandiri_teacher', currentApproverRole: 'SCHOOL_PRINCIPAL', status: 'IN_REVIEW', createdAt: isoAt(-2, 2, 0) }
  );

  db.scholarshipPrograms.push(
    { id: 'sch_prog_002', tenantId: tenantA, schoolId: sdId, name: 'Beasiswa Peduli Pendidikan Yayasan Nusantara', criteria: 'Keluarga berpenghasilan menengah ke bawah dengan komitmen kehadiran >= 90%', totalBudget: 80000000, allocatedBudget: 35000000, academicYear: '2026/2027' },
    { id: 'sch_prog_003', tenantId: tenantA, schoolId: sdId, name: 'Apresiasi Juara Olimpiade Sains & Tahfidz', criteria: 'Peraih medali kompetisi tingkat kota/provinsi atau hafalan sesuai target', totalBudget: 30000000, allocatedBudget: 12000000, academicYear: '2026/2027' }
  );

  db.scholarshipApplications.push(
    { id: 'schap_002', tenantId: tenantA, schoolId: sdId, programId: 'sch_prog_001', studentId: 'std_002', requestedAmount: 5000000, status: 'APPROVED', reviewedBy: 'Dra. Sri Wahyuni, M.Pd.' },
    { id: 'schap_003', tenantId: tenantA, schoolId: sdId, programId: 'sch_prog_002', studentId: 'std_005', requestedAmount: 4250000, status: 'PENDING' },
    { id: 'schap_004', tenantId: tenantA, schoolId: sdId, programId: 'sch_prog_003', studentId: 'std_007', requestedAmount: 3500000, status: 'APPROVED', reviewedBy: 'Prof. Bambang Sudirman' }
  );

  db.storeItems.push(
    { id: 'str_003', tenantId: tenantA, schoolId: sdId, name: 'Seragam Olahraga Dry-Fit SD Nusantara', sku: 'SRG-OLG-002', category: 'UNIFORM', price: 145000, stock: 70 },
    { id: 'str_004', tenantId: tenantA, schoolId: sdId, name: 'Buku Paket Pendamping Matematika & IPAS Kelas 5', sku: 'BK-KLS5-001', category: 'BOOK', price: 95000, stock: 85 },
    { id: 'str_005', tenantId: tenantA, schoolId: sdId, name: 'Set Geometri Penggaris, Jangka & Busur Presisi', sku: 'ATK-GEO-005', category: 'STATIONERY', price: 32000, stock: 90 },
    { id: 'str_006', tenantId: tenantA, schoolId: sdId, name: 'Topi & Dasi Bordir Lambang Nusantara', sku: 'SRG-ATR-003', category: 'UNIFORM', price: 40000, stock: 110 }
  );

  db.storeOrders.push(
    { id: 'sord_002', tenantId: tenantA, schoolId: sdId, studentId: 'std_002', totalAmount: 145000, paymentMethod: 'WALLET', items: [{ itemId: 'str_003', name: 'Seragam Olahraga Dry-Fit SD Nusantara', qty: 1, price: 145000 }], createdAt: isoAt(-4, 3, 0) },
    { id: 'sord_003', tenantId: tenantA, schoolId: sdId, studentId: 'std_004', totalAmount: 127000, paymentMethod: 'CASH', items: [{ itemId: 'str_004', name: 'Buku Paket Pendamping Matematika & IPAS Kelas 5', qty: 1, price: 95000 }, { itemId: 'str_005', name: 'Set Geometri Penggaris, Jangka & Busur Presisi', qty: 1, price: 32000 }], createdAt: isoAt(-2, 4, 0) }
  );

  // ---------------------------------------------------------------------------
  // 18. Accreditation (All 8 SNP), Budget RKAS, KPI Snapshots, AI Knowledge, Automation & M31-M50
  // ---------------------------------------------------------------------------
  db.accreditationStandards.push(
    { id: 'acc_005', tenantId: tenantA, schoolId: sdId, standardCode: 'STD-05', title: 'Standar Sarana dan Prasarana Pendidikan', selfScore: 94, maxScore: 100, evidenceCount: 22, status: 'COMPLIANT' },
    { id: 'acc_006', tenantId: tenantA, schoolId: sdId, standardCode: 'STD-06', title: 'Standar Pengelolaan & Tata Kelola Digital', selfScore: 96, maxScore: 100, evidenceCount: 19, status: 'COMPLIANT' },
    { id: 'acc_007', tenantId: tenantA, schoolId: sdId, standardCode: 'STD-07', title: 'Standar Pembiayaan & Transparansi RKAS', selfScore: 93, maxScore: 100, evidenceCount: 15, status: 'COMPLIANT' },
    { id: 'acc_008', tenantId: tenantA, schoolId: sdId, standardCode: 'STD-08', title: 'Standar Penilaian Pendidikan & Rapor Digital', selfScore: 88, maxScore: 100, evidenceCount: 12, status: 'PARTIAL' },
    { id: 'acc_mnd_001', tenantId: tenantB, schoolId: mandiriId, standardCode: 'STD-01', title: 'Standar Kompetensi Lulusan & Riset SMA', selfScore: 95, maxScore: 100, evidenceCount: 17, status: 'COMPLIANT' },
    { id: 'acc_mnd_002', tenantId: tenantB, schoolId: mandiriId, standardCode: 'STD-02', title: 'Standar Isi & Kurikulum Berbasis Proyek', selfScore: 92, maxScore: 100, evidenceCount: 14, status: 'COMPLIANT' }
  );

  db.budgetPlans.push(
    { id: 'bdg_003', tenantId: tenantA, schoolId: sdId, fiscalYear: '2026/2027', programName: 'Pengadaan Koleksi Buku Perpustakaan & Platform Literasi Digital', category: 'KURIKULUM', plannedAmount: 42000000, spentAmount: 31500000 },
    { id: 'bdg_004', tenantId: tenantA, schoolId: sdId, fiscalYear: '2026/2027', programName: 'Operasional Listrik, Internet Fiber Optik & Pemeliharaan Gedung', category: 'OPERASIONAL', plannedAmount: 65000000, spentAmount: 44200000 },
    { id: 'bdg_005', tenantId: tenantA, schoolId: sdId, fiscalYear: '2026/2027', programName: 'Program Beasiswa & Bantuan Seragam Siswa Berprestasi', category: 'OPERASIONAL', plannedAmount: 50000000, spentAmount: 22500000 },
    { id: 'bdg_mnd_001', tenantId: tenantB, schoolId: mandiriId, fiscalYear: '2026/2027', programName: 'Modernisasi Laboratorium AI & IoT Siswa', category: 'SARPRAS', plannedAmount: 90000000, spentAmount: 58000000 },
    { id: 'bdg_mnd_002', tenantId: tenantB, schoolId: mandiriId, fiscalYear: '2026/2027', programName: 'Sertifikasi Guru Pembimbing Olimpiade Sains', category: 'SDM', plannedAmount: 25000000, spentAmount: 19000000 }
  );

  db.schoolKpiSnapshots.push(
    { id: 'kpi_002', tenantId: tenantA, schoolId: sdId, snapshotDate: isoDay(-30), studentCount: 376, teacherCount: 28, attendanceRate: 97.6, feeCollectionRate: 95.8, averageGpa: 87.9 },
    { id: 'kpi_003', tenantId: tenantA, schoolId: sdId, snapshotDate: isoDay(0), studentCount: 382, teacherCount: 29, attendanceRate: 98.4, feeCollectionRate: 97.9, averageGpa: 89.2 },
    { id: 'kpi_smp_001', tenantId: tenantA, schoolId: smpId, snapshotDate: isoDay(0), studentCount: 410, teacherCount: 32, attendanceRate: 97.8, feeCollectionRate: 96.2, averageGpa: 88.1 },
    { id: 'kpi_mnd_001', tenantId: tenantB, schoolId: mandiriId, snapshotDate: isoDay(0), studentCount: 425, teacherCount: 34, attendanceRate: 97.4, feeCollectionRate: 95.1, averageGpa: 89.8 }
  );

  db.knowledgeDocuments.push(
    {
      id: 'kdoc_003',
      tenantId: tenantA,
      schoolId: sdId,
      title: 'Kebijakan Perlindungan Data Pribadi (UU PDP) & Etika Digital Sekolah',
      category: 'POLICY',
      content: 'Seluruh tenaga pendidik wajib menjaga kerahasiaan data NISN, catatan konseling BK, dan rekam medis UKS. Pengunggahan dokumen ke AI Knowledge Hub dilarang memuat data identitas sensitif peserta didik.',
      accessRole: 'MANAGEMENT_ONLY',
      updatedAt: isoAt(-5, 2, 0),
    },
    {
      id: 'kdoc_004',
      tenantId: tenantA,
      schoolId: sdId,
      title: 'Tata Tertib Peserta Didik, Seragam, dan Penggunaan Dompet Kantin',
      category: 'REGULATION',
      content: 'Jam belajar dimulai pukul 07:00 WIB. Transaksi kantin menggunakan kartu pintar NFC/QR untuk mendorong transparansi gizi dan batas belanja harian yang ditetapkan orang tua.',
      accessRole: 'ALL',
      updatedAt: isoAt(-3, 2, 0),
    },
    {
      id: 'kdoc_005',
      tenantId: tenantA,
      schoolId: sdId,
      title: 'SOP Penanganan Laporan Anti-Perundungan & Eskalasi Tim BK',
      category: 'SOP',
      content: 'Setiap laporan perundungan (termasuk laporan anonim) wajib ditriase maksimal 1x24 jam oleh koordinator BK, disertai pendampingan psikologis korban dan mediasi bermartabat bersama wali murid.',
      accessRole: 'STAFF_ONLY',
      updatedAt: isoAt(-1, 2, 0),
    },
    {
      id: 'kdoc_mnd_001',
      tenantId: tenantB,
      schoolId: mandiriId,
      title: 'Panduan Laboratorium Riset & Keselamatan Eksperimen SMA Mandiri Harapan',
      category: 'SOP',
      content: 'Seluruh praktikum kimia, fisika, dan elektronika wajib menggunakan jas lab, kacamata pelindung, dan didampingi laboran atau guru pembimbing riset.',
      accessRole: 'ALL',
      updatedAt: isoAt(-2, 2, 0),
    }
  );

  db.workflowRules.push(
    { id: 'wf_003', tenantId: tenantA, schoolId: sdId, eventTrigger: 'GRADE_SUBMITTED', action: 'NOTIFY_HOMEROOM', isActive: true },
    { id: 'wf_004', tenantId: tenantA, schoolId: sdId, eventTrigger: 'CBT_COMPLETED', action: 'SEND_WHATSAPP', isActive: true }
  );

  // Fix legacy subjectId typos on baseline adaptiveSkills & add rich mastery records
  for (const sk of db.adaptiveSkills) {
    if (sk.subjectId === 'sbj_sd_mat') sk.subjectId = 'sub_mat_5';
    if (sk.subjectId === 'sbj_sd_ipa') sk.subjectId = 'sub_ipa_5';
  }
  db.adaptiveSkills.push(
    { id: 'adp_003', tenantId: tenantA, schoolId: sdId, studentId: 'std_001', subjectId: 'sub_indo_5', skillName: 'Menyusun Teks Eksplanasi Fenomena Alam', masteryLevel: 88, recommendedRemediation: 'Perkaya variasi konjungsi kausalitas dan ringkasan paragraf penutup.' },
    { id: 'adp_004', tenantId: tenantA, schoolId: sdId, studentId: 'std_001', subjectId: 'sub_tik_5', skillName: 'Logika Perulangan & Percabangan Visual Scratch', masteryLevel: 96, recommendedRemediation: 'Siap masuk kelas pengayaan sensor micro:bit dan robotika dasar.' },
    { id: 'adp_005', tenantId: tenantA, schoolId: sdId, studentId: 'std_002', subjectId: 'sub_mat_5', skillName: 'Perbandingan, Skala, dan Pecahan Desimal', masteryLevel: 95, recommendedRemediation: 'Direkomendasikan mengikuti pembinaan Olimpiade Matematika SD.' },
    { id: 'adp_006', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', subjectId: 'sub_mat_5', skillName: 'Operasi Hitung Pecahan Campuran', masteryLevel: 76, recommendedRemediation: 'Latihan soal cerita bertahap 15 menit/hari menggunakan modul visual pecahan.' }
  );

  db.portfolioArtifacts.push(
    { id: 'port_002', tenantId: tenantA, schoolId: sdId, studentId: 'std_001', title: 'Aplikasi Animasi Interaktif Tata Surya (Scratch 3.0)', category: 'CREATIVE', description: 'Animasi edukatif yang menjelaskan revolusi 8 planet dengan kuis interaktif.', verificationStatus: 'VERIFIED', date: isoDay(-12) },
    { id: 'port_003', tenantId: tenantA, schoolId: sdId, studentId: 'std_001', title: 'Piagam Juara 1 Cerdas Cermat Sains Tingkat Kecamatan', category: 'COMPETITION', description: 'Mewakili SD Nusantara Jakarta bersama tim sains kelas 5-A.', verificationStatus: 'VERIFIED', date: isoDay(-25) },
    { id: 'port_004', tenantId: tenantA, schoolId: sdId, studentId: 'std_002', title: 'Antologi Puisi & Cerpen Anak "Langit Nusantara"', category: 'CREATIVE', description: 'Karya tulis terpilih dalam penerbitan buku antologi literasi sekolah 2026.', verificationStatus: 'VERIFIED', date: isoDay(-9) },
    { id: 'port_005', tenantId: tenantA, schoolId: sdId, studentId: 'std_007', title: 'Robot Pemilah Sampah Organik & Anorganik Mini', category: 'PROJECT', description: 'Prototipe berbasis sensor ultrasonik dan servo untuk lomba robotika pelajar.', verificationStatus: 'VERIFIED', date: isoDay(-6) }
  );

  db.pblProjects.push(
    { id: 'pbl_002', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_5a', title: 'P5: Kewirausahaan — Kemasan Ramah Lingkungan & Market Day Sehat', theme: 'P5_KEWIRAUSAHAAN', teamName: 'Tim Wirausaha Muda 5-A', progressPercent: 95, finalScore: 94 },
    { id: 'pbl_003', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_5b', title: 'P5: Bhinneka Tunggal Ika — Peta Digital Budaya & Kuliner Nusantara', theme: 'P5_BHINNEKA_TUNGGAL_IKA', teamName: 'Tim Harmoni 5-B', progressPercent: 72 },
    { id: 'pbl_004', tenantId: tenantA, schoolId: sdId, classroomId: 'cls_6a', title: 'P5: Rekayasa Teknologi — Panel Surya Mini Penerangan Taman Sekolah', theme: 'P5_REKAYASA_TEKNOLOGI', teamName: 'Tim Energi Hijau 6-A', progressPercent: 80, finalScore: 90 }
  );

  db.teacherTrainings.push(
    { id: 'trg_002', tenantId: tenantA, schoolId: sdId, teacherId: 'usr_teacher_siti', title: 'Pelatihan Pendidikan Inklusif & Penyusunan IEP Sekolah Dasar', provider: 'Direktorat GTK Kemdikbudristek', cpdHours: 24, completionDate: isoDay(-40), certificateNumber: 'GTK-INC/2026/0412' },
    { id: 'trg_003', tenantId: tenantA, schoolId: sdId, teacherId: 'usr_teacher_ahmad', title: 'Sertifikasi Instruktur Robotika & Berpikir Komputasional SD/SMP', provider: 'SEAMEO QITEP in Science', cpdHours: 40, completionDate: isoDay(-22), certificateNumber: 'SEAQIS/2026/ROB-119' },
    { id: 'trg_004', tenantId: tenantA, schoolId: sdId, teacherId: 'usr_sd_principal', title: 'Kepemimpinan Transformasional & Tata Kelola Sekolah Berbasis Data', provider: 'Lembaga Pengembangan Kepala Sekolah', cpdHours: 36, completionDate: isoDay(-15), certificateNumber: 'LPKS-DKI/2026/774' }
  );

  db.parentConferences.push(
    { id: 'pconf_002', tenantId: tenantA, schoolId: sdId, teacherId: 'usr_teacher_budi', parentName: 'Hendra Gunawan', studentName: 'Nadia Salsabila', scheduledTime: `${isoDay(4)} 14:00`, topic: 'Review Akomodasi Belajar Inklusif & Pengayaan Matematika', status: 'SCHEDULED' },
    { id: 'pconf_003', tenantId: tenantA, schoolId: sdId, teacherId: 'usr_teacher_budi', parentName: 'Lestari Handayani', studentName: 'Bagas Arya Wibowo', scheduledTime: `${isoDay(5)} 13:30`, topic: 'Kolaborasi Rutinitas Belajar Rumah & Kedisiplinan Pagi', status: 'SCHEDULED' },
    { id: 'pconf_004', tenantId: tenantA, schoolId: sdId, teacherId: 'usr_teacher_siti', parentName: 'Dewi Anggraini', studentName: 'Rafi Ramadhan Putra', scheduledTime: `${isoDay(-6)} 14:30`, topic: 'Evaluasi Kemajuan Literasi & Proyek P5 Semester Ganjil', status: 'COMPLETED' }
  );

  db.alumniMembers.push(
    { id: 'alm_002', tenantId: tenantA, schoolId: sdId, name: 'Nadia Larasati, M.Arch.', graduationYear: 2011, currentProfession: 'Lead Sustainable Architect', company: 'Nusantara Green Studio Jakarta', canMentor: true },
    { id: 'alm_003', tenantId: tenantA, schoolId: sdId, name: 'Reza Mahendra, S.Kom., M.Sc.', graduationYear: 2013, currentProfession: 'Staff Software Engineer', company: 'Traveloka / EduTech Advisory', canMentor: true },
    { id: 'alm_004', tenantId: tenantA, schoolId: sdId, name: 'dr. Farah Aulia Putri', graduationYear: 2010, currentProfession: 'Dokter Spesialis Anak', company: 'RSUPN Dr. Cipto Mangunkusumo', canMentor: true },
    { id: 'alm_005', tenantId: tenantA, schoolId: sdId, name: 'Dimas Pradipta, CFA', graduationYear: 2009, currentProfession: 'VP Financial Strategy', company: 'Bank Mandiri Tbk', canMentor: false }
  );

  db.earlyWarningSignals.push(
    { id: 'ews_002', tenantId: tenantA, schoolId: sdId, studentId: 'std_003', studentName: 'Bagas Arya Wibowo', riskLevel: 'MEDIUM', reason: 'Keterlambatan 2 kali dalam 10 hari terakhir dan nilai CBT pecahan 50/100; disarankan pengayaan terpandu.', detectedAt: isoAt(-1, 3, 0), status: 'ACTIVE' },
    { id: 'ews_003', tenantId: tenantA, schoolId: sdId, studentId: 'std_008', studentName: 'Calista Dewi Anjani', riskLevel: 'MEDIUM', reason: 'Tagihan SPP Desember belum lunas dan kartu pintar dalam status diblokir sementara.', detectedAt: isoAt(-1, 4, 0), status: 'ACTIVE' },
    { id: 'ews_004', tenantId: tenantA, schoolId: sdId, studentId: 'std_005', studentName: 'Rafi Ramadhan Putra', riskLevel: 'LOW', reason: 'Pembayaran SPP masih berstatus parsial (60%) — pengingat otomatis terjadwal.', detectedAt: isoAt(-2, 2, 0), status: 'INTERVENED' }
  );

  db.offlineQueueItems.push(
    { id: 'sync_002', tenantId: tenantA, schoolId: sdId, action: 'OFFLINE_GRADE_DRAFT_SYNC', payloadSummary: '24 entri nilai formatif Matematika Kelas 5-A berhasil disinkronkan dari tablet guru', queuedAt: isoAt(-1, 5, 0), syncStatus: 'SYNCED' },
    { id: 'sync_003', tenantId: tenantA, schoolId: sdId, action: 'CANTEEN_POS_BATCH_SETTLE', payloadSummary: '18 transaksi kartu NFC kantin saat jaringan sempat lambat telah tersinkron', queuedAt: isoAt(0, 2, 0), syncStatus: 'SYNCED' },
    { id: 'sync_004', tenantId: tenantA, schoolId: sdId, action: 'LIBRARY_SCAN_QUEUE', payloadSummary: '3 peminjaman buku barcode menunggu konfirmasi sinkronisasi berikutnya', queuedAt: isoAt(0, 3, 0), syncStatus: 'PENDING' }
  );

  // Additional rich audit logs for Tata Kelola / Audit Trail
  const extraAudits: Array<[string, string | null, string, string, string, string, string, Record<string, unknown>]> = [
    [tenantA, sdId, 'usr_sd_principal', 'Dra. Sri Wahyuni, M.Pd.', 'REPORT_CARD_PUBLISHED', 'reportCard', 'rep_std_001_pub', { student: 'Kenji Pratama', average: 90.5 }],
    [tenantA, sdId, 'usr_teacher_budi', 'Budi Pratama, S.Pd.', 'GRADES_BULK_UPDATED', 'classroom', 'cls_5a', { count: 10, subject: 'Matematika & IPA' }],
    [tenantA, sdId, 'usr_finance_maya', 'Maya Puspita, S.Ak.', 'INVOICE_SETTLED', 'invoice', 'inv_004', { amount: 850000, method: 'VIRTUAL_ACCOUNT' }],
    [tenantA, sdId, 'usr_sd_staff_tu', 'Rina Kusuma, S.E.', 'PPDB_STATUS_UPDATED', 'admission', 'app_002', { status: 'ACCEPTED', candidate: 'Dimas Anggara' }],
    [tenantA, sdId, 'usr_librarian_dewi', 'Dewi Kartika, S.I.Pust.', 'BOOK_LOAN_RECORDED', 'bookLoan', 'bloan_002', { book: 'Coding untuk Anak', student: 'Kenji Pratama' }],
    [tenantA, sdId, 'usr_yayasan_admin', 'Prof. Bambang Sudirman', 'DOMAIN_VERIFIED', 'domainClaim', 'dom_001', { domain: 'sd.yayasannusantara.sch.id' }],
    [tenantA, sdId, 'usr_sd_principal', 'Dra. Sri Wahyuni, M.Pd.', 'CALENDAR_EXCEPTION_CREATED', 'calendar', 'cexc_002', { kind: 'REPLACE', date: nextMonday }],
    [tenantA, null, 'usr_super_admin', 'Administrator Platform Edumora', 'INTEGRATION_HEALTH_CHECK', 'integration', 'all', { mode: 'DEMO_PREVIEW', healthyCount: 14, profile: 'preview' }],
    [tenantA, sdId, 'usr_yayasan_admin', 'Prof. Bambang Sudirman', 'INTEGRATION_TEST_DEMO', 'integration', 'dapodik', { status: 'Demo Mode', latencyMs: 18, note: 'Simulasi sinkronisasi Dapodik Kemendikbud berhasil' }],
    [tenantA, sdId, 'usr_yayasan_admin', 'Prof. Bambang Sudirman', 'INTEGRATION_TEST_DEMO', 'integration', 'midtrans', { status: 'Demo Mode', latencyMs: 22, note: 'Simulasi pembayaran Snap & QRIS Kantin terverifikasi' }],
    [tenantB, mandiriId, 'usr_mandiri_principal', 'H. Ridwan Kamil, M.Ed.', 'SYSTEM_BOOTSTRAP', 'tenant', tenantB, { message: 'Sinkronisasi data operasional SMA Mandiri Harapan Bandung selesai' }],
  ];
  for (const [tenantId, schoolId, userId, userName, action, resource, resourceId, details] of extraAudits) {
    db.addAuditLog({ tenantId, schoolId, userId, userName, action, resource, resourceId, details });
  }

  // ---------------------------------------------------------------------------
  // 19. Complete Secondary-School Coverage (SMP Nusantara, SMA Nusantara, SMA Mandiri)
  // Guarantees ZERO empty screens when switching between any of the 4 demo schools
  // ---------------------------------------------------------------------------
  const secondarySpecs: Array<{
    code: string;
    tenantId: string;
    schoolId: string;
    schoolName: string;
    classroomId: string;
    studentId: string;
    studentName: string;
    subjectId: string;
    teacherId: string;
    teacherName: string;
    principalId: string;
    principalName: string;
    canteenItemId: string;
    canteenItemName: string;
    canteenPrice: number;
    hasFullOps: boolean;
  }> = [
    {
      code: 'smp',
      tenantId: tenantA,
      schoolId: smpId,
      schoolName: 'SMP Nusantara Jakarta',
      classroomId: 'cls_smp_7a',
      studentId: 'std_smp_001',
      studentName: 'Alvaro Bintang Pratama',
      subjectId: 'sub_smp_mat',
      teacherId: 'usr_smp_teacher',
      teacherName: 'Ir. Wahyu Nugroho, S.Pd.',
      principalId: 'usr_smp_principal',
      principalName: 'Drs. Hendra Gunawan, M.Pd.',
      canteenItemId: 'can_smp_001',
      canteenItemName: 'Nasi Ayam Geprek Sambal Matah',
      canteenPrice: 18000,
      hasFullOps: false,
    },
    {
      code: 'sma',
      tenantId: tenantA,
      schoolId: smaId,
      schoolName: 'SMA Nusantara Jakarta',
      classroomId: 'cls_sma_10a',
      studentId: 'std_sma_001',
      studentName: 'Muhammad Farrel Hakim',
      subjectId: 'sub_sma_fis',
      teacherId: 'usr_sma_teacher',
      teacherName: 'Dra. Mega Puspita, M.Pd.',
      principalId: 'usr_sma_principal',
      principalName: 'Dr. Ratna Dewi, M.Si.',
      canteenItemId: 'can_sma_001',
      canteenItemName: 'Rice Bowl Chicken Katsu',
      canteenPrice: 22000,
      hasFullOps: false,
    },
    {
      code: 'mnd',
      tenantId: tenantB,
      schoolId: mandiriId,
      schoolName: 'SMA Mandiri Harapan Bandung',
      classroomId: 'cls_mandiri_10a',
      studentId: 'std_mandiri_001',
      studentName: db.students.find(s => s.id === 'std_mandiri_001')?.fullName || 'Siswa Mandiri 01',
      subjectId: 'sub_mnd_mat',
      teacherId: 'usr_mandiri_teacher',
      teacherName: 'Dr. Dedi Kurniawan, M.Si.',
      principalId: 'usr_mandiri_principal',
      principalName: 'H. Ridwan Kamil, M.Ed.',
      canteenItemId: 'can_mnd_001',
      canteenItemName: 'Nasi Goreng Kampung Sehat',
      canteenPrice: 17000,
      hasFullOps: true,
    },
  ];

  for (const sc of secondarySpecs) {
    // Always populate modules missing across SMP, SMA, and Mandiri
    if (!db.busPassengers.some(b => b.schoolId === sc.schoolId)) {
      const routeId = db.transportRoutes.find(r => r.schoolId === sc.schoolId)?.id || `trp_${sc.code}_001`;
      if (!db.transportRoutes.some(r => r.schoolId === sc.schoolId)) {
        db.transportRoutes.push({
          id: routeId,
          tenantId: sc.tenantId,
          schoolId: sc.schoolId,
          routeName: `Rute Shuttle Utama ${sc.schoolName}`,
          busNumber: `Bus ${sc.code.toUpperCase()}-01`,
          driverName: 'Pak Slamet Widodo',
          driverPhone: '081277001122',
          capacity: 28,
          activePassengers: 18,
        });
      }
      db.busPassengers.push({
        id: `bpax_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        routeId,
        studentId: sc.studentId,
        pickupPoint: 'Halte Utama Gerbang Perumahan',
        dropoffPoint: 'Halte Utama Gerbang Perumahan',
        status: 'BOARDED',
      });
    }

    if (!db.healthProfiles.some(h => h.schoolId === sc.schoolId)) {
      db.healthProfiles.push({
        id: `hlth_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        studentId: sc.studentId,
        bloodType: 'O+',
        allergies: ['Tidak ada alergi tercatat'],
        emergencyContact: `Wali Murid ${sc.studentName}`,
        emergencyPhone: '081234560000',
      });
    }
    if (!db.clinicVisits.some(v => v.schoolId === sc.schoolId)) {
      db.clinicVisits.push({
        id: `clnc_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        studentId: sc.studentId,
        complaint: 'Kelelahan ringan setelah latihan olahraga pagi',
        diagnosis: 'Dehidrasi ringan',
        treatment: 'Istirahat 20 menit di ruang UKS dan pemberian cairan elektrolit',
        restedInClinic: true,
        visitedAt: isoAt(-2, 3, 15),
      });
    }

    if (!db.scholarshipPrograms.some(p => p.schoolId === sc.schoolId)) {
      const progId = `sch_prog_${sc.code}_001`;
      db.scholarshipPrograms.push({
        id: progId,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        name: `Beasiswa Prestasi Akademik & Sains ${sc.schoolName}`,
        criteria: 'Rata-rata nilai rapor >= 88 dan aktif organisasi atau olimpiade',
        totalBudget: 60000000,
        allocatedBudget: 24000000,
        academicYear: '2026/2027',
      });
      db.scholarshipApplications.push({
        id: `schap_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        programId: progId,
        studentId: sc.studentId,
        requestedAmount: 6000000,
        status: 'APPROVED',
        reviewedBy: sc.principalName,
      });
    }

    if (!db.inclusiveIepPlans.some(p => p.schoolId === sc.schoolId)) {
      db.inclusiveIepPlans.push({
        id: `iep_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        studentId: sc.studentId,
        diagnosis: 'Program Pengayaan Potensi Akademik & Bakat STEM (Gifted)',
        accommodations: ['Akses modul riset lanjutan', 'Pendampingan persiapan OSN tingkat provinsi'],
        learningGoals: 'Menyelesaikan karya tulis ilmiah remaja dan proyek inovasi sekolah',
        caseManagerTeacherId: sc.teacherId,
        reviewDate: isoDay(30),
      });
    }

    if (!db.adaptiveSkills.some(a => a.schoolId === sc.schoolId)) {
      db.adaptiveSkills.push({
        id: `adp_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        studentId: sc.studentId,
        subjectId: sc.subjectId,
        skillName: 'Pemecahan Masalah Analitis & Penalaran Numerik Terapan',
        masteryLevel: 91,
        recommendedRemediation: 'Lanjutkan ke modul pengayaan olimpiade dan studi kasus kontekstual.',
      });
    }
    if (!db.portfolioArtifacts.some(p => p.schoolId === sc.schoolId)) {
      db.portfolioArtifacts.push({
        id: `port_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        studentId: sc.studentId,
        title: `Karya Ilmiah & Prototipe Inovasi ${sc.schoolName}`,
        category: 'PROJECT',
        description: 'Laporan eksperimen sains terapan yang dipresentasikan pada pekan karya sekolah.',
        verificationStatus: 'VERIFIED',
        date: isoDay(-7),
      });
    }
    if (!db.pblProjects.some(p => p.schoolId === sc.schoolId)) {
      db.pblProjects.push({
        id: `pbl_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        classroomId: sc.classroomId,
        title: `P5: Rekayasa Teknologi & Lingkungan Berkelanjutan (${sc.schoolName})`,
        theme: 'P5_REKAYASA_TEKNOLOGI',
        teamName: `Tim Inovator ${sc.code.toUpperCase()}`,
        progressPercent: 86,
        finalScore: 92,
      });
    }
    if (!db.teacherTrainings.some(t => t.schoolId === sc.schoolId)) {
      db.teacherTrainings.push({
        id: `trg_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        teacherId: sc.teacherId,
        title: 'Workshop Asesmen Kurikulum Merdeka & Pembelajaran Berdiferensiasi',
        provider: 'Kemdikbudristek — PMM',
        cpdHours: 32,
        completionDate: isoDay(-20),
        certificateNumber: `PMM-${sc.code.toUpperCase()}/2026/088`,
      });
    }
    if (!db.parentConferences.some(c => c.schoolId === sc.schoolId)) {
      db.parentConferences.push({
        id: `pconf_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        teacherId: sc.teacherId,
        parentName: `Wali Murid ${sc.studentName}`,
        studentName: sc.studentName,
        scheduledTime: `${isoDay(4)} 14:00`,
        topic: 'Konsultasi Perkembangan Akademik & Rencana Studi Semester Genap',
        status: 'SCHEDULED',
      });
    }
    if (!db.alumniMembers.some(a => a.schoolId === sc.schoolId)) {
      db.alumniMembers.push({
        id: `alm_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        name: `Arif Budiman, M.T. (Alumni ${sc.code.toUpperCase()})`,
        graduationYear: 2016,
        currentProfession: 'Product Engineer & Mentor Karir',
        company: 'Nusantara Tech Labs',
        canMentor: true,
      });
    }
    if (!db.earlyWarningSignals.some(e => e.schoolId === sc.schoolId)) {
      db.earlyWarningSignals.push({
        id: `ews_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        studentId: sc.studentId,
        studentName: sc.studentName,
        riskLevel: 'LOW',
        reason: 'Pemantauan rutin jadwal latihan olimpiade agar tidak mengganggu beban tugas harian.',
        detectedAt: isoAt(-1, 3, 0),
        status: 'INTERVENED',
      });
    }
    if (!db.offlineQueueItems.some(q => q.schoolId === sc.schoolId)) {
      db.offlineQueueItems.push({
        id: `sync_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        action: 'BATCH_ATTENDANCE_INGESTION',
        payloadSummary: `Sinkronisasi presensi harian ${sc.schoolName} selesai 100%`,
        queuedAt: isoAt(0, 1, 30),
        syncStatus: 'SYNCED',
      });
    }

    if (sc.hasFullOps) continue;

    // Additional operational collections for SMP & SMA Nusantara
    if (!db.courseModules.some(m => m.schoolId === sc.schoolId)) {
      db.courseModules.push({
        id: `mod_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        classroomId: sc.classroomId,
        subjectId: sc.subjectId,
        title: `Modul Digital: Pemecahan Masalah Sains & Numerasi (${sc.code.toUpperCase()})`,
        description: 'Bahan ajar terstruktur dilengkapi video praktikum dan latihan HOTS.',
        content: 'Pelajari langkah analisis variabel, pemodelan grafik, serta evaluasi hasil eksperimen.',
        createdAt: isoAt(-4, 2, 0),
      });
    }
    if (!db.assignments.some(a => a.schoolId === sc.schoolId)) {
      const asgId = `asg_${sc.code}_001`;
      db.assignments.push({
        id: asgId,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        classroomId: sc.classroomId,
        subjectId: sc.subjectId,
        teacherId: sc.teacherId,
        title: `Tugas Analisis Kasus & Laporan Praktikum ${sc.code.toUpperCase()}`,
        instructions: 'Unggah laporan analisis lengkap beserta grafik pengamatan.',
        dueDate: isoDay(5),
        maxScore: 100,
        createdAt: isoAt(-3, 2, 0),
      });
      db.assignmentSubmissions.push({
        id: `subm_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        assignmentId: asgId,
        studentId: sc.studentId,
        content: 'Laporan praktikum dan interpretasi data percobaan telah diselesaikan sesuai rubrik.',
        submittedAt: isoAt(-1, 4, 0),
        score: 93,
        feedback: 'Analisis tajam dan penyajian data sangat sistematis.',
        status: 'GRADED',
      });
    }
    if (!db.examPapers.some(e => e.schoolId === sc.schoolId)) {
      const qId = `q_${sc.code}_001`;
      const exId = `exam_${sc.code}_001`;
      db.questions.push({
        id: qId,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        subjectId: sc.subjectId,
        type: 'MULTIPLE_CHOICE',
        prompt: `Soal Evaluasi Kompetensi ${sc.code.toUpperCase()}: Jika kecepatan rata-rata 60 km/jam selama 2,5 jam, berapa jarak yang ditempuh?`,
        options: ['120 km', '140 km', '150 km', '180 km'],
        correctOptionIndex: 2,
        scoreWeight: 100,
      });
      db.examPapers.push({
        id: exId,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        classroomId: sc.classroomId,
        subjectId: sc.subjectId,
        title: `Tryout CBT Tengah Semester ${sc.schoolName}`,
        token: `${sc.code.toUpperCase()}-2026`,
        durationMinutes: 60,
        questionIds: [qId],
        isActive: true,
        createdAt: isoAt(-4, 2, 0),
      });
      db.examAttempts.push({
        id: `att_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        examPaperId: exId,
        studentId: sc.studentId,
        startedAt: isoAt(-2, 2, 0),
        submittedAt: isoAt(-2, 2, 35),
        answers: { [qId]: 2 },
        autoScore: 100,
        isFinalized: true,
      });
    }

    if (!db.canteenOrders.some(o => o.schoolId === sc.schoolId)) {
      db.canteenOrders.push({
        id: `cord_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        studentId: sc.studentId,
        totalAmount: sc.canteenPrice,
        items: [{ itemId: sc.canteenItemId, name: sc.canteenItemName, qty: 1, price: sc.canteenPrice }],
        paymentMethod: 'WALLET',
        paymentStatus: 'PAID',
        createdAt: isoAt(-1, 5, 0),
      });
    }
    if (!db.canteenPayments.some(p => p.schoolId === sc.schoolId)) {
      db.canteenPayments.push({
        id: `cpay_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        studentId: sc.studentId,
        items: [{ itemId: sc.canteenItemId, name: sc.canteenItemName, price: sc.canteenPrice, qty: 1 }],
        amount: sc.canteenPrice,
        status: 'PAID',
        checkoutState: 'READY',
        providerStatus: 'settlement',
        createdAt: isoAt(-1, 5, 10),
        paidAt: isoAt(-1, 5, 11),
      });
    }

    if (!db.broadcastOutbox.some(b => b.schoolId === sc.schoolId)) {
      db.broadcastOutbox.push({
        id: `bc_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        channel: 'EMAIL',
        recipientName: sc.principalName,
        recipientTarget: sc.principalId,
        message: `Ringkasan operasional harian ${sc.schoolName}: presensi di atas 97% dan kegiatan akademik berjalan lancar.`,
        status: 'SENT',
        deliveryMode: 'DEMO',
        sentAt: isoAt(0, 1, 20),
      });
    }

    if (!db.admissionPeriods.some(p => p.schoolId === sc.schoolId)) {
      const perId = `ppdb_${sc.code}_2027`;
      db.admissionPeriods.push({
        id: perId,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        title: `PPDB ${sc.schoolName} 2027/2028`,
        academicYear: '2027/2028',
        quota: 150,
        isOpen: true,
        startDate: isoDay(-15),
        endDate: isoDay(90),
      });
      db.admissionApplications.push({
        id: `app_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        periodId: perId,
        registrationNumber: `REG-${sc.code.toUpperCase()}-2027-001`,
        candidateName: `Calon Peserta Didik ${sc.code.toUpperCase()} 01`,
        candidateNisn: sc.code === 'sma' ? '0099112233' : '0109112233',
        guardianName: 'Bapak Rudi Santoso',
        guardianPhone: '081288776655',
        chosenLevel: sc.code === 'sma' ? 'Kelas 10' : 'Kelas 7',
        status: 'VERIFIED',
        submittedAt: isoAt(-3, 2, 0),
      });
    }

    if (!db.smartCards.some(c => c.schoolId === sc.schoolId)) {
      db.smartCards.push({
        id: `crd_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        studentId: sc.studentId,
        cardUid: `NFC-${sc.code.toUpperCase()}-2026-001`,
        qrToken: `QR-${sc.code.toUpperCase()}-${sc.studentId}`,
        status: 'ACTIVE',
        issuedAt: isoAt(-45, 2, 0),
        lastUsedAt: isoAt(0, 1, 15),
      });
    }

    if (!db.employees.some(e => e.schoolId === sc.schoolId)) {
      const empId = `emp_${sc.code}_001`;
      db.employees.push({
        id: empId,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        userId: sc.teacherId,
        nip: `19890512${sc.code === 'smp' ? '2016' : '2017'}01`,
        position: `Guru Tetap & Koordinator Akademik ${sc.code.toUpperCase()}`,
        employmentType: 'PERMANENT',
        baseSalary: 6800000,
        bankAccount: `BCA 8810-9900-${sc.code === 'smp' ? '11' : '22'}`,
        joinedDate: '2017-07-01',
      });
      db.staffAttendances.push({
        id: `satt_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        employeeId: empId,
        date: isoDay(0),
        checkInTime: '06:50',
        checkOutTime: '15:15',
        status: 'PRESENT',
      });
      db.leaveRequests.push({
        id: `lv_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        employeeId: empId,
        type: 'IMPORTANT',
        startDate: isoDay(8),
        endDate: isoDay(9),
        reason: 'Pendampingan delegasi siswa pada lomba sains tingkat provinsi',
        status: 'APPROVED',
      });
      db.payrollSlips.push({
        id: `pay_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        employeeId: empId,
        periodMonth: currentMonth,
        baseSalary: 6800000,
        allowances: 1600000,
        deductions: 340000,
        netSalary: 8060000,
        status: 'PAID',
        paidAt: isoAt(-3, 2, 0),
      });
    }

    if (!db.books.some(b => b.schoolId === sc.schoolId)) {
      const bkId = `bk_${sc.code}_001`;
      db.books.push({
        id: bkId,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        isbn: `978-602-990-${sc.code === 'smp' ? '111' : '222'}-1`,
        title: `Referensi Utama Olimpiade Sains & Literasi ${sc.code.toUpperCase()}`,
        author: 'Tim Akademik Nasional',
        publisher: 'Pustaka Nusantara Press',
        category: 'Sains & Teknologi',
        totalCopies: 10,
        availableCopies: 9,
        shelfLocation: 'Rak A-01',
      });
      db.bookLoans.push({
        id: `bloan_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        bookId: bkId,
        studentId: sc.studentId,
        borrowDate: isoDay(-4),
        dueDate: isoDay(10),
        status: 'BORROWED',
        overdueFine: 0,
      });
    }

    if (!db.assetItems.some(a => a.schoolId === sc.schoolId)) {
      const astId = `ast_${sc.code}_001`;
      db.assetItems.push({
        id: astId,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        assetCode: `INV-${sc.code.toUpperCase()}-2026-001`,
        name: `Perangkat Laboratorium Digital & Interactive Display ${sc.code.toUpperCase()}`,
        category: 'LAB_INSTRUMENT',
        roomName: `Lab Utama ${sc.schoolName}`,
        acquiredYear: 2025,
        purchaseValue: 48000000,
        condition: 'GOOD',
      });
      db.assetMaintenances.push({
        id: `mnt_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        assetId: astId,
        issueDescription: 'Kalibrasi berkala sensor dan pembaruan perangkat lunak lab',
        cost: 850000,
        status: 'PENDING',
        requestedAt: isoAt(-2, 2, 0),
      });
    }

    if (!db.counselingCases.some(c => c.schoolId === sc.schoolId)) {
      db.counselingCases.push({
        id: `cns_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        studentId: sc.studentId,
        counselorId: sc.principalId,
        caseTitle: `Pemetaan Minat & Strategi Belajar ${sc.studentName}`,
        confidentialNotes: 'Sesi pemetaan minat karir dan strategi manajemen waktu menjelang ujian semester.',
        confidentialityLevel: 'MANAGEMENT_SHARED',
        status: 'IN_PROGRESS',
        openedAt: isoAt(-4, 2, 0),
      });
      db.behaviorRecords.push({
        id: `bhv_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        studentId: sc.studentId,
        reporterId: sc.teacherId,
        type: 'MERIT',
        points: 20,
        description: `Terpilih menjadi perwakilan ${sc.schoolName} dalam forum pelajar berprestasi`,
        date: isoDay(-3),
      });
    }

    if (!db.storeItems.some(s => s.schoolId === sc.schoolId)) {
      db.storeItems.push({
        id: `str_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        name: `Seragam Batik & Paket Buku ${sc.schoolName}`,
        sku: `SRG-${sc.code.toUpperCase()}-001`,
        category: 'UNIFORM',
        price: 165000,
        stock: 60,
      });
    }

    if (!db.facilityRooms.some(f => f.schoolId === sc.schoolId)) {
      const facId = `fac_${sc.code}_001`;
      db.facilityRooms.push({
        id: facId,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        name: `Aula Serbaguna & Ruang Seminar ${sc.schoolName}`,
        capacity: 180,
        description: 'Dilengkapi proyektor laser, tata suara profesional, dan koneksi Wi-Fi 6',
        isAvailable: true,
      });
      db.facilityReservations.push({
        id: `fres_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        facilityId: facId,
        bookedByUserId: sc.teacherId,
        purpose: `Seminar Akademik & Presentasi Proyek P5 ${sc.schoolName}`,
        date: isoDay(5),
        startTime: '09:00',
        endTime: '12:00',
        status: 'APPROVED',
      });
    }

    if (!db.documentWorkflows.some(d => d.schoolId === sc.schoolId)) {
      db.documentWorkflows.push({
        id: `doc_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        referenceNumber: `021/YPN-${sc.code.toUpperCase()}/SK/XII/2026`,
        title: `SK Penetapan Jadwal Evaluasi & Rapor Semester ${sc.schoolName}`,
        category: 'DECREE',
        content: 'Penetapan jadwal penilaian akhir semester, rapat dewan guru, dan penerbitan rapor digital.',
        initiatorId: sc.teacherId,
        currentApproverRole: 'SCHOOL_PRINCIPAL',
        status: 'APPROVED',
        createdAt: isoAt(-5, 2, 0),
      });
    }

    if (!db.emergencyDrills.some(d => d.schoolId === sc.schoolId)) {
      db.emergencyDrills.push({
        id: `drl_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        drillType: 'EARTHQUAKE',
        musterPoint: `Lapangan Utama ${sc.schoolName}`,
        totalPresent: 410,
        totalAccounted: 410,
        status: 'RESOLVED',
        initiatedAt: isoAt(-12, 2, 0),
      });
    }
    if (!db.bullyingReports.some(b => b.schoolId === sc.schoolId)) {
      db.bullyingReports.push({
        id: `bly_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        isAnonymous: true,
        incidentType: 'SOCIAL',
        incidentDetails: 'Laporan ketegangan komunikasi antarkelompok tugas yang telah dimediasi oleh tim BK.',
        severity: 'LOW',
        status: 'RESOLVED',
        reportedAt: isoAt(-8, 3, 0),
      });
    }

    if (!db.accreditationStandards.some(a => a.schoolId === sc.schoolId)) {
      db.accreditationStandards.push(
        { id: `acc_${sc.code}_001`, tenantId: sc.tenantId, schoolId: sc.schoolId, standardCode: 'STD-01', title: 'Standar Kompetensi Lulusan', selfScore: 95, maxScore: 100, evidenceCount: 16, status: 'COMPLIANT' },
        { id: `acc_${sc.code}_002`, tenantId: sc.tenantId, schoolId: sc.schoolId, standardCode: 'STD-02', title: 'Standar Isi & Kurikulum', selfScore: 93, maxScore: 100, evidenceCount: 14, status: 'COMPLIANT' }
      );
    }
    if (!db.budgetPlans.some(b => b.schoolId === sc.schoolId)) {
      db.budgetPlans.push({
        id: `bdg_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        fiscalYear: '2026/2027',
        programName: `Penguatan Sarana Lab Digital & Operasional ${sc.schoolName}`,
        category: 'SARPRAS',
        plannedAmount: 75000000,
        spentAmount: 48500000,
      });
    }
    if (!db.knowledgeDocuments.some(k => k.schoolId === sc.schoolId)) {
      db.knowledgeDocuments.push({
        id: `kdoc_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        title: `Pedoman Akademik & Tata Tertib ${sc.schoolName}`,
        category: 'POLICY',
        content: `Dokumen panduan pelaksanaan pembelajaran, penilaian, tata tertib, dan layanan siswa ${sc.schoolName}.`,
        accessRole: 'ALL',
        updatedAt: isoAt(-3, 2, 0),
      });
    }
    if (!db.workflowRules.some(w => w.schoolId === sc.schoolId)) {
      db.workflowRules.push({
        id: `wf_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        eventTrigger: 'STUDENT_ABSENT',
        action: 'SEND_WHATSAPP',
        isActive: true,
      });
    }
    if (!db.integrationConnectors.some(c => c.schoolId === sc.schoolId)) {
      db.integrationConnectors.push(
        { id: `conn_${sc.code}_001`, tenantId: sc.tenantId, schoolId: sc.schoolId, provider: 'KEMDIKBUD_DAPODIK', status: 'CONNECTED', lastSyncAt: isoAt(0, 1, 0) },
        { id: `conn_${sc.code}_002`, tenantId: sc.tenantId, schoolId: sc.schoolId, provider: 'MIDTRANS_GATEWAY', status: 'CONNECTED', lastSyncAt: isoAt(0, 1, 10) }
      );
    }

    // Ensure Media Assets & Events/Registrations exist for SMP & SMA too
    if (!db.mediaAssets.some(m => m.schoolId === sc.schoolId)) {
      const pdfBuf = makeMinimalPdf(`Kalender Akademik ${sc.schoolName}`, 'Dokumen jadwal semester 2026/2027 untuk mode demo.');
      const sha = crypto.createHash('sha256').update(pdfBuf).digest('hex');
      const objectKey = `tenant/${sc.tenantId}/school/${sc.schoolId}/${sha}`;
      seedDemoMediaBlob(objectKey, pdfBuf);
      db.mediaAssets.push({
        id: `med_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        objectKey,
        name: `Kalender_Akademik_${sc.code.toUpperCase()}_2026.pdf`,
        contentType: 'application/pdf',
        size: pdfBuf.length,
        sha256: sha,
        createdBy: sc.principalId,
        createdAt: isoAt(-6, 2, 0),
      });
    }

    let evId = db.schoolEvents.find(e => e.schoolId === sc.schoolId)?.id;
    if (!evId) {
      evId = `ev_${sc.code}_001`;
      db.schoolEvents.push({
        id: evId,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        title: `Pekan Riset & Ekspo Akademik ${sc.schoolName}`,
        kind: 'EVENT',
        description: `Pameran karya sains, literasi, dan inovasi proyek P5 siswa ${sc.schoolName}.`,
        startAt: currentMonthIso(22, 1, 30),
        endAt: currentMonthIso(22, 6, 30),
        capacity: 200,
        requiresGuardianConsent: false,
        status: 'OPEN',
        createdAt: isoAt(-5, 2, 0),
      });
    }
    if (!db.eventRegistrations.some(r => r.schoolId === sc.schoolId)) {
      db.eventRegistrations.push({
        id: `evreg_${sc.code}_001`,
        tenantId: sc.tenantId,
        schoolId: sc.schoolId,
        eventId: evId,
        studentId: sc.studentId,
        registeredBy: sc.principalId,
        status: 'REGISTERED',
        createdAt: isoAt(-2, 3, 0),
      });
    }
  }

  // Enrich Edumora Move (Smart Pickup, Shuttle Live GPS, Billing, AI Analytics & IoT Smart Gate)
  enrichMoveDemoData(db);
}

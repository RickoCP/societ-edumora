import crypto from 'node:crypto';
import type { Request, RequestHandler, Response, Router } from 'express';
import { z } from 'zod';
import type { AuthContext } from './auth.ts';
import { db } from './db.ts';
import { demoMode, deny } from './scope.ts';

const ctx = (req: Request) => (req as any).auth as AuthContext;
const isSchoolAdmin = (a: AuthContext) =>
  ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'].includes(a.role) ||
  (demoMode() && a.role === 'PLATFORM_SUPER_ADMIN');
const isEducator = (a: AuthContext) =>
  isSchoolAdmin(a) || ['TEACHER', 'HOMEROOM_TEACHER'].includes(a.role);

function auditSchool(
  auth: AuthContext,
  schoolId: string,
  action: string,
  resource: string,
  resourceId: string,
  details: Record<string, unknown>,
) {
  db.addAuditLog({
    tenantId: auth.tenantId,
    schoolId,
    userId: auth.user.id,
    userName: auth.user.name,
    action,
    resource,
    resourceId,
    details,
  });
}

function schoolInTenant(auth: AuthContext, schoolId: string) {
  return db.schools.find((s) => s.id === schoolId && s.tenantId === auth.tenantId);
}

function studentInSchool(auth: AuthContext, schoolId: string, studentId: string) {
  return db.students.find((s) => s.id === studentId && s.schoolId === schoolId && s.tenantId === auth.tenantId);
}

function timeRangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string) {
  return aStart < bEnd && aEnd > bStart;
}

export function attachDomainActionRoutes(router: Router, requireAuth: RequestHandler) {
  // ── M14 / P2-04: Smart Student Cards lifecycle (issue & replace) ──────────
  router.post('/schools/:schoolId/smart-cards', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Penerbitan kartu pelajar khusus admin sekolah.');
    if (!schoolInTenant(auth, schoolId)) return deny(res, 404, 'SCHOOL_NOT_FOUND', 'Unit sekolah tidak ditemukan.');
    const parsed = z.object({
      studentId: z.string().trim().min(1).max(120),
      cardUid: z.string().trim().min(4).max(64).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data penerbitan kartu tidak valid.');
    const student = studentInSchool(auth, schoolId, parsed.data.studentId);
    if (!student) return deny(res, 400, 'INVALID_STUDENT', 'Siswa tidak ditemukan di unit ini.');
    const existingActive = db.smartCards.find(
      (c) => c.tenantId === auth.tenantId && c.schoolId === schoolId && c.studentId === student.id && c.status === 'ACTIVE',
    );
    if (existingActive) {
      return deny(res, 409, 'ACTIVE_CARD_EXISTS', 'Siswa sudah memiliki kartu aktif. Gunakan penggantian kartu untuk mengganti.');
    }
    const cardUid = parsed.data.cardUid || `UID-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    if (db.smartCards.some((c) => c.tenantId === auth.tenantId && c.cardUid === cardUid)) {
      return deny(res, 409, 'DUPLICATE_CARD_UID', 'UID kartu sudah digunakan.');
    }
    const card = {
      id: `card_${crypto.randomUUID()}`,
      tenantId: auth.tenantId,
      schoolId,
      studentId: student.id,
      cardUid,
      qrToken: `QR-${crypto.randomBytes(12).toString('hex')}`,
      status: 'ACTIVE' as const,
      issuedAt: new Date().toISOString(),
    };
    db.smartCards.unshift(card);
    auditSchool(auth, schoolId, 'SMART_CARD_ISSUED', 'smart_card', card.id, { studentId: student.id, cardUid });
    return res.status(201).json({ data: card });
  });

  router.post('/schools/:schoolId/smart-cards/:id/replace', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Penggantian kartu pelajar khusus admin sekolah.');
    const oldCard = db.smartCards.find((c) => c.id === id && c.schoolId === schoolId && c.tenantId === auth.tenantId);
    if (!oldCard) return deny(res, 404, 'NOT_FOUND', 'Kartu pelajar tidak ditemukan.');
    const parsed = z.object({
      cardUid: z.string().trim().min(4).max(64).optional(),
      reason: z.string().trim().min(3).max(200).default('Kartu hilang/rusak'),
    }).safeParse(req.body || {});
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Alasan penggantian tidak valid.');
    const nextUid = parsed.data.cardUid || `UID-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    if (db.smartCards.some((c) => c.tenantId === auth.tenantId && c.cardUid === nextUid)) {
      return deny(res, 409, 'DUPLICATE_CARD_UID', 'UID kartu baru sudah digunakan.');
    }
    oldCard.status = 'EXPIRED';
    const newCard = {
      id: `card_${crypto.randomUUID()}`,
      tenantId: auth.tenantId,
      schoolId,
      studentId: oldCard.studentId,
      cardUid: nextUid,
      qrToken: `QR-${crypto.randomBytes(12).toString('hex')}`,
      status: 'ACTIVE' as const,
      issuedAt: new Date().toISOString(),
    };
    db.smartCards.unshift(newCard);
    auditSchool(auth, schoolId, 'SMART_CARD_REPLACED', 'smart_card', newCard.id, {
      replacedCardId: oldCard.id,
      studentId: oldCard.studentId,
      reason: parsed.data.reason,
    });
    return res.status(201).json({ data: { expiredCard: oldCard, newCard } });
  });

  // ── M27 / P2-09: Health Profile upsert ───────────────────────────────────
  router.put('/schools/:schoolId/health/profiles/:studentId', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, studentId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pembaruan profil kesehatan khusus petugas/admin sekolah.');
    const student = studentInSchool(auth, schoolId, studentId);
    if (!student) return deny(res, 404, 'NOT_FOUND', 'Siswa tidak ditemukan.');
    const parsed = z.object({
      bloodType: z.string().trim().min(1).max(10),
      allergies: z.array(z.string().trim().min(1).max(80)).max(20),
      emergencyContact: z.string().trim().min(2).max(120),
      emergencyPhone: z.string().trim().min(6).max(30),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Profil kesehatan tidak valid.');
    let profile = db.healthProfiles.find((h) => h.tenantId === auth.tenantId && h.schoolId === schoolId && h.studentId === studentId);
    const isNew = !profile;
    if (!profile) {
      profile = {
        id: `hp_${crypto.randomUUID()}`,
        tenantId: auth.tenantId,
        schoolId,
        studentId,
        ...parsed.data,
      };
      db.healthProfiles.unshift(profile);
    } else {
      Object.assign(profile, parsed.data);
    }
    auditSchool(auth, schoolId, isNew ? 'HEALTH_PROFILE_CREATED' : 'HEALTH_PROFILE_UPDATED', 'health_profile', profile.id, {
      studentId,
      allergyCount: profile.allergies.length,
    });
    return res.status(isNew ? 201 : 200).json({ data: { ...profile, studentName: student.fullName } });
  });

  // ── M37 / P2-09: Inclusive IEP revision ──────────────────────────────────
  router.patch('/schools/:schoolId/inclusive/iep-plans/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Revisi rencana IEP khusus koordinator inklusi atau pimpinan sekolah.');
    const plan = db.inclusiveIepPlans.find((p) => p.id === id && p.schoolId === schoolId && p.tenantId === auth.tenantId);
    if (!plan) return deny(res, 404, 'NOT_FOUND', 'Rencana IEP tidak ditemukan.');
    const parsed = z.object({
      diagnosis: z.string().trim().min(4).max(500).optional(),
      accommodations: z.array(z.string().trim().min(2).max(240)).min(1).max(12).optional(),
      learningGoals: z.string().trim().min(4).max(1000).optional(),
      reviewDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Perubahan rencana IEP tidak valid.');
    Object.assign(plan, parsed.data);
    auditSchool(auth, schoolId, 'INCLUSIVE_IEP_UPDATED', 'inclusive_iep_plan', plan.id, {
      studentId: plan.studentId,
      reviewDate: plan.reviewDate,
    });
    return res.json({ data: plan });
  });

  // ── M35 / P2-12: Emergency Drill headcount & resolution ──────────────────
  router.patch('/schools/:schoolId/emergency/drills/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Penutupan latihan darurat khusus pimpinan atau admin sekolah.');
    const drill = db.emergencyDrills.find((d) => d.id === id && d.schoolId === schoolId && d.tenantId === auth.tenantId);
    if (!drill) return deny(res, 404, 'NOT_FOUND', 'Latihan darurat tidak ditemukan.');
    const parsed = z.object({
      totalAccounted: z.coerce.number().int().min(0).max(100_000).optional(),
      status: z.enum(['ACTIVE', 'RESOLVED']).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data pembaruan latihan darurat tidak valid.');
    if (parsed.data.totalAccounted !== undefined) {
      if (parsed.data.totalAccounted > drill.totalPresent) {
        return deny(res, 400, 'INVALID_HEADCOUNT', 'Jumlah terkonfirmasi tidak boleh melebihi total hadir.');
      }
      drill.totalAccounted = parsed.data.totalAccounted;
    }
    if (parsed.data.status !== undefined) {
      drill.status = parsed.data.status;
    }
    auditSchool(auth, schoolId, 'EMERGENCY_DRILL_UPDATED', 'emergency_drill', drill.id, {
      status: drill.status,
      totalAccounted: drill.totalAccounted,
      totalPresent: drill.totalPresent,
    });
    return res.json({ data: drill });
  });

  // ── M38 / P2-14: Parent Conferences slot CRUD & reschedule ───────────────
  router.post('/schools/:schoolId/parent-conferences', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pembukaan slot konsultasi khusus admin atau pimpinan sekolah.');
    if (!schoolInTenant(auth, schoolId)) return deny(res, 404, 'SCHOOL_NOT_FOUND', 'Unit sekolah tidak ditemukan.');
    const parsed = z.object({
      teacherId: z.string().trim().min(1).max(120),
      parentName: z.string().trim().min(2).max(120).default('Tersedia'),
      studentName: z.string().trim().min(1).max(120).default('-'),
      scheduledTime: z.string().trim().min(6).max(64),
      topic: z.string().trim().min(2).max(240).default('Konsultasi perkembangan belajar'),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data slot konsultasi tidak valid.');
    const conflict = db.parentConferences.some(
      (c) =>
        c.tenantId === auth.tenantId &&
        c.schoolId === schoolId &&
        c.teacherId === parsed.data.teacherId &&
        c.scheduledTime === parsed.data.scheduledTime &&
        c.status === 'SCHEDULED',
    );
    if (conflict) return deny(res, 409, 'CONFERENCE_CONFLICT', 'Guru sudah memiliki jadwal konsultasi pada waktu tersebut.');
    const row = {
      id: `conf_${crypto.randomUUID()}`,
      tenantId: auth.tenantId,
      schoolId,
      teacherId: parsed.data.teacherId,
      parentName: parsed.data.parentName,
      studentName: parsed.data.studentName,
      scheduledTime: parsed.data.scheduledTime,
      topic: parsed.data.topic,
      status: 'SCHEDULED' as const,
    };
    db.parentConferences.unshift(row);
    auditSchool(auth, schoolId, 'PARENT_CONFERENCE_CREATED', 'parent_conference', row.id, {
      teacherId: row.teacherId,
      scheduledTime: row.scheduledTime,
    });
    return res.status(201).json({ data: row });
  });

  router.patch('/schools/:schoolId/parent-conferences/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Perubahan jadwal konsultasi khusus admin atau pimpinan sekolah.');
    const row = db.parentConferences.find((c) => c.id === id && c.schoolId === schoolId && c.tenantId === auth.tenantId);
    if (!row) return deny(res, 404, 'NOT_FOUND', 'Sesi konsultasi tidak ditemukan.');
    const parsed = z.object({
      scheduledTime: z.string().trim().min(6).max(64).optional(),
      topic: z.string().trim().min(2).max(240).optional(),
      status: z.enum(['SCHEDULED', 'COMPLETED']).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Perubahan konsultasi tidak valid.');
    if (parsed.data.scheduledTime && parsed.data.scheduledTime !== row.scheduledTime) {
      const conflict = db.parentConferences.some(
        (c) =>
          c.id !== row.id &&
          c.tenantId === auth.tenantId &&
          c.schoolId === schoolId &&
          c.teacherId === row.teacherId &&
          c.scheduledTime === parsed.data.scheduledTime &&
          c.status === 'SCHEDULED',
      );
      if (conflict) return deny(res, 409, 'CONFERENCE_CONFLICT', 'Benturan jadwal konsultasi pada guru tersebut.');
      row.scheduledTime = parsed.data.scheduledTime;
    }
    if (parsed.data.topic !== undefined) row.topic = parsed.data.topic;
    if (parsed.data.status !== undefined) row.status = parsed.data.status;
    auditSchool(auth, schoolId, 'PARENT_CONFERENCE_UPDATED', 'parent_conference', row.id, { status: row.status, scheduledTime: row.scheduledTime });
    return res.json({ data: row });
  });

  router.delete('/schools/:schoolId/parent-conferences/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pembatalan slot konsultasi khusus admin atau pimpinan sekolah.');
    const idx = db.parentConferences.findIndex((c) => c.id === id && c.schoolId === schoolId && c.tenantId === auth.tenantId);
    if (idx === -1) return deny(res, 404, 'NOT_FOUND', 'Sesi konsultasi tidak ditemukan.');
    const [removed] = db.parentConferences.splice(idx, 1);
    auditSchool(auth, schoolId, 'PARENT_CONFERENCE_CANCELLED', 'parent_conference', removed.id, { scheduledTime: removed.scheduledTime });
    return res.json({ data: { deleted: true, id: removed.id } });
  });

  // ── M40 / P2-15: Scholarships CRUD & budget-guarded decisions ────────────
  router.post('/schools/:schoolId/scholarships/programs', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pembuatan program beasiswa khusus admin/pimpinan sekolah.');
    if (!schoolInTenant(auth, schoolId)) return deny(res, 404, 'SCHOOL_NOT_FOUND', 'Unit sekolah tidak ditemukan.');
    const parsed = z.object({
      name: z.string().trim().min(3).max(160),
      criteria: z.string().trim().min(4).max(500),
      totalBudget: z.coerce.number().int().positive().max(100_000_000_000),
      academicYear: z.string().trim().min(4).max(20).default('2026/2027'),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data program beasiswa tidak valid.');
    const program = {
      id: `schprog_${crypto.randomUUID()}`,
      tenantId: auth.tenantId,
      schoolId,
      ...parsed.data,
      allocatedBudget: 0,
    };
    db.scholarshipPrograms.unshift(program);
    auditSchool(auth, schoolId, 'SCHOLARSHIP_PROGRAM_CREATED', 'scholarship_program', program.id, {
      name: program.name,
      totalBudget: program.totalBudget,
    });
    return res.status(201).json({ data: program });
  });

  router.post('/schools/:schoolId/scholarships/applications', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pengajuan beasiswa melalui admin sekolah.');
    const parsed = z.object({
      programId: z.string().trim().min(1).max(120),
      studentId: z.string().trim().min(1).max(120),
      requestedAmount: z.coerce.number().int().positive().max(10_000_000_000),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data pengajuan beasiswa tidak valid.');
    const program = db.scholarshipPrograms.find((p) => p.id === parsed.data.programId && p.schoolId === schoolId && p.tenantId === auth.tenantId);
    if (!program) return deny(res, 404, 'PROGRAM_NOT_FOUND', 'Program beasiswa tidak ditemukan.');
    const student = studentInSchool(auth, schoolId, parsed.data.studentId);
    if (!student) return deny(res, 400, 'INVALID_STUDENT', 'Siswa tidak ditemukan di unit ini.');
    const app = {
      id: `schapp_${crypto.randomUUID()}`,
      tenantId: auth.tenantId,
      schoolId,
      programId: program.id,
      studentId: student.id,
      requestedAmount: parsed.data.requestedAmount,
      status: 'PENDING' as const,
    };
    db.scholarshipApplications.unshift(app);
    auditSchool(auth, schoolId, 'SCHOLARSHIP_APPLICATION_CREATED', 'scholarship_application', app.id, {
      programId: program.id,
      studentId: student.id,
      requestedAmount: app.requestedAmount,
    });
    return res.status(201).json({ data: app });
  });

  router.patch('/schools/:schoolId/scholarships/applications/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Keputusan beasiswa khusus pimpinan/admin sekolah.');
    const app = db.scholarshipApplications.find((a) => a.id === id && a.schoolId === schoolId && a.tenantId === auth.tenantId);
    if (!app) return deny(res, 404, 'NOT_FOUND', 'Pengajuan beasiswa tidak ditemukan.');
    const parsed = z.object({ status: z.enum(['APPROVED', 'REJECTED']) }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_STATUS', 'Status keputusan tidak valid.');
    if (app.status !== 'PENDING') return deny(res, 409, 'ALREADY_DECIDED', 'Pengajuan sudah diputuskan sebelumnya.');
    if (parsed.data.status === 'APPROVED') {
      const program = db.scholarshipPrograms.find((p) => p.id === app.programId && p.schoolId === schoolId && p.tenantId === auth.tenantId);
      if (!program) return deny(res, 404, 'PROGRAM_NOT_FOUND', 'Program beasiswa tidak ditemukan.');
      if (program.allocatedBudget + app.requestedAmount > program.totalBudget) {
        return deny(res, 409, 'BUDGET_EXCEEDED', 'Alokasi melebihi pagu anggaran program beasiswa.');
      }
      program.allocatedBudget += app.requestedAmount;
    }
    app.status = parsed.data.status;
    app.reviewedBy = auth.user.id;
    auditSchool(auth, schoolId, 'SCHOLARSHIP_APPLICATION_' + parsed.data.status, 'scholarship_application', app.id, {
      programId: app.programId,
      requestedAmount: app.requestedAmount,
    });
    return res.json({ data: app });
  });

  // ── M41 / P2-16: Cooperative items CRUD & orders ─────────────────────────
  router.post('/schools/:schoolId/cooperative/items', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pengelolaan barang koperasi khusus admin sekolah.');
    if (!schoolInTenant(auth, schoolId)) return deny(res, 404, 'SCHOOL_NOT_FOUND', 'Unit sekolah tidak ditemukan.');
    const parsed = z.object({
      name: z.string().trim().min(2).max(160),
      sku: z.string().trim().min(2).max(60),
      category: z.enum(['UNIFORM', 'BOOK', 'STATIONERY']),
      price: z.coerce.number().int().positive().max(100_000_000),
      stock: z.coerce.number().int().min(0).max(100_000),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data barang koperasi tidak valid.');
    if (db.storeItems.some((i) => i.tenantId === auth.tenantId && i.schoolId === schoolId && i.sku.toLowerCase() === parsed.data.sku.toLowerCase())) {
      return deny(res, 409, 'DUPLICATE_SKU', 'SKU barang sudah digunakan di unit ini.');
    }
    const item = { id: `coop_${crypto.randomUUID()}`, tenantId: auth.tenantId, schoolId, ...parsed.data };
    db.storeItems.unshift(item);
    auditSchool(auth, schoolId, 'COOP_ITEM_CREATED', 'store_item', item.id, { sku: item.sku, price: item.price, stock: item.stock });
    return res.status(201).json({ data: item });
  });

  router.patch('/schools/:schoolId/cooperative/items/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Perubahan barang koperasi khusus admin sekolah.');
    const item = db.storeItems.find((i) => i.id === id && i.schoolId === schoolId && i.tenantId === auth.tenantId);
    if (!item) return deny(res, 404, 'NOT_FOUND', 'Barang koperasi tidak ditemukan.');
    const parsed = z.object({
      name: z.string().trim().min(2).max(160).optional(),
      price: z.coerce.number().int().positive().max(100_000_000).optional(),
      stock: z.coerce.number().int().min(0).max(100_000).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Perubahan barang koperasi tidak valid.');
    Object.assign(item, parsed.data);
    auditSchool(auth, schoolId, 'COOP_ITEM_UPDATED', 'store_item', item.id, { price: item.price, stock: item.stock });
    return res.json({ data: item });
  });

  router.get('/schools/:schoolId/cooperative/orders', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Daftar pesanan koperasi khusus admin sekolah.');
    return res.json({
      data: db.storeOrders.filter((o) => o.tenantId === auth.tenantId && o.schoolId === schoolId),
    });
  });

  router.post('/schools/:schoolId/cooperative/orders', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pencatatan transaksi koperasi khusus admin sekolah.');
    const parsed = z.object({
      studentId: z.string().trim().min(1).max(120),
      paymentMethod: z.enum(['CASH', 'WALLET']).default('CASH'),
      items: z.array(z.object({ itemId: z.string().trim().min(1), qty: z.coerce.number().int().positive().max(1000) })).min(1).max(50),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data pesanan koperasi tidak valid.');
    if (parsed.data.paymentMethod === 'WALLET' && !demoMode()) {
      return deny(res, 503, 'INTEGRATION_NOT_CONFIGURED', 'Pembayaran dompet koperasi belum diaktifkan di produksi.');
    }
    const student = studentInSchool(auth, schoolId, parsed.data.studentId);
    if (!student) return deny(res, 400, 'INVALID_STUDENT', 'Siswa tidak ditemukan di unit ini.');
    const resolved: { itemId: string; name: string; qty: number; price: number; ref: (typeof db.storeItems)[number] }[] = [];
    for (const line of parsed.data.items) {
      const ref = db.storeItems.find((i) => i.id === line.itemId && i.schoolId === schoolId && i.tenantId === auth.tenantId);
      if (!ref) return deny(res, 404, 'ITEM_NOT_FOUND', `Barang ${line.itemId} tidak ditemukan.`);
      if (ref.stock < line.qty) return deny(res, 409, 'INSUFFICIENT_STOCK', `Stok ${ref.name} tidak mencukupi.`);
      resolved.push({ itemId: ref.id, name: ref.name, qty: line.qty, price: ref.price, ref });
    }
    const totalAmount = resolved.reduce((sum, l) => sum + l.qty * l.price, 0);
    for (const l of resolved) l.ref.stock -= l.qty;
    const order = {
      id: `ord_${crypto.randomUUID()}`,
      tenantId: auth.tenantId,
      schoolId,
      studentId: student.id,
      totalAmount,
      paymentMethod: parsed.data.paymentMethod,
      items: resolved.map(({ itemId, name, qty, price }) => ({ itemId, name, qty, price })),
      createdAt: new Date().toISOString(),
    };
    db.storeOrders.unshift(order);
    auditSchool(auth, schoolId, 'COOP_ORDER_CREATED', 'store_order', order.id, {
      studentId: student.id,
      totalAmount,
      paymentMethod: order.paymentMethod,
      ...(order.paymentMethod === 'WALLET' ? { demo: true } : {}),
    });
    return res.status(201).json({ data: order });
  });

  // ── M42 / P2-17: Facilities rooms CRUD & reservation approval/reschedule ──
  router.post('/schools/:schoolId/facilities', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pengelolaan fasilitas khusus admin sekolah.');
    if (!schoolInTenant(auth, schoolId)) return deny(res, 404, 'SCHOOL_NOT_FOUND', 'Unit sekolah tidak ditemukan.');
    const parsed = z.object({
      name: z.string().trim().min(2).max(120),
      capacity: z.coerce.number().int().positive().max(10_000),
      description: z.string().trim().max(500).default(''),
      isAvailable: z.boolean().default(true),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data ruangan fasilitas tidak valid.');
    const room = { id: `room_${crypto.randomUUID()}`, tenantId: auth.tenantId, schoolId, ...parsed.data };
    db.facilityRooms.unshift(room);
    auditSchool(auth, schoolId, 'FACILITY_ROOM_CREATED', 'facility_room', room.id, { name: room.name, capacity: room.capacity });
    return res.status(201).json({ data: room });
  });

  router.patch('/schools/:schoolId/facilities/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Perubahan fasilitas khusus admin sekolah.');
    const room = db.facilityRooms.find((r) => r.id === id && r.schoolId === schoolId && r.tenantId === auth.tenantId);
    if (!room) return deny(res, 404, 'NOT_FOUND', 'Ruangan tidak ditemukan.');
    const parsed = z.object({
      name: z.string().trim().min(2).max(120).optional(),
      capacity: z.coerce.number().int().positive().max(10_000).optional(),
      description: z.string().trim().max(500).optional(),
      isAvailable: z.boolean().optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Perubahan ruangan tidak valid.');
    Object.assign(room, parsed.data);
    auditSchool(auth, schoolId, 'FACILITY_ROOM_UPDATED', 'facility_room', room.id, { isAvailable: room.isAvailable });
    return res.json({ data: room });
  });

  router.patch('/schools/:schoolId/facilities/reserve/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Perubahan reservasi khusus admin sekolah.');
    const reservation = db.facilityReservations.find((r) => r.id === id && r.schoolId === schoolId && r.tenantId === auth.tenantId);
    if (!reservation) return deny(res, 404, 'NOT_FOUND', 'Reservasi tidak ditemukan.');
    const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
    const parsed = z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      startTime: z.string().regex(timeRegex).optional(),
      endTime: z.string().regex(timeRegex).optional(),
      purpose: z.string().trim().min(2).max(200).optional(),
      status: z.enum(['PENDING', 'APPROVED', 'REJECTED']).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Perubahan reservasi tidak valid.');
    const nextDate = parsed.data.date ?? reservation.date;
    const nextStart = parsed.data.startTime ?? reservation.startTime;
    const nextEnd = parsed.data.endTime ?? reservation.endTime;
    if (nextStart >= nextEnd) return deny(res, 400, 'INVALID_TIME_RANGE', 'Jam selesai harus setelah jam mulai.');
    const room = db.facilityRooms.find((r) => r.id === reservation.facilityId && r.schoolId === schoolId && r.tenantId === auth.tenantId);
    if (parsed.data.status !== 'REJECTED' && room && !room.isAvailable) {
      return deny(res, 409, 'ROOM_UNAVAILABLE', 'Ruangan sedang dinonaktifkan.');
    }
    if (parsed.data.status !== 'REJECTED') {
      const clash = db.facilityReservations.some(
        (r) =>
          r.id !== reservation.id &&
          r.tenantId === auth.tenantId &&
          r.schoolId === schoolId &&
          r.facilityId === reservation.facilityId &&
          r.date === nextDate &&
          r.status !== 'REJECTED' &&
          timeRangesOverlap(nextStart, nextEnd, r.startTime, r.endTime),
      );
      if (clash) return deny(res, 409, 'FACILITY_CLASH', 'Ruangan sudah dipesan pada waktu tersebut.');
    }
    reservation.date = nextDate;
    reservation.startTime = nextStart;
    reservation.endTime = nextEnd;
    if (parsed.data.purpose !== undefined) reservation.purpose = parsed.data.purpose;
    if (parsed.data.status !== undefined) reservation.status = parsed.data.status;
    auditSchool(auth, schoolId, 'FACILITY_RESERVATION_UPDATED', 'facility_reservation', reservation.id, {
      status: reservation.status,
      date: reservation.date,
    });
    return res.json({ data: reservation });
  });

  // ── M45 / P2-18: Formal document workflow CRUD ───────────────────────────
  router.post('/schools/:schoolId/documents', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pembuatan dokumen resmi khusus admin/pimpinan sekolah.');
    if (!schoolInTenant(auth, schoolId)) return deny(res, 404, 'SCHOOL_NOT_FOUND', 'Unit sekolah tidak ditemukan.');
    const parsed = z.object({
      title: z.string().trim().min(3).max(200),
      category: z.enum(['OFFICIAL_MEMO', 'PROPOSAL', 'STUDENT_LEAVE_CERT', 'DECREE', 'AI_DRAFT']).default('OFFICIAL_MEMO'),
      content: z.string().trim().min(5).max(20000),
      currentApproverRole: z.string().trim().min(2).max(60).default('SCHOOL_PRINCIPAL'),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data dokumen tidak valid.');
    const doc = {
      id: `doc_${crypto.randomUUID()}`,
      tenantId: auth.tenantId,
      schoolId,
      referenceNumber: `DOC/${new Date().getFullYear()}/${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      ...parsed.data,
      initiatorId: auth.user.id,
      status: 'DRAFT' as const,
      createdAt: new Date().toISOString(),
    };
    db.documentWorkflows.unshift(doc);
    auditSchool(auth, schoolId, 'DOCUMENT_CREATED', 'document', doc.id, { category: doc.category, referenceNumber: doc.referenceNumber });
    return res.status(201).json({ data: doc });
  });

  router.patch('/schools/:schoolId/documents/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Persetujuan dokumen khusus admin/pimpinan sekolah.');
    const doc = db.documentWorkflows.find((d) => d.id === id && d.schoolId === schoolId && d.tenantId === auth.tenantId);
    if (!doc) return deny(res, 404, 'NOT_FOUND', 'Dokumen tidak ditemukan.');
    const parsed = z.object({
      title: z.string().trim().min(3).max(200).optional(),
      content: z.string().trim().min(5).max(20000).optional(),
      status: z.enum(['DRAFT', 'IN_REVIEW', 'APPROVED', 'REJECTED', 'REVIEWED', 'PUBLISHED']).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Perubahan dokumen tidak valid.');
    Object.assign(doc, parsed.data);
    auditSchool(auth, schoolId, 'DOCUMENT_UPDATED', 'document', doc.id, { status: doc.status });
    return res.json({ data: doc });
  });

  // ── M48 / P2-19: Early Warning intervention update ───────────────────────
  router.patch('/schools/:schoolId/early-warning/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Tindak lanjut peringatan dini khusus admin/pimpinan sekolah.');
    const sig = db.earlyWarningSignals.find((s) => s.id === id && s.schoolId === schoolId && s.tenantId === auth.tenantId);
    if (!sig) return deny(res, 404, 'NOT_FOUND', 'Sinyal peringatan dini tidak ditemukan.');
    const parsed = z.object({
      status: z.enum(['ACTIVE', 'INTERVENED']),
      reason: z.string().trim().min(3).max(500).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data intervensi tidak valid.');
    sig.status = parsed.data.status;
    if (parsed.data.reason !== undefined) sig.reason = parsed.data.reason;
    auditSchool(auth, schoolId, 'EARLY_WARNING_UPDATED', 'early_warning', sig.id, { status: sig.status, studentId: sig.studentId });
    return res.json({ data: sig });
  });

  // ── M30 / P2-11: Automation workflow rules CRUD ──────────────────────────
  router.post('/schools/:schoolId/automation/rules', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pembuatan aturan otomasi khusus admin sekolah.');
    if (!schoolInTenant(auth, schoolId)) return deny(res, 404, 'SCHOOL_NOT_FOUND', 'Unit sekolah tidak ditemukan.');
    const parsed = z.object({
      eventTrigger: z.enum(['STUDENT_ABSENT', 'INVOICE_OVERDUE', 'GRADE_SUBMITTED', 'CBT_COMPLETED']),
      action: z.enum(['SEND_WHATSAPP', 'NOTIFY_HOMEROOM', 'FLAG_EARLY_WARNING']),
      isActive: z.boolean().default(true),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Aturan otomasi tidak valid.');
    const rule = { id: `wf_${crypto.randomUUID()}`, tenantId: auth.tenantId, schoolId, ...parsed.data };
    db.workflowRules.unshift(rule);
    auditSchool(auth, schoolId, 'AUTOMATION_RULE_CREATED', 'workflow_rule', rule.id, { ...parsed.data });
    return res.status(201).json({ data: rule });
  });

  router.patch('/schools/:schoolId/automation/rules/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Perubahan aturan otomasi khusus admin sekolah.');
    const rule = db.workflowRules.find((r) => r.id === id && r.schoolId === schoolId && r.tenantId === auth.tenantId);
    if (!rule) return deny(res, 404, 'NOT_FOUND', 'Aturan otomasi tidak ditemukan.');
    const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Status aturan tidak valid.');
    rule.isActive = parsed.data.isActive;
    auditSchool(auth, schoolId, 'AUTOMATION_RULE_UPDATED', 'workflow_rule', rule.id, { isActive: rule.isActive });
    return res.json({ data: rule });
  });

  router.delete('/schools/:schoolId/automation/rules/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Penghapusan aturan otomasi khusus admin sekolah.');
    const idx = db.workflowRules.findIndex((r) => r.id === id && r.schoolId === schoolId && r.tenantId === auth.tenantId);
    if (idx === -1) return deny(res, 404, 'NOT_FOUND', 'Aturan otomasi tidak ditemukan.');
    const [removed] = db.workflowRules.splice(idx, 1);
    auditSchool(auth, schoolId, 'AUTOMATION_RULE_DELETED', 'workflow_rule', removed.id, { eventTrigger: removed.eventTrigger });
    return res.json({ data: { deleted: true, id: removed.id } });
  });

  // ── M31 / P3-01: Adaptive learning skills CRUD ───────────────────────────
  router.post('/schools/:schoolId/adaptive/skills', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isEducator(auth)) return deny(res, 403, 'FORBIDDEN', 'Pencatatan keterampilan adaptif khusus guru/admin.');
    const parsed = z.object({
      studentId: z.string().trim().min(1).max(120),
      subjectId: z.string().trim().min(1).max(120),
      skillName: z.string().trim().min(2).max(160),
      masteryLevel: z.coerce.number().int().min(0).max(100),
      recommendedRemediation: z.string().trim().min(2).max(500),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data keterampilan adaptif tidak valid.');
    if (!studentInSchool(auth, schoolId, parsed.data.studentId)) return deny(res, 400, 'INVALID_STUDENT', 'Siswa tidak ditemukan.');
    const row = { id: `adp_${crypto.randomUUID()}`, tenantId: auth.tenantId, schoolId, ...parsed.data };
    db.adaptiveSkills.unshift(row);
    auditSchool(auth, schoolId, 'ADAPTIVE_SKILL_CREATED', 'adaptive_skill', row.id, { studentId: row.studentId, masteryLevel: row.masteryLevel });
    return res.status(201).json({ data: row });
  });

  router.patch('/schools/:schoolId/adaptive/skills/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isEducator(auth)) return deny(res, 403, 'FORBIDDEN', 'Pembaruan keterampilan adaptif khusus guru/admin.');
    const row = db.adaptiveSkills.find((s) => s.id === id && s.schoolId === schoolId && s.tenantId === auth.tenantId);
    if (!row) return deny(res, 404, 'NOT_FOUND', 'Data keterampilan adaptif tidak ditemukan.');
    const parsed = z.object({
      masteryLevel: z.coerce.number().int().min(0).max(100).optional(),
      recommendedRemediation: z.string().trim().min(2).max(500).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Pembaruan keterampilan tidak valid.');
    Object.assign(row, parsed.data);
    auditSchool(auth, schoolId, 'ADAPTIVE_SKILL_UPDATED', 'adaptive_skill', row.id, { masteryLevel: row.masteryLevel });
    return res.json({ data: row });
  });

  // ── M32 / P3-02: Student portfolio artifacts submit & verify ─────────────
  router.post('/schools/:schoolId/portfolio/artifacts', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pencatatan portofolio khusus admin sekolah.');
    const parsed = z.object({
      studentId: z.string().trim().min(1).max(120),
      title: z.string().trim().min(2).max(160),
      category: z.enum(['PROJECT', 'COMPETITION', 'CREATIVE']),
      description: z.string().trim().min(4).max(1000),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default(() => new Date().toISOString().slice(0, 10)),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data karya portofolio tidak valid.');
    if (!studentInSchool(auth, schoolId, parsed.data.studentId)) return deny(res, 400, 'INVALID_STUDENT', 'Siswa tidak ditemukan.');
    const row = {
      id: `pf_${crypto.randomUUID()}`,
      tenantId: auth.tenantId,
      schoolId,
      ...parsed.data,
      verificationStatus: 'UNVERIFIED' as const,
    };
    db.portfolioArtifacts.unshift(row);
    auditSchool(auth, schoolId, 'PORTFOLIO_CREATED', 'portfolio_artifact', row.id, { studentId: row.studentId });
    return res.status(201).json({ data: row });
  });

  router.patch('/schools/:schoolId/portfolio/artifacts/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Verifikasi portofolio khusus admin/pimpinan sekolah.');
    const row = db.portfolioArtifacts.find((p) => p.id === id && p.schoolId === schoolId && p.tenantId === auth.tenantId);
    if (!row) return deny(res, 404, 'NOT_FOUND', 'Karya portofolio tidak ditemukan.');
    const parsed = z.object({ verificationStatus: z.enum(['VERIFIED', 'UNVERIFIED']) }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Status verifikasi tidak valid.');
    row.verificationStatus = parsed.data.verificationStatus;
    auditSchool(auth, schoolId, 'PORTFOLIO_STATUS_UPDATED', 'portfolio_artifact', row.id, { verificationStatus: row.verificationStatus });
    return res.json({ data: row });
  });

  // ── M33 / P3-03: PBL STEM projects CRUD ──────────────────────────────────
  router.post('/schools/:schoolId/pbl/projects', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isEducator(auth)) return deny(res, 403, 'FORBIDDEN', 'Pembuatan proyek PBL khusus guru/admin.');
    const parsed = z.object({
      classroomId: z.string().trim().min(1).max(120),
      title: z.string().trim().min(3).max(160),
      theme: z.enum(['P5_KEWIRAUSAHAAN', 'P5_REKAYASA_TEKNOLOGI', 'P5_BHINNEKA_TUNGGAL_IKA']),
      teamName: z.string().trim().min(2).max(120),
      progressPercent: z.coerce.number().int().min(0).max(100).default(0),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data proyek PBL tidak valid.');
    const row = { id: `pbl_${crypto.randomUUID()}`, tenantId: auth.tenantId, schoolId, ...parsed.data };
    db.pblProjects.unshift(row);
    auditSchool(auth, schoolId, 'PBL_PROJECT_CREATED', 'pbl_project', row.id, { title: row.title, classroomId: row.classroomId });
    return res.status(201).json({ data: row });
  });

  router.patch('/schools/:schoolId/pbl/projects/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isEducator(auth)) return deny(res, 403, 'FORBIDDEN', 'Pembaruan proyek PBL khusus guru/admin.');
    const row = db.pblProjects.find((p) => p.id === id && p.schoolId === schoolId && p.tenantId === auth.tenantId);
    if (!row) return deny(res, 404, 'NOT_FOUND', 'Proyek PBL tidak ditemukan.');
    const parsed = z.object({
      progressPercent: z.coerce.number().int().min(0).max(100).optional(),
      finalScore: z.coerce.number().min(0).max(100).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Pembaruan proyek tidak valid.');
    Object.assign(row, parsed.data);
    auditSchool(auth, schoolId, 'PBL_PROJECT_UPDATED', 'pbl_project', row.id, { progressPercent: row.progressPercent, finalScore: row.finalScore });
    return res.json({ data: row });
  });

  // ── M34 / P3-04: Teacher CPD Training records ────────────────────────────
  router.post('/schools/:schoolId/training/records', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pencatatan pelatihan guru khusus admin/pimpinan sekolah.');
    if (!schoolInTenant(auth, schoolId)) return deny(res, 404, 'SCHOOL_NOT_FOUND', 'Unit sekolah tidak ditemukan.');
    const parsed = z.object({
      teacherId: z.string().trim().min(1).max(120),
      title: z.string().trim().min(3).max(160),
      provider: z.string().trim().min(2).max(120),
      cpdHours: z.coerce.number().int().positive().max(1000),
      completionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      certificateNumber: z.string().trim().min(3).max(80),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data pelatihan guru tidak valid.');
    if (
      db.teacherTrainings.some(
        (t) =>
          t.tenantId === auth.tenantId &&
          t.schoolId === schoolId &&
          t.certificateNumber.toLowerCase() === parsed.data.certificateNumber.toLowerCase(),
      )
    ) {
      return deny(res, 409, 'DUPLICATE_CERTIFICATE', 'Nomor sertifikat pelatihan sudah tercatat di unit ini.');
    }
    const row = { id: `trn_${crypto.randomUUID()}`, tenantId: auth.tenantId, schoolId, ...parsed.data };
    db.teacherTrainings.unshift(row);
    auditSchool(auth, schoolId, 'TEACHER_TRAINING_CREATED', 'teacher_training', row.id, {
      teacherId: row.teacherId,
      cpdHours: row.cpdHours,
    });
    return res.status(201).json({ data: row });
  });

  // ── M39 / P3-05: Alumni opt-in CRUD & consent revocation ─────────────────
  router.post('/schools/:schoolId/alumni', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pencatatan alumni khusus admin sekolah.');
    if (!schoolInTenant(auth, schoolId)) return deny(res, 404, 'SCHOOL_NOT_FOUND', 'Unit sekolah tidak ditemukan.');
    const parsed = z.object({
      name: z.string().trim().min(2).max(120),
      graduationYear: z.coerce.number().int().min(1950).max(2100),
      currentProfession: z.string().trim().min(2).max(120),
      company: z.string().trim().max(120).default('-'),
      canMentor: z.boolean().default(false),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data alumni tidak valid.');
    const row = { id: `alm_${crypto.randomUUID()}`, tenantId: auth.tenantId, schoolId, ...parsed.data };
    db.alumniMembers.unshift(row);
    auditSchool(auth, schoolId, 'ALUMNI_CREATED', 'alumni', row.id, { graduationYear: row.graduationYear, canMentor: row.canMentor });
    return res.status(201).json({ data: row });
  });

  router.patch('/schools/:schoolId/alumni/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Pembaruan data alumni khusus admin sekolah.');
    const row = db.alumniMembers.find((a) => a.id === id && a.schoolId === schoolId && a.tenantId === auth.tenantId);
    if (!row) return deny(res, 404, 'NOT_FOUND', 'Data alumni tidak ditemukan.');
    const parsed = z.object({
      currentProfession: z.string().trim().min(2).max(120).optional(),
      company: z.string().trim().max(120).optional(),
      canMentor: z.boolean().optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Pembaruan data alumni tidak valid.');
    Object.assign(row, parsed.data);
    auditSchool(auth, schoolId, 'ALUMNI_UPDATED', 'alumni', row.id, { canMentor: row.canMentor });
    return res.json({ data: row });
  });

  router.delete('/schools/:schoolId/alumni/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Penghapusan data alumni khusus admin sekolah.');
    const idx = db.alumniMembers.findIndex((a) => a.id === id && a.schoolId === schoolId && a.tenantId === auth.tenantId);
    if (idx === -1) return deny(res, 404, 'NOT_FOUND', 'Data alumni tidak ditemukan.');
    const [removed] = db.alumniMembers.splice(idx, 1);
    auditSchool(auth, schoolId, 'ALUMNI_REMOVED', 'alumni', removed.id, { graduationYear: removed.graduationYear });
    return res.json({ data: { deleted: true, id: removed.id } });
  });

  // ── M04 / P2-01: School Master Data Edit (Classrooms & Subjects) ─────────
  router.patch('/schools/:schoolId/classrooms/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Perubahan data kelas khusus admin/pimpinan sekolah.');
    const room = db.classrooms.find((c) => c.id === id && c.schoolId === schoolId && c.tenantId === auth.tenantId);
    if (!room) return deny(res, 404, 'NOT_FOUND', 'Kelas tidak ditemukan.');
    const parsed = z.object({
      name: z.string().trim().min(2).max(80).optional(),
      gradeLevel: z.coerce.number().int().min(1).max(12).optional(),
      homeroomTeacherId: z.string().trim().min(1).max(120).nullable().optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Perubahan data kelas tidak valid.');
    if (parsed.data.name && parsed.data.name.toLowerCase() !== room.name.toLowerCase()) {
      const dup = db.classrooms.some(
        (c) =>
          c.id !== room.id &&
          c.tenantId === auth.tenantId &&
          c.schoolId === schoolId &&
          c.academicYearId === room.academicYearId &&
          c.name.toLowerCase() === parsed.data.name!.toLowerCase(),
      );
      if (dup) return deny(res, 409, 'DUPLICATE_CLASSROOM', 'Nama kelas sudah digunakan pada tahun ajaran ini.');
      room.name = parsed.data.name;
    }
    if (parsed.data.gradeLevel !== undefined) room.gradeLevel = parsed.data.gradeLevel;
    if (parsed.data.homeroomTeacherId !== undefined) {
      if (parsed.data.homeroomTeacherId !== null) {
        const validTeacher = db.memberships.some(
          (m) =>
            m.userId === parsed.data.homeroomTeacherId &&
            m.tenantId === auth.tenantId &&
            m.schoolId === schoolId &&
            m.status === 'ACTIVE',
        );
        if (!validTeacher) return deny(res, 400, 'INVALID_TEACHER', 'Wali kelas bukan anggota aktif unit sekolah ini.');
      }
      room.homeroomTeacherId = parsed.data.homeroomTeacherId;
    }
    auditSchool(auth, schoolId, 'CLASSROOM_UPDATED', 'classroom', room.id, {
      name: room.name,
      gradeLevel: room.gradeLevel,
      homeroomTeacherId: room.homeroomTeacherId,
    });
    return res.json({ data: room });
  });

  router.patch('/schools/:schoolId/subjects/:id', requireAuth, (req: Request, res: Response) => {
    const auth = ctx(req);
    const { schoolId, id } = req.params;
    if (!isSchoolAdmin(auth)) return deny(res, 403, 'FORBIDDEN', 'Perubahan mata pelajaran khusus admin/pimpinan sekolah.');
    const subject = db.subjects.find((s) => s.id === id && s.schoolId === schoolId && s.tenantId === auth.tenantId);
    if (!subject) return deny(res, 404, 'NOT_FOUND', 'Mata pelajaran tidak ditemukan.');
    const parsed = z.object({
      code: z.string().trim().min(2).max(24).optional(),
      name: z.string().trim().min(2).max(120).optional(),
      category: z.enum(['UMUM', 'KEJURUAN', 'MUATAN_LOKAL', 'PAI']).optional(),
      kkm: z.coerce.number().int().min(0).max(100).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Perubahan mata pelajaran tidak valid.');
    if (parsed.data.code && parsed.data.code.toLowerCase() !== subject.code.toLowerCase()) {
      const dup = db.subjects.some(
        (s) =>
          s.id !== subject.id &&
          s.tenantId === auth.tenantId &&
          s.schoolId === schoolId &&
          s.code.toLowerCase() === parsed.data.code!.toLowerCase(),
      );
      if (dup) return deny(res, 409, 'DUPLICATE_SUBJECT_CODE', 'Kode mata pelajaran sudah digunakan di unit ini.');
      subject.code = parsed.data.code;
    }
    if (parsed.data.name !== undefined) subject.name = parsed.data.name;
    if (parsed.data.category !== undefined) subject.category = parsed.data.category;
    if (parsed.data.kkm !== undefined) subject.kkm = parsed.data.kkm;
    auditSchool(auth, schoolId, 'SUBJECT_UPDATED', 'subject', subject.id, {
      code: subject.code,
      name: subject.name,
      kkm: subject.kkm,
    });
    return res.json({ data: subject });
  });
}

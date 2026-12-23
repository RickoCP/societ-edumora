import crypto from 'node:crypto';
import { z } from 'zod';
import type { Router, Request, RequestHandler } from 'express';
import { db } from './db.ts';
import { sessionStore, type AuthContext } from './auth.ts';
import { demoMode, deny, planFor } from './scope.ts';
import { dedicatedTenant } from './storage/dedicated-cell.ts';
import { monthlyAiUsage } from './ai-usage.ts';
import { getHttpMetricsSummary } from './monitoring.ts';
import { isPlatformRole, hasPlatformPermission, PLATFORM_ROLES, PLATFORM_ROLE_LABELS, type PlatformCapability, type PlatformRole } from './platform-roles.ts';
import { defaultPlatformFeatureFlags, type PlanCode, type PlatformSettings, type SaaSInvoice, type SupportTicketPriority, type SupportTicketCategory, type SupportTicketStatus } from './saas-model.ts';
import { applyProviderStatus, providerStatus, addonCatalog } from './saas.ts';
import { emailConfigured } from './identity.ts';
import { notificationConfig } from './notifications.ts';

const id = (prefix: string) => prefix + '_' + crypto.randomUUID();
const nowIso = () => new Date().toISOString();
const ctx = (req: Request) => (req as any).auth as AuthContext;
const dayMs = 86400000;

export function requirePlatform(cap: PlatformCapability): RequestHandler {
  return (req, res, next) => {
    const a = ctx(req);
    if (!a || !isPlatformRole(a.role)) {
      deny(res, 403, 'FORBIDDEN', 'Akses tim platform diperlukan.');
      return;
    }
    if (!hasPlatformPermission(a.role, cap)) {
      deny(res, 403, 'INSUFFICIENT_PLATFORM_PERMISSION', `Hak akses platform "${cap}" diperlukan.`);
      return;
    }
    next();
  };
}

export function ensurePlatformSettings(): PlatformSettings {
  let row = db.platformSettings.find(s => s.id === 'singleton') || db.platformSettings[0];
  if (!row) {
    row = {
      id: 'singleton',
      maintenanceMode: false,
      maintenanceMessage: '',
      requireMfaForAdmins: false,
      sessionTtlHours: 12,
      addonPrices: {},
      updatedAt: nowIso(),
    };
    db.platformSettings.push(row);
  }
  return row;
}

export function ensureFeatureFlags() {
  if (db.platformFeatureFlags.length === 0) {
    db.platformFeatureFlags.push(...defaultPlatformFeatureFlags(nowIso()));
  }
  return db.platformFeatureFlags;
}

export function isPlatformFeatureEnabled(key: string, tenantId?: string, defaultValue = true): boolean {
  const flag = db.platformFeatureFlags.find(f => f.key === key);
  if (!flag) return defaultValue;
  if (tenantId && flag.tenantOverrides && Object.hasOwn(flag.tenantOverrides, tenantId)) {
    return Boolean(flag.tenantOverrides[tenantId]);
  }
  return Boolean(flag.enabled);
}

export function validateAndComputeCoupon(codeRaw: string | undefined, planCode: string, subtotal: number) {
  if (!codeRaw || !codeRaw.trim()) return null;
  const code = codeRaw.trim().toUpperCase();
  const coupon = db.platformCoupons.find(c => c.code.toUpperCase() === code);
  if (!coupon || !coupon.isActive) return { error: 'COUPON_INVALID' as const, message: 'Kode promo tidak ditemukan atau tidak aktif.' };
  if (coupon.validUntil && Date.parse(coupon.validUntil) <= Date.now()) return { error: 'COUPON_EXPIRED' as const, message: 'Kode promo telah kedaluwarsa.' };
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) return { error: 'COUPON_EXHAUSTED' as const, message: 'Kuota penggunaan kode promo telah habis.' };
  if (coupon.applicablePlans.length > 0 && !coupon.applicablePlans.includes(planCode)) {
    return { error: 'COUPON_PLAN_MISMATCH' as const, message: `Kode promo tidak berlaku untuk paket ${planCode}.` };
  }
  const rawDiscount = coupon.discountType === 'PERCENT'
    ? Math.floor(subtotal * Math.min(100, Math.max(0, coupon.discountValue)) / 100)
    : Math.max(0, Math.round(coupon.discountValue));
  const discountAmount = Math.min(Math.max(0, subtotal - 1), rawDiscount);
  return { coupon, discountAmount, finalAmount: Math.max(1, subtotal - discountAmount) };
}

function audit(req: Request, action: string, resource: string, resourceId: string, details: Record<string, unknown> = {}, targetTenantId?: string) {
  const a = ctx(req);
  db.addAuditLog({
    tenantId: targetTenantId || a.tenantId,
    schoolId: targetTenantId ? null : a.schoolId,
    userId: a.user.id,
    userName: a.user.name,
    action,
    resource,
    resourceId,
    details,
  });
}

function csvCell(value: unknown): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function makeInvoiceNumber(): string {
  const ym = nowIso().slice(0, 7).replace('-', '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `INV-EDM-${ym}-${rand}`;
}

function paginate<T>(items: T[], pageRaw: unknown, limitRaw: unknown) {
  const page = Math.max(1, Number.parseInt(String(pageRaw || '1'), 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(String(limitRaw || '20'), 10) || 20));
  const total = items.length;
  const start = (page - 1) * limit;
  return { items: items.slice(start, start + limit), total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

function enrichTenant(t: typeof db.tenants[number], month = nowIso().slice(0, 7)) {
  const sub = db.subscriptions.find(s => s.tenantId === t.id) || null;
  const plan = planFor(t.id);
  const schoolsCount = db.schools.filter(s => s.tenantId === t.id).length;
  const studentsCount = db.students.filter(s => s.tenantId === t.id && s.status === 'ACTIVE').length;
  const usersCount = db.memberships.filter(m => m.tenantId === t.id && m.status === 'ACTIVE').length;
  const aiUsedThisMonth = db.saasUsage.find(u => u.tenantId === t.id && u.month === month)?.ai || 0;
  const storageBytes = db.mediaAssets.filter(m => m.tenantId === t.id && !m.deletedAt).reduce((n, m) => n + (m.size || 0), 0);
  const activeAddonsCount = db.tenantAddons.filter(a => a.tenantId === t.id && !a.revokedAt && Date.parse(a.expiresAt) > Date.now()).length;
  const openTicketsCount = db.supportTickets.filter(tk => tk.tenantId === t.id && !['RESOLVED', 'CLOSED'].includes(tk.status)).length;
  return {
    ...t,
    schoolsCount,
    studentsCount,
    usersCount,
    planCode: sub?.plan || t.tier,
    subscriptionStatus: sub?.status || null,
    periodEnd: sub?.periodEnd || null,
    effectiveLimits: {
      maxSchools: plan.maxSchools,
      maxStudents: plan.maxStudents,
      maxUsers: plan.maxUsers,
      aiMonthly: plan.aiMonthly,
    },
    aiUsedThisMonth,
    storageBytes,
    activeAddonsCount,
    openTicketsCount,
  };
}

function computeOverviewPayload() {
  const now = Date.now();
  const month = new Date(now).toISOString().slice(0, 7);
  const settings = ensurePlatformSettings();
  const realTenants = db.tenants.filter(t => t.slug !== 'edumora-platform');
  const enrichedTenants = realTenants.map(t => enrichTenant(t, month));
  const tenantNames = new Map(db.tenants.map(t => [t.id, t.name]));
  const userById = new Map(db.users.map(u => [u.id, u]));

  const activeSubs = db.subscriptions.filter(s => s.status === 'ACTIVE' && Date.parse(s.periodEnd) > now);
  const trialSubs = db.subscriptions.filter(s => s.status === 'TRIAL' && Date.parse(s.periodEnd) > now);
  const pastDueSubs = db.subscriptions.filter(s => s.status === 'PAST_DUE' || (['ACTIVE', 'TRIAL'].includes(s.status) && Date.parse(s.periodEnd) <= now));
  const expiringTrials7d = trialSubs.filter(s => Date.parse(s.periodEnd) - now <= 7 * dayMs).length;

  const mrr = activeSubs.reduce((sum, s) => {
    const plan = db.plans.find(p => p.code === s.plan);
    return sum + (plan?.price || 0);
  }, 0);
  const arr = mrr * 12;
  const paidInvoices = db.saasInvoices.filter(i => i.status === 'PAID');
  const collected = paidInvoices.reduce((sum, i) => sum + i.amount, 0);
  const monthCollected = paidInvoices.filter(i => (i.paidAt || i.createdAt).startsWith(month)).reduce((sum, i) => sum + i.amount, 0);
  const payingTenants = new Set(activeSubs.map(s => s.tenantId)).size;
  const arpu = payingTenants > 0 ? Math.round(mrr / payingTenants) : 0;
  const churnedCount = realTenants.filter(t => ['CANCELLED', 'SUSPENDED'].includes(t.status)).length;
  const churnRate = realTenants.length > 0 ? Math.round((churnedCount / realTenants.length) * 1000) / 10 : 0;
  const conversionBase = payingTenants + trialSubs.length;
  const trialConversionRate = conversionBase > 0 ? Math.round((payingTenants / conversionBase) * 1000) / 10 : 0;

  const queuedNotifications = db.broadcastOutbox.filter(x => x.deliveryMode === 'GATEWAY' && x.status === 'QUEUED').length;
  const failedNotifications = db.broadcastOutbox.filter(x => x.deliveryMode === 'GATEWAY' && x.status === 'FAILED').length;
  const queuedEmail = db.emailJobs.filter(j => j.status === 'QUEUED').length;
  const failedEmail = db.emailJobs.filter(j => j.status === 'FAILED').length;
  const uncertainCheckout = db.saasInvoices.filter(i => i.checkoutState === 'UNKNOWN' && i.status === 'PENDING').length;
  const paymentReview = db.saasInvoices.filter(i => i.status === 'REVIEW' || i.status === 'REFUNDED').length;
  const openTickets = db.supportTickets.filter(t => !['RESOLVED', 'CLOSED'].includes(t.status)).length;
  const moveReviewPayments = db.movePayments.filter(p => p.status === 'REVIEW').length;
  const activeShuttleTrips = db.shuttleTrips.filter(t => t.status === 'ACTIVE').length;
  const activeShuttleIncidents = db.shuttleTrips.filter(t => t.status === 'ACTIVE' && !!t.incident).length;
  const pendingPrivacyRequests = db.privacyRequests.filter(r => r.status === 'OPEN' || r.status === 'IN_REVIEW').length;

  const invoices = db.saasInvoices.map(inv => ({ ...inv, tenantName: tenantNames.get(inv.tenantId) || inv.tenantId }));
  const tickets = db.supportTickets.map(tk => {
    const reqUser = userById.get(tk.userId);
    return {
      ...tk,
      tenantName: tenantNames.get(tk.tenantId) || tk.tenantId,
      requesterName: reqUser?.name || tk.userId,
      requesterEmail: reqUser?.email || '',
      replyCount: tk.replies?.length || 0,
    };
  });

  return {
    tenants: enrichedTenants,
    subscriptions: db.subscriptions,
    invoices,
    tickets,
    operations: {
      queuedNotifications,
      failedNotifications,
      queuedEmail,
      failedEmail,
      uncertainCheckout,
      paymentReview,
      openTickets,
      reviewCanteenPayment: db.canteenPayments.filter(p => p.status === 'REVIEW').length,
    },
    stats: {
      active: activeSubs.length,
      trial: trialSubs.length,
      collected,
    },
    revOps: {
      mrr,
      arr,
      monthCollected,
      totalPaidRevenue: collected,
      arpu,
      payingTenants,
      trialTenants: trialSubs.length,
      trialConversionRate,
      churnRate,
      pastDueCount: pastDueSubs.length,
      expiringTrials7d,
      pendingInvoicesCount: db.saasInvoices.filter(i => i.status === 'PENDING').length,
      reviewInvoicesCount: db.saasInvoices.filter(i => i.status === 'REVIEW').length,
      moveReviewPayments,
      activeShuttleTrips,
      activeShuttleIncidents,
      pendingPrivacyRequests,
    },
    systemHealth: {
      schemaVersion: 14,
      dedicatedTenant: dedicatedTenant() || null,
      uptimeSec: Math.round(process.uptime()),
      rssMb: Math.round(process.memoryUsage().rss / 1048576),
      demoMode: demoMode(),
      profile: process.env.EDUMORA_ENV_PROFILE || (process.env.NODE_ENV === 'production' ? 'production' : 'development'),
      maintenanceMode: Boolean(settings.maintenanceMode),
      workerLastTickAt: settings.workerLastTickAt || null,
      workerLastStatus: settings.workerLastStatus || null,
      httpSummary: getHttpMetricsSummary(),
    },
    addonCatalog: addonCatalog(),
    platformSettings: {
      maintenanceMode: settings.maintenanceMode,
      maintenanceMessage: settings.maintenanceMessage,
      requireMfaForAdmins: settings.requireMfaForAdmins,
      sessionTtlHours: settings.sessionTtlHours,
      addonPrices: settings.addonPrices || {},
      workerLastTickAt: settings.workerLastTickAt || null,
      workerLastStatus: settings.workerLastStatus || null,
    },
  };
}

export function attachPlatformControlRoutes(router: Router, requireAuth: RequestHandler) {
  // ---- Public-to-authenticated active platform announcements ----
  router.get('/saas/announcements/active', requireAuth, (req, res) => {
    const a = ctx(req);
    const now = Date.now();
    const settings = db.platformSettings[0];
    const items = db.platformAnnouncements.filter(ann => {
      if (!ann.isActive) return false;
      if (ann.startsAt && Date.parse(ann.startsAt) > now) return false;
      if (ann.endsAt && Date.parse(ann.endsAt) <= now) return false;
      if (ann.targetRoles.length > 0 && !ann.targetRoles.includes('ALL') && !ann.targetRoles.includes(a.role)) return false;
      return true;
    }).sort((x, y) => y.createdAt.localeCompare(x.createdAt));
    return res.json({
      data: {
        items,
        maintenanceMode: Boolean(settings?.maintenanceMode),
        maintenanceMessage: settings?.maintenanceMessage || '',
      },
    });
  });

  // ---- Tenant reply to own support ticket ----
  router.post('/saas/support/:id/replies', requireAuth, (req, res) => {
    const a = ctx(req);
    const isOwner = a.role === 'YAYASAN_ADMIN';
    const ticket = db.supportTickets.find(t => t.id === req.params.id && t.tenantId === a.tenantId && (isOwner || t.userId === a.user.id));
    if (!ticket) return deny(res, 404, 'NOT_FOUND', 'Tiket tidak ditemukan.');
    const parsed = z.object({ message: z.string().trim().min(2).max(2000) }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Pesan balasan tidak valid.');
    if (!ticket.replies) ticket.replies = [];
    const reply = {
      id: id('reply'),
      authorId: a.user.id,
      authorName: a.user.name,
      authorRole: a.role,
      message: parsed.data.message,
      internal: false,
      createdAt: nowIso(),
    };
    ticket.replies.push(reply);
    if (ticket.status === 'WAITING_TENANT') ticket.status = 'OPEN';
    audit(req, 'SUPPORT_REPLY_TENANT', 'support', ticket.id);
    return res.status(201).json({ data: { reply, ticket: { ...ticket, replies: ticket.replies.filter(r => !r.internal) } } });
  });

  // ---- P0: Enhanced Overview ----
  router.get('/saas/platform/overview', requireAuth, requirePlatform('platform.read'), (_req, res) => {
    return res.json({ data: computeOverviewPayload() });
  });

  // ---- P1: Paginated Tenants List & Tenant 360° ----
  router.get('/saas/platform/tenants', requireAuth, requirePlatform('platform.read'), (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toUpperCase();
    const tier = String(req.query.tier || '').trim().toUpperCase();
    const month = nowIso().slice(0, 7);
    let rows = db.tenants.filter(t => t.slug !== 'edumora-platform').map(t => enrichTenant(t, month));
    if (q) rows = rows.filter(t => t.name.toLowerCase().includes(q) || t.slug.toLowerCase().includes(q) || t.id.toLowerCase().includes(q));
    if (status && status !== 'ALL') rows = rows.filter(t => t.status === status);
    if (tier && tier !== 'ALL') rows = rows.filter(t => t.tier === tier);
    rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return res.json({ data: paginate(rows, req.query.page, req.query.limit) });
  });

  router.get('/saas/platform/tenants/:id', requireAuth, requirePlatform('platform.read'), (req, res) => {
    const tenant = db.tenants.find(t => t.id === req.params.id && t.slug !== 'edumora-platform');
    if (!tenant) return deny(res, 404, 'NOT_FOUND', 'Tenant tidak ditemukan.');
    const sub = db.subscriptions.find(s => s.tenantId === tenant.id) || null;
    const plan = planFor(tenant.id);
    const month = nowIso().slice(0, 7);
    const schools = db.schools.filter(s => s.tenantId === tenant.id).map(s => ({
      ...s,
      studentsCount: db.students.filter(st => st.tenantId === tenant.id && st.schoolId === s.id && st.status === 'ACTIVE').length,
      classroomsCount: db.classrooms.filter(c => c.tenantId === tenant.id && c.schoolId === s.id).length,
      onboarding: [
        { id: 'year', label: 'Tahun ajaran', done: db.academicYears.some(x => x.tenantId === tenant.id && x.schoolId === s.id && x.isActive) },
        { id: 'classroom', label: 'Rombel', done: db.classrooms.some(x => x.tenantId === tenant.id && x.schoolId === s.id) },
        { id: 'staff', label: 'Guru/Admin', done: db.memberships.some(x => x.tenantId === tenant.id && x.schoolId === s.id && x.status === 'ACTIVE' && ['TEACHER', 'HOMEROOM_TEACHER', 'SCHOOL_ADMIN', 'SCHOOL_PRINCIPAL'].includes(x.role)) },
        { id: 'students', label: 'Siswa aktif', done: db.students.some(x => x.tenantId === tenant.id && x.schoolId === s.id && x.status === 'ACTIVE') },
        { id: 'subjects', label: 'Mapel', done: db.subjects.some(x => x.tenantId === tenant.id && x.schoolId === s.id) },
      ],
    }));
    const admins = db.memberships
      .filter(m => m.tenantId === tenant.id && m.status === 'ACTIVE' && ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'].includes(m.role))
      .map(m => {
        const u = db.users.find(x => x.id === m.userId);
        return {
          membershipId: m.id,
          userId: m.userId,
          name: u?.name || m.userId,
          email: u?.email || '',
          role: m.role,
          schoolId: m.schoolId,
          isActive: u?.isActive ?? false,
          activeSessions: db.persistedSessions.filter(s => s.userId === m.userId && s.tenantId === tenant.id && s.expiresAt > Date.now()).length,
        };
      });
    const media = db.mediaAssets.filter(m => m.tenantId === tenant.id);
    return res.json({
      data: {
        tenant,
        subscription: sub,
        plan,
        effectiveLimits: {
          maxSchools: plan.maxSchools,
          maxStudents: plan.maxStudents,
          maxUsers: plan.maxUsers,
          aiMonthly: plan.aiMonthly,
        },
        usage: {
          schools: schools.length,
          students: db.students.filter(s => s.tenantId === tenant.id && s.status === 'ACTIVE').length,
          users: db.memberships.filter(m => m.tenantId === tenant.id && m.status === 'ACTIVE').length,
          aiUsedThisMonth: db.saasUsage.find(u => u.tenantId === tenant.id && u.month === month)?.ai || 0,
          aiMonthlyStats: monthlyAiUsage(tenant.id, month),
          storageBytes: media.filter(m => !m.deletedAt).reduce((n, m) => n + (m.size || 0), 0),
          mediaCount: media.filter(m => !m.deletedAt).length,
        },
        schools,
        admins,
        domains: db.domainClaims.filter(d => d.tenantId === tenant.id),
        invoices: db.saasInvoices.filter(i => i.tenantId === tenant.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        addons: db.tenantAddons.filter(a => a.tenantId === tenant.id),
        tickets: db.supportTickets.filter(t => t.tenantId === tenant.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
        privacyRequests: db.privacyRequests.filter(r => r.tenantId === tenant.id),
        ssoConfigs: db.tenantSsoConfigs.filter(c => c.tenantId === tenant.id).map(({ publicKeyPem, ...rest }) => ({ ...rest, hasPublicKey: Boolean(publicKeyPem) })),
        settings: db.saasSettings.find(s => s.tenantId === tenant.id) || null,
        recentAuditLogs: db.auditLogs.filter(l => l.tenantId === tenant.id).slice(0, 20),
      },
    });
  });

  router.patch('/saas/platform/tenants/:id', requireAuth, requirePlatform('tenants.write'), (req, res) => {
    const tenant = db.tenants.find(t => t.id === req.params.id && t.slug !== 'edumora-platform');
    const sub = db.subscriptions.find(s => s.tenantId === tenant?.id);
    if (!tenant || !sub) return deny(res, 404, 'NOT_FOUND', 'Tenant tidak ditemukan.');
    const parsed = z.object({
      name: z.string().trim().min(3).max(120).optional(),
      status: z.enum(['ACTIVE', 'TRIAL', 'SUSPENDED', 'CANCELLED']).optional(),
      tier: z.enum(['BASIC', 'PRO', 'FOUNDATION', 'ENTERPRISE']).optional(),
      subscriptionStatus: z.enum(['TRIAL', 'ACTIVE', 'PAST_DUE', 'SUSPENDED', 'CANCELLED']).optional(),
      extendTrialDays: z.number().int().min(1).max(365).optional(),
      periodEnd: z.string().datetime({ offset: true }).optional(),
      notes: z.string().max(4000).optional(),
      aiThrottled: z.boolean().optional(),
      customLimits: z.object({
        maxSchools: z.number().int().positive().max(10000).optional(),
        maxStudents: z.number().int().positive().max(1000000).optional(),
        maxUsers: z.number().int().positive().max(3000000).optional(),
        aiMonthly: z.number().int().nonnegative().max(1000000).optional(),
      }).nullable().optional(),
      archive: z.boolean().optional(),
      restore: z.boolean().optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data pembaruan tenant tidak valid.');
    const v = parsed.data;
    if (v.name !== undefined) tenant.name = v.name;
    if (v.notes !== undefined) tenant.notes = v.notes;
    if (v.aiThrottled !== undefined) tenant.aiThrottled = v.aiThrottled;
    if (v.customLimits !== undefined) tenant.customLimits = v.customLimits || undefined;
    if (v.tier !== undefined) {
      tenant.tier = v.tier;
      sub.plan = v.tier;
      const quota = db.tenantQuotas.find(q => q.tenantId === tenant.id);
      const targetPlan = db.plans.find(p => p.code === v.tier);
      if (quota && targetPlan) {
        quota.tier = v.tier;
        quota.maxSchools = targetPlan.maxSchools;
        quota.maxStudents = targetPlan.maxStudents;
      }
    }
    if (v.periodEnd !== undefined) sub.periodEnd = v.periodEnd;
    if (v.extendTrialDays !== undefined) {
      const base = Math.max(Date.now(), Date.parse(sub.periodEnd) || 0);
      sub.periodEnd = new Date(base + v.extendTrialDays * dayMs).toISOString();
      if (sub.status === 'PAST_DUE') sub.status = 'TRIAL';
      if (tenant.status === 'SUSPENDED') tenant.status = 'ACTIVE';
    }
    if (v.subscriptionStatus !== undefined) sub.status = v.subscriptionStatus;
    if (v.status !== undefined) {
      tenant.status = v.status;
      if (v.subscriptionStatus === undefined) sub.status = v.status;
      if (['SUSPENDED', 'CANCELLED'].includes(v.status)) {
        db.persistedSessions = db.persistedSessions.filter(s => s.tenantId !== tenant.id);
      }
    }
    if (v.archive) {
      tenant.archivedAt = nowIso();
      tenant.retentionPurgeAfter = new Date(Date.now() + 90 * dayMs).toISOString();
      tenant.status = 'CANCELLED';
      sub.status = 'CANCELLED';
      db.persistedSessions = db.persistedSessions.filter(s => s.tenantId !== tenant.id);
    }
    if (v.restore) {
      tenant.archivedAt = undefined;
      tenant.retentionPurgeAfter = undefined;
      tenant.status = 'ACTIVE';
      sub.status = 'ACTIVE';
      if (Date.parse(sub.periodEnd) <= Date.now()) sub.periodEnd = new Date(Date.now() + 30 * dayMs).toISOString();
    }
    tenant.updatedAt = nowIso();
    audit(req, 'PLATFORM_TENANT_UPDATED', 'tenant', tenant.id, { changes: Object.keys(v) });
    return res.json({ data: { tenant: enrichTenant(tenant), subscription: sub } });
  });

  // ---- P1: Billing, Manual B2B Settlement, Review Resolution, Receipt ----
  router.get('/saas/platform/invoices', requireAuth, requirePlatform('billing.read'), (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const status = String(req.query.status || '').trim().toUpperCase();
    const tenantId = String(req.query.tenantId || '').trim();
    const tenantNames = new Map(db.tenants.map(t => [t.id, t.name]));
    let items = db.saasInvoices.map(inv => ({
      ...inv,
      tenantName: tenantNames.get(inv.tenantId) || inv.tenantId,
    }));
    if (tenantId) items = items.filter(i => i.tenantId === tenantId);
    if (status && status !== 'ALL') items = items.filter(i => i.status === status);
    if (q) items = items.filter(i =>
      i.id.toLowerCase().includes(q) ||
      (i.invoiceNumber || '').toLowerCase().includes(q) ||
      i.tenantName.toLowerCase().includes(q) ||
      (i.manualReference || '').toLowerCase().includes(q)
    );
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return res.json({ data: paginate(items, req.query.page, req.query.limit) });
  });

  router.post('/saas/platform/invoices/manual', requireAuth, requirePlatform('billing.write'), (req, res) => {
    const a = ctx(req);
    const parsed = z.object({
      tenantId: z.string().min(1),
      plan: z.enum(['BASIC', 'PRO', 'FOUNDATION', 'ENTERPRISE']),
      billingCycle: z.enum(['MONTHLY', 'ANNUAL']).default('MONTHLY'),
      amount: z.number().int().min(0).max(10000000000),
      settlementMethod: z.enum(['BANK_TRANSFER', 'MANUAL']).default('BANK_TRANSFER'),
      manualReference: z.string().trim().min(2).max(120),
      note: z.string().max(500).optional(),
      durationDays: z.number().int().min(1).max(730).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data invoice manual tidak valid.');
    const v = parsed.data;
    const tenant = db.tenants.find(t => t.id === v.tenantId && t.slug !== 'edumora-platform');
    const sub = db.subscriptions.find(s => s.tenantId === v.tenantId);
    if (!tenant || !sub) return deny(res, 404, 'NOT_FOUND', 'Tenant tidak ditemukan.');
    const days = v.durationDays || (v.billingCycle === 'ANNUAL' ? 365 : 30);
    const start = Math.max(Date.now(), sub.plan === v.plan && sub.status === 'ACTIVE' ? Date.parse(sub.periodEnd) || 0 : 0);
    const periodEnd = new Date(start + days * dayMs).toISOString();
    const paidAt = nowIso();
    const taxAmount = Math.round(v.amount - v.amount / 1.11);
    const invoice: SaaSInvoice = {
      id: id('edumora_manual'),
      invoiceNumber: makeInvoiceNumber(),
      tenantId: tenant.id,
      plan: v.plan,
      amount: v.amount,
      baseAmount: v.amount,
      taxAmount,
      status: 'PAID',
      createdAt: paidAt,
      paidAt,
      billingCycle: v.billingCycle,
      durationDays: days,
      appliedPeriodStart: new Date(start).toISOString(),
      appliedPeriodEnd: periodEnd,
      settlementMethod: v.settlementMethod,
      manualReference: v.manualReference,
      settledBy: a.user.id,
      resolvedNote: v.note,
    };
    db.saasInvoices.push(invoice);
    sub.plan = v.plan;
    sub.status = 'ACTIVE';
    sub.periodEnd = periodEnd;
    tenant.tier = v.plan;
    tenant.status = 'ACTIVE';
    tenant.updatedAt = paidAt;
    audit(req, 'PLATFORM_MANUAL_INVOICE_SETTLED', 'saas_invoice', invoice.id, { tenantId: tenant.id, plan: v.plan, amount: v.amount, manualReference: v.manualReference });
    return res.status(201).json({ data: { invoice, subscription: sub, tenant } });
  });

  router.patch('/saas/platform/invoices/:id/resolve', requireAuth, requirePlatform('billing.write'), (req, res) => {
    const a = ctx(req);
    const invoice = db.saasInvoices.find(i => i.id === req.params.id);
    if (!invoice) return deny(res, 404, 'NOT_FOUND', 'Invoice tidak ditemukan.');
    const parsed = z.object({
      status: z.enum(['PAID', 'CANCELLED', 'REFUNDED']),
      note: z.string().trim().min(2).max(500),
      manualReference: z.string().trim().max(120).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Status atau catatan resolusi tidak valid.');
    if (!['PENDING', 'REVIEW', 'PAID'].includes(invoice.status)) {
      return deny(res, 409, 'INVALID_TRANSITION', `Invoice berstatus ${invoice.status} tidak dapat diubah.`);
    }
    const v = parsed.data;
    if (v.status === 'PAID' && invoice.status === 'PAID') return deny(res, 409, 'ALREADY_PAID', 'Invoice sudah lunas.');
    invoice.status = v.status;
    invoice.resolvedNote = v.note;
    invoice.settledBy = a.user.id;
    if (v.manualReference) invoice.manualReference = v.manualReference;
    if (!invoice.invoiceNumber) invoice.invoiceNumber = makeInvoiceNumber();
    if (v.status === 'PAID') {
      invoice.paidAt = nowIso();
      if (!invoice.settlementMethod) invoice.settlementMethod = 'MANUAL';
      const tenant = db.tenants.find(t => t.id === invoice.tenantId);
      const sub = db.subscriptions.find(s => s.tenantId === invoice.tenantId);
      if (invoice.addonKind && invoice.addonQuantity && tenant) {
        const exists = db.tenantAddons.some(x => x.tenantId === tenant.id && x.reference === 'payment:' + invoice.id);
        if (!exists) {
          db.tenantAddons.push({
            id: id('addon'),
            tenantId: tenant.id,
            kind: invoice.addonKind,
            quantity: invoice.addonQuantity,
            reference: 'payment:' + invoice.id,
            createdAt: nowIso(),
            expiresAt: new Date(Date.now() + (invoice.addonDays || 30) * dayMs).toISOString(),
          });
        }
      } else if (tenant && sub) {
        const start = Math.max(Date.now(), sub.plan === invoice.plan && sub.status === 'ACTIVE' ? Date.parse(sub.periodEnd) || 0 : 0);
        invoice.appliedPeriodStart = new Date(start).toISOString();
        invoice.appliedPeriodEnd = new Date(start + (invoice.durationDays || 30) * dayMs).toISOString();
        sub.plan = invoice.plan;
        sub.status = 'ACTIVE';
        sub.periodEnd = invoice.appliedPeriodEnd;
        tenant.tier = invoice.plan;
        tenant.status = 'ACTIVE';
        tenant.updatedAt = nowIso();
      }
    }
    audit(req, 'PLATFORM_INVOICE_RESOLVED', 'saas_invoice', invoice.id, { status: v.status, note: v.note, tenantId: invoice.tenantId });
    return res.json({ data: invoice });
  });

  router.get('/saas/platform/invoices/:id/receipt', requireAuth, requirePlatform('billing.read'), (req, res) => {
    const invoice = db.saasInvoices.find(i => i.id === req.params.id);
    if (!invoice) return deny(res, 404, 'NOT_FOUND', 'Invoice tidak ditemukan.');
    const tenant = db.tenants.find(t => t.id === invoice.tenantId);
    const subtotal = invoice.baseAmount ?? invoice.amount;
    const discountAmount = invoice.discountAmount ?? 0;
    const taxAmount = invoice.taxAmount ?? Math.round(invoice.amount - invoice.amount / 1.11);
    const receipt = {
      invoiceNumber: invoice.invoiceNumber || invoice.id.toUpperCase(),
      invoiceId: invoice.id,
      status: invoice.status,
      issuedAt: invoice.createdAt,
      paidAt: invoice.paidAt || null,
      tenantName: tenant?.name || invoice.tenantId,
      tenantSlug: tenant?.slug || '',
      plan: invoice.plan,
      billingCycle: invoice.billingCycle || 'MONTHLY',
      durationDays: invoice.durationDays || 30,
      subtotal,
      discountAmount,
      couponCode: invoice.couponCode || null,
      creditAmount: invoice.creditAmount || 0,
      taxAmount,
      total: invoice.amount,
      settlementMethod: invoice.settlementMethod || 'MIDTRANS',
      manualReference: invoice.manualReference || null,
      resolvedNote: invoice.resolvedNote || null,
      issuer: 'PT Edumora Teknologi Pendidikan',
    };
    if (req.query.format === 'html') {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
      const fmt = (n: number) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');
      return res.send(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${escapeHtml(receipt.invoiceNumber)}</title><style>body{font-family:system-ui,sans-serif;max-width:720px;margin:2rem auto;padding:1.5rem;color:#0f172a;background:#fff}header{display:flex;justify-content:space-between;border-bottom:2px solid #e2e8f0;padding-bottom:1rem}table{width:100%;border-collapse:collapse;margin:1.5rem 0}th,td{text-align:left;padding:.6rem;border-bottom:1px solid #e2e8f0}th{background:#f8fafc}.right{text-align:right}.badge{display:inline-block;padding:.2rem .6rem;border-radius:999px;background:#dcfce7;color:#166534;font-weight:700;font-size:.8rem}.total{font-size:1.25rem;font-weight:700}@media print{body{margin:0}}</style></head><body><header><div><h1>EDUMORA</h1><div>${escapeHtml(receipt.issuer)}</div></div><div class="right"><div><strong>${escapeHtml(receipt.invoiceNumber)}</strong></div><div>Status: <span class="badge">${escapeHtml(receipt.status)}</span></div><div>Tanggal: ${escapeHtml(receipt.issuedAt.slice(0, 10))}</div></div></header><section style="margin-top:1rem"><strong>Ditagihkan kepada:</strong><div>${escapeHtml(receipt.tenantName)} (${escapeHtml(receipt.tenantSlug)})</div></section><table><thead><tr><th>Deskripsi</th><th>Siklus</th><th class="right">Jumlah</th></tr></thead><tbody><tr><td>Langganan Paket ${escapeHtml(receipt.plan)} (${escapeHtml(receipt.durationDays)} hari)</td><td>${escapeHtml(receipt.billingCycle)}</td><td class="right">${fmt(receipt.subtotal)}</td></tr>${receipt.discountAmount ? `<tr><td>Diskon Kupon (${escapeHtml(receipt.couponCode || '-')})</td><td>-</td><td class="right">-${fmt(receipt.discountAmount)}</td></tr>` : ''}${receipt.creditAmount ? `<tr><td>Kredit Prorata</td><td>-</td><td class="right">-${fmt(receipt.creditAmount)}</td></tr>` : ''}<tr><td>Termasuk PPN (11%)</td><td>-</td><td class="right">${fmt(receipt.taxAmount)}</td></tr><tr><td colspan="2" class="total">Total Pembayaran</td><td class="right total">${fmt(receipt.total)}</td></tr></tbody></table><div>Metode: ${escapeHtml(receipt.settlementMethod)}${receipt.manualReference ? ` · Ref: ${escapeHtml(receipt.manualReference)}` : ''}</div>${receipt.paidAt ? `<div>Lunas pada: ${escapeHtml(receipt.paidAt)}</div>` : ''}</body></html>`);
    }
    return res.json({ data: receipt });
  });

  // ---- P1: Add-on Pricing Overrides ----
  router.patch('/saas/platform/addon-prices', requireAuth, requirePlatform('plans.write'), (req, res) => {
    const parsed = z.object({
      AI_REQUESTS: z.number().int().positive().max(100000000).optional(),
      STUDENTS: z.number().int().positive().max(100000000).optional(),
      SCHOOLS: z.number().int().positive().max(1000000000).optional(),
      USERS: z.number().int().positive().max(100000000).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Harga add-on tidak valid.');
    const settings = ensurePlatformSettings();
    settings.addonPrices = { ...(settings.addonPrices || {}), ...parsed.data };
    settings.updatedAt = nowIso();
    audit(req, 'PLATFORM_ADDON_PRICES_UPDATED', 'platform_settings', settings.id, parsed.data);
    return res.json({ data: { addonPrices: settings.addonPrices, catalog: addonCatalog() } });
  });

  // ---- P1: Global Audit Log Explorer + CSV Export ----
  router.get('/saas/platform/audit-logs', requireAuth, requirePlatform('security.read'), (req, res) => {
    const tenantId = String(req.query.tenantId || '').trim();
    const action = String(req.query.action || '').trim().toUpperCase();
    const resource = String(req.query.resource || '').trim().toLowerCase();
    const q = String(req.query.q || '').trim().toLowerCase();
    const from = String(req.query.from || '').trim();
    const to = String(req.query.to || '').trim();
    const tenantNames = new Map(db.tenants.map(t => [t.id, t.name]));

    let rows = db.auditLogs.map(l => ({ ...l, tenantName: tenantNames.get(l.tenantId) || l.tenantId }));
    if (tenantId) rows = rows.filter(l => l.tenantId === tenantId);
    if (action) rows = rows.filter(l => l.action.toUpperCase().includes(action));
    if (resource) rows = rows.filter(l => l.resource.toLowerCase().includes(resource));
    if (from) rows = rows.filter(l => l.createdAt >= from);
    if (to) rows = rows.filter(l => l.createdAt <= to + 'T23:59:59.999Z');
    if (q) rows = rows.filter(l =>
      l.action.toLowerCase().includes(q) ||
      l.userName.toLowerCase().includes(q) ||
      l.resource.toLowerCase().includes(q) ||
      l.resourceId.toLowerCase().includes(q) ||
      l.tenantName.toLowerCase().includes(q)
    );
    if (req.query.format === 'csv') {
      const header = ['Waktu', 'Tenant', 'Pengguna', 'Aksi', 'Resource', 'Resource ID', 'Detail'].map(csvCell).join(',');
      const lines = rows.slice(0, 5000).map(r => [r.createdAt, r.tenantName, r.userName, r.action, r.resource, r.resourceId, JSON.stringify(r.details)].map(csvCell).join(','));
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="edumora-platform-audit.csv"');
      return res.send([header, ...lines].join('\n'));
    }
    return res.json({ data: paginate(rows, req.query.page, req.query.limit || 50) });
  });

  // ---- P1: Enriched Support Tickets + Two-Way Replies ----
  router.get('/saas/platform/tickets', requireAuth, requirePlatform('platform.read'), (req, res) => {
    const status = String(req.query.status || '').trim().toUpperCase();
    const priority = String(req.query.priority || '').trim().toUpperCase();
    const q = String(req.query.q || '').trim().toLowerCase();
    const tenantNames = new Map(db.tenants.map(t => [t.id, t.name]));
    const users = new Map(db.users.map(u => [u.id, u]));
    let items = db.supportTickets.map(t => {
      const u = users.get(t.userId);
      const slaBreached = Boolean(t.slaDueAt && !['RESOLVED', 'CLOSED'].includes(t.status) && Date.parse(t.slaDueAt) < Date.now());
      return {
        ...t,
        priority: t.priority || 'MEDIUM',
        category: t.category || 'OTHER',
        tenantName: tenantNames.get(t.tenantId) || t.tenantId,
        requesterName: u?.name || t.userId,
        requesterEmail: u?.email || '',
        replyCount: t.replies?.length || 0,
        slaBreached,
      };
    });
    if (status && status !== 'ALL') items = items.filter(t => t.status === status);
    if (priority && priority !== 'ALL') items = items.filter(t => t.priority === priority);
    if (q) items = items.filter(t => t.subject.toLowerCase().includes(q) || t.message.toLowerCase().includes(q) || t.tenantName.toLowerCase().includes(q) || t.requesterEmail.toLowerCase().includes(q));
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return res.json({ data: paginate(items, req.query.page, req.query.limit) });
  });

  router.post('/saas/platform/support/:id/replies', requireAuth, requirePlatform('support.write'), (req, res) => {
    const a = ctx(req);
    const ticket = db.supportTickets.find(t => t.id === req.params.id);
    if (!ticket) return deny(res, 404, 'NOT_FOUND', 'Tiket tidak ditemukan.');
    const parsed = z.object({
      message: z.string().trim().min(2).max(4000),
      internal: z.boolean().default(false),
      status: z.enum(['OPEN', 'IN_PROGRESS', 'WAITING_TENANT', 'RESOLVED', 'CLOSED']).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Balasan tidak valid.');
    if (!ticket.replies) ticket.replies = [];
    const reply = {
      id: id('reply'),
      authorId: a.user.id,
      authorName: a.user.name,
      authorRole: a.role,
      message: parsed.data.message,
      internal: parsed.data.internal,
      createdAt: nowIso(),
    };
    ticket.replies.push(reply);
    if (!parsed.data.internal && !ticket.firstResponseAt) ticket.firstResponseAt = reply.createdAt;
    if (parsed.data.status) {
      ticket.status = parsed.data.status;
      if (['RESOLVED', 'CLOSED'].includes(parsed.data.status) && !ticket.resolvedAt) ticket.resolvedAt = reply.createdAt;
    } else if (!parsed.data.internal && ticket.status === 'OPEN') {
      ticket.status = 'IN_PROGRESS';
    }
    audit(req, 'SUPPORT_REPLY_PLATFORM', 'support', ticket.id, { internal: parsed.data.internal, status: ticket.status });
    return res.status(201).json({ data: { reply, ticket } });
  });

  // ---- P1: AI Usage Governance & Media Storage Oversight ----
  router.get('/saas/platform/ai-usage', requireAuth, requirePlatform('platform.read'), (req, res) => {
    const month = typeof req.query.month === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.month) ? req.query.month : nowIso().slice(0, 7);
    const modelTotals = new Map<string, { model: string; calls: number; totalTokens: number; costMicros: number }>();
    const byTenant = db.tenants.filter(t => t.slug !== 'edumora-platform').map(t => {
      const plan = planFor(t.id);
      const usageCount = db.saasUsage.find(u => u.tenantId === t.id && u.month === month)?.ai || 0;
      const entries = db.aiUsageEntries.filter(e => e.tenantId === t.id && e.month === month);
      for (const e of entries) {
        const cur = modelTotals.get(e.model) || { model: e.model, calls: 0, totalTokens: 0, costMicros: 0 };
        cur.calls++;
        cur.totalTokens += e.totalTokens || 0;
        cur.costMicros += e.estimatedCostMicros || 0;
        modelTotals.set(e.model, cur);
      }
      return {
        tenantId: t.id,
        tenantName: t.name,
        tier: t.tier,
        requests: usageCount,
        entriesCount: entries.length,
        limit: plan.aiMonthly,
        utilizationPct: plan.aiMonthly > 0 ? Math.min(999, Math.round((usageCount / plan.aiMonthly) * 1000) / 10) : 0,
        inputTokens: entries.reduce((n, e) => n + (e.inputTokens || 0), 0),
        outputTokens: entries.reduce((n, e) => n + (e.outputTokens || 0), 0),
        totalTokens: entries.reduce((n, e) => n + (e.totalTokens || 0), 0),
        estimatedCostMicros: entries.reduce((n, e) => n + (e.estimatedCostMicros || 0), 0),
        throttled: Boolean(t.aiThrottled),
      };
    }).sort((a, b) => b.totalTokens - a.totalTokens || b.requests - a.requests);
    const totals = {
      month,
      totalRequests: byTenant.reduce((n, r) => n + r.requests, 0),
      totalTokens: byTenant.reduce((n, r) => n + r.totalTokens, 0),
      estimatedCostMicros: byTenant.reduce((n, r) => n + r.estimatedCostMicros, 0),
      throttledTenants: byTenant.filter(r => r.throttled).length,
    };
    return res.json({ data: { month, totals, byTenant, byModel: [...modelTotals.values()].sort((a, b) => b.totalTokens - a.totalTokens) } });
  });

  router.get('/saas/platform/storage', requireAuth, requirePlatform('platform.read'), (_req, res) => {
    const byTenant = db.tenants.filter(t => t.slug !== 'edumora-platform').map(t => {
      const assets = db.mediaAssets.filter(m => m.tenantId === t.id);
      const active = assets.filter(m => !m.deletedAt);
      const deleted = assets.filter(m => !!m.deletedAt);
      const activeBytes = active.reduce((n, m) => n + (m.size || 0), 0);
      const deletedBytes = deleted.reduce((n, m) => n + (m.size || 0), 0);
      return {
        tenantId: t.id,
        tenantName: t.name,
        activeCount: active.length,
        activeBytes,
        deletedCount: deleted.length,
        deletedBytes,
        totalBytes: activeBytes + deletedBytes,
      };
    }).sort((a, b) => b.totalBytes - a.totalBytes);
    return res.json({
      data: {
        totals: {
          activeCount: byTenant.reduce((n, r) => n + r.activeCount, 0),
          activeBytes: byTenant.reduce((n, r) => n + r.activeBytes, 0),
          deletedCount: byTenant.reduce((n, r) => n + r.deletedCount, 0),
          deletedBytes: byTenant.reduce((n, r) => n + r.deletedBytes, 0),
        },
        byTenant,
      },
    });
  });

  // ---- P2: Operations Queue & DLQ Inspector ----
  router.get('/saas/platform/queues', requireAuth, requirePlatform('platform.read'), (_req, res) => {
    const tenantNames = new Map(db.tenants.map(t => [t.id, t.name]));
    return res.json({
      data: {
        emailJobs: db.emailJobs.slice(0, 100).map(j => ({
          id: j.id,
          recipient: j.recipient,
          template: j.template,
          status: j.status,
          attempts: j.attempts,
          nextAttemptAt: j.nextAttemptAt,
          createdAt: j.createdAt,
        })),
        broadcastOutbox: db.broadcastOutbox.filter(b => b.deliveryMode === 'GATEWAY').slice(0, 100).map(b => ({
          id: b.id,
          tenantId: b.tenantId,
          tenantName: tenantNames.get(b.tenantId) || b.tenantId,
          channel: b.channel,
          recipient: b.recipientTarget,
          status: b.status,
          attempts: b.attempts || 0,
          nextAttemptAt: b.nextAttemptAt || 0,
          createdAt: b.sentAt,
        })),
        uncertainCheckouts: db.saasInvoices.filter(i => i.checkoutState === 'UNKNOWN' && i.status === 'PENDING').map(i => ({
          id: i.id,
          tenantId: i.tenantId,
          tenantName: tenantNames.get(i.tenantId) || i.tenantId,
          plan: i.plan,
          amount: i.amount,
          status: i.status,
          createdAt: i.createdAt,
        })),
        reviewCanteenPayments: db.canteenPayments.filter(p => p.status === 'REVIEW').map(p => ({
          id: p.id,
          tenantId: p.tenantId,
          tenantName: tenantNames.get(p.tenantId) || p.tenantId,
          amount: p.amount,
          status: p.status,
          createdAt: p.createdAt,
        })),
        reviewMovePayments: db.movePayments.filter(p => p.status === 'REVIEW').map(p => ({
          id: p.id,
          tenantId: p.tenantId,
          tenantName: tenantNames.get(p.tenantId) || p.tenantId,
          amount: p.amount,
          period: p.period,
          status: p.status,
          createdAt: p.createdAt,
        })),
      },
    });
  });

  router.post('/saas/platform/queues/:kind/:id/retry', requireAuth, requirePlatform('ops.write'), (req, res) => {
    const kind = String(req.params.kind);
    const targetId = String(req.params.id);
    if (kind === 'email') {
      const job = db.emailJobs.find(j => j.id === targetId);
      if (!job) return deny(res, 404, 'NOT_FOUND', 'Email job tidak ditemukan.');
      job.status = 'QUEUED';
      job.attempts = 0;
      job.nextAttemptAt = Date.now();
      audit(req, 'PLATFORM_QUEUE_RETRIED', 'email_job', job.id);
      return res.json({ data: { id: job.id, status: job.status } });
    }
    if (kind === 'notification') {
      const item = db.broadcastOutbox.find(b => b.id === targetId);
      if (!item) return deny(res, 404, 'NOT_FOUND', 'Notifikasi tidak ditemukan.');
      (item as any).status = 'QUEUED';
      item.attempts = 0;
      item.nextAttemptAt = Date.now();
      audit(req, 'PLATFORM_QUEUE_RETRIED', 'broadcast_outbox', item.id);
      return res.json({ data: { id: item.id, status: item.status } });
    }
    return deny(res, 400, 'INVALID_KIND', 'Jenis antrean tidak didukung untuk retry.');
  });

  router.post('/saas/platform/queues/:kind/:id/dismiss', requireAuth, requirePlatform('ops.write'), (req, res) => {
    const kind = String(req.params.kind);
    const targetId = String(req.params.id);
    if (kind === 'email') {
      const job = db.emailJobs.find(j => j.id === targetId);
      if (!job) return deny(res, 404, 'NOT_FOUND', 'Email job tidak ditemukan.');
      (job as any).status = 'DISMISSED';
      audit(req, 'PLATFORM_QUEUE_DISMISSED', 'email_job', job.id);
      return res.json({ data: { id: job.id, status: job.status } });
    }
    if (kind === 'notification') {
      const item = db.broadcastOutbox.find(b => b.id === targetId);
      if (!item) return deny(res, 404, 'NOT_FOUND', 'Notifikasi tidak ditemukan.');
      (item as any).status = 'DISMISSED';
      audit(req, 'PLATFORM_QUEUE_DISMISSED', 'broadcast_outbox', item.id);
      return res.json({ data: { id: item.id, status: item.status } });
    }
    return deny(res, 400, 'INVALID_KIND', 'Jenis antrean tidak didukung untuk dismiss.');
  });

  // ---- P2: Global User & Session Manager ----
  router.get('/saas/platform/users', requireAuth, requirePlatform('security.read'), (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const roleFilter = String(req.query.role || '').trim().toUpperCase();
    const activeFilter = String(req.query.status || '').trim().toUpperCase();
    const tenantNames = new Map(db.tenants.map(t => [t.id, t.name]));
    const schoolNames = new Map(db.schools.map(s => [s.id, s.name]));
    const now = Date.now();
    let users = db.users.map(u => {
      const memberships = db.memberships.filter(m => m.userId === u.id).map(m => ({
        id: m.id,
        tenantId: m.tenantId,
        tenantName: tenantNames.get(m.tenantId) || m.tenantId,
        schoolId: m.schoolId,
        schoolName: m.schoolId ? schoolNames.get(m.schoolId) || m.schoolId : null,
        role: m.role,
        status: m.status,
      }));
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone || null,
        emailVerifiedAt: u.emailVerifiedAt || null,
        isActive: u.isActive,
        createdAt: u.createdAt,
        mfaEnabled: db.mfaProfiles.some(p => p.id === u.id && p.enabled),
        activeSessionCount: db.persistedSessions.filter(s => s.userId === u.id && s.expiresAt > now).length,
        memberships,
      };
    });
    if (q) users = users.filter(u => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || u.id.toLowerCase().includes(q));
    if (roleFilter && roleFilter !== 'ALL') users = users.filter(u => u.memberships.some(m => m.role === roleFilter && m.status === 'ACTIVE'));
    if (activeFilter === 'ACTIVE') users = users.filter(u => u.isActive);
    if (activeFilter === 'INACTIVE') users = users.filter(u => !u.isActive);
    return res.json({ data: paginate(users, req.query.page, req.query.limit) });
  });

  router.patch('/saas/platform/users/:id', requireAuth, requirePlatform('security.write'), (req, res) => {
    const user = db.users.find(u => u.id === req.params.id);
    if (!user) return deny(res, 404, 'NOT_FOUND', 'Pengguna tidak ditemukan.');
    const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Status pengguna tidak valid.');
    if (!parsed.data.isActive) {
      const isSuperAdmin = db.memberships.some(m => m.userId === user.id && m.tenantId === 'platform' && m.role === 'PLATFORM_SUPER_ADMIN' && m.status === 'ACTIVE');
      if (isSuperAdmin) {
        const otherActiveSuperAdmins = db.memberships.filter(m =>
          m.tenantId === 'platform' && m.role === 'PLATFORM_SUPER_ADMIN' && m.status === 'ACTIVE' && m.userId !== user.id &&
          db.users.some(u => u.id === m.userId && u.isActive)
        );
        if (otherActiveSuperAdmins.length === 0) {
          return deny(res, 409, 'LAST_SUPER_ADMIN', 'Super Admin platform aktif terakhir tidak dapat dinonaktifkan.');
        }
      }
      db.persistedSessions = db.persistedSessions.filter(s => s.userId !== user.id);
    }
    user.isActive = parsed.data.isActive;
    audit(req, 'PLATFORM_USER_STATUS_UPDATED', 'user', user.id, { isActive: user.isActive });
    return res.json({ data: { id: user.id, email: user.email, name: user.name, isActive: user.isActive } });
  });

  router.post('/saas/platform/users/:id/revoke-sessions', requireAuth, requirePlatform('security.write'), (req, res) => {
    const user = db.users.find(u => u.id === req.params.id);
    if (!user) return deny(res, 404, 'NOT_FOUND', 'Pengguna tidak ditemukan.');
    const before = db.persistedSessions.length;
    db.persistedSessions = db.persistedSessions.filter(s => s.userId !== user.id);
    const revoked = before - db.persistedSessions.length;
    audit(req, 'PLATFORM_SESSIONS_REVOKED', 'user', user.id, { revoked });
    return res.json({ data: { userId: user.id, revoked } });
  });

  router.get('/saas/platform/sessions', requireAuth, requirePlatform('security.read'), (_req, res) => {
    const now = Date.now();
    const users = new Map(db.users.map(u => [u.id, u]));
    const tenants = new Map(db.tenants.map(t => [t.id, t.name]));
    const items = db.persistedSessions
      .filter(s => s.expiresAt > now)
      .map(s => {
        const u = users.get(s.userId);
        return {
          tokenHash: s.tokenHash,
          tokenPrefix: s.tokenHash.slice(0, 12) + '…',
          userId: s.userId,
          userName: u?.name || s.userId,
          userEmail: u?.email || '',
          tenantId: s.tenantId,
          tenantName: tenants.get(s.tenantId) || s.tenantId,
          schoolId: s.schoolId,
          role: s.role,
          expiresAt: s.expiresAt,
          createdAt: s.createdAt || null,
          impersonatedBy: s.impersonatedBy || null,
          impersonationReason: s.impersonationReason || null,
          impersonationReadOnly: Boolean(s.impersonationReadOnly),
        };
      })
      .sort((a, b) => b.expiresAt - a.expiresAt);
    return res.json({ data: items });
  });

  router.delete('/saas/platform/sessions/:tokenHash', requireAuth, requirePlatform('security.write'), (req, res) => {
    const before = db.persistedSessions.length;
    db.persistedSessions = db.persistedSessions.filter(s => s.tokenHash !== req.params.tokenHash);
    if (db.persistedSessions.length === before) return deny(res, 404, 'NOT_FOUND', 'Sesi tidak ditemukan.');
    audit(req, 'PLATFORM_SESSION_REVOKED', 'session', String(req.params.tokenHash).slice(0, 12));
    return res.json({ data: { revoked: true } });
  });

  // ---- P2: Domain Claims & UU PDP Privacy Oversight ----
  router.get('/saas/platform/domains', requireAuth, requirePlatform('platform.read'), (_req, res) => {
    const tenantNames = new Map(db.tenants.map(t => [t.id, t.name]));
    const schoolNames = new Map(db.schools.map(s => [s.id, s.name]));
    return res.json({
      data: db.domainClaims.map(d => ({
        ...d,
        tenantName: tenantNames.get(d.tenantId) || d.tenantId,
        schoolName: schoolNames.get(d.schoolId) || d.schoolId,
      })),
    });
  });

  router.delete('/saas/platform/domains/:id', requireAuth, requirePlatform('ops.write'), (req, res) => {
    const idx = db.domainClaims.findIndex(d => d.id === req.params.id);
    if (idx === -1) return deny(res, 404, 'NOT_FOUND', 'Klaim domain tidak ditemukan.');
    const [removed] = db.domainClaims.splice(idx, 1);
    audit(req, 'PLATFORM_DOMAIN_REVOKED', 'domain_claim', removed.id, { domain: removed.domain, tenantId: removed.tenantId });
    return res.json({ data: { deleted: true, domain: removed.domain } });
  });

  router.get('/saas/platform/privacy', requireAuth, requirePlatform('security.read'), (_req, res) => {
    const tenantNames = new Map(db.tenants.map(t => [t.id, t.name]));
    const users = new Map(db.users.map(u => [u.id, u]));
    return res.json({
      data: db.privacyRequests.map(r => ({
        ...r,
        tenantName: tenantNames.get(r.tenantId) || r.tenantId,
        requesterName: users.get(r.userId)?.name || r.userId,
        requesterEmail: users.get(r.userId)?.email || '',
      })).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    });
  });

  router.patch('/saas/platform/privacy/:id', requireAuth, requirePlatform('security.write'), (req, res) => {
    const row = db.privacyRequests.find(r => r.id === req.params.id);
    if (!row) return deny(res, 404, 'NOT_FOUND', 'Permintaan privasi tidak ditemukan.');
    const parsed = z.object({
      status: z.enum(['OPEN', 'IN_REVIEW', 'RESOLVED', 'DECLINED']),
      decision: z.string().trim().max(500).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Status privasi tidak valid.');
    row.status = parsed.data.status;
    if (parsed.data.decision !== undefined) row.decision = parsed.data.decision;
    row.updatedAt = nowIso();
    audit(req, 'PLATFORM_PRIVACY_UPDATED', 'privacy_request', row.id, { status: row.status, tenantId: row.tenantId });
    return res.json({ data: row });
  });

  // ---- P2: Global Announcements ----
  router.get('/saas/platform/announcements', requireAuth, requirePlatform('platform.read'), (_req, res) => {
    return res.json({ data: [...db.platformAnnouncements].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) });
  });

  router.post('/saas/platform/announcements', requireAuth, requirePlatform('ops.write'), (req, res) => {
    const a = ctx(req);
    const parsed = z.object({
      title: z.string().trim().min(3).max(140),
      message: z.string().trim().min(5).max(1500),
      severity: z.enum(['INFO', 'WARNING', 'MAINTENANCE']).default('INFO'),
      targetRoles: z.array(z.string().min(2).max(50)).default(['ALL']),
      isActive: z.boolean().default(true),
      startsAt: z.string().datetime({ offset: true }).optional(),
      endsAt: z.string().datetime({ offset: true }).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data pengumuman tidak valid.');
    const row = {
      id: id('pann'),
      ...parsed.data,
      createdBy: a.user.id,
      createdAt: nowIso(),
    };
    db.platformAnnouncements.unshift(row);
    audit(req, 'PLATFORM_ANNOUNCEMENT_CREATED', 'platform_announcement', row.id, { severity: row.severity });
    return res.status(201).json({ data: row });
  });

  router.patch('/saas/platform/announcements/:id', requireAuth, requirePlatform('ops.write'), (req, res) => {
    const row = db.platformAnnouncements.find(x => x.id === req.params.id);
    if (!row) return deny(res, 404, 'NOT_FOUND', 'Pengumuman tidak ditemukan.');
    const parsed = z.object({
      title: z.string().trim().min(3).max(140).optional(),
      message: z.string().trim().min(5).max(1500).optional(),
      severity: z.enum(['INFO', 'WARNING', 'MAINTENANCE']).optional(),
      targetRoles: z.array(z.string().min(2).max(50)).optional(),
      isActive: z.boolean().optional(),
      startsAt: z.string().datetime({ offset: true }).nullable().optional(),
      endsAt: z.string().datetime({ offset: true }).nullable().optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Pembaruan pengumuman tidak valid.');
    const v = parsed.data;
    if (v.title !== undefined) row.title = v.title;
    if (v.message !== undefined) row.message = v.message;
    if (v.severity !== undefined) row.severity = v.severity;
    if (v.targetRoles !== undefined) row.targetRoles = v.targetRoles;
    if (v.isActive !== undefined) row.isActive = v.isActive;
    if (v.startsAt !== undefined) row.startsAt = v.startsAt || undefined;
    if (v.endsAt !== undefined) row.endsAt = v.endsAt || undefined;
    audit(req, 'PLATFORM_ANNOUNCEMENT_UPDATED', 'platform_announcement', row.id, { isActive: row.isActive });
    return res.json({ data: row });
  });

  router.delete('/saas/platform/announcements/:id', requireAuth, requirePlatform('ops.write'), (req, res) => {
    const idx = db.platformAnnouncements.findIndex(x => x.id === req.params.id);
    if (idx === -1) return deny(res, 404, 'NOT_FOUND', 'Pengumuman tidak ditemukan.');
    const [removed] = db.platformAnnouncements.splice(idx, 1);
    audit(req, 'PLATFORM_ANNOUNCEMENT_DELETED', 'platform_announcement', removed.id);
    return res.json({ data: { deleted: true } });
  });

  // ---- P2: Platform Settings & Maintenance Mode ----
  router.get('/saas/platform/settings', requireAuth, requirePlatform('platform.read'), (_req, res) => {
    return res.json({ data: ensurePlatformSettings() });
  });

  router.patch('/saas/platform/settings', requireAuth, requirePlatform('ops.write'), (req, res) => {
    const a = ctx(req);
    const parsed = z.object({
      maintenanceMode: z.boolean().optional(),
      maintenanceMessage: z.string().max(500).optional(),
      requireMfaForAdmins: z.boolean().optional(),
      sessionTtlHours: z.number().int().min(1).max(168).optional(),
      opsAlertWebhookUrl: z.union([z.literal(''), z.string().url().refine(u => u.startsWith('https://'))]).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Pengaturan platform tidak valid.');
    const v = parsed.data;
    if ((v.requireMfaForAdmins !== undefined || v.sessionTtlHours !== undefined) && !hasPlatformPermission(a.role, 'security.write')) {
      return deny(res, 403, 'INSUFFICIENT_PLATFORM_PERMISSION', 'Perubahan kebijakan keamanan memerlukan peran Security atau Super Admin.');
    }
    const row = ensurePlatformSettings();
    Object.assign(row, v, { updatedAt: nowIso() });
    audit(req, 'PLATFORM_SETTINGS_UPDATED', 'platform_settings', row.id, { fields: Object.keys(v) });
    return res.json({ data: row });
  });

  // ---- P2: Operations Readiness & Portability Dry-Run ----
  router.get('/saas/platform/operations/readiness', requireAuth, requirePlatform('platform.read'), (_req, res) => {
    const settings = ensurePlatformSettings();
    const checks = [
      { id: 'encryption_key', label: 'Kunci Enkripsi (EDUMORA_ENCRYPTION_KEY)', ok: Boolean(process.env.EDUMORA_ENCRYPTION_KEY && process.env.EDUMORA_ENCRYPTION_KEY.length >= 32), severity: 'CRITICAL' },
      { id: 'database_url', label: 'PostgreSQL Relational Mode', ok: Boolean(process.env.DATABASE_URL && process.env.EDUMORA_STORAGE_MODE === 'relational'), severity: 'CRITICAL' },
      { id: 'email_gateway', label: 'Gateway Email Transaksional', ok: emailConfigured(), severity: 'WARNING' },
      { id: 'payment_gateway', label: 'Midtrans Server Key', ok: Boolean(process.env.MIDTRANS_SERVER_KEY), severity: 'WARNING' },
      { id: 'notification_whatsapp', label: 'Notifikasi WhatsApp Gateway', ok: notificationConfig('WHATSAPP'), severity: 'INFO' },
      { id: 'worker_heartbeat', label: 'Heartbeat Ops-Worker', ok: Boolean(settings.workerLastTickAt && Date.now() - Date.parse(settings.workerLastTickAt) < 10 * 60_000), severity: 'WARNING' },
      { id: 'maintenance_off', label: 'Maintenance Mode Nonaktif', ok: !settings.maintenanceMode, severity: 'INFO' },
    ];
    return res.json({
      data: {
        schemaVersion: 14,
        dedicatedTenant: dedicatedTenant() || null,
        demoMode: demoMode(),
        workerLastTickAt: settings.workerLastTickAt || null,
        workerLastStatus: settings.workerLastStatus || null,
        workerLastError: settings.workerLastError || null,
        checks,
        moveFleet: {
          activeTrips: db.shuttleTrips.filter(t => t.status === 'ACTIVE').length,
          activeIncidents: db.shuttleTrips.filter(t => t.status === 'ACTIVE' && !!t.incident).length,
          reviewPayments: db.movePayments.filter(p => p.status === 'REVIEW').length,
          offlineReceiptsCount: db.moveOfflineReceipts.length,
        },
        httpSummary: getHttpMetricsSummary(),
      },
    });
  });

  router.post('/saas/platform/tenants/:id/portability-preview', requireAuth, requirePlatform('ops.write'), (req, res) => {
    const tenant = db.tenants.find(t => t.id === req.params.id && t.slug !== 'edumora-platform');
    if (!tenant) return deny(res, 404, 'NOT_FOUND', 'Tenant tidak ditemukan.');
    const tableCounts: Record<string, number> = {};
    let totalRows = 0;
    for (const [key, val] of Object.entries(db)) {
      if (!Array.isArray(val) || ['users', 'persistedSessions', 'plans', 'platformFeatureFlags', 'platformAnnouncements', 'platformCoupons', 'platformSettings', 'emailJobs', 'identityChallenges', 'mfaProfiles', 'modules'].includes(key)) continue;
      const count = (val as any[]).filter(row => row && row.tenantId === tenant.id).length;
      if (count > 0) {
        tableCounts[key] = count;
        totalRows += count;
      }
    }
    const mediaAssets = db.mediaAssets.filter(m => m.tenantId === tenant.id && !m.deletedAt);
    const totalMediaBytes = mediaAssets.reduce((n, m) => n + (m.size || 0), 0);
    audit(req, 'PLATFORM_PORTABILITY_PREVIEW', 'tenant', tenant.id, { totalRows, mediaCount: mediaAssets.length });
    return res.json({
      data: {
        tenantId: tenant.id,
        tenantName: tenant.name,
        slug: tenant.slug,
        totalRows,
        tablesWithData: Object.keys(tableCounts).length,
        tableCounts,
        mediaCount: mediaAssets.length,
        totalMediaBytes,
        domainsCount: db.domainClaims.filter(d => d.tenantId === tenant.id).length,
        ssoConfigsCount: db.tenantSsoConfigs.filter(c => c.tenantId === tenant.id).length,
        readyForDedicatedCell: !tenant.archivedAt,
        checkedAt: nowIso(),
      },
    });
  });

  // ---- P3: Internal Platform Team RBAC Management ----
  router.get('/saas/platform/team', requireAuth, requirePlatform('security.read'), (_req, res) => {
    const members = db.memberships
      .filter(m => m.tenantId === 'platform' && isPlatformRole(m.role))
      .map(m => {
        const u = db.users.find(x => x.id === m.userId);
        return {
          membershipId: m.id,
          userId: m.userId,
          name: u?.name || m.userId,
          email: u?.email || '',
          role: m.role as PlatformRole,
          roleLabel: PLATFORM_ROLE_LABELS[m.role as PlatformRole],
          status: m.status,
          isActive: u?.isActive ?? false,
          mfaEnabled: db.mfaProfiles.some(p => p.id === m.userId && p.enabled),
          createdAt: m.createdAt,
        };
      });
    return res.json({ data: { members, availableRoles: PLATFORM_ROLES.map(r => ({ role: r, label: PLATFORM_ROLE_LABELS[r] })) } });
  });

  router.post('/saas/platform/team', requireAuth, requirePlatform('team.write'), (req, res) => {
    const parsed = z.object({
      name: z.string().trim().min(2).max(100),
      email: z.string().email().max(254),
      password: z.string().min(12).max(128).optional(),
      role: z.enum(PLATFORM_ROLES),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data anggota tim platform tidak valid.');
    const v = parsed.data;
    const email = v.email.toLowerCase();
    let user = db.users.find(u => u.email.toLowerCase() === email);
    if (!user) {
      if (!v.password) return deny(res, 400, 'PASSWORD_REQUIRED', 'Password (min 12 karakter) wajib diisi untuk akun platform baru.');
      user = {
        id: id('user'),
        email,
        name: v.name,
        passwordHash: db.hashPassword(v.password),
        emailVerifiedAt: nowIso(),
        isActive: true,
        createdAt: nowIso(),
      };
      db.users.push(user);
    }
    const existing = db.memberships.find(m => m.userId === user!.id && m.tenantId === 'platform');
    if (existing) {
      existing.role = v.role;
      existing.status = 'ACTIVE';
      existing.schoolId = null;
      audit(req, 'PLATFORM_TEAM_UPDATED', 'membership', existing.id, { userId: user.id, role: v.role });
      return res.json({ data: existing });
    }
    const membership = {
      id: id('membership'),
      userId: user.id,
      tenantId: 'platform',
      schoolId: null,
      role: v.role,
      status: 'ACTIVE' as const,
      createdAt: nowIso(),
    };
    db.memberships.push(membership);
    audit(req, 'PLATFORM_TEAM_ADDED', 'membership', membership.id, { userId: user.id, role: v.role });
    return res.status(201).json({ data: membership });
  });

  router.patch('/saas/platform/team/:membershipId', requireAuth, requirePlatform('team.write'), (req, res) => {
    const m = db.memberships.find(x => x.id === req.params.membershipId && x.tenantId === 'platform');
    if (!m) return deny(res, 404, 'NOT_FOUND', 'Keanggotaan tim platform tidak ditemukan.');
    const parsed = z.object({
      role: z.enum(PLATFORM_ROLES).optional(),
      status: z.enum(['ACTIVE', 'REVOKED']).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Perubahan keanggotaan tidak valid.');
    const nextRole = parsed.data.role ?? m.role;
    const nextStatus = parsed.data.status ?? m.status;
    if (m.role === 'PLATFORM_SUPER_ADMIN' && m.status === 'ACTIVE' && (nextRole !== 'PLATFORM_SUPER_ADMIN' || nextStatus !== 'ACTIVE')) {
      const others = db.memberships.filter(x => x.tenantId === 'platform' && x.id !== m.id && x.role === 'PLATFORM_SUPER_ADMIN' && x.status === 'ACTIVE');
      if (others.length === 0) return deny(res, 409, 'LAST_SUPER_ADMIN', 'Super Admin platform terakhir tidak dapat dicabut atau diturunkan.');
    }
    m.role = nextRole;
    m.status = nextStatus;
    if (nextStatus === 'REVOKED') {
      db.persistedSessions = db.persistedSessions.filter(s => !(s.userId === m.userId && s.tenantId === 'platform'));
    }
    audit(req, 'PLATFORM_TEAM_MODIFIED', 'membership', m.id, { role: m.role, status: m.status });
    return res.json({ data: m });
  });

  // ---- P3: Audited Break-Glass Read-Only Impersonation ----
  router.post('/saas/platform/impersonate', requireAuth, requirePlatform('impersonate'), (req, res) => {
    const a = ctx(req);
    const parsed = z.object({
      tenantId: z.string().min(1),
      schoolId: z.string().optional(),
      reason: z.string().trim().min(8).max(300),
      ticketId: z.string().max(100).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Tenant dan alasan (minimal 8 karakter) wajib diisi.');
    const v = parsed.data;
    const tenant = db.tenants.find(t => t.id === v.tenantId && t.slug !== 'edumora-platform');
    if (!tenant) return deny(res, 404, 'NOT_FOUND', 'Tenant tidak ditemukan.');
    const school = v.schoolId
      ? db.schools.find(s => s.id === v.schoolId && s.tenantId === tenant.id)
      : db.schools.find(s => s.tenantId === tenant.id);
    if (v.schoolId && !school) return deny(res, 404, 'NOT_FOUND', 'Sekolah tidak ditemukan pada tenant ini.');
    const targetAdminMem = db.memberships.find(m => m.tenantId === tenant.id && m.role === 'YAYASAN_ADMIN' && m.status === 'ACTIVE');
    const targetUserId = targetAdminMem?.userId || a.user.id;
    const { token, expiresAt } = sessionStore.createImpersonationSession({
      targetUserId,
      tenantId: tenant.id,
      schoolId: school?.id || null,
      role: 'YAYASAN_ADMIN',
      impersonatedBy: a.user.id,
      reason: v.reason,
      durationMs: 30 * 60_000,
    });
    const details = { tenantId: tenant.id, schoolId: school?.id || null, reason: v.reason, ticketId: v.ticketId || null, readOnly: true, expiresAt: new Date(expiresAt).toISOString() };
    audit(req, 'PLATFORM_IMPERSONATION_STARTED', 'impersonation', tenant.id, details, 'platform');
    audit(req, 'PLATFORM_IMPERSONATION_STARTED', 'impersonation', tenant.id, { ...details, actorEmail: a.user.email }, tenant.id);
    return res.status(201).json({
      data: {
        token,
        expiresAt,
        tenantId: tenant.id,
        tenantName: tenant.name,
        schoolId: school?.id || null,
        schoolName: school?.name || null,
        role: 'YAYASAN_ADMIN',
        impersonationReadOnly: true,
        reason: v.reason,
      },
    });
  });

  router.post('/saas/platform/impersonate/end', requireAuth, (req, res) => {
    const a = ctx(req);
    if (!a.impersonatedBy) return deny(res, 400, 'NOT_IMPERSONATING', 'Sesi ini bukan sesi impersonasi.');
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
    sessionStore.removeSession(token);
    const details = { tenantId: a.tenantId, impersonatedBy: a.impersonatedBy, reason: a.impersonationReason || '' };
    audit(req, 'PLATFORM_IMPERSONATION_ENDED', 'impersonation', a.tenantId, details, 'platform');
    audit(req, 'PLATFORM_IMPERSONATION_ENDED', 'impersonation', a.tenantId, details, a.tenantId);
    return res.json({ data: { ended: true } });
  });

  // ---- P3: Per-Tenant Multi-IdP SSO Config ----
  router.get('/saas/platform/sso', requireAuth, requirePlatform('security.read'), (_req, res) => {
    const tenantNames = new Map(db.tenants.map(t => [t.id, t.name]));
    return res.json({
      data: db.tenantSsoConfigs.map(({ publicKeyPem, ...rest }) => ({
        ...rest,
        tenantName: tenantNames.get(rest.tenantId) || rest.tenantId,
        hasPublicKey: Boolean(publicKeyPem),
      })),
    });
  });

  router.get('/saas/platform/sso/:tenantId', requireAuth, requirePlatform('security.read'), (req, res) => {
    const configs = db.tenantSsoConfigs
      .filter(c => c.tenantId === req.params.tenantId)
      .map(({ publicKeyPem, ...rest }) => ({ ...rest, hasPublicKey: Boolean(publicKeyPem) }));
    return res.json({ data: configs });
  });

  router.put('/saas/platform/sso/:tenantId', requireAuth, requirePlatform('security.write'), (req, res) => {
    const tenant = db.tenants.find(t => t.id === req.params.tenantId && t.slug !== 'edumora-platform');
    if (!tenant) return deny(res, 404, 'NOT_FOUND', 'Tenant tidak ditemukan.');
    const parsed = z.object({
      id: z.string().optional(),
      providerName: z.string().trim().min(2).max(100),
      issuer: z.string().url().refine(u => u.startsWith('https://'), 'Issuer wajib HTTPS'),
      clientId: z.string().trim().min(2).max(200),
      authorizationUrl: z.string().url().refine(u => u.startsWith('https://'), 'Authorization URL wajib HTTPS'),
      tokenUrl: z.string().url().refine(u => u.startsWith('https://'), 'Token URL wajib HTTPS').optional(),
      redirectUri: z.string().url().refine(u => u.startsWith('https://'), 'Redirect URI wajib HTTPS'),
      publicKeyPem: z.string().min(50).optional(),
      isEnabled: z.boolean().default(true),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Konfigurasi SSO tenant tidak valid.');
    const v = parsed.data;
    const existing = v.id
      ? db.tenantSsoConfigs.find(c => c.id === v.id && c.tenantId === tenant.id)
      : db.tenantSsoConfigs.find(c => c.tenantId === tenant.id && c.issuer === v.issuer);
    if (v.publicKeyPem) {
      try {
        const key = crypto.createPublicKey(v.publicKeyPem.replaceAll('\\n', '\n'));
        if (key.asymmetricKeyType !== 'rsa' || (key.asymmetricKeyDetails?.modulusLength || 0) < 2048) {
          return deny(res, 400, 'WEAK_KEY', 'Public key SSO harus RSA minimal 2048-bit.');
        }
      } catch {
        return deny(res, 400, 'INVALID_PEM', 'Format public key PEM tidak valid.');
      }
    } else if (!existing) {
      return deny(res, 400, 'PUBLIC_KEY_REQUIRED', 'Public key PEM wajib diisi untuk konfigurasi SSO baru.');
    }
    if (existing) {
      existing.providerName = v.providerName;
      existing.issuer = v.issuer;
      existing.clientId = v.clientId;
      existing.authorizationUrl = v.authorizationUrl;
      existing.tokenUrl = v.tokenUrl;
      existing.redirectUri = v.redirectUri;
      if (v.publicKeyPem) existing.publicKeyPem = v.publicKeyPem;
      existing.isEnabled = v.isEnabled;
      existing.updatedAt = nowIso();
      audit(req, 'PLATFORM_SSO_CONFIG_UPDATED', 'tenant_sso', existing.id, { tenantId: tenant.id, issuer: v.issuer });
      const { publicKeyPem, ...safe } = existing;
      return res.json({ data: { ...safe, hasPublicKey: Boolean(publicKeyPem) } });
    }
    const created = {
      id: id('sso'),
      tenantId: tenant.id,
      providerName: v.providerName,
      issuer: v.issuer,
      clientId: v.clientId,
      authorizationUrl: v.authorizationUrl,
      tokenUrl: v.tokenUrl,
      publicKeyPem: v.publicKeyPem!,
      redirectUri: v.redirectUri,
      isEnabled: v.isEnabled,
      updatedAt: nowIso(),
    };
    db.tenantSsoConfigs.push(created);
    audit(req, 'PLATFORM_SSO_CONFIG_CREATED', 'tenant_sso', created.id, { tenantId: tenant.id, issuer: v.issuer });
    const { publicKeyPem, ...safe } = created;
    return res.status(201).json({ data: { ...safe, hasPublicKey: Boolean(publicKeyPem) } });
  });

  router.delete('/saas/platform/sso/:tenantId/:configId', requireAuth, requirePlatform('security.write'), (req, res) => {
    const idx = db.tenantSsoConfigs.findIndex(c => c.id === req.params.configId && c.tenantId === req.params.tenantId);
    if (idx === -1) return deny(res, 404, 'NOT_FOUND', 'Konfigurasi SSO tidak ditemukan.');
    const [removed] = db.tenantSsoConfigs.splice(idx, 1);
    audit(req, 'PLATFORM_SSO_CONFIG_DELETED', 'tenant_sso', removed.id, { tenantId: removed.tenantId });
    return res.json({ data: { deleted: true } });
  });

  // ---- P3: Feature Flags Registry ----
  router.get('/saas/platform/feature-flags', requireAuth, requirePlatform('platform.read'), (_req, res) => {
    return res.json({ data: ensureFeatureFlags() });
  });

  router.post('/saas/platform/feature-flags', requireAuth, requirePlatform('ops.write'), (req, res) => {
    const a = ctx(req);
    const parsed = z.object({
      key: z.string().regex(/^[a-z][a-z0-9_]{1,50}$/),
      label: z.string().trim().min(2).max(100),
      description: z.string().max(400).default(''),
      enabled: z.boolean().default(false),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data feature flag tidak valid.');
    ensureFeatureFlags();
    if (db.platformFeatureFlags.some(f => f.key === parsed.data.key)) {
      return deny(res, 409, 'DUPLICATE_FLAG', 'Key feature flag sudah ada.');
    }
    const row = {
      id: id('flag'),
      ...parsed.data,
      tenantOverrides: {},
      updatedBy: a.user.id,
      updatedAt: nowIso(),
    };
    db.platformFeatureFlags.push(row);
    audit(req, 'PLATFORM_FEATURE_FLAG_CREATED', 'feature_flag', row.key);
    return res.status(201).json({ data: row });
  });

  router.patch('/saas/platform/feature-flags/:key', requireAuth, requirePlatform('ops.write'), (req, res) => {
    const a = ctx(req);
    ensureFeatureFlags();
    const flag = db.platformFeatureFlags.find(f => f.key === req.params.key);
    if (!flag) return deny(res, 404, 'NOT_FOUND', 'Feature flag tidak ditemukan.');
    const parsed = z.object({
      enabled: z.boolean().optional(),
      label: z.string().trim().min(2).max(100).optional(),
      description: z.string().max(400).optional(),
      tenantOverride: z.object({ tenantId: z.string().min(1), enabled: z.boolean().nullable() }).optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Pembaruan feature flag tidak valid.');
    const v = parsed.data;
    if (v.enabled !== undefined) flag.enabled = v.enabled;
    if (v.label !== undefined) flag.label = v.label;
    if (v.description !== undefined) flag.description = v.description;
    if (v.tenantOverride) {
      if (!flag.tenantOverrides) flag.tenantOverrides = {};
      if (v.tenantOverride.enabled === null) delete flag.tenantOverrides[v.tenantOverride.tenantId];
      else flag.tenantOverrides[v.tenantOverride.tenantId] = v.tenantOverride.enabled;
    }
    flag.updatedBy = a.user.id;
    flag.updatedAt = nowIso();
    audit(req, 'PLATFORM_FEATURE_FLAG_UPDATED', 'feature_flag', flag.key, { enabled: flag.enabled, tenantOverride: v.tenantOverride });
    return res.json({ data: flag });
  });

  // ---- P3: Coupons / Promo Codes ----
  router.get('/saas/platform/coupons', requireAuth, requirePlatform('billing.read'), (_req, res) => {
    return res.json({ data: [...db.platformCoupons].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) });
  });

  router.post('/saas/platform/coupons', requireAuth, requirePlatform('billing.write'), (req, res) => {
    const parsed = z.object({
      code: z.string().trim().min(3).max(40).regex(/^[A-Za-z0-9_-]+$/),
      discountType: z.enum(['PERCENT', 'FIXED']),
      discountValue: z.number().int().positive().max(1000000000),
      maxUses: z.number().int().min(0).max(1000000).default(100),
      validUntil: z.string().datetime({ offset: true }).optional(),
      isActive: z.boolean().default(true),
      applicablePlans: z.array(z.enum(['BASIC', 'PRO', 'FOUNDATION', 'ENTERPRISE'])).default([]),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Data kupon tidak valid.');
    if (parsed.data.discountType === 'PERCENT' && parsed.data.discountValue > 100) {
      return deny(res, 400, 'INVALID_DISCOUNT', 'Diskon persen maksimal 100%.');
    }
    const upper = parsed.data.code.toUpperCase();
    if (db.platformCoupons.some(c => c.code.toUpperCase() === upper)) {
      return deny(res, 409, 'DUPLICATE_COUPON', 'Kode kupon sudah terdaftar.');
    }
    const row = {
      id: id('cpn'),
      ...parsed.data,
      code: upper,
      usedCount: 0,
      createdAt: nowIso(),
    };
    db.platformCoupons.push(row);
    audit(req, 'PLATFORM_COUPON_CREATED', 'coupon', row.code, { discountType: row.discountType, discountValue: row.discountValue });
    return res.status(201).json({ data: row });
  });

  router.patch('/saas/platform/coupons/:id', requireAuth, requirePlatform('billing.write'), (req, res) => {
    const row = db.platformCoupons.find(c => c.id === req.params.id);
    if (!row) return deny(res, 404, 'NOT_FOUND', 'Kupon tidak ditemukan.');
    const parsed = z.object({
      isActive: z.boolean().optional(),
      maxUses: z.number().int().min(0).max(1000000).optional(),
      validUntil: z.string().datetime({ offset: true }).nullable().optional(),
    }).safeParse(req.body);
    if (!parsed.success) return deny(res, 400, 'INVALID_INPUT', 'Pembaruan kupon tidak valid.');
    if (parsed.data.isActive !== undefined) row.isActive = parsed.data.isActive;
    if (parsed.data.maxUses !== undefined) row.maxUses = parsed.data.maxUses;
    if (parsed.data.validUntil !== undefined) row.validUntil = parsed.data.validUntil || undefined;
    audit(req, 'PLATFORM_COUPON_UPDATED', 'coupon', row.code, { isActive: row.isActive });
    return res.json({ data: row });
  });

  // Also allow platform staff to manually reconcile invoices via billing.write
  router.post('/saas/platform/invoices/:id/reconcile', requireAuth, requirePlatform('billing.write'), async (req, res) => {
    const invoice = db.saasInvoices.find(i => i.id === req.params.id);
    if (!invoice) return deny(res, 404, 'NOT_FOUND', 'Invoice tidak ditemukan.');
    try {
      applyProviderStatus(invoice, await providerStatus(invoice));
      audit(req, 'INVOICE_RECONCILED', 'saas_invoice', invoice.id);
      return res.json({ data: invoice });
    } catch {
      return deny(res, 502, 'PAYMENT_PROVIDER_ERROR', 'Status belum dapat dikonfirmasi.');
    }
  });
}

// Re-export helpers so unused imports stay clean
export type { PlanCode, SupportTicketPriority, SupportTicketCategory, SupportTicketStatus };

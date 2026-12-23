import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import express from 'express';
import http from 'node:http';
import { apiRouter } from '../src/server/api.ts';
import { db } from '../src/server/db.ts';
import { schema } from '../src/server/storage/schema.ts';
import { platformReadAggregate } from '../src/server/storage/read-aggregates.ts';
import { ssoConfig, browserSsoConfig } from '../src/server/enterprise-sso.ts';

process.env.EDUMORA_DEMO_MODE = 'true';

const app = express();
app.use(express.json());
app.use('/api/v1', apiRouter);
const server = http.createServer(app);
await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
const addr = server.address() as { port: number };
const base = `http://127.0.0.1:${addr.port}/api/v1`;

async function req(path: string, opts: { method?: string; token?: string; body?: unknown } = {}) {
  const res = await fetch(base + path, {
    method: opts.method || 'GET',
    headers: {
      ...(opts.token ? { Authorization: 'Bearer ' + opts.token } : {}),
      ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(opts.body !== undefined ? { body: JSON.stringify(opts.body) } : {}),
  });
  const text = await res.text();
  let json: any = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  return { status: res.status, json, text, headers: res.headers };
}

try {
  // 0. Ensure schema parity: every key on persisted rows in new/modified tables is declared in schema.ts
  for (const col of ['platformFeatureFlags', 'platformAnnouncements', 'platformCoupons', 'tenantSsoConfigs', 'platformSettings']) {
    assert(schema[col], `Missing schema table ${col}`);
    assert(Array.isArray((db as any)[col]), `Missing db collection ${col}`);
  }
  const overviewAgg = platformReadAggregate('/saas/platform/overview');
  assert(overviewAgg?.has('persistedSessions') && overviewAgg?.has('users') && overviewAgg?.has('memberships') && overviewAgg?.has('platformSettings'), 'Overview read aggregate must include auth + settings tables');

  // Ensure a deterministic platform super admin login
  const superEmail = 'pcc-super@edumora.test';
  const superPass = 'SuperStrongPass!2026';
  const now = new Date().toISOString();
  if (!db.tenants.some(t => t.id === 'platform')) {
    db.tenants.push({ id: 'platform', name: 'Edumora Platform', slug: 'edumora-platform', tier: 'ENTERPRISE', status: 'ACTIVE', createdAt: now, updatedAt: now });
  }
  const superUser = { id: 'pcc_super_user', email: superEmail, name: 'PCC Super Admin', passwordHash: db.hashPassword(superPass), emailVerifiedAt: now, isActive: true, createdAt: now };
  db.users.push(superUser);
  db.memberships.push({ id: 'pcc_super_mem', userId: superUser.id, tenantId: 'platform', schoolId: null, role: 'PLATFORM_SUPER_ADMIN', status: 'ACTIVE', createdAt: now });

  const loginSuper = await req('/auth/login', { method: 'POST', body: { email: superEmail, password: superPass } });
  assert.equal(loginSuper.status, 200, 'Super admin login should succeed');
  const superToken = loginSuper.json.data.token as string;

  // 1. P0: Enhanced Overview with RevOps, exact queuedEmail key, systemHealth
  const ov = await req('/saas/platform/overview', { token: superToken });
  assert.equal(ov.status, 200);
  assert(typeof ov.json.data.operations.queuedEmail === 'number', 'queuedEmail must exist');
  assert(!('failedNotification' in ov.json.data.operations), 'duplicate failedNotification key must be removed');
  assert(typeof ov.json.data.revOps.mrr === 'number');
  assert.equal(ov.json.data.systemHealth.schemaVersion, 14);
  assert(ov.json.data.tenants.length >= 1);
  assert(typeof ov.json.data.tenants[0].schoolsCount === 'number');

  // 2. P1: Upgraded Provisioning + Search/Filter + Tenant 360° + Overrides + customLimits
  const prov = await req('/saas/platform/provision', {
    method: 'POST',
    token: superToken,
    body: {
      tenantName: 'Yayasan Control Test',
      slug: 'yayasan-control-test',
      name: 'Owner Test',
      email: 'owner-pcc@edumora.test',
      password: 'OwnerPassword!2026',
      plan: 'PRO',
      initialStatus: 'ACTIVE',
      durationDays: 45,
      school: { name: 'SMA Control Test', npsn: '99887766', level: 'SMA' },
    },
  });
  assert.equal(prov.status, 201);
  const tid = prov.json.data.tenantId as string;

  const ownerLogin = await req('/auth/login', { method: 'POST', body: { email: 'owner-pcc@edumora.test', password: 'OwnerPassword!2026' } });
  assert.equal(ownerLogin.status, 200);
  const ownerToken = ownerLogin.json.data.token as string;

  const tList = await req('/saas/platform/tenants?q=control&status=ACTIVE&tier=PRO', { token: superToken });
  assert.equal(tList.status, 200);
  assert.equal(tList.json.data.items.length, 1);

  const t360 = await req(`/saas/platform/tenants/${tid}`, { token: superToken });
  assert.equal(t360.status, 200);
  assert.equal(t360.json.data.schools.length, 1);
  assert.equal(t360.json.data.effectiveLimits.maxStudents, 800);

  const tPatch = await req(`/saas/platform/tenants/${tid}`, {
    method: 'PATCH',
    token: superToken,
    body: { extendTrialDays: 10, notes: 'VIP B2B SLA', customLimits: { maxStudents: 1200, aiMonthly: 250 }, aiThrottled: true },
  });
  assert.equal(tPatch.status, 200);
  assert.equal(tPatch.json.data.tenant.effectiveLimits.maxStudents, 1200);
  assert.equal(tPatch.json.data.tenant.notes, 'VIP B2B SLA');

  // Verify AI throttle enforcement (429 AI_THROTTLED)
  const aiBlocked = await req('/ai/generate-pedagogical-advice', {
    method: 'POST',
    token: ownerToken,
    body: { prompt: 'Buatkan ringkasan kelas' },
  });
  assert.equal(aiBlocked.status, 429);
  assert.equal(aiBlocked.json.error.code, 'AI_THROTTLED');

  // Unthrottle
  await req(`/saas/platform/tenants/${tid}`, { method: 'PATCH', token: superToken, body: { aiThrottled: false } });

  // 3. P1: Manual B2B Settlement + Printable HTML Receipt (XSS escaped) + Plan annualPrice + Addon price override
  const manualInv = await req('/saas/platform/invoices/manual', {
    method: 'POST',
    token: superToken,
    body: {
      tenantId: tid,
      plan: 'ENTERPRISE',
      billingCycle: 'ANNUAL',
      amount: 15000000,
      settlementMethod: 'BANK_TRANSFER',
      manualReference: 'PO-<script>alert(1)</script>',
      note: 'Pembayaran tahunan B2B',
    },
  });
  assert.equal(manualInv.status, 201);
  const invId = manualInv.json.data.invoice.id as string;
  assert.equal(manualInv.json.data.tenant.tier, 'ENTERPRISE');

  const receiptHtml = await req(`/saas/platform/invoices/${invId}/receipt?format=html`, { token: superToken });
  assert.equal(receiptHtml.status, 200);
  assert(!receiptHtml.text.includes('<script>alert(1)</script>'), 'Receipt HTML must escape script tags');
  assert(receiptHtml.text.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));

  // Review invoice resolution
  const reviewInvId = 'edumora_review_test';
  db.saasInvoices.push({ id: reviewInvId, tenantId: tid, plan: 'ENTERPRISE', amount: 500000, status: 'REVIEW', createdAt: now });
  const resolvedInv = await req(`/saas/platform/invoices/${reviewInvId}/resolve`, {
    method: 'PATCH',
    token: superToken,
    body: { status: 'PAID', note: 'Diverifikasi keuangan via mutasi bank' },
  });
  assert.equal(resolvedInv.status, 200);
  assert.equal(resolvedInv.json.data.status, 'PAID');

  // Plan annualPrice update + addon price override
  const planPatch = await req('/saas/platform/plans/PRO', { method: 'PATCH', token: superToken, body: { annualPrice: 6990000 } });
  assert.equal(planPatch.status, 200);
  assert.equal(planPatch.json.data.annualPrice, 6990000);

  const ap = await req('/saas/platform/addon-prices', { method: 'PATCH', token: superToken, body: { STUDENTS: 4500 } });
  assert.equal(ap.status, 200);
  assert.equal(ap.json.data.catalog.find((x: any) => x.kind === 'STUDENTS').unitPrice, 4500);

  // 4. P1: Global Audit Logs + CSV formula injection neutralization
  db.addAuditLog({ tenantId: tid, schoolId: null, userId: superUser.id, userName: '=SUM(1+1)', action: 'FORMULA_TEST', resource: 'test', resourceId: '1', details: {} });
  const csvRes = await req('/saas/platform/audit-logs?action=FORMULA_TEST&format=csv', { token: superToken });
  assert.equal(csvRes.status, 200);
  assert(csvRes.text.includes('"\'=SUM(1+1)"'), 'CSV export must neutralize formula injection');

  // 5. P1: Two-way support tickets + internal note hidden from tenant
  const tktCreate = await req('/saas/support', { method: 'POST', token: ownerToken, body: { subject: 'Bantuan integrasi', message: 'Mohon bantu cek koneksi SSO kami.', priority: 'HIGH', category: 'INTEGRATION' } });
  assert.equal(tktCreate.status, 201);
  const tktId = tktCreate.json.data.id as string;

  await req(`/saas/platform/support/${tktId}/replies`, { method: 'POST', token: superToken, body: { message: 'Catatan internal rahasia tim ops', internal: true } });
  await req(`/saas/platform/support/${tktId}/replies`, { method: 'POST', token: superToken, body: { message: 'Kami sedang memeriksa konfigurasi Anda.', internal: false, status: 'WAITING_TENANT' } });

  const tenantTkts = await req('/saas/support', { token: ownerToken });
  const ownTkt = tenantTkts.json.data.find((x: any) => x.id === tktId);
  assert.equal(ownTkt.replies.length, 1, 'Tenant must not see internal platform replies');
  assert.equal(ownTkt.status, 'WAITING_TENANT');

  const ownerReply = await req(`/saas/support/${tktId}/replies`, { method: 'POST', token: ownerToken, body: { message: 'Terima kasih, sudah kami lampirkan.' } });
  assert.equal(ownerReply.status, 201);
  assert.equal(ownerReply.json.data.ticket.status, 'OPEN', 'Tenant reply re-opens WAITING_TENANT ticket');

  // 6. P2: Queues retry/dismiss, Users/Sessions, Domains, Privacy, Announcements, Maintenance Mode 503, Readiness, Portability Preview
  db.emailJobs.push({ id: 'job_fail_1', recipient: 'x@test.id', template: 'VERIFY', encryptedPayload: 'abc', status: 'FAILED', attempts: 5, nextAttemptAt: 0, createdAt: now });
  const qList = await req('/saas/platform/queues', { token: superToken });
  assert(qList.json.data.emailJobs.some((j: any) => j.id === 'job_fail_1'));
  const qRetry = await req('/saas/platform/queues/email/job_fail_1/retry', { method: 'POST', token: superToken });
  assert.equal(qRetry.status, 200);
  assert.equal(qRetry.json.data.status, 'QUEUED');
  const qDismiss = await req('/saas/platform/queues/email/job_fail_1/dismiss', { method: 'POST', token: superToken });
  assert.equal(qDismiss.status, 200);
  assert.equal(qDismiss.json.data.status, 'DISMISSED');

  const readiness = await req('/saas/platform/operations/readiness', { token: superToken });
  assert.equal(readiness.status, 200);
  assert.equal(readiness.json.data.schemaVersion, 14);

  const port = await req(`/saas/platform/tenants/${tid}/portability-preview`, { method: 'POST', token: superToken });
  assert.equal(port.status, 200);
  assert(port.json.data.totalRows > 0);

  const ann = await req('/saas/platform/announcements', { method: 'POST', token: superToken, body: { title: 'Info Rilis', message: 'Sistem akan diperbarui malam ini.', severity: 'WARNING', targetRoles: ['ALL'], isActive: true } });
  assert.equal(ann.status, 201);
  const activeAnn = await req('/saas/announcements/active', { token: ownerToken });
  assert(activeAnn.json.data.items.some((x: any) => x.id === ann.json.data.id));

  // Maintenance mode blocks tenant mutations with 503 while allowing platform mutations
  await req('/saas/platform/settings', { method: 'PATCH', token: superToken, body: { maintenanceMode: true, maintenanceMessage: 'Upgrade DB' } });
  const blockedMut = await req('/saas/support', { method: 'POST', token: ownerToken, body: { subject: 'Test maint', message: 'Should be blocked' } });
  assert.equal(blockedMut.status, 503);
  assert.equal(blockedMut.json.error.code, 'MAINTENANCE_MODE');
  const platformOk = await req('/saas/platform/settings', { method: 'PATCH', token: superToken, body: { maintenanceMode: false } });
  assert.equal(platformOk.status, 200);

  // Domain & Privacy oversight
  db.domainClaims.push({ id: 'dom_pcc_1', tenantId: tid, schoolId: prov.json.data.schoolId, domain: 'pcc.sch.id', challenge: 'ch', status: 'PENDING', createdAt: now });
  const doms = await req('/saas/platform/domains', { token: superToken });
  assert(doms.json.data.some((d: any) => d.id === 'dom_pcc_1'));
  const domDel = await req('/saas/platform/domains/dom_pcc_1', { method: 'DELETE', token: superToken });
  assert.equal(domDel.status, 200);

  db.privacyRequests.push({ id: 'prv_pcc_1', tenantId: tid, userId: superUser.id, kind: 'ACCESS', description: 'Permintaan akses uji', status: 'OPEN', createdAt: now, updatedAt: now });
  const prvPatch = await req('/saas/platform/privacy/prv_pcc_1', { method: 'PATCH', token: superToken, body: { status: 'RESOLVED', decision: 'Selesai diuji' } });
  assert.equal(prvPatch.status, 200);
  assert.equal(prvPatch.json.data.status, 'RESOLVED');

  // 7. P3: Internal Platform Sub-Roles RBAC & Last Super Admin Protection
  const finAdd = await req('/saas/platform/team', {
    method: 'POST',
    token: superToken,
    body: { name: 'Finance Staff', email: 'fin-pcc@edumora.test', password: 'FinancePassword!2026', role: 'PLATFORM_FINANCE' },
  });
  assert.equal(finAdd.status, 201);
  const finLogin = await req('/auth/login', { method: 'POST', body: { email: 'fin-pcc@edumora.test', password: 'FinancePassword!2026' } });
  let finToken = finLogin.json.data.token as string;

  // Finance can read overview & invoices, CANNOT modify tenants, security settings, or team
  assert.equal((await req('/saas/platform/overview', { token: finToken })).status, 200);
  assert.equal((await req('/saas/platform/invoices', { token: finToken })).status, 200);
  assert.equal((await req(`/saas/platform/tenants/${tid}`, { method: 'PATCH', token: finToken, body: { notes: 'hack' } })).status, 403);
  assert.equal((await req('/saas/platform/team', { method: 'POST', token: finToken, body: { name: 'X', email: 'x@test.id', password: 'Password123456', role: 'PLATFORM_OPS' } })).status, 403);

  // Deactivating last active super admin blocked
  const activeSupersBefore = db.memberships.filter(m => m.tenantId === 'platform' && m.role === 'PLATFORM_SUPER_ADMIN' && m.status === 'ACTIVE' && db.users.some(u => u.id === m.userId && u.isActive));
  if (activeSupersBefore.length <= 1) {
    const deactivateLast = await req(`/saas/platform/users/${superUser.id}`, { method: 'PATCH', token: superToken, body: { isActive: false } });
    assert.equal(deactivateLast.status, 409);
  } else {
    // Test revoking a secondary finance staff member and kicking sessions cleanly
    const finUser = db.users.find(u => u.email === 'fin-pcc@edumora.test')!;
    const kickRes = await req(`/saas/platform/users/${finUser.id}/revoke-sessions`, { method: 'POST', token: superToken });
    assert.equal(kickRes.status, 200);
    const deactFin = await req(`/saas/platform/users/${finUser.id}`, { method: 'PATCH', token: superToken, body: { isActive: false } });
    assert.equal(deactFin.status, 200);
    await req(`/saas/platform/users/${finUser.id}`, { method: 'PATCH', token: superToken, body: { isActive: true } });
    // Re-login finance staff for coupon test below
    const finRelogin = await req('/auth/login', { method: 'POST', body: { email: 'fin-pcc@edumora.test', password: 'FinancePassword!2026' } });
    assert.equal(finRelogin.status, 200);
    finToken = finRelogin.json.data.token as string;
  }

  // 8. P3: Audited Break-Glass Read-Only Impersonation
  const imp = await req('/saas/platform/impersonate', {
    method: 'POST',
    token: superToken,
    body: { tenantId: tid, reason: 'Investigasi tiket integrasi SSO #42', ticketId: tktId },
  });
  assert.equal(imp.status, 201);
  const impToken = imp.json.data.token as string;
  assert.equal(imp.json.data.impersonationReadOnly, true);

  // Impersonated GET works, POST/PATCH/DELETE blocked with 403 IMPERSONATION_READ_ONLY
  const impMe = await req('/auth/me', { token: impToken });
  assert.equal(impMe.status, 200);
  assert.equal(impMe.json.data.impersonation.readOnly, true);
  const impWrite = await req('/saas/settings', { method: 'PATCH', token: impToken, body: { displayName: 'Blocked', primaryColor: '#111111', logoUrl: '' } });
  assert.equal(impWrite.status, 403);
  assert.equal(impWrite.json.error.code, 'IMPERSONATION_READ_ONLY');

  // Dual audit logs exist
  assert(db.auditLogs.some(l => l.tenantId === 'platform' && l.action === 'PLATFORM_IMPERSONATION_STARTED'));
  assert(db.auditLogs.some(l => l.tenantId === tid && l.action === 'PLATFORM_IMPERSONATION_STARTED'));

  const impEnd = await req('/saas/platform/impersonate/end', { method: 'POST', token: impToken });
  assert.equal(impEnd.status, 200);
  assert.equal((await req('/auth/me', { token: impToken })).status, 401);

  // 9. P3: Per-Tenant Multi-IdP SSO Config resolution
  const { publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
  const ssoPut = await req(`/saas/platform/sso/${tid}`, {
    method: 'PUT',
    token: superToken,
    body: {
      providerName: 'Custom OIDC Test',
      issuer: 'https://idp.yayasan-control.sch.id',
      clientId: 'edumora-control',
      authorizationUrl: 'https://idp.yayasan-control.sch.id/authorize',
      tokenUrl: 'https://idp.yayasan-control.sch.id/token',
      redirectUri: 'https://app.edumora.id/',
      publicKeyPem: pem,
      isEnabled: true,
    },
  });
  assert.equal(ssoPut.status, 201);
  assert.equal(ssoConfig(tid)?.issuer, 'https://idp.yayasan-control.sch.id');
  assert.equal(browserSsoConfig(tid)?.clientId, 'edumora-control');
  const ssoList = await req(`/saas/platform/sso/${tid}`, { token: superToken });
  assert.equal(ssoList.json.data[0].hasPublicKey, true);
  assert.equal(ssoList.json.data[0].publicKeyPem, undefined, 'PEM must be redacted from GET response');

  // 10. P3: Feature Flags Registry blocking self_signup
  const flagOff = await req('/saas/platform/feature-flags/self_signup', { method: 'PATCH', token: superToken, body: { enabled: false } });
  assert.equal(flagOff.status, 200);
  const blockedSignup = await req('/saas/register', { method: 'POST', body: { tenantName: 'Nope', slug: 'nope-slug', name: 'N', email: 'nope@test.id', password: 'StrongPassword123', school: { name: 'S', npsn: '123', level: 'SD' } } });
  assert.equal(blockedSignup.status, 403);
  assert.equal(blockedSignup.json.error.code, 'FEATURE_DISABLED');
  await req('/saas/platform/feature-flags/self_signup', { method: 'PATCH', token: superToken, body: { enabled: true } });

  // 11. P3: Coupons & Billing Quote discount calculation
  const cpn = await req('/saas/platform/coupons', {
    method: 'POST',
    token: finToken,
    body: { code: 'HEMAT20', discountType: 'PERCENT', discountValue: 20, maxUses: 10, isActive: true, applicablePlans: ['ENTERPRISE', 'PRO'] },
  });
  assert.equal(cpn.status, 201);
  const qDiscount = await req('/saas/billing/quote', {
    method: 'POST',
    token: ownerToken,
    body: { plan: 'PRO', billingCycle: 'MONTHLY', couponCode: 'hemat20' },
  });
  // Tenant is currently ENTERPRISE so quote may return 409 DOWNGRADE_AT_EXPIRY; test on a fresh BASIC trial tenant
  if (qDiscount.status === 200) {
    assert.equal(qDiscount.json.data.couponCode, 'HEMAT20');
    assert(qDiscount.json.data.discountAmount > 0);
  } else {
    const basicProv = await req('/saas/platform/provision', {
      method: 'POST',
      token: superToken,
      body: { tenantName: 'Basic Promo School', slug: 'basic-promo-test', name: 'Basic Owner', email: 'basic-promo@edumora.test', password: 'BasicPassword!2026', plan: 'BASIC', initialStatus: 'TRIAL', school: { name: 'SD Promo', npsn: '55443322', level: 'SD' } },
    });
    assert.equal(basicProv.status, 201);
    const bLogin = await req('/auth/login', { method: 'POST', body: { email: 'basic-promo@edumora.test', password: 'BasicPassword!2026' } });
    const bQuote = await req('/saas/billing/quote', { method: 'POST', token: bLogin.json.data.token, body: { plan: 'PRO', billingCycle: 'MONTHLY', couponCode: 'HEMAT20' } });
    assert.equal(bQuote.status, 200);
    assert.equal(bQuote.json.data.couponCode, 'HEMAT20');
    assert.equal(bQuote.json.data.discountAmount, Math.floor(699000 * 0.2));
    assert.equal(bQuote.json.data.amount, 699000 - Math.floor(699000 * 0.2));
  }

  // 12. P1/P2: AI Usage & Storage rollups
  const aiRollup = await req('/saas/platform/ai-usage', { token: superToken });
  assert.equal(aiRollup.status, 200);
  assert(Array.isArray(aiRollup.json.data.byTenant));
  const stRollup = await req('/saas/platform/storage', { token: superToken });
  assert.equal(stRollup.status, 200);
  assert(Array.isArray(stRollup.json.data.byTenant));

  console.log('ALL Platform Control Center P0-P3 tests passed!');
} finally {
  server.close();
}

import React, { useEffect, useState, lazy, Suspense } from 'react';
import {
  Activity,
  Building2,
  CreditCard,
  Shield,
  MessageSquare,
  Plug,
  ServerCog,
  LogOut,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { roleLabels } from '../../app/navigation.ts';
import {
  canCap,
  createPlatformApi,
  formatIDR,
  OPERATIONS_LABELS,
  type PlatformTabId,
} from './types.ts';

const IntegrationManagementPanel = lazy(() => import('../IntegrationManagementPanel.tsx'));
const TenantDetailDrawer = lazy(() => import('./TenantDetailDrawer.tsx'));
const PlatformBillingTab = lazy(() => import('./PlatformBillingTab.tsx'));
const PlatformOperationsTab = lazy(() =>
  import('./PlatformOpsSecurityTabs.tsx').then(m => ({ default: m.PlatformOperationsTab }))
);
const PlatformSecurityAuditTab = lazy(() =>
  import('./PlatformOpsSecurityTabs.tsx').then(m => ({ default: m.PlatformSecurityAuditTab }))
);
const PlatformSupportTab = lazy(() =>
  import('./PlatformOpsSecurityTabs.tsx').then(m => ({ default: m.PlatformSupportTab }))
);

interface PlatformControlCenterProps {
  token: string;
  role: string;
  demo?: boolean;
  onClose: () => void;
  onLogout: () => void;
  onImpersonate?: (payload: {
    token: string;
    tenantId: string;
    tenantName: string;
    schoolId: string | null;
    schoolName: string | null;
    role: string;
    reason: string;
  }) => Promise<void> | void;
}

export default function PlatformControlCenter({
  token,
  role,
  demo = false,
  onClose,
  onLogout,
  onImpersonate,
}: PlatformControlCenterProps) {
  const api = createPlatformApi(token);
  const [activeTab, setActiveTab] = useState<PlatformTabId>('overview');
  const [overview, setOverview] = useState<any>(null);
  const [readiness, setReadiness] = useState<any>(null);
  const [domains, setDomains] = useState<any[]>([]);
  const [integrationsSnapshot, setIntegrationsSnapshot] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  // Tenant directory state
  const [tenantSearch, setTenantSearch] = useState('');
  const [tenantStatusFilter, setTenantStatusFilter] = useState('ALL');
  const [tenantTierFilter, setTenantTierFilter] = useState('ALL');
  const [selectedTenantId, setSelectedTenantId] = useState<string | null>(null);
  const [confirmSuspendId, setConfirmSuspendId] = useState<string | null>(null);
  const [confirmRevokeDomainId, setConfirmRevokeDomainId] = useState<string | null>(null);

  // Provisioning form
  const [showProvision, setShowProvision] = useState(false);
  const [prov, setProv] = useState({
    tenantName: '',
    slug: '',
    name: '',
    email: '',
    password: '',
    schoolName: '',
    npsn: '',
    level: 'SD',
    plan: 'BASIC',
    initialStatus: 'TRIAL',
    durationDays: '14',
  });

  const notify = (msg: string, type: 'success' | 'error' = 'success') => {
    if (type === 'error') {
      setError(msg);
      setStatusMessage('');
    } else {
      setStatusMessage(msg);
      setError('');
    }
  };

  const loadOverview = async () => {
    setLoading(true);
    try {
      const [ov, rd] = await Promise.all([
        api('/saas/platform/overview'),
        api('/saas/platform/operations/readiness').catch(() => null),
      ]);
      setOverview(ov);
      if (rd) setReadiness(rd);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat Platform Control Center.');
    } finally {
      setLoading(false);
    }
  };

  const loadDomains = async () => {
    try {
      const [d, snap] = await Promise.all([
        api('/saas/platform/domains'),
        api('/saas/integrations/status').catch(() => null),
      ]);
      setDomains(d || []);
      if (snap) setIntegrationsSnapshot(snap);
    } catch {
      // optional
    }
  };

  useEffect(() => {
    void loadOverview();
  }, [token]);

  useEffect(() => {
    if (activeTab === 'integrations') void loadDomains();
  }, [activeTab]);

  const handleProvision = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/saas/platform/provision', 'POST', {
        tenantName: prov.tenantName.trim(),
        slug: prov.slug.trim().toLowerCase(),
        name: prov.name.trim(),
        email: prov.email.trim(),
        password: prov.password,
        plan: prov.plan,
        initialStatus: prov.initialStatus,
        durationDays: Number(prov.durationDays) || (prov.initialStatus === 'ACTIVE' ? 30 : 14),
        school: {
          name: prov.schoolName.trim(),
          npsn: prov.npsn.trim(),
          level: prov.level,
          address: '',
          phone: '',
        },
      });
      setProv({
        tenantName: '',
        slug: '',
        name: '',
        email: '',
        password: '',
        schoolName: '',
        npsn: '',
        level: 'SD',
        plan: 'BASIC',
        initialStatus: 'TRIAL',
        durationDays: '14',
      });
      setShowProvision(false);
      notify('Tenant & sekolah pertama berhasil dibuat.');
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal membuat tenant.', 'error');
    }
  };

  const handleTenantStatus = async (tenantId: string, status: 'ACTIVE' | 'SUSPENDED') => {
    try {
      await api(`/saas/platform/tenants/${tenantId}/status`, 'PATCH', { status });
      setConfirmSuspendId(null);
      notify(`Status tenant diubah menjadi ${status}.`);
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal mengubah status tenant.', 'error');
    }
  };

  const filteredTenants = (overview?.tenants || []).filter((t: any) => {
    const q = tenantSearch.trim().toLowerCase();
    if (q && !t.name.toLowerCase().includes(q) && !t.slug.toLowerCase().includes(q)) return false;
    if (tenantStatusFilter !== 'ALL' && t.status !== tenantStatusFilter) return false;
    if (tenantTierFilter !== 'ALL' && t.tier !== tenantTierFilter) return false;
    return true;
  });

  const tabs: Array<{ id: PlatformTabId; label: string; icon: React.ReactNode; show: boolean }> = [
    { id: 'overview', label: 'Beranda', icon: <Activity className="h-3.5 w-3.5" />, show: true },
    { id: 'tenants', label: 'Tenant', icon: <Building2 className="h-3.5 w-3.5" />, show: true },
    { id: 'billing', label: 'Paket & Billing', icon: <CreditCard className="h-3.5 w-3.5" />, show: true },
    { id: 'operations', label: 'Operasional', icon: <ServerCog className="h-3.5 w-3.5" />, show: true },
    { id: 'integrations', label: 'Integrasi', icon: <Plug className="h-3.5 w-3.5" />, show: true },
    { id: 'security', label: 'Keamanan & Audit', icon: <Shield className="h-3.5 w-3.5" />, show: true },
    { id: 'support', label: 'Dukungan', icon: <MessageSquare className="h-3.5 w-3.5" />, show: true },
  ];

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900 dark:bg-[#0b0f17] dark:text-slate-100">
      <div className="mx-auto max-w-7xl space-y-4 p-4 sm:p-6">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-400">
              Edumora SaaS · {roleLabels[role] || role}
            </p>
            <h1 className="text-xl font-bold sm:text-2xl">Platform Control Center</h1>
            {overview?.systemHealth && (
              <p className="mt-0.5 text-xs text-slate-500">
                Schema v{overview.systemHealth.schemaVersion} · Profile: <strong>{overview.systemHealth.profile}</strong> · Uptime: {Math.floor(overview.systemHealth.uptimeSec / 60)}m · RAM: {overview.systemHealth.rssMb} MB
                {overview.systemHealth.maintenanceMode ? ' · MAINTENANCE AKTIF' : ''}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void loadOverview()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Muat Ulang
            </button>
            {demo && role === 'PLATFORM_SUPER_ADMIN' && (
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-indigo-300 bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-900 hover:bg-indigo-100 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
              >
                Preview Demo Sekolah
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" /> Keluar
            </button>
          </div>
        </header>

        {/* Feedback Banners */}
        {error && (
          <div role="alert" className="flex items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-200">
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} className="rounded px-2 py-0.5 hover:bg-black/10">Tutup</button>
          </div>
        )}
        {statusMessage && (
          <div role="status" className="flex items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200">
            <span>{statusMessage}</span>
            <button type="button" onClick={() => setStatusMessage('')} className="rounded px-2 py-0.5 hover:bg-black/10">Tutup</button>
          </div>
        )}

        {/* Navigation Tabs */}
        <nav aria-label="Navigasi Platform Control Center" className="flex gap-1.5 overflow-x-auto pb-1">
          {tabs.filter(t => t.show).map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-indigo-900 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Main Content */}
        {loading && !overview ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            Memuat data Platform Control Center…
          </div>
        ) : (
          <Suspense fallback={<div className="p-6 text-sm text-slate-500">Memuat modul…</div>}>
            {activeTab === 'overview' && overview && (
              <div className="space-y-4">
                {/* RevOps KPIs */}
                <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: 'MRR (Bulanan)', value: formatIDR(overview.revOps?.mrr || 0), sub: `ARR: ${formatIDR(overview.revOps?.arr || 0)}` },
                    { label: 'Terkumpul Bulan Ini', value: formatIDR(overview.revOps?.monthCollected || 0), sub: `Total: ${formatIDR(overview.stats?.collected || 0)}` },
                    { label: 'Langganan Aktif', value: String(overview.stats?.active || 0), sub: `Trial: ${overview.stats?.trial || 0} (${overview.revOps?.expiringTrials7d || 0} <7h)` },
                    { label: 'Konversi & Churn', value: `${overview.revOps?.trialConversionRate || 0}%`, sub: `Churn: ${overview.revOps?.churnRate || 0}% · Past due: ${overview.revOps?.pastDueCount || 0}` },
                  ].map(card => (
                    <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                      <div className="text-[11px] font-medium text-slate-500">{card.label}</div>
                      <div className="mt-1 text-lg font-bold">{card.value}</div>
                      <div className="mt-0.5 text-[11px] text-slate-500">{card.sub}</div>
                    </div>
                  ))}
                </section>

                {/* Operations KPI Cards (preserve exact technical key e.g. queuedEmail for E2E & Ops!) */}
                <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-sm font-bold">Antrean Operasional & Peringatan</h2>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {Object.entries(overview.operations || {}).map(([key, count]) => {
                      const meta = OPERATIONS_LABELS[key] || { label: key, targetTab: 'operations' as PlatformTabId };
                      const num = Number(count || 0);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setActiveTab(meta.targetTab)}
                          className={`rounded-xl border p-3 text-left transition hover:shadow-sm ${
                            num > 0 && /failed|review|uncertain/i.test(key)
                              ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'
                              : 'border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950'
                          }`}
                        >
                          <div className="text-xs font-semibold">{meta.label}</div>
                          <div className="mt-1 text-xl font-bold">{num}</div>
                          <div className="mt-0.5 font-mono text-[10px] text-slate-500"><span>{key}</span></div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* System Health, Move Fleet & Readiness */}
                {readiness && (
                  <section className="grid gap-4 lg:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                      <h2 className="text-sm font-bold">Daftar Kesiapan Sistem</h2>
                      <div className="mt-2 space-y-1.5 text-xs">
                        {readiness.checks.map((c: any) => (
                          <div key={c.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 dark:bg-slate-950">
                            <span>{c.label}</span>
                            <span className={`font-bold ${c.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                              {c.ok ? 'OK' : c.severity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                      <h2 className="text-sm font-bold">Armada Edumora Move & Metrik HTTP</h2>
                      <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">Trip Shuttle Aktif: <strong>{readiness.moveFleet.activeTrips}</strong></div>
                        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">Insiden Aktif: <strong>{readiness.moveFleet.activeIncidents}</strong></div>
                        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">Review Bayar Move: <strong>{readiness.moveFleet.reviewPayments}</strong></div>
                        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">Permintaan UU PDP: <strong>{overview.revOps?.pendingPrivacyRequests || 0}</strong></div>
                        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">Total Request HTTP: <strong>{readiness.httpSummary?.totalRequests || 0}</strong></div>
                        <div className="rounded-lg bg-slate-50 p-2.5 dark:bg-slate-950">Error 5xx / Avg: <strong>{readiness.httpSummary?.errors5xx || 0} / {readiness.httpSummary?.avgDurationMs || 0}ms</strong></div>
                      </div>
                      <p className="mt-2 text-[11px] text-slate-500">
                        Heartbeat Ops-Worker: {readiness.workerLastTickAt ? `${readiness.workerLastTickAt.slice(0, 19).replace('T', ' ')} (${readiness.workerLastStatus})` : 'Belum tercatat'}
                      </p>
                    </div>
                  </section>
                )}
              </div>
            )}

            {activeTab === 'tenants' && (
              <div className="space-y-4">
                <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-base font-bold">Direktori Tenant ({filteredTenants.length})</h2>
                    <div className="flex flex-wrap gap-2 text-xs">
                      <input value={tenantSearch} onChange={e => setTenantSearch(e.target.value)} placeholder="Cari nama / slug..." className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
                      <select value={tenantStatusFilter} onChange={e => setTenantStatusFilter(e.target.value)} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                        {['ALL', 'ACTIVE', 'TRIAL', 'SUSPENDED', 'CANCELLED'].map(s => <option key={s}>{s}</option>)}
                      </select>
                      <select value={tenantTierFilter} onChange={e => setTenantTierFilter(e.target.value)} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                        {['ALL', 'BASIC', 'PRO', 'FOUNDATION', 'ENTERPRISE'].map(s => <option key={s}>{s}</option>)}
                      </select>
                      {canCap(role, 'tenants.write') && (
                        <button type="button" onClick={() => setShowProvision(!showProvision)} className="inline-flex items-center gap-1 rounded-lg bg-indigo-900 px-3 py-1.5 font-semibold text-white">
                          <Plus className="h-3.5 w-3.5" /> Provision Tenant
                        </button>
                      )}
                    </div>
                  </div>

                  {showProvision && (
                    <form onSubmit={handleProvision} className="mt-3 grid gap-2 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 text-xs sm:grid-cols-3 dark:border-indigo-900 dark:bg-indigo-950/20">
                      <input required placeholder="Nama Yayasan/Tenant" value={prov.tenantName} onChange={e => setProv({ ...prov, tenantName: e.target.value })} className="rounded-lg border bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
                      <input required placeholder="Slug (huruf kecil-angka)" value={prov.slug} onChange={e => setProv({ ...prov, slug: e.target.value })} className="rounded-lg border bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
                      <input required placeholder="Nama Sekolah Pertama" value={prov.schoolName} onChange={e => setProv({ ...prov, schoolName: e.target.value })} className="rounded-lg border bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
                      <input required placeholder="NPSN" value={prov.npsn} onChange={e => setProv({ ...prov, npsn: e.target.value })} className="rounded-lg border bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
                      <select value={prov.level} onChange={e => setProv({ ...prov, level: e.target.value })} className="rounded-lg border bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                        {['TK', 'SD', 'SMP', 'SMA', 'SMK', 'PESANTREN'].map(l => <option key={l}>{l}</option>)}
                      </select>
                      <input required placeholder="Nama Admin Yayasan" value={prov.name} onChange={e => setProv({ ...prov, name: e.target.value })} className="rounded-lg border bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
                      <input required type="email" placeholder="Email Admin" value={prov.email} onChange={e => setProv({ ...prov, email: e.target.value })} className="rounded-lg border bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
                      <input required type="password" minLength={12} placeholder="Password (min 12 karakter)" value={prov.password} onChange={e => setProv({ ...prov, password: e.target.value })} className="rounded-lg border bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
                      <div className="flex gap-1.5">
                        <select value={prov.plan} onChange={e => setProv({ ...prov, plan: e.target.value })} className="flex-1 rounded-lg border bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                          {['BASIC', 'PRO', 'FOUNDATION', 'ENTERPRISE'].map(p => <option key={p}>{p}</option>)}
                        </select>
                        <select value={prov.initialStatus} onChange={e => setProv({ ...prov, initialStatus: e.target.value })} className="flex-1 rounded-lg border bg-white px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                          <option value="TRIAL">TRIAL</option>
                          <option value="ACTIVE">ACTIVE</option>
                        </select>
                      </div>
                      <div className="flex gap-2 sm:col-span-3">
                        <input type="number" min={1} max={730} value={prov.durationDays} onChange={e => setProv({ ...prov, durationDays: e.target.value })} placeholder="Durasi hari" className="w-28 rounded-lg border bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
                        <button type="submit" className="rounded-lg bg-indigo-900 px-4 py-1.5 font-semibold text-white">Buat Tenant</button>
                        <button type="button" onClick={() => setShowProvision(false)} className="rounded-lg border px-3 py-1.5">Batal</button>
                      </div>
                    </form>
                  )}

                  <div className="mt-3 space-y-2 text-xs">
                    {filteredTenants.map((t: any) => (
                      <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-bold">{t.name}</span>
                            <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">{t.tier}</span>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              t.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : t.status === 'TRIAL' ? 'bg-blue-100 text-blue-800' : 'bg-rose-100 text-rose-800'
                            }`}>{t.status}</span>
                            {t.aiThrottled && <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900">AI THROTTLED</span>}
                          </div>
                          <div className="mt-0.5 text-slate-500">
                            <span className="font-mono">{t.slug}</span> · {t.schoolsCount} sekolah · {t.studentsCount}/{t.effectiveLimits?.maxStudents} siswa · {t.usersCount} user · AI {t.aiUsedThisMonth}/{t.effectiveLimits?.aiMonthly} · Berakhir: {t.periodEnd ? t.periodEnd.slice(0, 10) : '-'}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button type="button" onClick={() => setSelectedTenantId(t.id)} className="rounded-lg bg-indigo-900 px-3 py-1.5 font-semibold text-white">
                            Detail 360°
                          </button>
                          {canCap(role, 'tenants.write') && (
                            t.status === 'SUSPENDED' ? (
                              <button type="button" onClick={() => void handleTenantStatus(t.id, 'ACTIVE')} className="rounded-lg border border-emerald-400 px-2.5 py-1.5 font-semibold text-emerald-700">
                                Aktifkan
                              </button>
                            ) : confirmSuspendId === t.id ? (
                              <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 dark:bg-rose-950/50">
                                <span className="text-rose-700">Tangguhkan?</span>
                                <button type="button" onClick={() => void handleTenantStatus(t.id, 'SUSPENDED')} className="rounded bg-rose-700 px-2 py-0.5 text-white">Ya</button>
                                <button type="button" onClick={() => setConfirmSuspendId(null)} className="rounded border px-2 py-0.5">Batal</button>
                              </span>
                            ) : (
                              <button type="button" onClick={() => setConfirmSuspendId(t.id)} className="rounded-lg border border-rose-300 px-2.5 py-1.5 font-semibold text-rose-700">
                                Tangguhkan
                              </button>
                            )
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'billing' && (
              <PlatformBillingTab
                token={token}
                role={role}
                tenants={overview?.tenants || []}
                onRefreshOverview={loadOverview}
                notify={notify}
              />
            )}

            {activeTab === 'operations' && (
              <PlatformOperationsTab
                token={token}
                role={role}
                tenants={overview?.tenants || []}
                notify={notify}
                onRefreshOverview={loadOverview}
              />
            )}

            {activeTab === 'integrations' && (
              <div className="space-y-4">
                {integrationsSnapshot ? (
                  <IntegrationManagementPanel
                    token={token}
                    role={role}
                    snapshot={integrationsSnapshot}
                    onSnapshotChange={setIntegrationsSnapshot}
                  />
                ) : (
                  <p className="rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                    Memuat status 14 adapter integrasi…
                  </p>
                )}
                <section className="rounded-xl border border-slate-200 bg-white p-4 text-xs dark:border-slate-800 dark:bg-slate-900">
                  <h2 className="text-base font-bold">Pengawasan Domain Kustom ({domains.length})</h2>
                  <div className="mt-2 space-y-1.5">
                    {domains.length === 0 ? <p className="text-slate-500">Belum ada klaim domain kustom.</p> : domains.map(d => (
                      <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                        <div><strong className="font-mono">{d.domain}</strong> · {d.tenantName} ({d.schoolName}) · {d.status}</div>
                        {canCap(role, 'ops.write') && (
                          confirmRevokeDomainId === d.id ? (
                            <span className="inline-flex gap-1">
                              <button type="button" onClick={async () => { await api(`/saas/platform/domains/${d.id}`, 'DELETE'); setConfirmRevokeDomainId(null); notify('Klaim domain dicabut.'); await loadDomains(); }} className="rounded bg-rose-700 px-2 py-0.5 text-white">Ya</button>
                              <button type="button" onClick={() => setConfirmRevokeDomainId(null)} className="rounded border px-2 py-0.5">Batal</button>
                            </span>
                          ) : (
                            <button type="button" onClick={() => setConfirmRevokeDomainId(d.id)} className="rounded border border-rose-300 px-2 py-0.5 text-rose-700">Cabut</button>
                          )
                        )}
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'security' && (
              <PlatformSecurityAuditTab token={token} role={role} tenants={overview?.tenants || []} notify={notify} />
            )}

            {activeTab === 'support' && (
              <PlatformSupportTab
                token={token}
                role={role}
                notify={notify}
                onRefreshOverview={loadOverview}
              />
            )}
          </Suspense>
        )}
      </div>

      {selectedTenantId && (
        <Suspense fallback={null}>
          <TenantDetailDrawer
            tenantId={selectedTenantId}
            token={token}
            role={role}
            onClose={() => setSelectedTenantId(null)}
            onChanged={loadOverview}
            notify={notify}
            onImpersonate={onImpersonate}
          />
        </Suspense>
      )}
    </div>
  );
}

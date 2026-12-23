import React, { useEffect, useMemo, useRef, useState, lazy, Suspense } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Bell,
  Building2,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Globe,
  GraduationCap,
  Home,
  LogOut,
  Menu,
  MessageSquare,
  Plug,
  Plus,
  RefreshCw,
  Search,
  ServerCog,
  Settings,
  Shield,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { roleLabels } from '../../app/navigation.ts';
import {
  canCap,
  createPlatformApi,
  formatIDR,
  OPERATIONS_LABELS,
  type PlatformTabId,
} from './types.ts';
import {
  cardCls,
  EdumoraMark,
  fieldCls,
  formatShortDate,
  initialsOf,
  primaryBtnCls,
  SchoolCardThumb,
  secondaryBtnCls,
} from '../yayasan/YayasanVisuals.tsx';

const IntegrationManagementPanel = lazy(() => import('../IntegrationManagementPanel.tsx'));
const TenantDetailDrawer = lazy(() => import('./TenantDetailDrawer.tsx'));
const PlatformBillingTab = lazy(() => import('./PlatformBillingTab.tsx'));
const PlatformSettingsTab = lazy(() => import('./PlatformSettingsTab.tsx'));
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
  userName?: string;
  userEmail?: string;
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

function PlatformHeroMonitorArt({ className = 'w-28 h-24 sm:w-36 sm:h-28' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 124" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="platScreen" x1="34" y1="22" x2="146" y2="88" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#EEF2FF" />
        </linearGradient>
        <linearGradient id="platFrame" x1="28" y1="16" x2="152" y2="96" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6D3BE8" />
          <stop offset="1" stopColor="#4338CA" />
        </linearGradient>
      </defs>
      {/* Ambient ground shadow */}
      <ellipse cx="90" cy="112" rx="64" ry="8" fill="#4338CA" fillOpacity="0.16" />
      {/* Monitor body */}
      <rect x="30" y="16" width="120" height="78" rx="12" fill="url(#platFrame)" />
      <rect x="37" y="23" width="106" height="62" rx="7" fill="url(#platScreen)" />
      {/* Top chrome dots */}
      <circle cx="46" cy="30" r="2.2" fill="#818CF8" />
      <circle cx="53" cy="30" r="2.2" fill="#A78BFA" />
      <circle cx="60" cy="30" r="2.2" fill="#34D399" />
      {/* Dashboard bars */}
      <rect x="46" y="61" width="12" height="17" rx="3" fill="#C4B5FD" />
      <rect x="63" y="51" width="12" height="27" rx="3" fill="#8B5CF6" />
      <rect x="80" y="42" width="12" height="36" rx="3" fill="#5B2ED6" />
      <rect x="97" y="54" width="12" height="24" rx="3" fill="#38BDF8" />
      <rect x="114" y="38" width="18" height="40" rx="4" fill="#EDE9FE" stroke="#C4B5FD" />
      <rect x="118" y="44" width="10" height="3.5" rx="1.5" fill="#5B2ED6" />
      <rect x="118" y="51" width="10" height="3.5" rx="1.5" fill="#10B981" />
      <rect x="118" y="58" width="8" height="3.5" rx="1.5" fill="#8B5CF6" />
      {/* Stand */}
      <path d="M78 94H102L106 106H74L78 94Z" fill="#6366F1" />
      <rect x="64" y="104" width="52" height="6" rx="3" fill="#4F46E5" />
      {/* Left accent plant */}
      <circle cx="24" cy="94" r="10" fill="#22C55E" />
      <circle cx="33" cy="99" r="7" fill="#4ADE80" />
      {/* Right accent badge */}
      <circle cx="156" cy="86" r="11" fill="#10B981" />
      <path d="M151.5 86L154.7 89.2L161 82.8" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const TENANT_STATUS_LABEL: Record<string, string> = {
  ACTIVE: 'Aktif',
  TRIAL: 'Trial',
  SUSPENDED: 'Ditangguhkan',
  CANCELLED: 'Dibatalkan',
};

const TIER_LABEL: Record<string, string> = {
  BASIC: 'Basic',
  PRO: 'Pro',
  FOUNDATION: 'Foundation',
  ENTERPRISE: 'Enterprise',
};

export default function PlatformControlCenter({
  token,
  role,
  demo = false,
  userName,
  userEmail,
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

  // Header popovers & mobile drawer (strictly separate UX!)
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [moreDrawerOpen, setMoreDrawerOpen] = useState(false);
  const integrationPanelRef = useRef<HTMLDivElement | null>(null);

  // Tenant directory state
  const [tenantSearch, setTenantSearch] = useState('');
  const [showTenantSearch, setShowTenantSearch] = useState(false);
  const [tenantStatusFilter, setTenantStatusFilter] = useState('ALL');
  const [tenantTierFilter, setTenantTierFilter] = useState('ALL');
  const [tenantPage, setTenantPage] = useState(1);
  const TENANTS_PER_PAGE = 10;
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

  // Close overlays on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
        setMoreDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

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
      notify(`Status tenant diubah menjadi ${TENANT_STATUS_LABEL[status] || status}.`);
      await loadOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal mengubah status tenant.', 'error');
    }
  };

  const allTenants: any[] = overview?.tenants || [];

  // Aggregate real KPI metrics from overview.tenants
  const agg = useMemo(() => {
    let schools = 0;
    let students = 0;
    let maxStudents = 0;
    let users = 0;
    let maxUsers = 0;
    let aiUsed = 0;
    let aiLimit = 0;
    for (const t of allTenants) {
      schools += Number(t.schoolsCount || 0);
      students += Number(t.studentsCount || 0);
      maxStudents += Number(t.effectiveLimits?.maxStudents || 0);
      users += Number(t.usersCount || 0);
      maxUsers += Number(t.effectiveLimits?.maxUsers || 0);
      aiUsed += Number(t.aiUsedThisMonth || 0);
      aiLimit += Number(t.effectiveLimits?.aiMonthly || 0);
    }
    const activeCount = allTenants.filter(t => t.status === 'ACTIVE').length;
    const trialCount = allTenants.filter(t => t.status === 'TRIAL').length;
    const inactiveCount = allTenants.filter(t => !['ACTIVE', 'TRIAL'].includes(t.status)).length;
    return {
      schools,
      students,
      maxStudents,
      users,
      maxUsers,
      aiUsed,
      aiLimit,
      activeCount,
      trialCount,
      inactiveCount,
    };
  }, [allTenants]);

  // Real actionable notifications derived from live platform telemetry
  const alertItems = useMemo(() => {
    const items: Array<{ id: string; title: string; detail: string; target: PlatformTabId; tone: 'amber' | 'rose' | 'indigo' }> = [];
    const ops = overview?.operations || {};
    if (overview?.systemHealth?.maintenanceMode) {
      items.push({
        id: 'maint',
        title: 'Maintenance Mode Aktif',
        detail: 'Mutasi tenant sedang ditahan sementara.',
        target: 'operations',
        tone: 'rose',
      });
    }
    if (Number(ops.failedEmail || 0) > 0 || Number(ops.failedNotifications || 0) > 0) {
      items.push({
        id: 'failed-q',
        title: `${Number(ops.failedEmail || 0) + Number(ops.failedNotifications || 0)} Antrean Gagal`,
        detail: 'Perlu retry atau dismiss di Inspektor Antrean.',
        target: 'operations',
        tone: 'rose',
      });
    }
    if (Number(ops.uncertainCheckout || 0) > 0 || Number(ops.paymentReview || 0) > 0) {
      items.push({
        id: 'billing-rev',
        title: `${Number(ops.uncertainCheckout || 0) + Number(ops.paymentReview || 0)} Tagihan Perlu Review`,
        detail: 'Periksa rekonsiliasi Midtrans atau settlement manual.',
        target: 'billing',
        tone: 'amber',
      });
    }
    if (Number(ops.openTickets || 0) > 0) {
      items.push({
        id: 'tickets',
        title: `${Number(ops.openTickets)} Tiket Dukungan Terbuka`,
        detail: 'Menunggu balasan tim platform.',
        target: 'support',
        tone: 'indigo',
      });
    }
    if (Number(overview?.revOps?.pendingPrivacyRequests || 0) > 0) {
      items.push({
        id: 'pdp',
        title: `${Number(overview.revOps.pendingPrivacyRequests)} Permintaan UU PDP`,
        detail: 'Membutuhkan tinjauan kepatuhan privasi.',
        target: 'security',
        tone: 'amber',
      });
    }
    if (Number(readiness?.moveFleet?.activeIncidents || 0) > 0) {
      items.push({
        id: 'fleet',
        title: `${Number(readiness.moveFleet.activeIncidents)} Insiden Armada Aktif`,
        detail: 'Pantau status armada Edumora Move.',
        target: 'operations',
        tone: 'rose',
      });
    }
    return items;
  }, [overview, readiness]);

  const filteredTenants = allTenants.filter((t: any) => {
    const q = tenantSearch.trim().toLowerCase();
    if (q && !t.name.toLowerCase().includes(q) && !t.slug.toLowerCase().includes(q)) return false;
    if (tenantStatusFilter === 'INACTIVE') {
      if (t.status === 'ACTIVE' || t.status === 'TRIAL') return false;
    } else if (tenantStatusFilter !== 'ALL' && t.status !== tenantStatusFilter) {
      return false;
    }
    if (tenantTierFilter !== 'ALL' && t.tier !== tenantTierFilter) return false;
    return true;
  });

  const tenantTotalPages = Math.max(1, Math.ceil(filteredTenants.length / TENANTS_PER_PAGE));
  const safeTenantPage = Math.min(tenantPage, tenantTotalPages);
  const pagedTenants = filteredTenants.slice(
    (safeTenantPage - 1) * TENANTS_PER_PAGE,
    safeTenantPage * TENANTS_PER_PAGE
  );

  useEffect(() => {
    setTenantPage(1);
  }, [tenantSearch, tenantStatusFilter, tenantTierFilter]);

  const navigateTo = (tab: PlatformTabId) => {
    setActiveTab(tab);
    setNotifOpen(false);
    setProfileOpen(false);
    setMoreDrawerOpen(false);
  };

  const navItems: Array<{ id: PlatformTabId; label: string; shortLabel: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Beranda', shortLabel: 'Beranda', icon: <Home className="h-4 w-4" /> },
    { id: 'tenants', label: 'Manajemen Tenant', shortLabel: 'Tenant', icon: <Building2 className="h-4 w-4" /> },
    { id: 'billing', label: 'Paket & Billing', shortLabel: 'Billing', icon: <CreditCard className="h-4 w-4" /> },
    { id: 'operations', label: 'Operasional Platform', shortLabel: 'Operasional', icon: <ServerCog className="h-4 w-4" /> },
    { id: 'integrations', label: 'Integrasi', shortLabel: 'Integrasi', icon: <Plug className="h-4 w-4" /> },
    { id: 'security', label: 'Keamanan & Audit', shortLabel: 'Keamanan', icon: <Shield className="h-4 w-4" /> },
    { id: 'support', label: 'Dukungan', shortLabel: 'Dukungan', icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'settings', label: 'Pengaturan Platform', shortLabel: 'Pengaturan', icon: <Settings className="h-4 w-4" /> },
  ];

  // Key integration summary cards for Screen 5
  const integrationSummaryCards = useMemo(() => {
    const adapters: any[] = integrationsSnapshot?.adapters || integrationsSnapshot?.items || [];
    const findBy = (rx: RegExp) =>
      adapters.find(
        (a: any) =>
          rx.test(String(a.id || a.code || a.key || '')) ||
          rx.test(String(a.name || a.label || ''))
      );
    const definitions = [
      { key: 'dapodik', title: 'Dapodik', desc: 'Sinkronisasi data siswa & sekolah', rx: /dapodik/i, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 dark:text-emerald-300' },
      { key: 'sso', title: 'SSO (Single Sign-On)', desc: 'Login terpadu untuk seluruh sekolah', rx: /sso|oidc|oauth|google/i, color: 'text-sky-600 bg-sky-50 dark:bg-sky-950/50 dark:text-sky-300' },
      { key: 'midtrans', title: 'Midtrans', desc: 'Pembayaran SPP, kantin, dan langganan', rx: /midtrans|payment/i, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-300' },
      { key: 's3', title: 'Penyimpanan S3', desc: 'Media, dokumen aman, dan backup', rx: /s3|storage|r2|minio/i, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/50 dark:text-blue-300' },
      { key: 'clamav', title: 'ClamAV', desc: 'Pemindaian keamanan file unggahan', rx: /clamav|antivirus|scan/i, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/50 dark:text-amber-300' },
      { key: 'email', title: 'Gateway Email', desc: 'Pengiriman notifikasi & email transaksional', rx: /email|smtp|resend|mail/i, color: 'text-violet-600 bg-violet-50 dark:bg-violet-950/50 dark:text-violet-300' },
      { key: 'webhook', title: 'Webhook & API', desc: 'Integrasi sistem pihak ketiga & alert', rx: /webhook|whatsapp|wa|push/i, color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/50 dark:text-cyan-300' },
    ];
    return definitions.map(def => {
      const match = findBy(def.rx);
      const ready = Boolean(match?.configured || match?.connected || match?.status === 'CONNECTED' || match?.status === 'ACTIVE' || match?.enabled);
      return {
        ...def,
        ready,
        statusText: match ? (ready ? 'Terhubung' : 'Perlu Setup') : 'Siap Dikonfigurasi',
      };
    });
  }, [integrationsSnapshot]);

  const pct = (used: number, max: number) => (max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0);
  const displayName = userName || roleLabels[role] || 'Super Admin Platform';
  const displayEmail = userEmail || 'superadmin@edumora.com';
  const isMoreActive = ['integrations', 'security', 'support', 'settings'].includes(activeTab);

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F4F3FB] text-slate-900 dark:bg-[#0B1120] dark:text-slate-100">
      {/* Compact Sticky Top Header (56px, mobile-first + desktop clean 3-zone) */}
      <header className="sticky top-0 z-30 border-b border-indigo-100/90 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0F1623]/95">
        <div className="mx-auto flex h-[56px] max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
          {/* Zone 1: Brand Lockup */}
          <button
            type="button"
            onClick={() => navigateTo('overview')}
            className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer"
          >
            <EdumoraMark className="h-8 w-8 shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="truncate text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                Edumora SaaS
              </div>
              <div className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {roleLabels[role] || 'Super Admin Platform'}
              </div>
            </div>
          </button>

          {/* Zone 2: Right Actions (Bell, Profile, Keluar - always reachable on 390px mobile!) */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => void loadOverview()}
              aria-label="Muat Ulang Data"
              title="Muat Ulang Data"
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-indigo-100 bg-white text-slate-600 transition hover:bg-indigo-50 sm:inline-flex dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                aria-label="Notifikasi Platform"
                aria-expanded={notifOpen}
                onClick={() => {
                  setNotifOpen(v => !v);
                  setProfileOpen(false);
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100 bg-white text-slate-700 transition hover:bg-indigo-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {alertItems.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white tabular-nums">
                    {alertItems.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div
                  role="dialog"
                  aria-label="Pusat Notifikasi Platform"
                  className="fixed inset-x-3 top-[62px] z-50 rounded-2xl border border-indigo-100 bg-white p-3.5 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-80 dark:border-slate-700 dark:bg-[#141C2B]"
                >
                  <div className="flex items-center justify-between border-b border-indigo-50 pb-2 dark:border-slate-800">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Notifikasi Platform ({alertItems.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      aria-label="Tutup notifikasi"
                      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                    {alertItems.length === 0 ? (
                      <div className="flex items-center gap-2 rounded-xl bg-emerald-50/70 p-3 text-xs text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>Semua layanan berjalan normal tanpa peringatan aktif.</span>
                      </div>
                    ) : (
                      alertItems.map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigateTo(item.target)}
                          className="flex w-full items-start justify-between gap-2 rounded-xl border border-indigo-50 bg-slate-50/70 p-2.5 text-left transition hover:bg-indigo-50/70 dark:border-slate-800 dark:bg-slate-900/70 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-slate-900 dark:text-white">
                              {item.title}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                              {item.detail}
                            </div>
                          </div>
                          <ChevronRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                        </button>
                      ))
                    )}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between border-t border-indigo-50 pt-2 text-[11px] dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => {
                        void loadOverview();
                        setNotifOpen(false);
                      }}
                      className="font-semibold text-[#5B2ED6] hover:underline dark:text-violet-400 cursor-pointer"
                    >
                      Segarkan Status
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('operations')}
                      className="font-semibold text-slate-600 hover:underline dark:text-slate-300 cursor-pointer"
                    >
                      Buka Operasional →
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Dedicated Profile & Account Popover (separate from Lainnya drawer) */}
            <div className="relative">
              <button
                type="button"
                aria-label="Profil Akun"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen(v => !v);
                  setNotifOpen(false);
                }}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50/70 text-[#5B2ED6] transition hover:bg-indigo-100 dark:border-slate-800 dark:bg-slate-900 dark:text-violet-300 cursor-pointer"
              >
                <User className="h-4 w-4" />
              </button>

              {profileOpen && (
                <div
                  role="dialog"
                  aria-label="Profil Super Admin"
                  className="fixed inset-x-3 top-[62px] z-50 rounded-2xl border border-indigo-100 bg-white p-4 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-72 dark:border-slate-700 dark:bg-[#141C2B]"
                >
                  <div className="flex items-center gap-3 border-b border-indigo-50 pb-3 dark:border-slate-800">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#5B2ED6] text-xs font-bold text-white">
                      {initialsOf(displayName)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {displayName}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {displayEmail}
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold text-[#5B2ED6] dark:text-violet-400">
                        {roleLabels[role] || role}
                      </div>
                    </div>
                  </div>

                  {overview?.systemHealth && (
                    <div className="mt-2.5 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600 dark:bg-slate-900 dark:text-slate-300">
                      <span>Skema v{overview.systemHealth.schemaVersion}</span>
                      <span className="font-mono tabular-nums">
                        {overview.systemHealth.rssMb} MB · {Math.floor(overview.systemHealth.uptimeSec / 60)}m
                      </span>
                    </div>
                  )}

                  <div className="mt-3 space-y-1 text-xs">
                    <button
                      type="button"
                      onClick={() => navigateTo('settings')}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 font-medium text-slate-700 hover:bg-indigo-50/70 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Settings className="h-3.5 w-3.5 text-[#5B2ED6]" /> Pengaturan Platform
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('security')}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 font-medium text-slate-700 hover:bg-indigo-50/70 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <Shield className="h-3.5 w-3.5 text-[#5B2ED6]" /> MFA & Keamanan Akun
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                    </button>
                    {demo && role === 'PLATFORM_SUPER_ADMIN' && (
                      <button
                        type="button"
                        onClick={() => {
                          setProfileOpen(false);
                          onClose();
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 font-medium text-[#5B2ED6] hover:bg-indigo-50/70 dark:text-violet-300 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5" /> Preview Demo Sekolah
                        </span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Direct Keluar button visible on both mobile (390px) & desktop for quick logout & E2E */}
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 whitespace-nowrap shrink-0 dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Desktop Navigation Strip (hidden on mobile where 5-tab Bottom Bar + Lainnya drawer rules) */}
      <div className="hidden border-b border-indigo-100/80 bg-white/80 sm:block dark:border-slate-800 dark:bg-[#0F1623]/80">
        <nav
          aria-label="Navigasi Platform Control Center"
          className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-6 py-2"
        >
          {navItems.map(item => (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateTo(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                activeTab === item.id
                  ? 'bg-[#5B2ED6] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-indigo-50/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              {item.icon}
              <span>{item.shortLabel}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl space-y-4 px-3 pb-24 pt-3.5 sm:px-6 sm:pb-10 sm:pt-5">
        {/* Feedback Banners */}
        {error && (
          <div
            role="alert"
            className="flex items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200"
          >
            <span>{error}</span>
            <button type="button" onClick={() => setError('')} className="rounded-lg px-2 py-0.5 hover:bg-black/10 cursor-pointer">
              Tutup
            </button>
          </div>
        )}
        {statusMessage && (
          <div
            role="status"
            className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
          >
            <span>{statusMessage}</span>
            <button type="button" onClick={() => setStatusMessage('')} className="rounded-lg px-2 py-0.5 hover:bg-black/10 cursor-pointer">
              Tutup
            </button>
          </div>
        )}

        {loading && !overview ? (
          <div className={cardCls + ' py-10 text-center text-sm text-slate-500'}>
            Memuat data Platform Control Center…
          </div>
        ) : (
          <Suspense fallback={<div className={cardCls + ' py-8 text-center text-sm text-slate-500'}>Memuat modul…</div>}>
            {/* ================= SCREEN 1: BERANDA ================= */}
            {activeTab === 'overview' && overview && (
              <div className="space-y-4">
                {/* Hero Card matching Screen 1 */}
                <section className="relative overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-[#EFEAFF] via-[#F7F5FF] to-[#E2DCFF] p-4 sm:p-6 dark:border-indigo-900/60 dark:from-[#1B1638] dark:via-[#161B30] dark:to-[#1E1B4B]">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 max-w-xl">
                      <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                        Platform Control Center
                      </h1>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm dark:text-slate-300">
                        Kelola multi sekolah, layanan, integrasi, keamanan, dan operasional platform dalam satu kendali.
                      </p>
                      {overview.systemHealth && (
                        <p className="mt-2.5 text-[11px] font-medium text-indigo-800/80 dark:text-indigo-300">
                          {overview.systemHealth.maintenanceMode ? 'Maintenance Aktif' : demo ? 'Mode Demo · Layanan Simulasi Aktif' : 'Operasional · Cek Koneksi Per Layanan'} · Profil {overview.systemHealth.profile} · Skema v{overview.systemHealth.schemaVersion}
                        </p>
                      )}
                    </div>
                    <PlatformHeroMonitorArt className="h-20 w-28 shrink-0 sm:h-28 sm:w-40" />
                  </div>
                </section>

                {/* 2x2 KPI Grid matching Screen 1 (4 columns on lg) */}
                <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {[
                    {
                      label: 'Sekolah',
                      value: agg.schools.toLocaleString('id-ID'),
                      icon: <Building2 className="h-5 w-5 text-[#5B2ED6]" />,
                      iconBg: 'bg-violet-100/80 dark:bg-violet-950/60',
                      target: 'tenants' as PlatformTabId,
                    },
                    {
                      label: 'Siswa',
                      value: agg.students.toLocaleString('id-ID'),
                      icon: <GraduationCap className="h-5 w-5 text-rose-600" />,
                      iconBg: 'bg-rose-100/80 dark:bg-rose-950/60',
                      target: 'tenants' as PlatformTabId,
                    },
                    {
                      label: 'Pengguna',
                      value: agg.users.toLocaleString('id-ID'),
                      icon: <Users className="h-5 w-5 text-sky-600" />,
                      iconBg: 'bg-sky-100/80 dark:bg-sky-950/60',
                      target: 'security' as PlatformTabId,
                    },
                    {
                      label: 'Layanan AI',
                      value: agg.aiUsed.toLocaleString('id-ID'),
                      icon: <Sparkles className="h-5 w-5 text-indigo-600" />,
                      iconBg: 'bg-indigo-100/80 dark:bg-indigo-950/60',
                      target: 'operations' as PlatformTabId,
                    },
                  ].map(kpi => (
                    <button
                      key={kpi.label}
                      type="button"
                      onClick={() => navigateTo(kpi.target)}
                      className="flex items-center gap-3 rounded-2xl border border-indigo-100/90 bg-white p-3.5 text-left shadow-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#141C2B] dark:hover:border-indigo-700 cursor-pointer"
                    >
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${kpi.iconBg}`}>
                        {kpi.icon}
                      </div>
                      <div className="min-w-0">
                        <div className="text-lg font-bold tracking-tight text-slate-900 tabular-nums sm:text-xl dark:text-white">
                          {kpi.value}
                        </div>
                        <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                          {kpi.label}
                        </div>
                      </div>
                    </button>
                  ))}
                </section>

                {/* Utilisasi Platform + Ringkasan RevOps (2-col on lg) */}
                <div className="grid gap-4 lg:grid-cols-2">
                  {/* Utilisasi Platform matching Screen 1 */}
                  <section className={cardCls + ' space-y-3.5'}>
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        Utilisasi Platform
                      </h2>
                      <button
                        type="button"
                        onClick={() => navigateTo('tenants')}
                        className="text-xs font-semibold text-[#5B2ED6] hover:underline dark:text-violet-400 cursor-pointer"
                      >
                        Lihat Tenant
                      </button>
                    </div>
                    <div className="space-y-3">
                      {[
                        {
                          label: 'Tenant Aktif',
                          used: agg.activeCount,
                          max: Math.max(1, allTenants.length),
                          rightText: `${agg.activeCount} / ${allTenants.length} (${pct(agg.activeCount, Math.max(1, allTenants.length))}%)`,
                          barCls: 'bg-emerald-500',
                        },
                        {
                          label: 'Kuota Siswa',
                          used: agg.students,
                          max: Math.max(1, agg.maxStudents),
                          rightText: `${agg.students.toLocaleString('id-ID')} / ${agg.maxStudents.toLocaleString('id-ID')} (${pct(agg.students, Math.max(1, agg.maxStudents))}%)`,
                          barCls: 'bg-[#5B2ED6]',
                        },
                        {
                          label: 'Kuota Pengguna',
                          used: agg.users,
                          max: Math.max(1, agg.maxUsers),
                          rightText: `${agg.users.toLocaleString('id-ID')} / ${agg.maxUsers.toLocaleString('id-ID')} (${pct(agg.users, Math.max(1, agg.maxUsers))}%)`,
                          barCls: 'bg-sky-500',
                        },
                        {
                          label: 'Kuota Layanan AI (Bulan Ini)',
                          used: agg.aiUsed,
                          max: Math.max(1, agg.aiLimit),
                          rightText: `${agg.aiUsed.toLocaleString('id-ID')} / ${agg.aiLimit.toLocaleString('id-ID')} (${pct(agg.aiUsed, Math.max(1, agg.aiLimit))}%)`,
                          barCls: 'bg-violet-500',
                        },
                      ].map(bar => (
                        <div key={bar.label}>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              {bar.label}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-slate-600 tabular-nums dark:text-slate-300">
                              {bar.rightText}
                            </span>
                          </div>
                          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-indigo-50 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full transition-all ${bar.barCls}`}
                              style={{ width: `${Math.max(bar.used > 0 ? 4 : 0, pct(bar.used, bar.max))}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Ringkasan RevOps */}
                  <section className={cardCls + ' flex flex-col justify-between space-y-3'}>
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        Ringkasan Pendapatan (RevOps)
                      </h2>
                      <button
                        type="button"
                        onClick={() => navigateTo('billing')}
                        className="text-xs font-semibold text-[#5B2ED6] hover:underline dark:text-violet-400 cursor-pointer"
                      >
                        Detail Billing
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-indigo-50/60 p-3 dark:bg-slate-900/70">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">MRR Bulanan</div>
                        <div className="mt-0.5 text-base font-bold text-slate-900 tabular-nums dark:text-white">
                          {formatIDR(overview.revOps?.mrr || 0)}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                          ARR {formatIDR(overview.revOps?.arr || 0)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-emerald-50/70 p-3 dark:bg-emerald-950/30">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Terkumpul Bulan Ini</div>
                        <div className="mt-0.5 text-base font-bold text-emerald-800 tabular-nums dark:text-emerald-300">
                          {formatIDR(overview.revOps?.monthCollected || 0)}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                          Total {formatIDR(overview.stats?.collected || 0)}
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Konversi Trial</div>
                        <div className="mt-0.5 text-base font-bold text-slate-900 tabular-nums dark:text-white">
                          {overview.revOps?.trialConversionRate || 0}%
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                          Trial aktif: {overview.stats?.trial || 0} ({overview.revOps?.expiringTrials7d || 0} &lt;7h)
                        </div>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Churn & Tunggakan</div>
                        <div className="mt-0.5 text-base font-bold text-slate-900 tabular-nums dark:text-white">
                          {overview.revOps?.churnRate || 0}%
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                          Past due: {overview.revOps?.pastDueCount || 0} · UU PDP: {overview.revOps?.pendingPrivacyRequests || 0}
                        </div>
                      </div>
                    </div>
                  </section>
                </div>

                {/* Antrean Operasional & Peringatan (MUST preserve exact technical key e.g. queuedEmail for E2E!) */}
                <section className={cardCls}>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Antrean Operasional & Aktivitas
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigateTo('operations')}
                      className="text-xs font-semibold text-[#5B2ED6] hover:underline dark:text-violet-400 cursor-pointer"
                    >
                      Lihat Semua
                    </button>
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    {Object.entries(overview.operations || {}).map(([key, count]) => {
                      const meta = OPERATIONS_LABELS[key] || { label: key, targetTab: 'operations' as PlatformTabId };
                      const num = Number(count || 0);
                      const isAlert = num > 0 && /failed|review|uncertain/i.test(key);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => navigateTo(meta.targetTab)}
                          className={`group flex flex-col justify-between rounded-2xl border p-3 text-left transition hover:border-indigo-300 cursor-pointer ${
                            isAlert
                              ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'
                              : 'border-indigo-100/80 bg-[#FAF9FF] dark:border-slate-800 dark:bg-slate-900/70'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                              {meta.label}
                            </span>
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
                          </div>
                          <div className="mt-2 flex items-baseline justify-between gap-2">
                            <span className="text-xl font-bold text-slate-900 tabular-nums dark:text-white">
                              {num}
                            </span>
                            <span className="truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                              {key}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* System Readiness & Move Fleet compact summary */}
                {readiness && (
                  <section className="grid gap-4 lg:grid-cols-2">
                    <div className={cardCls}>
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                          Kesehatan & Kesiapan Layanan
                        </h2>
                        <button
                          type="button"
                          onClick={() => navigateTo('operations')}
                          className="text-xs font-semibold text-[#5B2ED6] hover:underline dark:text-violet-400 cursor-pointer"
                        >
                          Monitor →
                        </button>
                      </div>
                      <div className="mt-2.5 divide-y divide-indigo-50 text-xs dark:divide-slate-800/80">
                        {readiness.checks.slice(0, 5).map((c: any) => (
                          <div key={c.id} className="flex items-center justify-between gap-2 py-2">
                            <span className="truncate text-slate-700 dark:text-slate-300">{c.label}</span>
                            <span
                              className={`shrink-0 font-semibold ${
                                c.ok
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {c.ok ? 'Normal' : c.severity}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className={cardCls}>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        Armada Edumora Move & Metrik HTTP
                      </h2>
                      <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                          <span className="text-slate-500">Trip Shuttle Aktif</span>
                          <div className="mt-0.5 text-base font-bold tabular-nums">{readiness.moveFleet.activeTrips}</div>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                          <span className="text-slate-500">Insiden Aktif</span>
                          <div className="mt-0.5 text-base font-bold tabular-nums">{readiness.moveFleet.activeIncidents}</div>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                          <span className="text-slate-500">Total Request HTTP</span>
                          <div className="mt-0.5 text-base font-bold tabular-nums">{readiness.httpSummary?.totalRequests || 0}</div>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                          <span className="text-slate-500">Error 5xx / Rerata</span>
                          <div className="mt-0.5 text-base font-bold tabular-nums">
                            {readiness.httpSummary?.errors5xx || 0} / {readiness.httpSummary?.avgDurationMs || 0}ms
                          </div>
                        </div>
                      </div>
                      <p className="mt-2.5 text-[11px] text-slate-500 dark:text-slate-400">
                        Heartbeat Ops-Worker:{' '}
                        {readiness.workerLastTickAt
                          ? `${readiness.workerLastTickAt.slice(0, 19).replace('T', ' ')} (${readiness.workerLastStatus})`
                          : 'Belum tercatat'}
                      </p>
                    </div>
                  </section>
                )}
              </div>
            )}

            {/* ================= SCREEN 2: MANAJEMEN TENANT ================= */}
            {activeTab === 'tenants' && (
              <div className="space-y-4">
                {/* Back Header + Search Toggle */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => navigateTo('overview')}
                      aria-label="Kembali ke Beranda"
                      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-white text-slate-700 transition hover:bg-indigo-50 dark:border-slate-800 dark:bg-[#141C2B] dark:text-slate-200 cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4" />
                    </button>
                    <div className="min-w-0">
                      <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                        Manajemen Tenant
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Kelola seluruh sekolah dan yayasan yang menggunakan Edumora.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Cari tenant"
                    onClick={() => setShowTenantSearch(v => !v)}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer ${
                      showTenantSearch || tenantSearch
                        ? 'border-[#5B2ED6] bg-indigo-50 text-[#5B2ED6] dark:bg-indigo-950/60 dark:text-violet-300'
                        : 'border-indigo-100 bg-white text-slate-700 hover:bg-indigo-50 dark:border-slate-800 dark:bg-[#141C2B] dark:text-slate-200'
                    }`}
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </div>

                {/* Collapsible Search & Tier Filter */}
                {(showTenantSearch || tenantSearch || tenantTierFilter !== 'ALL') && (
                  <div className="flex flex-wrap gap-2">
                    <input
                      value={tenantSearch}
                      onChange={e => setTenantSearch(e.target.value)}
                      placeholder="Cari nama yayasan atau slug..."
                      className={fieldCls + ' !mt-0 min-w-0 flex-1'}
                    />
                    <select
                      aria-label="Filter paket tenant"
                      value={tenantTierFilter}
                      onChange={e => setTenantTierFilter(e.target.value)}
                      className={fieldCls + ' !mt-0 w-auto shrink-0'}
                    >
                      <option value="ALL">Semua Paket</option>
                      {['BASIC', 'PRO', 'FOUNDATION', 'ENTERPRISE'].map(tier => (
                        <option key={tier} value={tier}>
                          {TIER_LABEL[tier]}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Segmented Status Tabs matching Screen 2 */}
                <div className="grid grid-cols-4 gap-1 rounded-2xl border border-indigo-100/90 bg-white p-1 dark:border-slate-800 dark:bg-[#141C2B]">
                  {[
                    { id: 'ALL', label: `Semua (${allTenants.length})` },
                    { id: 'ACTIVE', label: `Aktif (${agg.activeCount})` },
                    { id: 'TRIAL', label: `Trial (${agg.trialCount})` },
                    { id: 'INACTIVE', label: `Nonaktif (${agg.inactiveCount})` },
                  ].map(seg => (
                    <button
                      key={seg.id}
                      type="button"
                      onClick={() => setTenantStatusFilter(seg.id)}
                      className={`min-h-[36px] rounded-xl px-1.5 py-1.5 text-[11px] font-semibold transition whitespace-nowrap truncate cursor-pointer sm:text-xs ${
                        tenantStatusFilter === seg.id
                          ? 'bg-[#5B2ED6] text-white shadow-xs'
                          : 'text-slate-600 hover:bg-indigo-50/70 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {seg.label}
                    </button>
                  ))}
                </div>

                {/* Full-width Primary CTA + Tambah Tenant matching Screen 2 */}
                {canCap(role, 'tenants.write') && (
                  <button
                    type="button"
                    onClick={() => setShowProvision(v => !v)}
                    className={primaryBtnCls + ' w-full sm:w-auto'}
                  >
                    <Plus className="h-4 w-4" />
                    <span>{showProvision ? 'Tutup Form Tambah Tenant' : 'Tambah Tenant'}</span>
                  </button>
                )}

                {/* Provisioning Form */}
                {showProvision && (
                  <form
                    onSubmit={handleProvision}
                    className={cardCls + ' grid gap-3 border-indigo-200 bg-indigo-50/30 sm:grid-cols-3 dark:border-indigo-900/70 dark:bg-indigo-950/20'}
                  >
                    <div className="sm:col-span-3">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Provisioning Tenant & Sekolah Pertama
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Membuat akun Admin Yayasan, workspace tenant, dan unit sekolah pertama secara otomatis.
                      </p>
                    </div>
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Nama Yayasan / Tenant
                      <input required placeholder="Yayasan Pendidikan Harapan" value={prov.tenantName} onChange={e => setProv({ ...prov, tenantName: e.target.value })} className={fieldCls} />
                    </label>
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Slug Unik
                      <input required placeholder="yayasan-harapan" value={prov.slug} onChange={e => setProv({ ...prov, slug: e.target.value })} className={fieldCls + ' font-mono'} />
                    </label>
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Nama Sekolah Pertama
                      <input required placeholder="SD Harapan Bangsa" value={prov.schoolName} onChange={e => setProv({ ...prov, schoolName: e.target.value })} className={fieldCls} />
                    </label>
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      NPSN
                      <input required placeholder="20100999" value={prov.npsn} onChange={e => setProv({ ...prov, npsn: e.target.value })} className={fieldCls + ' font-mono'} />
                    </label>
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Jenjang Sekolah
                      <select value={prov.level} onChange={e => setProv({ ...prov, level: e.target.value })} className={fieldCls}>
                        {['TK', 'SD', 'SMP', 'SMA', 'SMK', 'PESANTREN'].map(l => <option key={l}>{l}</option>)}
                      </select>
                    </label>
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Nama Admin Yayasan
                      <input required placeholder="Budi Santoso" value={prov.name} onChange={e => setProv({ ...prov, name: e.target.value })} className={fieldCls} />
                    </label>
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Email Admin
                      <input required type="email" placeholder="admin@harapan.sch.id" value={prov.email} onChange={e => setProv({ ...prov, email: e.target.value })} className={fieldCls} />
                    </label>
                    <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Kata Sandi (min. 12 karakter)
                      <input required type="password" minLength={12} placeholder="••••••••••••" value={prov.password} onChange={e => setProv({ ...prov, password: e.target.value })} className={fieldCls} />
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Paket
                        <select value={prov.plan} onChange={e => setProv({ ...prov, plan: e.target.value })} className={fieldCls + ' !px-2'}>
                          {['BASIC', 'PRO', 'FOUNDATION', 'ENTERPRISE'].map(p => <option key={p}>{p}</option>)}
                        </select>
                      </label>
                      <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Status
                        <select value={prov.initialStatus} onChange={e => setProv({ ...prov, initialStatus: e.target.value })} className={fieldCls + ' !px-2'}>
                          <option value="TRIAL">TRIAL</option>
                          <option value="ACTIVE">ACTIVE</option>
                        </select>
                      </label>
                      <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Hari
                        <input type="number" min={1} max={730} value={prov.durationDays} onChange={e => setProv({ ...prov, durationDays: e.target.value })} className={fieldCls + ' !px-2 font-mono'} />
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1 sm:col-span-3">
                      <button type="submit" className={primaryBtnCls}>
                        Buat Tenant
                      </button>
                      <button type="button" onClick={() => setShowProvision(false)} className={secondaryBtnCls}>
                        Batal
                      </button>
                    </div>
                  </form>
                )}

                {/* Illustrated Tenant Cards matching Screen 2 */}
                <div className="grid gap-3 md:grid-cols-2">
                  {pagedTenants.length === 0 ? (
                    <div className={cardCls + ' py-10 text-center text-sm text-slate-500 md:col-span-2'}>
                      Tidak ada tenant yang cocok dengan filter saat ini.
                    </div>
                  ) : (
                    pagedTenants.map((t: any, idx: number) => {
                      const thumbLevel = idx % 3 === 0 ? 'SD' : idx % 3 === 1 ? 'SMP' : 'SMA';
                      return (
                        <article
                          key={t.id}
                          className="flex flex-col justify-between gap-3 rounded-2xl border border-indigo-100/90 bg-white p-3.5 shadow-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#141C2B]"
                        >
                          <div className="flex items-start gap-3">
                            <button
                              type="button"
                              onClick={() => setSelectedTenantId(t.id)}
                              className="shrink-0 cursor-pointer"
                              aria-label={`Buka detail ${t.name}`}
                            >
                              <SchoolCardThumb level={thumbLevel} className="h-14 w-16 rounded-xl" />
                            </button>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedTenantId(t.id)}
                                  className="min-w-0 text-left text-sm font-bold text-slate-900 hover:text-[#5B2ED6] dark:text-white dark:hover:text-violet-300 cursor-pointer"
                                >
                                  <span className="line-clamp-2">{t.name}</span>
                                </button>
                                <span
                                  className={`shrink-0 text-[11px] font-bold ${
                                    t.status === 'ACTIVE'
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : t.status === 'TRIAL'
                                        ? 'text-sky-700 dark:text-sky-400'
                                        : 'text-rose-700 dark:text-rose-400'
                                  }`}
                                >
                                  {TENANT_STATUS_LABEL[t.status] || t.status}
                                </span>
                              </div>

                              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                                <span className="font-semibold text-[#5B2ED6] dark:text-violet-300">
                                  {TIER_LABEL[t.tier] || t.tier}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono text-[11px]">{t.slug}</span>
                                {t.aiThrottled && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-semibold text-amber-700 dark:text-amber-400">AI Dibatasi</span>
                                  </>
                                )}
                              </div>

                              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums dark:text-slate-300">
                                <span className="inline-flex items-center gap-1">
                                  <Building2 className="h-3.5 w-3.5 text-slate-400" />
                                  {t.schoolsCount} sekolah
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Users className="h-3.5 w-3.5 text-slate-400" />
                                  {Number(t.studentsCount || 0).toLocaleString('id-ID')} siswa
                                </span>
                              </div>
                              <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                                Berakhir: {t.periodEnd ? formatShortDate(t.periodEnd) : '-'}
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-indigo-50 pt-2.5 dark:border-slate-800/80">
                            <button
                              type="button"
                              onClick={() => setSelectedTenantId(t.id)}
                              className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-[#5B2ED6] transition hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-violet-300 cursor-pointer"
                            >
                              <span>Detail 360°</span>
                              <ChevronRight className="h-3.5 w-3.5" />
                            </button>

                            {canCap(role, 'tenants.write') && (
                              t.status === 'SUSPENDED' ? (
                                <button
                                  type="button"
                                  onClick={() => void handleTenantStatus(t.id, 'ACTIVE')}
                                  className="rounded-xl border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-300 cursor-pointer"
                                >
                                  Aktifkan
                                </button>
                              ) : confirmSuspendId === t.id ? (
                                <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-2.5 py-1 text-xs dark:bg-rose-950/50">
                                  <span className="text-rose-700 dark:text-rose-300">Tangguhkan?</span>
                                  <button
                                    type="button"
                                    onClick={() => void handleTenantStatus(t.id, 'SUSPENDED')}
                                    className="rounded-lg bg-rose-700 px-2 py-0.5 font-semibold text-white cursor-pointer"
                                  >
                                    Ya
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmSuspendId(null)}
                                    className="rounded-lg border border-slate-300 px-2 py-0.5 dark:border-slate-700 cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmSuspendId(t.id)}
                                  className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 cursor-pointer"
                                >
                                  Tangguhkan
                                </button>
                              )
                            )}
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>

                {/* Pagination */}
                {filteredTenants.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-100/90 bg-white px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#141C2B] dark:text-slate-400">
                    <span>
                      Menampilkan {(safeTenantPage - 1) * TENANTS_PER_PAGE + 1}–{Math.min(safeTenantPage * TENANTS_PER_PAGE, filteredTenants.length)} dari {filteredTenants.length} tenant
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeTenantPage <= 1}
                        onClick={() => setTenantPage(p => Math.max(1, p - 1))}
                        className="rounded-lg border border-indigo-100 px-2.5 py-1 font-medium disabled:opacity-40 dark:border-slate-700 cursor-pointer"
                      >
                        Sebelumnya
                      </button>
                      <span className="px-1 font-mono text-[11px] tabular-nums">
                        Hal {safeTenantPage} / {tenantTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={safeTenantPage >= tenantTotalPages}
                        onClick={() => setTenantPage(p => Math.min(tenantTotalPages, p + 1))}
                        className="rounded-lg border border-indigo-100 px-2.5 py-1 font-medium disabled:opacity-40 dark:border-slate-700 cursor-pointer"
                      >
                        Berikutnya
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ================= SCREEN 3: PAKET & BILLING ================= */}
            {activeTab === 'billing' && (
              <PlatformBillingTab
                token={token}
                role={role}
                tenants={allTenants}
                revOps={overview?.revOps}
                stats={overview?.stats}
                addonCatalog={overview?.addonCatalog || []}
                onBack={() => navigateTo('overview')}
                onSelectTenant={tid => setSelectedTenantId(tid)}
                onRefreshOverview={loadOverview}
                notify={notify}
              />
            )}

            {/* ================= SCREEN 4: OPERASIONAL PLATFORM ================= */}
            {activeTab === 'operations' && (
              <PlatformOperationsTab
                token={token}
                role={role}
                tenants={allTenants}
                overview={overview}
                readiness={readiness}
                onBack={() => navigateTo('overview')}
                onNavigate={navigateTo}
                notify={notify}
                onRefreshOverview={loadOverview}
              />
            )}

            {/* ================= SCREEN 5: INTEGRASI ================= */}
            {activeTab === 'integrations' && (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => navigateTo('overview')}
                    aria-label="Kembali ke Beranda"
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-white text-slate-700 transition hover:bg-indigo-50 dark:border-slate-800 dark:bg-[#141C2B] dark:text-slate-200 cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                      Integrasi
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Hubungkan Edumora dengan layanan eksternal untuk mendukung operasional platform.
                    </p>
                  </div>
                </div>

                {/* Clean Summary Cards matching Screen 5 */}
                <section className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {integrationSummaryCards.map(item => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => integrationPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-100/90 bg-white p-3.5 text-left shadow-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#141C2B] cursor-pointer"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.color}`}>
                          <Plug className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {item.title}
                          </div>
                          <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {item.desc}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <span
                          className={`text-[11px] font-semibold ${
                            item.ready
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {item.statusText}
                        </span>
                        <ChevronRight className="h-4 w-4 text-slate-400" />
                      </div>
                    </button>
                  ))}
                </section>

                {/* Live 14-Adapter Configuration Panel */}
                <div ref={integrationPanelRef}>
                  {integrationsSnapshot ? (
                    <IntegrationManagementPanel
                      token={token}
                      role={role}
                      snapshot={integrationsSnapshot}
                      onSnapshotChange={setIntegrationsSnapshot}
                    />
                  ) : (
                    <div className={cardCls + ' text-xs text-slate-500'}>
                      Memuat status 14 adapter integrasi…
                    </div>
                  )}
                </div>

                {/* Custom Domain Oversight */}
                <section className={cardCls + ' text-xs'}>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                      <Globe className="h-4 w-4 text-[#5B2ED6]" />
                      Pengawasan Domain Kustom ({domains.length})
                    </h3>
                  </div>
                  <div className="mt-3 space-y-2">
                    {domains.length === 0 ? (
                      <p className="text-slate-500 dark:text-slate-400">Belum ada klaim domain kustom.</p>
                    ) : (
                      domains.map(d => (
                        <div
                          key={d.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70"
                        >
                          <div className="min-w-0 break-words">
                            <strong className="font-mono text-slate-900 dark:text-white">{d.domain}</strong>
                            <span className="text-slate-500"> · {d.tenantName} ({d.schoolName}) · {d.status}</span>
                          </div>
                          {canCap(role, 'ops.write') && (
                            confirmRevokeDomainId === d.id ? (
                              <span className="inline-flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await api(`/saas/platform/domains/${d.id}`, 'DELETE');
                                    setConfirmRevokeDomainId(null);
                                    notify('Klaim domain dicabut.');
                                    await loadDomains();
                                  }}
                                  className="rounded-lg bg-rose-700 px-2.5 py-1 font-semibold text-white cursor-pointer"
                                >
                                  Ya
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmRevokeDomainId(null)}
                                  className="rounded-lg border border-slate-300 px-2 py-1 dark:border-slate-700 cursor-pointer"
                                >
                                  Batal
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRevokeDomainId(d.id)}
                                className="rounded-lg border border-rose-200 px-2.5 py-1 font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 cursor-pointer"
                              >
                                Cabut
                              </button>
                            )
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            )}

            {/* ================= SCREEN 6: KEAMANAN & AUDIT ================= */}
            {activeTab === 'security' && (
              <PlatformSecurityAuditTab
                token={token}
                role={role}
                tenants={allTenants}
                onBack={() => navigateTo('overview')}
                notify={notify}
              />
            )}

            {/* ================= SCREEN 7: DUKUNGAN ================= */}
            {activeTab === 'support' && (
              <PlatformSupportTab
                token={token}
                role={role}
                onBack={() => navigateTo('overview')}
                notify={notify}
                onRefreshOverview={loadOverview}
              />
            )}

            {/* ================= SCREEN 8: PENGATURAN PLATFORM ================= */}
            {activeTab === 'settings' && (
              <PlatformSettingsTab
                token={token}
                role={role}
                systemHealth={overview?.systemHealth}
                readiness={readiness}
                addonCatalog={overview?.addonCatalog || []}
                onBack={() => navigateTo('overview')}
                onRefreshOverview={loadOverview}
                notify={notify}
              />
            )}
          </Suspense>
        )}
      </main>

      {/* Mobile Fixed 5-Tab Bottom Bar (60px, <15% combined sticky height with 56px header!) */}
      <nav
        aria-label="Navigasi bawah platform"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-indigo-100/90 bg-white/95 backdrop-blur-md sm:hidden dark:border-slate-800 dark:bg-[#0F1623]/95"
      >
        <div className="grid h-[60px] grid-cols-5 items-center px-1">
          {(
            [
              { id: 'overview', label: 'Beranda', icon: <Home className="h-5 w-5" /> },
              { id: 'tenants', label: 'Tenant', icon: <Building2 className="h-5 w-5" /> },
              { id: 'billing', label: 'Billing', icon: <CreditCard className="h-5 w-5" /> },
              { id: 'operations', label: 'Operasional', icon: <ServerCog className="h-5 w-5" /> },
            ] as const
          ).map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => navigateTo(tab.id)}
                className={`flex h-full flex-col items-center justify-center gap-0.5 rounded-xl transition cursor-pointer ${
                  active
                    ? 'text-[#5B2ED6] dark:text-violet-400'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-xl transition ${
                    active ? 'bg-indigo-100/80 dark:bg-indigo-950/70' : ''
                  }`}
                >
                  {tab.icon}
                </span>
                <span className="text-[10px] font-semibold tracking-tight">{tab.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreDrawerOpen(true)}
            className={`flex h-full flex-col items-center justify-center gap-0.5 rounded-xl transition cursor-pointer ${
              isMoreActive || moreDrawerOpen
                ? 'text-[#5B2ED6] dark:text-violet-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
            }`}
          >
            <span
              className={`flex h-7 w-11 items-center justify-center rounded-xl transition ${
                isMoreActive || moreDrawerOpen ? 'bg-indigo-100/80 dark:bg-indigo-950/70' : ''
              }`}
            >
              <Menu className="h-5 w-5" />
            </span>
            <span className="text-[10px] font-semibold tracking-tight">Lainnya</span>
          </button>
        </div>
      </nav>

      {/* Slide-over Lainnya Drawer */}
      {moreDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Menu Navigasi Platform"
          onClick={e => {
            if (e.target === e.currentTarget) setMoreDrawerOpen(false);
          }}
        >
          <div className="flex h-full w-full max-w-[300px] flex-col justify-between overflow-y-auto rounded-l-3xl bg-white p-4 shadow-2xl dark:bg-[#141C2B]">
            <div>
              <div className="flex items-center justify-between border-b border-indigo-50 pb-3.5 dark:border-slate-800">
                <div className="flex min-w-0 items-center gap-2.5">
                  <EdumoraMark className="h-9 w-9 shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                      Edumora SaaS
                    </div>
                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {allTenants.length} Tenant · {agg.schools} Sekolah
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMoreDrawerOpen(false)}
                  aria-label="Tutup menu"
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 space-y-1">
                {navItems.slice(0, 7).map(item => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition cursor-pointer ${
                        active
                          ? 'bg-indigo-50 text-[#5B2ED6] dark:bg-indigo-950/60 dark:text-violet-300'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      {item.icon}
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="my-3 border-t border-indigo-50 dark:border-slate-800" />

              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => navigateTo('settings')}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition cursor-pointer ${
                    activeTab === 'settings'
                      ? 'bg-indigo-50 text-[#5B2ED6] dark:bg-indigo-950/60 dark:text-violet-300'
                      : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Settings className="h-4 w-4" />
                    <span>Pengaturan Platform</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>

                {demo && role === 'PLATFORM_SUPER_ADMIN' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMoreDrawerOpen(false);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[#5B2ED6] hover:bg-indigo-50/70 dark:text-violet-300 dark:hover:bg-slate-800/70 cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <Activity className="h-4 w-4" />
                      <span>Preview Demo Sekolah</span>
                    </span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setMoreDrawerOpen(false);
                onLogout();
              }}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      )}

      {/* Tenant Detail 360 Drawer */}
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

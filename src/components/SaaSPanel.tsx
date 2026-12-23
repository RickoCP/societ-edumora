import React, { useEffect, useMemo, useState, lazy, Suspense } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  Crown,
  Download,
  Globe,
  GraduationCap,
  Home,
  KeyRound,
  Layers,
  LifeBuoy,
  LogOut,
  Menu,
  Palette,
  Plug,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  UserCircle2,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { type IntegrationsSnapshot } from './IntegrationManagementPanel.tsx';
import { isPlatformRole } from '../app/navigation.ts';
import YayasanSchoolViews, { YayasanSettingsSection, type SchoolRowItem } from './yayasan/YayasanSchoolViews.tsx';
import {
  YayasanBillingSection,
  YayasanIntegrationsSection,
  YayasanSecuritySection,
  YayasanSupportSection,
} from './yayasan/YayasanBillingSecurityViews.tsx';
import {
  AVATAR_TONES,
  EdumoraMark,
  FoundationAiMascot,
  FoundationHeroIllustration,
  ROLE_LABEL_ID,
  cardCls,
  fieldCls,
  formatShortDate,
  initialsOf,
  money,
  primaryBtnCls,
  secondaryBtnCls,
} from './yayasan/YayasanVisuals.tsx';

export { TenantLogin } from './TenantLoginView.tsx';

const PlatformControlCenter = lazy(() => import('./platform/PlatformControlCenter.tsx'));

type Plan = {
  code: string;
  name: string;
  price: number;
  maxSchools: number;
  maxStudents: number;
  maxUsers: number;
  aiMonthly: number;
  modules: string[];
};

const ASSIGNABLE_ROLES = [
  'SCHOOL_PRINCIPAL',
  'SCHOOL_ADMIN',
  'HOMEROOM_TEACHER',
  'TEACHER',
  'PARENT_GUARDIAN',
  'STUDENT',
  'LIBRARIAN',
  'CANTEEN_OPERATOR',
  'FINANCE_OFFICER',
  'PICKUP_OFFICER',
  'SHUTTLE_DRIVER',
  'SHUTTLE_ASSISTANT',
];

export default function SaaSPanel(props: {
  token: string;
  role: string;
  demo?: boolean;
  userName?: string;
  userEmail?: string;
  onImpersonate?: (payload: {
    token: string;
    tenantId: string;
    tenantName: string;
    schoolId: string | null;
    schoolName: string | null;
    role: string;
    reason: string;
  }) => Promise<void> | void;
  onOpenSchool?: (schoolId: string) => void;
  onOpenAI?: (contextPrompt: string) => void;
  onClose: () => void;
  onLogout: () => void;
}) {
  if (isPlatformRole(props.role)) {
    return (
      <Suspense fallback={<p className="p-6 text-sm text-slate-500">Memuat Platform Control Center…</p>}>
        <PlatformControlCenter
          token={props.token}
          role={props.role}
          demo={props.demo}
          userName={props.userName}
          userEmail={props.userEmail}
          onClose={props.onClose}
          onLogout={props.onLogout}
          onImpersonate={props.onImpersonate}
        />
      </Suspense>
    );
  }
  return (
    <TenantSaaSPanel
      token={props.token}
      role={props.role}
      demo={props.demo}
      userName={props.userName}
      userEmail={props.userEmail}
      onOpenSchool={props.onOpenSchool}
      onOpenAI={props.onOpenAI}
      onClose={props.onClose}
      onLogout={props.onLogout}
    />
  );
}

function TenantSaaSPanel({
  token,
  role,
  demo,
  userName,
  userEmail,
  onOpenSchool,
  onOpenAI,
  onClose,
  onLogout,
}: {
  token: string;
  role: string;
  demo?: boolean;
  userName?: string;
  userEmail?: string;
  onOpenSchool?: (schoolId: string) => void;
  onOpenAI?: (contextPrompt: string) => void;
  onClose: () => void;
  onLogout: () => void;
}) {
  const owner = role === 'YAYASAN_ADMIN';
  const [section, setSection] = useState('overview');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [seenNotifKey, setSeenNotifKey] = useState('');
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(null);

  const [couponCode, setCouponCode] = useState('');
  const [replyTicketId, setReplyTicketId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');

  const [showAddSchool, setShowAddSchool] = useState(false);
  const [showBrandingForm, setShowBrandingForm] = useState(false);
  const [showDomainForm, setShowDomainForm] = useState(false);

  const [userTool, setUserTool] = useState<'list' | 'invite' | 'create' | 'academic' | 'import'>('list');
  const [userScope, setUserScope] = useState<'all' | 'foundation' | 'school'>('all');
  const [userSearch, setUserSearch] = useState('');
  const [showUserToolsBar, setShowUserToolsBar] = useState(false);

  const canSeeIntegrations = [
    'PLATFORM_SUPER_ADMIN',
    'YAYASAN_ADMIN',
    'SCHOOL_PRINCIPAL',
    'SCHOOL_ADMIN',
  ].includes(role);

  const tabs: Array<[string, string, React.ComponentType<{ className?: string }>]> = owner
    ? [
        ['overview', 'Beranda', Home],
        ['schools', 'Sekolah & onboarding', Layers],
        ['users', 'Pengguna', Users],
        ['billing', 'Paket & billing', CreditCard],
        ['integrations', 'Integrasi', Plug],
        ['security', 'Keamanan & privasi', ShieldCheck],
        ['support', 'Dukungan', LifeBuoy],
      ]
    : canSeeIntegrations
      ? [
          ['overview', 'Akun', Home],
          ['integrations', 'Integrasi', Plug],
          ['security', 'Keamanan & privasi', ShieldCheck],
          ['support', 'Dukungan', LifeBuoy],
        ]
      : [
          ['overview', 'Akun', Home],
          ['security', 'Keamanan & privasi', ShieldCheck],
          ['support', 'Dukungan', LifeBuoy],
        ];

  const show = (name: string) => section === name;

  const [quote, setQuote] = useState<any>(null);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [selectedAddon, setSelectedAddon] = useState('');
  const [addonQty, setAddonQty] = useState(1);
  const [onboarding, setOnboarding] = useState<any[]>([]);
  const [entitlements, setEntitlements] = useState<any>(null);
  const [addons, setAddons] = useState<any[]>([]);
  const [aiUsage, setAiUsage] = useState<any>(null);
  const [privacy, setPrivacy] = useState<any[]>([]);
  const [domains, setDomains] = useState<any[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationsSnapshot | null>(null);
  const [mfaEnabled, setMfaEnabled] = useState<boolean>(false);
  const [schoolConnectorSchoolId, setSchoolConnectorSchoolId] = useState<string>('');
  const [schoolConnectors, setSchoolConnectors] = useState<any[]>([]);
  const [syncingConnectorId, setSyncingConnectorId] = useState<string | null>(null);
  const [securitySecret, setSecuritySecret] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [identityStatus, setIdentityStatus] = useState('');
  const [setup, setSetup] = useState<any>(null);
  const [csv, setCsv] = useState('');
  const [importMessage, setImportMessage] = useState('');
  const [data, setData] = useState<any>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [revokeDraft, setRevokeDraft] = useState<{ id: string; decision: string } | null>(null);

  const notify = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(prev => (prev === msg ? '' : prev)), 3800);
  };

  const navigateTo = (target: string, opts?: { keepSchool?: boolean }) => {
    setSection(target);
    setDrawerOpen(false);
    setNotifOpen(false);
    setProfileOpen(false);
    if (!opts?.keepSchool) setSelectedSchoolId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const api = async (path: string, method = 'GET', body?: unknown) => {
    const r = await fetch('/api/v1/saas' + path, {
      method,
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await r.json();
    if (!r.ok) throw new Error(json.error?.message || 'Permintaan gagal');
    return json.data;
  };

  const loadSchoolConnectors = async (targetSchoolId: string) => {
    if (!targetSchoolId || !canSeeIntegrations) {
      setSchoolConnectors([]);
      return;
    }
    try {
      const r = await fetch(`/api/v1/schools/${encodeURIComponent(targetSchoolId)}/integrations`, {
        headers: { Authorization: 'Bearer ' + token },
      });
      if (r.ok) {
        const j = await r.json();
        setSchoolConnectors(Array.isArray(j.data) ? j.data : []);
      }
    } catch {
      // ignore transient connector fetch error
    }
  };

  const handleSyncConnector = async (targetSchoolId: string, conn: any) => {
    if (!targetSchoolId || !conn?.id) return;
    setSyncingConnectorId(conn.id);
    setError('');
    try {
      const r = await fetch(
        `/api/v1/schools/${encodeURIComponent(targetSchoolId)}/integrations/${encodeURIComponent(conn.id)}/sync`,
        {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + token },
        }
      );
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error?.message || 'Sinkronisasi gagal');
      notify(`Sinkronisasi ${conn.providerName || conn.type} berhasil.`);
      await loadSchoolConnectors(targetSchoolId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sinkronisasi gagal');
    } finally {
      setSyncingConnectorId(null);
    }
  };

  const refresh = async () => {
    const [mainData, planList] = await Promise.all([api('/me'), api('/plans')]);
    setData(mainData);
    setPlans(planList);
    fetch('/api/v1/auth/mfa/status', { headers: { Authorization: 'Bearer ' + token } })
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        if (j?.data) setMfaEnabled(!!j.data.enabled);
      })
      .catch(() => {});
    if (canSeeIntegrations) {
      api('/integrations/status')
        .then(setIntegrations)
        .catch(() => {});
    }
    if (owner) {
      const results = await Promise.allSettled([
        api('/invoices'),
        api('/setup'),
        api('/addon-catalog'),
        api('/onboarding'),
        api('/entitlements'),
        api('/domains'),
        api('/addons'),
        api('/ai-usage'),
      ]);
      if (results[0].status === 'fulfilled') setInvoices(results[0].value);
      if (results[1].status === 'fulfilled') {
        setSetup(results[1].value);
        const firstSchool = results[1].value?.schools?.[0]?.id;
        if (firstSchool) {
          setSchoolConnectorSchoolId(prev => prev || firstSchool);
          void loadSchoolConnectors(schoolConnectorSchoolId || firstSchool);
        }
      }
      if (results[2].status === 'fulfilled') setCatalog(results[2].value);
      if (results[3].status === 'fulfilled') setOnboarding(results[3].value);
      if (results[4].status === 'fulfilled') setEntitlements(results[4].value);
      if (results[5].status === 'fulfilled') setDomains(results[5].value);
      if (results[6].status === 'fulfilled') setAddons(results[6].value);
      if (results[7].status === 'fulfilled') setAiUsage(results[7].value);
    }
    const [tkt, prv] = await Promise.allSettled([api('/support'), api('/privacy')]);
    if (tkt.status === 'fulfilled') setTickets(tkt.value);
    if (prv.status === 'fulfilled') setPrivacy(prv.value);
  };

  useEffect(() => {
    refresh().catch(e => setError(e.message));
  }, [token, role]);

  const run = async (fn: () => Promise<unknown>, successMessage?: string) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      await refresh();
      if (successMessage) notify(successMessage);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Permintaan gagal');
    } finally {
      setBusy(false);
    }
  };

  const formObj = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget));
  };

  const handleExportJson = () => {
    void run(async () => {
      const r = await fetch('/api/v1/saas/export', {
        headers: { Authorization: 'Bearer ' + token },
      });
      if (!r.ok) throw new Error('Ekspor gagal');
      const url = URL.createObjectURL(await r.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download = 'edumora-tenant-export.json';
      a.click();
      URL.revokeObjectURL(url);
    }, 'Arsip data yayasan berhasil diunduh.');
  };

  const schoolRows = useMemo<SchoolRowItem[]>(() => {
    const schoolsList: any[] = Array.isArray(setup?.schools) ? setup.schools : [];
    const usersList: any[] = Array.isArray(setup?.users) ? setup.users : [];
    const classList: any[] = Array.isArray(setup?.classrooms) ? setup.classrooms : [];
    const schoolsById = new Map<string, any>(schoolsList.map(s => [s.id, s]));

    const buildRow = (id: string, name: string, meta: any, steps: any[]): SchoolRowItem => {
      const doneCount = steps.filter((x: any) => x.done).length;
      const totalCount = steps.length;
      const isInactive = meta?.isActive === false || meta?.status === 'INACTIVE';
      const status: SchoolRowItem['status'] = isInactive
        ? 'INACTIVE'
        : totalCount > 0 && doneCount < totalCount
          ? 'PROCESS'
          : 'ACTIVE';
      const userCount = usersList.filter((u: any) => u.schoolId === id).length;
      const classroomCount = classList.filter((c: any) => c.schoolId === id).length;
      const rawStudents = Number(meta?.studentCount ?? meta?._count?.students ?? 0);
      return {
        id,
        name,
        level: meta?.level || '',
        npsn: meta?.npsn || '',
        address: meta?.address || '',
        steps,
        doneCount,
        totalCount,
        status,
        studentCount: rawStudents,
        userCount,
        classroomCount,
      };
    };

    if (onboarding.length > 0) {
      return onboarding.map(ob => buildRow(ob.schoolId, ob.name, schoolsById.get(ob.schoolId), ob.steps || []));
    }
    return schoolsList.map(s => buildRow(s.id, s.name, s, []));
  }, [onboarding, setup]);

  const kpiCards = useMemo(() => {
    const u = data?.usage || {};
    const p = data?.plan || {};
    return [
      {
        key: 'schools',
        label: 'Sekolah',
        value: Number(u.schools ?? schoolRows.length ?? 0),
        limit: p.maxSchools,
        icon: Building2,
        tone: 'bg-indigo-100/80 text-[#5224CC] dark:bg-indigo-950/80 dark:text-indigo-300',
        target: 'schools',
      },
      {
        key: 'students',
        label: 'Siswa',
        value: Number(u.students ?? 0),
        limit: p.maxStudents,
        icon: GraduationCap,
        tone: 'bg-rose-100/80 text-rose-600 dark:bg-rose-950/70 dark:text-rose-300',
        target: 'schools',
      },
      {
        key: 'users',
        label: 'Pengguna',
        value: Number(u.users ?? setup?.users?.length ?? 0),
        limit: p.maxUsers,
        icon: Users,
        tone: 'bg-sky-100/80 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300',
        target: 'users',
      },
      {
        key: 'aiRequests',
        label: 'Layanan AI',
        value: Number(u.aiRequests ?? aiUsage?.requests ?? 0),
        limit: p.aiMonthly,
        icon: Sparkles,
        tone: 'bg-violet-100/80 text-violet-600 dark:bg-violet-950/70 dark:text-violet-300',
        target: 'billing',
      },
    ];
  }, [data, schoolRows.length, setup, aiUsage]);

  const recentActivities = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      sub: string;
      icon: React.ComponentType<{ className?: string }>;
      tone: string;
      onClick: () => void;
    }> = [];

    if (schoolRows.length > 0) {
      const s0 = schoolRows[0];
      items.push({
        id: 'school-' + s0.id,
        title:
          s0.status === 'ACTIVE'
            ? `${s0.name} siap beroperasi`
            : `Onboarding ${s0.name} (${s0.doneCount}/${s0.totalCount})`,
        sub: `${schoolRows.length} unit sekolah terdaftar`,
        icon: Building2,
        tone: 'bg-amber-100/80 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
        onClick: () => {
          setSection('schools');
          setSelectedSchoolId(s0.id);
          void loadSchoolConnectors(s0.id);
        },
      });
    }

    if (Array.isArray(setup?.users) && setup.users.length > 0) {
      const activeUsers = setup.users.filter((u: any) => u.status === 'ACTIVE').length;
      items.push({
        id: 'users-summary',
        title: `${activeUsers} pengguna aktif di yayasan`,
        sub: `Total ${setup.users.length} akun yayasan & sekolah`,
        icon: UserPlus,
        tone: 'bg-indigo-100/80 text-[#5224CC] dark:bg-indigo-950/70 dark:text-indigo-300',
        onClick: () => navigateTo('users'),
      });
    }

    if (invoices.length > 0) {
      const latest = invoices[0];
      items.push({
        id: 'inv-' + latest.id,
        title: `Tagihan ${latest.addonKind ? `Add-on ${latest.addonKind}` : latest.plan} · ${latest.status}`,
        sub: `${money(latest.amount)} · ${latest.billingCycle || 'MONTHLY'}`,
        icon: Receipt,
        tone: 'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
        onClick: () => navigateTo('billing'),
      });
    } else if (data?.plan?.name) {
      items.push({
        id: 'plan-active',
        title: `Paket ${data.plan.name} aktif`,
        sub: data?.subscription?.periodEnd
          ? `Berlaku hingga ${formatShortDate(data.subscription.periodEnd)}`
          : 'Langganan workspace yayasan',
        icon: Crown,
        tone: 'bg-emerald-100/80 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
        onClick: () => navigateTo('billing'),
      });
    }

    if (tickets.length > 0) {
      const t0 = tickets[0];
      items.push({
        id: 'tkt-' + t0.id,
        title: `Tiket: ${t0.subject}`,
        sub: `Status ${t0.status} · ${t0.priority || 'NORMAL'}`,
        icon: LifeBuoy,
        tone: 'bg-sky-100/80 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
        onClick: () => navigateTo('support'),
      });
    }

    return items.slice(0, 3);
  }, [schoolRows, setup, invoices, data, tickets]);

  const connectedIntegrationsCount = useMemo(() => {
    const raw: any = integrations || {};
    if (Array.isArray(raw.providers)) {
      return raw.providers.filter(
        (p: any) => p.status === 'READY' || p.status === 'ACTIVE' || p.configured === true
      ).length;
    }
    return [raw.sso?.configured, raw.midtrans?.configured, raw.storage?.configured, raw.clamav?.configured].filter(
      Boolean
    ).length;
  }, [integrations]);

  const allUsers: any[] = useMemo(() => (Array.isArray(setup?.users) ? setup.users : []), [setup]);
  const yayasanUsersCount = useMemo(
    () => allUsers.filter(m => !m.schoolId || m.role === 'YAYASAN_ADMIN').length,
    [allUsers]
  );
  const schoolUsersCount = allUsers.length - yayasanUsersCount;

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return allUsers.filter((m: any) => {
      const isFoundation = !m.schoolId || m.role === 'YAYASAN_ADMIN';
      if (userScope === 'foundation' && !isFoundation) return false;
      if (userScope === 'school' && isFoundation) return false;
      if (!q) return true;
      const name = String(m.user?.name || '').toLowerCase();
      const email = String(m.user?.email || '').toLowerCase();
      const rawRole = String(m.role || '').toLowerCase();
      const labelRole = String(ROLE_LABEL_ID[m.role] || '').toLowerCase();
      return name.includes(q) || email.includes(q) || rawRole.includes(q) || labelRole.includes(q);
    });
  }, [allUsers, userScope, userSearch]);

  const notifications = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      detail: string;
      tone: string;
      icon: React.ComponentType<{ className?: string }>;
      onClick: () => void;
    }> = [];

    invoices
      .filter((i: any) => i.status === 'PENDING')
      .forEach((inv: any) => {
        items.push({
          id: 'inv-' + inv.id,
          title: `Tagihan ${inv.addonKind ? `Add-on ${inv.addonKind}` : inv.plan} menunggu pembayaran`,
          detail: `${money(inv.amount)} · Status PENDING`,
          tone: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
          icon: Receipt,
          onClick: () => navigateTo('billing'),
        });
      });

    tickets
      .filter((t: any) => t.status === 'OPEN')
      .forEach((tkt: any) => {
        items.push({
          id: 'tkt-' + tkt.id,
          title: `Tiket dukungan terbuka: ${tkt.subject}`,
          detail: `Prioritas ${tkt.priority || 'NORMAL'} · Ketuk untuk melihat balasan`,
          tone: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
          icon: LifeBuoy,
          onClick: () => navigateTo('support'),
        });
      });

    domains
      .filter((d: any) => d.status !== 'VERIFIED')
      .forEach((dom: any) => {
        items.push({
          id: 'dom-' + dom.id,
          title: `Domain ${dom.domain} menunggu verifikasi DNS`,
          detail: 'Tambahkan TXT record di Pengaturan Yayasan',
          tone: 'bg-indigo-100 text-[#5224CC] dark:bg-indigo-950/70 dark:text-indigo-300',
          icon: Globe,
          onClick: () => navigateTo('settings'),
        });
      });

    schoolRows
      .filter(s => s.status === 'PROCESS')
      .forEach(s => {
        items.push({
          id: 'ob-' + s.id,
          title: `Onboarding ${s.name} belum selesai`,
          detail: `${s.doneCount}/${s.totalCount} langkah kesiapan terpenuhi`,
          tone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
          icon: Clock,
          onClick: () => {
            setNotifOpen(false);
            setSection('schools');
            setSelectedSchoolId(s.id);
            void loadSchoolConnectors(s.id);
          },
        });
      });

    return items;
  }, [invoices, tickets, domains, schoolRows]);

  const notifKey = notifications.map(n => n.id).join('|');
  const unreadNotifCount = notifKey && seenNotifKey === notifKey ? 0 : notifications.length;

  const handleOpenSchoolPortal = () => {
    setDrawerOpen(false);
    setProfileOpen(false);
    setNotifOpen(false);
    const firstSchoolId = schoolRows[0]?.id || setup?.schools?.[0]?.id;
    if (owner && onOpenSchool && firstSchoolId) {
      onOpenSchool(firstSchoolId);
      return;
    }
    onClose();
  };

  const tenantDisplayName = data?.settings?.displayName || data?.tenant?.name || 'Workspace Yayasan';
  const accountDisplayName = userName || (owner ? 'Admin Yayasan' : ROLE_LABEL_ID[role] || 'Pengguna');
  const accountEmail = userEmail || (owner ? 'Akun Pengelola Yayasan' : '');
  const periodEndLabel = formatShortDate(data?.subscription?.periodEnd);
  const isMoreSectionActive = ['integrations', 'security', 'support', 'settings'].includes(section);

  const mobileBottomItems = owner
    ? [
        { id: 'overview', label: 'Beranda', icon: Home },
        { id: 'schools', label: 'Sekolah', icon: Building2 },
        { id: 'users', label: 'Pengguna', icon: Users },
        { id: 'billing', label: 'Billing', icon: CreditCard },
        { id: 'more', label: 'Lainnya', icon: Menu },
      ]
    : [
        { id: 'overview', label: 'Beranda', icon: Home },
        ...(canSeeIntegrations ? [{ id: 'integrations', label: 'Integrasi', icon: Plug }] : []),
        { id: 'security', label: 'Keamanan', icon: ShieldCheck },
        { id: 'support', label: 'Dukungan', icon: LifeBuoy },
        { id: 'more', label: 'Lainnya', icon: Menu },
      ];

  return (
    <main className="min-h-screen overflow-x-clip bg-[#F6F5FC] text-slate-900 dark:bg-[#0B101D] dark:text-slate-100">
      {/* Compact Sticky Top App Bar (<= 54px on Mobile) */}
      <header className="sticky top-0 z-30 border-b border-indigo-100/80 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#111827]/95">
        <div className="mx-auto flex h-[54px] max-w-6xl items-center justify-between gap-2 px-3.5 sm:h-16 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <EdumoraMark className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
            <div className="min-w-0 leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-extrabold tracking-tight text-[#1E164B] sm:text-base dark:text-white">
                  Edumora SaaS
                </span>
                {demo && (
                  <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                    Demo
                  </span>
                )}
              </div>
              <p className="truncate text-[11px] font-medium text-slate-500 sm:text-xs dark:text-slate-400">
                {tenantDisplayName}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Notification Bell (Opens real Notification Center on Mobile & Desktop) */}
            <button
              type="button"
              aria-label="Buka pusat notifikasi"
              aria-expanded={notifOpen}
              onClick={() => {
                setProfileOpen(false);
                setDrawerOpen(false);
                setNotifOpen(prev => !prev);
              }}
              className={`relative inline-flex h-9 w-9 items-center justify-center rounded-xl border transition cursor-pointer ${
                notifOpen
                  ? 'border-[#5B2ED6] bg-indigo-50 text-[#5224CC] dark:bg-indigo-950/70 dark:text-indigo-200'
                  : 'border-indigo-100/80 bg-[#FAF9FE] text-slate-700 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <Bell className="h-4 w-4" />
              {unreadNotifCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900">
                  {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                </span>
              )}
            </button>

            {/* Profile Account Button (Opens dedicated Account & Profile Sheet — separate from Lainnya drawer) */}
            <button
              type="button"
              aria-label="Buka profil akun"
              aria-expanded={profileOpen}
              onClick={() => {
                setNotifOpen(false);
                setDrawerOpen(false);
                setProfileOpen(prev => !prev);
              }}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition cursor-pointer ${
                profileOpen
                  ? 'border-[#5B2ED6] bg-[#5224CC] text-white'
                  : 'border-indigo-100/80 bg-[#FAF9FE] text-[#5224CC] hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-indigo-300'
              }`}
            >
              <UserCircle2 className="h-5 w-5" />
            </button>

            {/* Desktop action buttons (includes exact 'Keluar' button for E2E) */}
            <button
              type="button"
              onClick={handleOpenSchoolPortal}
              className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5224CC] to-[#7240F0] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:brightness-105 cursor-pointer"
            >
              <Building2 className="h-3.5 w-3.5" />
              Buka Sekolah
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="hidden sm:inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-rose-950/40 dark:hover:text-rose-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl space-y-4 px-3.5 pt-3.5 pb-24 sm:px-6 sm:py-5 sm:pb-10">
        {/* Desktop Horizontal Segmented Navigation Bar (Exact E2E Button Labels) */}
        <nav
          aria-label="Navigasi SaaS"
          className="hidden sm:flex gap-1.5 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {tabs.map(([id, label, Icon]) => {
            const active = section === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => navigateTo(id)}
                className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#5224CC] to-[#6F3EEB] text-white shadow-sm shadow-indigo-500/20'
                    : 'border border-indigo-100/90 bg-white text-slate-600 hover:bg-indigo-50/70 hover:text-[#3B1AA8] dark:border-slate-800 dark:bg-[#141C2B] dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        {/* Inline Feedback Banners */}
        {error && (
          <p
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-medium text-rose-800 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
          >
            {error}
          </p>
        )}
        {notice && (
          <p
            role="status"
            className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs sm:text-sm font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200"
          >
            {notice}
          </p>
        )}

        {!data ? (
          <div className={cardCls + ' flex items-center gap-3 py-8 text-sm text-slate-500'}>
            <RefreshCw className="h-4 w-4 animate-spin text-[#5B2ED6]" />
            Memuat data workspace…
          </div>
        ) : (
          <>
            {/* ==============================================================
                SCREEN 1: BERANDA (WORKSPACE YAYASAN)
                ============================================================== */}
            {show('overview') && (
              <div className="space-y-4">
                {/* Royal Indigo Hero Card (Preserves exact H1 "Workspace & Langganan") */}
                <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4D22C3] via-[#6332DD] to-[#8350F8] p-4 sm:p-6 text-white shadow-md shadow-indigo-500/15">
                  <div className="relative z-10 flex items-center justify-between gap-3">
                    <div className="min-w-0 max-w-lg space-y-1.5">
                      {owner && data.plan?.name && (
                        <div className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-indigo-50 backdrop-blur-xs">
                          <Crown className="h-3 w-3 text-amber-300" />
                          <span>{data.plan.name}</span>
                          <span>·</span>
                          <span>
                            {data.active ? 'Aktif' : 'Nonaktif'}
                            {periodEndLabel ? ` s.d. ${periodEndLabel}` : ''}
                          </span>
                        </div>
                      )}
                      <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                        {owner ? 'Workspace & Langganan' : 'Pengaturan akun'}
                      </h1>
                      <p className="text-xs leading-relaxed text-indigo-100/95 sm:text-sm">
                        {owner
                          ? 'Kelola seluruh sekolah, pengguna, layanan, dan integrasi Edumora dalam satu tempat.'
                          : 'Kelola keamanan akun, hak data pribadi, dan tiket dukungan Anda.'}
                      </p>
                    </div>
                    <FoundationHeroIllustration className="h-24 w-28 shrink-0 sm:h-28 sm:w-40" />
                  </div>
                </section>

                {owner ? (
                  <>
                    {/* 2x2 KPI Grid (4 cols on sm+) matching Screen 1 */}
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
                      {kpiCards.map(({ key, label, value, limit, icon: Icon, tone, target }) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => navigateTo(target)}
                          className="flex items-center gap-3 rounded-2xl border border-indigo-100/90 bg-white p-3 sm:p-3.5 text-left shadow-2xs transition hover:border-indigo-300 active:scale-[0.99] dark:border-slate-800 dark:bg-[#141C2B] cursor-pointer"
                        >
                          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                            <Icon className="h-5 w-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-mono text-xl font-extrabold leading-tight tabular-nums text-[#1E164B] dark:text-white">
                              {value.toLocaleString('id-ID')}
                              {typeof limit === 'number' && limit > 0 && (
                                <span className="ml-0.5 text-[11px] font-medium text-slate-400">
                                  /{limit}
                                </span>
                              )}
                            </p>
                            <p className="truncate text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                              {label}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>

                    {/* Two-Column Split: Aktivitas Terbaru + Kesehatan Layanan matching Screen 1 */}
                    <div className="grid gap-4 lg:grid-cols-2">
                      {/* Aktivitas Terbaru */}
                      <section className={cardCls + ' space-y-3'}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Activity className="h-4 w-4 text-[#5B2ED6] dark:text-indigo-400" />
                            <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
                              Aktivitas Terbaru
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => navigateTo('schools')}
                            className="inline-flex items-center gap-0.5 text-xs font-bold text-[#5B2ED6] hover:underline dark:text-indigo-400 cursor-pointer"
                          >
                            <span>Lihat Semua</span>
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {recentActivities.length === 0 ? (
                          <p className="py-4 text-center text-xs text-slate-500">
                            Belum ada aktivitas terbaru pada workspace ini.
                          </p>
                        ) : (
                          <div className="space-y-2">
                            {recentActivities.map(act => {
                              const Icon = act.icon;
                              return (
                                <button
                                  key={act.id}
                                  type="button"
                                  onClick={act.onClick}
                                  className="flex min-h-[56px] w-full items-center justify-between gap-2.5 rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] px-3 py-2 text-left transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/70 cursor-pointer"
                                >
                                  <div className="flex min-w-0 items-center gap-3">
                                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${act.tone}`}>
                                      <Icon className="h-4 w-4" />
                                    </span>
                                    <div className="min-w-0">
                                      <p className="truncate text-xs sm:text-sm font-bold text-[#1E164B] dark:text-white">
                                        {act.title}
                                      </p>
                                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                        {act.sub}
                                      </p>
                                    </div>
                                  </div>
                                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </section>

                      {/* Kesehatan Layanan (Real Computed Status — Zero Fake Latency) */}
                      <section className={cardCls + ' flex flex-col justify-between space-y-3'}>
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <ShieldCheck className="h-4 w-4 text-[#5B2ED6] dark:text-indigo-400" />
                              <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
                                Kesehatan Layanan
                              </h2>
                            </div>
                            <button
                              type="button"
                              onClick={() => navigateTo('integrations')}
                              className="text-xs font-bold text-[#5B2ED6] hover:underline dark:text-indigo-400 cursor-pointer"
                            >
                              Detail →
                            </button>
                          </div>

                          <div
                            className={`flex items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-bold ${
                              data.active
                                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                            }`}
                          >
                            <CheckCircle2 className="h-4 w-4 shrink-0" />
                            <span>
                              {data.active ? 'Semua sistem berjalan normal' : 'Status langganan perlu peninjauan'}
                            </span>
                          </div>

                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => navigateTo('billing')}
                              className="rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] p-2.5 text-left transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/70 cursor-pointer"
                            >
                              <p className="text-[11px] font-semibold text-slate-500">Aplikasi</p>
                              <p className={`mt-0.5 text-xs font-extrabold ${data.active ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700'}`}>
                                {data.active ? 'Aktif' : 'Tunda'}
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() => navigateTo('integrations')}
                              className="rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] p-2.5 text-left transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/70 cursor-pointer"
                            >
                              <p className="text-[11px] font-semibold text-slate-500">Integrasi</p>
                              <p className="mt-0.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                                {connectedIntegrationsCount > 0 ? `${connectedIntegrationsCount} Aktif` : 'Siap'}
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() => navigateTo('security')}
                              className="rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] p-2.5 text-left transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/70 cursor-pointer"
                            >
                              <p className="text-[11px] font-semibold text-slate-500">Keamanan</p>
                              <p className="mt-0.5 text-xs font-extrabold text-[#5224CC] dark:text-indigo-300">
                                {mfaEnabled ? 'MFA Aktif' : 'Standar'}
                              </p>
                            </button>
                          </div>
                        </div>

                        {/* Quick Action Strip inside card */}
                        <div className="flex flex-wrap items-center gap-2 border-t border-indigo-50 pt-3 dark:border-slate-800">
                          <button
                            type="button"
                            onClick={handleOpenSchoolPortal}
                            className={primaryBtnCls + ' flex-1 text-xs min-h-[38px]'}
                          >
                            <Building2 className="h-3.5 w-3.5" />
                            <span>Buka Portal Sekolah</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={handleExportJson}
                            className={secondaryBtnCls + ' text-xs min-h-[38px]'}
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Ekspor</span>
                          </button>
                        </div>
                      </section>
                    </div>

                    {/* Akses Cepat + Edumora AI Banner */}
                    <div className="grid gap-4 lg:grid-cols-2">
                      <section className={cardCls + ' space-y-3'}>
                        <div className="flex items-center gap-1.5">
                          <Zap className="h-4 w-4 text-[#5B2ED6] dark:text-indigo-400" />
                          <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
                            Akses Cepat
                          </h2>
                        </div>
                        <div className="grid grid-cols-4 gap-2 sm:gap-2.5">
                          {[
                            {
                              label: 'Tambah Sekolah',
                              icon: Plus,
                              onClick: () => {
                                setShowAddSchool(true);
                                navigateTo('schools');
                              },
                            },
                            {
                              label: 'Atur Branding',
                              icon: Palette,
                              onClick: () => {
                                setShowBrandingForm(true);
                                navigateTo('settings');
                              },
                            },
                            {
                              label: 'Kelola Domain',
                              icon: Globe,
                              onClick: () => {
                                setShowDomainForm(true);
                                navigateTo('settings');
                              },
                            },
                            {
                              label: 'Undang Akun',
                              icon: UserPlus,
                              onClick: () => {
                                setUserTool('invite');
                                navigateTo('users');
                              },
                            },
                          ].map(({ label, icon: Icon, onClick }) => (
                            <button
                              key={label}
                              type="button"
                              onClick={onClick}
                              className="flex min-h-[82px] flex-col items-center justify-center gap-1.5 rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] px-1.5 py-2.5 text-center transition hover:border-indigo-300 hover:bg-indigo-50/70 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900/70 cursor-pointer"
                            >
                              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#5B2ED6] shadow-2xs dark:bg-indigo-950/80 dark:text-indigo-300">
                                <Icon className="h-4 w-4" />
                              </span>
                              <span className="text-[11px] font-bold leading-tight text-[#1E164B] dark:text-slate-200">
                                {label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </section>

                      <section className="relative flex items-center justify-between gap-3 overflow-hidden rounded-3xl bg-gradient-to-r from-[#4E23C4] via-[#6937E5] to-[#8C5CF7] p-4 sm:p-5 text-white shadow-md shadow-indigo-500/15">
                        <div className="flex min-w-0 items-center gap-3">
                          <FoundationAiMascot className="h-14 w-14 shrink-0 sm:h-16 sm:w-16" />
                          <div className="min-w-0">
                            <h2 className="text-base font-extrabold leading-tight text-white">
                              Edumora AI
                            </h2>
                            <p className="mt-1 text-xs leading-snug text-indigo-100/95">
                              Bantu analisis data, rekomendasi pengelolaan, dan panduan operasional yayasan.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label="Buka Edumora AI"
                          onClick={() => {
                            if (onOpenAI) {
                              onOpenAI(
                                `Analisis ringkasan yayasan ${data.tenant?.name || ''}: ${kpiCards
                                  .map(k => `${k.label} ${k.value}`)
                                  .join(', ')}`
                              );
                            } else {
                              onClose();
                            }
                          }}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#5224CC] shadow-sm transition hover:bg-indigo-50 active:scale-95 cursor-pointer"
                        >
                          <ArrowRight className="h-5 w-5" />
                        </button>
                      </section>
                    </div>
                  </>
                ) : (
                  <section className={cardCls + ' space-y-2.5'}>
                    <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white">Akun Anda</h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {data.tenant?.name} · Paket {data.plan?.name}. Kelola autentikasi, privasi, dan bantuan melalui menu navigasi.
                    </p>
                    <button type="button" onClick={onClose} className={primaryBtnCls + ' text-xs'}>
                      <Building2 className="h-4 w-4" />
                      Kembali ke Portal Sekolah
                    </button>
                  </section>
                )}
              </div>
            )}

            {/* ==============================================================
                SCREEN 2 & 3: SEKOLAH & ONBOARDING + DETAIL SEKOLAH
                ============================================================== */}
            {owner && show('schools') && (
              <YayasanSchoolViews
                data={data}
                setup={setup}
                schoolRows={schoolRows}
                domains={domains}
                busy={busy}
                token={token}
                selectedSchoolId={selectedSchoolId}
                onSelectSchool={id => {
                  setSelectedSchoolId(id);
                  if (id) {
                    setSchoolConnectorSchoolId(id);
                    void loadSchoolConnectors(id);
                  }
                }}
                showAddSchool={showAddSchool}
                setShowAddSchool={setShowAddSchool}
                showBrandingForm={showBrandingForm}
                setShowBrandingForm={setShowBrandingForm}
                showDomainForm={showDomainForm}
                setShowDomainForm={setShowDomainForm}
                schoolConnectors={schoolConnectors}
                syncingConnectorId={syncingConnectorId}
                onLoadSchoolConnectors={id => void loadSchoolConnectors(id)}
                onSyncConnector={(sid, conn) => void handleSyncConnector(sid, conn)}
                onOpenSchool={onOpenSchool || (() => onClose())}
                onOpenSettings={() => navigateTo('settings')}
                onBackToOverview={() => navigateTo('overview')}
                api={api}
                run={run}
                notify={notify}
              />
            )}

            {/* ==============================================================
                DEDICATED SCREEN: PENGATURAN YAYASAN
                ============================================================== */}
            {owner && show('settings') && (
              <YayasanSettingsSection
                data={data}
                setup={setup}
                domains={domains}
                schoolCount={schoolRows.length}
                busy={busy}
                showBrandingForm={showBrandingForm}
                setShowBrandingForm={setShowBrandingForm}
                showDomainForm={showDomainForm}
                setShowDomainForm={setShowDomainForm}
                onExportJson={handleExportJson}
                onBack={() => navigateTo('overview')}
                api={api}
                run={run}
              />
            )}

            {/* ==============================================================
                SCREEN 4: PENGGUNA & AKSES
                ============================================================== */}
            {owner && setup && show('users') && (
              <div className="space-y-4">
                {/* Screen 4 Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => navigateTo('overview')}
                      className="inline-flex items-center gap-1.5 text-base sm:text-lg font-extrabold text-[#1E164B] hover:text-[#5B2ED6] dark:text-white cursor-pointer"
                    >
                      <ArrowLeft className="h-4 w-4 sm:hidden" />
                      <span>Pengguna &amp; Akses</span>
                    </button>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Kelola akun seluruh pengguna di lingkungan yayasan dan sekolah.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleExportJson}
                    className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-[#5B2ED6] hover:underline dark:text-indigo-400 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Ekspor data tenant (JSON)
                  </button>
                </div>

                {/* Primary CTA + Filter/Tools Toggle matching Screen 4 */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setUserTool(prev => (prev === 'invite' ? 'list' : 'invite'))}
                    className={primaryBtnCls + ' flex-1 sm:flex-none text-xs sm:text-sm'}
                  >
                    {userTool === 'invite' ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    <span>{userTool === 'invite' ? 'Kembali ke Direktori' : 'Undang Pengguna'}</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Alat manajemen akun dan akademik"
                    aria-expanded={showUserToolsBar}
                    onClick={() => setShowUserToolsBar(prev => !prev)}
                    className={`inline-flex h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition cursor-pointer ${
                      showUserToolsBar || userTool !== 'list'
                        ? 'border-[#5B2ED6] bg-indigo-50 text-[#5224CC] dark:bg-indigo-950/70 dark:text-indigo-200'
                        : 'border-indigo-100 bg-white text-slate-700 hover:bg-indigo-50/60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                    }`}
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    <span className="hidden sm:inline">Alat &amp; Setup</span>
                  </button>
                </div>

                {/* Collapsible Tools Strip (Buat Akun, Tahun Ajaran & Rombel, Impor Siswa) */}
                {(showUserToolsBar || userTool !== 'list') && (
                  <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {[
                      ['list', `Direktori (${allUsers.length})`],
                      ['invite', 'Undang Email'],
                      ['create', 'Buat Akun'],
                      ['academic', 'Tahun Ajaran & Rombel'],
                      ['import', 'Impor Siswa'],
                    ].map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setUserTool(id as any)}
                        className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                          userTool === id
                            ? 'bg-[#5B2ED6] text-white shadow-2xs'
                            : 'border border-indigo-100 bg-white text-slate-600 hover:bg-indigo-50 dark:border-slate-800 dark:bg-[#141C2B] dark:text-slate-300'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                {identityStatus && (
                  <p
                    role="status"
                    className="rounded-2xl bg-indigo-50 px-3.5 py-2.5 text-xs font-semibold text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200"
                  >
                    {identityStatus}
                  </p>
                )}

                {/* 1. Directory List with Scope Filter Pills & Initial Avatars matching Screen 4 */}
                {userTool === 'list' && (
                  <section className={cardCls + ' space-y-3'}>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        value={userSearch}
                        onChange={e => setUserSearch(e.target.value)}
                        placeholder="Cari nama, email, atau peran..."
                        className="w-full rounded-xl border border-indigo-100 bg-[#FAF9FE] py-2.5 pl-10 pr-3.5 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#5B2ED6] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                      />
                    </div>

                    {/* Segmented Scope Filter Pills matching Screen 4 */}
                    <div className="grid grid-cols-3 gap-1 rounded-2xl bg-[#F4F2FC] p-1 dark:bg-slate-900">
                      {[
                        ['all', `Semua (${allUsers.length})`],
                        ['foundation', `Yayasan (${yayasanUsersCount})`],
                        ['school', `Sekolah (${schoolUsersCount})`],
                      ].map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setUserScope(id as any)}
                          className={`min-h-[36px] rounded-xl px-2 text-xs font-bold transition cursor-pointer ${
                            userScope === id
                              ? 'bg-[#5B2ED6] text-white shadow-2xs'
                              : 'text-slate-600 hover:text-[#1E164B] dark:text-slate-300'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    {filteredUsers.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500">
                        Tidak ada pengguna sesuai pencarian atau filter ini.
                      </p>
                    ) : (
                      <>
                        {/* Mobile Avatar Card List matching Screen 4 */}
                        <div className="divide-y divide-indigo-50 sm:hidden dark:divide-slate-800">
                          {filteredUsers.map((m: any, idx: number) => {
                            const schoolName =
                              setup.schools?.find((s: any) => s.id === m.schoolId)?.name || 'Yayasan';
                            const nextStatus = m.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE';
                            const roleText = ROLE_LABEL_ID[m.role] || m.role;
                            const isActive = m.status === 'ACTIVE';
                            return (
                              <div
                                key={m.id}
                                className="flex items-center justify-between gap-2.5 py-3 first:pt-1 last:pb-1"
                              >
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <span
                                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${
                                      AVATAR_TONES[idx % AVATAR_TONES.length]
                                    }`}
                                  >
                                    {initialsOf(m.user?.name || m.user?.email || 'U')}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-bold text-[#1E164B] dark:text-white">
                                      {m.user?.name || 'Pengguna'}
                                    </p>
                                    <p className="truncate text-[11px] text-slate-500">
                                      {m.user?.email || '-'}
                                    </p>
                                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                      <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-[#5224CC] dark:bg-indigo-950/80 dark:text-indigo-300">
                                        {roleText}
                                      </span>
                                      <span className="truncate text-[10px] text-slate-500">{schoolName}</span>
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() =>
                                    run(() =>
                                      api(`/memberships/${m.id}/status`, 'PATCH', { status: nextStatus })
                                    )
                                  }
                                  className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                                    isActive
                                      ? 'border-rose-200 bg-white text-rose-700 dark:border-rose-900 dark:bg-slate-900 dark:text-rose-300'
                                      : 'border-emerald-200 bg-white text-emerald-700 dark:border-emerald-900 dark:bg-slate-900 dark:text-emerald-300'
                                  }`}
                                >
                                  {isActive ? 'Nonaktif' : 'Aktifkan'}
                                </button>
                              </div>
                            );
                          })}
                        </div>

                        {/* Desktop Clean Table with Avatars */}
                        <div className="hidden overflow-x-auto rounded-2xl border border-indigo-100/80 sm:block dark:border-slate-800">
                          <table className="w-full text-left text-xs">
                            <thead className="border-b border-indigo-100 bg-[#FAF9FE] font-mono text-[10px] uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                              <tr>
                                <th className="px-3.5 py-2.5">Pengguna</th>
                                <th className="px-3.5 py-2.5">Peran</th>
                                <th className="px-3.5 py-2.5">Unit</th>
                                <th className="px-3.5 py-2.5">Status</th>
                                <th className="px-3.5 py-2.5 text-right">Aksi</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-indigo-50 dark:divide-slate-800">
                              {filteredUsers.map((m: any, idx: number) => {
                                const schoolName =
                                  setup.schools?.find((s: any) => s.id === m.schoolId)?.name ||
                                  'Tingkat Yayasan';
                                const nextStatus = m.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE';
                                const roleText = ROLE_LABEL_ID[m.role] || m.role;
                                return (
                                  <tr key={m.id}>
                                    <td className="px-3.5 py-2.5">
                                      <div className="flex items-center gap-2.5">
                                        <span
                                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                                            AVATAR_TONES[idx % AVATAR_TONES.length]
                                          }`}
                                        >
                                          {initialsOf(m.user?.name || m.user?.email || 'U')}
                                        </span>
                                        <div>
                                          <div className="font-bold text-[#1E164B] dark:text-white">
                                            {m.user?.name || 'Pengguna'}
                                          </div>
                                          <div className="font-mono text-[11px] text-slate-500">
                                            {m.user?.email || '-'}
                                          </div>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="px-3.5 py-2.5">
                                      <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-[#5224CC] dark:bg-indigo-950/70 dark:text-indigo-300">
                                        {roleText}
                                      </span>
                                    </td>
                                    <td className="px-3.5 py-2.5 text-slate-600 dark:text-slate-300">
                                      {schoolName}
                                    </td>
                                    <td className="px-3.5 py-2.5">
                                      <span
                                        className={`font-mono text-[11px] font-bold ${
                                          m.status === 'ACTIVE'
                                            ? 'text-emerald-700 dark:text-emerald-400'
                                            : 'text-rose-700 dark:text-rose-400'
                                        }`}
                                      >
                                        {m.status}
                                      </span>
                                    </td>
                                    <td className="px-3.5 py-2.5 text-right">
                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() =>
                                          run(() =>
                                            api(`/memberships/${m.id}/status`, 'PATCH', {
                                              status: nextStatus,
                                            })
                                          )
                                        }
                                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer disabled:opacity-50 ${
                                          m.status === 'ACTIVE'
                                            ? 'border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300'
                                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300'
                                        }`}
                                      >
                                        {m.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan'}
                                      </button>
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </>
                    )}
                  </section>
                )}

                {/* 2. Invite by Email */}
                {userTool === 'invite' && (
                  <form
                    className={cardCls + ' space-y-3'}
                    onSubmit={e => {
                      const f = formObj(e);
                      const el = e.currentTarget;
                      void run(async () => {
                        const r = await api('/invitations', 'POST', f);
                        setIdentityStatus(
                          r.demoToken
                            ? 'Kode undangan demo: ' + r.demoToken
                            : 'Undangan masuk antrean email.'
                        );
                        el.reset();
                      });
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <UserPlus className="h-4 w-4 text-[#5B2ED6]" />
                      <h3 className="text-sm font-extrabold text-[#1E164B] dark:text-white">
                        Undang pengguna melalui email
                      </h3>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input type="email" name="email" required className={fieldCls} placeholder="Email pengguna" />
                      <select name="schoolId" className={fieldCls}>
                        {setup.schools.map((s: any) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                      <select name="role" className={fieldCls}>
                        {ASSIGNABLE_ROLES.map(r => (
                          <option key={r} value={r}>
                            {ROLE_LABEL_ID[r] || r}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button className={primaryBtnCls} disabled={busy}>
                        Kirim undangan
                      </button>
                      <button type="button" onClick={() => setUserTool('list')} className={secondaryBtnCls}>
                        Batal
                      </button>
                    </div>
                  </form>
                )}

                {/* 3. Create Account */}
                {userTool === 'create' && (
                  <form
                    className={cardCls + ' grid gap-2.5 sm:grid-cols-2'}
                    onSubmit={e => {
                      const f = formObj(e);
                      const el = e.currentTarget;
                      void run(async () => {
                        await api('/users', 'POST', f);
                        el.reset();
                        setUserTool('list');
                      }, 'Akun pengguna baru berhasil dibuat.');
                    }}
                  >
                    <h3 className="text-sm font-extrabold text-[#1E164B] dark:text-white sm:col-span-2">
                      Buat akun pengguna baru
                    </h3>
                    <label className="block text-xs font-semibold">
                      Sekolah
                      <select name="schoolId" className={fieldCls} required>
                        {setup.schools.map((s: any) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold">
                      Peran
                      <select className={fieldCls} name="role">
                        {ASSIGNABLE_ROLES.map(r => (
                          <option key={r} value={r}>
                            {ROLE_LABEL_ID[r] || r}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold">
                      Nama lengkap
                      <input className={fieldCls} name="name" required />
                    </label>
                    <label className="block text-xs font-semibold">
                      Email
                      <input className={fieldCls} type="email" name="email" required />
                    </label>
                    <label className="block text-xs font-semibold sm:col-span-2">
                      Sandi awal (min. 12 karakter)
                      <input className={fieldCls} type="password" minLength={12} name="password" required />
                    </label>
                    <div className="sm:col-span-2 space-y-1.5">
                      <div className="flex gap-2">
                        <button className={primaryBtnCls} disabled={busy}>
                          Buat akun
                        </button>
                        <button type="button" onClick={() => setUserTool('list')} className={secondaryBtnCls}>
                          Batal
                        </button>
                      </div>
                      <p className="text-xs text-slate-500">
                        Akun siswa/orang tua perlu relasi siswa yang diverifikasi sebelum portal dapat digunakan.
                      </p>
                    </div>
                  </form>
                )}

                {/* 4. Academic Years & Classrooms */}
                {userTool === 'academic' && (
                  <div className="grid gap-3.5 sm:grid-cols-2">
                    <form
                      className={cardCls + ' space-y-2.5'}
                      onSubmit={e => {
                        const f = formObj(e);
                        const el = e.currentTarget;
                        void run(async () => {
                          await api('/setup/year', 'POST', f);
                          el.reset();
                        }, 'Tahun ajaran tersimpan.');
                      }}
                    >
                      <h3 className="text-sm font-extrabold text-[#1E164B] dark:text-white">Tahun ajaran</h3>
                      <label className="block text-xs font-semibold">
                        Sekolah
                        <select className={fieldCls} name="schoolId" required>
                          {setup.schools.map((s: any) => (
                            <option value={s.id} key={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block text-xs font-semibold">
                          Tahun ajaran
                          <input className={fieldCls} name="name" placeholder="2026/2027" required />
                        </label>
                        <label className="block text-xs font-semibold">
                          Semester
                          <select className={fieldCls} name="semester">
                            <option>GANJIL</option>
                            <option>GENAP</option>
                          </select>
                        </label>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block text-xs font-semibold">
                          Tanggal mulai
                          <input className={fieldCls} type="date" name="startDate" required />
                        </label>
                        <label className="block text-xs font-semibold">
                          Tanggal selesai
                          <input className={fieldCls} type="date" name="endDate" required />
                        </label>
                      </div>
                      <button className={primaryBtnCls} disabled={busy}>
                        Simpan tahun ajaran
                      </button>
                    </form>

                    <form
                      className={cardCls + ' space-y-2.5'}
                      onSubmit={e => {
                        const f = formObj(e);
                        const el = e.currentTarget;
                        void run(async () => {
                          await api('/setup/classroom', 'POST', {
                            ...f,
                            gradeLevel: Number(f.gradeLevel),
                          });
                          el.reset();
                        }, 'Rombongan belajar berhasil dibuat.');
                      }}
                    >
                      <h3 className="text-sm font-extrabold text-[#1E164B] dark:text-white">
                        Rombongan belajar ({setup.classrooms.length} tersedia)
                      </h3>
                      <label className="block text-xs font-semibold">
                        Tahun ajaran
                        <select name="academicYearId" className={fieldCls} required>
                          {setup.years.map((y: any) => (
                            <option key={y.id} value={y.id}>
                              {setup.schools.find((s: any) => s.id === y.schoolId)?.name} · {y.name} {y.semester}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="block text-xs font-semibold">
                          Nama kelas
                          <input className={fieldCls} name="name" placeholder="5A" required />
                        </label>
                        <label className="block text-xs font-semibold">
                          Tingkat
                          <input className={fieldCls} type="number" name="gradeLevel" min={1} max={13} required />
                        </label>
                      </div>
                      <button className={primaryBtnCls} disabled={busy || !setup.years.length}>
                        Buat kelas
                      </button>
                    </form>
                  </div>
                )}

                {/* 5. Bulk Student Import */}
                {userTool === 'import' && (
                  <form
                    className={cardCls + ' space-y-2.5'}
                    onSubmit={e => {
                      const native = e.nativeEvent as SubmitEvent;
                      const f = formObj(e);
                      const preview = (native.submitter as HTMLButtonElement)?.value !== 'import';
                      void run(async () => {
                        const rows = csv
                          .trim()
                          .split(/\r?\n/)
                          .filter(Boolean)
                          .map(line => {
                            const [nis, nisn, fullName, gender] = line.split(';').map(v => v.trim());
                            return { nis, nisn, fullName, gender };
                          });
                        const response = await api('/setup/import-students', 'POST', {
                          classroomId: f.classroomId,
                          preview,
                          rows,
                        });
                        setImportMessage(
                          preview
                            ? 'Valid: ' + response.count + ' baris. Pilih impor untuk menyimpan.'
                            : 'Tersimpan: ' + response.count + ' siswa.'
                        );
                        if (!preview) setCsv('');
                      });
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <Upload className="h-4 w-4 text-[#5B2ED6]" />
                      <h3 className="text-sm font-extrabold text-[#1E164B] dark:text-white">Impor siswa massal</h3>
                    </div>
                    <label className="block text-xs font-semibold">
                      Kelas
                      <select className={fieldCls} name="classroomId" required>
                        {setup.classrooms.map((c: any) => (
                          <option value={c.id} key={c.id}>
                            {setup.schools.find((x: any) => x.id === c.schoolId)?.name} · {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="block text-xs font-semibold">
                      Data teks, satu siswa per baris (NIS; NISN; Nama; L/P)
                      <textarea
                        className={fieldCls}
                        value={csv}
                        onChange={e => {
                          setCsv(e.target.value);
                          setImportMessage('');
                        }}
                        rows={4}
                        required
                        placeholder="1001;00123456;Nama Siswa;L"
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        value="preview"
                        disabled={busy || !setup.classrooms.length}
                        className={secondaryBtnCls}
                      >
                        Validasi
                      </button>
                      <button
                        value="import"
                        disabled={busy || !setup.classrooms.length}
                        className={primaryBtnCls}
                      >
                        Impor siswa
                      </button>
                    </div>
                    {importMessage && (
                      <p role="status" className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {importMessage}
                      </p>
                    )}
                  </form>
                )}
              </div>
            )}

            {/* ==============================================================
                SCREEN 5: PAKET & BILLING
                ============================================================== */}
            {owner && show('billing') && (
              <YayasanBillingSection
                data={data}
                plans={plans}
                entitlements={entitlements}
                quote={quote}
                setQuote={setQuote}
                couponCode={couponCode}
                setCouponCode={setCouponCode}
                catalog={catalog}
                selectedAddon={selectedAddon}
                setSelectedAddon={setSelectedAddon}
                addonQty={addonQty}
                setAddonQty={setAddonQty}
                addons={addons}
                aiUsage={aiUsage}
                invoices={invoices}
                busy={busy}
                onBack={() => navigateTo('overview')}
                api={api}
                run={run}
              />
            )}

            {/* ==============================================================
                SCREEN 6: INTEGRASI
                ============================================================== */}
            {canSeeIntegrations && show('integrations') && (
              <YayasanIntegrationsSection
                token={token}
                role={role}
                owner={owner}
                integrations={integrations}
                setIntegrations={setIntegrations}
                setup={setup}
                schoolConnectorSchoolId={schoolConnectorSchoolId}
                setSchoolConnectorSchoolId={setSchoolConnectorSchoolId}
                schoolConnectors={schoolConnectors}
                syncingConnectorId={syncingConnectorId}
                onLoadSchoolConnectors={id => void loadSchoolConnectors(id)}
                onSyncConnector={(sid, conn) => void handleSyncConnector(sid, conn)}
                onBack={() => navigateTo('overview')}
              />
            )}

            {/* ==============================================================
                SCREEN 7: KEAMANAN & PRIVASI
                ============================================================== */}
            {show('security') && (
              <YayasanSecuritySection
                token={token}
                owner={owner}
                mfaEnabled={mfaEnabled}
                setMfaEnabled={setMfaEnabled}
                securitySecret={securitySecret}
                setSecuritySecret={setSecuritySecret}
                recoveryCodes={recoveryCodes}
                setRecoveryCodes={setRecoveryCodes}
                identityStatus={identityStatus}
                setIdentityStatus={setIdentityStatus}
                privacy={privacy}
                revokeDraft={revokeDraft}
                setRevokeDraft={setRevokeDraft}
                busy={busy}
                onExportJson={handleExportJson}
                onGoUsers={() => navigateTo(owner ? 'users' : 'overview')}
                onBack={() => navigateTo('overview')}
                api={api}
                run={run}
              />
            )}

            {/* ==============================================================
                SCREEN 8: DUKUNGAN YAYASAN
                ============================================================== */}
            {show('support') && (
              <YayasanSupportSection
                tickets={tickets}
                replyTicketId={replyTicketId}
                setReplyTicketId={setReplyTicketId}
                replyDraft={replyDraft}
                setReplyDraft={setReplyDraft}
                busy={busy}
                onOpenAI={onOpenAI}
                onNavigate={sec => navigateTo(sec)}
                onBack={() => navigateTo('overview')}
                api={api}
                run={run}
              />
            )}
          </>
        )}
      </div>

      {/* ====================================================================
          SCREEN 9A: MOBILE FIXED 5-TAB BOTTOM NAVIGATION BAR (sm:hidden)
          ==================================================================== */}
      <nav
        aria-label="Navigasi bawah yayasan"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-indigo-100/90 bg-white/95 backdrop-blur-md sm:hidden dark:border-slate-800 dark:bg-[#111827]/95"
      >
        <div className="mx-auto grid h-[60px] max-w-md grid-cols-5 items-center px-1">
          {mobileBottomItems.map(item => {
            const Icon = item.icon;
            const active =
              item.id === 'more'
                ? drawerOpen || (owner && isMoreSectionActive)
                : section === item.id && !drawerOpen;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  if (item.id === 'more') {
                    setDrawerOpen(prev => !prev);
                  } else {
                    navigateTo(item.id);
                  }
                }}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-bold transition cursor-pointer ${
                  active
                    ? 'bg-indigo-50/90 text-[#5224CC] dark:bg-indigo-950/70 dark:text-indigo-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'stroke-[2.4]' : 'stroke-[2]'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* ====================================================================
          SCREEN 9B: SLIDE-OVER NAVIGATION DRAWER ("LAINNYA")
          ==================================================================== */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi yayasan"
          className="fixed inset-0 z-50 flex justify-end bg-[#1E164B]/45 backdrop-blur-[2px]"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="flex h-full w-[84%] max-w-[310px] flex-col justify-between overflow-y-auto rounded-l-3xl bg-white p-4 shadow-2xl dark:bg-[#141C2B]"
            onClick={e => e.stopPropagation()}
          >
            <div className="space-y-4">
              {/* Foundation Profile Header matching Screen 9 */}
              <div className="flex items-start justify-between gap-2 border-b border-indigo-100/80 pb-3.5 dark:border-slate-800">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-100/90 text-[#5224CC] dark:bg-indigo-950 dark:text-indigo-300">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-[#1E164B] dark:text-white">
                      {tenantDisplayName}
                    </p>
                    <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {schoolRows.length} Sekolah · {data?.plan?.name || 'SaaS'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Tutup menu"
                  onClick={() => setDrawerOpen(false)}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* All 7 Sections matching Screen 9 */}
              <div className="space-y-1">
                {tabs.map(([id, label, Icon]) => {
                  const active = section === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => navigateTo(id)}
                      className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl px-3 py-2 text-left text-sm font-bold transition cursor-pointer ${
                        active
                          ? 'bg-indigo-50 text-[#5224CC] dark:bg-indigo-950/80 dark:text-indigo-200'
                          : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Secondary Foundation Shortcuts (Distinct from Sekolah & Onboarding) */}
              <div className="space-y-1 border-t border-indigo-100/80 pt-3 dark:border-slate-800">
                {owner && (
                  <button
                    type="button"
                    onClick={() => navigateTo('settings')}
                    className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left text-sm font-bold transition cursor-pointer ${
                      section === 'settings'
                        ? 'bg-indigo-50 text-[#5224CC] dark:bg-indigo-950/80 dark:text-indigo-200'
                        : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Settings className="h-4 w-4 shrink-0" />
                      Pengaturan Yayasan
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenSchoolPortal}
                  className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left text-sm font-bold text-[#5224CC] hover:bg-indigo-50/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50 cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Building2 className="h-4 w-4" />
                    Buka Portal Sekolah
                  </span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Bottom Logout Button matching Screen 9 */}
            <div className="pt-4">
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onLogout();
                }}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50/80 px-4 py-2.5 text-sm font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Keluar</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ====================================================================
          DEDICATED NOTIFICATION CENTER POPOVER (BELL BUTTON)
          ==================================================================== */}
      {notifOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pusat notifikasi yayasan"
          className="fixed inset-0 z-50 flex items-start justify-end bg-[#1E164B]/30 p-3 pt-16 backdrop-blur-[1px] sm:p-6 sm:pt-[72px]"
          onClick={() => setNotifOpen(false)}
        >
          <section
            className="w-full max-w-sm overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#141C2B]"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 border-b border-indigo-100/80 px-4 py-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-[#5B2ED6] dark:text-indigo-400" />
                <h2 className="text-sm font-extrabold text-[#1E164B] dark:text-white">
                  Notifikasi Yayasan
                </h2>
                {notifications.length > 0 && (
                  <span className="rounded-md bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                    {notifications.length}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={busy}
                  aria-label="Segarkan notifikasi"
                  onClick={() => run(async () => {}, 'Notifikasi diperbarui.')}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:bg-indigo-50 hover:text-[#5B2ED6] dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  aria-label="Tutup notifikasi"
                  onClick={() => setNotifOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-3 space-y-2">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center gap-1.5 py-7 text-center">
                  <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                  <p className="text-xs font-bold text-[#1E164B] dark:text-white">
                    Semua terkendali
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Tidak ada tagihan tertunda, tiket terbuka, atau domain menunggu verifikasi.
                  </p>
                </div>
              ) : (
                notifications.map(item => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className="flex w-full items-center justify-between gap-2.5 rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] p-2.5 text-left transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/70 cursor-pointer"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.tone}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1E164B] dark:text-white line-clamp-2">
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-500">
                            {item.detail}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-indigo-100/80 bg-[#FAF9FE] px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900/70">
              {unreadNotifCount > 0 ? (
                <button
                  type="button"
                  onClick={() => setSeenNotifKey(notifKey)}
                  className="text-xs font-bold text-[#5B2ED6] hover:underline dark:text-indigo-400 cursor-pointer"
                >
                  Tandai sudah dibaca
                </button>
              ) : (
                <span className="text-[11px] text-slate-500">Semua notifikasi telah dilihat</span>
              )}
              <button
                type="button"
                onClick={() => navigateTo('support')}
                className="text-xs font-bold text-slate-600 hover:text-[#5B2ED6] dark:text-slate-300 cursor-pointer"
              >
                Pusat Dukungan →
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ====================================================================
          DEDICATED ACCOUNT & PROFILE SHEET (PROFILE ICON — SEPARATE FROM LAINNYA)
          ==================================================================== */}
      {profileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Profil dan akun pengguna"
          className="fixed inset-0 z-50 flex items-start justify-end bg-[#1E164B]/30 p-3 pt-16 backdrop-blur-[1px] sm:p-6 sm:pt-[72px]"
          onClick={() => setProfileOpen(false)}
        >
          <section
            className="w-full max-w-xs overflow-hidden rounded-3xl border border-indigo-100 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#141C2B]"
            onClick={e => e.stopPropagation()}
          >
            {/* Account Identity Header */}
            <div className="bg-gradient-to-br from-[#4D22C3] to-[#7442F2] p-4 text-white">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/95 text-sm font-extrabold text-[#4D22C3] shadow-xs">
                    {initialsOf(accountDisplayName)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold">{accountDisplayName}</p>
                    {accountEmail && (
                      <p className="truncate text-[11px] text-indigo-100/90">{accountEmail}</p>
                    )}
                    <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold">
                      <span>{ROLE_LABEL_ID[role] || role}</span>
                      <span>·</span>
                      <span>{mfaEnabled ? 'MFA Aktif' : 'MFA Standar'}</span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Tutup profil akun"
                  onClick={() => setProfileOpen(false)}
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white/15 text-white hover:bg-white/25 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Account-Focused Actions (NOT the 7-tab workspace menu) */}
            <div className="p-2.5 space-y-1">
              <button
                type="button"
                onClick={() => navigateTo('security')}
                className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-indigo-50/70 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <KeyRound className="h-4 w-4 text-[#5B2ED6]" />
                  Keamanan Akun &amp; MFA
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>

              {owner && (
                <button
                  type="button"
                  onClick={() => navigateTo('settings')}
                  className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-indigo-50/70 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <span className="flex items-center gap-2.5">
                    <Settings className="h-4 w-4 text-[#5B2ED6]" />
                    Pengaturan Yayasan
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </button>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setProfileOpen(false);
                  void run(async () => {}, 'Data workspace diperbarui.');
                }}
                className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left text-xs font-bold text-slate-700 hover:bg-indigo-50/70 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <RefreshCw className={`h-4 w-4 text-[#5B2ED6] ${busy ? 'animate-spin' : ''}`} />
                  Segarkan Data Workspace
                </span>
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </button>

              <button
                type="button"
                onClick={handleOpenSchoolPortal}
                className="flex min-h-[42px] w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 text-left text-xs font-bold text-[#5224CC] hover:bg-indigo-50/70 dark:text-indigo-300 dark:hover:bg-indigo-950/50 cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Building2 className="h-4 w-4" />
                  Buka Portal Sekolah
                </span>
                <ChevronRight className="h-4 w-4 text-indigo-400" />
              </button>

              <div className="border-t border-indigo-100/80 pt-2 mt-1 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onLogout();
                  }}
                  className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50/80 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Keluar dari Akun</span>
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

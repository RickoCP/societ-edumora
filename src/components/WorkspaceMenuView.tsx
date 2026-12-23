import React, { Suspense, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  BookOpen,
  Building2,
  Calendar,
  Clock,
  Globe,
  GraduationCap,
  HeartHandshake,
  Home,
  LayoutGrid,
  LogOut,
  Moon,
  Palette,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Sun,
  UserCog,
  Users,
  Wallet,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { schoolGroups, type TabId } from '../app/navigation.ts';
import { SchoolCampusBannerArt, StudentCharacterAvatar } from './ParentIllustrations.tsx';

export interface MenuNavItem {
  id: TabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface WorkspaceMenuViewProps {
  user: { name?: string; email?: string } | null;
  role: string;
  roleLabel: string;
  schoolName: string;
  tenantId: string;
  schoolId: string | null;
  token: string;
  demo: boolean;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenThemeModal: () => void;
  onOpenAccountSettings: () => void;
  onSyncData: () => void;
  syncingData: boolean;
  onLogout: () => void;
  onClose: () => void;
  currentTab: TabId;
  onSelectTab: (tab: TabId, recordId?: string) => void;
  allowedNavItems: MenuNavItem[];
  favorites: TabId[];
  recent: TabId[];
  onToggleFavorite: (tab: TabId) => void;
  students: Array<{ id: string; fullName: string; nis?: string; classroomName?: string }>;
  availableMemberships: Array<{
    id: string;
    tenantId: string;
    schoolId: string | null;
    role: string;
    schoolName?: string | null;
    tenantName?: string | null;
  }>;
  roleLabels: Record<string, string>;
  schoolOptions: Array<{ id: string; name: string }>;
  onSwitchSchool: (tenantId: string, schoolId: string | null, role: string) => void;
  onSwitchDemoUser: (email: string) => void;
  planModules: string[] | null;
  canSyncAttendance: boolean;
  offlineAttendanceCount: number;
  vaultReady: boolean;
  vaultError: string;
  syncingAttendance: boolean;
  onSyncAttendance: () => void;
  InboxComponent: React.ComponentType<{ token: string; schoolId: string }>;
  WorkspaceUtilitiesComponent: React.ComponentType<{
    token: string;
    schoolId: string;
    role: string;
    modules: string[];
    demo: boolean;
    currentTab: TabId;
    onNavigate: (tab: TabId, record?: string) => void;
  }>;
}

const DEMO_ACCOUNTS = [
  { email: 'ortu.sarah@gmail.com', label: 'Wali Murid — Sarah Marlina (SD Nusantara)' },
  { email: 'kepala.sd@yayasannusantara.org', label: 'Kepala Sekolah — SD Nusantara' },
  { email: 'guru.budi@yayasannusantara.org', label: 'Guru Kelas — Budi Pratama (5-A)' },
  { email: 'satpam.move@yayasannusantara.org', label: 'Petugas Gerbang Move — Bambang Suryono' },
  { email: 'supir.slamet@yayasannusantara.org', label: 'Pengemudi Shuttle — Pak Slamet (Armada 01)' },
  { email: 'pendamping.rini@yayasannusantara.org', label: 'Pendamping Shuttle — Ibu Rini Susanti' },
  { email: 'keuangan.maya@yayasannusantara.org', label: 'Keuangan Sekolah — Maya Puspita' },
  { email: 'kenji@siswa.yayasannusantara.org', label: 'Siswa — Kenji Pratama (5-A)' },
  { email: 'superadmin@edumora.com', label: 'Super Admin — Platform SaaS' },
  { email: 'kepala@mandiriharapan.sch.id', label: 'Tenant B — Sekolah Mandiri Harapan' },
];

type SchoolGroupId = (typeof schoolGroups)[number]['id'];

interface GroupStyleDef {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  cardCls: string;
  iconColor: string;
  tileIconBg: string;
}

const GROUP_STYLES: Record<SchoolGroupId, GroupStyleDef> = {
  academics: {
    title: 'Akademik',
    icon: GraduationCap,
    cardCls: 'bg-[#F3F2FF] dark:bg-indigo-950/25 border-indigo-100/80 dark:border-indigo-900/40',
    iconColor: 'text-[#5B52EA] dark:text-indigo-300',
    tileIconBg: 'bg-[#EEECFF] text-[#5B52EA] dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  learning: {
    title: 'Pembelajaran',
    icon: BookOpen,
    cardCls: 'bg-[#F5F3FF] dark:bg-violet-950/25 border-violet-100/80 dark:border-violet-900/40',
    iconColor: 'text-violet-600 dark:text-violet-300',
    tileIconBg: 'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-300',
  },
  finance: {
    title: 'Keuangan',
    icon: Wallet,
    cardCls: 'bg-[#ECFDF5] dark:bg-emerald-950/20 border-emerald-100/80 dark:border-emerald-900/40',
    iconColor: 'text-emerald-600 dark:text-emerald-300',
    tileIconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  communication: {
    title: 'Kegiatan & Komunikasi',
    icon: Calendar,
    cardCls: 'bg-[#FFFBEB] dark:bg-amber-950/20 border-amber-100/80 dark:border-amber-900/40',
    iconColor: 'text-amber-600 dark:text-amber-300',
    tileIconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300',
  },
  operations: {
    title: 'Layanan Pendukung',
    icon: LayoutGrid,
    cardCls: 'bg-[#F0F9FF] dark:bg-sky-950/20 border-sky-100/80 dark:border-sky-900/40',
    iconColor: 'text-sky-600 dark:text-sky-300',
    tileIconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300',
  },
  students: {
    title: 'Kesiswaan',
    icon: Users,
    cardCls: 'bg-[#EFF6FF] dark:bg-blue-950/20 border-blue-100/80 dark:border-blue-900/40',
    iconColor: 'text-blue-600 dark:text-blue-300',
    tileIconBg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-300',
  },
  wellbeing: {
    title: 'Kesejahteraan & BK',
    icon: HeartHandshake,
    cardCls: 'bg-[#FFF1F2] dark:bg-rose-950/20 border-rose-100/80 dark:border-rose-900/40',
    iconColor: 'text-rose-600 dark:text-rose-300',
    tileIconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/70 dark:text-rose-300',
  },
  people: {
    title: 'SDM & Kepegawaian',
    icon: UserCog,
    cardCls: 'bg-[#F0FDFA] dark:bg-teal-950/20 border-teal-100/80 dark:border-teal-900/40',
    iconColor: 'text-teal-600 dark:text-teal-300',
    tileIconBg: 'bg-teal-50 text-teal-600 dark:bg-teal-950/70 dark:text-teal-300',
  },
  ai: {
    title: 'Portal & Pengetahuan',
    icon: Sparkles,
    cardCls: 'bg-[#F4F3FF] dark:bg-indigo-950/25 border-indigo-100/80 dark:border-indigo-900/40',
    iconColor: 'text-[#5B52EA] dark:text-indigo-300',
    tileIconBg: 'bg-indigo-50 text-[#5B52EA] dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  home: {
    title: 'Beranda Utama',
    icon: Home,
    cardCls: 'bg-[#F4F3FF] dark:bg-indigo-950/25 border-indigo-100/80 dark:border-indigo-900/40',
    iconColor: 'text-[#5B52EA] dark:text-indigo-300',
    tileIconBg: 'bg-indigo-50 text-[#5B52EA] dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  website: {
    title: 'Website & Media',
    icon: Globe,
    cardCls: 'bg-[#ECFEFF] dark:bg-cyan-950/20 border-cyan-100/80 dark:border-cyan-900/40',
    iconColor: 'text-cyan-700 dark:text-cyan-300',
    tileIconBg: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300',
  },
  governance: {
    title: 'Tata Kelola & Sistem',
    icon: Shield,
    cardCls: 'bg-[#F6F5FF] dark:bg-slate-900/70 border-slate-200/80 dark:border-slate-800',
    iconColor: 'text-indigo-700 dark:text-indigo-300',
    tileIconBg: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
};

function cleanFeatureLabel(item: MenuNavItem): string {
  // Ensure no (MXX) module codes ever appear in menu labels
  return item.label.replace(/\s*\(M\d{2}(?:[,\s-]*M?\d{2})*\)/gi, '').trim();
}

export default function WorkspaceMenuView({
  user,
  role,
  roleLabel,
  schoolName,
  tenantId,
  schoolId,
  token,
  demo,
  isDarkMode,
  onToggleDarkMode,
  onOpenThemeModal,
  onOpenAccountSettings,
  onSyncData,
  syncingData,
  onLogout,
  onClose,
  currentTab,
  onSelectTab,
  allowedNavItems,
  favorites,
  recent,
  onToggleFavorite,
  students,
  availableMemberships,
  roleLabels,
  schoolOptions,
  onSwitchSchool,
  onSwitchDemoUser,
  planModules,
  canSyncAttendance,
  offlineAttendanceCount,
  vaultReady,
  vaultError,
  syncingAttendance,
  onSyncAttendance,
  InboxComponent,
  WorkspaceUtilitiesComponent,
}: WorkspaceMenuViewProps) {
  const [search, setSearch] = useState('');
  const [selectedChildId, setSelectedChildId] = useState('');
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const syncNet = () => setOnline(navigator.onLine);
    window.addEventListener('online', syncNet);
    window.addEventListener('offline', syncNet);
    return () => {
      window.removeEventListener('online', syncNet);
      window.removeEventListener('offline', syncNet);
    };
  }, []);

  const isParentOrStudent = role === 'PARENT_GUARDIAN' || role === 'STUDENT';
  const activeStudent = useMemo(() => {
    if (!students.length) return null;
    if (selectedChildId) return students.find(s => s.id === selectedChildId) || students[0];
    return students[0];
  }, [students, selectedChildId]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allowedNavItems;
    return allowedNavItems.filter(item => cleanFeatureLabel(item).toLowerCase().includes(q));
  }, [allowedNavItems, search]);

  const groupedCategories = useMemo(() => {
    const order: SchoolGroupId[] = [
      'academics',
      'learning',
      'finance',
      'communication',
      'operations',
      'students',
      'wellbeing',
      'people',
      'ai',
      'home',
      'website',
      'governance',
    ];
    const result: Array<{ id: SchoolGroupId; style: GroupStyleDef; items: MenuNavItem[] }> = [];
    for (const id of order) {
      const g = schoolGroups.find(x => x.id === id);
      if (!g) continue;
      const items = g.tabs.flatMap(t => filteredItems.filter(i => i.id === t));
      if (!items.length) continue;
      result.push({ id: g.id, style: GROUP_STYLES[g.id], items });
    }
    return result;
  }, [filteredItems]);

  const entitledFavorites = useMemo(
    () => favorites.map(t => allowedNavItems.find(i => i.id === t)).filter((x): x is MenuNavItem => Boolean(x)),
    [favorites, allowedNavItems]
  );

  const entitledRecent = useMemo(
    () => recent.map(t => allowedNavItems.find(i => i.id === t)).filter((x): x is MenuNavItem => Boolean(x)),
    [recent, allowedNavItems]
  );

  const studentClassLabel = activeStudent?.classroomName
    ? activeStudent.classroomName.startsWith('Kelas')
      ? activeStudent.classroomName
      : `Kelas ${activeStudent.classroomName}`
    : '';

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Menu workspace"
      className="fixed inset-x-0 top-[56px] bottom-[62px] lg:inset-0 lg:z-50 z-30 bg-[#F6F5FC] dark:bg-[#0d1117] overflow-y-auto"
    >
      <div className="max-w-5xl mx-auto px-3.5 sm:px-6 py-3.5 sm:py-6 space-y-3.5 font-sans">
        {/* 1. PROFILE HERO BANNER */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B60EC] via-[#7A79F6] to-[#AEA7FB] text-white shadow-[0_12px_28px_-12px_rgba(91,96,236,0.45)]">
          <div className="pointer-events-none absolute -top-10 -left-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-1 right-0 w-[135px] sm:w-[190px] opacity-85 sm:opacity-95">
            <SchoolCampusBannerArt className="w-full h-auto drop-shadow-md" />
          </div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#5B60EC]/95 via-[#6C6CF2]/70 to-transparent sm:via-[#6C6CF2]/45" />

          <div className="relative z-10 px-4 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/95 text-[#4F46E5] font-extrabold text-xl flex items-center justify-center shrink-0 ring-3 ring-white/40 shadow-sm">
                {(user?.name || 'E').trim().charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h1 className="font-sans text-[16.5px] sm:text-xl font-extrabold tracking-tight text-white truncate max-w-[165px] sm:max-w-none">
                    {user?.name || 'Pengguna Edumora'}
                  </h1>
                  <span className="px-2 py-0.5 rounded-full bg-white/95 text-[#4F46E5] text-[10px] font-bold whitespace-nowrap shadow-2xs">
                    {roleLabel}
                  </span>
                </div>
                <div className="text-[11.5px] sm:text-xs text-white/90 truncate">{user?.email}</div>
                <div className="text-[10.5px] text-white/80 truncate">{schoolName}</div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup halaman menu"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-black/15 hover:bg-black/25 backdrop-blur-xs text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors self-start"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* 2. STUDENT / SCHOOL CONTEXT BAR */}
        {isParentOrStudent && activeStudent && (
          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 px-3 py-2.5 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.14)] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-full overflow-hidden bg-[#EEECFF] dark:bg-indigo-950/70 shrink-0 ring-2 ring-indigo-100 dark:ring-indigo-900/40">
                <StudentCharacterAvatar name={activeStudent.fullName} className="w-full h-full" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{activeStudent.fullName}</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
                  NIS: {activeStudent.nis || '—'}
                  {studentClassLabel ? ` · ${studentClassLabel}` : ''}
                </div>
              </div>
            </div>
            {students.length > 1 ? (
              <label className="relative flex items-center gap-1 rounded-full border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-1.5 shrink-0 cursor-pointer">
                <ArrowLeftRight className="w-3.5 h-3.5 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
                <select
                  aria-label="Ganti Siswa"
                  value={activeStudent.id}
                  onChange={e => setSelectedChildId(e.target.value)}
                  className="appearance-none bg-transparent pr-2 text-[11px] font-bold text-slate-800 dark:text-white focus:outline-none cursor-pointer max-w-[104px] truncate"
                >
                  {students.map(st => (
                    <option key={st.id} value={st.id} className="text-slate-900">
                      {st.fullName}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-bold shrink-0">
                Siswa Aktif
              </span>
            )}
          </section>
        )}

        {(role === 'YAYASAN_ADMIN' || role === 'PLATFORM_SUPER_ADMIN') && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAccountSettings();
            }}
            className="w-full flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#5224CC] to-[#7240F0] px-4 py-3 text-left text-white shadow-sm shadow-indigo-500/20 hover:brightness-105 active:scale-[0.99] transition cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                <ArrowLeft className="h-4 w-4 text-white" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs sm:text-sm font-extrabold">
                  Kembali ke Workspace &amp; Langganan
                </p>
                <p className="truncate text-[11px] text-indigo-100/90">
                  Kelola seluruh sekolah, pengguna, paket, dan pengaturan yayasan
                </p>
              </div>
            </div>
          </button>
        )}

        {(role === 'YAYASAN_ADMIN' || availableMemberships.length > 1) && (
          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3 shadow-2xs space-y-2">
            {role === 'YAYASAN_ADMIN' && schoolOptions.length > 0 && (
              <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span className="inline-flex items-center gap-1.5 shrink-0">
                  <Building2 className="w-3.5 h-3.5 text-[#5B52EA]" />
                  Unit Sekolah
                </span>
                <select
                  aria-label="Pilih sekolah"
                  className="rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-white max-w-[210px] truncate"
                  value={schoolId || ''}
                  onChange={e => onSwitchSchool(tenantId, e.target.value || null, role)}
                >
                  <option value="">Yayasan</option>
                  {schoolOptions.map(o => (
                    <option key={o.id} value={o.id}>
                      {o.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {availableMemberships.length > 1 && (
              <label className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span className="shrink-0">Akses Workspace</span>
                <select
                  aria-label="Pilih akses workspace"
                  className="rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:text-white max-w-[210px] truncate"
                  value={availableMemberships.find(m => m.tenantId === tenantId && (m.schoolId || '') === (schoolId || '') && m.role === role)?.id || ''}
                  onChange={e => {
                    const m = availableMemberships.find(x => x.id === e.target.value);
                    if (m) onSwitchSchool(m.tenantId, m.schoolId, m.role);
                  }}
                >
                  {availableMemberships.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.schoolName || m.tenantName} · {roleLabels[m.role] || m.role}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </section>
        )}

        {/* 3. FOUR-ACTION HORIZONTAL UTILITY BAR */}
        <section className="grid grid-cols-4 rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.14)] divide-x divide-slate-100 dark:divide-slate-800 overflow-hidden">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAccountSettings();
            }}
            className="min-h-[58px] px-1.5 py-2.5 flex flex-col items-center justify-center gap-1 text-center hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-200 leading-tight">
              {['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN'].includes(role) ? 'Workspace' : 'Pengaturan Akun'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenThemeModal();
            }}
            className="min-h-[58px] px-1.5 py-2.5 flex flex-col items-center justify-center gap-1 text-center hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
          >
            <Palette className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-200 leading-tight">
              Tema
            </span>
          </button>

          <button
            type="button"
            onClick={onSyncData}
            disabled={syncingData}
            className="min-h-[58px] px-1.5 py-2.5 flex flex-col items-center justify-center gap-1 text-center hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0 ${syncingData ? 'animate-spin' : ''}`} />
            <span className="text-[10px] sm:text-xs font-bold text-slate-700 dark:text-slate-200 leading-tight">
              Sinkron Data
            </span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="min-h-[58px] px-1.5 py-2.5 flex flex-col items-center justify-center gap-1 text-center hover:bg-rose-50/60 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 text-rose-500 shrink-0" />
            <span className="text-[10px] sm:text-xs font-bold text-rose-600 dark:text-rose-400 leading-tight">
              Keluar
            </span>
          </button>
        </section>

        {/* 4. COMPACT DEMO ACCOUNT SWITCHER DROPDOWN (ONLY IN DEMO MODE) + THEME TOGGLE */}
        <section className="flex flex-wrap items-center gap-2">
          {demo && (
            <label className="flex-1 min-w-[220px] flex items-center gap-2 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 px-3 py-2">
              <UserCog className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="text-[11px] font-bold text-amber-900 dark:text-amber-200 whitespace-nowrap">
                Akun Demo:
              </span>
              <select
                aria-label="Ganti akun demo"
                value={user?.email || ''}
                onChange={e => {
                  if (e.target.value) onSwitchDemoUser(e.target.value);
                }}
                className="flex-1 min-w-0 bg-transparent text-xs font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer truncate"
              >
                {!DEMO_ACCOUNTS.some(a => a.email === user?.email) && (
                  <option value={user?.email || ''}>{user?.name || user?.email || 'Akun aktif'}</option>
                )}
                {DEMO_ACCOUNTS.map(acc => (
                  <option key={acc.email} value={acc.email} className="text-slate-900">
                    {acc.label}
                  </option>
                ))}
              </select>
            </label>
          )}

          <button
            type="button"
            onClick={onToggleDarkMode}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-indigo-300 cursor-pointer shrink-0"
          >
            {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-[#5B52EA]" />}
            <span>{isDarkMode ? 'Mode Terang' : 'Mode Gelap'}</span>
          </button>
        </section>

        {/* 5. MENU SEARCH BAR */}
        <label className="relative block">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Cari menu atau fitur..."
            aria-label="Cari menu atau fitur"
            className="w-full rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/90 dark:border-slate-800 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 shadow-2xs"
          />
        </label>

        {/* 6. FAVORIT & RIWAYAT HALAMAN (TERAKHIR DIBUKA) */}
        {(entitledFavorites.length > 0 || entitledRecent.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {entitledFavorites.length > 0 && (
              <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-3.5 space-y-2 shadow-2xs">
                <div className="flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-amber-500 fill-amber-400" />
                  <h2 className="font-sans text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                    Favorit
                  </h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {entitledFavorites.map(item => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectTab(item.id);
                          onClose();
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#F4F3FF] dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900/50 px-2.5 py-1.5 text-xs font-bold text-[#4B42D8] dark:text-indigo-200 hover:border-indigo-300 cursor-pointer"
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span>{cleanFeatureLabel(item)}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {entitledRecent.length > 0 && (
              <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-3.5 space-y-2 shadow-2xs">
                <div className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400" />
                  <h2 className="font-sans text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white">
                    Terakhir dibuka
                  </h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {entitledRecent.map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTab(item.id);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-300 cursor-pointer"
                    >
                      <span>{cleanFeatureLabel(item)}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}
          </div>
        )}

        {/* 7. ORGANIZED FEATURE CATEGORY CARDS (VERTICAL ON NARROW MOBILE, 2-COL ON TABLET/DESKTOP) */}
        {groupedCategories.length > 0 ? (
          <section aria-label="Kategori fitur" className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {groupedCategories.map(cat => {
              const GroupIcon = cat.style.icon;
              return (
                <div
                  key={cat.id}
                  className={`rounded-3xl border p-3.5 space-y-2.5 shadow-[0_4px_16px_-10px_rgba(79,70,229,0.12)] ${cat.style.cardCls}`}
                >
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <div className="flex items-center gap-2">
                      <GroupIcon className={`w-4 h-4 shrink-0 ${cat.style.iconColor}`} />
                      <h2 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">
                        {cat.style.title}
                      </h2>
                    </div>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {cat.items.length} fitur
                    </span>
                  </div>

                  <div className={cat.items.length === 1 ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-2 gap-2'}>
                    {cat.items.map(item => {
                      const Icon = item.icon;
                      const label = cleanFeatureLabel(item);
                      const isFav = favorites.includes(item.id);
                      const isCurrent = currentTab === item.id;
                      const isSingle = cat.items.length === 1;
                      return (
                        <div
                          key={item.id}
                          className={`relative rounded-2xl bg-white dark:bg-[#141c28] border transition-all shadow-2xs ${
                            isCurrent
                              ? 'border-[#5B52EA] ring-1 ring-[#5B52EA]/25'
                              : 'border-white/90 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-800'
                          }`}
                        >
                          <button
                            type="button"
                            aria-current={isCurrent ? 'page' : undefined}
                            onClick={() => {
                              onSelectTab(item.id);
                              onClose();
                            }}
                            className={`w-full ${
                              isSingle
                                ? 'min-h-[58px] px-3 py-2.5 pr-10 flex items-center gap-3'
                                : 'min-h-[76px] p-2.5 pr-8 flex flex-col items-start justify-center gap-1.5'
                            } text-left cursor-pointer`}
                          >
                            <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${cat.style.tileIconBg}`}>
                              <Icon className="w-4 h-4" />
                            </div>
                            <span className="text-[12px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight line-clamp-2">
                              {label}
                            </span>
                          </button>

                          <button
                            type="button"
                            aria-label={(isFav ? 'Hapus favorit ' : 'Tambah favorit ') + label}
                            onClick={e => {
                              e.stopPropagation();
                              onToggleFavorite(item.id);
                            }}
                            className={`absolute ${
                              isSingle ? 'top-1/2 -translate-y-1/2 right-2' : 'top-1.5 right-1.5'
                            } w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer transition-colors`}
                          >
                            <Star className={`w-3.5 h-3.5 ${isFav ? 'text-amber-500 fill-amber-400' : ''}`} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        ) : (
          <div className="rounded-3xl bg-white dark:bg-[#141c28] border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
            Tidak ada menu yang cocok dengan pencarian &ldquo;{search}&rdquo;.
          </div>
        )}

        {/* 8. REAL INBOX SEKOLAH & REAL PUSAT SINKRONISASI */}
        <div className={`grid grid-cols-1 ${canSyncAttendance ? 'md:grid-cols-2' : ''} gap-3`}>
          {schoolId && planModules?.includes('M20') && (
            <Suspense
              fallback={
                <div className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-4 text-xs text-slate-500">
                  Memuat inbox…
                </div>
              }
            >
              <InboxComponent key={schoolId + ':' + role} token={token} schoolId={schoolId} />
            </Suspense>
          )}

          {canSyncAttendance && (
            <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_6px_22px_-10px_rgba(79,70,229,0.14)] space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white">
                    Pusat sinkronisasi
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                    {offlineAttendanceCount} presensi menunggu · {vaultReady ? 'Arsip terenkripsi aktif' : 'Arsip belum dibuka'}
                  </p>
                </div>
                <span
                  role="status"
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-bold ${
                    online
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  }`}
                >
                  {online ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                  {online ? 'Online' : 'Offline'}
                </span>
              </div>

              {vaultError && (
                <p role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
                  {vaultError}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={syncingAttendance || !offlineAttendanceCount || !online}
                  onClick={onSyncAttendance}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] disabled:opacity-50 text-white px-3 py-2 text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingAttendance ? 'animate-spin' : ''}`} />
                  <span>Sinkronkan presensi</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('attendance');
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#5B52EA]" />
                  <span>Buka arsip</span>
                </button>
              </div>
            </section>
          )}
        </div>

        {/* 9. WORKSPACE PRODUKTIVITAS (PENCARIAN DATA, EKSPOR CSV, INFORMASI, AGENDA, PANDUAN) */}
        {schoolId && planModules && (
          <Suspense
            fallback={
              <div className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-4 text-xs text-slate-500">
                Memuat alat workspace…
              </div>
            }
          >
            <WorkspaceUtilitiesComponent
              key={tenantId + ':' + schoolId + ':' + role}
              token={token}
              schoolId={schoolId}
              role={role}
              modules={planModules}
              demo={demo}
              currentTab={currentTab}
              onNavigate={(t: TabId, record?: string) => {
                onSelectTab(t, record);
                onClose();
              }}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { AutomationRulesSection } from './DomainModulesPanel.tsx';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  KeyRound,
  Lock,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';

export interface AuditLogRecord {
  id: string;
  action: string;
  userName: string;
  resource: string;
  details: Record<string, unknown>;
  createdAt: string;
  ipAddress?: string;
}

export interface AuditSecurityMeta {
  totalEvents: number;
  securityIncidents: number;
  activeMembersCount: number;
  mfaEnabledCount: number;
  callerMfaEnabled: boolean;
  activeSessionsCount: number;
  pdpCompliancePct: number;
  securityScorePct: number;
  roleSummary: Array<{ role: string; count: number }>;
}

export interface AdversarialTestResult {
  name: string;
  passed: boolean;
  message: string;
}

export interface AuditSecurityViewProps {
  token?: string;
  schoolId?: string;
  schoolName?: string;
  userRole: string;
  demo?: boolean;
  auditLogs: AuditLogRecord[];
  meta: AuditSecurityMeta | null;
  roleLabels?: Record<string, string>;
  canUseAI?: boolean;
  runningTests?: boolean;
  testResults?: AdversarialTestResult[] | null;
  onRunAdversarialTests?: () => void;
  onRefresh: () => void;
  onOpenWorkspaceSettings: () => void;
  onOpenAI?: (context: string) => void;
  notify?: (msg: string, type?: 'success' | 'error') => void;
}

function SecurityHeroIllustration() {
  return (
    <svg
      viewBox="0 0 176 112"
      fill="none"
      aria-hidden="true"
      className="h-24 w-36 shrink-0 sm:h-28 sm:w-44 select-none"
    >
      <defs>
        <linearGradient id="secShield" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="secLaptop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </linearGradient>
      </defs>

      {/* Ambient circles */}
      <circle cx="96" cy="54" r="42" fill="#FFFFFF" fillOpacity="0.14" />
      <path d="M148 16L152 26L162 30L152 34L148 44L144 34L134 30L144 26L148 16Z" fill="#FFFFFF" fillOpacity="0.85" />
      <path d="M32 20L34 25L39 27L34 29L32 34L30 29L25 27L30 25L32 20Z" fill="#E0E7FF" fillOpacity="0.8" />

      {/* Laptop behind shield */}
      <rect x="64" y="34" width="84" height="54" rx="9" fill="#312E81" fillOpacity="0.55" />
      <rect x="66" y="32" width="82" height="52" rx="9" fill="url(#secLaptop)" />
      <rect x="72" y="38" width="70" height="40" rx="5" fill="#FFFFFF" />
      <rect x="78" y="45" width="38" height="5" rx="2.5" fill="#C7D2FE" />
      <rect x="78" y="55" width="54" height="4" rx="2" fill="#E2E8F0" />
      <rect x="78" y="63" width="46" height="4" rx="2" fill="#E2E8F0" />
      {/* Laptop base */}
      <path d="M52 86H156L162 94C163 95.6 161.8 98 159.8 98H48.2C46.2 98 45 95.6 46 94L52 86Z" fill="#A5B4FC" />

      {/* Floating security card left */}
      <rect x="20" y="64" width="46" height="24" rx="8" fill="#818CF8" fillOpacity="0.85" />
      <rect x="28" y="72" width="30" height="4" rx="2" fill="#FFFFFF" fillOpacity="0.8" />
      <rect x="28" y="79" width="20" height="3" rx="1.5" fill="#E0E7FF" fillOpacity="0.7" />

      {/* Center Shield */}
      <path
        d="M84 14L114 25V51C114 70 101 84 84 91C67 84 54 70 54 51V25L84 14Z"
        fill="url(#secShield)"
        stroke="#FFFFFF"
        strokeWidth="2.5"
      />
      <path
        d="M84 22L106 30V50C106 64 96.5 75 84 81C71.5 75 62 64 62 50V30L84 22Z"
        fill="#4F46E5"
        fillOpacity="0.45"
      />
      <circle cx="84" cy="51" r="15" fill="#22C55E" />
      <path d="M77 51.5L82 56.5L92 45.5" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function AiMascotMini() {
  return (
    <svg viewBox="0 0 84 78" fill="none" aria-hidden="true" className="h-14 w-16 shrink-0 select-none">
      <circle cx="42" cy="40" r="32" fill="#FFFFFF" fillOpacity="0.14" />
      <line x1="42" y1="8" x2="42" y2="16" stroke="#E0E7FF" strokeWidth="3" strokeLinecap="round" />
      <circle cx="42" cy="7" r="4" fill="#FDE047" />
      <rect x="14" y="28" width="8" height="18" rx="4" fill="#C4B5FD" />
      <rect x="62" y="28" width="8" height="18" rx="4" fill="#C4B5FD" />
      <rect x="20" y="16" width="44" height="39" rx="17" fill="#F8FAFC" />
      <rect x="26" y="24" width="32" height="21" rx="9" fill="#1E1B4B" />
      <path d="M32 34C33.5 31.5 36.5 31.5 38 34" stroke="#67E8F9" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M46 34C47.5 31.5 50.5 31.5 52 34" stroke="#67E8F9" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M38 40C40.2 42.2 43.8 42.2 46 40" stroke="#A5F3FC" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M28 60C28 56.5 31 54 35 54H49C53 54 56 56.5 56 60V70H28V60Z" fill="#EEF2FF" />
      <path d="M70 15L72 20L77 22L72 24L70 29L68 24L63 22L68 20L70 15Z" fill="#FDE047" />
    </svg>
  );
}

function formatActionLabel(action: string): {
  title: string;
  tone: 'blue' | 'purple' | 'emerald' | 'amber' | 'rose';
  kind: 'auth' | 'doc' | 'settings' | 'check' | 'alert';
} {
  const up = (action || '').toUpperCase();
  if (/(DENIED|FAILED|VIOLATION|BLOCKED|UNAUTHORIZED)/.test(up)) {
    return { title: action.replace(/_/g, ' '), tone: 'rose', kind: 'alert' };
  }
  if (/(LOGIN|AUTH|SESSION|MFA|SSO|SIGNIN)/.test(up)) {
    return {
      title: up.includes('MFA') ? 'Verifikasi MFA Pengguna' : 'Akses & Login Pengguna',
      tone: 'blue',
      kind: 'auth',
    };
  }
  if (/(BACKUP|EXPORT|PAID|APPROVE|VERIFIED|COMPLETED|RESOLVED)/.test(up)) {
    return {
      title: up.includes('PAID')
        ? 'Konfirmasi Pembayaran'
        : up.includes('EXPORT')
        ? 'Ekspor Data Sekolah'
        : action.replace(/_/g, ' '),
      tone: 'emerald',
      kind: 'check',
    };
  }
  if (/(UPDATE|SETTING|CONFIG|ROLE|PERMISSION|ACCREDITATION|POLICY)/.test(up)) {
    return {
      title: up.includes('ACCREDITATION')
        ? 'Pembaruan Standar Akreditasi'
        : 'Perubahan Pengaturan & Data',
      tone: 'purple',
      kind: 'settings',
    };
  }
  return {
    title: action
      .toLowerCase()
      .split('_')
      .map(w => (w ? w[0].toUpperCase() + w.slice(1) : ''))
      .join(' '),
    tone: 'blue',
    kind: 'doc',
  };
}

function formatRelativeTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const timeStr = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  if (sameDay) return `Hari ini, ${timeStr}`;
  const dateStr = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
  return `${dateStr}, ${timeStr}`;
}

export default function AuditSecurityView({
  token = '',
  schoolId = '',
  schoolName,
  userRole,
  demo = false,
  auditLogs,
  meta,
  roleLabels = {},
  canUseAI = true,
  runningTests = false,
  testResults = null,
  onRunAdversarialTests,
  onRefresh,
  onOpenWorkspaceSettings,
  onOpenAI,
  notify,
}: AuditSecurityViewProps) {
  const [showAllLogs, setShowAllLogs] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterKind, setFilterKind] = useState<'ALL' | 'INCIDENT' | 'MUTATION'>('ALL');
  const [selectedLog, setSelectedLog] = useState<AuditLogRecord | null>(null);
  const [activeSheet, setActiveSheet] = useState<'posture' | 'rbac' | 'mfa' | 'policy' | null>(null);

  const sortedLogs = useMemo(
    () => [...auditLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [auditLogs]
  );

  const computedStats = useMemo(() => {
    const incidentPattern = /(DENIED|FAILED|VIOLATION|BLOCKED|UNAUTHORIZED|LOCKED)/i;
    const incidents = meta?.securityIncidents ?? sortedLogs.filter(l => incidentPattern.test(l.action)).length;
    const totalEvents = meta?.totalEvents ?? sortedLogs.length;
    const pdpCompliancePct = meta?.pdpCompliancePct ?? (incidents === 0 ? 100 : Math.max(85, 100 - incidents * 3));
    const securityScorePct = meta?.securityScorePct ?? Math.max(70, Math.min(100, 98.5 - incidents * 2.5));
    return {
      incidents,
      totalEvents,
      pdpCompliancePct,
      securityScorePct,
      activeMembersCount: meta?.activeMembersCount ?? 0,
      mfaEnabledCount: meta?.mfaEnabledCount ?? 0,
      callerMfaEnabled: meta?.callerMfaEnabled ?? false,
      activeSessionsCount: meta?.activeSessionsCount ?? 0,
      roleSummary: meta?.roleSummary ?? [],
    };
  }, [meta, sortedLogs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const incidentPattern = /(DENIED|FAILED|VIOLATION|BLOCKED|UNAUTHORIZED|LOCKED)/i;
    return sortedLogs.filter(log => {
      if (filterKind === 'INCIDENT' && !incidentPattern.test(log.action)) return false;
      if (filterKind === 'MUTATION' && incidentPattern.test(log.action)) return false;
      if (!q) return true;
      return (
        log.action.toLowerCase().includes(q) ||
        log.userName.toLowerCase().includes(q) ||
        log.resource.toLowerCase().includes(q)
      );
    });
  }, [sortedLogs, searchQuery, filterKind]);

  const visibleLogs = showAllLogs ? filteredLogs : filteredLogs.slice(0, 4);

  const handleExportAuditCsv = () => {
    const rows = [
      ['Waktu', 'Aksi', 'Pengguna', 'Resource', 'ID Resource', 'Detail'],
      ...filteredLogs.map(l => [
        l.createdAt,
        l.action,
        l.userName,
        l.resource,
        l.id,
        JSON.stringify(l.details || {}),
      ]),
    ];
    const csv = rows
      .map(r =>
        r
          .map(v => {
            const s = String(v ?? '');
            return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(',')
      )
      .join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'edumora-log-audit-keamanan.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify?.(`Ekspor CSV Log Audit (${filteredLogs.length} catatan) selesai.`, 'success');
  };

  const handleOpenAiSecurity = () => {
    const prompt = `Analisis postur keamanan dan kepatuhan UU PDP ${schoolName || 'sekolah'}: Skor keamanan sistem ${computedStats.securityScorePct}%, total aktivitas tercatat ${computedStats.totalEvents}, insiden keamanan ${computedStats.incidents}, kepatuhan UU PDP ${computedStats.pdpCompliancePct}%, anggota aktif ${computedStats.activeMembersCount}, pengguna MFA aktif ${computedStats.mfaEnabledCount}. Berikan rekomendasi peningkatan keamanan konkret untuk pimpinan sekolah.`;
    onOpenAI?.(prompt);
  };

  const renderLogIcon = (kind: string, tone: string) => {
    const bgMap: Record<string, string> = {
      blue: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
      purple: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950/70 dark:text-fuchsia-300',
      emerald: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
      amber: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
      rose: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
    };
    const cls = `flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${bgMap[tone] || bgMap.blue}`;
    if (kind === 'auth') return <span className={cls}><Users className="h-4 w-4" /></span>;
    if (kind === 'settings') return <span className={cls}><Settings className="h-4 w-4" /></span>;
    if (kind === 'check') return <span className={cls}><CheckCircle2 className="h-4 w-4" /></span>;
    if (kind === 'alert') return <span className={cls}><ShieldAlert className="h-4 w-4" /></span>;
    return <span className={cls}><FileText className="h-4 w-4" /></span>;
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* 1. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B35D5] via-[#6C42E4] to-[#8762F3] p-5 text-white shadow-md">
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3.5">
            <span className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
              <Shield className="h-6 w-6 text-white" />
            </span>
            <div className="min-w-0">
              <div className="mb-1 flex items-center gap-2 sm:hidden">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                  <Lock className="h-4 w-4 text-white" />
                </span>
                <span className="truncate text-[11px] font-semibold text-white/90">
                  {schoolName || 'Sekolah'}
                </span>
              </div>
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                Audit &amp; Keamanan
              </h1>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-white/90 sm:text-sm">
                Pantau keamanan sistem, aktivitas pengguna, dan kepatuhan perlindungan data.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveSheet('posture')}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-[#5B35D5] shadow-xs transition hover:bg-indigo-50 cursor-pointer"
                >
                  <span>Lihat Detail</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onRefresh}
                  aria-label="Segarkan data audit"
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Sinkron</span>
                </button>
              </div>
            </div>
          </div>
          <SecurityHeroIllustration />
        </div>
      </section>

      {/* 2. 4-CARD METRIC STRIP (2x2 on mobile, 4-col on sm+) */}
      <section aria-label="Ringkasan Keamanan Sekolah" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveSheet('posture')}
          className="flex flex-col items-center justify-center rounded-3xl border border-emerald-100 bg-[#EFFCF5] p-3.5 text-center shadow-xs transition hover:border-emerald-300 dark:border-slate-800 dark:bg-[#141c28] cursor-pointer"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="mt-2 text-[11px] font-bold text-slate-700 dark:text-slate-300">
            Keamanan Sistem
          </span>
          <span className="mt-0.5 text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {computedStats.securityScorePct.toLocaleString('id-ID')}%
          </span>
        </button>

        <button
          type="button"
          onClick={() => setShowAllLogs(true)}
          className="flex flex-col items-center justify-center rounded-3xl border border-indigo-100 bg-[#F4F7FF] p-3.5 text-center shadow-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#141c28] cursor-pointer"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
            <Users className="h-5 w-5" />
          </span>
          <span className="mt-2 text-[11px] font-bold text-slate-700 dark:text-slate-300">
            Aktivitas Pengguna
          </span>
          <span className="mt-0.5 text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {computedStats.totalEvents.toLocaleString('id-ID')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setFilterKind('INCIDENT');
            setShowAllLogs(true);
          }}
          className="flex flex-col items-center justify-center rounded-3xl border border-amber-100 bg-[#FFF8EE] p-3.5 text-center shadow-xs transition hover:border-amber-300 dark:border-slate-800 dark:bg-[#141c28] cursor-pointer"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <span className="mt-2 text-[11px] font-bold text-slate-700 dark:text-slate-300">
            Insiden Keamanan
          </span>
          <span className="mt-0.5 text-xl font-extrabold tabular-nums text-amber-800 dark:text-amber-300">
            {computedStats.incidents.toLocaleString('id-ID')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSheet('policy')}
          className="flex flex-col items-center justify-center rounded-3xl border border-emerald-100 bg-[#EFFCF5] p-3.5 text-center shadow-xs transition hover:border-emerald-300 dark:border-slate-800 dark:bg-[#141c28] cursor-pointer"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <span className="mt-2 text-[11px] font-bold text-slate-700 dark:text-slate-300">
            Kepatuhan UU PDP
          </span>
          <span className="mt-0.5 text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {computedStats.pdpCompliancePct}%
          </span>
        </button>
      </section>

      {/* 3. AKTIVITAS TERBARU (APPEND-ONLY AUDIT TIMELINE) */}
      <section className="rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-violet-700 text-white">
              <FileText className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                Aktivitas Terbaru
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Buku rekam jejak audit permanen (append-only)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {showAllLogs && (
              <button
                type="button"
                onClick={handleExportAuditCsv}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1 text-xs font-bold text-violet-800 hover:bg-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-violet-300 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowAllLogs(v => !v)}
              className="inline-flex min-h-[36px] items-center gap-0.5 text-xs font-extrabold text-violet-700 hover:underline dark:text-violet-400 cursor-pointer"
            >
              <span>{showAllLogs ? 'Tampilkan Ringkas' : 'Lihat Semua'}</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Search & filter controls when expanded */}
        {showAllLogs && (
          <div className="mb-3.5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                aria-label="Cari aktivitas audit"
                placeholder="Cari aksi, pengguna, atau resource…"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="min-h-[40px] w-full rounded-2xl border border-indigo-100 bg-slate-50 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="flex gap-1.5">
              {(
                [
                  ['ALL', 'Semua'],
                  ['MUTATION', 'Aktivitas'],
                  ['INCIDENT', 'Insiden'],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setFilterKind(val)}
                  className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                    filterKind === val
                      ? 'bg-violet-700 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        )}

        {visibleLogs.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-600 dark:border-slate-700 dark:text-slate-400">
            {filterKind === 'INCIDENT'
              ? 'Tidak ada insiden keamanan tercatat — isolasi dan akses berjalan normal.'
              : 'Belum ada aktivitas audit yang cocok dengan filter.'}
          </p>
        ) : (
          <div className="relative pl-5">
            {/* Vertical timeline connector */}
            <span
              aria-hidden="true"
              className="absolute left-[7px] top-4 bottom-4 w-[2px] rounded-full bg-indigo-100 dark:bg-slate-800"
            />
            <div className="space-y-2.5">
              {visibleLogs.map(log => {
                const info = formatActionLabel(log.action);
                return (
                  <div key={log.id} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[18px] top-4 h-2.5 w-2.5 rounded-full border-2 border-white bg-violet-600 dark:border-[#141c28]"
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedLog(log)}
                      className="flex w-full items-center justify-between gap-3 rounded-2xl border border-indigo-50 bg-[#F8F9FD] px-3 py-2.5 text-left transition hover:border-violet-200 hover:bg-indigo-50/50 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-violet-800 cursor-pointer"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        {renderLogIcon(info.kind, info.tone)}
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                            {info.title}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-slate-600 dark:text-slate-400">
                            <span>{formatRelativeTime(log.createdAt)}</span>
                            <span aria-hidden="true"> · </span>
                            <span>Oleh: <strong className="text-slate-800 dark:text-slate-200">{log.userName}</strong></span>
                            {log.ipAddress ? ` · IP: ${log.ipAddress}` : ` · ${log.resource}`}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 4. FITUR KEAMANAN (2x2 GRID) */}
      <section className="rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
        <div className="mb-3 flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-violet-700 dark:text-violet-400" />
          <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
            Fitur Keamanan
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setActiveSheet('rbac')}
            className="flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border border-indigo-100/80 bg-[#FAFAFE] px-3.5 py-3 text-left transition hover:border-violet-300 hover:bg-violet-50/40 dark:border-slate-800 dark:bg-slate-900/60 cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                <Lock className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                  Kelola Hak Akses
                </p>
                <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                  Atur peran dan izin pengguna
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet('mfa')}
            className="flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border border-indigo-100/80 bg-[#FAFAFE] px-3.5 py-3 text-left transition hover:border-violet-300 hover:bg-violet-50/40 dark:border-slate-800 dark:bg-slate-900/60 cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                <KeyRound className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                  Verifikasi Dua Faktor
                </p>
                <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                  {computedStats.callerMfaEnabled ? 'Aktif pada akun Anda' : 'Amankan akun Anda dengan MFA'}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => {
              setFilterKind('ALL');
              setShowAllLogs(true);
            }}
            className="flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border border-indigo-100/80 bg-[#FAFAFE] px-3.5 py-3 text-left transition hover:border-violet-300 hover:bg-violet-50/40 dark:border-slate-800 dark:bg-slate-900/60 cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                <FileText className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                  Log Aktivitas
                </p>
                <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                  Lihat riwayat &amp; unduh CSV audit
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSheet('policy')}
            className="flex min-h-[64px] items-center justify-between gap-3 rounded-2xl border border-indigo-100/80 bg-[#FAFAFE] px-3.5 py-3 text-left transition hover:border-violet-300 hover:bg-violet-50/40 dark:border-slate-800 dark:bg-slate-900/60 cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
                <Settings className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                  Pengaturan Keamanan
                </p>
                <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                  Kelola kebijakan &amp; kepatuhan UU PDP
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
          </button>
        </div>
      </section>

      {/* PRESERVED: PLATFORM SUPER ADMIN INVARIANT PENETRATION TEST */}
      {demo && userRole === 'PLATFORM_SUPER_ADMIN' && onRunAdversarialTests && (
        <section className="rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-3.5 dark:border-slate-800">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Pemeriksaan Invarian Otomatis (Penetration Test)
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Menguji penolakan akses lintas tenant, spoofing header, NIS ganda, bentrok jadwal, auto-score CBT, dan isolasi website.
              </p>
            </div>
            <button
              type="button"
              onClick={onRunAdversarialTests}
              disabled={runningTests}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-50 cursor-pointer"
            >
              {runningTests ? 'Menjalankan Uji…' : 'Jalankan Uji Isolasi Sekarang'}
            </button>
          </div>
          {testResults && (
            <div className="mt-3 space-y-2">
              {testResults.map((t, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2.5 rounded-2xl border border-slate-100 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60"
                >
                  {t.passed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  )}
                  <div>
                    <p className="font-bold text-slate-900 dark:text-white">{t.name}</p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-400">{t.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* M30: OTOMASI ALUR KERJA SEKOLAH */}
      {token && schoolId && (
        <AutomationRulesSection
          token={token}
          schoolId={schoolId}
          role={userRole}
          demo={demo}
          notify={notify || (() => {})}
        />
      )}

      {/* 5. EDUMORA AI BANNER */}
      {canUseAI && onOpenAI && (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B35D5] via-[#6C42E4] to-[#8762F3] p-4 sm:p-5 text-white shadow-md">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <AiMascotMini />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  <h2 className="text-base font-extrabold tracking-tight">Edumora AI</h2>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-white/90">
                  Bantu analisis keamanan dan rekomendasi peningkatan sistem.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleOpenAiSecurity}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#5B35D5] shadow-sm transition hover:bg-indigo-50 cursor-pointer"
            >
              <span>Gunakan AI</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* DETAIL MODAL FOR A SINGLE AUDIT LOG */}
      {selectedLog && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detail Catatan Audit"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <p className="font-mono text-[11px] font-bold text-violet-700 dark:text-violet-400">
                  {selectedLog.action}
                </p>
                <h3 className="mt-0.5 text-base font-extrabold text-slate-900 dark:text-white">
                  Detail Catatan Audit
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="Tutup detail audit"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3.5 space-y-2.5 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-400">Pengguna</span>
                <strong className="text-slate-900 dark:text-white">{selectedLog.userName}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-400">Waktu</span>
                <strong className="font-mono text-slate-900 dark:text-white">
                  {new Date(selectedLog.createdAt).toLocaleString('id-ID')}
                </strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600 dark:text-slate-400">Resource</span>
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] dark:bg-slate-800">
                  {selectedLog.resource}:{selectedLog.id.slice(0, 8)}
                </code>
              </div>
              <div>
                <p className="mb-1 font-bold text-slate-700 dark:text-slate-300">Metadata Permanen</p>
                <pre className="max-h-44 overflow-auto rounded-2xl border border-slate-200 bg-slate-50 p-3 font-mono text-[11px] text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
                  {JSON.stringify(selectedLog.details || {}, null, 2)}
                </pre>
              </div>
            </div>
            <div className="mt-4 flex justify-end border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                className="min-h-[40px] rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SECURITY FEATURE BOTTOM SHEET (POSTURE / RBAC / MFA / POLICY) */}
      {activeSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pengaturan dan Ringkasan Keamanan"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="w-full max-w-lg rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-violet-700 dark:text-violet-400" />
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {activeSheet === 'rbac'
                    ? 'Kelola Hak Akses Sekolah'
                    : activeSheet === 'mfa'
                    ? 'Verifikasi Dua Faktor (MFA)'
                    : activeSheet === 'policy'
                    ? 'Kebijakan Keamanan & UU PDP'
                    : 'Ringkasan Postur Keamanan'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                aria-label="Tutup dialog"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              {activeSheet === 'rbac' && (
                <>
                  <p className="text-slate-600 dark:text-slate-400">
                    Distribusi peran aktif pada <strong>{schoolName || 'unit sekolah ini'}</strong> ({computedStats.activeMembersCount} akun aktif dengan isolasi data per sekolah):
                  </p>
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                    {computedStats.roleSummary.map(r => (
                      <div key={r.role} className="flex items-center justify-between px-3.5 py-2.5">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {roleLabels[r.role] || r.role}
                        </span>
                        <span className="font-mono font-extrabold tabular-nums text-violet-700 dark:text-violet-400">
                          {r.count} pengguna
                        </span>
                      </div>
                    ))}
                    {computedStats.roleSummary.length === 0 && (
                      <p className="p-3 text-slate-500">Data ringkasan peran akan tampil setelah sinkronisasi.</p>
                    )}
                  </div>
                </>
              )}

              {activeSheet === 'mfa' && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-2xl bg-[#F4F2FF] p-3.5 dark:bg-slate-900">
                      <p className="text-[11px] text-slate-600 dark:text-slate-400">Status MFA Akun Anda</p>
                      <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                        {computedStats.callerMfaEnabled ? 'Aktif (TOTP)' : 'Belum Aktif'}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-emerald-50 p-3.5 dark:bg-emerald-950/40">
                      <p className="text-[11px] text-emerald-800 dark:text-emerald-300">Sesi Aktif Terpantau</p>
                      <p className="mt-1 text-sm font-extrabold tabular-nums text-emerald-900 dark:text-white">
                        {computedStats.activeSessionsCount} sesi · {computedStats.mfaEnabledCount} akun MFA
                      </p>
                    </div>
                  </div>
                  <p className="leading-relaxed text-slate-600 dark:text-slate-400">
                    Aktifkan verifikasi dua faktor (TOTP) untuk melindungi akses pimpinan, bendahara, dan admin sekolah terhadap penyalahgunaan kredensial.
                  </p>
                </>
              )}

              {(activeSheet === 'policy' || activeSheet === 'posture') && (
                <div className="space-y-2">
                  {[
                    ['Isolasi Multi-Tenant & Unit Sekolah', 'Aktif · Validasi tenantId & schoolId di seluruh API server'],
                    ['Buku Rekam Jejak Audit (Append-Only)', `Aktif · ${computedStats.totalEvents} catatan tersimpan`],
                    ['Kepatuhan Perlindungan Data (UU PDP)', `${computedStats.pdpCompliancePct}% · Kontrol ekspor & penghapusan data pribadi tersedia`],
                    ['Status Insiden Keamanan', `${computedStats.incidents} insiden tercatat pada unit sekolah ini`],
                  ].map(([title, desc]) => (
                    <div
                      key={title}
                      className="flex items-start gap-2.5 rounded-2xl border border-indigo-100/80 bg-[#FAFAFE] p-3 dark:border-slate-800 dark:bg-slate-900/60"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <div>
                        <p className="font-bold text-slate-900 dark:text-white">{title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-400">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setActiveSheet(null);
                  onOpenWorkspaceSettings();
                }}
                className="min-h-[40px] rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
              >
                Buka Pengaturan Akun &amp; Keamanan
              </button>
              <button
                type="button"
                onClick={() => setActiveSheet(null)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

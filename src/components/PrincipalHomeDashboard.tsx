import React from 'react';
import {
  Users,
  BookOpen,
  Wallet,
  LayoutGrid,
  GraduationCap,
  CalendarCheck2,
  ClipboardList,
  MonitorCheck,
  TrendingUp,
  ChevronRight,
  Calendar,
  Megaphone,
  BarChart3,
  Trophy,
  Sparkles,
  ShieldCheck,
  Globe,
  UserCheck,
  CreditCard,
} from 'lucide-react';
import type { TabId } from '../app/navigation.ts';

export interface ExecutiveOverviewData {
  totalTeachers: number;
  attendanceRatePct: number | null;
  attendanceSeries: Array<{ date: string; rate: number }>;
  activeAssignmentsCount: number;
  activeExamsCount: number;
  averageGrade: number | null;
  classAchievements: Array<{
    classroomId: string;
    classroomName: string;
    averageScore: number | null;
    studentCount: number;
  }>;
  topHighlight: {
    classroomId: string;
    classroomName: string;
    averageScore: number | null;
    studentCount: number;
  } | null;
  scheduleDayOfWeek: string;
  scheduleIsToday: boolean;
  todaySchedule: Array<{
    id: string;
    dayOfWeek: string;
    startTime: string;
    endTime: string;
    subjectName: string;
    classroomName: string;
    teacherName: string;
  }>;
  recentAnnouncements: Array<{
    id: string;
    title: string;
    category?: string;
    createdAt?: string;
  }>;
  upcomingEvents: Array<{
    id: string;
    title: string;
    startAt?: string;
    endAt?: string;
    location?: string;
  }>;
}

interface PrincipalHomeDashboardProps {
  userName?: string;
  role: string;
  schoolName: string;
  schoolLevel?: string;
  npsn?: string;
  tenantName?: string;
  demo: boolean;
  metrics: {
    activeStudents: number;
    classroomsCount: number;
    attendanceTodaySessions: number;
    attendanceCheckInsToday: number;
    totalInvoicedIDR: number;
    totalPaidIDR: number;
    unpaidInvoicesCount: number;
  } | null;
  executive: ExecutiveOverviewData | null;
  ppdbTotal: number;
  ppdbVerified: number;
  modulesCount: number;
  assignmentsFallbackCount: number;
  examsFallbackCount: number;
  announcementsFallback: any[];
  websiteDomain?: string;
  canAccessTab: (tab: TabId) => boolean;
  canUseAI: boolean;
  onNavigate: (tab: TabId) => void;
  onOpenMenu: () => void;
  onOpenAI: (context: string) => void;
}

const DAY_LABELS: Record<string, string> = {
  SENIN: 'Senin',
  SELASA: 'Selasa',
  RABU: 'Rabu',
  KAMIS: 'Kamis',
  JUMAT: 'Jumat',
  SABTU: 'Sabtu',
  MINGGU: 'Minggu',
};

function formatIDR(amount: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(d);
}

function formatTodayLong(): string {
  return new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(new Date());
}

function SchoolBuildingIllustration({ className = 'w-28 h-24' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 124" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="schRoof" x1="20" y1="22" x2="160" y2="54" gradientUnits="userSpaceOnUse">
          <stop stopColor="#A78BFA" />
          <stop offset="1" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id="schWall" x1="30" y1="50" x2="150" y2="116" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#EDE9FE" />
        </linearGradient>
        <linearGradient id="schDoor" x1="80" y1="86" x2="100" y2="116" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      {/* Left & Right Wings */}
      <rect x="22" y="54" width="136" height="62" rx="8" fill="url(#schWall)" />
      <path d="M18 56L34 40H146L162 56H18Z" fill="url(#schRoof)" />
      {/* Center Tower */}
      <rect x="64" y="28" width="52" height="88" rx="6" fill="#FFFFFF" stroke="#DDD6FE" strokeWidth="1.5" />
      <path d="M58 30L90 10L122 30H58Z" fill="#7C3AED" />
      {/* Clock */}
      <circle cx="90" cy="44" r="9.5" fill="#F5F3FF" stroke="#6D28D9" strokeWidth="2" />
      <path d="M90 39V44L93.5 46" stroke="#4C1D95" strokeWidth="1.8" strokeLinecap="round" />
      {/* Entrance pediment & warm glowing doors */}
      <path d="M72 80L90 68L108 80H72Z" fill="#7C3AED" />
      <rect x="78" y="82" width="24" height="34" rx="4" fill="url(#schDoor)" />
      <line x1="90" y1="82" x2="90" y2="116" stroke="#D97706" strokeWidth="1.5" />
      {/* Windows */}
      {[32, 46, 122, 136].map(x => (
        <React.Fragment key={x}>
          <rect x={x} y="64" width="10" height="14" rx="2.5" fill="#DDD6FE" />
          <rect x={x} y="86" width="10" height="14" rx="2.5" fill="#C4B5FD" />
        </React.Fragment>
      ))}
      <rect x="74" y="58" width="10" height="10" rx="2" fill="#DDD6FE" />
      <rect x="96" y="58" width="10" height="10" rx="2" fill="#DDD6FE" />
      {/* Trees */}
      <circle cx="16" cy="96" r="14" fill="#22C55E" />
      <circle cx="24" cy="102" r="11" fill="#4ADE80" />
      <rect x="15" y="106" width="4" height="12" rx="2" fill="#78350F" />
      <circle cx="164" cy="96" r="14" fill="#22C55E" />
      <circle cx="156" cy="102" r="11" fill="#4ADE80" />
      <rect x="162" y="106" width="4" height="12" rx="2" fill="#78350F" />
    </svg>
  );
}

function EdumoraAiMascot({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="24" fill="#FFFFFF" fillOpacity="0.16" />
      <rect x="15" y="16" width="34" height="26" rx="13" fill="#FFFFFF" />
      <rect x="20" y="21" width="24" height="16" rx="8" fill="#1E1B4B" />
      <path d="M25 29C25 27.5 27.5 27.5 27.5 29" stroke="#67E8F9" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M36.5 29C36.5 27.5 39 27.5 39 29" stroke="#67E8F9" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M29 33C30.5 34.4 33.5 34.4 35 33" stroke="#A5F3FC" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="11" y="24" width="4" height="10" rx="2" fill="#C4B5FD" />
      <rect x="49" y="24" width="4" height="10" rx="2" fill="#C4B5FD" />
      <rect x="22" y="44" width="20" height="12" rx="6" fill="#EDE9FE" />
      <circle cx="52" cy="14" r="3" fill="#FDE047" />
    </svg>
  );
}

function AttendanceSparkline({ series }: { series: Array<{ date: string; rate: number }> }) {
  if (!series.length) {
    return <div className="h-9 flex items-center text-[11px] text-slate-400">Belum ada tren sesi</div>;
  }
  const width = 108;
  const height = 38;
  const pad = 5;
  const minVal = Math.max(0, Math.min(...series.map(s => s.rate)) - 5);
  const maxVal = Math.min(100, Math.max(...series.map(s => s.rate)) + 5);
  const span = Math.max(10, maxVal - minVal);

  const pts = series.map((s, idx) => {
    const x = series.length === 1 ? width / 2 : pad + (idx * (width - pad * 2)) / (series.length - 1);
    const y = height - pad - ((s.rate - minVal) / span) * (height - pad * 2);
    return { x, y };
  });
  const pathD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[112px] h-10 overflow-visible" aria-hidden="true">
      <path d={pathD} fill="none" stroke="#6D3BE8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, idx) => (
        <circle key={idx} cx={p.x} cy={p.y} r="2.6" fill="#FFFFFF" stroke="#5B2ED6" strokeWidth="1.8" />
      ))}
    </svg>
  );
}

export default function PrincipalHomeDashboard({
  userName,
  role,
  schoolName,
  schoolLevel,
  npsn,
  tenantName,
  demo,
  metrics,
  executive,
  ppdbTotal,
  ppdbVerified,
  assignmentsFallbackCount,
  examsFallbackCount,
  announcementsFallback,
  websiteDomain,
  canAccessTab,
  canUseAI,
  onNavigate,
  onOpenMenu,
  onOpenAI,
}: PrincipalHomeDashboardProps) {
  const greetingTitle =
    role === 'SCHOOL_PRINCIPAL'
      ? userName || 'Bapak/Ibu Kepala Sekolah'
      : role === 'YAYASAN_ADMIN'
        ? userName || 'Pengurus Yayasan'
        : userName || 'Administrator Sekolah';

  const activeAssignments = executive ? executive.activeAssignmentsCount : assignmentsFallbackCount;
  const activeExams = executive ? executive.activeExamsCount : examsFallbackCount;
  const attendanceRate = executive?.attendanceRatePct;
  const avgGrade = executive?.averageGrade;
  const classAchievements = executive?.classAchievements || [];
  const todaySchedule = executive?.todaySchedule || [];
  const recentAnnouncements =
    executive && executive.recentAnnouncements.length > 0
      ? executive.recentAnnouncements
      : announcementsFallback.slice(0, 3);
  const upcomingEvents = executive?.upcomingEvents || [];
  const topHighlight = executive?.topHighlight || null;

  const scheduleDayLabel = executive?.scheduleIsToday
    ? formatTodayLong()
    : `Jadwal ${DAY_LABELS[executive?.scheduleDayOfWeek || 'SENIN'] || 'Berikutnya'}`;

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {/* 1. PURPLE EXECUTIVE HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B2ED6] via-[#6D3BE8] to-[#8C5CF7] text-white p-4 sm:p-5 shadow-lg shadow-indigo-500/15">
        <div className="absolute -right-8 -top-10 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-12 w-36 h-36 rounded-full bg-purple-300/15 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="min-w-0 space-y-1.5">
            <p className="text-xs sm:text-sm font-medium text-indigo-100/95">Selamat datang,</p>
            <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-tight text-white">
              {greetingTitle}
            </h1>
            <p className="text-xs sm:text-sm text-indigo-100/90 leading-snug">
              Ringkasan kondisi {schoolName || 'sekolah'} hari ini.
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white/15 border border-white/20 text-[11px] font-semibold text-white">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>{formatTodayLong()}</span>
              </span>
              {schoolLevel && (
                <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-white/15 border border-white/20 text-[11px] font-semibold text-indigo-50">
                  {schoolLevel} {npsn ? `· NPSN ${npsn}` : ''}
                </span>
              )}
            </div>
          </div>

          <div className="shrink-0 hidden min-[360px]:block">
            <SchoolBuildingIllustration className="w-28 h-24 sm:w-36 sm:h-28 drop-shadow-md" />
          </div>
        </div>
      </section>

      {/* 2. 4-COLUMN QUICK ACCESS TILES */}
      <section aria-label="Akses cepat sekolah" className="grid grid-cols-4 gap-2 sm:gap-3">
        <button
          type="button"
          disabled={!canAccessTab('students')}
          onClick={() => onNavigate('students')}
          className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-2.5 sm:p-3.5 flex flex-col items-center justify-center gap-1.5 shadow-2xs hover:border-[#6D3BE8] transition-colors cursor-pointer disabled:opacity-40"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#5B2ED6] dark:text-indigo-300 flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
          <span className="text-[11px] sm:text-xs font-bold text-[#1E164B] dark:text-white text-center leading-tight">
            Data Siswa
          </span>
        </button>

        <button
          type="button"
          disabled={!canAccessTab('timetables') && !canAccessTab('grading')}
          onClick={() => onNavigate(canAccessTab('timetables') ? 'timetables' : 'grading')}
          className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-2.5 sm:p-3.5 flex flex-col items-center justify-center gap-1.5 shadow-2xs hover:border-emerald-400 transition-colors cursor-pointer disabled:opacity-40"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <span className="text-[11px] sm:text-xs font-bold text-[#1E164B] dark:text-white text-center leading-tight">
            Akademik
          </span>
        </button>

        <button
          type="button"
          disabled={!canAccessTab('finance')}
          onClick={() => onNavigate('finance')}
          className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-2.5 sm:p-3.5 flex flex-col items-center justify-center gap-1.5 shadow-2xs hover:border-amber-400 transition-colors cursor-pointer disabled:opacity-40"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300 flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <span className="text-[11px] sm:text-xs font-bold text-[#1E164B] dark:text-white text-center leading-tight">
            Keuangan
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenMenu}
          className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-2.5 sm:p-3.5 flex flex-col items-center justify-center gap-1.5 shadow-2xs hover:border-sky-400 transition-colors cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-300 flex items-center justify-center">
            <LayoutGrid className="w-5 h-5" />
          </div>
          <span className="text-[11px] sm:text-xs font-bold text-[#1E164B] dark:text-white text-center leading-tight">
            Lainnya
          </span>
        </button>
      </section>

      {/* 3. RINGKASAN SEKOLAH (6 REAL METRIC CARDS) */}
      <section aria-label="Ringkasan Sekolah" className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
            Ringkasan Sekolah
          </h2>
          <span className="px-2.5 py-1 rounded-xl bg-white dark:bg-[#141c28] border border-indigo-100 dark:border-slate-800 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {demo ? 'Data Aktual Sekolah' : 'Data Live Sekolah'}
          </span>
        </div>

        <div className="grid grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
          <button
            type="button"
            disabled={!canAccessTab('students')}
            onClick={() => onNavigate('students')}
            className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-2.5 sm:p-3.5 text-left shadow-2xs hover:border-[#6D3BE8] transition-colors cursor-pointer disabled:cursor-default"
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-[#5B2ED6] dark:text-indigo-300 flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5" />
              </div>
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
                Total Siswa
              </span>
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[#1E164B] dark:text-white tabular-nums leading-none">
              {metrics?.activeStudents ?? '—'}
            </div>
            <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 mt-1 truncate">
              {metrics?.classroomsCount ?? 0} rombel
            </div>
          </button>

          <button
            type="button"
            disabled={!canAccessTab('hr_payroll')}
            onClick={() => onNavigate('hr_payroll')}
            className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-2.5 sm:p-3.5 text-left shadow-2xs hover:border-sky-400 transition-colors cursor-pointer disabled:cursor-default"
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="w-7 h-7 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
                <UserCheck className="w-3.5 h-3.5" />
              </div>
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
                Total Guru
              </span>
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[#1E164B] dark:text-white tabular-nums leading-none">
              {executive?.totalTeachers ?? '—'}
            </div>
            <div className="text-[10px] font-semibold text-sky-600 dark:text-sky-400 mt-1 truncate">
              Pendidik aktif
            </div>
          </button>

          <button
            type="button"
            disabled={!canAccessTab('attendance')}
            onClick={() => onNavigate('attendance')}
            className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-2.5 sm:p-3.5 text-left shadow-2xs hover:border-emerald-400 transition-colors cursor-pointer disabled:cursor-default"
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <CalendarCheck2 className="w-3.5 h-3.5" />
              </div>
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
                Kehadiran
              </span>
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[#1E164B] dark:text-white tabular-nums leading-none">
              {attendanceRate != null ? `${String(attendanceRate).replace('.', ',')}%` : '—'}
            </div>
            <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 mt-1 truncate">
              {metrics?.attendanceCheckInsToday ?? 0} hari ini
            </div>
          </button>

          <button
            type="button"
            disabled={!canAccessTab('lms')}
            onClick={() => onNavigate('lms')}
            className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-2.5 sm:p-3.5 text-left shadow-2xs hover:border-amber-400 transition-colors cursor-pointer disabled:cursor-default"
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                <ClipboardList className="w-3.5 h-3.5" />
              </div>
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
                Tugas Aktif
              </span>
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[#1E164B] dark:text-white tabular-nums leading-none">
              {activeAssignments}
            </div>
            <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-400 mt-1 truncate">
              Modul belajar
            </div>
          </button>

          <button
            type="button"
            disabled={!canAccessTab('cbt')}
            onClick={() => onNavigate('cbt')}
            className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-2.5 sm:p-3.5 text-left shadow-2xs hover:border-rose-400 transition-colors cursor-pointer disabled:cursor-default"
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                <MonitorCheck className="w-3.5 h-3.5" />
              </div>
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
                Ujian Aktif
              </span>
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[#1E164B] dark:text-white tabular-nums leading-none">
              {activeExams}
            </div>
            <div className="text-[10px] font-semibold text-rose-700 dark:text-rose-400 mt-1 truncate">
              Ujian CBT
            </div>
          </button>

          <button
            type="button"
            disabled={!canAccessTab('grading')}
            onClick={() => onNavigate('grading')}
            className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-2.5 sm:p-3.5 text-left shadow-2xs hover:border-purple-400 transition-colors cursor-pointer disabled:cursor-default"
          >
            <div className="flex items-center gap-1.5 mb-1.5">
              <div className="w-7 h-7 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                <GraduationCap className="w-3.5 h-3.5" />
              </div>
              <span className="text-[10px] sm:text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
                Rata Nilai
              </span>
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[#1E164B] dark:text-white tabular-nums leading-none">
              {avgGrade != null ? String(avgGrade).replace('.', ',') : '—'}
            </div>
            <div className="text-[10px] font-semibold text-purple-700 dark:text-purple-400 mt-1 truncate">
              Rekap rapor
            </div>
          </button>
        </div>

        {/* Compact Financial & PPDB Ledger Strip (preserves real SPP & PPDB KPIs cleanly) */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={!canAccessTab('finance')}
            onClick={() => onNavigate('finance')}
            className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-3 text-left shadow-2xs hover:border-amber-400 transition-colors cursor-pointer disabled:cursor-default"
          >
            <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>Penerimaan SPP</span>
              <CreditCard className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            </div>
            <div className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white tabular-nums mt-1 truncate">
              {metrics ? formatIDR(metrics.totalPaidIDR) : '—'}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              Tagihan {formatIDR(metrics?.totalInvoicedIDR ?? 0)}
            </div>
          </button>

          <button
            type="button"
            disabled={!canAccessTab('ppdb')}
            onClick={() => onNavigate('ppdb')}
            className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-3 text-left shadow-2xs hover:border-indigo-400 transition-colors cursor-pointer disabled:cursor-default"
          >
            <div className="flex items-center justify-between gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span>Pendaftar PPDB</span>
              <Sparkles className="w-3.5 h-3.5 text-[#5B2ED6] shrink-0" />
            </div>
            <div className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white tabular-nums mt-1">
              {ppdbTotal} calon
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {ppdbVerified} terverifikasi siap konversi
            </div>
          </button>
        </div>
      </section>

      {/* 4. CAPAIAN AKADEMIK PER KELAS (REAL CLASSROOM SCORES) */}
      <section className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#5B2ED6] dark:text-indigo-300 flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4" />
            </div>
            <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
              Capaian Akademik
            </h2>
          </div>
          <button
            type="button"
            disabled={!canAccessTab('grading')}
            onClick={() => onNavigate('grading')}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#F5F3FF] dark:bg-slate-800 text-[11px] font-bold text-[#5B2ED6] dark:text-indigo-300 cursor-pointer disabled:opacity-50"
          >
            <span>Per Kelas</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {classAchievements.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
            Belum ada nilai penilaian atau rapor tercatat untuk kelas di sekolah ini.
          </p>
        ) : (
          <div className="space-y-2.5">
            {classAchievements.slice(0, 5).map(cls => {
              const score = Math.max(0, Math.min(100, Number(cls.averageScore || 0)));
              return (
                <div key={cls.classroomId} className="flex items-center gap-3">
                  <span className="w-20 sm:w-28 text-xs font-bold text-slate-700 dark:text-slate-200 truncate shrink-0">
                    {cls.classroomName}
                  </span>
                  <div className="flex-1 h-2.5 rounded-full bg-indigo-100/80 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#5B2ED6] to-[#8C5CF7]"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                  <span className="w-11 text-right text-xs font-extrabold text-[#1E164B] dark:text-white tabular-nums shrink-0">
                    {String(score).replace('.', ',')}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. EDUMORA AI BANNER */}
      {canUseAI && (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#4E23C4] via-[#6D3BE8] to-[#8C5CF7] text-white p-4 shadow-md shadow-indigo-500/15">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <EdumoraAiMascot className="w-12 h-12 sm:w-14 sm:h-14 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-white leading-tight">Edumora AI</h2>
                <p className="text-[11px] sm:text-xs text-indigo-100/95 mt-0.5 leading-snug">
                  Asisten cerdas untuk membantu analisis dan keputusan sekolah.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenAI(`Analisis ringkasan eksekutif ${schoolName || 'sekolah'}`)}
              className="shrink-0 inline-flex items-center gap-1 px-3.5 py-2 rounded-2xl bg-white text-[#4E23C4] hover:bg-indigo-50 text-xs font-extrabold shadow-xs cursor-pointer transition-colors"
            >
              <span>Tanya AI</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>
      )}

      {/* 6. BENTO 2-COLUMN INSIGHT GRID (Jadwal, Tugas & Ujian, Pengumuman, Laporan, Sorotan, Agenda) */}
      <div className="grid grid-cols-1 min-[370px]:grid-cols-2 gap-3">
        {/* Card 1: Jadwal Hari Ini */}
        <section className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs flex flex-col justify-between gap-2.5">
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={!canAccessTab('timetables')}
              onClick={() => onNavigate('timetables')}
              className="w-full flex items-center justify-between gap-1 text-left cursor-pointer disabled:cursor-default"
            >
              <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#1E164B] dark:text-white">
                <Calendar className="w-4 h-4 text-[#5B2ED6] shrink-0" />
                <span>Jadwal Sekolah</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <span className="inline-block px-2 py-0.5 rounded-lg bg-[#F5F3FF] dark:bg-indigo-950/60 text-[10px] font-bold text-[#5B2ED6] dark:text-indigo-300">
              {scheduleDayLabel}
            </span>

            {todaySchedule.length === 0 ? (
              <p className="text-[11px] text-slate-500">Belum ada slot jadwal tercatat.</p>
            ) : (
              <div className="space-y-2">
                {todaySchedule.slice(0, 2).map(slot => (
                  <div key={slot.id} className="border-l-2 border-[#6D3BE8] pl-2 space-y-0.5">
                    <div className="text-[11px] font-extrabold text-[#1E164B] dark:text-white tabular-nums">
                      {slot.startTime} – {slot.endTime}
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug line-clamp-1">
                      {slot.subjectName} {slot.classroomName ? `· ${slot.classroomName}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Card 2: Tugas & Ujian */}
        <section className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs space-y-2.5">
          <button
            type="button"
            disabled={!canAccessTab('lms')}
            onClick={() => onNavigate('lms')}
            className="w-full flex items-center justify-between gap-1 text-left cursor-pointer disabled:cursor-default"
          >
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#1E164B] dark:text-white">
              <ClipboardList className="w-4 h-4 text-[#5B2ED6] shrink-0" />
              <span>Tugas &amp; Ujian</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <div className="space-y-2">
            <button
              type="button"
              disabled={!canAccessTab('lms')}
              onClick={() => onNavigate('lms')}
              className="w-full rounded-2xl bg-[#F8F7FE] dark:bg-slate-900/70 p-2.5 flex items-center gap-2.5 text-left hover:bg-indigo-50/70 transition-colors cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-800 text-[#5B2ED6] dark:text-indigo-300 flex items-center justify-center shrink-0 shadow-2xs">
                <ClipboardList className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-500">Tugas Aktif</div>
                <div className="text-base font-extrabold text-[#1E164B] dark:text-white tabular-nums leading-tight">
                  {activeAssignments}
                </div>
              </div>
            </button>

            <button
              type="button"
              disabled={!canAccessTab('cbt')}
              onClick={() => onNavigate('cbt')}
              className="w-full rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 p-2.5 flex items-center gap-2.5 text-left hover:bg-emerald-50 transition-colors cursor-pointer"
            >
              <div className="w-8 h-8 rounded-xl bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0 shadow-2xs">
                <MonitorCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-500">Ujian Aktif</div>
                <div className="text-base font-extrabold text-[#1E164B] dark:text-white tabular-nums leading-tight">
                  {activeExams}
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* Card 3: Pengumuman */}
        <section className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs space-y-2.5">
          <button
            type="button"
            disabled={!canAccessTab('announcements')}
            onClick={() => onNavigate('announcements')}
            className="w-full flex items-center justify-between gap-1 text-left cursor-pointer disabled:cursor-default"
          >
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#1E164B] dark:text-white">
              <Megaphone className="w-4 h-4 text-[#5B2ED6] shrink-0" />
              <span>Pengumuman</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          {recentAnnouncements.length === 0 ? (
            <p className="text-[11px] text-slate-500">Belum ada pengumuman sekolah.</p>
          ) : (
            <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-100 dark:border-amber-900/40 p-2.5 space-y-1">
              <div className="text-xs font-extrabold text-[#1E164B] dark:text-white leading-snug line-clamp-2">
                {recentAnnouncements[0].title}
              </div>
              <div className="text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                {formatShortDate(recentAnnouncements[0].createdAt)}
              </div>
            </div>
          )}
        </section>

        {/* Card 4: Laporan Kehadiran (Real Sparkline) */}
        <section className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs space-y-2">
          <button
            type="button"
            disabled={!canAccessTab('analytics')}
            onClick={() => onNavigate('analytics')}
            className="w-full flex items-center justify-between gap-1 text-left cursor-pointer disabled:cursor-default"
          >
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#1E164B] dark:text-white">
              <BarChart3 className="w-4 h-4 text-[#5B2ED6] shrink-0" />
              <span>Laporan</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
            Rekap Kehadiran Sekolah
          </div>

          <div className="flex items-end justify-between gap-2">
            <div>
              <div className="text-base sm:text-lg font-extrabold text-[#1E164B] dark:text-white tabular-nums leading-none">
                {attendanceRate != null ? `${String(attendanceRate).replace('.', ',')}%` : '—'}
              </div>
              <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
                {executive?.attendanceSeries?.length || 0} sesi terekam
              </div>
            </div>
            <AttendanceSparkline series={executive?.attendanceSeries || []} />
          </div>
        </section>

        {/* Card 5: Sorotan Kelas Tertinggi */}
        <section className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs space-y-2.5">
          <button
            type="button"
            disabled={!canAccessTab('grading')}
            onClick={() => onNavigate('grading')}
            className="w-full flex items-center justify-between gap-1 text-left cursor-pointer disabled:cursor-default"
          >
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#1E164B] dark:text-white">
              <Trophy className="w-4 h-4 text-[#5B2ED6] shrink-0" />
              <span>Sorotan</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          {topHighlight ? (
            <div className="rounded-2xl bg-[#F8F7FE] dark:bg-slate-900/70 p-2.5 flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#1E164B] dark:text-white truncate">
                  {topHighlight.classroomName}
                </div>
                <div className="text-[10px] text-slate-500">Nilai Tertinggi</div>
                <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-indigo-100 dark:bg-indigo-950 text-[#4E23C4] dark:text-indigo-200 text-[11px] font-extrabold tabular-nums">
                  {String(topHighlight.averageScore ?? 0).replace('.', ',')}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-slate-500">Belum ada sorotan nilai kelas.</p>
          )}
        </section>

        {/* Card 6: Agenda Sekolah */}
        <section className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-3.5 sm:p-4 shadow-xs space-y-2.5">
          <button
            type="button"
            disabled={!canAccessTab('events')}
            onClick={() => onNavigate('events')}
            className="w-full flex items-center justify-between gap-1 text-left cursor-pointer disabled:cursor-default"
          >
            <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-[#1E164B] dark:text-white">
              <Calendar className="w-4 h-4 text-[#5B2ED6] shrink-0" />
              <span>Agenda Sekolah</span>
            </span>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>

          {upcomingEvents.length === 0 ? (
            <p className="text-[11px] text-slate-500">Belum ada agenda kegiatan terdaftar.</p>
          ) : (
            <div className="rounded-2xl bg-[#F8F7FE] dark:bg-slate-900/70 p-2.5 space-y-1">
              <div className="text-xs font-extrabold text-[#1E164B] dark:text-white leading-snug line-clamp-2">
                {upcomingEvents[0].title}
              </div>
              <div className="text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                {formatShortDate(upcomingEvents[0].startAt)}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* 7. GOVERNANCE & PUBLIC WEBSITE COMPACT STRIP */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {canAccessTab('website') && (
          <button
            type="button"
            onClick={() => onNavigate('website')}
            className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-3 flex items-center justify-between gap-3 text-left shadow-2xs hover:border-indigo-300 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                <Globe className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#1E164B] dark:text-white">Website Publik Sekolah</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate font-mono">
                  {websiteDomain || tenantName || 'Kelola profil & berita'}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        )}

        {canAccessTab('audit') && (
          <button
            type="button"
            onClick={() => onNavigate('audit')}
            className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-3 flex items-center justify-between gap-3 text-left shadow-2xs hover:border-emerald-300 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#1E164B] dark:text-white">Audit &amp; Kepatuhan UU PDP</div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  Jejak aktivitas dan tata kelola data
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        )}
      </section>
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Clock,
  FileText,
  GraduationCap,
  LayoutGrid,
  Library,
  Lock,
  Megaphone,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  Wallet,
  X,
} from 'lucide-react';
import type { TabId } from '../app/navigation.ts';

interface StudyBuddyStatus {
  enabled: boolean;
  allowed: boolean;
  examLock: {
    locked: boolean;
    examId?: string;
    examTitle?: string;
    deadlineAt?: string;
    remainingMinutes?: number;
  };
  agePolicy: {
    tier: 'SD' | 'SMP' | 'SMA';
    gradeLevel: number;
    ageGroupLabel: string;
    rules: string[];
  };
  quota: {
    usedToday: number;
    dailyLimit: number;
    remainingToday: number;
  };
  aiConfigured?: boolean;
  demoMode?: boolean;
}

interface StudentHomeDashboardProps {
  token: string;
  studentData: any;
  planModules: string[];
  userName: string;
  onNavigate?: (tab: TabId) => void;
  onOpenMenu?: () => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

interface ChatEntry {
  id: string;
  sender: 'bot' | 'student';
  text: string;
  time: string;
  blockedByPolicy?: boolean;
  policyReason?: string;
}

const DAY_ORDER = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'];
const DAY_LABELS: Record<string, string> = {
  SENIN: 'Senin',
  SELASA: 'Selasa',
  RABU: 'Rabu',
  KAMIS: 'Kamis',
  JUMAT: 'Jumat',
  SABTU: 'Sabtu',
};

const JS_DAY_TO_ENUM: Record<number, string> = {
  1: 'SENIN',
  2: 'SELASA',
  3: 'RABU',
  4: 'KAMIS',
  5: 'JUMAT',
  6: 'SABTU',
};

const PREDICATE_LABELS: Record<string, string> = {
  SANGAT_BAIK: 'Sangat Baik',
  BAIK: 'Baik',
  CUKUP: 'Cukup',
  PERLU_BIMBINGAN: 'Perlu Bimbingan',
};

const STUDY_MODES = [
  { id: 'explain', label: 'Jelaskan Konsep' },
  { id: 'hint', label: 'Petunjuk Langkah' },
  { id: 'practice', label: 'Latihan Singkat' },
  { id: 'summary', label: 'Ringkasan' },
] as const;

const STUDY_SUBJECTS = [
  'Umum',
  'Matematika',
  'IPA',
  'Bahasa Indonesia',
  'Informatika',
  'IPS',
];

function formatIDRCompact(amount: number): string {
  const num = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp${new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 }).format(num)}`;
}

function formatScoreId(score: number): string {
  return new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: 1 }).format(score);
}

function formatShortDateId(iso?: string): string {
  if (!iso) return '—';
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return iso;
  return new Date(parsed).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function StudentHeroIllustration() {
  return (
    <svg
      viewBox="0 0 210 132"
      className="w-[146px] sm:w-[196px] h-auto shrink-0 select-none pointer-events-none"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="shBuild" x1="112" y1="36" x2="198" y2="124" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F5F3FF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
        <linearGradient id="shRoof" x1="116" y1="32" x2="190" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>

      {/* Soft hills */}
      <ellipse cx="152" cy="128" rx="68" ry="18" fill="#6D28D9" opacity="0.28" />
      <ellipse cx="76" cy="130" rx="56" ry="16" fill="#4C1D95" opacity="0.24" />

      {/* Trees */}
      <circle cx="104" cy="96" r="14" fill="#6EE7B7" opacity="0.9" />
      <circle cx="96" cy="103" r="10" fill="#34D399" opacity="0.9" />
      <circle cx="195" cy="94" r="13" fill="#6EE7B7" opacity="0.9" />
      <circle cx="201" cy="104" r="9" fill="#34D399" opacity="0.9" />

      {/* School Building */}
      <rect x="116" y="60" width="76" height="62" rx="8" fill="url(#shBuild)" />
      <path d="M110 62 L154 34 L198 62 Z" fill="url(#shRoof)" />
      <rect x="145" y="92" width="18" height="30" rx="4" fill="#7C3AED" />
      <circle cx="154" cy="54" r="7" fill="#FFFFFF" stroke="#8B5CF6" strokeWidth="2" />
      <path d="M154 50 V54 L157 55.5" stroke="#6D28D9" strokeWidth="1.6" strokeLinecap="round" />
      {/* Windows */}
      <rect x="123" y="70" width="12" height="14" rx="2.5" fill="#93C5FD" />
      <rect x="173" y="70" width="12" height="14" rx="2.5" fill="#93C5FD" />
      <rect x="123" y="92" width="12" height="14" rx="2.5" fill="#A5B4FC" />
      <rect x="173" y="92" width="12" height="14" rx="2.5" fill="#A5B4FC" />
      {/* Indonesian Flag */}
      <line x1="154" y1="14" x2="154" y2="35" stroke="#EDE9FE" strokeWidth="2" strokeLinecap="round" />
      <rect x="155" y="15" width="16" height="5.5" rx="1" fill="#EF4444" />
      <rect x="155" y="20.5" width="16" height="5.5" rx="1" fill="#FFFFFF" />

      {/* Cheerful Student Character */}
      {/* Backpack straps & body */}
      <rect x="44" y="88" width="40" height="42" rx="14" fill="#FFFFFF" />
      <path d="M51 90 L55 128" stroke="#6366F1" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M77 90 L73 128" stroke="#6366F1" strokeWidth="4.5" strokeLinecap="round" />
      {/* Purple Tie */}
      <path d="M64 91 L68 99 L64 114 L60 99 Z" fill="#6D28D9" />
      {/* Raised cheerful arm */}
      <path d="M46 98 C32 92 26 78 28 65" stroke="#FDBA74" strokeWidth="9" strokeLinecap="round" />
      <circle cx="28" cy="61" r="6" fill="#FDBA74" />
      {/* Right arm */}
      <path d="M82 99 C91 105 93 116 90 124" stroke="#FDBA74" strokeWidth="8.5" strokeLinecap="round" />
      {/* Head */}
      <circle cx="64" cy="64" r="22" fill="#FED7AA" />
      {/* Hair */}
      <path d="M42 61 C42 44 54 38 66 39 C79 40 87 48 86 61 C81 53 74 51 64 52 C55 52 48 54 42 61 Z" fill="#312E81" />
      {/* Eyes & Smile */}
      <circle cx="57" cy="64" r="2.6" fill="#1E1B4B" />
      <circle cx="71" cy="64" r="2.6" fill="#1E1B4B" />
      <circle cx="52" cy="70" r="3" fill="#FDA4AF" opacity="0.55" />
      <circle cx="76" cy="70" r="3" fill="#FDA4AF" opacity="0.55" />
      <path d="M58 72 Q64 78 70 72" stroke="#9A3412" strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export default function StudentHomeDashboard({
  token,
  studentData,
  planModules,
  userName,
  onNavigate,
  onOpenMenu,
  notify,
}: StudentHomeDashboardProps) {
  const assignmentsRef = useRef<HTMLElement | null>(null);

  const student = studentData?.student;
  const school = studentData?.school;
  const classroom = studentData?.classroom;
  const academicYearName = studentData?.academicYearName || 'Tahun Ajaran 2026/2027';
  const wallet = studentData?.wallet;
  const card = studentData?.card;
  const attendanceStats = studentData?.attendanceStats || { total: 0, present: 0, attendanceRate: 0 };
  const reportCard = studentData?.reportCard || null;
  const schedule: any[] = Array.isArray(studentData?.schedule) ? studentData.schedule : [];
  const assignments: any[] = Array.isArray(studentData?.assignments) ? studentData.assignments : [];
  const cbtExams: any[] = Array.isArray(studentData?.cbtExams) ? studentData.cbtExams : [];
  const courseModules: any[] = Array.isArray(studentData?.courseModules) ? studentData.courseModules : [];
  const announcements: any[] = Array.isArray(studentData?.announcements) ? studentData.announcements : [];

  // Schedule day selector (uses real days available in student's schedule)
  const availableDays = useMemo(() => {
    const present = new Set(schedule.map(s => String(s.dayOfWeek || '').toUpperCase()));
    return DAY_ORDER.filter(d => present.has(d));
  }, [schedule]);

  const defaultDay = useMemo(() => {
    const todayEnum = JS_DAY_TO_ENUM[new Date().getDay()];
    if (todayEnum && availableDays.includes(todayEnum)) return todayEnum;
    return availableDays[0] || 'SENIN';
  }, [availableDays]);

  const [selectedDay, setSelectedDay] = useState<string>(defaultDay);
  useEffect(() => {
    setSelectedDay(defaultDay);
  }, [defaultDay]);

  const filteredSchedule = useMemo(() => {
    return schedule
      .filter(s => String(s.dayOfWeek || '').toUpperCase() === selectedDay)
      .sort((a, b) => String(a.startTime || '').localeCompare(String(b.startTime || '')));
  }, [schedule, selectedDay]);

  // Assignment filter state (all / pending / submitted)
  const [assignmentFilter, setAssignmentFilter] = useState<'ALL' | 'PENDING' | 'SUBMITTED'>('ALL');
  const submittedAssignments = assignments.filter(a => Boolean(a.submission));
  const pendingAssignments = assignments.filter(a => !a.submission);
  const filteredAssignments =
    assignmentFilter === 'PENDING'
      ? pendingAssignments
      : assignmentFilter === 'SUBMITTED'
        ? submittedAssignments
        : assignments;

  // Active CBT Exams count
  const activeExams = cbtExams.filter(e => e.isActive);

  // Detail bottom sheet for Rapor & Kehadiran
  const [detailSheet, setDetailSheet] = useState<'report' | null>(null);

  // Teman Belajar AI Modal state
  const [studyBuddyOpen, setStudyBuddyOpen] = useState(false);
  const [studyBuddyStatus, setStudyBuddyStatus] = useState<StudyBuddyStatus | null>(
    studentData?.studyBuddy || null,
  );
  const [buddySubject, setBuddySubject] = useState('Matematika');
  const [buddyMode, setBuddyMode] = useState<'explain' | 'hint' | 'practice' | 'summary'>('explain');
  const [buddyInput, setBuddyInput] = useState('');
  const [buddySending, setBuddySending] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatEntry[]>(() => [
    {
      id: 'welcome',
      sender: 'bot',
      text: `Halo ${(student?.fullName || userName || 'Teman').split(' ')[0]}! Aku Teman Belajar AI yang siap membantu memahami materi pelajaran langkah demi langkah. Apa yang ingin kita pelajari hari ini?`,
      time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  useEffect(() => {
    if (studentData?.studyBuddy) {
      setStudyBuddyStatus(studentData.studyBuddy);
    }
  }, [studentData?.studyBuddy]);

  const refreshStudyBuddyStatus = async () => {
    try {
      const res = await fetch('/api/v1/student-portal/study-buddy/status', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.data) {
        setStudyBuddyStatus(j.data);
      }
    } catch {
      // keep existing snapshot
    }
  };

  const openStudyBuddy = (presetSubject?: string, presetQuestion?: string) => {
    if (presetSubject) setBuddySubject(presetSubject);
    if (presetQuestion) setBuddyInput(presetQuestion);
    setStudyBuddyOpen(true);
    void refreshStudyBuddyStatus();
  };

  const handleAskStudyBuddy = async (e?: React.FormEvent, overrideQuestion?: string) => {
    e?.preventDefault();
    const q = (overrideQuestion ?? buddyInput).trim();
    if (!q || buddySending) return;

    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    setChatMessages(prev => [...prev, { id: `u-${Date.now()}`, sender: 'student', text: q, time: nowTime }]);
    setBuddyInput('');
    setBuddySending(true);

    try {
      const res = await fetch('/api/v1/student-portal/study-buddy/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ question: q, subject: buddySubject, mode: buddyMode }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status === 423) {
        if (j.data?.examLock) {
          setStudyBuddyStatus(prev => (prev ? { ...prev, allowed: false, examLock: j.data.examLock } : prev));
        }
        setChatMessages(prev => [
          ...prev,
          {
            id: `lock-${Date.now()}`,
            sender: 'bot',
            text:
              j.error?.message ||
              'Teman Belajar AI dikunci otomatis selama ujian resmi berlangsung. Selesaikan ujianmu terlebih dahulu ya.',
            time: nowTime,
            blockedByPolicy: true,
            policyReason: 'EXAM_IN_PROGRESS',
          },
        ]);
        notify('Teman Belajar AI terkunci sementara selama ujian resmi berlangsung.', 'error');
        return;
      }
      if (!res.ok) {
        notify(j.error?.message || 'Teman Belajar AI belum dapat merespons.', 'error');
        return;
      }
      if (j.data?.status) {
        setStudyBuddyStatus(j.data.status);
      }
      setChatMessages(prev => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: j.data?.answer || 'Silakan coba pertanyaan lain seputar materi pelajaranmu.',
          time: nowTime,
          blockedByPolicy: Boolean(j.data?.blockedByPolicy),
          policyReason: j.data?.policyReason,
        },
      ]);
    } catch {
      notify('Koneksi ke Teman Belajar AI gagal.', 'error');
    } finally {
      setBuddySending(false);
    }
  };

  const examLocked = Boolean(studyBuddyStatus?.examLock?.locked);
  const canUseStudyBuddy = Boolean(studyBuddyStatus?.enabled ?? true);

  const quickActions = [
    {
      id: 'lms',
      label: 'Belajar',
      icon: BookOpen,
      box: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300',
      show: planModules.includes('M09'),
      onClick: () => onNavigate?.('lms'),
    },
    {
      id: 'tasks',
      label: 'Tugas',
      icon: ClipboardList,
      box: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300',
      show: planModules.includes('M09'),
      onClick: () => assignmentsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    },
    {
      id: 'grades',
      label: 'Rapor',
      icon: Award,
      box: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300',
      show: planModules.includes('M08'),
      onClick: () => setDetailSheet('report'),
    },
    {
      id: 'cbt',
      label: 'Ujian',
      icon: ClipboardCheck,
      box: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300',
      show: planModules.includes('M10'),
      onClick: () => onNavigate?.('cbt'),
    },
    {
      id: 'library',
      label: 'Perpus',
      icon: Library,
      box: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300',
      show: planModules.includes('M17'),
      onClick: () => onNavigate?.('library'),
    },
    {
      id: 'wallet',
      label: 'Dompet',
      icon: Wallet,
      box: 'bg-orange-50 text-orange-600 dark:bg-orange-950/60 dark:text-orange-300',
      show: planModules.includes('M12') || planModules.includes('M13'),
      onClick: () => onNavigate?.('canteen_wallet'),
    },
    {
      id: 'ai',
      label: 'Teman AI',
      icon: examLocked ? Lock : Sparkles,
      box: examLocked
        ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300'
        : 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-950/60 dark:text-fuchsia-300',
      show: canUseStudyBuddy,
      onClick: () => openStudyBuddy(),
    },
    {
      id: 'more',
      label: 'Lainnya',
      icon: LayoutGrid,
      box: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
      show: true,
      onClick: () => (onOpenMenu ? onOpenMenu() : onNavigate?.('events')),
    },
  ].filter(item => item.show);

  const subjectAccent = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes('mat')) return { icon: BookOpen, cls: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300' };
    if (lower.includes('ipa') || lower.includes('sains')) return { icon: Sparkles, cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300' };
    if (lower.includes('indo') || lower.includes('bahasa')) return { icon: FileText, cls: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300' };
    if (lower.includes('tik') || lower.includes('koding') || lower.includes('informatika')) return { icon: LayoutGrid, cls: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300' };
    return { icon: GraduationCap, cls: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300' };
  };

  if (!student) {
    return (
      <div className="max-w-5xl mx-auto space-y-4">
        <div className="rounded-3xl bg-gradient-to-br from-[#5B3FE4] via-[#7A5CF5] to-[#A692FA] p-5 text-white">
          <h1 className="text-lg font-extrabold tracking-tight">Beranda siswa</h1>
          <p className="text-xs text-white/90 mt-1">Profil siswa belum terhubung ke akun ini.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-4 pb-6">
      {/* 1. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#573CE2] via-[#7559F4] to-[#A490FA] px-4 py-4 sm:px-6 sm:py-5 text-white shadow-sm">
        <div className="flex items-center justify-between gap-3 relative z-10">
          <div className="min-w-0 space-y-1">
            <h1 className="text-xs font-semibold text-white/85 tracking-normal">
              Beranda siswa
            </h1>
            <p className="text-xs sm:text-sm font-medium text-white/90 leading-snug">
              Selamat datang,
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white leading-tight break-words">
              {student.fullName}
            </h2>
            <p className="text-xs text-white/90 font-medium pt-0.5">
              {classroom?.name || 'Kelas belum ditetapkan'} · {academicYearName}
            </p>
            {school?.name && (
              <p className="text-[11px] text-white/75 hidden sm:block">
                {school.name} {student.nis ? `· NIS ${student.nis}` : ''}
              </p>
            )}
          </div>
          <StudentHeroIllustration />
        </div>
      </section>

      {/* ACTIVE EXAM INTEGRITY BANNER (Visible immediately if official CBT exam is running) */}
      {examLocked && (
        <section
          role="status"
          className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-amber-950 dark:text-amber-100">
                Ujian Resmi Sedang Berlangsung — Teman Belajar AI Terkunci
              </p>
              <p className="text-[11px] text-amber-800 dark:text-amber-200 mt-0.5 leading-snug">
                {studyBuddyStatus?.examLock.examTitle} · Sisa waktu sekitar {studyBuddyStatus?.examLock.remainingMinutes} menit. Akses AI terbuka kembali setelah ujian dikumpulkan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate?.('cbt')}
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            Lanjutkan Ujian
          </button>
        </section>
      )}

      {/* 2. QUICK ACTION GRID (Zero horizontal overflow on 390px) */}
      <section
        aria-label="Akses cepat siswa"
        className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-2.5 sm:p-3 shadow-2xs"
      >
        <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 sm:gap-2">
          {quickActions.map(action => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={action.onClick}
                className="min-h-[64px] flex flex-col items-center justify-center gap-1.5 rounded-xl py-2 px-1 hover:bg-indigo-50/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
              >
                <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${action.box}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-bold text-slate-800 dark:text-slate-200 leading-tight whitespace-nowrap truncate max-w-full">
                  {action.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. CORE METRICS STRIP (Presensi 100%, Nilai Rapor 90,5, Saldo Dompet Rp150.000) */}
      <section aria-label="Ringkasan siswa" className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
        {planModules.includes('M07') && (
          <button
            type="button"
            onClick={() => setDetailSheet('report')}
            className="text-left rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 shadow-2xs hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </span>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate">
                  Presensi
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <div className="mt-2.5 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums leading-none">
              {attendanceStats.total ? `${attendanceStats.attendanceRate}%` : '—'}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {attendanceStats.total
                ? `Hadir ${attendanceStats.present} dari ${attendanceStats.total} sesi`
                : 'Belum ada catatan'}
            </p>
          </button>
        )}

        {planModules.includes('M08') && (
          <button
            type="button"
            onClick={() => setDetailSheet('report')}
            className="text-left rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 shadow-2xs hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4" />
                </span>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate">
                  Nilai Rapor
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <div className="mt-2.5 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums leading-none">
              {reportCard?.finalAverage !== undefined && reportCard?.finalAverage !== null
                ? formatScoreId(Number(reportCard.finalAverage))
                : '—'}
            </div>
            <p className="mt-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              {reportCard?.predicate
                ? PREDICATE_LABELS[reportCard.predicate] || reportCard.predicate
                : 'Menunggu penerbitan'}
            </p>
          </button>
        )}

        {planModules.includes('M12') && (
          <button
            type="button"
            onClick={() => onNavigate?.('canteen_wallet')}
            className="col-span-2 sm:col-span-1 text-left rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 shadow-2xs hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </span>
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 truncate">
                  Saldo Dompet
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
            <div className="mt-2.5 text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums leading-none">
              {wallet ? formatIDRCompact(Number(wallet.balance || 0)) : '—'}
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {wallet
                ? wallet.isFrozen
                  ? 'Kartu dibekukan sementara oleh wali'
                  : `Limit jajan harian ${formatIDRCompact(Number(wallet.dailySpendingLimit || 0))}`
                : 'Dompet kantin belum aktif'}
            </p>
          </button>
        )}
      </section>

      {/* 4. TEMAN BELAJAR AI CARD (Age-Safe & Exam-Integrity Protected) */}
      {canUseStudyBuddy && (
        <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-200/80 dark:border-violet-900/60 p-4 shadow-2xs space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                  examLocked
                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300'
                    : 'bg-gradient-to-br from-[#5B3FE4] to-[#8B5CF6] text-white'
                }`}
              >
                {examLocked ? <Lock className="w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white leading-snug">
                  Teman Belajar AI
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                  {examLocked
                    ? `Dinonaktifkan sementara selama ujian "${studyBuddyStatus?.examLock.examTitle}".`
                    : `${studyBuddyStatus?.agePolicy.ageGroupLabel || 'Ramah anak'} · Bimbingan konsep bertahap, nonaktif saat ujian resmi.`}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => openStudyBuddy()}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 cursor-pointer transition-colors ${
                examLocked
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  : 'bg-[#5B3FE4] hover:bg-[#4C31CC] text-white'
              }`}
            >
              {examLocked ? 'Lihat Kebijakan' : 'Tanya AI'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>Filter usia & kejujuran ujian aktif</span>
            </span>
            {studyBuddyStatus?.quota && (
              <span className="tabular-nums font-semibold text-violet-700 dark:text-violet-300">
                Sisa hari ini: {studyBuddyStatus.quota.remainingToday} / {studyBuddyStatus.quota.dailyLimit} pertanyaan
              </span>
            )}
          </div>

          {!examLocked && (
            <div className="flex flex-wrap gap-1.5">
              {[
                { subj: 'Matematika', label: 'Pahami operasi pecahan', q: 'Jelaskan cara menyamakan penyebut pecahan langkah demi langkah' },
                { subj: 'IPA', label: 'Proses fotosintesis', q: 'Bagaimana proses fotosintesis pada tumbuhan terjadi?' },
                { subj: 'Bahasa Indonesia', label: 'Struktur teks eksplanasi', q: 'Apa saja bagian struktur teks eksplanasi?' },
              ].map(chip => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => openStudyBuddy(chip.subj, chip.q)}
                  className="px-3 py-1.5 rounded-xl bg-violet-50/80 dark:bg-violet-950/50 hover:bg-violet-100 dark:hover:bg-violet-900/60 text-violet-800 dark:text-violet-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 5. MAIN 2-COLUMN ACADEMIC WORKSPACE (Jadwal & Tugas) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* JADWAL PELAJARAN */}
        {planModules.includes('M06') && (
          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Calendar className="w-4 h-4 text-[#5B3FE4] dark:text-indigo-400 shrink-0" />
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                  Jadwal Pelajaran
                </h3>
              </div>
              <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 tabular-nums shrink-0">
                {schedule.length} sesi/pekan
              </span>
            </div>

            {availableDays.length > 0 && (
              <div className="flex items-center gap-1 overflow-x-auto pb-0.5" role="tablist" aria-label="Pilih hari jadwal">
                {availableDays.map(day => {
                  const active = selectedDay === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedDay(day)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#5B3FE4] text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-slate-700'
                      }`}
                    >
                      {DAY_LABELS[day] || day}
                    </button>
                  );
                })}
              </div>
            )}

            {filteredSchedule.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                Belum ada jadwal pelajaran untuk hari ini.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredSchedule.map(slot => {
                  const style = subjectAccent(slot.subjectName || '');
                  const Icon = style.icon;
                  return (
                    <div key={slot.id} className="py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${style.cls}`}>
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                            {slot.subjectName || 'Mata Pelajaran'}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                            {slot.startTime} – {slot.endTime} · {slot.teacherName || 'Guru Pengampu'}
                          </p>
                        </div>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 shrink-0 text-right">
                        {slot.roomName || 'Ruang Kelas'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate?.('timetables')}
              className="w-full py-2.5 px-4 rounded-xl border border-indigo-200 dark:border-slate-700 bg-indigo-50/40 dark:bg-slate-800/60 hover:bg-indigo-50 dark:hover:bg-slate-800 text-xs font-bold text-indigo-800 dark:text-indigo-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Lihat Jadwal Lengkap</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </section>
        )}

        {/* TUGAS BELAJAR (4 real assignments: 2 terkirim, 2 belum dikirim) */}
        {planModules.includes('M09') && (
          <section
            ref={assignmentsRef}
            className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-2xs space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ClipboardList className="w-4 h-4 text-[#5B3FE4] dark:text-indigo-400 shrink-0" />
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                  Tugas Belajar
                </h3>
              </div>
              <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 tabular-nums shrink-0">
                {assignments.length} Tugas
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'ALL' as const, label: `Semua (${assignments.length})` },
                { id: 'PENDING' as const, label: `Belum dikirim (${pendingAssignments.length})` },
                { id: 'SUBMITTED' as const, label: `Terkirim (${submittedAssignments.length})` },
              ].map(tab => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setAssignmentFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                    assignmentFilter === tab.id
                      ? 'bg-[#5B3FE4] text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {filteredAssignments.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                Tidak ada tugas pada kategori ini.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredAssignments.map(asg => {
                  const submitted = Boolean(asg.submission);
                  const style = subjectAccent(asg.subjectName || asg.title || '');
                  const Icon = style.icon;
                  return (
                    <button
                      key={asg.id}
                      type="button"
                      onClick={() => onNavigate?.('lms')}
                      className="w-full text-left py-2.5 first:pt-1 last:pb-1 flex items-start justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-lg px-1 -mx-1 transition-colors cursor-pointer"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${style.cls}`}>
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                            {asg.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                            {asg.subjectName || 'Mata Pelajaran'} · Tenggat {formatShortDateId(asg.dueDate)}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-bold shrink-0 pt-0.5 ${
                          submitted
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {submitted
                          ? asg.submission?.score !== undefined && asg.submission?.score !== null
                            ? `Terkirim · ${asg.submission.score}`
                            : 'Terkirim'
                          : 'Belum dikirim'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate?.('lms')}
              className="w-full py-2.5 px-4 rounded-xl border border-indigo-200 dark:border-slate-700 bg-indigo-50/40 dark:bg-slate-800/60 hover:bg-indigo-50 dark:hover:bg-slate-800 text-xs font-bold text-indigo-800 dark:text-indigo-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Lihat Semua Tugas di LMS</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </section>
        )}
      </div>

      {/* 6. SECONDARY ROW: UJIAN AKTIF (3 real active exams) & MATERI BELAJAR (Real LMS Modules) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* UJIAN AKTIF */}
        {planModules.includes('M10') && (
          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Clock className="w-4 h-4 text-[#5B3FE4] dark:text-indigo-400 shrink-0" />
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                  Ujian Aktif
                </h3>
              </div>
              <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 tabular-nums shrink-0">
                {activeExams.length} Ujian Aktif
              </span>
            </div>

            {cbtExams.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                Belum ada ujian CBT yang dijadwalkan.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {cbtExams.map(exam => {
                  const isRunning = exam.attemptStatus === 'IN_PROGRESS';
                  const isDone = exam.attemptStatus === 'FINALIZED';
                  return (
                    <button
                      key={exam.id}
                      type="button"
                      onClick={() => onNavigate?.('cbt')}
                      className="w-full text-left py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-lg px-1 -mx-1 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            isRunning
                              ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300'
                              : isDone
                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300'
                          }`}
                        >
                          <ClipboardCheck className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug truncate">
                            {exam.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                            {exam.subjectName || 'Mata Pelajaran'} · {exam.durationMinutes} Menit
                            {exam.questionsCount ? ` · ${exam.questionsCount} Soal` : ''}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`text-[11px] font-bold shrink-0 ${
                          isRunning
                            ? 'text-amber-700 dark:text-amber-300'
                            : isDone
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : exam.isActive
                                ? 'text-indigo-700 dark:text-indigo-300'
                                : 'text-slate-500'
                        }`}
                      >
                        {isRunning
                          ? 'Berlangsung'
                          : isDone
                            ? `Nilai ${exam.autoScore ?? 0}`
                            : exam.isActive
                              ? 'Aktif'
                              : 'Tidak aktif'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => onNavigate?.('cbt')}
              className="w-full py-2.5 px-4 rounded-xl bg-[#5B3FE4] hover:bg-[#4C31CC] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>Buka Ruang Ujian</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </section>
        )}

        {/* MATERI BELAJAR (Real LMS Course Modules) */}
        {planModules.includes('M09') && (
          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-2xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Play className="w-4 h-4 text-[#5B3FE4] dark:text-indigo-400 shrink-0" />
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white truncate">
                  Lanjutkan Belajar
                </h3>
              </div>
              <span className="text-xs font-semibold text-indigo-700 dark:text-indigo-300 tabular-nums shrink-0">
                {courseModules.length} Modul
              </span>
            </div>

            {courseModules.length === 0 ? (
              <div className="py-4 text-center space-y-2">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Belum ada modul ajar yang diterbitkan untuk kelasmu.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate?.('lms')}
                  className="text-xs font-bold text-[#5B3FE4] dark:text-indigo-300 hover:underline cursor-pointer"
                >
                  Buka Ruang Belajar LMS
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {courseModules.slice(0, 3).map(mod => {
                  const style = subjectAccent(mod.subjectName || mod.title || '');
                  const Icon = style.icon;
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => onNavigate?.('lms')}
                      className="w-full text-left py-2.5 first:pt-1 last:pb-1 flex items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-lg px-1 -mx-1 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${style.cls}`}>
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-1">
                            {mod.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {mod.subjectName}
                            {mod.description ? ` · ${mod.description}` : ''}
                          </p>
                        </div>
                      </div>
                      <span className="w-8 h-8 rounded-full bg-[#5B3FE4] text-white flex items-center justify-center shrink-0">
                        <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* 7. PENGUMUMAN SEKOLAH (Real School Announcements) */}
      {planModules.includes('M20') && announcements.length > 0 && (
        <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-2xs">
          <button
            type="button"
            onClick={() => onNavigate?.('announcements')}
            className="w-full text-left flex items-center justify-between gap-3 cursor-pointer"
          >
            <div className="flex items-start gap-3 min-w-0">
              <span className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0 mt-0.5">
                <Megaphone className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                  Pengumuman Sekolah
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                  {announcements[0].title}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {formatShortDateId(announcements[0].publishedAt)}
                  {announcements.length > 1 ? ` · +${announcements.length - 1} pengumuman lainnya` : ''}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
          </button>
        </section>
      )}

      {/* DETAIL BOTTOM SHEET: RAPOR & KEHADIRAN */}
      {detailSheet === 'report' && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Ringkasan Rapor dan Kehadiran"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141c28] border border-slate-200 dark:border-slate-800 p-5 space-y-4 max-h-[85vh] overflow-y-auto shadow-xl">
            <div className="w-10 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto sm:hidden" />
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Rapor & Kehadiran
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {student.fullName} · {classroom?.name || 'Kelas'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailSheet(null)}
                aria-label="Tutup ringkasan rapor"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-violet-50/70 dark:bg-violet-950/40 p-3.5">
                <p className="text-[11px] font-semibold text-violet-800 dark:text-violet-300">Rata-rata Rapor</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
                  {reportCard?.finalAverage !== undefined ? formatScoreId(Number(reportCard.finalAverage)) : '—'}
                </p>
                <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                  {reportCard?.predicate ? PREDICATE_LABELS[reportCard.predicate] || reportCard.predicate : 'Belum terbit'}
                </p>
              </div>
              <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 p-3.5">
                <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">Tingkat Kehadiran</p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
                  {attendanceStats.total ? `${attendanceStats.attendanceRate}%` : '—'}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 tabular-nums mt-0.5">
                  Hadir {attendanceStats.present} dari {attendanceStats.total} sesi
                </p>
              </div>
            </div>

            {reportCard?.homeroomNotes && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 space-y-1">
                <p className="text-xs font-bold text-slate-900 dark:text-white">Catatan Wali Kelas</p>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {reportCard.homeroomNotes}
                </p>
                {reportCard.publishedAt && (
                  <p className="text-[11px] text-slate-400 pt-1">
                    Diterbitkan {formatShortDateId(reportCard.publishedAt)}
                  </p>
                )}
              </div>
            )}

            {card && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500 dark:text-slate-400">Kartu Pelajar Pintar</span>
                <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                  {card.cardUid} · {card.status}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setDetailSheet(null)}
              className="w-full py-2.5 rounded-xl bg-[#5B3FE4] hover:bg-[#4C31CC] text-white text-xs font-bold cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* TEMAN BELAJAR AI BOTTOM SHEET / MODAL (Age-Safe & Exam-Integrity Enforced) */}
      {studyBuddyOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Teman Belajar AI"
        >
          <div className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141c28] border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh] overflow-hidden shadow-2xl">
            {/* Header */}
            <div className="px-4 py-3.5 bg-gradient-to-r from-[#573CE2] to-[#7C5DF5] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  {examLocked ? <Lock className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold leading-tight truncate">Teman Belajar AI</h3>
                  <p className="text-[11px] text-white/85 truncate">
                    {studyBuddyStatus?.agePolicy.ageGroupLabel || 'Mode Ramah Anak'} · Kebijakan Sekolah Aktif
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setStudyBuddyOpen(false)}
                aria-label="Tutup Teman Belajar AI"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Policy & Quota Strip */}
            <div className="px-4 py-2.5 bg-violet-50/70 dark:bg-slate-900 border-b border-violet-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-semibold text-violet-900 dark:text-violet-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Membimbing konsep bertahap — tidak menjawab soal ujian resmi</span>
              </span>
              {studyBuddyStatus?.quota && (
                <span className="font-bold text-violet-700 dark:text-violet-300 tabular-nums">
                  Sisa {studyBuddyStatus.quota.remainingToday}/{studyBuddyStatus.quota.dailyLimit} hari ini
                </span>
              )}
            </div>

            {/* Exam Locked View vs Interactive Guided Chat */}
            {examLocked ? (
              <div className="p-6 text-center space-y-4 overflow-y-auto">
                <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 flex items-center justify-center mx-auto">
                  <Lock className="w-7 h-7" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h4 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Teman Belajar AI Terkunci Sementara
                  </h4>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Kamu sedang mengerjakan ujian resmi <strong>{studyBuddyStatus?.examLock.examTitle}</strong>. Sesuai kebijakan kejujuran akademik sekolah, bantuan AI tidak dapat digunakan selama ujian berlangsung.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStudyBuddyOpen(false);
                      onNavigate?.('cbt');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-[#5B3FE4] hover:bg-[#4C31CC] text-white text-xs font-bold cursor-pointer"
                  >
                    Kembali ke Ruang Ujian
                  </button>
                  <button
                    type="button"
                    onClick={() => setStudyBuddyOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Subject & Learning Mode Controls */}
                <div className="px-4 py-2.5 border-b border-slate-100 dark:border-slate-800 space-y-2 shrink-0 bg-white dark:bg-[#141c28]">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {STUDY_SUBJECTS.map(subj => (
                      <button
                        key={subj}
                        type="button"
                        onClick={() => setBuddySubject(subj)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          buddySubject === subj
                            ? 'bg-[#5B3FE4] text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {subj}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {STUDY_MODES.map(m => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setBuddyMode(m.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer border transition-colors ${
                          buddyMode === m.id
                            ? 'border-violet-400 bg-violet-50 text-violet-800 dark:bg-violet-950/60 dark:text-violet-200'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Chat History */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F8F9FE] dark:bg-[#0f1621] min-h-[240px]">
                  {chatMessages.map(msg => {
                    const isBot = msg.sender === 'bot';
                    return (
                      <div key={msg.id} className={`flex ${isBot ? 'justify-start' : 'justify-end'}`}>
                        <div
                          className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                            msg.blockedByPolicy
                              ? 'bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100'
                              : isBot
                                ? 'bg-white dark:bg-[#1a2332] border border-indigo-100 dark:border-slate-700 text-slate-800 dark:text-slate-100'
                                : 'bg-[#5B3FE4] text-white'
                          }`}
                        >
                          {msg.blockedByPolicy && (
                            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-amber-800 dark:text-amber-300 mb-1">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              <span>Kebijakan Sekolah</span>
                            </div>
                          )}
                          <div>{msg.text}</div>
                          <div
                            className={`text-[10px] mt-1 tabular-nums ${
                              isBot ? 'text-slate-400' : 'text-white/75 text-right'
                            }`}
                          >
                            {msg.time}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {buddySending && (
                    <div className="flex justify-start">
                      <div className="rounded-2xl px-3.5 py-2.5 bg-white dark:bg-[#1a2332] border border-indigo-100 dark:border-slate-700 text-xs text-slate-500">
                        Menyiapkan penjelasan ramah belajar…
                      </div>
                    </div>
                  )}
                </div>

                {/* Input Bar */}
                <form
                  onSubmit={handleAskStudyBuddy}
                  className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141c28] flex items-center gap-2 shrink-0"
                >
                  <input
                    type="text"
                    value={buddyInput}
                    onChange={e => setBuddyInput(e.target.value)}
                    placeholder="Tanyakan konsep pelajaranmu di sini..."
                    maxLength={800}
                    disabled={buddySending}
                    className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-violet-500"
                  />
                  <button
                    type="submit"
                    disabled={buddySending || !buddyInput.trim()}
                    aria-label="Kirim pertanyaan ke Teman Belajar AI"
                    className="px-4 py-2.5 rounded-xl bg-[#5B3FE4] hover:bg-[#4C31CC] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Kirim</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

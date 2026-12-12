import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FileText,
  FlaskConical,
  Laptop,
  Layers,
  MapPin,
  Megaphone,
  MessageCircle,
  RefreshCw,
  Sparkles,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import type { TabId } from '../app/navigation.ts';
import { TeacherAvatarArt, TeacherDeskBannerArt } from './ParentIllustrations.tsx';

interface TeacherPortalPanelProps {
  token: string;
  schoolId?: string | null;
  userName?: string;
  role?: string;
  onNavigate: (tab: TabId, recordId?: string) => void;
  onOpenMenu: () => void;
  onOpenContextualAI: (contextLabel: string) => void;
  canAccessTab: (tab: TabId) => boolean;
  canUseAI: boolean;
  hasTeacherPortalApi?: boolean;
  announcementsFallback?: Array<{
    id: string;
    title: string;
    content: string;
    publishedAt: string;
    category?: string;
  }>;
}

const DAY_NAMES_ID: Record<string, string> = {
  MONDAY: 'Senin',
  TUESDAY: 'Selasa',
  WEDNESDAY: 'Rabu',
  THURSDAY: 'Kamis',
  FRIDAY: 'Jumat',
  SATURDAY: 'Sabtu',
  SUNDAY: 'Minggu',
  SENIN: 'Senin',
  SELASA: 'Selasa',
  RABU: 'Rabu',
  KAMIS: 'Kamis',
  JUMAT: 'Jumat',
  SABTU: 'Sabtu',
  MINGGU: 'Minggu',
};

const JS_DAY_TO_ENUM = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

function formatShortDateId(raw?: string): string {
  if (!raw) return 'Terjadwal';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

function formatDateTimeId(raw?: string): string {
  if (!raw) return 'Segera';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

function getWibNowMinutes(): { dayEnums: string[]; minutes: number } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const wd = parts.find(p => p.type === 'weekday')?.value || 'Mon';
  const hour = Number(parts.find(p => p.type === 'hour')?.value || 8);
  const minute = Number(parts.find(p => p.type === 'minute')?.value || 0);
  const map: Record<string, string[]> = {
    Sun: ['SUNDAY', 'MINGGU'],
    Mon: ['MONDAY', 'SENIN'],
    Tue: ['TUESDAY', 'SELASA'],
    Wed: ['WEDNESDAY', 'RABU'],
    Thu: ['THURSDAY', 'KAMIS'],
    Fri: ['FRIDAY', 'JUMAT'],
    Sat: ['SATURDAY', 'SABTU'],
  };
  return { dayEnums: map[wd] || [JS_DAY_TO_ENUM[now.getDay()]], minutes: hour * 60 + minute };
}

function parseHm(hm?: string): number {
  if (!hm) return -1;
  const [h, m] = hm.split(':').map(Number);
  if (Number.isNaN(h)) return -1;
  return h * 60 + (Number.isNaN(m) ? 0 : m);
}

function pickSubjectIcon(subjectName: string) {
  const lower = subjectName.toLowerCase();
  if (lower.includes('ipa') || lower.includes('sains') || lower.includes('kimia') || lower.includes('biologi') || lower.includes('fisika')) {
    return { Icon: FlaskConical, cls: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300' };
  }
  if (/\btik\b/.test(lower) || lower.includes('komputer') || lower.includes('informatika')) {
    return { Icon: Laptop, cls: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300' };
  }
  return { Icon: BookOpen, cls: 'bg-[#EEECFF] text-[#5B52EA] dark:bg-indigo-950/70 dark:text-indigo-300' };
}

export default function TeacherPortalPanel({
  token,
  schoolId,
  userName,
  role,
  onNavigate,
  onOpenMenu,
  onOpenContextualAI,
  canAccessTab,
  canUseAI,
  hasTeacherPortalApi = true,
  announcementsFallback = [],
}: TeacherPortalPanelProps) {
  const [data, setData] = useState<any>(null);
  const [unreadMessages, setUnreadMessages] = useState<number | null>(null);
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [loading, setLoading] = useState(hasTeacherPortalApi);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setError('');

    if (hasTeacherPortalApi) {
      setLoading(true);
      fetch('/api/v1/teacher-portal/me', {
        headers: { Authorization: 'Bearer ' + token },
        signal: controller.signal,
      })
        .then(async r => {
          const j = await r.json();
          if (!r.ok) throw Error(j.error?.message || 'Beranda guru tidak tersedia');
          return j.data;
        })
        .then(d => {
          if (!controller.signal.aborted) {
            setData(d);
            if (d?.classrooms?.length && !selectedClassId) {
              setSelectedClassId(d.classrooms[0].id);
            }
          }
        })
        .catch(e => {
          if (!controller.signal.aborted) setError(e.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    } else {
      setLoading(false);
    }

    if (schoolId) {
      fetch('/api/v1/schools/' + encodeURIComponent(schoolId) + '/workspace/inbox', {
        headers: { Authorization: 'Bearer ' + token },
        signal: controller.signal,
      })
        .then(async r => (r.ok ? r.json() : null))
        .then(j => {
          if (!controller.signal.aborted && j?.data?.entries) {
            setUnreadMessages(j.data.entries.filter((m: any) => !m.read).length);
          }
        })
        .catch(() => {});
    }

    return () => controller.abort();
  }, [token, schoolId]);

  const classrooms: any[] = data?.classrooms || [];
  const activeClass = useMemo(() => {
    if (!classrooms.length) return null;
    return classrooms.find(c => c.id === selectedClassId) || classrooms[0];
  }, [classrooms, selectedClassId]);

  const classLabel = activeClass?.name
    ? activeClass.name.startsWith('Kelas')
      ? activeClass.name
      : `Kelas ${activeClass.name}`
    : 'Semua Kelas';

  const teacherName = data?.teacher?.name || userName || 'Guru Kelas';
  const roleBadge =
    role === 'HOMEROOM_TEACHER' || activeClass
      ? `Wali ${classLabel}`
      : 'Guru Mata Pelajaran';

  const studentsCount = useMemo(() => {
    if (activeClass && data?.studentsByClass && typeof data.studentsByClass[activeClass.id] === 'number') {
      return data.studentsByClass[activeClass.id];
    }
    return data?.summary?.activeStudents || 0;
  }, [activeClass, data]);

  const attendanceSummary = useMemo(() => {
    const sessions: any[] = data?.attendanceSessions || [];
    const scoped = activeClass ? sessions.filter(s => s.classroomId === activeClass.id) : sessions;
    const latest = scoped
      .slice()
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))[0];
    const total = studentsCount || latest?.recordedCount || 0;
    const present = latest
      ? typeof latest.presentCount === 'number'
        ? latest.presentCount
        : latest.recordedCount || 0
      : 0;
    const pct = total > 0 ? Math.min(100, Math.round((present / total) * 100)) : 0;
    return { present, total, pct, hasSession: Boolean(latest) };
  }, [data, activeClass, studentsCount]);

  const scopedAssignments = useMemo(() => {
    const list: any[] = data?.assignments || [];
    return activeClass ? list.filter(a => a.classroomId === activeClass.id) : list;
  }, [data, activeClass]);

  const scopedModules = useMemo(() => {
    const list: any[] = data?.lmsModules || [];
    return activeClass ? list.filter(m => m.classroomId === activeClass.id) : list;
  }, [data, activeClass]);

  const announcementsList = useMemo(() => {
    const apiList = data?.announcements || [];
    return apiList.length ? apiList : announcementsFallback;
  }, [data, announcementsFallback]);

  const messageCount = unreadMessages !== null ? unreadMessages : announcementsList.length;

  const timelineSlots = useMemo(() => {
    const raw: any[] = data?.timetable || [];
    const scoped = activeClass ? raw.filter(t => t.classroomId === activeClass.id) : raw;
    const source = scoped.length ? scoped : raw;
    const { dayEnums, minutes } = getWibNowMinutes();
    const todaySlots = source
      .filter(t => dayEnums.includes(String(t.dayOfWeek || '').toUpperCase()))
      .sort((a, b) => parseHm(a.startTime) - parseHm(b.startTime));

    const chosen = todaySlots.length
      ? todaySlots
      : source.slice().sort((a, b) => parseHm(a.startTime) - parseHm(b.startTime)).slice(0, 4);

    return chosen.map((slot, idx) => {
      const startM = parseHm(slot.startTime);
      const endM = parseHm(slot.endTime);
      const dayKey = String(slot.dayOfWeek || '').toUpperCase();
      const isToday = dayEnums.includes(dayKey);
      const isLiveNow = isToday && startM >= 0 && endM >= 0 && minutes >= startM && minutes <= endM;
      const isNext = idx === 0 && !isLiveNow;
      return {
        ...slot,
        isOngoing: isLiveNow,
        isHighlighted: isLiveNow || isNext,
        statusLabel: isLiveNow ? 'Berlangsung' : isNext ? 'Berikutnya' : '',
        dayLabel: !isToday && dayKey ? DAY_NAMES_ID[dayKey] || slot.dayOfWeek : '',
      };
    });
  }, [data, activeClass]);

  const agendaReminders = useMemo(() => {
    const items: Array<{
      id: string;
      title: string;
      meta: string;
      tab: TabId;
      tone: 'indigo' | 'amber' | 'emerald';
    }> = [];

    const openSessions: any[] = (data?.attendanceSessions || []).filter((s: any) => !s.isClosed);
    if (openSessions.length > 0 && canAccessTab('attendance')) {
      const s = openSessions[0];
      items.push({
        id: 'att-' + s.id,
        title: `Lengkapi Presensi ${s.classroomName || classLabel}`,
        meta: `${formatShortDateId(s.date)} · ${s.recordedCount || 0} siswa tercatat`,
        tab: 'attendance',
        tone: 'amber',
      });
    }

    const assessments: any[] = data?.assessments || [];
    if (assessments.length > 0 && canAccessTab('grading')) {
      const a = assessments[0];
      items.push({
        id: 'asmt-' + a.id,
        title: `Input Nilai ${a.title || a.subjectName || 'Sumatif'}`,
        meta: `${a.subjectName || 'Penilaian'} · ${a.classroomName || classLabel}`,
        tab: 'grading',
        tone: 'indigo',
      });
    }

    const assignments: any[] = scopedAssignments;
    if (assignments.length > 0 && canAccessTab('lms')) {
      const a = assignments[0];
      items.push({
        id: 'asg-' + a.id,
        title: `Periksa Tugas: ${a.title}`,
        meta: a.dueDate ? `Batas ${formatShortDateId(a.dueDate)}` : a.subjectName || 'LMS E-Learning',
        tab: 'lms',
        tone: 'emerald',
      });
    }

    const events: any[] = data?.events || [];
    for (const ev of events.slice(0, 2)) {
      items.push({
        id: 'ev-' + ev.id,
        title: ev.title,
        meta: `${formatDateTimeId(ev.startAt)}${ev.location ? ' · ' + ev.location : ''}`,
        tab: canAccessTab('timetables') ? 'timetables' : 'announcements',
        tone: 'indigo',
      });
    }

    return items.slice(0, 4);
  }, [data, scopedAssignments, classLabel, canAccessTab]);

  const allTeachingActivities: Array<{
    id: TabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    cardBg: string;
    iconColor: string;
  }> = [
    {
      id: 'portals',
      label: 'Portal & AI Merdeka',
      icon: Sparkles,
      cardBg: 'bg-[#F4F2FF] dark:bg-indigo-950/35 border-indigo-100/90 dark:border-indigo-900/50',
      iconColor: 'text-[#5B52EA] dark:text-indigo-300',
    },
    {
      id: 'attendance',
      label: 'Presensi Digital',
      icon: ClipboardCheck,
      cardBg: 'bg-[#EFF6FF] dark:bg-blue-950/30 border-blue-100/90 dark:border-blue-900/50',
      iconColor: 'text-blue-600 dark:text-blue-300',
    },
    {
      id: 'lms',
      label: 'LMS E-Learning',
      icon: Laptop,
      cardBg: 'bg-[#ECFDF5] dark:bg-emerald-950/30 border-emerald-100/90 dark:border-emerald-900/50',
      iconColor: 'text-emerald-600 dark:text-emerald-300',
    },
    {
      id: 'cbt',
      label: 'Ujian Online',
      icon: FileText,
      cardBg: 'bg-[#FFFBEB] dark:bg-amber-950/30 border-amber-100/90 dark:border-amber-900/50',
      iconColor: 'text-amber-600 dark:text-amber-300',
    },
    {
      id: 'grading',
      label: 'Rapor Digital',
      icon: Award,
      cardBg: 'bg-[#FFF1F2] dark:bg-rose-950/30 border-rose-100/90 dark:border-rose-900/50',
      iconColor: 'text-rose-500 dark:text-rose-300',
    },
    {
      id: 'timetables',
      label: 'Jadwal Pelajaran',
      icon: CalendarDays,
      cardBg: 'bg-[#F0F9FF] dark:bg-sky-950/30 border-sky-100/90 dark:border-sky-900/50',
      iconColor: 'text-sky-600 dark:text-sky-300',
    },
  ];
  const teachingActivities = allTeachingActivities.filter(item => canAccessTab(item.id));

  if (loading) {
    return (
      <section className="flex items-center justify-center gap-2.5 rounded-3xl border border-indigo-100/80 bg-white p-8 text-xs font-medium text-slate-500 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
        <RefreshCw className="h-4 w-4 animate-spin text-[#5B52EA]" />
        <span>Memuat Beranda Guru Kelas…</span>
      </section>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-3.5 sm:space-y-4 font-sans">
      {error && (
        <p
          role="alert"
          className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
        >
          {error}
        </p>
      )}

      {/* 1. PURPLE HERO BANNER — BERANDA GURU KELAS */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B60EC] via-[#7A79F6] to-[#AEA7FB] text-white shadow-[0_12px_28px_-12px_rgba(91,96,236,0.45)]">
        <div className="pointer-events-none absolute -top-10 -left-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute right-0 bottom-0 w-[142px] sm:w-[205px] opacity-85 sm:opacity-95">
          <TeacherDeskBannerArt className="w-full h-auto drop-shadow-md" />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#5B60EC]/95 via-[#6C6CF2]/72 to-transparent sm:via-[#6C6CF2]/45" />

        <div className="relative z-10 px-4 py-4 sm:px-6 sm:py-5 flex items-center gap-3.5">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full overflow-hidden bg-white/95 ring-3 ring-white/45 shadow-md shrink-0">
            <TeacherAvatarArt className="w-full h-full" />
          </div>
          <div className="min-w-0 max-w-[235px] sm:max-w-md space-y-1">
            <h2 className="font-sans text-[19px] sm:text-2xl font-extrabold tracking-tight leading-tight text-white">
              Beranda Guru Kelas
            </h2>
            <p className="text-[11.5px] sm:text-[13px] text-white/90 leading-snug">
              Kelola kelas, pembelajaran, penilaian, dan komunikasi orang tua dengan mudah.
            </p>
          </div>
        </div>
      </section>

      {/* 2. COMPACT TEACHER IDENTITY STRIP */}
      <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 px-3.5 py-2.5 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.12)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-full bg-[#EEECFF] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-[13.5px] sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
              {teacherName}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#F1EFFF] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 text-[10.5px] font-bold whitespace-nowrap">
              {roleBadge}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenMenu}
          className="inline-flex items-center gap-1 rounded-full border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-[#4F46E5] dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-800 shrink-0 cursor-pointer transition-colors"
        >
          <span>Profil</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* 3. COMPACT 4-KPI GRID (2 COLUMNS ON MOBILE, 4 ON DESKTOP) */}
      <section aria-label="Ringkasan kelas" className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => canAccessTab('students') && onNavigate('students')}
          className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3 text-left shadow-[0_4px_14px_-8px_rgba(79,70,229,0.12)] hover:border-indigo-300 dark:hover:border-indigo-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-[#EEECFF] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight truncate">
                Siswa
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">{classLabel}</div>
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {studentsCount}
            </span>
            <span className="text-[10.5px] font-semibold text-indigo-600 dark:text-indigo-300">Aktif</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => canAccessTab('attendance') && onNavigate('attendance')}
          className="rounded-2xl bg-white dark:bg-[#141c28] border border-emerald-100/80 dark:border-slate-800 p-3 text-left shadow-[0_4px_14px_-8px_rgba(16,185,129,0.12)] hover:border-emerald-300 dark:hover:border-emerald-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight truncate">
                Kehadiran
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">Hari Ini</div>
            </div>
          </div>
          <div className="mt-2.5 flex items-center justify-between gap-1">
            <span className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums">
              {attendanceSummary.present}
              <span className="text-xs font-semibold text-slate-400">/{attendanceSummary.total}</span>
            </span>
            <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10.5px] font-bold tabular-nums">
              {attendanceSummary.pct}%
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => canAccessTab('lms') && onNavigate('lms')}
          className="rounded-2xl bg-white dark:bg-[#141c28] border border-amber-100/80 dark:border-slate-800 p-3 text-left shadow-[0_4px_14px_-8px_rgba(245,158,11,0.12)] hover:border-amber-300 dark:hover:border-amber-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight truncate">
                Tugas
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">Aktif</div>
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {scopedAssignments.length}
            </span>
            <span className="text-[10.5px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
              {scopedModules.length} modul
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => (canAccessTab('announcements') ? onNavigate('announcements') : onOpenMenu())}
          className="relative rounded-2xl bg-white dark:bg-[#141c28] border border-sky-100/80 dark:border-slate-800 p-3 text-left shadow-[0_4px_14px_-8px_rgba(14,165,233,0.12)] hover:border-sky-300 dark:hover:border-sky-700 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
              <MessageCircle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight truncate">
                Pesan
              </div>
              <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">Sekolah &amp; Wali</div>
            </div>
          </div>
          <div className="mt-2.5 flex items-baseline justify-between">
            <span className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
              {messageCount}
            </span>
            <span className="text-[10.5px] font-semibold text-sky-700 dark:text-sky-300">
              {unreadMessages !== null ? 'Belum dibaca' : 'Terbaru'}
            </span>
          </div>
        </button>
      </section>

      {/* 4. TIMELINE JADWAL MENGAJAR + KELAS & MATERI (STACKED ON MOBILE, 2-COL ON DESKTOP) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Jadwal Mengajar Hari Ini (Timeline) */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.14)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
              <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white">
                Jadwal Mengajar Hari Ini
              </h2>
            </div>
            {canAccessTab('timetables') && (
              <button
                type="button"
                onClick={() => onNavigate('timetables')}
                className="inline-flex items-center gap-0.5 text-xs font-bold text-[#5B52EA] dark:text-indigo-300 hover:underline cursor-pointer shrink-0"
              >
                <span>Lihat Jadwal</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {timelineSlots.length > 0 ? (
            <div className="space-y-2.5">
              {timelineSlots.map((slot, idx) => {
                const { Icon: SubjIcon, cls: subjCls } = pickSubjectIcon(slot.subjectName || '');
                const isLast = idx === timelineSlots.length - 1;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => canAccessTab('timetables') && onNavigate('timetables')}
                    className="w-full flex items-stretch gap-2.5 text-left group cursor-pointer"
                  >
                    {/* Left time column */}
                    <div className="w-[82px] sm:w-[96px] shrink-0 flex flex-col justify-center">
                      <div className="rounded-xl bg-[#F6F5FC] dark:bg-slate-900 border border-indigo-100/70 dark:border-slate-800 px-1.5 py-2 text-center">
                        <div className="text-[10.5px] sm:text-[11px] font-bold text-slate-800 dark:text-slate-100 tabular-nums whitespace-nowrap">
                          {slot.startTime}–{slot.endTime}
                        </div>
                        {slot.dayLabel && (
                          <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-300 mt-0.5">
                            {slot.dayLabel}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Timeline vertical rail */}
                    <div className="flex flex-col items-center shrink-0 pt-3.5">
                      <span
                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                          slot.isHighlighted
                            ? 'bg-[#5B52EA] ring-4 ring-indigo-100 dark:ring-indigo-950'
                            : 'bg-indigo-300 dark:bg-indigo-700'
                        }`}
                      />
                      {!isLast && (
                        <span className="w-0.5 flex-1 bg-indigo-100 dark:bg-slate-800 mt-1" />
                      )}
                    </div>

                    {/* Right subject detail card */}
                    <div
                      className={`flex-1 min-w-0 rounded-2xl border p-2.5 flex items-center gap-2.5 transition-colors ${
                        slot.isHighlighted
                          ? 'bg-[#F5F4FF] dark:bg-indigo-950/35 border-indigo-200/90 dark:border-indigo-800'
                          : 'bg-[#FAF9FE] dark:bg-slate-900/50 border-slate-100 dark:border-slate-800 group-hover:border-indigo-200'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${subjCls}`}>
                        <SubjIcon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                            {slot.subjectName || 'Mata Pelajaran'}
                          </span>
                          {slot.statusLabel && (
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                                slot.isOngoing
                                  ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-indigo-100/90 dark:bg-indigo-950/80 text-[#4F46E5] dark:text-indigo-300'
                              }`}
                            >
                              {slot.statusLabel}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {slot.roomName || `Ruang ${slot.classroomName || classLabel}`}
                          </span>
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-5 text-center text-xs text-slate-500">
              Belum ada jadwal mengajar terpasang untuk {classLabel}.
            </div>
          )}
        </section>

        {/* Kelas & Materi */}
        <section className="lg:col-span-5 rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.14)] space-y-3">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
            <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white">
              Kelas &amp; Materi
            </h2>
          </div>

          {classrooms.length > 0 && (
            <label className="block">
              <span className="sr-only">Pilih kelas ampuan</span>
              <select
                aria-label="Pilih kelas ampuan"
                value={activeClass?.id || ''}
                onChange={e => setSelectedClassId(e.target.value)}
                className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-300 cursor-pointer"
              >
                {classrooms.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name?.startsWith('Kelas') ? c.name : `Kelas ${c.name}`} · Tingkat {c.gradeLevel}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => canAccessTab('lms') && onNavigate('lms')}
              className="w-full min-h-[48px] rounded-2xl border border-indigo-100/80 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/60 hover:border-indigo-300 dark:hover:border-indigo-700 px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-[#EEECFF] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    Materi Pembelajaran
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {scopedModules.length} materi tersedia
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => canAccessTab('lms') && onNavigate('lms')}
              className="w-full min-h-[48px] rounded-2xl border border-indigo-100/80 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/60 hover:border-indigo-300 dark:hover:border-indigo-700 px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    Modul Ajar &amp; Tugas
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {scopedAssignments.length} tugas aktif
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() =>
                canUseAI
                  ? onOpenContextualAI(`Rencana Pembelajaran & Modul Ajar ${classLabel}`)
                  : canAccessTab('lms') && onNavigate('lms')
              }
              className="w-full min-h-[48px] rounded-2xl border border-indigo-100/80 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/60 hover:border-indigo-300 dark:hover:border-indigo-700 px-3 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                    Rencana Pembelajaran
                  </div>
                  <div className="text-[10.5px] text-slate-500 dark:text-slate-400 truncate">
                    Susun cepat dengan Edumora AI
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          </div>
        </section>
      </div>

      {/* 5. AKTIVITAS MENGAJAR (ALL 6 FEATURES, 2-COL ON MOBILE, 6-COL ON DESKTOP) */}
      <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.14)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
            <h1 className="font-sans text-[15px] sm:text-base font-extrabold text-slate-900 dark:text-white">
              Aktivitas mengajar
            </h1>
          </div>
          <button
            type="button"
            onClick={onOpenMenu}
            className="text-xs font-bold text-[#5B52EA] dark:text-indigo-300 hover:underline cursor-pointer"
          >
            Kelola Cepat
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {teachingActivities.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`rounded-2xl border p-3 min-h-[76px] flex flex-col items-center justify-center gap-2 text-center hover:scale-[1.01] active:scale-[0.99] transition-transform cursor-pointer ${item.cardBg}`}
              >
                <div className={`w-9 h-9 rounded-xl bg-white/90 dark:bg-slate-900/70 flex items-center justify-center shadow-2xs ${item.iconColor}`}>
                  <Icon className="w-[18px] h-[18px]" />
                </div>
                <span className="text-[11.5px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 6. CONTEXTUAL EDUMORA AI BAR */}
      {canUseAI && (
        <section className="rounded-3xl bg-gradient-to-r from-[#5B52EA] via-[#6C63F0] to-[#8A7FF6] text-white p-4 shadow-[0_8px_22px_-10px_rgba(91,82,234,0.4)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="font-sans text-sm font-extrabold text-white">Edumora AI Kontekstual</h2>
              <p className="text-[11.5px] text-white/90 leading-snug mt-0.5">
                Bantu susun modul ajar, soal asesmen, atau ringkasan evaluasi belajar untuk {classLabel}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenContextualAI(`Beranda Guru Kelas · ${classLabel}`)}
            className="w-full sm:w-auto rounded-xl bg-white text-[#4F46E5] hover:bg-indigo-50 px-3.5 py-2.5 text-xs font-extrabold shrink-0 cursor-pointer transition-colors shadow-xs"
          >
            Tanya Edumora AI tentang halaman ini
          </button>
        </section>
      )}

      {/* 7. AGENDA & PENGINGAT + PENGUMUMAN SEKOLAH (STACKED VERTICALLY ON MOBILE, 2-COL ON TABLET/DESKTOP) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Agenda & Pengingat */}
        <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.14)] flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
                <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white">
                  Agenda &amp; Pengingat
                </h2>
              </div>
              {agendaReminders.length > 0 && (
                <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-bold flex items-center justify-center tabular-nums">
                  {agendaReminders.length}
                </span>
              )}
            </div>

            {agendaReminders.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {agendaReminders.map(rem => (
                  <button
                    key={rem.id}
                    type="button"
                    onClick={() => onNavigate(rem.tab)}
                    className="w-full py-2.5 first:pt-1 flex items-center justify-between gap-2.5 text-left hover:bg-indigo-50/40 dark:hover:bg-slate-900/50 rounded-xl px-1.5 -mx-1.5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                          rem.tone === 'amber'
                            ? 'bg-amber-500'
                            : rem.tone === 'emerald'
                              ? 'bg-emerald-500'
                              : 'bg-[#5B52EA]'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-snug line-clamp-1">
                          {rem.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {rem.meta}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-3">Semua tugas mengajar sudah tuntas hari ini.</p>
            )}
          </div>

          {canAccessTab('timetables') && (
            <button
              type="button"
              onClick={() => onNavigate('timetables')}
              className="w-full rounded-xl bg-[#F5F4FF] dark:bg-indigo-950/50 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/80 py-2 text-xs font-bold text-[#4F46E5] dark:text-indigo-300 inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
            >
              <span>Lihat Semua Agenda</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          )}
        </section>

        {/* Pengumuman Sekolah */}
        <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.14)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
              <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white">
                Pengumuman Sekolah
              </h2>
            </div>
            {canAccessTab('announcements') && (
              <button
                type="button"
                onClick={() => onNavigate('announcements')}
                className="inline-flex items-center gap-0.5 text-xs font-bold text-[#5B52EA] dark:text-indigo-300 hover:underline cursor-pointer shrink-0"
              >
                <span>Lihat Semua</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {announcementsList.length > 0 ? (
            <div className="space-y-2">
              {announcementsList.slice(0, 2).map((ann: any) => (
                <button
                  key={ann.id}
                  type="button"
                  onClick={() => canAccessTab('announcements') && onNavigate('announcements', ann.id)}
                  className="w-full rounded-2xl bg-[#F6F5FC] dark:bg-slate-900/60 border border-indigo-100/70 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 p-3 flex items-start justify-between gap-2.5 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-[#EEECFF] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0 mt-0.5">
                      <Megaphone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                        {ann.title}
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2 leading-snug">
                        {ann.content}
                      </p>
                      <div className="mt-1.5 inline-flex items-center gap-1 text-[10.5px] font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                        <Calendar className="w-3 h-3 shrink-0" />
                        <span>{formatShortDateId(ann.publishedAt)}</span>
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                </button>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-5 text-center text-xs text-slate-500">
              Belum ada pengumuman sekolah terbaru.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

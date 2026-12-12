import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BookOpen,
  Calculator,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Copy,
  Download,
  FileText,
  Filter,
  FlaskConical,
  Globe,
  GraduationCap,
  Layers,
  Leaf,
  MapPin,
  Music,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { EdumoraAiBotArt, TeacherAvatarArt, TimetableBannerArt } from './ParentIllustrations.tsx';

export interface TimetableSlotItem {
  id: string;
  classroomId: string;
  classroomName?: string;
  subjectId: string;
  subjectName?: string;
  subjectCode?: string;
  teacherId: string;
  teacherName?: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  roomName: string;
}

export interface TimetableTeacherOption {
  id: string;
  name: string;
  role?: string;
}

interface ScheduleException {
  id: string;
  date: string;
  kind: 'HOLIDAY' | 'CANCEL' | 'REPLACE';
  title: string;
  slotId?: string;
  startTime?: string;
  endTime?: string;
  roomName?: string;
}

interface SchoolCalendarEvent {
  id: string;
  title: string;
  startAt: string;
  endAt?: string;
  status?: string;
}

interface EffectiveSlot extends TimetableSlotItem {
  changed?: boolean;
  exceptionTitle?: string;
}

interface ClashFinding {
  id: string;
  kind: 'GURU' | 'KELAS' | 'RUANGAN';
  dayOfWeek: string;
  slotA: TimetableSlotItem;
  slotB: TimetableSlotItem;
  message: string;
}

export interface TimetableViewProps {
  token: string;
  schoolId: string;
  schoolName?: string | null;
  userId?: string;
  userName?: string;
  role: string;
  roleLabel: string;
  slots: TimetableSlotItem[];
  classrooms: Array<{ id: string; name: string }>;
  subjects: Array<{ id: string; name: string; code?: string }>;
  teacherOptions?: TimetableTeacherOption[];
  canManage: boolean;
  canOpenAttendance?: boolean;
  canOpenGrading?: boolean;
  canOpenAi?: boolean;
  onNavigate?: (tab: string) => void;
  onOpenAi?: (context: string) => void;
  onRefresh: () => void | Promise<void>;
  notify?: (text: string, tone?: 'success' | 'error') => void;
}

type ViewMode = 'weekly' | 'daily' | 'monthly' | 'conflicts';

const DAYS = ['SENIN', 'SELASA', 'RABU', 'KAMIS', 'JUMAT', 'SABTU'] as const;
const DAY_SHORT: Record<string, string> = {
  SENIN: 'Sen',
  SELASA: 'Sel',
  RABU: 'Rab',
  KAMIS: 'Kam',
  JUMAT: 'Jum',
  SABTU: 'Sab',
  MINGGU: 'Min',
};
const DAY_LABEL: Record<string, string> = {
  SENIN: 'Senin',
  SELASA: 'Selasa',
  RABU: 'Rabu',
  KAMIS: 'Kamis',
  JUMAT: 'Jumat',
  SABTU: 'Sabtu',
  MINGGU: 'Minggu',
};

const toIsoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};

const mondayOf = (d: Date) => {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
};

const weekdayFromIso = (iso: string) => {
  const idx = new Date(`${iso}T12:00:00`).getDay();
  return idx === 0 ? 'MINGGU' : DAYS[idx - 1];
};

const toMinutes = (hhmm: string) => {
  const [h, m] = (hhmm || '00:00').split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
};

const durationMinutes = (start: string, end: string) => Math.max(0, toMinutes(end) - toMinutes(start));

const overlaps = (s1: string, e1: string, s2: string, e2: string) => s1 < e2 && e1 > s2;

function escapeHtml(v: string) {
  return String(v)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function downloadCsv(name: string, rows: string[][]) {
  const body = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([`\uFEFF${body}`], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `${name}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function subjectVisual(subjectName = '') {
  const s = subjectName.toLowerCase();
  if (s.includes('matematika') || s.includes('math')) {
    return {
      icon: Calculator,
      bg: 'bg-[#EEF2FF] dark:bg-indigo-950/60',
      text: 'text-[#4F46E5] dark:text-indigo-300',
      ring: 'ring-indigo-100 dark:ring-indigo-900/50',
      materi: 'Latihan pemecahan masalah & penguatan konsep inti',
      catatan: 'Siapkan buku latihan, penggaris, dan modul bab aktif.',
    };
  }
  if ((s.includes('ipa') && !s.includes('ipas')) || s.includes('pengetahuan alam') || s.includes('sains')) {
    return {
      icon: Leaf,
      bg: 'bg-[#ECFDF5] dark:bg-emerald-950/55',
      text: 'text-[#059669] dark:text-emerald-300',
      ring: 'ring-emerald-100 dark:ring-emerald-900/50',
      materi: 'Eksplorasi sains, eksperimen sederhana, dan lembar observasi',
      catatan: 'Bawa buku catatan pengamatan dan alat tulis lengkap.',
    };
  }
  if (s.includes('kimia') || s.includes('fisika') || s.includes('biologi')) {
    return {
      icon: FlaskConical,
      bg: 'bg-[#ECFDF5] dark:bg-emerald-950/55',
      text: 'text-[#059669] dark:text-emerald-300',
      ring: 'ring-emerald-100 dark:ring-emerald-900/50',
      materi: 'Praktikum terarah & analisis konsep ilmiah',
      catatan: 'Pastikan kesiapan modul praktikum di ruang laboratorium.',
    };
  }
  if (s.includes('bahasa') || s.includes('literasi') || s.includes('inggris')) {
    return {
      icon: BookOpen,
      bg: 'bg-[#FFF1F2] dark:bg-rose-950/55',
      text: 'text-[#E11D48] dark:text-rose-300',
      ring: 'ring-rose-100 dark:ring-rose-900/50',
      materi: 'Pemahaman teks, diskusi kelas, dan penyusunan ringkasan',
      catatan: 'Bawa buku bacaan serta lembar kerja literasi harian.',
    };
  }
  if (s.includes('informatika') || s.includes('koding') || s.includes('tik') || s.includes('komputer')) {
    return {
      icon: Code2,
      bg: 'bg-[#EDE9FE] dark:bg-violet-950/60',
      text: 'text-[#6D28D9] dark:text-violet-300',
      ring: 'ring-violet-100 dark:ring-violet-900/50',
      materi: 'Algoritma, logika pemrograman & praktik proyek digital',
      catatan: 'Bawa laptop/Chromebook atau gunakan perangkat lab komputer.',
    };
  }
  if (s.includes('ipas') || s.includes('ips') || s.includes('pancasila') || s.includes('pkn') || s.includes('kewarganegaraan') || s.includes('sejarah') || s.includes('geografi')) {
    return {
      icon: Globe,
      bg: 'bg-[#EFF6FF] dark:bg-sky-950/55',
      text: 'text-[#0284C7] dark:text-sky-300',
      ring: 'ring-sky-100 dark:ring-sky-900/50',
      materi: 'Diskusi sosial, proyek lingkungan, dan studi kasus aktual',
      catatan: 'Gunakan peta konsep dan referensi materi pada LMS.',
    };
  }
  if (s.includes('agama') || s.includes('budi pekerti') || s.includes('akhlak')) {
    return {
      icon: Sparkles,
      bg: 'bg-[#FFFBEB] dark:bg-amber-950/55',
      text: 'text-[#D97706] dark:text-amber-300',
      ring: 'ring-amber-100 dark:ring-amber-900/50',
      materi: 'Pembinaan karakter, refleksi nilai, dan praktik keseharian',
      catatan: 'Bawa buku panduan pembelajaran dan jurnal refleksi.',
    };
  }
  if (s.includes('jasmani') || s.includes('pjok') || s.includes('olahraga')) {
    return {
      icon: Activity,
      bg: 'bg-[#FDF2F8] dark:bg-pink-950/55',
      text: 'text-[#DB2777] dark:text-pink-300',
      ring: 'ring-pink-100 dark:ring-pink-900/50',
      materi: 'Kebugaran jasmani, koordinasi gerak, dan permainan beregu',
      catatan: 'Gunakan seragam olahraga, sepatu lapangan, dan bawa air minum.',
    };
  }
  if (s.includes('seni') || s.includes('budaya') || s.includes('prakarya')) {
    return {
      icon: Palette,
      bg: 'bg-[#FEF3C7] dark:bg-orange-950/55',
      text: 'text-[#EA580C] dark:text-orange-300',
      ring: 'ring-orange-100 dark:ring-orange-900/50',
      materi: 'Apresiasi karya dan praktik kreativitas kelas',
      catatan: 'Siapkan perlengkapan berkarya sesuai arahan guru.',
    };
  }
  if (s.includes('musik')) {
    return {
      icon: Music,
      bg: 'bg-[#F5F3FF] dark:bg-purple-950/55',
      text: 'text-[#7C3AED] dark:text-purple-300',
      ring: 'ring-purple-100 dark:ring-purple-900/50',
      materi: 'Ritme, vokal, dan latihan ansambel ringan',
      catatan: 'Siapkan partitur dan alat musik sesuai jadwal praktik.',
    };
  }
  return {
    icon: BookOpen,
    bg: 'bg-[#EEF2FF] dark:bg-indigo-950/60',
    text: 'text-[#4F46E5] dark:text-indigo-300',
    ring: 'ring-indigo-100 dark:ring-indigo-900/50',
    materi: 'Pembelajaran tematik & pendalaman kompetensi kelas',
    catatan: 'Pastikan materi dan presensi kelas tercatat dengan lengkap.',
  };
}

function detectSlotClashes(allSlots: TimetableSlotItem[]): ClashFinding[] {
  const findings: ClashFinding[] = [];
  for (let i = 0; i < allSlots.length; i++) {
    for (let j = i + 1; j < allSlots.length; j++) {
      const a = allSlots[i];
      const b = allSlots[j];
      if (a.dayOfWeek !== b.dayOfWeek) continue;
      if (!overlaps(a.startTime, a.endTime, b.startTime, b.endTime)) continue;

      if (a.teacherId && b.teacherId && a.teacherId === b.teacherId) {
        findings.push({
          id: `t-${a.id}-${b.id}`,
          kind: 'GURU',
          dayOfWeek: a.dayOfWeek,
          slotA: a,
          slotB: b,
          message: `Guru ${a.teacherName || 'Pengampu'} memiliki dua kelas bersamaan (${a.classroomName} & ${b.classroomName}).`,
        });
      }
      if (a.classroomId && b.classroomId && a.classroomId === b.classroomId) {
        findings.push({
          id: `c-${a.id}-${b.id}`,
          kind: 'KELAS',
          dayOfWeek: a.dayOfWeek,
          slotA: a,
          slotB: b,
          message: `Kelas ${a.classroomName || 'Rombel'} memiliki jadwal ganda (${a.subjectName} & ${b.subjectName}).`,
        });
      }
      if (a.roomName && b.roomName && a.roomName.trim().toLowerCase() === b.roomName.trim().toLowerCase()) {
        findings.push({
          id: `r-${a.id}-${b.id}`,
          kind: 'RUANGAN',
          dayOfWeek: a.dayOfWeek,
          slotA: a,
          slotB: b,
          message: `Ruangan ${a.roomName} digunakan bersamaan oleh ${a.classroomName} dan ${b.classroomName}.`,
        });
      }
    }
  }
  return findings;
}

export default function TimetableView({
  token,
  schoolId,
  schoolName,
  userId,
  userName,
  role,
  roleLabel,
  slots,
  classrooms,
  subjects,
  teacherOptions = [],
  canManage,
  canOpenAttendance,
  canOpenGrading,
  canOpenAi,
  onNavigate,
  onOpenAi,
  onRefresh,
  notify,
}: TimetableViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('weekly');
  const [periodOffset, setPeriodOffset] = useState(0);
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => {
    const today = new Date();
    return today.getDay() === 0 ? toIsoDate(addDays(today, 1)) : toIsoDate(today);
  });

  // Filters: Kelas, Guru, Mata Pelajaran, Ruangan
  const [showFilters, setShowFilters] = useState(false);
  const [filterClass, setFilterClass] = useState('');
  const [filterTeacher, setFilterTeacher] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [filterRoom, setFilterRoom] = useState('');

  // Exceptions & school events
  const [exceptions, setExceptions] = useState<ScheduleException[]>([]);
  const [schoolEvents, setSchoolEvents] = useState<SchoolCalendarEvent[]>([]);
  const [busyExport, setBusyExport] = useState(false);
  const [busyException, setBusyException] = useState(false);
  const [exceptionError, setExceptionError] = useState('');
  const [exceptionForm, setExceptionForm] = useState({
    date: toIsoDate(new Date()),
    kind: 'HOLIDAY' as 'HOLIDAY' | 'CANCEL' | 'REPLACE',
    title: '',
    slotId: '',
    startTime: '08:00',
    endTime: '09:00',
    roomName: '',
  });

  // Selected slot & mobile detail bottom sheet
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // Contextual Edumora AI bar
  const [aiPrompt, setAiPrompt] = useState('');

  // Add / Edit / Copy slot modal (role-gated to canManage)
  const [slotModalMode, setSlotModalMode] = useState<'add' | 'edit' | 'copy' | null>(null);
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [slotSubmitting, setSlotSubmitting] = useState(false);
  const [slotError, setSlotError] = useState<string | null>(null);
  const [slotForm, setSlotForm] = useState({
    classroomId: '',
    subjectId: '',
    teacherId: '',
    dayOfWeek: 'SENIN',
    startTime: '07:30',
    endTime: '09:00',
    roomName: 'Ruang Kelas 5-A',
  });

  // Anti-bentrok simulation form
  const [simForm, setSimForm] = useState({
    dayOfWeek: 'SENIN',
    startTime: '07:30',
    endTime: '09:00',
    classroomId: '',
    teacherId: '',
    roomName: '',
  });

  // Delete confirmation
  const [confirmDeleteSlot, setConfirmDeleteSlot] = useState<TimetableSlotItem | null>(null);

  const authHeaders = useMemo(
    () => ({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }),
    [token]
  );

  // Derived filter & form options
  const classOptions = useMemo(() => {
    const map = new Map<string, string>();
    classrooms.forEach(c => map.set(c.id, c.name));
    slots.forEach(s => {
      if (s.classroomId && !map.has(s.classroomId)) map.set(s.classroomId, s.classroomName || s.classroomId);
    });
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }, [classrooms, slots]);

  const subjectOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string; code?: string }>();
    subjects.forEach(s => map.set(s.id, s));
    slots.forEach(s => {
      if (s.subjectId && !map.has(s.subjectId)) {
        map.set(s.subjectId, { id: s.subjectId, name: s.subjectName || s.subjectId, code: s.subjectCode });
      }
    });
    return [...map.values()];
  }, [subjects, slots]);

  const allTeachers = useMemo(() => {
    const map = new Map<string, TimetableTeacherOption>();
    teacherOptions.forEach(t => map.set(t.id, t));
    slots.forEach(s => {
      if (s.teacherId && !map.has(s.teacherId)) {
        map.set(s.teacherId, { id: s.teacherId, name: s.teacherName || 'Guru Pengampu' });
      }
    });
    if (userId && userName && !map.has(userId)) {
      map.set(userId, { id: userId, name: userName, role });
    }
    return [...map.values()];
  }, [teacherOptions, slots, userId, userName, role]);

  const roomOptions = useMemo(() => {
    return [...new Set(slots.map(s => s.roomName).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  }, [slots]);

  // Date ranges for weekly / daily / monthly
  const weekStart = useMemo(() => addDays(mondayOf(new Date()), periodOffset * 7), [periodOffset]);
  const weekDates = useMemo(() => Array.from({ length: 6 }, (_, i) => toIsoDate(addDays(weekStart, i))), [weekStart]);

  const monthBase = useMemo(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth() + periodOffset, 1, 12, 0, 0);
  }, [periodOffset]);

  const monthDates = useMemo(() => {
    const count = new Date(monthBase.getFullYear(), monthBase.getMonth() + 1, 0).getDate();
    return Array.from({ length: count }, (_, i) =>
      toIsoDate(new Date(monthBase.getFullYear(), monthBase.getMonth(), i + 1, 12, 0, 0))
    );
  }, [monthBase]);

  // Keep selectedDateIso aligned inside current week when navigating weeks
  useEffect(() => {
    if (viewMode === 'weekly' && !weekDates.includes(selectedDateIso)) {
      const todayIso = toIsoDate(new Date());
      setSelectedDateIso(weekDates.includes(todayIso) ? todayIso : weekDates[0]);
    }
  }, [viewMode, weekDates, selectedDateIso]);

  // Keep selectedDateIso aligned when navigating months
  useEffect(() => {
    if (viewMode === 'monthly' && !monthDates.includes(selectedDateIso)) {
      const todayIso = toIsoDate(new Date());
      setSelectedDateIso(monthDates.includes(todayIso) ? todayIso : monthDates[0]);
    }
  }, [viewMode, monthDates, selectedDateIso]);

  const rangeFrom = viewMode === 'monthly' ? monthDates[0] : viewMode === 'daily' ? selectedDateIso : weekDates[0];
  const rangeTo =
    viewMode === 'monthly'
      ? monthDates[monthDates.length - 1]
      : viewMode === 'daily'
        ? selectedDateIso
        : weekDates[weekDates.length - 1];

  const periodRangeLabel = useMemo(() => {
    if (viewMode === 'monthly') {
      return monthBase.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    }
    if (viewMode === 'daily') {
      return new Date(`${selectedDateIso}T12:00:00`).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
    const start = new Date(`${weekDates[0]}T12:00:00`);
    const end = new Date(`${weekDates[weekDates.length - 1]}T12:00:00`);
    const sameMonth = start.getMonth() === end.getMonth();
    const startStr = sameMonth
      ? String(start.getDate())
      : start.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
    const endStr = end.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
    return `${startStr} – ${endStr}`;
  }, [viewMode, monthBase, selectedDateIso, weekDates]);

  // Fetch timetable exceptions & school events
  const loadCalendarExtras = async () => {
    if (!token || !schoolId) return;
    try {
      const [exRes, evRes] = await Promise.all([
        fetch(
          `/api/v1/schools/${encodeURIComponent(schoolId)}/timetables/exceptions?from=${rangeFrom}&to=${rangeTo}`,
          { headers: { Authorization: `Bearer ${token}` } }
        ),
        fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/events`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (exRes.ok) {
        const j = await exRes.json();
        setExceptions(Array.isArray(j.data) ? j.data : []);
      }
      if (evRes.ok) {
        const j = await evRes.json();
        setSchoolEvents(Array.isArray(j.data) ? j.data : []);
      }
    } catch {
      // Keep graceful empty state if optional calendar feed unavailable
    }
  };

  useEffect(() => {
    void loadCalendarExtras();
  }, [token, schoolId, rangeFrom, rangeTo]);

  // Filtered slots
  const activeFilterCount = [filterClass, filterTeacher, filterSubject, filterRoom].filter(Boolean).length;

  const filteredSlots = useMemo(() => {
    return slots.filter(s => {
      if (filterClass && s.classroomId !== filterClass) return false;
      if (filterTeacher && s.teacherId !== filterTeacher) return false;
      if (filterSubject && s.subjectId !== filterSubject) return false;
      if (filterRoom && s.roomName !== filterRoom) return false;
      return true;
    });
  }, [slots, filterClass, filterTeacher, filterSubject, filterRoom]);

  const slotsForDate = (isoDate: string): EffectiveSlot[] => {
    const wd = weekdayFromIso(isoDate);
    if (exceptions.some(e => e.date === isoDate && e.kind === 'HOLIDAY')) return [];
    return filteredSlots
      .filter(s => s.dayOfWeek === wd)
      .flatMap<EffectiveSlot>(s => {
        const ex = exceptions.find(e => e.date === isoDate && e.slotId === s.id);
        if (ex?.kind === 'CANCEL') return [];
        if (ex?.kind === 'REPLACE') {
          return [
            {
              ...s,
              startTime: ex.startTime || s.startTime,
              endTime: ex.endTime || s.endTime,
              roomName: ex.roomName || s.roomName,
              changed: true,
              exceptionTitle: ex.title,
            },
          ];
        }
        return [{ ...s, changed: false }];
      })
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  const holidaysForDate = (isoDate: string) => exceptions.filter(e => e.date === isoDate && e.kind === 'HOLIDAY');

  const eventsForDate = (isoDate: string) =>
    schoolEvents.filter(
      ev =>
        ev.status !== 'CANCELLED' &&
        typeof ev.startAt === 'string' &&
        ev.startAt.slice(0, 10) <= isoDate &&
        (ev.endAt || ev.startAt).slice(0, 10) >= isoDate
    );

  // Selected date timeline slots
  const dayTimelineSlots = useMemo(
    () => slotsForDate(selectedDateIso),
    [selectedDateIso, filteredSlots, exceptions]
  );

  // Auto-select first lesson on selected day if current selection isn't visible
  useEffect(() => {
    if (dayTimelineSlots.length === 0) {
      setSelectedSlotId(null);
      return;
    }
    if (!selectedSlotId || !dayTimelineSlots.some(s => s.id === selectedSlotId)) {
      setSelectedSlotId(dayTimelineSlots[0].id);
    }
  }, [dayTimelineSlots, selectedSlotId]);

  const selectedSlot: EffectiveSlot | null = useMemo(() => {
    return (
      dayTimelineSlots.find(s => s.id === selectedSlotId) ||
      dayTimelineSlots[0] ||
      filteredSlots[0] ||
      null
    );
  }, [dayTimelineSlots, selectedSlotId, filteredSlots]);

  // Detect live "Sekarang" slot
  const now = new Date();
  const todayIso = toIsoDate(now);
  const nowHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const isSlotNow = (isoDate: string, slot: EffectiveSlot) =>
    isoDate === todayIso && nowHHMM >= slot.startTime && nowHHMM <= slot.endTime;

  // Conflict detection across all school slots
  const clashFindings = useMemo(() => detectSlotClashes(slots), [slots]);

  // Live simulation clash preview (for modal & Cek Bentrok simulator)
  const checkCandidateClashes = (
    candidate: {
      dayOfWeek: string;
      startTime: string;
      endTime: string;
      classroomId: string;
      teacherId: string;
      roomName: string;
    },
    excludeId?: string | null
  ): string[] => {
    if (!candidate.dayOfWeek || !candidate.startTime || !candidate.endTime) return [];
    const reasons: string[] = [];
    for (const s of slots) {
      if (excludeId && s.id === excludeId) continue;
      if (s.dayOfWeek !== candidate.dayOfWeek) continue;
      if (!overlaps(candidate.startTime, candidate.endTime, s.startTime, s.endTime)) continue;
      if (candidate.teacherId && s.teacherId === candidate.teacherId) {
        reasons.push(`Bentrok Guru: ${s.teacherName || 'Guru'} mengajar ${s.subjectName} (${s.classroomName}) pukul ${s.startTime}–${s.endTime}.`);
      }
      if (candidate.classroomId && s.classroomId === candidate.classroomId) {
        reasons.push(`Bentrok Kelas: ${s.classroomName || 'Kelas'} sudah terjadwal ${s.subjectName} pukul ${s.startTime}–${s.endTime}.`);
      }
      if (
        candidate.roomName.trim() &&
        s.roomName.trim().toLowerCase() === candidate.roomName.trim().toLowerCase()
      ) {
        reasons.push(`Bentrok Ruangan: ${s.roomName} dipakai ${s.classroomName} (${s.subjectName}) pukul ${s.startTime}–${s.endTime}.`);
      }
    }
    return reasons;
  };

  const modalClashWarnings = useMemo(() => {
    if (!slotModalMode) return [];
    return checkCandidateClashes(slotForm, slotModalMode === 'edit' ? editingSlotId : null);
  }, [slotModalMode, slotForm, editingSlotId, slots]);

  const simClashWarnings = useMemo(() => {
    if (viewMode !== 'conflicts') return [];
    return checkCandidateClashes(simForm);
  }, [viewMode, simForm, slots]);

  // Export actions
  const handleDownloadIcs = async () => {
    setBusyExport(true);
    try {
      const q = new URLSearchParams({
        from: rangeFrom,
        to: rangeTo,
        ...(filterClass ? { classroomId: filterClass } : {}),
      });
      const r = await fetch(
        `/api/v1/schools/${encodeURIComponent(schoolId)}/timetables/export.ics?${q.toString()}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!r.ok) throw new Error('Gagal mengekspor kalender ICS.');
      const text = await r.text();
      const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `jadwal-edumora-${rangeFrom}.ics`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify?.('Kalender (.ics) berhasil diunduh untuk sinkronisasi.', 'success');
    } catch (e) {
      notify?.(e instanceof Error ? e.message : 'Gagal mengekspor kalender.', 'error');
    } finally {
      setBusyExport(false);
    }
  };

  const handleDownloadCsv = () => {
    const dates = viewMode === 'monthly' ? monthDates : viewMode === 'daily' ? [selectedDateIso] : weekDates;
    const rows = dates.flatMap(d =>
      slotsForDate(d).map(s => [
        d,
        s.dayOfWeek,
        s.startTime,
        s.endTime,
        s.classroomName || '',
        s.subjectName || '',
        s.teacherName || '',
        s.roomName,
        s.changed ? 'Diubah' : 'Reguler',
      ])
    );
    downloadCsv(`jadwal-${rangeFrom}`, [
      ['Tanggal', 'Hari', 'Mulai', 'Selesai', 'Kelas', 'Mata Pelajaran', 'Guru', 'Ruangan', 'Status'],
      ...rows,
    ]);
    notify?.('File CSV jadwal berhasil diunduh.', 'success');
  };

  const handleDownloadPdfHtml = () => {
    const groupedByDay = DAYS.map(day => ({
      day,
      items: filteredSlots
        .filter(s => s.dayOfWeek === day)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    })).filter(g => g.items.length > 0);

    const rowsHtml = groupedByDay
      .map(
        g => `
        <h3 style="margin:18px 0 8px;font-size:14px;color:#4F46E5;border-bottom:1px solid #E0E7FF;padding-bottom:4px;">${escapeHtml(DAY_LABEL[g.day] || g.day)}</h3>
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr style="background:#F5F3FF;text-align:left;color:#4338CA;">
              <th style="padding:7px 8px;border:1px solid #E5E7EB;">Waktu</th>
              <th style="padding:7px 8px;border:1px solid #E5E7EB;">Mata Pelajaran</th>
              <th style="padding:7px 8px;border:1px solid #E5E7EB;">Kelas</th>
              <th style="padding:7px 8px;border:1px solid #E5E7EB;">Guru</th>
              <th style="padding:7px 8px;border:1px solid #E5E7EB;">Ruangan</th>
            </tr>
          </thead>
          <tbody>
            ${g.items
              .map(
                s => `
              <tr>
                <td style="padding:7px 8px;border:1px solid #E5E7EB;white-space:nowrap;">${escapeHtml(s.startTime)} – ${escapeHtml(s.endTime)} (${durationMinutes(s.startTime, s.endTime)} m)</td>
                <td style="padding:7px 8px;border:1px solid #E5E7EB;font-weight:600;">${escapeHtml(s.subjectName || '-')}</td>
                <td style="padding:7px 8px;border:1px solid #E5E7EB;">${escapeHtml(s.classroomName || '-')}</td>
                <td style="padding:7px 8px;border:1px solid #E5E7EB;">${escapeHtml(s.teacherName || '-')}</td>
                <td style="padding:7px 8px;border:1px solid #E5E7EB;">${escapeHtml(s.roomName || '-')}</td>
              </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      )
      .join('');

    const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Jadwal Pelajaran - ${escapeHtml(schoolName || 'Edumora')}</title>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;color:#111827;padding:24px;max-width:860px;margin:0 auto;">
  <div style="background:linear-gradient(135deg,#5B52EA,#8770FA);color:#fff;padding:18px 20px;border-radius:14px;">
    <h1 style="margin:0;font-size:20px;">Jadwal Pelajaran &amp; Anti-Bentrok</h1>
    <p style="margin:6px 0 0;font-size:12px;opacity:.92;">${escapeHtml(schoolName || 'Edumora')} · Periode ${escapeHtml(periodRangeLabel)} · Status: ${clashFindings.length === 0 ? 'Bebas Bentrok' : `${clashFindings.length} Konflik`}</p>
  </div>
  ${rowsHtml || '<p style="margin-top:20px;color:#6B7280;">Belum ada slot jadwal pada filter ini.</p>'}
  <p style="margin-top:24px;font-size:11px;color:#6B7280;">Dicetak dari Edumora · Buka di browser lalu pilih Cetak / Simpan sebagai PDF.</p>
</body>
</html>`;

    const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `jadwal-pelajaran-${rangeFrom}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify?.('Dokumen jadwal siap cetak (HTML/PDF) berhasil diunduh.', 'success');
  };

  const handleCopyScheduleSummary = async () => {
    const labelDate = new Date(`${selectedDateIso}T12:00:00`).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const lines = [
      `Jadwal Pelajaran — ${labelDate}`,
      ...dayTimelineSlots.map(
        s => `• ${s.startTime}–${s.endTime} | ${s.subjectName} (${s.classroomName} · ${s.roomName}) — ${s.teacherName}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      notify?.('Ringkasan jadwal hari ini disalin ke papan klip.', 'success');
    } catch {
      notify?.('Ringkasan jadwal siap dibagikan.', 'success');
    }
  };

  // Modal openers for Admin CRUD (Add / Edit / Copy)
  const openAddModal = () => {
    const wd = weekdayFromIso(selectedDateIso);
    const defaultDay = DAYS.includes(wd as (typeof DAYS)[number]) ? wd : 'SENIN';
    setSlotError(null);
    setEditingSlotId(null);
    setSlotForm({
      classroomId: filterClass || classOptions[0]?.id || '',
      subjectId: filterSubject || subjectOptions[0]?.id || '',
      teacherId: filterTeacher || allTeachers[0]?.id || userId || '',
      dayOfWeek: defaultDay,
      startTime: '10:00',
      endTime: '11:30',
      roomName: filterRoom || roomOptions[0] || 'Ruang Kelas 5-A',
    });
    setSlotModalMode('add');
  };

  const openEditModal = (slot: TimetableSlotItem | null) => {
    if (!slot) {
      notify?.('Pilih salah satu pelajaran terlebih dahulu untuk diubah.', 'error');
      return;
    }
    setSlotError(null);
    setEditingSlotId(slot.id);
    setSlotForm({
      classroomId: slot.classroomId,
      subjectId: slot.subjectId,
      teacherId: slot.teacherId,
      dayOfWeek: slot.dayOfWeek,
      startTime: slot.startTime,
      endTime: slot.endTime,
      roomName: slot.roomName,
    });
    setMobileDetailOpen(false);
    setSlotModalMode('edit');
  };

  const openCopyModal = (slot: TimetableSlotItem | null) => {
    if (!slot) {
      notify?.('Pilih salah satu pelajaran terlebih dahulu untuk disalin.', 'error');
      return;
    }
    const dayIdx = DAYS.indexOf(slot.dayOfWeek as (typeof DAYS)[number]);
    const nextDay = DAYS[(dayIdx + 1) % DAYS.length];
    setSlotError(null);
    setEditingSlotId(null);
    setSlotForm({
      classroomId: slot.classroomId,
      subjectId: slot.subjectId,
      teacherId: slot.teacherId,
      dayOfWeek: nextDay,
      startTime: slot.startTime,
      endTime: slot.endTime,
      roomName: slot.roomName,
    });
    setMobileDetailOpen(false);
    setSlotModalMode('copy');
  };

  const handleSaveSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage) return;
    setSlotSubmitting(true);
    setSlotError(null);
    try {
      const isEdit = slotModalMode === 'edit' && editingSlotId;
      const url = isEdit
        ? `/api/v1/schools/${encodeURIComponent(schoolId)}/timetables/${encodeURIComponent(editingSlotId)}`
        : `/api/v1/schools/${encodeURIComponent(schoolId)}/timetables`;
      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: authHeaders,
        body: JSON.stringify(slotForm),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSlotError(json.error?.message || 'Gagal menyimpan jadwal pelajaran.');
        return;
      }
      setSlotModalMode(null);
      setEditingSlotId(null);
      await onRefresh();
      notify?.(
        isEdit
          ? 'Jadwal pelajaran berhasil diperbarui.'
          : slotModalMode === 'copy'
            ? 'Jadwal berhasil disalin tanpa bentrok.'
            : 'Jadwal pelajaran baru berhasil disimpan.',
        'success'
      );
    } catch {
      setSlotError('Gagal terhubung ke server saat menyimpan jadwal.');
    } finally {
      setSlotSubmitting(false);
    }
  };

  const handleDeleteSlot = async (slot: TimetableSlotItem) => {
    if (!canManage) return;
    try {
      const res = await fetch(
        `/api/v1/schools/${encodeURIComponent(schoolId)}/timetables/${encodeURIComponent(slot.id)}`,
        { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        notify?.(j.error?.message || 'Gagal menghapus jadwal.', 'error');
        return;
      }
      setConfirmDeleteSlot(null);
      setMobileDetailOpen(false);
      await onRefresh();
      notify?.('Jadwal pelajaran dihapus.', 'success');
    } catch {
      notify?.('Gagal menghubungi server.', 'error');
    }
  };

  // Exception handlers (Kelola hari libur dan perubahan)
  const handleAddException = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusyException(true);
    setExceptionError('');
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/timetables/exceptions`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify(exceptionForm),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error?.message || 'Gagal menyimpan perubahan jadwal.');
      setExceptionForm(f => ({ ...f, title: '' }));
      await loadCalendarExtras();
      notify?.('Perubahan kalender berhasil disimpan.', 'success');
    } catch (err) {
      setExceptionError(err instanceof Error ? err.message : 'Gagal menyimpan perubahan jadwal.');
    } finally {
      setBusyException(false);
    }
  };

  const handleDeleteException = async (id: string) => {
    setBusyException(true);
    setExceptionError('');
    try {
      const res = await fetch(
        `/api/v1/schools/${encodeURIComponent(schoolId)}/timetables/exceptions/${encodeURIComponent(id)}`,
        { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) throw new Error('Gagal menghapus pengecualian jadwal.');
      await loadCalendarExtras();
      notify?.('Pengecualian kalender dihapus.', 'success');
    } catch (err) {
      setExceptionError(err instanceof Error ? err.message : 'Gagal menghapus.');
    } finally {
      setBusyException(false);
    }
  };

  const handleAiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const promptText =
      aiPrompt.trim() ||
      `Bantu analisis jadwal pelajaran ${schoolName || ''} (${filteredSlots.length} sesi, ${clashFindings.length} bentrok) dan saran optimalisasi beban mengajar.`;
    onOpenAi?.(`Jadwal Pelajaran: ${promptText}`);
    setAiPrompt('');
  };

  // Period navigation helpers
  const stepPeriod = (delta: number) => {
    if (viewMode === 'daily') {
      const next = addDays(new Date(`${selectedDateIso}T12:00:00`), delta);
      setSelectedDateIso(toIsoDate(next));
      return;
    }
    setPeriodOffset(o => o + delta);
  };

  const jumpPeriod = (target: 'today' | 'week' | 'month') => {
    const today = new Date();
    const safeToday = today.getDay() === 0 ? toIsoDate(addDays(today, 1)) : toIsoDate(today);
    setPeriodOffset(0);
    setSelectedDateIso(safeToday);
    if (target === 'today') setViewMode('daily');
    else if (target === 'month') setViewMode('monthly');
    else setViewMode('weekly');
  };

  // Homeroom/primary class display pill
  const primaryClassLabel = useMemo(() => {
    if (filterClass) return classOptions.find(c => c.id === filterClass)?.name || roleLabel;
    if (role === 'HOMEROOM_TEACHER' && classOptions[0]?.name) return `Wali ${classOptions[0].name}`;
    if (role === 'STUDENT' && classOptions[0]?.name) return classOptions[0].name;
    return roleLabel;
  }, [filterClass, classOptions, role, roleLabel]);

  const selectedDateHeading = useMemo(
    () =>
      new Date(`${selectedDateIso}T12:00:00`).toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }),
    [selectedDateIso]
  );

  // Build monthly calendar matrix (aligned Monday..Sunday)
  const monthLeadingBlanks = useMemo(() => {
    const firstDay = new Date(`${monthDates[0]}T12:00:00`).getDay();
    return (firstDay + 6) % 7;
  }, [monthDates]);

  const showTopSegmentSwitcher = Boolean(onNavigate && (canOpenAttendance || canOpenGrading));

  return (
    <div className="mx-auto max-w-6xl space-y-3.5 font-sans">
      {/* 1. Top 3-Segment Switcher (Jadwal Pelajaran | Presensi Digital | Rapor Digital) */}
      {showTopSegmentSwitcher && (
        <div className="flex items-center rounded-2xl border border-indigo-100/90 dark:border-slate-800 bg-white dark:bg-[#141c28] p-1 shadow-[0_6px_20px_-14px_rgba(79,70,229,0.28)]">
          <button
            type="button"
            className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7D66F6] px-2 sm:px-2.5 py-2 text-[11.5px] sm:text-xs font-bold text-white shadow-xs cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span className="sm:hidden">Jadwal</span>
            <span className="hidden sm:inline truncate">Jadwal Pelajaran</span>
          </button>
          {canOpenAttendance && (
            <button
              type="button"
              onClick={() => onNavigate?.('attendance')}
              className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 rounded-xl px-2 sm:px-2.5 py-2 text-[11.5px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-indigo-50/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <CalendarCheck2 className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
              <span className="sm:hidden">Presensi</span>
              <span className="hidden sm:inline truncate">Presensi Digital</span>
            </button>
          )}
          {canOpenGrading && (
            <button
              type="button"
              onClick={() => onNavigate?.('grading')}
              className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 rounded-xl px-2 sm:px-2.5 py-2 text-[11.5px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-indigo-50/70 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" />
              <span className="sm:hidden">Rapor</span>
              <span className="hidden sm:inline truncate">Rapor Digital</span>
            </button>
          )}
        </div>
      )}

      {/* 2. Purple Hero Banner — Unified Compact Header on Mobile */}
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#5B21B6] via-[#6D28D9] to-[#7C3AED] px-3.5 py-3.5 sm:px-6 sm:py-5 text-white shadow-[0_14px_30px_-14px_rgba(91,33,182,0.55)]">
        <div className="pointer-events-none absolute -top-10 right-16 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 left-8 h-24 w-24 rounded-full bg-violet-300/20 blur-xl" />
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="min-w-0 max-w-lg">
            <div className="flex flex-wrap items-center gap-1.5 mb-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[10.5px] font-bold text-white backdrop-blur-xs">
                <span>{primaryClassLabel}</span>
              </span>
              <button
                type="button"
                onClick={() => setViewMode('conflicts')}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold cursor-pointer ${
                  clashFindings.length === 0
                    ? 'bg-emerald-400/25 text-emerald-100'
                    : 'bg-rose-500/85 text-white'
                }`}
              >
                {clashFindings.length === 0 ? (
                  <>
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>Bebas Bentrok</span>
                  </>
                ) : (
                  <>
                    <AlertTriangle className="w-3 h-3 shrink-0" />
                    <span>{clashFindings.length} Bentrok</span>
                  </>
                )}
              </button>
            </div>
            <h1 className="font-sans text-[17px] sm:text-2xl font-extrabold tracking-tight leading-snug text-white">
              Jadwal Pelajaran
            </h1>
            <p className="mt-0.5 hidden sm:block text-[13px] leading-relaxed text-violet-100/95">
              Kelola jadwal mengajar, pantau beban kelas, dan pastikan seluruh sesi bebas bentrok.
            </p>
            {/* Mobile Compact Action Row inside Hero */}
            <div className="mt-2.5 flex items-center gap-1.5 sm:hidden">
              <button
                type="button"
                onClick={() => setShowFilters(v => !v)}
                className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-xl px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  showFilters || activeFilterCount > 0
                    ? 'bg-white text-[#5B21B6]'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filter</span>
                {activeFilterCount > 0 && (
                  <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#5B21B6] px-1 text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => jumpPeriod('week')}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-white/15 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/25 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Minggu ini</span>
              </button>
              {canManage && (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-white px-2.5 py-1 text-[11px] font-extrabold text-[#5B21B6] shadow-xs cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah</span>
                </button>
              )}
            </div>
          </div>
          <div className="shrink-0 hidden min-[370px]:block">
            <TimetableBannerArt className="w-24 h-18 sm:w-44 sm:h-28 drop-shadow-md" />
          </div>
        </div>
      </section>

      {/* 3. Teacher / Identity & Period Quick Strip (Tablet & Desktop; Mobile controls live inside Hero) */}
      <section className="hidden sm:flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-indigo-100/80 dark:border-slate-800 bg-white dark:bg-[#141c28] px-3.5 py-2.5 shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <TeacherAvatarArt className="w-9 h-9 shrink-0 rounded-full ring-2 ring-indigo-100 dark:ring-indigo-900/60" />
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="font-sans text-[13.5px] sm:text-sm font-bold text-slate-900 dark:text-white truncate">
              {userName || 'Pengguna Edumora'}
            </span>
            <span className="inline-flex items-center rounded-full bg-[#EEF2FF] dark:bg-indigo-950/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#5B52EA] dark:text-indigo-300">
              {primaryClassLabel}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => jumpPeriod('week')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-indigo-50/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5 text-[#5B52EA] dark:text-indigo-400" />
            <span>Minggu ini</span>
          </button>

          <button
            type="button"
            onClick={() => setShowFilters(v => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              showFilters || activeFilterCount > 0
                ? 'border-[#6C5DF2] bg-[#EEF2FF] dark:bg-indigo-950/70 text-[#4F46E5] dark:text-indigo-300'
                : 'border-indigo-100 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-indigo-50/70'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Filter</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#5B52EA] px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </section>

      {/* 4. Multi-Filter Bar (Kelas, Guru, Mata Pelajaran, Ruangan) */}
      {(showFilters || activeFilterCount > 0) && (
        <section className="rounded-2xl border border-indigo-100/90 dark:border-slate-800 bg-white dark:bg-[#141c28] p-3 shadow-xs">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <span className="text-[11.5px] font-bold text-slate-700 dark:text-slate-200">
              Filter Jadwal Pelajaran
            </span>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setFilterClass('');
                  setFilterTeacher('');
                  setFilterSubject('');
                  setFilterRoom('');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5B52EA] dark:text-indigo-400 hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset ({activeFilterCount})
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            <label className="block">
              <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">Kelas</span>
              <select
                aria-label="Filter kelas"
                value={filterClass}
                onChange={e => setFilterClass(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6C5DF2]/40"
              >
                <option value="">Semua Kelas</option>
                {classOptions.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">Guru</span>
              <select
                aria-label="Filter guru"
                value={filterTeacher}
                onChange={e => setFilterTeacher(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6C5DF2]/40"
              >
                <option value="">Semua Guru</option>
                {allTeachers.map(t => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">Mata Pelajaran</span>
              <select
                aria-label="Filter mata pelajaran"
                value={filterSubject}
                onChange={e => setFilterSubject(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6C5DF2]/40"
              >
                <option value="">Semua Mapel</option>
                {subjectOptions.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mb-1">Ruangan</span>
              <select
                aria-label="Filter ruangan"
                value={filterRoom}
                onChange={e => setFilterRoom(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#6C5DF2]/40"
              >
                <option value="">Semua Ruangan</option>
                {roomOptions.map(r => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </label>
          </div>
        </section>
      )}

      {/* 5. Compact Single-Row 4-Tab View Switcher (Mingguan | Harian | Bulanan | Bentrok) */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-indigo-100/80 dark:border-slate-800 bg-white dark:bg-[#141c28] p-1 shadow-xs">
        {([
          ['weekly', 'Mingguan', 'Minggu', Calendar],
          ['daily', 'Harian', 'Harian', Clock],
          ['monthly', 'Bulanan', 'Bulan', Layers],
          ['conflicts', 'Cek Bentrok', 'Bentrok', ShieldCheck],
        ] as const).map(([mode, label, shortLabel, Icon]) => {
          const active = viewMode === mode;
          return (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setViewMode(mode);
                setPeriodOffset(0);
              }}
              className={`inline-flex min-h-[38px] items-center justify-center gap-1 rounded-xl px-1.5 sm:px-2.5 py-1.5 text-[11px] sm:text-xs font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-violet-50/70 dark:hover:bg-slate-800/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0 hidden min-[360px]:inline" />
              <span className="sm:hidden truncate">{shortLabel}</span>
              <span className="hidden sm:inline truncate">{label}</span>
              {mode === 'conflicts' && clashFindings.length > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {clashFindings.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 6. Contextual Edumora AI Compact Bar */}
      {canOpenAi && onOpenAi && (
        <form
          onSubmit={handleAiSubmit}
          className="flex items-center gap-2.5 rounded-2xl border border-indigo-200/80 dark:border-indigo-900/60 bg-gradient-to-r from-[#F6F5FF] via-white to-[#EEF2FF] dark:from-[#161c2e] dark:via-[#141c28] dark:to-[#181f35] px-3 py-2 shadow-xs"
        >
          <EdumoraAiBotArt className="w-8 h-8 shrink-0" />
          <input
            type="text"
            value={aiPrompt}
            onChange={e => setAiPrompt(e.target.value)}
            placeholder="Tanya Edumora AI tentang distribusi jam mengajar atau solusi bentrok..."
            className="min-w-0 flex-1 bg-transparent text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7D66F6] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs hover:opacity-95 transition-opacity shrink-0 cursor-pointer"
          >
            <Send className="w-3 h-3" />
            <span className="hidden sm:inline">Tanya AI</span>
          </button>
        </form>
      )}

      {/* 7. Responsive 1-Column Mobile / 2-Column Tablet & Desktop Main Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-start">
        {/* LEFT COLUMN (7/12 on tablet/desktop): Schedule Timeline / Monthly / Clash Checker */}
        <div className="md:col-span-7 space-y-3.5 min-w-0">
          <section className="rounded-[20px] border border-indigo-100/80 dark:border-slate-800 bg-white dark:bg-[#141c28] p-3.5 sm:p-4 shadow-xs">
            {/* Preserved accessible heading contract for E2E */}
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="font-sans text-[14.5px] sm:text-[15.5px] font-extrabold text-slate-900 dark:text-white">
                  Kalender jadwal mingguan
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {viewMode === 'conflicts'
                    ? 'Pemeriksaan otomatis bentrok guru, kelas, dan ruangan'
                    : `${filteredSlots.length} sesi aktif${activeFilterCount > 0 ? ' (terfilter)' : ''}`}
                </p>
              </div>

              {viewMode !== 'conflicts' && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Periode sebelumnya"
                    onClick={() => stepPeriod(-1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#F8F9FF] dark:bg-slate-900/80 border border-indigo-100/80 dark:border-slate-800 px-2.5 py-1.5 text-[11.5px] font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                    <Calendar className="w-3.5 h-3.5 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
                    <span>{periodRangeLabel}</span>
                  </span>
                  <button
                    type="button"
                    aria-label="Periode berikutnya"
                    onClick={() => stepPeriod(1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {/* WEEKLY VIEW: Compact 6-Day Date Strip */}
            {viewMode === 'weekly' && (
              <div className="grid grid-cols-6 gap-1 sm:gap-1.5 mb-3">
                {weekDates.map(iso => {
                  const wd = weekdayFromIso(iso);
                  const dObj = new Date(`${iso}T12:00:00`);
                  const dayNum = dObj.getDate();
                  const active = iso === selectedDateIso;
                  const isToday = iso === todayIso;
                  const dayCount = slotsForDate(iso).length;
                  const hasHoliday = holidaysForDate(iso).length > 0;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedDateIso(iso)}
                      className={`flex min-h-[54px] flex-col items-center justify-center rounded-2xl py-1.5 px-0.5 transition-all cursor-pointer border ${
                        active
                          ? 'bg-gradient-to-b from-[#5B21B6] to-[#7C3AED] text-white border-transparent shadow-sm'
                          : isToday
                            ? 'bg-[#F5F3FF] dark:bg-violet-950/50 text-[#4C1D95] dark:text-violet-200 border-violet-300 dark:border-violet-700'
                            : 'bg-[#FAF9FF] dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border-violet-100/80 dark:border-slate-800 hover:border-violet-300 dark:hover:border-violet-700'
                      }`}
                    >
                      <span className={`text-[10px] font-semibold uppercase ${active ? 'text-violet-100' : 'text-slate-500 dark:text-slate-400'}`}>
                        {DAY_SHORT[wd] || wd.slice(0, 3)}
                      </span>
                      <span className={`text-[14px] font-extrabold tabular-nums leading-tight mt-0.5 ${active ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                        {dayNum}
                      </span>
                      <span className={`mt-0.5 text-[9.5px] font-bold tabular-nums leading-none ${
                        hasHoliday
                          ? active ? 'text-amber-200' : 'text-amber-600'
                          : dayCount > 0
                            ? active ? 'text-violet-100' : 'text-[#6D28D9] dark:text-violet-300'
                            : 'text-transparent'
                      }`}>
                        {hasHoliday ? 'Libur' : `${dayCount} sesi`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* DAILY VIEW: Quick Date Picker */}
            {viewMode === 'daily' && (
              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8F9FF] dark:bg-slate-900/70 border border-indigo-100/80 dark:border-slate-800 px-3 py-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Pilih tanggal belajar</span>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    aria-label="Tanggal jadwal harian"
                    value={selectedDateIso}
                    onChange={e => e.target.value && setSelectedDateIso(e.target.value)}
                    className="rounded-lg border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={() => jumpPeriod('today')}
                    className="rounded-lg bg-[#EEF2FF] dark:bg-indigo-950/70 px-2.5 py-1 text-[11px] font-bold text-[#5B52EA] dark:text-indigo-300 cursor-pointer"
                  >
                    Hari ini
                  </button>
                </div>
              </div>
            )}

            {/* MONTHLY VIEW: Compact 7-Column Calendar Grid */}
            {viewMode === 'monthly' && (
              <div className="mb-4">
                <div className="grid grid-cols-7 gap-1 mb-1 text-center">
                  {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map(d => (
                    <span key={d} className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 py-1">
                      {d}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: monthLeadingBlanks }).map((_, idx) => (
                    <div key={`blank-${idx}`} className="h-12 sm:h-14 rounded-xl bg-slate-50/50 dark:bg-slate-900/30" />
                  ))}
                  {monthDates.map(iso => {
                    const dayNum = Number(iso.slice(8, 10));
                    const count = slotsForDate(iso).length;
                    const hols = holidaysForDate(iso);
                    const evs = eventsForDate(iso);
                    const active = iso === selectedDateIso;
                    const isToday = iso === todayIso;
                    return (
                      <button
                        key={iso}
                        type="button"
                        onClick={() => setSelectedDateIso(iso)}
                        className={`h-12 sm:h-14 rounded-xl p-1 flex flex-col items-center justify-between border transition-all cursor-pointer ${
                          active
                            ? 'bg-gradient-to-b from-[#5B52EA] to-[#7D66F6] text-white border-transparent shadow-xs'
                            : isToday
                              ? 'bg-[#EEF2FF] dark:bg-indigo-950/60 border-[#6C5DF2]/60 text-[#4F46E5] dark:text-indigo-200'
                              : 'bg-[#F8F9FF]/80 dark:bg-slate-900/60 border-indigo-100/60 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        <span className="text-[11px] font-bold tabular-nums">{dayNum}</span>
                        <div className="flex items-center gap-0.5">
                          {hols.length > 0 && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" title="Libur" />}
                          {evs.length > 0 && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" title="Kegiatan" />}
                          {count > 0 && (
                            <span
                              className={`text-[9.5px] font-bold tabular-nums px-1 rounded-full ${
                                active ? 'bg-white/20 text-white' : 'bg-indigo-100 dark:bg-indigo-900/70 text-[#4F46E5] dark:text-indigo-300'
                              }`}
                            >
                              {count}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TIMELINE LIST (Shown in Weekly, Daily, and underneath Monthly calendar) */}
            {viewMode !== 'conflicts' && (
              <div>
                <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-indigo-100/70 dark:border-slate-800">
                  <h3 className="font-sans text-[13.5px] sm:text-sm font-extrabold text-slate-900 dark:text-white capitalize">
                    {selectedDateHeading}
                  </h3>
                  <span className="text-[11.5px] font-bold text-[#5B52EA] dark:text-indigo-300 tabular-nums">
                    {dayTimelineSlots.length} mata pelajaran
                  </span>
                </div>

                {/* Holiday / School Events banners for selected date */}
                {holidaysForDate(selectedDateIso).map(h => (
                  <div
                    key={h.id}
                    className="mb-2.5 flex items-center gap-2 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/40 px-3 py-2 text-xs text-amber-900 dark:text-amber-200"
                  >
                    <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="font-semibold">Hari Libur: {h.title}</span>
                  </div>
                ))}
                {eventsForDate(selectedDateIso).map(ev => (
                  <div
                    key={ev.id}
                    className="mb-2.5 flex items-center gap-2 rounded-xl border border-indigo-200/80 dark:border-indigo-800/70 bg-indigo-50/80 dark:bg-indigo-950/40 px-3 py-2 text-xs text-indigo-900 dark:text-indigo-200"
                  >
                    <Calendar className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
                    <span className="font-semibold truncate">Kegiatan Sekolah: {ev.title}</span>
                  </div>
                ))}

                {dayTimelineSlots.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-indigo-200/80 dark:border-slate-700 bg-[#F8F9FF]/70 dark:bg-slate-900/40 py-8 px-4 text-center">
                    <Calendar className="w-8 h-8 mx-auto text-indigo-300 dark:text-slate-600 mb-2" />
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Tidak ada jadwal pelajaran pada tanggal ini
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      Pilih hari lain di kalender atau ubah filter untuk melihat sesi mengajar lainnya.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {dayTimelineSlots.map(slot => {
                      const vis = subjectVisual(slot.subjectName);
                      const SubjectIcon = vis.icon;
                      const mins = durationMinutes(slot.startTime, slot.endTime);
                      const isSelected = selectedSlot?.id === slot.id;
                      const live = isSlotNow(selectedDateIso, slot);

                      return (
                        <button
                          key={slot.id}
                          type="button"
                          data-record-id={slot.id}
                          onClick={() => {
                            setSelectedSlotId(slot.id);
                            if (typeof window !== 'undefined' && window.innerWidth < 768) {
                              setMobileDetailOpen(true);
                            }
                          }}
                          className={`w-full text-left flex items-center gap-2.5 sm:gap-3 rounded-2xl border px-3 py-2.5 sm:px-3.5 sm:py-3 transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#6D28D9] bg-[#F5F3FF]/95 dark:bg-violet-950/45 shadow-[0_8px_20px_-14px_rgba(91,33,182,0.5)]'
                              : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-violet-200 dark:hover:border-violet-800/80 hover:bg-[#FAF9FF] dark:hover:bg-slate-800/60'
                          }`}
                        >
                          {/* Subject Icon Tile with compact time badge underneath on mobile */}
                          <div className="flex flex-col items-center gap-1 shrink-0">
                            <div
                              className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${vis.bg} ${vis.text} ${vis.ring}`}
                            >
                              <SubjectIcon className="w-5 h-5" />
                            </div>
                          </div>

                          {/* Complete Lesson Info — Compact & Information-Dense */}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold tabular-nums text-[#5B21B6] dark:text-violet-300">
                                <Clock className="w-3 h-3 shrink-0" />
                                <span>{slot.startTime}–{slot.endTime}</span>
                                <span className="font-semibold text-slate-400 dark:text-slate-500">· {mins}m</span>
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {live && (
                                  <span className="inline-flex items-center rounded-full bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-2 py-0.5 text-[10px] font-bold text-white">
                                    Sekarang
                                  </span>
                                )}
                                {!live && slot.changed && (
                                  <span className="inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-900/60 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:text-amber-200">
                                    Diubah
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="mt-0.5 font-sans text-[13.5px] font-extrabold text-slate-900 dark:text-white truncate">
                              {slot.subjectName || 'Mata Pelajaran'}
                            </div>

                            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                                <Users className="w-3 h-3 text-[#7C3AED] dark:text-violet-400 shrink-0" />
                                <span>{slot.classroomName || 'Kelas'}</span>
                              </span>
                              <span className="inline-flex items-center gap-1 truncate">
                                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate">{slot.roomName}</span>
                              </span>
                              {slot.teacherName && (
                                <span className="inline-flex items-center gap-1 truncate">
                                  <GraduationCap className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span className="truncate">{slot.teacherName}</span>
                                </span>
                              )}
                            </div>
                          </div>

                          <ChevronRight className="w-4 h-4 shrink-0 text-slate-400 dark:text-slate-500" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* CONFLICTS / ANTI-BENTROK VIEW */}
            {viewMode === 'conflicts' && (
              <div className="space-y-4">
                <div
                  className={`rounded-2xl border p-3.5 flex items-start gap-3 ${
                    clashFindings.length === 0
                      ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/90 dark:bg-emerald-950/40'
                      : 'border-rose-200 dark:border-rose-800/70 bg-rose-50/90 dark:bg-rose-950/40'
                  }`}
                >
                  {clashFindings.length === 0 ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <h3 className="font-sans text-sm font-bold text-slate-900 dark:text-white">
                      {clashFindings.length === 0
                        ? 'Seluruh Jadwal Bebas Bentrok'
                        : `${clashFindings.length} Konflik Jadwal Terdeteksi`}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      Validasi otomatis memeriksa seluruh jadwal guru, kelas, dan penggunaan ruangan di sekolah ini.
                    </p>
                  </div>
                </div>

                {clashFindings.length > 0 && (
                  <div className="space-y-2">
                    {clashFindings.map(item => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-rose-200 dark:border-rose-900/70 bg-white dark:bg-slate-900/70 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="rounded-full bg-rose-100 dark:bg-rose-950 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                            BENTROK {item.kind}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            {DAY_LABEL[item.dayOfWeek] || item.dayOfWeek} · {item.slotA.startTime}–{item.slotA.endTime}
                          </span>
                        </div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">{item.message}</p>
                      </div>
                    ))}
                  </div>
                )}

                {/* Interactive Anti-Bentrok Simulator */}
                <div className="rounded-2xl border border-indigo-100 dark:border-slate-800 bg-[#F8F9FF] dark:bg-slate-900/60 p-3.5 space-y-3">
                  <div>
                    <h3 className="font-sans text-xs font-extrabold text-slate-900 dark:text-white">
                      Simulasi Cek Ketersediaan Slot
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Uji kombinasi hari, jam, kelas, guru, dan ruangan sebelum menjadwalkan sesi baru.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <select
                      aria-label="Hari simulasi"
                      value={simForm.dayOfWeek}
                      onChange={e => setSimForm(f => ({ ...f, dayOfWeek: e.target.value }))}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs"
                    >
                      {DAYS.map(d => (
                        <option key={d} value={d}>{DAY_LABEL[d]}</option>
                      ))}
                    </select>
                    <input
                      type="time"
                      aria-label="Jam mulai simulasi"
                      value={simForm.startTime}
                      onChange={e => setSimForm(f => ({ ...f, startTime: e.target.value }))}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-mono"
                    />
                    <input
                      type="time"
                      aria-label="Jam selesai simulasi"
                      value={simForm.endTime}
                      onChange={e => setSimForm(f => ({ ...f, endTime: e.target.value }))}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-mono"
                    />
                    <select
                      aria-label="Kelas simulasi"
                      value={simForm.classroomId}
                      onChange={e => setSimForm(f => ({ ...f, classroomId: e.target.value }))}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs"
                    >
                      <option value="">Pilih Kelas</option>
                      {classOptions.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                    <select
                      aria-label="Guru simulasi"
                      value={simForm.teacherId}
                      onChange={e => setSimForm(f => ({ ...f, teacherId: e.target.value }))}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs"
                    >
                      <option value="">Pilih Guru</option>
                      {allTeachers.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Nama ruangan"
                      value={simForm.roomName}
                      onChange={e => setSimForm(f => ({ ...f, roomName: e.target.value }))}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs"
                    />
                  </div>
                  {simClashWarnings.length > 0 ? (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/50 dark:border-rose-800 p-2.5 text-xs text-rose-800 dark:text-rose-200 space-y-1">
                      {simClashWarnings.map((w, idx) => (
                        <div key={idx} className="flex items-start gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-600" />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 dark:bg-emerald-950/40 dark:border-emerald-800 p-2.5 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Slot waktu ini tersedia dan tidak bentrok dengan jadwal lain.</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Admin Calendar Exceptions Manager (Preserves exact text 'Kelola hari libur dan perubahan' for E2E) */}
          {canManage && (
            <details className="rounded-[20px] border border-indigo-100/80 dark:border-slate-800 bg-white dark:bg-[#141c28] p-3.5 shadow-xs">
              <summary className="cursor-pointer font-sans text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-100 flex items-center justify-between">
                <span>Kelola hari libur dan perubahan</span>
                <span className="text-[11px] font-semibold text-[#5B52EA] dark:text-indigo-300">
                  {exceptions.length} tercatat
                </span>
              </summary>

              <form onSubmit={handleAddException} className="mt-3 grid gap-2 sm:grid-cols-3 text-xs">
                <input
                  type="date"
                  required
                  value={exceptionForm.date}
                  onChange={e => setExceptionForm(f => ({ ...f, date: e.target.value }))}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2"
                />
                <select
                  value={exceptionForm.kind}
                  onChange={e =>
                    setExceptionForm(f => ({
                      ...f,
                      kind: e.target.value as 'HOLIDAY' | 'CANCEL' | 'REPLACE',
                    }))
                  }
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2"
                >
                  <option value="HOLIDAY">Hari Libur</option>
                  <option value="CANCEL">Batalkan Sesi</option>
                  <option value="REPLACE">Ganti Jam / Ruang</option>
                </select>
                <input
                  required
                  placeholder="Keterangan (mis. Libur Nasional)"
                  value={exceptionForm.title}
                  onChange={e => setExceptionForm(f => ({ ...f, title: e.target.value }))}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2"
                />

                {exceptionForm.kind !== 'HOLIDAY' && (
                  <select
                    required
                    value={exceptionForm.slotId}
                    onChange={e => setExceptionForm(f => ({ ...f, slotId: e.target.value }))}
                    className="sm:col-span-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2"
                  >
                    <option value="">Pilih sesi jadwal</option>
                    {slots.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.dayOfWeek} {s.startTime}–{s.endTime} · {s.classroomName} · {s.subjectName}
                      </option>
                    ))}
                  </select>
                )}

                {exceptionForm.kind === 'REPLACE' && (
                  <>
                    <input
                      type="time"
                      required
                      value={exceptionForm.startTime}
                      onChange={e => setExceptionForm(f => ({ ...f, startTime: e.target.value }))}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2 font-mono"
                    />
                    <input
                      type="time"
                      required
                      value={exceptionForm.endTime}
                      onChange={e => setExceptionForm(f => ({ ...f, endTime: e.target.value }))}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2 font-mono"
                    />
                    <input
                      required
                      placeholder="Ruang pengganti"
                      value={exceptionForm.roomName}
                      onChange={e => setExceptionForm(f => ({ ...f, roomName: e.target.value }))}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2"
                    />
                  </>
                )}

                <div className="sm:col-span-3 flex items-center justify-between gap-2 pt-1">
                  {exceptionError ? (
                    <span className="text-[11px] font-semibold text-rose-600">{exceptionError}</span>
                  ) : (
                    <span className="text-[11px] text-slate-400">Otomatis diterapkan ke kalender &amp; ekspor ICS.</span>
                  )}
                  <button
                    type="submit"
                    disabled={busyException}
                    className="rounded-xl bg-[#5B52EA] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#4F46E5] disabled:opacity-60 cursor-pointer"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </form>

              {exceptions.length > 0 && (
                <ul className="mt-3 space-y-1.5 border-t border-slate-100 dark:border-slate-800 pt-2.5 text-xs">
                  {exceptions.map(ex => (
                    <li
                      key={ex.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#F8F9FF] dark:bg-slate-900/70 px-3 py-2"
                    >
                      <span className="truncate text-slate-700 dark:text-slate-200">
                        <strong className="tabular-nums">{ex.date}</strong> · {ex.kind} · {ex.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteException(ex.id)}
                        className="text-[11px] font-bold text-rose-600 hover:underline shrink-0 cursor-pointer"
                      >
                        Hapus
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </details>
          )}
        </div>

        {/* RIGHT COLUMN (5/12 on tablet/desktop): Detail Pelajaran + Kalender Jadwal + Aksi Cepat + Status Jadwal */}
        <div className="md:col-span-5 space-y-3.5 min-w-0">
          {/* A. Inline Detail Pelajaran Card (Tablet & Desktop; Mobile uses Bottom Sheet!) */}
          <section className="hidden md:block rounded-[20px] border border-indigo-100/80 dark:border-slate-800 bg-white dark:bg-[#141c28] p-4 shadow-xs">
            <div className="flex items-center gap-2 pb-2.5 mb-3 border-b border-indigo-100/70 dark:border-slate-800">
              <BookOpen className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400" />
              <h2 className="font-sans text-[14px] font-extrabold text-slate-900 dark:text-white">
                Detail Pelajaran
              </h2>
            </div>

            {selectedSlot ? (
              (() => {
                const vis = subjectVisual(selectedSlot.subjectName);
                const SubjectIcon = vis.icon;
                const mins = durationMinutes(selectedSlot.startTime, selectedSlot.endTime);
                return (
                  <div className="space-y-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 ${vis.bg} ${vis.text} ${vis.ring}`}
                      >
                        <SubjectIcon className="w-6 h-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-sans text-[14.5px] font-extrabold text-slate-900 dark:text-white leading-snug">
                          {selectedSlot.subjectName}
                        </h3>
                        <div className="mt-1.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-[#6C5DF2] shrink-0" />
                            <span className="capitalize">{selectedDateHeading}</span>
                          </div>
                          <div className="flex items-center gap-2 tabular-nums">
                            <Clock className="w-3.5 h-3.5 text-[#6C5DF2] shrink-0" />
                            <span>
                              {selectedSlot.startTime} – {selectedSlot.endTime} ({mins} menit)
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-[#6C5DF2] shrink-0" />
                            <span>{selectedSlot.roomName}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Users className="w-3.5 h-3.5 text-[#6C5DF2] shrink-0" />
                            <span>{selectedSlot.classroomName}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <GraduationCap className="w-3.5 h-3.5 text-[#6C5DF2] shrink-0" />
                            <span>{selectedSlot.teacherName}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl bg-[#F5F3FF]/80 dark:bg-indigo-950/40 border border-indigo-100/80 dark:border-indigo-900/50 p-3 text-xs space-y-1.5">
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-100">Materi: </span>
                        <span className="text-slate-600 dark:text-slate-300">{vis.materi}</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-800 dark:text-slate-100">Catatan: </span>
                        <span className="text-slate-600 dark:text-slate-300">
                          {selectedSlot.changed && selectedSlot.exceptionTitle
                            ? `Perubahan jadwal: ${selectedSlot.exceptionTitle}. `
                            : ''}
                          {vis.catatan}
                        </span>
                      </div>
                    </div>

                    {canManage && (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => openEditModal(selectedSlot)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-[#F8F9FF] dark:bg-indigo-950/50 px-2.5 py-2 text-xs font-bold text-[#4F46E5] dark:text-indigo-300 hover:bg-indigo-50 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Ubah
                        </button>
                        <button
                          type="button"
                          onClick={() => openCopyModal(selectedSlot)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          Salin
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSlot(selectedSlot)}
                          aria-label="Hapus sesi jadwal"
                          className="inline-flex items-center justify-center rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/40 p-2 text-rose-600 dark:text-rose-400 hover:bg-rose-100 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                Pilih salah satu pelajaran pada timeline untuk melihat detail lengkap.
              </p>
            )}
          </section>

          {/* Mobile Compact Quick-Tools Bar (< md) — Replaces bulky stacked cards */}
          <section className="md:hidden rounded-2xl border border-violet-100/90 dark:border-slate-800 bg-white dark:bg-[#141c28] p-2.5 shadow-xs">
            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={canManage ? openAddModal : () => void handleCopyScheduleSummary()}
                className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl bg-[#F5F3FF] dark:bg-violet-950/45 px-1.5 py-2 text-center text-[10.5px] font-bold text-[#4C1D95] dark:text-violet-200 cursor-pointer"
              >
                {canManage ? <Plus className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{canManage ? 'Tambah' : 'Salin'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPdfHtml}
                className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl bg-slate-50 dark:bg-slate-900 px-1.5 py-2 text-center text-[10.5px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#5B21B6] dark:text-violet-400" />
                <span>Unduh PDF</span>
              </button>
              <button
                type="button"
                disabled={busyExport}
                onClick={() => void handleDownloadIcs()}
                className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl bg-slate-50 dark:bg-slate-900 px-1.5 py-2 text-center text-[10.5px] font-bold text-slate-700 dark:text-slate-200 disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 text-[#5B21B6] dark:text-violet-400 ${busyExport ? 'animate-spin' : ''}`} />
                <span>Kalender</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-xl bg-slate-50 dark:bg-slate-900 px-1.5 py-2 text-center text-[10.5px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-[#5B21B6] dark:text-violet-400" />
                <span>Ekspor CSV</span>
              </button>
            </div>
          </section>

          {/* B. Kalender Jadwal & Sinkronisasi Card (Tablet & Desktop) */}
          <section className="hidden md:block rounded-[20px] border border-indigo-100/80 dark:border-slate-800 bg-white dark:bg-[#141c28] p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400" />
                <h2 className="font-sans text-[14px] font-extrabold text-slate-900 dark:text-white">
                  Kalender Jadwal
                </h2>
              </div>
              <button
                type="button"
                onClick={handleDownloadCsv}
                className="text-[11px] font-bold text-[#5B52EA] dark:text-indigo-300 hover:underline cursor-pointer"
              >
                Ekspor CSV
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed mb-3">
              Lihat jadwal dalam tampilan kalender bulanan dan sinkronkan langsung ke kalender pribadi (.ics).
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setViewMode('monthly');
                  setPeriodOffset(0);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200/80 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5 text-[#5B52EA] dark:text-indigo-400" />
                <span>Lihat Kalender</span>
              </button>
              <button
                type="button"
                disabled={busyExport}
                onClick={() => void handleDownloadIcs()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200/80 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-[#5B52EA] dark:text-indigo-400 ${busyExport ? 'animate-spin' : ''}`} />
                <span>Sinkronkan</span>
              </button>
            </div>
          </section>

          {/* C. Aksi Cepat 2x2 Grid (Tablet & Desktop, Role-Gated) */}
          <section className="hidden md:block rounded-[20px] border border-indigo-100/80 dark:border-slate-800 bg-white dark:bg-[#141c28] p-4 shadow-xs">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400" />
                <h2 className="font-sans text-[14px] font-extrabold text-slate-900 dark:text-white">
                  Aksi Cepat
                </h2>
              </div>
              {!canManage && (
                <span className="text-[10.5px] font-semibold text-slate-400 dark:text-slate-500">
                  Mode Lihat
                </span>
              )}
            </div>

            {canManage ? (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={openAddModal}
                  className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/70 px-3 py-2.5 text-left hover:border-[#6C5DF2]/60 hover:bg-indigo-50/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                    <Plus className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Tambah Jadwal
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => openEditModal(selectedSlot)}
                  className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/70 px-3 py-2.5 text-left hover:border-[#6C5DF2]/60 hover:bg-indigo-50/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#5B52EA] dark:text-indigo-400">
                    <Pencil className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Ubah Jadwal
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => openCopyModal(selectedSlot)}
                  className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/70 px-3 py-2.5 text-left hover:border-[#6C5DF2]/60 hover:bg-indigo-50/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
                    <Copy className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Salin Jadwal
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPdfHtml}
                  className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/70 px-3 py-2.5 text-left hover:border-[#6C5DF2]/60 hover:bg-indigo-50/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400">
                    <Download className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Unduh Jadwal (PDF)
                  </span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleCopyScheduleSummary()}
                  className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/70 px-3 py-2.5 text-left hover:border-[#6C5DF2]/60 transition-colors cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400">
                    <Copy className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Salin Ringkasan
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPdfHtml}
                  className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/70 px-3 py-2.5 text-left hover:border-[#6C5DF2]/60 transition-colors cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400">
                    <Download className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Unduh Jadwal (PDF)
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => void handleDownloadIcs()}
                  className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/70 px-3 py-2.5 text-left hover:border-[#6C5DF2]/60 transition-colors cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#5B52EA] dark:text-indigo-400">
                    <Calendar className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Ekspor Kalender
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setViewMode('conflicts')}
                  className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/70 px-3 py-2.5 text-left hover:border-[#6C5DF2]/60 transition-colors cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                    <ShieldCheck className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Cek Bentrok
                  </span>
                </button>
              </div>
            )}
          </section>

          {/* D. Status Jadwal Banner (Green Clean / Rose Warning) */}
          <button
            type="button"
            onClick={() => setViewMode('conflicts')}
            className={`w-full text-left flex items-center justify-between gap-3 rounded-[20px] border p-3.5 transition-colors cursor-pointer ${
              clashFindings.length === 0
                ? 'border-emerald-200/80 dark:border-emerald-900/70 bg-emerald-50/90 dark:bg-emerald-950/35 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/55'
                : 'border-rose-200/90 dark:border-rose-900/70 bg-rose-50/90 dark:bg-rose-950/35 hover:bg-rose-100/70'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              {clashFindings.length === 0 ? (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/70 text-emerald-600 dark:text-emerald-300">
                  <CheckCircle2 className="w-5 h-5" />
                </span>
              ) : (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 dark:bg-rose-900/70 text-rose-600 dark:text-rose-300">
                  <AlertTriangle className="w-5 h-5" />
                </span>
              )}
              <div className="min-w-0">
                <div className="font-sans text-[13px] font-extrabold text-slate-900 dark:text-white">
                  Status Jadwal
                </div>
                <div
                  className={`text-xs font-medium ${
                    clashFindings.length === 0
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : 'text-rose-700 dark:text-rose-300'
                  }`}
                >
                  {clashFindings.length === 0
                    ? 'Tidak ada bentrok jadwal.'
                    : `${clashFindings.length} bentrok jadwal perlu diperiksa.`}
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
          </button>
        </div>
      </div>

      {/* MOBILE DETAIL PELAJARAN BOTTOM SHEET (< md) */}
      {mobileDetailOpen && selectedSlot && (
        <div
          className="md:hidden fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Detail Pelajaran"
          onClick={() => setMobileDetailOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-t-[26px] bg-white dark:bg-[#141c28] border-t border-indigo-100 dark:border-slate-800 px-4 pt-3 pb-[max(20px,env(safe-area-inset-bottom))] shadow-2xl space-y-3.5"
            onClick={e => e.stopPropagation()}
          >
            {/* Drag Handle */}
            <div className="mx-auto h-1.5 w-11 rounded-full bg-slate-200 dark:bg-slate-700" />

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400" />
                <h2 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">
                  Detail Pelajaran
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup detail pelajaran"
                onClick={() => setMobileDetailOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(() => {
              const vis = subjectVisual(selectedSlot.subjectName);
              const SubjectIcon = vis.icon;
              const mins = durationMinutes(selectedSlot.startTime, selectedSlot.endTime);
              return (
                <>
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 ${vis.bg} ${vis.text} ${vis.ring}`}
                    >
                      <SubjectIcon className="w-6 h-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white">
                        {selectedSlot.subjectName}
                      </h3>
                      <div className="mt-1.5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-[#6C5DF2] shrink-0" />
                          <span className="capitalize">{selectedDateHeading}</span>
                        </div>
                        <div className="flex items-center gap-2 tabular-nums">
                          <Clock className="w-3.5 h-3.5 text-[#6C5DF2] shrink-0" />
                          <span>
                            {selectedSlot.startTime} – {selectedSlot.endTime} ({mins} menit)
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-[#6C5DF2] shrink-0" />
                          <span>{selectedSlot.roomName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-3.5 h-3.5 text-[#6C5DF2] shrink-0" />
                          <span>{selectedSlot.classroomName}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <GraduationCap className="w-3.5 h-3.5 text-[#6C5DF2] shrink-0" />
                          <span>{selectedSlot.teacherName}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#F5F3FF] dark:bg-indigo-950/45 border border-indigo-100 dark:border-indigo-900/50 p-3 text-xs space-y-1.5">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">Materi: </span>
                      <span className="text-slate-600 dark:text-slate-300">{vis.materi}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white">Catatan: </span>
                      <span className="text-slate-600 dark:text-slate-300">{vis.catatan}</span>
                    </div>
                  </div>

                  {canManage ? (
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(selectedSlot)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7D66F6] py-2.5 text-xs font-bold text-white cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Ubah
                      </button>
                      <button
                        type="button"
                        onClick={() => openCopyModal(selectedSlot)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 dark:border-slate-700 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Salin
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSlot(selectedSlot)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 py-2.5 text-xs font-bold text-rose-600 dark:text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          void handleCopyScheduleSummary();
                          setMobileDetailOpen(false);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 dark:border-slate-700 py-2.5 text-xs font-bold text-[#4F46E5] dark:text-indigo-300 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        Salin Detail
                      </button>
                      <button
                        type="button"
                        onClick={() => setMobileDetailOpen(false)}
                        className="inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7D66F6] py-2.5 text-xs font-bold text-white cursor-pointer"
                      >
                        Tutup
                      </button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ADD / EDIT / COPY SLOT MODAL (Admin only) */}
      {slotModalMode && canManage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-3"
          role="dialog"
          aria-modal="true"
          aria-label="Kelola Jadwal Pelajaran"
        >
          <div className="w-full max-w-md rounded-t-[24px] sm:rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100 dark:border-slate-800 p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">
                  {slotModalMode === 'edit'
                    ? 'Ubah Jadwal Pelajaran'
                    : slotModalMode === 'copy'
                      ? 'Salin Jadwal Pelajaran'
                      : 'Tambah Jadwal Pelajaran'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Validasi anti-bentrok guru, kelas, dan ruangan aktif secara otomatis.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup modal jadwal"
                onClick={() => setSlotModalMode(null)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {slotError && (
              <div className="mt-3 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60 p-3 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Jadwal Bentrok / Tidak Valid</div>
                  <div>{slotError}</div>
                </div>
              </div>
            )}

            {!slotError && modalClashWarnings.length > 0 && (
              <div className="mt-3 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 p-3 text-xs text-amber-900 dark:text-amber-200 space-y-1">
                <div className="font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                  Pratinjau Deteksi Bentrok
                </div>
                {modalClashWarnings.map((w, i) => (
                  <p key={i}>{w}</p>
                ))}
              </div>
            )}

            <form onSubmit={handleSaveSlot} className="mt-4 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Kelas</span>
                  <select
                    required
                    value={slotForm.classroomId}
                    onChange={e => setSlotForm(f => ({ ...f, classroomId: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2"
                  >
                    <option value="">Pilih Kelas</option>
                    {classOptions.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Hari Belajar</span>
                  <select
                    required
                    value={slotForm.dayOfWeek}
                    onChange={e => setSlotForm(f => ({ ...f, dayOfWeek: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2"
                  >
                    {DAYS.map(d => (
                      <option key={d} value={d}>{DAY_LABEL[d]}</option>
                    ))}
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Mata Pelajaran</span>
                <select
                  required
                  value={slotForm.subjectId}
                  onChange={e => setSlotForm(f => ({ ...f, subjectId: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2"
                >
                  <option value="">Pilih Mata Pelajaran</option>
                  {subjectOptions.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name}{s.code ? ` (${s.code})` : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Guru Pengampu</span>
                <select
                  required
                  value={slotForm.teacherId}
                  onChange={e => setSlotForm(f => ({ ...f, teacherId: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2"
                >
                  <option value="">Pilih Guru</option>
                  {allTeachers.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Waktu Mulai</span>
                  <input
                    type="time"
                    required
                    value={slotForm.startTime}
                    onChange={e => setSlotForm(f => ({ ...f, startTime: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2 font-mono"
                  />
                </label>
                <label className="block">
                  <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Waktu Selesai</span>
                  <input
                    type="time"
                    required
                    value={slotForm.endTime}
                    onChange={e => setSlotForm(f => ({ ...f, endTime: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2 font-mono"
                  />
                </label>
              </div>

              <label className="block">
                <span className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Ruangan</span>
                <input
                  type="text"
                  required
                  value={slotForm.roomName}
                  onChange={e => setSlotForm(f => ({ ...f, roomName: e.target.value }))}
                  placeholder="Contoh: Ruang Kelas 5-A / Lab Komputer"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F8F9FF] dark:bg-slate-900 px-2.5 py-2"
                />
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSlotModalMode(null)}
                  className="rounded-xl px-3.5 py-2 font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={slotSubmitting}
                  className="rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7D66F6] px-4 py-2 font-bold text-white shadow-xs hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {slotSubmitting ? 'Memvalidasi...' : 'Validasi & Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CONFIRM DELETE SLOT MODAL */}
      {confirmDeleteSlot && canManage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Hapus Jadwal"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#141c28] border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-3">
            <h2 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">
              Hapus Sesi Jadwal?
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Sesi <strong>{confirmDeleteSlot.subjectName}</strong> ({confirmDeleteSlot.classroomName},{' '}
              {DAY_LABEL[confirmDeleteSlot.dayOfWeek] || confirmDeleteSlot.dayOfWeek} {confirmDeleteSlot.startTime}–
              {confirmDeleteSlot.endTime}) akan dihapus dari kalender sekolah.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteSlot(null)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void handleDeleteSlot(confirmDeleteSlot)}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

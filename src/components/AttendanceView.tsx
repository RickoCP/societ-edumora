import React, { useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Edit3,
  FileText,
  History,
  Hourglass,
  Layers,
  Lock,
  Plus,
  PlusSquare,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { downloadCsv } from './AcademicWorkspace.tsx';
import {
  AttendanceBannerArt,
  StudentCharacterAvatar,
  TeacherAvatarArt,
} from './ParentIllustrations.tsx';

export interface AttendanceRecordItem {
  id: string;
  studentId: string;
  status: 'HADIR' | 'TERLAMBAT' | 'IZIN' | 'SAKIT' | 'ALFA' | string;
  checkInTime?: string;
  method?: string;
}

export interface AttendanceSessionData {
  id: string;
  classroomId: string;
  classroomName?: string;
  date: string;
  sessionType: string;
  isClosed: boolean;
  totalRecords: number;
  lastUpdatedAt?: string;
  counts?: {
    HADIR: number;
    TERLAMBAT: number;
    IZIN: number;
    SAKIT: number;
    ALFA: number;
  };
  records?: AttendanceRecordItem[];
}

interface AttendanceStudentItem {
  id: string;
  nis: string;
  fullName: string;
  classroomId: string;
  classroomName?: string;
  gender?: string;
}

interface AttendanceClassroomItem {
  id: string;
  name: string;
  gradeLevel?: number;
}

interface OfflineAttendanceItem {
  sessionId: string;
  studentId: string;
  status: string;
}

interface AttendanceViewProps {
  token: string;
  schoolId: string;
  userName?: string;
  roleLabel: string;
  attendanceSessions: AttendanceSessionData[];
  selectedSessionId: string;
  onSelectSession: (id: string) => void;
  students: AttendanceStudentItem[];
  classrooms: AttendanceClassroomItem[];
  onCheckIn: (sessionId: string, studentId: string, status: string) => Promise<void> | void;
  onSessionCreated: (newSessionId?: string) => void;
  onOpenStudents?: () => void;
  onOpenAnnouncements?: () => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
  hasOfflineModule: boolean;
  offlineAttendance: OfflineAttendanceItem[];
  vaultReady: boolean;
  vaultBusy: boolean;
  vaultError: string;
  syncingAttendance: boolean;
  confirmClearOffline: boolean;
  onSetConfirmClearOffline: (val: boolean) => void;
  onUnlockOffline: (passphrase: string) => Promise<void> | void;
  onSyncAttendance: () => Promise<void> | void;
  onClearOffline: () => void;
}

function formatDateId(raw?: string): string {
  if (!raw) return '—';
  const d = new Date(raw.length === 10 ? raw + 'T00:00:00+07:00' : raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

function formatTimestampWib(raw?: string): string {
  if (!raw) return 'Belum tercatat';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

function formatSessionType(type?: string): string {
  if (!type) return 'Harian';
  const upper = type.toUpperCase();
  if (upper.includes('MORNING') || upper.includes('PAGI')) return 'Pagi (07:30 – 12:15)';
  if (upper.includes('AFTERNOON') || upper.includes('SIANG')) return 'Siang (12:30 – 15:30)';
  if (upper.includes('SUBJECT') || upper.includes('MAPEL')) return 'Per Mata Pelajaran';
  return type;
}

const STATUS_META = [
  {
    code: 'HADIR',
    short: 'Hadir',
    icon: Check,
    activeCls: 'bg-emerald-100 border-emerald-300 text-emerald-800 dark:bg-emerald-950/80 dark:border-emerald-700 dark:text-emerald-200',
    idleCls: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-300',
    iconActiveCls: 'text-emerald-600 dark:text-emerald-300',
  },
  {
    code: 'TERLAMBAT',
    short: 'Telat',
    icon: Clock,
    activeCls: 'bg-orange-100 border-orange-300 text-orange-800 dark:bg-orange-950/80 dark:border-orange-700 dark:text-orange-200',
    idleCls: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-orange-300',
    iconActiveCls: 'text-orange-600 dark:text-orange-300',
  },
  {
    code: 'IZIN',
    short: 'Izin',
    icon: Hourglass,
    activeCls: 'bg-amber-100 border-amber-300 text-amber-800 dark:bg-amber-950/80 dark:border-amber-700 dark:text-amber-200',
    idleCls: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-300',
    iconActiveCls: 'text-amber-600 dark:text-amber-300',
  },
  {
    code: 'SAKIT',
    short: 'Sakit',
    icon: PlusSquare,
    activeCls: 'bg-sky-100 border-sky-300 text-sky-800 dark:bg-sky-950/80 dark:border-sky-700 dark:text-sky-200',
    idleCls: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-sky-300',
    iconActiveCls: 'text-sky-600 dark:text-sky-300',
  },
  {
    code: 'ALFA',
    short: 'Alpa',
    icon: X,
    activeCls: 'bg-rose-100 border-rose-300 text-rose-800 dark:bg-rose-950/80 dark:border-rose-700 dark:text-rose-200',
    idleCls: 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-rose-300',
    iconActiveCls: 'text-rose-600 dark:text-rose-300',
  },
] as const;

export default function AttendanceView({
  token,
  schoolId,
  userName,
  roleLabel,
  attendanceSessions,
  selectedSessionId,
  onSelectSession,
  students,
  classrooms,
  onCheckIn,
  onSessionCreated,
  onOpenStudents,
  onOpenAnnouncements,
  notify,
  hasOfflineModule,
  offlineAttendance,
  vaultReady,
  vaultBusy,
  vaultError,
  syncingAttendance,
  confirmClearOffline,
  onSetConfirmClearOffline,
  onUnlockOffline,
  onSyncAttendance,
  onClearOffline,
}: AttendanceViewProps) {
  const [subTab, setSubTab] = useState<'list' | 'recap' | 'history'>('list');
  const [search, setSearch] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [pendingStudentId, setPendingStudentId] = useState<string | null>(null);
  const [showNewSessionForm, setShowNewSessionForm] = useState(false);
  const [newSessionClassId, setNewSessionClassId] = useState('');
  const [newSessionType, setNewSessionType] = useState('DAILY_MORNING');
  const [creatingSession, setCreatingSession] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState(false);
  const [classNote, setClassNote] = useState('');
  const [optimisticStatus, setOptimisticStatus] = useState<Record<string, string>>({});

  const listRef = useRef<HTMLDivElement | null>(null);
  const archiveRef = useRef<HTMLDivElement | null>(null);

  const activeSession = useMemo(
    () => attendanceSessions.find(s => s.id === selectedSessionId) || attendanceSessions[0] || null,
    [attendanceSessions, selectedSessionId]
  );

  const classStudents = useMemo(() => {
    if (!activeSession) return [];
    return students.filter(st => st.classroomId === activeSession.classroomId);
  }, [students, activeSession]);

  // Merge server records + offline pending queue + optimistic UI taps
  const statusByStudentId = useMemo(() => {
    const map: Record<string, { status: string; offline?: boolean; checkInTime?: string }> = {};
    if (!activeSession) return map;
    for (const r of activeSession.records || []) {
      map[r.studentId] = { status: r.status, checkInTime: r.checkInTime };
    }
    for (const o of offlineAttendance) {
      if (o.sessionId === activeSession.id) {
        map[o.studentId] = { status: o.status, offline: true };
      }
    }
    for (const [key, val] of Object.entries(optimisticStatus)) {
      const [sessId, stId] = key.split('::');
      if (sessId === activeSession.id) {
        map[stId] = { ...map[stId], status: val };
      }
    }
    return map;
  }, [activeSession, offlineAttendance, optimisticStatus]);

  const counts = useMemo(() => {
    const c = { HADIR: 0, TERLAMBAT: 0, IZIN: 0, SAKIT: 0, ALFA: 0, RECORDED: 0 };
    for (const st of classStudents) {
      const entry = statusByStudentId[st.id];
      if (!entry?.status) continue;
      c.RECORDED += 1;
      if (entry.status === 'HADIR') c.HADIR += 1;
      else if (entry.status === 'TERLAMBAT') c.TERLAMBAT += 1;
      else if (entry.status === 'IZIN') c.IZIN += 1;
      else if (entry.status === 'SAKIT') c.SAKIT += 1;
      else if (entry.status === 'ALFA') c.ALFA += 1;
    }
    return c;
  }, [classStudents, statusByStudentId]);

  const totalStudents = classStudents.length;
  const presentTotal = counts.HADIR + counts.TERLAMBAT;
  const attendancePct = totalStudents > 0 ? Math.round((presentTotal / totalStudents) * 100) : 0;
  const isComplete = totalStudents > 0 && counts.RECORDED >= totalStudents;
  const statusLabel =
    totalStudents === 0
      ? 'Belum Ada Siswa'
      : isComplete
        ? 'Selesai'
        : counts.RECORDED > 0
          ? 'Berlangsung'
          : 'Belum Diisi';

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return classStudents;
    return classStudents.filter(
      st => st.fullName.toLowerCase().includes(q) || (st.nis || '').toLowerCase().includes(q)
    );
  }, [classStudents, search]);

  const activeClassLabel = activeSession?.classroomName
    ? activeSession.classroomName.startsWith('Kelas')
      ? activeSession.classroomName
      : `Kelas ${activeSession.classroomName}`
    : roleLabel;

  // Ring geometry
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (attendancePct / 100) * circumference;

  const handleMarkSingle = async (studentId: string, status: string) => {
    if (!activeSession) return;
    const key = `${activeSession.id}::${studentId}`;
    setOptimisticStatus(prev => ({ ...prev, [key]: status }));
    setPendingStudentId(studentId);
    try {
      await onCheckIn(activeSession.id, studentId, status);
    } finally {
      setPendingStudentId(null);
    }
  };

  const handleBulkAction = async (mode: 'UNMARKED_HADIR' | 'ALL_HADIR') => {
    if (!activeSession || bulkBusy) return;
    const targets =
      mode === 'UNMARKED_HADIR'
        ? classStudents.filter(st => !statusByStudentId[st.id]?.status)
        : classStudents;
    if (!targets.length) {
      notify('Semua siswa pada sesi ini sudah tercatat.');
      return;
    }
    setBulkBusy(true);
    try {
      for (const st of targets) {
        const key = `${activeSession.id}::${st.id}`;
        setOptimisticStatus(prev => ({ ...prev, [key]: 'HADIR' }));
        await onCheckIn(activeSession.id, st.id, 'HADIR');
      }
      notify(`Presensi massal selesai untuk ${targets.length} siswa.`);
    } finally {
      setBulkBusy(false);
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetClassId = newSessionClassId || activeSession?.classroomId || classrooms[0]?.id;
    if (!targetClassId || !schoolId) {
      notify('Pilih kelas terlebih dahulu.', 'error');
      return;
    }
    setCreatingSession(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/attendance/sessions`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ classroomId: targetClassId, sessionType: newSessionType }),
      });
      const j = await res.json();
      if (!res.ok) {
        notify(j.error?.message || 'Gagal membuka sesi presensi baru.', 'error');
      } else {
        notify('Sesi presensi baru berhasil dibuka.');
        setShowNewSessionForm(false);
        onSessionCreated(j.data?.id);
      }
    } catch {
      notify('Gagal menghubungi server.', 'error');
    } finally {
      setCreatingSession(false);
    }
  };

  const handleExportCsv = () => {
    if (!activeSession) {
      notify('Belum ada sesi presensi untuk diunduh.', 'error');
      return;
    }
    const rows = classStudents.map((st, idx) => {
      const rec = statusByStudentId[st.id];
      return [
        String(idx + 1),
        st.nis || '',
        st.fullName,
        activeClassLabel,
        activeSession.date,
        formatSessionType(activeSession.sessionType),
        rec?.status || 'BELUM_DIISI',
        rec?.checkInTime ? formatTimestampWib(rec.checkInTime) : '—',
      ];
    });
    downloadCsv(
      `presensi-${activeSession.date}-${(activeSession.classroomName || 'kelas').replace(/\s+/g, '-')}.csv`,
      [['No', 'NIS', 'Nama Siswa', 'Kelas', 'Tanggal', 'Sesi', 'Status', 'Waktu Catat'], ...rows]
    );
    notify('Laporan presensi CSV berhasil diunduh.');
  };

  const openNoteDialog = () => {
    if (activeSession) {
      try {
        setClassNote(localStorage.getItem('edumora.att.note.' + activeSession.id) || '');
      } catch {
        setClassNote('');
      }
    }
    setShowNoteModal(true);
  };

  const saveClassNote = () => {
    if (activeSession) {
      try {
        localStorage.setItem('edumora.att.note.' + activeSession.id, classNote.trim());
      } catch {}
    }
    setShowNoteModal(false);
    notify('Catatan kelas tersimpan.');
  };

  const recapRows = useMemo(() => {
    if (!activeSession) return [];
    const classSessions = attendanceSessions.filter(s => s.classroomId === activeSession.classroomId);
    return classStudents.map(st => {
      let hadir = 0;
      let telat = 0;
      let izin = 0;
      let sakit = 0;
      let alfa = 0;
      for (const sess of classSessions) {
        const rec = sess.records?.find(r => r.studentId === st.id);
        if (!rec) continue;
        if (rec.status === 'HADIR') hadir += 1;
        else if (rec.status === 'TERLAMBAT') telat += 1;
        else if (rec.status === 'IZIN') izin += 1;
        else if (rec.status === 'SAKIT') sakit += 1;
        else if (rec.status === 'ALFA') alfa += 1;
      }
      const total = hadir + telat + izin + sakit + alfa;
      const pct = total > 0 ? Math.round(((hadir + telat) / total) * 100) : 0;
      return { student: st, hadir, telat, izin, sakit, alfa, total, pct };
    });
  }, [attendanceSessions, activeSession, classStudents]);

  return (
    <div className="max-w-5xl mx-auto space-y-3.5 sm:space-y-4 font-sans">
      {/* 1. PURPLE HERO BANNER — PRESENSI DIGITAL */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B60EC] via-[#7A79F6] to-[#AEA7FB] text-white shadow-[0_12px_28px_-12px_rgba(91,96,236,0.45)]">
        <div className="pointer-events-none absolute -top-10 -left-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute right-0 bottom-0 w-[142px] sm:w-[210px] opacity-85 sm:opacity-95">
          <AttendanceBannerArt className="w-full h-auto drop-shadow-md" />
        </div>
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#5B60EC]/95 via-[#6C6CF2]/70 to-transparent sm:via-[#6C6CF2]/40" />

        <div className="relative z-10 px-4 py-4 sm:px-6 sm:py-5">
          <div className="max-w-[230px] sm:max-w-md space-y-1">
            <h1 className="font-sans text-[20px] sm:text-2xl font-extrabold tracking-tight leading-tight text-white">
              Presensi Digital
            </h1>
            <p className="text-[11.5px] sm:text-[13px] text-white/90 leading-snug">
              Kelola kehadiran siswa dengan cepat, akurat, dan real-time.
            </p>
          </div>
        </div>
      </section>

      {/* 2. TEACHER / OPERATOR IDENTITY BAR */}
      <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 px-3.5 py-2.5 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.12)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full overflow-hidden bg-[#EEECFF] dark:bg-indigo-950/70 ring-2 ring-indigo-100 dark:ring-indigo-900/40 shrink-0">
            <TeacherAvatarArt className="w-full h-full" />
          </div>
          <div className="min-w-0 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-[13.5px] sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
              {userName || 'Guru & Petugas Presensi'}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#F1EFFF] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 text-[10.5px] font-bold whitespace-nowrap">
              {activeClassLabel}
            </span>
          </div>
        </div>
        {onOpenStudents && (
          <button
            type="button"
            onClick={onOpenStudents}
            className="inline-flex items-center gap-1 rounded-full border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-[#4F46E5] dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-800 shrink-0 cursor-pointer transition-colors"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Detail Kelas</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </section>

      {/* 3. SESSION SELECTOR BAR (PRESERVES COMBOBOX "Sesi presensi" FOR E2E) */}
      <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.12)] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <Calendar className="w-3.5 h-3.5 text-[#5B52EA]" />
            <span>Sesi presensi</span>
          </span>
          <button
            type="button"
            onClick={() => {
              setNewSessionClassId(activeSession?.classroomId || classrooms[0]?.id || '');
              setShowNewSessionForm(v => !v);
            }}
            className="inline-flex items-center justify-center gap-1 rounded-full bg-[#EFEFFE] dark:bg-indigo-950/70 hover:bg-[#E4E2FC] border border-indigo-200/80 dark:border-indigo-800 text-[#4F46E5] dark:text-indigo-300 px-2.5 py-1 text-[11px] font-bold shrink-0 cursor-pointer transition-colors"
          >
            <Plus className="w-3 h-3" />
            <span>Sesi Baru</span>
          </button>
        </div>

        {attendanceSessions.length > 0 ? (
          <select
            aria-label="Sesi presensi"
            value={activeSession?.id || ''}
            onChange={e => onSelectSession(e.target.value)}
            className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-[12.5px] font-bold text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-300 cursor-pointer"
          >
            {attendanceSessions.map(a => (
              <option key={a.id} value={a.id}>
                {formatDateId(a.date)} · {a.classroomName || 'Kelas'} · {a.sessionType?.includes('AFTERNOON') ? 'Siang' : 'Pagi'}
              </option>
            ))}
          </select>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 px-3 py-2 text-xs text-slate-500">
            Belum ada sesi presensi yang tersedia.
          </div>
        )}

        {/* Compact quick info pills row for selected session */}
        {activeSession && (
          <div className="grid grid-cols-3 gap-1.5 pt-0.5 text-[11px]">
            <div className="rounded-xl bg-[#F6F5FC] dark:bg-slate-900/70 px-2.5 py-1.5 min-w-0">
              <div className="text-[9.5px] font-semibold text-slate-500 dark:text-slate-400">Tanggal</div>
              <div className="font-bold text-slate-800 dark:text-slate-100 truncate">{formatDateId(activeSession.date)}</div>
            </div>
            <div className="rounded-xl bg-[#F6F5FC] dark:bg-slate-900/70 px-2.5 py-1.5 min-w-0">
              <div className="text-[9.5px] font-semibold text-slate-500 dark:text-slate-400">Kelas</div>
              <div className="font-bold text-slate-800 dark:text-slate-100 truncate">{activeClassLabel}</div>
            </div>
            <div className="rounded-xl bg-[#F6F5FC] dark:bg-slate-900/70 px-2.5 py-1.5 min-w-0">
              <div className="text-[9.5px] font-semibold text-slate-500 dark:text-slate-400">Sesi</div>
              <div className="font-bold text-slate-800 dark:text-slate-100 truncate">
                {activeSession.sessionType?.includes('AFTERNOON') ? 'Siang' : 'Pagi'}
              </div>
            </div>
          </div>
        )}

        {/* Inline New Session Form */}
        {showNewSessionForm && (
          <form
            onSubmit={handleCreateSession}
            className="rounded-2xl bg-[#F6F5FC] dark:bg-slate-900/80 border border-indigo-100 dark:border-slate-700 p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800 dark:text-white">
                Buka Sesi Presensi Hari Ini
              </span>
              <button
                type="button"
                onClick={() => setShowNewSessionForm(false)}
                aria-label="Tutup form sesi baru"
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                aria-label="Kelas sesi baru"
                value={newSessionClassId}
                onChange={e => setNewSessionClassId(e.target.value)}
                className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-white"
              >
                {classrooms.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name.startsWith('Kelas') ? c.name : `Kelas ${c.name}`}
                  </option>
                ))}
              </select>
              <select
                aria-label="Tipe sesi baru"
                value={newSessionType}
                onChange={e => setNewSessionType(e.target.value)}
                className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-semibold text-slate-800 dark:text-white"
              >
                <option value="DAILY_MORNING">Pagi (07:30 – 12:15)</option>
                <option value="DAILY_AFTERNOON">Siang (12:30 – 15:30)</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewSessionForm(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-200 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={creatingSession}
                className="rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] disabled:opacity-50 text-white px-3.5 py-1.5 text-xs font-bold cursor-pointer"
              >
                {creatingSession ? 'Membuka…' : 'Buka Sesi'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* 4. OFFLINE QUEUE WARNING BANNER (WHEN PENDING ITEMS EXIST) */}
      {offlineAttendance.length > 0 && (
        <section className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-100 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p role="status" className="text-xs sm:text-sm font-bold">
              {offlineAttendance.length} presensi belum tersinkron
            </p>
            <span className="text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-amber-200/70 dark:bg-amber-900/70">
              Antrean Offline
            </span>
          </div>
          <p className="text-[11px] leading-snug opacity-90">
            {vaultReady
              ? 'Arsip terenkripsi aktif. Konflik tidak menimpa catatan server.'
              : 'Hanya tersimpan di memori tab. Jangan tutup atau pindah sekolah sebelum sinkron.'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={syncingAttendance}
              onClick={() => void onSyncAttendance()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white px-3 py-1.5 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncingAttendance ? 'animate-spin' : ''}`} />
              <span>Sinkronkan</span>
            </button>
            {confirmClearOffline ? (
              <div className="flex items-center gap-2 text-xs">
                <span>Buang seluruh antrean?</span>
                <button
                  type="button"
                  disabled={syncingAttendance}
                  onClick={onClearOffline}
                  className="rounded-xl bg-rose-600 px-3 py-1.5 font-bold text-white cursor-pointer"
                >
                  Ya, buang
                </button>
                <button
                  type="button"
                  onClick={() => onSetConfirmClearOffline(false)}
                  className="rounded-xl border border-amber-300 bg-white dark:bg-slate-900 px-3 py-1.5 font-semibold cursor-pointer"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={syncingAttendance}
                onClick={() => onSetConfirmClearOffline(true)}
                className="rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-semibold cursor-pointer"
              >
                Buang antrean
              </button>
            )}
          </div>
        </section>
      )}

      {/* 5. ATTENDANCE PROGRESS RING & STATUS SUMMARY CARD */}
      {activeSession && (
        <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.14)]">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
            {/* Circular Ring + Counts */}
            <div className="md:col-span-7 flex items-center gap-4">
              <div className="relative w-[92px] h-[92px] shrink-0 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 92 92" aria-hidden="true">
                  <circle
                    cx="46"
                    cy="46"
                    r={radius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="8.5"
                    className="text-slate-100 dark:text-slate-800"
                  />
                  <circle
                    cx="46"
                    cy="46"
                    r={radius}
                    fill="none"
                    stroke="#22C55E"
                    strokeWidth="8.5"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[20px] font-extrabold text-slate-900 dark:text-white leading-none tabular-nums">
                    {attendancePct}%
                  </span>
                  <span className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5">
                    Hadir
                  </span>
                </div>
              </div>

              <div className="flex-1 min-w-0 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                    Hadir
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">{counts.HADIR}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                    <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                    Izin
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">{counts.IZIN}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                    <span className="w-2 h-2 rounded-full bg-sky-500 shrink-0" />
                    Sakit
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">{counts.SAKIT}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                    <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                    Alpa
                  </span>
                  <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">{counts.ALFA}</span>
                </div>
                {counts.TERLAMBAT > 0 && (
                  <div className="col-span-2 flex items-center justify-between gap-2 pt-0.5 border-t border-slate-100 dark:border-slate-800">
                    <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                      <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0" />
                      Terlambat
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">{counts.TERLAMBAT}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Session Status + Timestamp + Quick Edit CTA */}
            <div className="md:col-span-5 md:border-l md:border-slate-100 md:dark:border-slate-800 md:pl-4 pt-3 md:pt-0 border-t md:border-t-0 border-slate-100 dark:border-slate-800 flex items-center justify-between md:flex-col md:items-start gap-2">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <Bell className="w-3.5 h-3.5 text-[#5B52EA] shrink-0" />
                  <span>Status Presensi</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      isComplete
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : counts.RECORDED > 0
                          ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{statusLabel}</span>
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {counts.RECORDED}/{totalStudents} siswa
                  </span>
                </div>
                <div className="text-[10.5px] text-slate-400 dark:text-slate-500 tabular-nums">
                  Pembaruan: {formatTimestampWib(activeSession.lastUpdatedAt)}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSubTab('list');
                  listRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-[#FAF9FF] dark:bg-indigo-950/40 hover:bg-indigo-50 px-3 py-1.5 text-xs font-bold text-[#4F46E5] dark:text-indigo-300 shrink-0 cursor-pointer transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Ubah Presensi</span>
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 6. 3-TAB SEGMENTED CONTROL */}
      <div
        role="tablist"
        aria-label="Tampilan presensi"
        className="grid grid-cols-3 gap-1 rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-1 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.12)]"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'list'}
          onClick={() => setSubTab('list')}
          className={`min-h-[40px] rounded-xl px-2 py-2 text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            subTab === 'list'
              ? 'bg-gradient-to-r from-[#5B52EA] to-[#746CF5] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Users className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Siswa ({totalStudents})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'recap'}
          onClick={() => setSubTab('recap')}
          className={`min-h-[40px] rounded-xl px-2 py-2 text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            subTab === 'recap'
              ? 'bg-gradient-to-r from-[#5B52EA] to-[#746CF5] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Rekap</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'history'}
          onClick={() => setSubTab('history')}
          className={`min-h-[40px] rounded-xl px-2 py-2 text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
            subTab === 'history'
              ? 'bg-gradient-to-r from-[#5B52EA] to-[#746CF5] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <History className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Riwayat ({attendanceSessions.length})</span>
        </button>
      </div>

      {/* 7. TAB CONTENT */}
      <div ref={listRef}>
        {subTab === 'list' && activeSession && (
          <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.14)] space-y-3">
            {/* Search + Bulk Attendance Action */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Cari nama siswa atau NIS..."
                  aria-label="Cari nama siswa"
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={bulkBusy || classStudents.length === 0}
                  onClick={() => void handleBulkAction('UNMARKED_HADIR')}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-[#F5F4FF] dark:bg-indigo-950/50 hover:bg-indigo-100/80 px-3 py-2 text-xs font-bold text-[#4F46E5] dark:text-indigo-300 disabled:opacity-50 cursor-pointer transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{bulkBusy ? 'Menyimpan…' : 'Presensi Massal: Hadir'}</span>
                </button>
              </div>
            </div>

            {/* Student Roster Rows */}
            {filteredStudents.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredStudents.map((student, index) => {
                  const rec = statusByStudentId[student.id];
                  const activeCode = rec?.status || '';
                  const isSaving = pendingStudentId === student.id;

                  return (
                    <div
                      key={student.id}
                      data-record-id={student.id}
                      className="py-3 first:pt-1 last:pb-1 flex flex-col md:flex-row md:items-center justify-between gap-2.5"
                    >
                      {/* Student identity */}
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 text-[11px] font-bold text-slate-400 tabular-nums shrink-0">
                          {index + 1}.
                        </span>
                        <div className="w-9 h-9 rounded-full overflow-hidden bg-[#EEECFF] dark:bg-indigo-950/70 shrink-0 ring-2 ring-indigo-50 dark:ring-indigo-900/40">
                          <StudentCharacterAvatar
                            name={student.fullName}
                            gender={student.gender}
                            className="w-full h-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-bold text-slate-900 dark:text-white truncate">
                            {student.fullName}
                          </div>
                          <div className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums flex items-center gap-1.5">
                            <span>NIS: {student.nis}</span>
                            {rec?.offline && (
                              <span className="text-amber-600 dark:text-amber-400 font-semibold">· Antrean offline</span>
                            )}
                            {isSaving && (
                              <span className="text-indigo-600 dark:text-indigo-300 font-semibold">· Menyimpan…</span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* 5 Compact Touch-Friendly Status Buttons */}
                      <div className="grid grid-cols-5 gap-1 md:flex md:items-center md:gap-1.5">
                        {STATUS_META.map(st => {
                          const Icon = st.icon;
                          const isSelected = activeCode === st.code;
                          return (
                            <button
                              key={st.code}
                              type="button"
                              aria-pressed={isSelected}
                              disabled={isSaving || bulkBusy}
                              onClick={() => void handleMarkSingle(student.id, st.code)}
                              className={`min-h-[38px] md:min-w-[74px] rounded-xl border px-1.5 md:px-2.5 py-1.5 text-[10.5px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-all cursor-pointer disabled:opacity-60 ${
                                isSelected ? st.activeCls : st.idleCls
                              }`}
                            >
                              <Icon
                                className={`w-3 h-3 shrink-0 ${
                                  isSelected ? st.iconActiveCls : 'text-slate-400 dark:text-slate-500'
                                }`}
                              />
                              <span className="truncate">{st.short}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
                {classStudents.length === 0
                  ? 'Belum ada siswa terdaftar di kelas ini.'
                  : `Tidak ada siswa yang cocok dengan "${search}".`}
              </div>
            )}
          </section>
        )}

        {subTab === 'recap' && (
          <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.14)] space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white">
                  Rekap Kehadiran {activeClassLabel}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Ringkasan akumulasi kehadiran siswa dari seluruh sesi yang tersimpan.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white px-3 py-2 text-xs font-bold shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            </div>

            {recapRows.length > 0 ? (
              <div className="space-y-2">
                {recapRows.map(row => (
                  <div
                    key={row.student.id}
                    className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-[#FAF9FE] dark:bg-slate-900/50 p-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {row.student.fullName}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Hadir: {row.hadir}</span>
                        {row.telat > 0 && <span className="text-orange-600 font-semibold">Telat: {row.telat}</span>}
                        <span>Izin: {row.izin}</span>
                        <span>Sakit: {row.sakit}</span>
                        <span className={row.alfa > 0 ? 'text-rose-600 font-semibold' : ''}>Alpa: {row.alfa}</span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="text-sm font-extrabold text-[#4F46E5] dark:text-indigo-300 tabular-nums">
                        {row.pct}%
                      </div>
                      <div className="text-[10px] text-slate-400 tabular-nums">{row.total} sesi</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">Belum ada rekap kehadiran tersedia.</p>
            )}
          </section>
        )}

        {subTab === 'history' && (
          <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.14)] space-y-2.5">
            <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white">
              Riwayat Sesi Presensi
            </h2>
            {attendanceSessions.length > 0 ? (
              <div className="space-y-2">
                {attendanceSessions.map(sess => {
                  const isCurrent = sess.id === activeSession?.id;
                  const h = (sess.counts?.HADIR || 0) + (sess.counts?.TERLAMBAT || 0);
                  const pct = sess.totalRecords > 0 ? Math.round((h / sess.totalRecords) * 100) : 0;
                  return (
                    <button
                      key={sess.id}
                      type="button"
                      onClick={() => {
                        onSelectSession(sess.id);
                        setSubTab('list');
                      }}
                      className={`w-full rounded-2xl border p-3 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                        isCurrent
                          ? 'bg-[#F5F4FF] dark:bg-indigo-950/40 border-[#5B52EA]/60'
                          : 'bg-[#FAF9FE] dark:bg-slate-900/50 border-slate-100 dark:border-slate-800 hover:border-indigo-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {sess.classroomName || 'Kelas'} · {formatDateId(sess.date)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {formatSessionType(sess.sessionType)} · {sess.totalRecords} tercatat
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold tabular-nums">
                          {pct}% Hadir
                        </span>
                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-4 text-center">Belum ada riwayat sesi presensi.</p>
            )}
          </section>
        )}
      </div>

      {/* 8. 4 QUICK BOTTOM ACTIONS BAR (2x2 ON MOBILE, 4-COL ON DESKTOP) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <button
          type="button"
          onClick={openNoteDialog}
          className="min-h-[44px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 hover:border-indigo-300 px-3 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer transition-colors"
        >
          <FileText className="w-4 h-4 text-[#5B52EA] shrink-0" />
          <span className="truncate">Catatan Kelas</span>
        </button>

        <button
          type="button"
          onClick={() => {
            const absent = counts.IZIN + counts.SAKIT + counts.ALFA;
            notify(
              absent > 0
                ? `Ringkasan notifikasi siap: ${counts.HADIR} hadir, ${absent} izin/sakit/alpa.`
                : `Seluruh ${counts.HADIR} siswa tercatat hadir hari ini.`
            );
            if (onOpenAnnouncements) onOpenAnnouncements();
          }}
          className="min-h-[44px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 hover:border-indigo-300 px-3 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer transition-colors"
        >
          <Send className="w-4 h-4 text-[#5B52EA] shrink-0" />
          <span className="truncate">Kirim Notifikasi</span>
        </button>

        <button
          type="button"
          onClick={handleExportCsv}
          className="min-h-[44px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 hover:border-indigo-300 px-3 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer transition-colors"
        >
          <Download className="w-4 h-4 text-[#5B52EA] shrink-0" />
          <span className="truncate">Unduh Laporan</span>
        </button>

        <button
          type="button"
          onClick={() => archiveRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
          className="min-h-[44px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 hover:border-indigo-300 px-3 py-2.5 flex items-center justify-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200 shadow-2xs cursor-pointer transition-colors"
        >
          <Settings className="w-4 h-4 text-[#5B52EA] shrink-0" />
          <span className="truncate">Pengaturan</span>
        </button>
      </section>

      {/* 9. ENCRYPTED OFFLINE ARCHIVE CARD (PRESERVES ALL E2E SELECTORS & TEXT) */}
      {hasOfflineModule && (
        <div
          ref={archiveRef}
          className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.12)] space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#EEECFF] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0">
                {vaultReady ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
              </div>
              <div>
                <p className="font-sans font-extrabold text-sm text-slate-900 dark:text-white">
                  Arsip presensi offline terenkripsi
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Opsional pada perangkat pribadi. Gunakan frasa sandi khusus minimal 16 karakter, bukan sandi akun.
                </p>
              </div>
            </div>
          </div>

          {!vaultReady && (
            <form
              className="flex flex-col sm:flex-row sm:items-end gap-2 pt-1"
              onSubmit={e => {
                e.preventDefault();
                const f = e.currentTarget;
                const pass = String(new FormData(f).get('phrase'));
                f.reset();
                void onUnlockOffline(pass);
              }}
            >
              <label className="flex-1 min-w-0 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                Frasa sandi arsip
                <input
                  name="phrase"
                  type="password"
                  autoComplete="off"
                  minLength={16}
                  maxLength={256}
                  required
                  placeholder="Minimal 16 karakter frasa sandi..."
                  className="mt-1 block w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </label>
              <button
                type="submit"
                disabled={vaultBusy}
                className="rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] disabled:opacity-50 text-white px-4 py-2 text-xs font-bold shrink-0 cursor-pointer transition-colors"
              >
                Aktifkan / pulihkan arsip
              </button>
            </form>
          )}

          {vaultReady && (
            <p className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-900 px-3 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
              Arsip aktif; antrean disimpan terenkripsi di perangkat ini.
            </p>
          )}

          {vaultError && (
            <p role="alert" className="rounded-xl bg-rose-50 dark:bg-rose-950/50 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {vaultError}
            </p>
          )}
        </div>
      )}

      {/* CLASS NOTE MODAL */}
      {showNoteModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Catatan kelas"
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-3"
          onClick={() => setShowNoteModal(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100 dark:border-slate-800 p-4 shadow-2xl space-y-3"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#5B52EA]" />
                <h3 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">
                  Catatan Kelas · {activeClassLabel}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowNoteModal(false)}
                aria-label="Tutup catatan kelas"
                className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={4}
              value={classNote}
              onChange={e => setClassNote(e.target.value)}
              placeholder="Catat kondisi kelas, siswa yang izin pulang lebih awal, atau catatan wali kelas hari ini..."
              className="w-full rounded-2xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 p-3 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-300"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNoteModal(false)}
                className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={saveClassNote}
                className="rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white px-4 py-2 text-xs font-bold cursor-pointer"
              >
                Simpan Catatan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

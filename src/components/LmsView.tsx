import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Download,
  FilePlus2,
  FileText,
  FolderOpen,
  Gamepad2,
  GraduationCap,
  Home,
  Layers,
  MonitorCheck,
  Paperclip,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UploadCloud,
  User,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { downloadCsv } from './AcademicWorkspace.tsx';
import {
  EdumoraAiBotArt,
  LmsBannerArt,
  StudentCharacterAvatar,
  TeacherAvatarArt,
} from './ParentIllustrations.tsx';
import { LearningInnovationSection } from './DomainModulesPanel.tsx';

export interface LmsCourseModuleItem {
  id: string;
  subjectId: string;
  classroomId: string;
  subjectName?: string;
  classroomName?: string;
  title: string;
  description: string;
  content: string;
  createdAt: string;
}

export interface LmsSubmissionItem {
  id: string;
  studentId: string;
  studentName: string;
  nis: string;
  content: string;
  submittedAt: string;
  score?: number;
  feedback?: string;
  status: string;
}

export interface LmsAssignmentItem {
  id: string;
  classroomId: string;
  subjectId: string;
  subjectName?: string;
  classroomName?: string;
  title: string;
  instructions: string;
  dueDate: string;
  maxScore: number;
  createdAt?: string;
  submissionsCount?: number;
  totalClassStudents?: number;
  gradedCount?: number;
  averageScore?: number | null;
  submissions?: LmsSubmissionItem[];
}

interface LmsClassroomSummary {
  id: string;
  name: string;
  gradeLevel?: number;
  studentsCount: number;
  modulesCount: number;
  assignmentsCount: number;
  quizzesCount: number;
  students: Array<{ id: string; nis: string; fullName: string; gender?: string }>;
}

interface LmsQuizItem {
  id: string;
  classroomId: string;
  classroomName: string;
  subjectId: string;
  subjectName: string;
  title: string;
  token?: string;
  durationMinutes: number;
  questionsCount: number;
  attemptsCount: number;
  averageScore: number | null;
  isActive: boolean;
  createdAt: string;
}

interface LmsQuestionItem {
  id: string;
  subjectId: string;
  subjectName: string;
  type: string;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  scoreWeight: number;
}

interface LmsStudentProgress {
  studentId: string;
  nis: string;
  fullName: string;
  gender?: string;
  classroomId: string;
  classroomName: string;
  averageScore: number | null;
  submissionsDone: number;
  quizzesDone: number;
  status: 'PENGAYAAN' | 'TUNTAS' | 'PROSES' | 'REMEDIAL';
}

interface LmsActivityItem {
  id: string;
  kind: 'MODULE' | 'ASSIGNMENT' | 'QUIZ' | 'SUBMISSION';
  title: string;
  subtitle: string;
  classroomName: string;
  timestamp: string;
}

interface LmsOverviewPayload {
  classrooms: LmsClassroomSummary[];
  quizzes: LmsQuizItem[];
  questions: LmsQuestionItem[];
  progress: {
    averageMasteryPct: number;
    masteredCount: number;
    inProgressCount: number;
    needsSupportCount: number;
    totalStudents: number;
    students: LmsStudentProgress[];
  };
  recentActivities: LmsActivityItem[];
}

interface LmsViewProps {
  token: string;
  schoolId: string;
  role: string;
  roleLabel: string;
  userName?: string;
  courseModules: LmsCourseModuleItem[];
  assignments: LmsAssignmentItem[];
  classrooms: Array<{ id: string; name: string }>;
  subjects: Array<{ id: string; name: string; code?: string }>;
  canManage: boolean;
  canDeleteModules: boolean;
  canOpenCbt: boolean;
  canOpenAi: boolean;
  onRefreshSchoolData: () => void;
  onOpenCbt: () => void;
  onOpenAi: (prompt?: string) => void;
  onOpenProfile?: () => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

type LmsTab = 'home' | 'classes' | 'materials' | 'assignments' | 'quizzes' | 'bank';
type ModalKind =
  | null
  | 'create_material'
  | 'create_assignment'
  | 'create_quiz'
  | 'upload_file'
  | 'create_question'
  | 'rekap'
  | 'remedial';

function formatDateShort(raw?: string): string {
  if (!raw) return '—';
  const d = new Date(raw.length === 10 ? raw + 'T00:00:00+07:00' : raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

function formatRelativeWib(raw?: string): string {
  if (!raw) return 'Baru saja';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

function dueBadgeInfo(dueDate?: string): { label: string; cls: string } {
  if (!dueDate) {
    return {
      label: 'Aktif',
      cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    };
  }
  const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  if (dueDate < todayStr) {
    return {
      label: 'Tenggat Lewat',
      cls: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
    };
  }
  if (dueDate === todayStr) {
    return {
      label: 'Hari Ini',
      cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    };
  }
  return {
    label: 'Aktif',
    cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
  };
}

export default function LmsView({
  token,
  schoolId,
  role,
  roleLabel,
  userName,
  courseModules,
  assignments,
  classrooms,
  subjects,
  canManage,
  canDeleteModules,
  canOpenCbt,
  canOpenAi,
  onRefreshSchoolData,
  onOpenCbt,
  onOpenAi,
  onOpenProfile,
  notify,
}: LmsViewProps) {
  const isStudent = role === 'STUDENT';
  const [activeTab, setActiveTab] = useState<LmsTab>('home');
  const [overview, setOverview] = useState<LmsOverviewPayload | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // Filters & expandable states
  const [selectedClassFilter, setSelectedClassFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(null);
  const [expandedAssignmentId, setExpandedAssignmentId] = useState<string | null>(null);
  const [onlyFilesFilter, setOnlyFilesFilter] = useState(false);

  // AI prompt bar
  const [aiQuestion, setAiQuestion] = useState('');

  // Modal state
  const [modal, setModal] = useState<ModalKind>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const defaultClassId = classrooms[0]?.id || overview?.classrooms[0]?.id || '';
  const defaultSubjectId = subjects[0]?.id || '';

  const [matTitle, setMatTitle] = useState('');
  const [matDesc, setMatDesc] = useState('');
  const [matContent, setMatContent] = useState('');
  const [matClassId, setMatClassId] = useState('');
  const [matSubjectId, setMatSubjectId] = useState('');

  const [asgTitle, setAsgTitle] = useState('');
  const [asgInstructions, setAsgInstructions] = useState('');
  const [asgDueDate, setAsgDueDate] = useState(() =>
    new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(
      new Date(Date.now() + 3 * 24 * 3600 * 1000)
    )
  );
  const [asgMaxScore, setAsgMaxScore] = useState('100');
  const [asgClassId, setAsgClassId] = useState('');
  const [asgSubjectId, setAsgSubjectId] = useState('');

  const [quizTitle, setQuizTitle] = useState('');
  const [quizDuration, setQuizDuration] = useState('30');
  const [quizToken, setQuizToken] = useState('');
  const [quizClassId, setQuizClassId] = useState('');
  const [quizSubjectId, setQuizSubjectId] = useState('');

  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadFileMeta, setUploadFileMeta] = useState('');
  const [uploadNotes, setUploadNotes] = useState('');
  const [uploadClassId, setUploadClassId] = useState('');
  const [uploadSubjectId, setUploadSubjectId] = useState('');

  const [qSubjectId, setQSubjectId] = useState('');
  const [qPrompt, setQPrompt] = useState('');
  const [qOptA, setQOptA] = useState('');
  const [qOptB, setQOptB] = useState('');
  const [qOptC, setQOptC] = useState('');
  const [qOptD, setQOptD] = useState('');
  const [qCorrectIdx, setQCorrectIdx] = useState('0');
  const [qWeight, setQWeight] = useState('25');

  // Inline grading state per (assignmentId:studentId)
  const [gradeDrafts, setGradeDrafts] = useState<Record<string, { score: string; feedback: string }>>({});
  const [gradingKey, setGradingKey] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    if (!token || !schoolId) return;
    setLoadingOverview(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/lms/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const json = await res.json();
        setOverview(json.data || null);
      }
    } catch {
      // Non-fatal; fallback to props already loaded by App
    } finally {
      setLoadingOverview(false);
    }
  }, [token, schoolId]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview, courseModules.length, assignments.length]);

  const effectiveClassrooms = useMemo(() => {
    if (overview?.classrooms?.length) return overview.classrooms;
    return classrooms.map(c => ({
      id: c.id,
      name: c.name,
      studentsCount: 0,
      modulesCount: courseModules.filter(m => m.classroomId === c.id).length,
      assignmentsCount: assignments.filter(a => a.classroomId === c.id).length,
      quizzesCount: 0,
      students: [],
    }));
  }, [overview, classrooms, courseModules, assignments]);

  const primaryClassName = effectiveClassrooms[0]?.name
    ? effectiveClassrooms[0].name.startsWith('Kelas')
      ? effectiveClassrooms[0].name
      : `Kelas ${effectiveClassrooms[0].name}`
    : roleLabel;

  const quizzes = overview?.quizzes || [];
  const questions = overview?.questions || [];
  const progress = overview?.progress || {
    averageMasteryPct: 0,
    masteredCount: 0,
    inProgressCount: 0,
    needsSupportCount: 0,
    totalStudents: 0,
    students: [],
  };

  const filteredModules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return courseModules.filter(m => {
      if (selectedClassFilter && m.classroomId !== selectedClassFilter) return false;
      if (onlyFilesFilter && !m.content.includes('[Berkas Terlampir:') && !m.description.toLowerCase().includes('berkas')) {
        return false;
      }
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        (m.subjectName || '').toLowerCase().includes(q) ||
        (m.description || '').toLowerCase().includes(q)
      );
    });
  }, [courseModules, selectedClassFilter, onlyFilesFilter, searchQuery]);

  const filteredAssignments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assignments.filter(a => {
      if (selectedClassFilter && a.classroomId !== selectedClassFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        (a.subjectName || '').toLowerCase().includes(q) ||
        (a.instructions || '').toLowerCase().includes(q)
      );
    });
  }, [assignments, selectedClassFilter, searchQuery]);

  const filteredQuizzes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return quizzes.filter(qz => {
      if (selectedClassFilter && qz.classroomId !== selectedClassFilter) return false;
      if (!q) return true;
      return (
        qz.title.toLowerCase().includes(q) ||
        qz.subjectName.toLowerCase().includes(q) ||
        qz.classroomName.toLowerCase().includes(q)
      );
    });
  }, [quizzes, selectedClassFilter, searchQuery]);

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return questions.filter(item => {
      if (!q) return true;
      return (
        item.prompt.toLowerCase().includes(q) ||
        item.subjectName.toLowerCase().includes(q) ||
        item.options.some(o => o.toLowerCase().includes(q))
      );
    });
  }, [questions, searchQuery]);

  const openModalWithDefaults = (kind: ModalKind, preset?: { title?: string; instructions?: string }) => {
    const cid = selectedClassFilter || defaultClassId;
    const sid = defaultSubjectId;
    if (kind === 'create_material') {
      setMatClassId(cid);
      setMatSubjectId(sid);
      setMatTitle(preset?.title || '');
      setMatDesc('');
      setMatContent(preset?.instructions || '');
    } else if (kind === 'create_assignment') {
      setAsgClassId(cid);
      setAsgSubjectId(sid);
      setAsgTitle(preset?.title || '');
      setAsgInstructions(preset?.instructions || '');
      setAsgMaxScore('100');
    } else if (kind === 'create_quiz') {
      setQuizClassId(cid);
      setQuizSubjectId(sid);
      setQuizTitle(preset?.title || '');
      setQuizDuration('30');
      setQuizToken('');
    } else if (kind === 'upload_file') {
      setUploadClassId(cid);
      setUploadSubjectId(sid);
      setUploadTitle('');
      setUploadFileName('');
      setUploadFileMeta('');
      setUploadNotes('');
    } else if (kind === 'create_question') {
      setQSubjectId(sid);
      setQPrompt('');
      setQOptA('');
      setQOptB('');
      setQOptC('');
      setQOptD('');
      setQCorrectIdx('0');
      setQWeight('25');
    }
    setModal(kind);
  };

  // --- API MUTATIONS ---
  const handleCreateMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matTitle.trim() || !matClassId || !matSubjectId) {
      notify('Judul, kelas, dan mata pelajaran wajib diisi.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/lms/modules`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classroomId: matClassId,
          subjectId: matSubjectId,
          title: matTitle.trim(),
          description: matDesc.trim(),
          content: matContent.trim(),
        }),
      });
      if (res.ok) {
        notify('Materi pembelajaran berhasil dipublikasikan.');
        setModal(null);
        setActiveTab('materials');
        onRefreshSchoolData();
        void loadOverview();
      } else {
        const err = await res.json().catch(() => ({}));
        notify(err?.error?.message || 'Gagal menyimpan materi.', 'error');
      }
    } catch {
      notify('Koneksi terputus saat menyimpan materi.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadFileAsMaterial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim() || !uploadClassId || !uploadSubjectId) {
      notify('Judul berkas, kelas, dan mata pelajaran wajib diisi.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const fileLabel = uploadFileName || 'Dokumen-Pembelajaran.pdf';
      const contentBody = `[Berkas Terlampir: ${fileLabel}${uploadFileMeta ? ` · ${uploadFileMeta}` : ''}]\n\n${
        uploadNotes.trim() || 'Berkas bahan ajar siap diunduh dan dipelajari oleh siswa di kelas.'
      }`;
      const res = await fetch(`/api/v1/schools/${schoolId}/lms/modules`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classroomId: uploadClassId,
          subjectId: uploadSubjectId,
          title: uploadTitle.trim(),
          description: `Berkas sumber belajar: ${fileLabel}`,
          content: contentBody,
        }),
      });
      if (res.ok) {
        notify('Berkas bahan ajar berhasil diunggah ke Materi.');
        setModal(null);
        setOnlyFilesFilter(false);
        setActiveTab('materials');
        onRefreshSchoolData();
        void loadOverview();
      } else {
        const err = await res.json().catch(() => ({}));
        notify(err?.error?.message || 'Gagal mengunggah berkas.', 'error');
      }
    } catch {
      notify('Koneksi terputus saat mengunggah berkas.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteModule = async (modId: string) => {
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/lms/modules/${modId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify('Materi berhasil dihapus.');
        onRefreshSchoolData();
        void loadOverview();
      } else {
        const err = await res.json().catch(() => ({}));
        notify(err?.error?.message || 'Tidak memiliki izin menghapus materi.', 'error');
      }
    } catch {
      notify('Gagal menghapus materi.', 'error');
    }
  };

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim() || !asgClassId || !asgSubjectId) {
      notify('Judul tugas, kelas, dan mata pelajaran wajib diisi.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/lms/assignments`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classroomId: asgClassId,
          subjectId: asgSubjectId,
          title: asgTitle.trim(),
          instructions: asgInstructions.trim(),
          dueDate: asgDueDate,
          maxScore: Number(asgMaxScore) || 100,
        }),
      });
      if (res.ok) {
        notify('Tugas baru berhasil diterbitkan ke kelas.');
        setModal(null);
        setActiveTab('assignments');
        onRefreshSchoolData();
        void loadOverview();
      } else {
        const err = await res.json().catch(() => ({}));
        notify(err?.error?.message || 'Gagal membuat tugas.', 'error');
      }
    } catch {
      notify('Koneksi terputus saat membuat tugas.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGradeSubmission = async (assignmentId: string, studentId: string) => {
    const key = `${assignmentId}:${studentId}`;
    const draft = gradeDrafts[key];
    const numeric = Number(draft?.score);
    if (!draft || draft.score === '' || !Number.isFinite(numeric)) {
      notify('Masukkan angka nilai terlebih dahulu.', 'error');
      return;
    }
    setGradingKey(key);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/lms/assignments/${assignmentId}/grade`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentId,
          score: numeric,
          feedback: draft.feedback || '',
        }),
      });
      if (res.ok) {
        notify('Nilai dan umpan balik siswa tersimpan.');
        onRefreshSchoolData();
        void loadOverview();
      } else {
        const err = await res.json().catch(() => ({}));
        notify(err?.error?.message || 'Gagal menyimpan nilai.', 'error');
      }
    } catch {
      notify('Gagal menghubungi server.', 'error');
    } finally {
      setGradingKey(null);
    }
  };

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizTitle.trim() || !quizClassId || !quizSubjectId) {
      notify('Judul kuis, kelas, dan mata pelajaran wajib diisi.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/lms/quizzes`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          classroomId: quizClassId,
          subjectId: quizSubjectId,
          title: quizTitle.trim(),
          durationMinutes: Number(quizDuration) || 30,
          token: quizToken.trim() || undefined,
        }),
      });
      if (res.ok) {
        notify('Kuis baru berhasil dibuat dan terhubung ke Ujian Online CBT.');
        setModal(null);
        setActiveTab('quizzes');
        onRefreshSchoolData();
        void loadOverview();
      } else {
        const err = await res.json().catch(() => ({}));
        notify(err?.error?.message || 'Gagal membuat kuis.', 'error');
      }
    } catch {
      notify('Koneksi terputus saat membuat kuis.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const opts = [qOptA, qOptB, qOptC, qOptD].map(s => s.trim()).filter(Boolean);
    if (!qSubjectId || !qPrompt.trim() || opts.length < 2) {
      notify('Mata pelajaran, pertanyaan, dan minimal 2 pilihan jawaban wajib diisi.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/lms/questions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjectId: qSubjectId,
          prompt: qPrompt.trim(),
          options: opts,
          correctOptionIndex: Math.min(Number(qCorrectIdx) || 0, opts.length - 1),
          scoreWeight: Number(qWeight) || 25,
        }),
      });
      if (res.ok) {
        notify('Soal berhasil ditambahkan ke Bank Soal.');
        setModal(null);
        setActiveTab('bank');
        void loadOverview();
      } else {
        const err = await res.json().catch(() => ({}));
        notify(err?.error?.message || 'Gagal menyimpan soal.', 'error');
      }
    } catch {
      notify('Koneksi terputus saat menambah soal.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadRekapCsv = () => {
    const rows = progress.students.map((st, idx) => [
      String(idx + 1),
      st.nis || '—',
      st.fullName,
      st.classroomName,
      st.averageScore !== null ? String(st.averageScore) : 'Belum ada',
      String(st.submissionsDone),
      String(st.quizzesDone),
      st.status,
    ]);
    downloadCsv(`rekap-lms-${schoolId}.csv`, [
      ['No', 'NIS', 'Nama Siswa', 'Kelas', 'Rata-rata', 'Tugas Selesai', 'Kuis Selesai', 'Kategori'],
      ...rows,
    ]);
    notify('Rekap pembelajaran CSV berhasil diunduh.');
  };

  // Ring stroke geometry
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset =
    ringCircumference * (1 - Math.max(0, Math.min(100, progress.averageMasteryPct)) / 100);

  const tabs: Array<{ id: LmsTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'home', label: 'Beranda', icon: Home },
    { id: 'classes', label: 'Kelas Saya', icon: Layers },
    { id: 'materials', label: 'Materi', icon: BookOpen },
    { id: 'assignments', label: 'Tugas', icon: ClipboardCheck },
    { id: 'quizzes', label: 'Kuis', icon: Gamepad2 },
    ...(canManage ? [{ id: 'bank' as LmsTab, label: 'Bank Soal', icon: Layers }] : []),
  ];

  const upcomingItems = useMemo(() => {
    const list: Array<{
      id: string;
      kind: 'ASSIGNMENT' | 'QUIZ';
      title: string;
      classroomName: string;
      meta: string;
      badge: { label: string; cls: string };
    }> = [];
    for (const a of assignments.slice(0, 3)) {
      list.push({
        id: a.id,
        kind: 'ASSIGNMENT',
        title: a.title,
        classroomName: a.classroomName || 'Kelas',
        meta: `Dikumpul: ${formatDateShort(a.dueDate)} · ${a.submissionsCount ?? 0}/${a.totalClassStudents ?? 0}`,
        badge: dueBadgeInfo(a.dueDate),
      });
    }
    for (const q of quizzes.slice(0, 2)) {
      list.push({
        id: q.id,
        kind: 'QUIZ',
        title: q.title,
        classroomName: q.classroomName,
        meta: `${q.questionsCount} soal · ${q.durationMinutes} menit`,
        badge: q.isActive
          ? {
              label: 'Aktif',
              cls: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
            }
          : {
              label: 'Terjadwal',
              cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
            },
      });
    }
    return list.slice(0, 4);
  }, [assignments, quizzes]);

  const remedialStudents = progress.students.filter(s => s.status === 'REMEDIAL');
  const enrichmentStudents = progress.students.filter(s => s.status === 'PENGAYAAN');

  return (
    <div className="max-w-6xl mx-auto space-y-3.5 pb-4">
      {/* 1. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B52EA] via-[#6E63F0] to-[#8C7FF8] text-white px-4 py-4 sm:px-6 sm:py-5 shadow-[0_12px_28px_-14px_rgba(79,70,229,0.55)]">
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="min-w-0 max-w-[62%] sm:max-w-[65%]">
            <h1 className="font-sans text-[22px] sm:text-[26px] font-extrabold tracking-tight leading-tight">
              LMS E-Learning
            </h1>
            <p className="text-[12px] sm:text-sm text-indigo-100/95 leading-snug mt-1">
              {isStudent
                ? 'Akses materi pelajaran, tugas kelas, dan latihan kuis digital.'
                : 'Kelola materi, tugas, kuis, dan pembelajaran digital di kelas Anda.'}
            </p>
          </div>
          <div className="shrink-0 -mr-2 -my-2">
            <LmsBannerArt className="w-[138px] h-[86px] sm:w-[190px] sm:h-[118px]" />
          </div>
        </div>
      </section>

      {/* 2. COMPACT PROFILE BAR */}
      <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 px-3.5 py-2.5 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.12)] flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#ECEBFF] dark:bg-indigo-950/70 flex items-center justify-center overflow-hidden shrink-0 ring-2 ring-indigo-100 dark:ring-indigo-900">
            {isStudent ? (
              <StudentCharacterAvatar name={userName || 'Siswa'} className="w-10 h-10" />
            ) : (
              <TeacherAvatarArt className="w-10 h-10" />
            )}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-[14px] text-slate-900 dark:text-white truncate leading-tight">
              {userName || 'Guru Kelas'}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 text-[11px] font-semibold text-[#5B52EA] dark:text-indigo-300 truncate">
              <span>{roleLabel}</span>
              {primaryClassName && primaryClassName !== roleLabel && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{primaryClassName}</span>
                </>
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => (onOpenProfile ? onOpenProfile() : setActiveTab('classes'))}
          className="inline-flex items-center gap-1 rounded-full bg-[#F4F3FF] dark:bg-slate-800 hover:bg-[#EAE8FF] border border-indigo-100 dark:border-slate-700 px-3 py-1.5 text-[11.5px] font-bold text-[#4F46E5] dark:text-indigo-300 shrink-0 cursor-pointer transition-colors"
        >
          <User className="w-3.5 h-3.5" />
          <span>{onOpenProfile ? 'Lihat Profil' : 'Kelas'}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* 3. SEGMENTED 6-TAB NAVIGATION BAR (CLEANLY CONTAINED, ZERO PAGE OVERFLOW) */}
      <div
        role="tablist"
        aria-label="Navigasi LMS"
        className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-1.5 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.12)] overflow-x-auto"
      >
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 min-w-0">
          {tabs.map(t => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(t.id);
                  if (t.id !== 'materials') setOnlyFilesFilter(false);
                }}
                className={`min-h-[44px] flex flex-col sm:flex-row items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#5B52EA] to-[#7467F2] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F4FD] dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================ */}
      {/* TAB: BERANDA LMS (DASHBOARD OVERVIEW)                             */}
      {/* ================================================================ */}
      {activeTab === 'home' && (
        <div className="space-y-3.5">
          {/* 4 KPI SUMMARY CARDS (MAX 2 COLUMNS ON MOBILE) */}
          <section className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('classes')}
              className="text-left rounded-2xl bg-gradient-to-br from-[#F4F3FF] to-white dark:from-indigo-950/50 dark:to-[#141c28] border border-indigo-100/90 dark:border-slate-800 p-3.5 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.14)] hover:border-indigo-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-700 dark:text-slate-200">
                <Users className="w-4 h-4 text-[#5B52EA]" />
                <span>Kelas Aktif</span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {effectiveClassrooms.length}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {isStudent ? 'Kelas terdaftar' : 'Kelas yang dikelola'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('materials')}
              className="text-left rounded-2xl bg-gradient-to-br from-[#EFF6FF] to-white dark:from-blue-950/40 dark:to-[#141c28] border border-blue-100/90 dark:border-slate-800 p-3.5 shadow-[0_4px_14px_-8px_rgba(59,130,246,0.12)] hover:border-blue-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-700 dark:text-slate-200">
                <BookOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Materi</span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {courseModules.length}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                Total materi ajar
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('assignments')}
              className="text-left rounded-2xl bg-gradient-to-br from-[#FFFBEB] to-white dark:from-amber-950/40 dark:to-[#141c28] border border-amber-100/90 dark:border-slate-800 p-3.5 shadow-[0_4px_14px_-8px_rgba(245,158,11,0.12)] hover:border-amber-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-700 dark:text-slate-200">
                <ClipboardCheck className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span>Tugas</span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {assignments.length}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                Tugas aktif
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('quizzes')}
              className="text-left rounded-2xl bg-gradient-to-br from-[#ECFDF5] to-white dark:from-emerald-950/40 dark:to-[#141c28] border border-emerald-100/90 dark:border-slate-800 p-3.5 shadow-[0_4px_14px_-8px_rgba(16,185,129,0.12)] hover:border-emerald-300 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-700 dark:text-slate-200">
                <Gamepad2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>Kuis</span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {quizzes.length}
                </span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                Kuis &amp; CBT aktif
              </div>
            </button>
          </section>

          {/* ROW 2: KELAS SAYA + AKSI CEPAT */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Kelas Saya */}
            <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.1)] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-[#5B52EA]" />
                  <h2 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">Kelas Saya</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('classes')}
                  className="inline-flex items-center gap-0.5 text-xs font-bold text-[#5B52EA] dark:text-indigo-300 hover:underline cursor-pointer"
                >
                  <span>Lihat Semua</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2">
                {effectiveClassrooms.slice(0, 2).map(cls => (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() => {
                      setSelectedClassFilter(cls.id);
                      setActiveTab('materials');
                    }}
                    className="w-full text-left rounded-xl bg-[#F7F6FE] dark:bg-slate-900/70 hover:bg-[#EFEEFD] border border-indigo-100/70 dark:border-slate-700/80 px-3 py-2.5 flex items-center justify-between gap-2.5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-indigo-100 dark:border-slate-700 flex items-center justify-center shrink-0">
                        <Users className="w-5 h-5 text-[#5B52EA]" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-slate-900 dark:text-white truncate">
                          {cls.name.startsWith('Kelas') ? cls.name : `Kelas ${cls.name}`}
                        </div>
                        <div className="text-[11.5px] text-slate-500 dark:text-slate-400">
                          {cls.studentsCount} siswa · {cls.modulesCount} materi · {cls.assignmentsCount} tugas
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
                {effectiveClassrooms.length === 0 && (
                  <p className="text-xs text-slate-500 py-2">Belum ada kelas terdaftar.</p>
                )}
              </div>
            </section>

            {/* Aksi Cepat (grid-cols-2 on mobile!) */}
            <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.1)] space-y-3">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#5B52EA]" />
                <h2 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">Aksi Cepat</h2>
              </div>

              {canManage ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => openModalWithDefaults('create_material')}
                    className="min-h-[56px] rounded-xl bg-emerald-50/80 dark:bg-emerald-950/35 hover:bg-emerald-100/80 border border-emerald-200/70 dark:border-emerald-800/60 p-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400 shadow-2xs">
                      <FilePlus2 className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 leading-tight">
                      Buat Materi
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openModalWithDefaults('create_assignment')}
                    className="min-h-[56px] rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 hover:bg-indigo-100/80 border border-indigo-200/70 dark:border-indigo-800/60 p-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center shrink-0 text-[#5B52EA] dark:text-indigo-300 shadow-2xs">
                      <ClipboardCheck className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 leading-tight">
                      Buat Tugas
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openModalWithDefaults('create_quiz')}
                    className="min-h-[56px] rounded-xl bg-blue-50/80 dark:bg-blue-950/35 hover:bg-blue-100/80 border border-blue-200/70 dark:border-blue-800/60 p-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center shrink-0 text-blue-600 dark:text-blue-400 shadow-2xs">
                      <Gamepad2 className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 leading-tight">
                      Buat Kuis
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => openModalWithDefaults('upload_file')}
                    className="min-h-[56px] rounded-xl bg-violet-50/80 dark:bg-violet-950/35 hover:bg-violet-100/80 border border-violet-200/70 dark:border-violet-800/60 p-2.5 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                  >
                    <span className="w-9 h-9 rounded-xl bg-white dark:bg-slate-900 flex items-center justify-center shrink-0 text-violet-600 dark:text-violet-400 shadow-2xs">
                      <UploadCloud className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 leading-tight">
                      Unggah Berkas
                    </span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('materials')}
                    className="min-h-[56px] rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200/70 p-2.5 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <BookOpen className="w-4 h-4 text-[#5B52EA] shrink-0" />
                    <span className="text-xs font-extrabold text-slate-800 dark:text-white">Baca Materi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('assignments')}
                    className="min-h-[56px] rounded-xl bg-amber-50/80 dark:bg-amber-950/40 border border-amber-200/70 p-2.5 flex items-center gap-2 text-left cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4 text-amber-600 shrink-0" />
                    <span className="text-xs font-extrabold text-slate-800 dark:text-white">Tugas Kelas</span>
                  </button>
                  {canOpenCbt && (
                    <button
                      type="button"
                      onClick={onOpenCbt}
                      className="min-h-[56px] rounded-xl bg-emerald-50/80 dark:bg-emerald-950/40 border border-emerald-200/70 p-2.5 flex items-center gap-2 text-left cursor-pointer"
                    >
                      <MonitorCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="text-xs font-extrabold text-slate-800 dark:text-white">Ujian CBT</span>
                    </button>
                  )}
                  {canOpenAi && (
                    <button
                      type="button"
                      onClick={() => onOpenAi('Bantu saya memahami materi pelajaran hari ini')}
                      className="min-h-[56px] rounded-xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200/70 p-2.5 flex items-center gap-2 text-left cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-violet-600 shrink-0" />
                      <span className="text-xs font-extrabold text-slate-800 dark:text-white">Edumora AI</span>
                    </button>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* ROW 3: AKTIVITAS TERBARU + TUGAS MENDATANG */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Aktivitas Terbaru */}
            <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.1)] space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#5B52EA]" />
                  <h2 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">Aktivitas Terbaru</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('materials')}
                  className="inline-flex items-center gap-0.5 text-xs font-bold text-[#5B52EA] dark:text-indigo-300 hover:underline cursor-pointer"
                >
                  <span>Lihat Semua</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {(overview?.recentActivities || []).slice(0, 4).map(act => {
                  const Icon =
                    act.kind === 'MODULE'
                      ? BookOpen
                      : act.kind === 'QUIZ'
                        ? Gamepad2
                        : FileText;
                  return (
                    <button
                      key={`${act.kind}-${act.id}`}
                      type="button"
                      onClick={() => {
                        if (act.kind === 'MODULE') {
                          setActiveTab('materials');
                          setExpandedModuleId(act.id);
                        } else if (act.kind === 'QUIZ') {
                          setActiveTab('quizzes');
                        } else {
                          setActiveTab('assignments');
                          setExpandedAssignmentId(act.id);
                        }
                      }}
                      className="w-full text-left py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-2.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-lg px-1 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-full bg-[#F1EFFE] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {act.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {act.classroomName} · {formatRelativeWib(act.timestamp)}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                    </button>
                  );
                })}
                {!loadingOverview && (overview?.recentActivities || []).length === 0 && (
                  <p className="text-xs text-slate-500 py-3">Belum ada aktivitas pembelajaran tercatat.</p>
                )}
              </div>
            </section>

            {/* Tugas Mendatang */}
            <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.1)] space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#5B52EA]" />
                  <h2 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">Tugas Mendatang</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('assignments')}
                  className="inline-flex items-center gap-0.5 text-xs font-bold text-[#5B52EA] dark:text-indigo-300 hover:underline cursor-pointer"
                >
                  <span>Lihat Semua</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {upcomingItems.map(item => (
                  <button
                    key={`${item.kind}-${item.id}`}
                    type="button"
                    onClick={() => {
                      if (item.kind === 'QUIZ') {
                        setActiveTab('quizzes');
                      } else {
                        setActiveTab('assignments');
                        setExpandedAssignmentId(item.id);
                      }
                    }}
                    className="w-full text-left py-2.5 first:pt-1 last:pb-0 flex items-center justify-between gap-2 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 rounded-lg px-1 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-full bg-[#EFF6FF] dark:bg-blue-950/60 text-[#4F46E5] dark:text-indigo-300 flex items-center justify-center shrink-0">
                        {item.kind === 'QUIZ' ? (
                          <Gamepad2 className="w-4 h-4" />
                        ) : (
                          <FileText className="w-4 h-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {item.classroomName} · {item.meta}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md shrink-0 ${item.badge.cls}`}
                    >
                      {item.badge.label}
                    </span>
                  </button>
                ))}
                {upcomingItems.length === 0 && (
                  <p className="text-xs text-slate-500 py-3">Belum ada tugas atau kuis mendatang.</p>
                )}
              </div>
            </section>
          </div>

          {/* ROW 4: PROGRES PEMBELAJARAN + FITUR PENDUKUNG */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Progres Pembelajaran */}
            <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.1)] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-[#5B52EA]" />
                  <h2 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">
                    Progres Pembelajaran
                  </h2>
                </div>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {progress.totalStudents} siswa
                </span>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                  <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                    <circle
                      cx="48"
                      cy="48"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="9"
                      className="text-slate-100 dark:text-slate-800"
                    />
                    <circle
                      cx="48"
                      cy="48"
                      r={ringRadius}
                      fill="none"
                      stroke="#22C55E"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringDashOffset}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-lg font-extrabold text-slate-900 dark:text-white leading-none tabular-nums">
                      {progress.averageMasteryPct}%
                    </span>
                    <span className="text-[9.5px] font-semibold text-slate-500 dark:text-slate-400 mt-0.5 leading-tight">
                      Rata-rata
                    </span>
                  </div>
                </div>

                <div className="flex-1 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <span>Siswa tuntas</span>
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {progress.masteredCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                      <span>Proses</span>
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {progress.inProgressCount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                      <span>Perlu bimbingan</span>
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                      {progress.needsSupportCount}
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* Fitur Pendukung (grid-cols-2 on mobile!) */}
            <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.1)] space-y-3">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#5B52EA]" />
                <h2 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">Fitur Pendukung</h2>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setModal('rekap')}
                  className="min-h-[60px] rounded-xl bg-[#F7F6FE] dark:bg-slate-900/70 hover:bg-[#EEEBFC] border border-indigo-100/80 dark:border-slate-700 p-2.5 flex flex-col items-center justify-center text-center gap-1 cursor-pointer transition-colors"
                >
                  <BarChart3 className="w-4 h-4 text-[#5B52EA]" />
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Rekap Pembelajaran
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setModal('remedial')}
                  className="min-h-[60px] rounded-xl bg-[#F7F6FE] dark:bg-slate-900/70 hover:bg-[#EEEBFC] border border-indigo-100/80 dark:border-slate-700 p-2.5 flex flex-col items-center justify-center text-center gap-1 cursor-pointer transition-colors"
                >
                  <Award className="w-4 h-4 text-[#5B52EA]" />
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Remedial &amp; Pengayaan
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (canOpenCbt) {
                      onOpenCbt();
                    } else {
                      setActiveTab('quizzes');
                    }
                  }}
                  className="min-h-[60px] rounded-xl bg-[#F7F6FE] dark:bg-slate-900/70 hover:bg-[#EEEBFC] border border-indigo-100/80 dark:border-slate-700 p-2.5 flex flex-col items-center justify-center text-center gap-1 cursor-pointer transition-colors"
                >
                  <MonitorCheck className="w-4 h-4 text-[#5B52EA]" />
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Ujian Online CBT
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOnlyFilesFilter(false);
                    setActiveTab('materials');
                  }}
                  className="min-h-[60px] rounded-xl bg-[#F7F6FE] dark:bg-slate-900/70 hover:bg-[#EEEBFC] border border-indigo-100/80 dark:border-slate-700 p-2.5 flex flex-col items-center justify-center text-center gap-1 cursor-pointer transition-colors"
                >
                  <FolderOpen className="w-4 h-4 text-[#5B52EA]" />
                  <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    Sumber Belajar
                  </span>
                </button>
              </div>
            </section>
          </div>

          {/* ROW 5: TANYA EDUMORA AI CONTEXTUAL BAR */}
          {canOpenAi && (
            <section className="rounded-2xl bg-gradient-to-r from-[#EEEBFF] via-[#F4F2FF] to-[#EAE6FF] dark:from-indigo-950/70 dark:to-slate-900 border border-indigo-200/80 dark:border-indigo-800/70 p-3.5 shadow-[0_6px_18px_-10px_rgba(79,70,229,0.25)]">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <EdumoraAiBotArt className="w-12 h-12 shrink-0" />
                  <div className="min-w-0">
                    <h2 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white leading-tight">
                      Tanya Edumora AI
                    </h2>
                    <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-snug mt-0.5">
                      Bantuan membuat materi, soal latihan, atau ide pembelajaran kelas.
                    </p>
                  </div>
                </div>
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    onOpenAi(
                      aiQuestion.trim() ||
                        'Bantu susun ide materi, soal latihan, dan remedial untuk kelas LMS saya.'
                    );
                  }}
                  className="flex items-center gap-1.5 bg-white dark:bg-slate-950 rounded-full border border-indigo-200/80 dark:border-slate-700 pl-3 pr-1 py-1 sm:w-80 shrink-0"
                >
                  <Sparkles className="w-4 h-4 text-[#5B52EA] shrink-0" />
                  <input
                    type="text"
                    value={aiQuestion}
                    onChange={e => setAiQuestion(e.target.value)}
                    placeholder="Tanyakan tentang LMS..."
                    aria-label="Tanyakan tentang LMS kepada Edumora AI"
                    className="flex-1 min-w-0 bg-transparent text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Kirim ke Edumora AI"
                    className="w-8 h-8 rounded-full bg-[#5B52EA] hover:bg-[#4B42D8] text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </section>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB: KELAS SAYA                                                  */}
      {/* ================================================================ */}
      {activeTab === 'classes' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">Daftar Kelas Pembelajaran</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pantau siswa, materi, tugas, dan kuis per rombongan belajar.
              </p>
            </div>
            {canManage && (
              <button
                type="button"
                onClick={() => openModalWithDefaults('create_material')}
                className="inline-flex items-center gap-1 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white px-3 py-2 text-xs font-bold shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Materi</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {effectiveClassrooms.map(cls => {
              const clsStudents = progress.students.filter(s => s.classroomId === cls.id);
              return (
                <div
                  key={cls.id}
                  className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">
                        {cls.name.startsWith('Kelas') ? cls.name : `Kelas ${cls.name}`}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {cls.studentsCount} siswa aktif
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedClassFilter(cls.id);
                          setActiveTab('materials');
                        }}
                        className="rounded-lg bg-[#F1EFFE] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-indigo-300 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                      >
                        Materi ({cls.modulesCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedClassFilter(cls.id);
                          setActiveTab('assignments');
                        }}
                        className="rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 px-2.5 py-1.5 text-[11px] font-bold cursor-pointer"
                      >
                        Tugas ({cls.assignmentsCount})
                      </button>
                    </div>
                  </div>

                  {clsStudents.length > 0 && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800 border-t border-slate-100 dark:border-slate-800 pt-2">
                      {clsStudents.slice(0, 5).map(st => (
                        <div key={st.studentId} className="py-1.5 flex items-center justify-between text-xs gap-2">
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-800 dark:text-slate-100 truncate block">
                              {st.fullName}
                            </span>
                            <span className="text-[10.5px] text-slate-500 font-mono">{st.nis}</span>
                          </div>
                          <div className="text-right shrink-0">
                            <span className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                              {st.averageScore !== null ? st.averageScore : '—'}
                            </span>
                            <span className="block text-[10px] font-semibold text-slate-500">
                              {st.status === 'PENGAYAAN'
                                ? 'Pengayaan'
                                : st.status === 'TUNTAS'
                                  ? 'Tuntas'
                                  : st.status === 'REMEDIAL'
                                    ? 'Remedial'
                                    : 'Proses'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ================================================================ */}
      {/* TAB: MATERI PEMBELAJARAN (COMPACT EXPANDABLE CARDS)              */}
      {/* ================================================================ */}
      {activeTab === 'materials' && (
        <section className="space-y-3">
          <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3 space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Cari judul materi atau mata pelajaran..."
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
              <select
                aria-label="Filter kelas materi"
                value={selectedClassFilter}
                onChange={e => setSelectedClassFilter(e.target.value)}
                className="rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <option value="">Semua Kelas</option>
                {effectiveClassrooms.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name.startsWith('Kelas') ? c.name : `Kelas ${c.name}`}
                  </option>
                ))}
              </select>
            </div>

            {canManage && (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => openModalWithDefaults('create_material')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white py-2 px-3 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Buat Materi</span>
                </button>
                <button
                  type="button"
                  onClick={() => openModalWithDefaults('upload_file')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F4F3FF] dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-[#4F46E5] dark:text-indigo-300 py-2 px-3 text-xs font-bold cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5" />
                  <span>Unggah Berkas</span>
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            {filteredModules.map(mod => {
              const isOpen = expandedModuleId === mod.id;
              const hasAttachment = mod.content.includes('[Berkas Terlampir:');
              return (
                <article
                  key={mod.id}
                  className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 shadow-xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-bold text-[#5B52EA] dark:text-indigo-300">
                          {mod.subjectName || 'Mata Pelajaran'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{mod.classroomName || 'Kelas'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateShort(mod.createdAt)}</span>
                      </div>
                      <h3 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white mt-1 leading-snug">
                        {mod.title}
                      </h3>
                    </div>
                    {hasAttachment && (
                      <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-violet-700 dark:text-violet-300 bg-violet-50 dark:bg-violet-950/50 px-2 py-0.5 rounded-md shrink-0">
                        <Paperclip className="w-3 h-3" />
                        <span>Berkas</span>
                      </span>
                    )}
                  </div>

                  {mod.description && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {mod.description}
                    </p>
                  )}

                  {isOpen && (
                    <div className="mt-2 rounded-xl bg-[#F7F6FE] dark:bg-slate-900/80 border border-indigo-100/80 dark:border-slate-700 p-3 text-xs text-slate-700 dark:text-slate-200 whitespace-pre-line leading-relaxed">
                      {mod.content || 'Belum ada isi materi tambahan.'}
                    </div>
                  )}

                  <div className="pt-1 flex items-center justify-between gap-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setExpandedModuleId(isOpen ? null : mod.id)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#5B52EA] dark:text-indigo-300 py-1 cursor-pointer"
                    >
                      <span>{isOpen ? 'Tutup Materi' : 'Buka Materi Lengkap'}</span>
                      {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {canDeleteModules && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteModule(mod.id)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 py-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}

            {filteredModules.length === 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-dashed border-indigo-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
                Belum ada materi yang sesuai filter.
              </div>
            )}
          </div>
        </section>
      )}

      {/* ================================================================ */}
      {/* TAB: TUGAS & PEMANTAUAN PENGUMPULAN / PENILAIAN                  */}
      {/* ================================================================ */}
      {activeTab === 'assignments' && (
        <section className="space-y-3">
          <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3 space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1 min-w-0">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Cari tugas atau instruksi..."
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                />
              </div>
              {canManage && (
                <button
                  type="button"
                  onClick={() => openModalWithDefaults('create_assignment')}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white px-3.5 py-2 text-xs font-bold shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Buat Tugas</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            {filteredAssignments.map(asg => {
              const badge = dueBadgeInfo(asg.dueDate);
              const totalCls = asg.totalClassStudents || 0;
              const submitted = asg.submissionsCount ?? 0;
              const pct = totalCls > 0 ? Math.min(100, Math.round((submitted / totalCls) * 100)) : 0;
              const isOpen = expandedAssignmentId === asg.id;
              const clsRoster =
                effectiveClassrooms.find(c => c.id === asg.classroomId)?.students || [];

              return (
                <article
                  key={asg.id}
                  data-record-id={asg.id}
                  className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 shadow-xs space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center flex-wrap gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">
                          {asg.subjectName || 'Mapel'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{asg.classroomName || 'Kelas'}</span>
                        <span aria-hidden="true">·</span>
                        <span>Batas: {formatDateShort(asg.dueDate)}</span>
                      </div>
                      <h3 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white mt-1 leading-snug">
                        {asg.title}
                      </h3>
                    </div>
                    <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md shrink-0 ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>

                  {asg.instructions && (
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {asg.instructions}
                    </p>
                  )}

                  {/* Submission progress bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        Pengumpulan: <strong className="tabular-nums">{submitted}</strong>
                        {totalCls > 0 ? `/${totalCls} siswa` : ' siswa'}
                        {typeof asg.gradedCount === 'number' ? ` · ${asg.gradedCount} dinilai` : ''}
                      </span>
                      <span className="font-bold text-[#5B52EA] dark:text-indigo-300 tabular-nums">
                        {asg.averageScore !== null && asg.averageScore !== undefined
                          ? `Rata-rata ${asg.averageScore}`
                          : `Maks ${asg.maxScore}`}
                      </span>
                    </div>
                    {totalCls > 0 && (
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#5B52EA] to-emerald-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </div>

                  <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => setExpandedAssignmentId(isOpen ? null : asg.id)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#5B52EA] dark:text-indigo-300 py-1 cursor-pointer"
                    >
                      <span>
                        {canManage
                          ? isOpen
                            ? 'Tutup Panel Penilaian'
                            : 'Pantau & Nilai Pengumpulan'
                          : isOpen
                            ? 'Tutup Detail'
                            : 'Lihat Status Saya'}
                      </span>
                      {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                  </div>

                  {/* Expanded Grading & Monitoring Panel */}
                  {isOpen && (
                    <div className="rounded-xl bg-[#F7F6FE] dark:bg-slate-900/80 border border-indigo-100 dark:border-slate-700 p-3 space-y-2.5">
                      {canManage ? (
                        clsRoster.length > 0 ? (
                          clsRoster.map(st => {
                            const existing = asg.submissions?.find(s => s.studentId === st.id);
                            const key = `${asg.id}:${st.id}`;
                            const draft = gradeDrafts[key] || {
                              score: existing?.score !== undefined ? String(existing.score) : '',
                              feedback: existing?.feedback || '',
                            };
                            return (
                              <div
                                key={st.id}
                                className="rounded-xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-700 p-2.5 space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                      {st.fullName}
                                    </div>
                                    <div className="text-[10.5px] text-slate-500">
                                      {existing
                                        ? `Terkumpul · ${formatRelativeWib(existing.submittedAt)}`
                                        : 'Belum mengumpulkan'}
                                    </div>
                                  </div>
                                  <span
                                    className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                                      existing?.score !== undefined
                                        ? existing.score < 75
                                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                          : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                                    }`}
                                  >
                                    {existing?.score !== undefined ? `Nilai ${existing.score}` : 'Belum dinilai'}
                                  </span>
                                </div>
                                {existing?.content && (
                                  <p className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-900 rounded-lg px-2.5 py-1.5">
                                    {existing.content}
                                  </p>
                                )}
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <input
                                    type="number"
                                    min={0}
                                    max={asg.maxScore || 100}
                                    value={draft.score}
                                    onChange={e =>
                                      setGradeDrafts(prev => ({
                                        ...prev,
                                        [key]: { ...draft, score: e.target.value },
                                      }))
                                    }
                                    placeholder="Nilai"
                                    aria-label={`Nilai ${st.fullName}`}
                                    className="w-20 rounded-lg border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs font-bold text-slate-800 dark:text-white"
                                  />
                                  <input
                                    type="text"
                                    value={draft.feedback}
                                    onChange={e =>
                                      setGradeDrafts(prev => ({
                                        ...prev,
                                        [key]: { ...draft, feedback: e.target.value },
                                      }))
                                    }
                                    placeholder="Catatan umpan balik..."
                                    aria-label={`Catatan ${st.fullName}`}
                                    className="flex-1 min-w-[120px] rounded-lg border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-800 dark:text-white"
                                  />
                                  <button
                                    type="button"
                                    disabled={gradingKey === key}
                                    onClick={() => void handleGradeSubmission(asg.id, st.id)}
                                    className="rounded-lg bg-[#5B52EA] hover:bg-[#4B42D8] disabled:opacity-50 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                                  >
                                    {gradingKey === key ? '...' : 'Simpan'}
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        ) : (
                          <p className="text-xs text-slate-500">Daftar siswa kelas ini belum tersedia.</p>
                        )
                      ) : asg.submissions && asg.submissions.length > 0 ? (
                        asg.submissions.map(sub => (
                          <div key={sub.id} className="text-xs space-y-1">
                            <div className="font-bold text-emerald-700 dark:text-emerald-400">
                              Sudah Dikumpulkan · Nilai: {sub.score ?? 'Menunggu penilaian'}
                            </div>
                            <p className="text-slate-600 dark:text-slate-300">{sub.content}</p>
                            {sub.feedback && (
                              <p className="text-indigo-700 dark:text-indigo-300 font-medium">
                                Catatan Guru: {sub.feedback}
                              </p>
                            )}
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-slate-500">Anda belum mengumpulkan tugas ini.</p>
                      )}
                    </div>
                  )}
                </article>
              );
            })}

            {filteredAssignments.length === 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-dashed border-indigo-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
                Belum ada tugas kelas.
              </div>
            )}
          </div>
        </section>
      )}

      {/* ================================================================ */}
      {/* TAB: KUIS & AKSES UJIAN ONLINE CBT                               */}
      {/* ================================================================ */}
      {activeTab === 'quizzes' && (
        <section className="space-y-3">
          <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div>
              <h2 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">
                Kuis Interaktif &amp; Ujian Online CBT
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Semua kuis terhubung langsung dengan mesin Ujian Online CBT Edumora.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:flex items-center gap-2">
              {canManage && (
                <button
                  type="button"
                  onClick={() => openModalWithDefaults('create_quiz')}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white px-3 py-2 text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Buat Kuis</span>
                </button>
              )}
              {canOpenCbt && (
                <button
                  type="button"
                  onClick={onOpenCbt}
                  className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#F4F3FF] dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-[#4F46E5] dark:text-indigo-300 px-3 py-2 text-xs font-bold cursor-pointer"
                >
                  <MonitorCheck className="w-3.5 h-3.5" />
                  <span>Buka CBT</span>
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {filteredQuizzes.map(qz => (
              <div
                key={qz.id}
                className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 shadow-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-[#5B52EA] dark:text-indigo-300">
                      {qz.subjectName} · {qz.classroomName}
                    </div>
                    <h3 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white mt-0.5 leading-snug">
                      {qz.title}
                    </h3>
                  </div>
                  <span
                    className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                      qz.isActive
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {qz.isActive ? 'Aktif' : 'Selesai'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                  <div className="rounded-xl bg-[#F7F6FE] dark:bg-slate-900 px-2.5 py-1.5">
                    Durasi: <strong className="tabular-nums">{qz.durationMinutes} mnt</strong>
                  </div>
                  <div className="rounded-xl bg-[#F7F6FE] dark:bg-slate-900 px-2.5 py-1.5">
                    Jumlah Soal: <strong className="tabular-nums">{qz.questionsCount}</strong>
                  </div>
                  <div className="rounded-xl bg-[#F7F6FE] dark:bg-slate-900 px-2.5 py-1.5">
                    Peserta: <strong className="tabular-nums">{qz.attemptsCount} selesai</strong>
                  </div>
                  <div className="rounded-xl bg-[#F7F6FE] dark:bg-slate-900 px-2.5 py-1.5">
                    {qz.token ? (
                      <>
                        Token: <strong className="font-mono text-[#5B52EA]">{qz.token}</strong>
                      </>
                    ) : (
                      <>
                        Rata-rata: <strong className="tabular-nums">{qz.averageScore ?? '—'}</strong>
                      </>
                    )}
                  </div>
                </div>

                {canOpenCbt && (
                  <button
                    type="button"
                    onClick={onOpenCbt}
                    className="w-full rounded-xl bg-[#F4F3FF] dark:bg-indigo-950/60 hover:bg-[#EAE7FF] text-[#4F46E5] dark:text-indigo-300 py-2 text-xs font-bold cursor-pointer transition-colors"
                  >
                    {isStudent ? 'Kerjakan di Ujian Online CBT' : 'Kelola di Ujian Online CBT'}
                  </button>
                )}
              </div>
            ))}
            {filteredQuizzes.length === 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-dashed border-indigo-200 p-6 text-center text-xs text-slate-500 md:col-span-2">
                Belum ada kuis aktif.
              </div>
            )}
          </div>
        </section>
      )}

      {/* ================================================================ */}
      {/* TAB: BANK SOAL (TEACHER / ADMIN ONLY)                            */}
      {/* ================================================================ */}
      {activeTab === 'bank' && canManage && (
        <section className="space-y-3">
          <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3 flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Cari butir soal atau mata pelajaran..."
                className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 pl-9 pr-3 py-2 text-xs text-slate-800 dark:text-white focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => openModalWithDefaults('create_question')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white px-3.5 py-2 text-xs font-bold shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Tambah Soal</span>
            </button>
          </div>

          <div className="space-y-2.5">
            {filteredQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 shadow-xs space-y-2"
              >
                <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-[#5B52EA] dark:text-indigo-300">
                    Soal #{idx + 1} · {q.subjectName}
                  </span>
                  <span className="font-semibold tabular-nums">Bobot {q.scoreWeight} poin</span>
                </div>
                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                  {q.prompt}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  {q.options.map((opt, optIdx) => {
                    const isCorrect = optIdx === q.correctOptionIndex;
                    return (
                      <div
                        key={`${q.id}-${optIdx}`}
                        className={`rounded-xl px-2.5 py-1.5 text-xs flex items-center gap-2 border ${
                          isCorrect
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 font-bold'
                            : 'bg-[#FAF9FF] dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <span className="font-mono text-[11px] font-bold">
                          {String.fromCharCode(65 + optIdx)}.
                        </span>
                        <span className="flex-1">{opt}</span>
                        {isCorrect && <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-600" />}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
            {filteredQuestions.length === 0 && (
              <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-dashed border-indigo-200 p-6 text-center text-xs text-slate-500">
                Belum ada soal di bank soal. Klik Tambah Soal untuk mulai membuat.
              </div>
            )}
          </div>
        </section>
      )}

      {/* M31-M33: INOVASI BELAJAR ADAPTIF, PORTOFOLIO & PBL P5 */}
      <LearningInnovationSection
        token={token}
        schoolId={schoolId}
        role={role}
        classrooms={classrooms}
        subjects={subjects}
        notify={notify}
      />

      {/* ================================================================ */}
      {/* MODALS: CREATE MATERIAL / ASSIGNMENT / QUIZ / UPLOAD / QUESTION  */}
      {/*         REKAP PEMBELAJARAN / REMEDIAL & PENGAYAAN                */}
      {/* ================================================================ */}
      {modal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100 dark:border-slate-800 p-4 sm:p-5 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">
                {modal === 'create_material' && 'Buat Materi Pembelajaran'}
                {modal === 'create_assignment' && 'Buat Tugas Kelas'}
                {modal === 'create_quiz' && 'Buat Kuis Baru'}
                {modal === 'upload_file' && 'Unggah Berkas Bahan Ajar'}
                {modal === 'create_question' && 'Tambah Soal ke Bank Soal'}
                {modal === 'rekap' && 'Rekap Pembelajaran Siswa'}
                {modal === 'remedial' && 'Program Remedial & Pengayaan'}
              </h3>
              <button
                type="button"
                onClick={() => setModal(null)}
                aria-label="Tutup dialog"
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modal === 'create_material' && (
              <form onSubmit={handleCreateMaterial} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Kelas</span>
                    <select
                      value={matClassId}
                      onChange={e => setMatClassId(e.target.value)}
                      required
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    >
                      {effectiveClassrooms.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Mata Pelajaran</span>
                    <select
                      value={matSubjectId}
                      onChange={e => setMatSubjectId(e.target.value)}
                      required
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    >
                      {subjects.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <input
                  type="text"
                  required
                  value={matTitle}
                  onChange={e => setMatTitle(e.target.value)}
                  placeholder="Judul materi (mis. Bab 2: Siklus Air)"
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                />
                <input
                  type="text"
                  value={matDesc}
                  onChange={e => setMatDesc(e.target.value)}
                  placeholder="Ringkasan singkat materi..."
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                />
                <textarea
                  rows={4}
                  value={matContent}
                  onChange={e => setMatContent(e.target.value)}
                  placeholder="Isi lengkap materi pelajaran..."
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] disabled:opacity-50 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    {submitting ? 'Menyimpan...' : 'Publikasikan Materi'}
                  </button>
                </div>
              </form>
            )}

            {modal === 'create_assignment' && (
              <form onSubmit={handleCreateAssignment} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Kelas</span>
                    <select
                      value={asgClassId}
                      onChange={e => setAsgClassId(e.target.value)}
                      required
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    >
                      {effectiveClassrooms.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Mata Pelajaran</span>
                    <select
                      value={asgSubjectId}
                      onChange={e => setAsgSubjectId(e.target.value)}
                      required
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    >
                      {subjects.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <input
                  type="text"
                  required
                  value={asgTitle}
                  onChange={e => setAsgTitle(e.target.value)}
                  placeholder="Judul tugas (mis. Ringkasan IPA Bab 3)"
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                />
                <textarea
                  rows={3}
                  value={asgInstructions}
                  onChange={e => setAsgInstructions(e.target.value)}
                  placeholder="Instruksi pengerjaan untuk siswa..."
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Tenggat Waktu</span>
                    <input
                      type="date"
                      required
                      value={asgDueDate}
                      onChange={e => setAsgDueDate(e.target.value)}
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Nilai Maksimal</span>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={asgMaxScore}
                      onChange={e => setAsgMaxScore(e.target.value)}
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    />
                  </label>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] disabled:opacity-50 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    {submitting ? 'Menerbitkan...' : 'Terbitkan Tugas'}
                  </button>
                </div>
              </form>
            )}

            {modal === 'create_quiz' && (
              <form onSubmit={handleCreateQuiz} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Kelas</span>
                    <select
                      value={quizClassId}
                      onChange={e => setQuizClassId(e.target.value)}
                      required
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    >
                      {effectiveClassrooms.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Mata Pelajaran</span>
                    <select
                      value={quizSubjectId}
                      onChange={e => setQuizSubjectId(e.target.value)}
                      required
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    >
                      {subjects.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <input
                  type="text"
                  required
                  value={quizTitle}
                  onChange={e => setQuizTitle(e.target.value)}
                  placeholder="Judul kuis (mis. Kuis Pecahan Bab 1)"
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Durasi (Menit)</span>
                    <input
                      type="number"
                      min={5}
                      max={180}
                      value={quizDuration}
                      onChange={e => setQuizDuration(e.target.value)}
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Token (Opsional)</span>
                    <input
                      type="text"
                      value={quizToken}
                      onChange={e => setQuizToken(e.target.value)}
                      placeholder="Otomatis"
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs font-mono text-slate-800 dark:text-white"
                    />
                  </label>
                </div>
                <p className="text-[11px] text-slate-500">
                  Soal diambil otomatis dari Bank Soal mata pelajaran terkait dan langsung tersedia di Ujian Online CBT.
                </p>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] disabled:opacity-50 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    {submitting ? 'Membuat...' : 'Aktifkan Kuis'}
                  </button>
                </div>
              </form>
            )}

            {modal === 'upload_file' && (
              <form onSubmit={handleUploadFileAsMaterial} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Kelas</span>
                    <select
                      value={uploadClassId}
                      onChange={e => setUploadClassId(e.target.value)}
                      required
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    >
                      {effectiveClassrooms.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Mata Pelajaran</span>
                    <select
                      value={uploadSubjectId}
                      onChange={e => setUploadSubjectId(e.target.value)}
                      required
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    >
                      {subjects.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <input
                  type="text"
                  required
                  value={uploadTitle}
                  onChange={e => setUploadTitle(e.target.value)}
                  placeholder="Judul dokumen bahan ajar..."
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                />
                <label className="block rounded-2xl border-2 border-dashed border-indigo-200 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900/60 p-4 text-center cursor-pointer">
                  <UploadCloud className="w-6 h-6 text-[#5B52EA] mx-auto mb-1" />
                  <div className="text-xs font-bold text-slate-800 dark:text-white">
                    {uploadFileName || 'Pilih berkas (PDF, PPT, DOCX, Gambar)'}
                  </div>
                  {uploadFileMeta && <div className="text-[11px] text-slate-500 mt-0.5">{uploadFileMeta}</div>}
                  <input
                    type="file"
                    className="sr-only"
                    onChange={e => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setUploadFileName(f.name);
                        setUploadFileMeta(`${Math.max(1, Math.round(f.size / 1024))} KB`);
                        if (!uploadTitle) setUploadTitle(f.name.replace(/\.[^.]+$/, ''));
                      }
                    }}
                  />
                </label>
                <textarea
                  rows={2}
                  value={uploadNotes}
                  onChange={e => setUploadNotes(e.target.value)}
                  placeholder="Catatan tambahan untuk siswa (opsional)..."
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] disabled:opacity-50 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    {submitting ? 'Mengunggah...' : 'Simpan Berkas'}
                  </button>
                </div>
              </form>
            )}

            {modal === 'create_question' && (
              <form onSubmit={handleCreateQuestion} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Mata Pelajaran</span>
                    <select
                      value={qSubjectId}
                      onChange={e => setQSubjectId(e.target.value)}
                      required
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    >
                      {subjects.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Bobot Poin</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={qWeight}
                      onChange={e => setQWeight(e.target.value)}
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    />
                  </label>
                </div>
                <textarea
                  rows={2}
                  required
                  value={qPrompt}
                  onChange={e => setQPrompt(e.target.value)}
                  placeholder="Tulis pertanyaan soal..."
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={qOptA}
                    onChange={e => setQOptA(e.target.value)}
                    placeholder="Pilihan A"
                    className="rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                  />
                  <input
                    type="text"
                    required
                    value={qOptB}
                    onChange={e => setQOptB(e.target.value)}
                    placeholder="Pilihan B"
                    className="rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                  />
                  <input
                    type="text"
                    value={qOptC}
                    onChange={e => setQOptC(e.target.value)}
                    placeholder="Pilihan C"
                    className="rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                  />
                  <input
                    type="text"
                    value={qOptD}
                    onChange={e => setQOptD(e.target.value)}
                    placeholder="Pilihan D"
                    className="rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                  />
                </div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                  <span>Kunci Jawaban Benar</span>
                  <select
                    value={qCorrectIdx}
                    onChange={e => setQCorrectIdx(e.target.value)}
                    className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                  >
                    <option value="0">Pilihan A</option>
                    <option value="1">Pilihan B</option>
                    <option value="2">Pilihan C</option>
                    <option value="3">Pilihan D</option>
                  </select>
                </label>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setModal(null)}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] disabled:opacity-50 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    {submitting ? 'Menyimpan...' : 'Simpan Soal'}
                  </button>
                </div>
              </form>
            )}

            {modal === 'rekap' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Akumulasi capaian tugas, kuis, dan evaluasi kelas.
                  </p>
                  <button
                    type="button"
                    onClick={handleDownloadRekapCsv}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#5B52EA] text-white px-3 py-1.5 text-xs font-bold shrink-0 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>CSV</span>
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {progress.students.map(st => (
                    <div key={st.studentId} className="py-2 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">{st.fullName}</div>
                        <div className="text-[11px] text-slate-500">
                          {st.classroomName} · {st.submissionsDone} tugas · {st.quizzesDone} kuis
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-extrabold text-slate-900 dark:text-white tabular-nums">
                          {st.averageScore !== null ? `${st.averageScore}%` : '—'}
                        </div>
                        <div
                          className={`text-[10.5px] font-bold ${
                            st.status === 'REMEDIAL'
                              ? 'text-rose-600'
                              : st.status === 'PENGAYAAN'
                                ? 'text-indigo-600'
                                : st.status === 'TUNTAS'
                                  ? 'text-emerald-600'
                                  : 'text-amber-600'
                          }`}
                        >
                          {st.status}
                        </div>
                      </div>
                    </div>
                  ))}
                  {progress.students.length === 0 && (
                    <p className="text-xs text-slate-500 py-4 text-center">Belum ada data progres siswa.</p>
                  )}
                </div>
              </div>
            )}

            {modal === 'remedial' && (
              <div className="space-y-3.5">
                <div className="rounded-2xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/70 dark:border-rose-800/60 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-rose-800 dark:text-rose-300">
                      Perlu Remedial (Nilai &lt; 75) · {remedialStudents.length} siswa
                    </span>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() =>
                          openModalWithDefaults('create_assignment', {
                            title: 'Latihan Remedial Terbimbing',
                            instructions:
                              'Kerjakan ulang latihan penguatan konsep dasar dengan pendampingan guru untuk mencapai ketuntasan KKM 75.',
                          })
                        }
                        className="rounded-lg bg-rose-600 text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        + Tugas Remedial
                      </button>
                    )}
                  </div>
                  {remedialStudents.length > 0 ? (
                    <div className="space-y-1">
                      {remedialStudents.map(st => (
                        <div key={st.studentId} className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{st.fullName}</span>
                          <span className="font-bold text-rose-700 tabular-nums">{st.averageScore}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11.5px] text-rose-700/80 dark:text-rose-300/80">
                      Seluruh siswa yang sudah dinilai telah melampaui batas ketuntasan.
                    </p>
                  )}
                </div>

                <div className="rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200/70 dark:border-indigo-800/60 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-indigo-900 dark:text-indigo-200 flex items-center gap-1">
                      <GraduationCap className="w-3.5 h-3.5" />
                      <span>Pengayaan (Nilai ≥ 88) · {enrichmentStudents.length} siswa</span>
                    </span>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() =>
                          openModalWithDefaults('create_assignment', {
                            title: 'Tantangan Pengayaan HOTS',
                            instructions:
                              'Kerjakan proyek eksplorasi tingkat lanjut untuk memperdalam penguasaan materi.',
                          })
                        }
                        className="rounded-lg bg-[#5B52EA] text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                      >
                        + Pengayaan
                      </button>
                    )}
                  </div>
                  {enrichmentStudents.length > 0 ? (
                    <div className="space-y-1">
                      {enrichmentStudents.map(st => (
                        <div key={st.studentId} className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800 dark:text-slate-100">{st.fullName}</span>
                          <span className="font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                            {st.averageScore}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-[11.5px] text-indigo-800/80 dark:text-indigo-300/80">
                      Belum ada siswa dengan rata-rata ≥ 88 untuk pengayaan.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

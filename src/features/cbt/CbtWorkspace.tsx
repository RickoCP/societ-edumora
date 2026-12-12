import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  BookOpen,
  Bookmark,
  Calculator,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  Download,
  Eye,
  FileText,
  FlaskConical,
  GraduationCap,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Play,
  Plus,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { downloadCsv } from '../../components/AcademicWorkspace.tsx';
import { CbtBannerArt, EdumoraAiBotArt } from '../../components/ParentIllustrations.tsx';
import { schoolRequest } from '../../services/apiClient.ts';

export interface CbtExamPaperItem {
  id: string;
  classroomId?: string;
  subjectId?: string;
  title: string;
  classroomName?: string;
  subjectName?: string;
  durationMinutes: number;
  token?: string;
  isActive: boolean;
  questionsCount?: number;
  attemptsCount?: number;
  createdAt?: string;
  myAttempt?:
    | 'FINALIZED'
    | 'IN_PROGRESS'
    | {
        status?: string;
        isFinalized: boolean;
        autoScore: number;
        submittedAt?: string;
      }
    | null;
  myScore?: number;
}

interface CbtQuestionItem {
  id: string;
  prompt: string;
  options: string[];
  scoreWeight: number;
}

interface CbtResultItem {
  id: string;
  examId: string;
  examTitle: string;
  subjectName: string;
  classroomName: string;
  studentId: string;
  studentName: string;
  nis: string;
  autoScore: number;
  isFinalized: boolean;
  startedAt: string;
  submittedAt?: string;
}

interface BankQuestionItem {
  id: string;
  subjectId: string;
  subjectName: string;
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  scoreWeight: number;
}

interface CbtWorkspaceProps {
  token: string;
  schoolId: string;
  schoolName?: string;
  role: string;
  exams: CbtExamPaperItem[];
  classrooms?: Array<{ id: string; name: string }>;
  subjects?: Array<{ id: string; name: string }>;
  canOpenLms?: boolean;
  canOpenAi?: boolean;
  onOpenLms?: () => void;
  onOpenAi?: (prompt?: string) => void;
  onRefreshExams?: () => void;
  onRefresh?: () => void;
  notify: (message: string, type?: 'success' | 'error') => void;
}

type ActiveModal = null | 'schedule' | 'bank' | 'results' | 'settings' | 'create_exam';

function subjectIconFor(subjectName?: string) {
  const s = (subjectName || '').toLowerCase();
  if (s.includes('mat')) return Calculator;
  if (s.includes('ipa') || s.includes('sains') || s.includes('fisika') || s.includes('kimia')) return FlaskConical;
  if (s.includes('bahasa') || s.includes('literasi')) return BookOpen;
  return ClipboardList;
}

function formatDateShort(raw?: string): string {
  if (!raw) return 'Terjadwal';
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

function isAttemptFinalized(attempt: CbtExamPaperItem['myAttempt']): boolean {
  if (!attempt) return false;
  if (typeof attempt === 'string') return attempt === 'FINALIZED';
  return Boolean(attempt.isFinalized);
}

function isAttemptInProgress(attempt: CbtExamPaperItem['myAttempt']): boolean {
  return attempt === 'IN_PROGRESS';
}

export default function CbtWorkspace({
  token,
  schoolId,
  schoolName = 'Edumora',
  role,
  exams,
  classrooms = [],
  subjects = [],
  canOpenLms = false,
  canOpenAi = false,
  onOpenLms,
  onOpenAi,
  onRefreshExams,
  notify,
}: CbtWorkspaceProps) {
  const isStudent = role === 'STUDENT';
  const isStaff = !isStudent && role !== 'PARENT_GUARDIAN';

  // Dashboard state
  const [tokens, setTokens] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [aiQuery, setAiQuery] = useState('');
  const [previewAiQuery, setPreviewAiQuery] = useState('');
  const [modal, setModal] = useState<ActiveModal>(null);
  const [resultsFilterExamId, setResultsFilterExamId] = useState<string>('');
  const [resultsList, setResultsList] = useState<CbtResultItem[]>([]);
  const [loadingResults, setLoadingResults] = useState(false);
  const [bankQuestions, setBankQuestions] = useState<BankQuestionItem[]>([]);
  const [loadingBank, setLoadingBank] = useState(false);
  const [autoFullscreenPref, setAutoFullscreenPref] = useState(true);
  const [togglingExamId, setTogglingExamId] = useState<string | null>(null);

  // Create exam modal state
  const [newTitle, setNewTitle] = useState('');
  const [newClassId, setNewClassId] = useState('');
  const [newSubjectId, setNewSubjectId] = useState('');
  const [newDuration, setNewDuration] = useState('45');
  const [newToken, setNewToken] = useState('');
  const [creatingExam, setCreatingExam] = useState(false);

  // Active exam / preview runner state
  const [activeExam, setActiveExam] = useState<CbtExamPaperItem | null>(null);
  const [questions, setQuestions] = useState<CbtQuestionItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [showAllNav, setShowAllNav] = useState(false);
  const [activeTokenInput, setActiveTokenInput] = useState('');
  const [result, setResult] = useState<{ autoScore: number; submittedAt?: string } | null>(null);
  const [deadlineMs, setDeadlineMs] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));
  const autoSubmitFiredRef = useRef(false);

  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, []);

  const enterFullscreenSafe = useCallback(() => {
    try {
      if (typeof document !== 'undefined' && !document.fullscreenElement && document.documentElement?.requestFullscreen) {
        void document.documentElement.requestFullscreen().catch(() => {});
      }
    } catch {
      // Graceful fallback when running in iframe/sandbox without fullscreen permission
    }
  }, []);

  const exitFullscreenSafe = useCallback(() => {
    try {
      if (typeof document !== 'undefined' && document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Ignore
    }
  }, []);

  const toggleFullscreen = () => {
    if (isFullscreen) exitFullscreenSafe();
    else enterFullscreenSafe();
  };

  // Server-synced countdown timer
  useEffect(() => {
    if (!deadlineMs || !activeExam || result) return;
    const tick = () => setRemainingSec(Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [deadlineMs, activeExam, result]);

  const handleSubmit = useCallback(
    async (isAutoTimeout = false) => {
      if (!token || !schoolId || !activeExam || !isStudent) return;
      if (submitting && !isAutoTimeout) return;
      setSubmitting(true);
      setConfirmSubmit(false);
      try {
        const data = await schoolRequest<any>(
          token,
          schoolId,
          `cbt/exams/${encodeURIComponent(activeExam.id)}/submit`,
          {
            method: 'POST',
            body: { answers, token: activeTokenInput || activeExam.token },
          },
        );
        setResult(data);
        exitFullscreenSafe();
        onRefreshExams?.();
        notify(
          isAutoTimeout
            ? `Waktu ujian habis! Jawaban otomatis difinalisasi. Nilai: ${data.autoScore}/100`
            : `Ujian berhasil dikirim! Nilai otomatis: ${data.autoScore}/100`,
          'success',
        );
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Gagal mengirim jawaban ujian', 'error');
      } finally {
        setSubmitting(false);
      }
    },
    [token, schoolId, activeExam, isStudent, submitting, answers, activeTokenInput, exitFullscreenSafe, onRefreshExams, notify],
  );

  // Automatic finalization on timeout for students
  useEffect(() => {
    if (
      isStudent &&
      activeExam &&
      !result &&
      deadlineMs > 0 &&
      remainingSec === 0 &&
      !autoSubmitFiredRef.current
    ) {
      autoSubmitFiredRef.current = true;
      void handleSubmit(true);
    }
  }, [isStudent, activeExam, result, deadlineMs, remainingSec, handleSubmit]);

  const loadResults = useCallback(
    async (filterExamId = '') => {
      if (!token || !schoolId) return;
      setResultsFilterExamId(filterExamId);
      setModal('results');
      setLoadingResults(true);
      try {
        const data = await schoolRequest<CbtResultItem[]>(token, schoolId, 'cbt/results');
        setResultsList(Array.isArray(data) ? data : []);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Gagal memuat hasil ujian', 'error');
      } finally {
        setLoadingResults(false);
      }
    },
    [token, schoolId, notify],
  );

  const loadBankQuestions = useCallback(async () => {
    if (!token || !schoolId) return;
    setModal('bank');
    if (isStudent) return;
    setLoadingBank(true);
    try {
      const data = await schoolRequest<{ questions?: BankQuestionItem[] }>(token, schoolId, 'lms/overview');
      setBankQuestions(Array.isArray(data?.questions) ? data.questions : []);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memuat bank soal', 'error');
    } finally {
      setLoadingBank(false);
    }
  }, [token, schoolId, isStudent, notify]);

  const handleCopyToken = (examId: string, examToken?: string) => {
    if (!examToken) return;
    try {
      void navigator.clipboard?.writeText(examToken);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
    setCopiedId(examId);
    notify(`Token ${examToken} disalin ke papan klip.`);
    window.setTimeout(() => setCopiedId(prev => (prev === examId ? null : prev)), 2000);
  };

  const handleToggleExamActive = async (exam: CbtExamPaperItem) => {
    if (!token || !schoolId || !isStaff) return;
    setTogglingExamId(exam.id);
    try {
      await schoolRequest<any>(token, schoolId, `lms/quizzes/${encodeURIComponent(exam.id)}/toggle`, {
        method: 'POST',
        body: { isActive: !exam.isActive },
      });
      notify(`Status ujian "${exam.title}" diperbarui menjadi ${!exam.isActive ? 'Aktif' : 'Nonaktif'}.`);
      onRefreshExams?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal mengubah status ujian', 'error');
    } finally {
      setTogglingExamId(null);
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newClassId || !newSubjectId) {
      notify('Judul ujian, kelas, dan mata pelajaran wajib diisi.', 'error');
      return;
    }
    setCreatingExam(true);
    try {
      await schoolRequest<any>(token, schoolId, 'lms/quizzes', {
        method: 'POST',
        body: {
          classroomId: newClassId,
          subjectId: newSubjectId,
          title: newTitle.trim(),
          durationMinutes: Number(newDuration) || 45,
          token: newToken.trim() || undefined,
        },
      });
      notify('Paket ujian CBT baru berhasil dibuat dan diaktifkan.');
      setModal(null);
      setNewTitle('');
      setNewToken('');
      onRefreshExams?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal membuat paket ujian', 'error');
    } finally {
      setCreatingExam(false);
    }
  };

  const handleStart = async (exam: CbtExamPaperItem) => {
    if (!token || !schoolId) return;
    setResult(null);
    setAnswers({});
    setFlaggedIds({});
    setQuestionIndex(0);
    setShowAllNav(false);
    setConfirmSubmit(false);
    setConfirmExit(false);
    setSaveState('idle');
    autoSubmitFiredRef.current = false;

    const examToken = isStudent ? tokens[exam.id]?.trim() || '' : exam.token || '';
    if (isStudent && !examToken && !isAttemptFinalized(exam.myAttempt) && !isAttemptInProgress(exam.myAttempt)) {
      notify('Masukkan token akses dari guru terlebih dahulu.', 'error');
      return;
    }
    if (!examToken && !isStudent) {
      notify('Token ujian tidak tersedia.', 'error');
      return;
    }
    setActiveTokenInput(examToken);

    try {
      const data = isStudent
        ? await schoolRequest<any>(token, schoolId, `cbt/exams/${encodeURIComponent(exam.id)}/start`, {
            method: 'POST',
            body: { token: examToken },
          })
        : await schoolRequest<any>(
            token,
            schoolId,
            `cbt/exams/${encodeURIComponent(exam.id)}/questions?token=${encodeURIComponent(examToken)}`,
          );

      setActiveExam(exam);
      setQuestions(data.questions || []);
      setAnswers(data.answers || {});
      if (data.isFinalized) {
        setResult(data);
      } else if (isStudent && autoFullscreenPref) {
        enterFullscreenSafe();
      }
      const ms = isStudent
        ? Date.parse(data.deadlineAt) - Date.parse(data.serverNow)
        : exam.durationMinutes * 60_000;
      const safeMs = Number.isFinite(ms) ? Math.max(0, ms) : exam.durationMinutes * 60_000;
      setRemainingSec(Math.max(0, Math.ceil(safeMs / 1000)));
      setDeadlineMs(Date.now() + safeMs);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memulai ujian CBT', 'error');
    }
  };

  const handleSaveAnswer = async (questionId: string, optionIndex: number) => {
    if (!isStudent) {
      setAnswers(prev => ({ ...prev, [questionId]: optionIndex }));
      setSaveState('saved');
      return;
    }
    if (!activeExam || submitting || remainingSec <= 0) return;

    setAnswers(prev => ({ ...prev, [questionId]: optionIndex }));
    setSubmitting(true);
    setSaveState('saving');
    try {
      const data = await schoolRequest<any>(
        token,
        schoolId,
        `cbt/exams/${encodeURIComponent(activeExam.id)}/save`,
        {
          method: 'POST',
          body: { answers: { [questionId]: optionIndex } },
        },
      );
      setAnswers(data.answers || {});
      setSaveState('saved');
      if (data.isFinalized) {
        setResult(data);
        exitFullscreenSafe();
      }
    } catch (err) {
      setSaveState('error');
      notify(err instanceof Error ? err.message : 'Jawaban belum tersimpan', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleFlagQuestion = (questionId: string) => {
    setFlaggedIds(prev => ({ ...prev, [questionId]: !prev[questionId] }));
  };

  const closeExam = () => {
    exitFullscreenSafe();
    setActiveExam(null);
    setConfirmExit(false);
    setConfirmSubmit(false);
    setDeadlineMs(0);
  };

  const activeQuestion = questions[questionIndex];
  const answeredCount = useMemo(
    () => questions.filter(q => answers[q.id] !== undefined).length,
    [questions, answers],
  );
  const flaggedCount = useMemo(
    () => questions.filter(q => flaggedIds[q.id]).length,
    [questions, flaggedIds],
  );
  const progressPct = questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  const filteredResults = useMemo(
    () => (resultsFilterExamId ? resultsList.filter(r => r.examId === resultsFilterExamId) : resultsList),
    [resultsList, resultsFilterExamId],
  );

  const exportResultsCsv = () => {
    downloadCsv(`hasil-cbt-${schoolId}.csv`, [
      ['No', 'NIS', 'Nama Siswa', 'Kelas', 'Ujian', 'Mapel', 'Nilai', 'Status', 'Waktu Selesai'],
      ...filteredResults.map((r, i) => [
        String(i + 1),
        r.nis || '—',
        r.studentName,
        r.classroomName,
        r.examTitle,
        r.subjectName,
        String(r.autoScore),
        r.isFinalized ? 'Selesai' : 'Berlangsung',
        r.submittedAt ? formatDateShort(r.submittedAt) : '—',
      ]),
    ]);
    notify('Laporan hasil ujian CSV berhasil diunduh.');
  };

  const activeExamsCount = exams.filter(e => e.isActive).length;

  return (
    <div className="max-w-6xl mx-auto space-y-3.5 pb-4 font-sans">
      {/* 1. TOP SEGMENTED SWITCHER: LMS E-LEARNING | UJIAN ONLINE CBT */}
      {canOpenLms && onOpenLms && (
        <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-1 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.12)] grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={onOpenLms}
            className="min-h-[42px] rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-[#F5F4FD] dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            LMS E-Learning
          </button>
          <button
            type="button"
            aria-current="page"
            className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7467F2] text-white text-xs font-bold shadow-xs cursor-default"
          >
            Ujian Online CBT
          </button>
        </div>
      )}

      {/* 2. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B52EA] via-[#6E63F0] to-[#8C7FF8] text-white px-4 py-4 sm:px-6 sm:py-5 shadow-[0_12px_28px_-14px_rgba(79,70,229,0.55)]">
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="min-w-0 max-w-[62%] sm:max-w-[65%]">
            <h1
              aria-label="Ujian Online CBT - Ujian berbasis komputer"
              className="font-sans text-[22px] sm:text-[26px] font-extrabold tracking-tight leading-tight"
            >
              Ujian Online CBT
            </h1>
            <p className="text-[12px] sm:text-sm text-indigo-100/95 leading-snug mt-1">
              {isStudent
                ? 'Ujian berbasis komputer dengan mode fokus, simpan otomatis, dan timer server.'
                : 'Pelaksanaan ujian berbasis komputer yang aman, terencana, dan efisien.'}
            </p>
          </div>
          <div className="shrink-0 -mr-2 -my-2">
            <CbtBannerArt className="w-[134px] h-[88px] sm:w-[180px] sm:h-[116px]" />
          </div>
        </div>
      </section>

      {/* 3. COMPACT EDUMORA AI BAR */}
      {canOpenAi && onOpenAi && (
        <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 px-3 py-2 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.12)] flex items-center gap-2.5">
          <EdumoraAiBotArt className="w-10 h-10 shrink-0" />
          <form
            onSubmit={e => {
              e.preventDefault();
              onOpenAi(
                aiQuery.trim() ||
                  (isStudent
                    ? 'Bantu saya mempersiapkan kisi-kisi belajar untuk ujian CBT.'
                    : 'Bantu susun kisi-kisi, soal HOTS, dan analisis hasil ujian CBT.'),
              );
            }}
            className="flex-1 min-w-0 flex items-center gap-1.5 rounded-full bg-[#F6F5FC] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 pl-3.5 pr-1 py-1"
          >
            <input
              type="text"
              value={aiQuery}
              onChange={e => setAiQuery(e.target.value)}
              placeholder="Tanya Edumora AI tentang ujian..."
              aria-label="Tanya Edumora AI tentang ujian"
              className="flex-1 min-w-0 bg-transparent text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Kirim pertanyaan ke Edumora AI"
              className="w-8 h-8 rounded-full bg-[#5B52EA] hover:bg-[#4B42D8] text-white flex items-center justify-center shrink-0 cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </section>
      )}

      {/* 4. QUICK ACCESS 4-TILE STRIP */}
      <section aria-label="Akses cepat CBT" className="grid grid-cols-4 gap-2">
        <button
          type="button"
          onClick={() => setModal('schedule')}
          className="min-h-[72px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 hover:border-indigo-300 px-1.5 py-2.5 shadow-[0_4px_12px_-8px_rgba(79,70,229,0.12)] flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-colors"
        >
          <Calendar className="w-5 h-5 text-[#5B52EA] dark:text-indigo-300 shrink-0" />
          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
            Jadwal Ujian
          </span>
        </button>

        <button
          type="button"
          onClick={() => void loadBankQuestions()}
          className="min-h-[72px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 hover:border-indigo-300 px-1.5 py-2.5 shadow-[0_4px_12px_-8px_rgba(79,70,229,0.12)] flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-colors"
        >
          <ClipboardList className="w-5 h-5 text-[#5B52EA] dark:text-indigo-300 shrink-0" />
          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
            {isStudent ? 'Kisi-Kisi' : 'Bank Soal'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => void loadResults('')}
          className="min-h-[72px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 hover:border-indigo-300 px-1.5 py-2.5 shadow-[0_4px_12px_-8px_rgba(79,70,229,0.12)] flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-colors"
        >
          <BarChart3 className="w-5 h-5 text-[#5B52EA] dark:text-indigo-300 shrink-0" />
          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
            Hasil Ujian
          </span>
        </button>

        <button
          type="button"
          onClick={() => setModal('settings')}
          className="min-h-[72px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 hover:border-indigo-300 px-1.5 py-2.5 shadow-[0_4px_12px_-8px_rgba(79,70,229,0.12)] flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-colors"
        >
          <Settings className="w-5 h-5 text-[#5B52EA] dark:text-indigo-300 shrink-0" />
          <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
            Pengaturan
          </span>
        </button>
      </section>

      {/* 5. DAFTAR UJIAN AKTIF */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#5B52EA]" />
            <h2 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">
              Daftar Ujian Aktif
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-[#5B52EA] dark:text-indigo-300 tabular-nums">
              {activeExamsCount} aktif · {exams.length} paket
            </span>
            {isStaff && (
              <button
                type="button"
                onClick={() => {
                  setNewClassId(classrooms[0]?.id || '');
                  setNewSubjectId(subjects[0]?.id || '');
                  setModal('create_exam');
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#5B52EA] hover:bg-[#4B42D8] text-white px-2.5 py-1 text-[11px] font-bold cursor-pointer transition-colors"
              >
                <Plus className="w-3 h-3" />
                <span>Buat Ujian</span>
              </button>
            )}
          </div>
        </div>

        {exams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-indigo-200 dark:border-slate-700 bg-white dark:bg-[#141c28] p-6 text-center text-xs text-slate-500 dark:text-slate-400">
            Belum ada paket ujian CBT yang tersedia pada sekolah ini.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {exams.map(exam => {
              const SubIcon = subjectIconFor(exam.subjectName);
              const finalized = isAttemptFinalized(exam.myAttempt);
              const inProgress = isAttemptInProgress(exam.myAttempt);
              const statusLabel = finalized
                ? `Selesai${typeof exam.myScore === 'number' ? ` · ${exam.myScore}` : ''}`
                : inProgress
                  ? 'Berlangsung'
                  : exam.isActive
                    ? 'Aktif'
                    : 'Nonaktif';
              const statusClass = finalized
                ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                : inProgress
                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  : exam.isActive
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';

              return (
                <article
                  key={exam.id}
                  data-record-id={exam.id}
                  className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.12)] flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    {/* Header row */}
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-xl bg-[#F1EFFE] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0">
                          <SubIcon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-bold text-[#5B52EA] dark:text-indigo-300 truncate">
                            {exam.subjectName || 'Mata Pelajaran'}
                          </div>
                          <h3 className="font-sans text-[14px] font-extrabold text-slate-900 dark:text-white leading-snug mt-0.5">
                            {exam.title}
                          </h3>
                        </div>
                      </div>
                      <span
                        className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md shrink-0 whitespace-nowrap ${statusClass}`}
                      >
                        {statusLabel}
                      </span>
                    </div>

                    {/* Class & Duration metadata */}
                    <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[11.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        <span>{exam.classroomName || 'Kelas'}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        <span>{exam.durationMinutes} Menit</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <FileText className="w-3.5 h-3.5 text-slate-400" />
                        <span>{exam.questionsCount ?? 0} Soal</span>
                      </span>
                    </div>

                    {/* Token Akses Bar (Role-differentiated!) */}
                    <div className="rounded-xl bg-[#F7F6FE] dark:bg-slate-900/80 border border-indigo-100/80 dark:border-slate-700 px-3 py-2 flex items-center justify-between gap-2">
                      <span className="text-[11.5px] font-semibold text-slate-600 dark:text-slate-300 shrink-0">
                        Token Akses:
                      </span>
                      {isStudent ? (
                        finalized ? (
                          <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                            Sudah Terverifikasi
                          </span>
                        ) : (
                          <input
                            aria-label={`Token ujian ${exam.title}`}
                            type="password"
                            autoComplete="off"
                            value={tokens[exam.id] || ''}
                            onChange={e => setTokens(prev => ({ ...prev, [exam.id]: e.target.value }))}
                            placeholder="Masukkan token"
                            className="min-w-0 flex-1 max-w-[155px] rounded-lg border border-indigo-200 dark:border-slate-600 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-300"
                          />
                        )
                      ) : (
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-xs font-extrabold tracking-wider text-[#5B52EA] dark:text-indigo-300 truncate">
                            {exam.token || '—'}
                          </span>
                          {exam.token && (
                            <button
                              type="button"
                              onClick={() => handleCopyToken(exam.id, exam.token)}
                              aria-label={`Salin token ${exam.token}`}
                              className="w-7 h-7 rounded-lg bg-white dark:bg-slate-800 border border-indigo-100 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-[#5B52EA] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                            >
                              {copiedId === exam.id ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Footer — Role Differentiated */}
                  <div className="pt-1 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>{isStudent ? 'Mode Layar Penuh Fokus' : `${exam.attemptsCount ?? 0} peserta selesai`}</span>
                      <span>{formatDateShort(exam.createdAt)}</span>
                    </div>

                    {isStudent ? (
                      <button
                        type="button"
                        disabled={!exam.isActive && !exam.myAttempt}
                        onClick={() => void handleStart(exam)}
                        className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7467F2] hover:from-[#4B42D8] hover:to-[#6356E0] disabled:opacity-45 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs cursor-pointer transition-all"
                      >
                        {finalized ? <CheckCircle2 className="w-4 h-4" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                        <span>
                          {finalized ? 'Lihat Hasil Ujian' : inProgress ? 'Lanjutkan Ujian' : 'Kerjakan Ujian'}
                        </span>
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          disabled={!exam.isActive}
                          onClick={() => void handleStart(exam)}
                          className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7467F2] hover:from-[#4B42D8] hover:to-[#6356E0] disabled:opacity-45 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Pratinjau Soal</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void loadResults(exam.id)}
                          className="min-h-[42px] rounded-xl bg-[#F4F3FF] dark:bg-indigo-950/60 hover:bg-[#EAE7FF] border border-indigo-200/80 dark:border-indigo-800 text-[#4F46E5] dark:text-indigo-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                          <span>Hasil ({exam.attemptsCount ?? 0})</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ================================================================== */}
      {/* FULLSCREEN EXAM RUNNER & TEACHER PREVIEW OVERLAY                   */}
      {/* ================================================================== */}
      {activeExam && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ujian"
          className="fixed inset-0 z-[70] flex flex-col bg-[#F4F6FD] dark:bg-[#0b0f17] text-slate-900 dark:text-slate-100"
        >
          {/* Focused Top App Bar */}
          <header className="shrink-0 z-20 bg-white/95 dark:bg-[#141c28]/95 backdrop-blur-md border-b border-indigo-100/80 dark:border-slate-800 px-3.5 sm:px-6 h-14 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                aria-label="Keluar dari halaman ujian"
                onClick={() => {
                  if (result || !isStudent) closeExam();
                  else setConfirmExit(true);
                }}
                className="w-9 h-9 rounded-xl bg-[#F4F3FF] dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-[#EAE7FF] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#3F37C9] dark:text-indigo-300 leading-tight truncate">
                  Edumora
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate leading-tight">
                  {schoolName} · {isStudent ? 'Mode Ujian Fokus' : 'Pratinjau Guru'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Keluar layar penuh' : 'Aktifkan layar penuh'}
                className="inline-flex items-center gap-1 rounded-xl border border-indigo-200/80 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-[11px] font-bold text-[#4F46E5] dark:text-indigo-300 cursor-pointer"
              >
                {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isFullscreen ? 'Keluar Fullscreen' : 'Layar Penuh'}</span>
              </button>
            </div>
          </header>

          {/* Main Focused Exam Scrollable Canvas */}
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-3xl mx-auto px-3.5 sm:px-6 py-3.5 pb-6 space-y-3">
              {/* Exit Confirmation Banner (Student) */}
              {confirmExit && (
                <div
                  role="alert"
                  className="rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs"
                >
                  <span className="font-semibold text-amber-950 dark:text-amber-200">
                    Jawaban tersimpan tetap aman dan dapat dilanjutkan sebelum batas waktu berakhir. Keluar sekarang?
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={closeExam}
                      className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 font-bold cursor-pointer"
                    >
                      Ya, Keluar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmExit(false)}
                      className="rounded-xl border border-amber-300 bg-white dark:bg-slate-900 px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Lanjutkan Ujian
                    </button>
                  </div>
                </div>
              )}

              {/* Offline Banner */}
              {offline && !result && (
                <div
                  role="alert"
                  className="rounded-2xl border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/50 px-3.5 py-2.5 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200"
                >
                  <WifiOff className="w-4 h-4 shrink-0" />
                  <span>
                    Koneksi terputus. Jawaban terakhir Anda sudah aman di server; sambungkan ulang internet sebelum waktu habis.
                  </span>
                </div>
              )}

              {/* Purple Exam Title Hero Card */}
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#5B52EA] via-[#6D62F0] to-[#8C7FF8] text-white px-4 py-3 shadow-[0_10px_24px_-12px_rgba(79,70,229,0.5)]">
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                      {React.createElement(subjectIconFor(activeExam.subjectName), { className: 'w-5 h-5 text-white' })}
                    </div>
                    <div className="min-w-0">
                      <h2 className="font-sans text-[14.5px] sm:text-base font-extrabold leading-snug">
                        {activeExam.title}
                      </h2>
                      <div className="text-[11px] text-indigo-100 mt-0.5 flex items-center flex-wrap gap-1.5">
                        <span>{activeExam.classroomName || 'Kelas'}</span>
                        <span aria-hidden="true">|</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          <span>Durasi: {activeExam.durationMinutes} Menit</span>
                        </span>
                      </div>
                    </div>
                  </div>
                  <GraduationCap className="w-11 h-11 text-white/25 shrink-0 hidden sm:block" />
                </div>
              </section>

              {/* RESULT SCREEN */}
              {result ? (
                <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-6 sm:p-8 text-center shadow-sm space-y-3">
                  <div className="w-16 h-16 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-10 h-10" />
                  </div>
                  <h3 className="font-sans text-lg font-extrabold text-slate-900 dark:text-white">
                    Ujian Berhasil Disubmit
                  </h3>
                  <div className="font-mono text-4xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {result.autoScore} <span className="text-lg text-slate-400">/ 100</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto leading-relaxed">
                    Hasil jawaban telah dikoreksi otomatis dan divalidasi oleh server Edumora serta tercatat pada audit log.
                  </p>
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={closeExam}
                      className="rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white px-5 py-2.5 text-xs font-bold cursor-pointer"
                    >
                      Kembali ke Daftar Ujian
                    </button>
                  </div>
                </section>
              ) : (
                <>
                  {/* TIMER & PROGRESS SPLIT CARD */}
                  <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3 shadow-xs grid grid-cols-2 gap-3 items-center">
                    <div className="flex items-center gap-2.5 pr-2 border-r border-slate-100 dark:border-slate-800">
                      <div
                        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          remainingSec <= 120
                            ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'bg-[#F1EFFE] text-[#5B52EA] dark:bg-indigo-950/70 dark:text-indigo-300'
                        }`}
                      >
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          Waktu Tersisa
                        </div>
                        <div
                          role="status"
                          className={`font-mono text-xl sm:text-2xl font-extrabold leading-tight tabular-nums ${
                            remainingSec <= 120
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {String(Math.floor(remainingSec / 60)).padStart(2, '0')}:
                          {String(remainingSec % 60).padStart(2, '0')}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-1 text-[11px]">
                        <span className="font-semibold text-slate-500 dark:text-slate-400">Progres</span>
                        <span className="font-extrabold text-[#5B52EA] dark:text-indigo-300 tabular-nums">
                          {progressPct}%
                        </span>
                      </div>
                      <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">
                        {answeredCount} dari {questions.length} soal
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#5B52EA] to-[#8C7FF8] transition-all"
                          style={{ width: `${progressPct}%` }}
                        />
                      </div>
                    </div>
                  </section>

                  {/* NAVIGASI NOMOR SOAL CARD */}
                  <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3 shadow-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white">Navigasi Soal</span>
                      <div className="flex items-center gap-3 text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                          Dijawab
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                          Ragu ({flaggedCount})
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2.5 h-2.5 rounded-full border border-slate-300 bg-white dark:bg-slate-900" />
                          Belum
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5 flex-1">
                        {(showAllNav ? questions : questions.slice(0, 12)).map((q, i) => {
                          const isCurrent = i === questionIndex;
                          const isFlagged = Boolean(flaggedIds[q.id]);
                          const isAnswered = answers[q.id] !== undefined;
                          return (
                            <button
                              key={q.id}
                              type="button"
                              aria-label={`Soal ${i + 1}${isFlagged ? ' ditandai ragu-ragu' : ''}${isAnswered ? ' sudah dijawab' : ''}`}
                              aria-current={isCurrent ? 'step' : undefined}
                              onClick={() => setQuestionIndex(i)}
                              className={`min-w-[38px] h-9 rounded-xl border text-xs font-extrabold tabular-nums transition-all cursor-pointer relative ${
                                isCurrent
                                  ? 'bg-[#5B52EA] border-[#5B52EA] text-white shadow-xs'
                                  : isFlagged
                                    ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-400 text-amber-800 dark:text-amber-200'
                                    : isAnswered
                                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-400 text-emerald-800 dark:text-emerald-200'
                                      : 'bg-white dark:bg-slate-900 border-indigo-100 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-indigo-300'
                              }`}
                            >
                              {i + 1}
                            </button>
                          );
                        })}
                      </div>
                      {questions.length > 12 && (
                        <button
                          type="button"
                          onClick={() => setShowAllNav(v => !v)}
                          aria-label="Tampilkan semua nomor soal"
                          className="w-9 h-9 rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#F6F5FC] dark:bg-slate-900 text-[#5B52EA] flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <LayoutGrid className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </section>

                  {/* ACTIVE QUESTION CARD */}
                  {activeQuestion && (
                    <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3.5">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-extrabold text-[#5B52EA] dark:text-indigo-300 tabular-nums">
                            Soal No. {questionIndex + 1}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                            · Bobot {activeQuestion.scoreWeight}
                          </span>
                        </div>
                        <button
                          type="button"
                          aria-pressed={Boolean(flaggedIds[activeQuestion.id])}
                          onClick={() => toggleFlagQuestion(activeQuestion.id)}
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                            flaggedIds[activeQuestion.id]
                              ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                              : 'bg-[#F8F7FC] dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-300'
                          }`}
                        >
                          <Bookmark
                            className={`w-3.5 h-3.5 ${flaggedIds[activeQuestion.id] ? 'fill-amber-500 text-amber-600' : ''}`}
                          />
                          <span>{flaggedIds[activeQuestion.id] ? 'Ditandai Ragu' : 'Tandai Ragu'}</span>
                        </button>
                      </div>

                      <p className="text-[15px] sm:text-base font-bold text-slate-900 dark:text-white leading-relaxed">
                        {activeQuestion.prompt}
                      </p>

                      <div role="radiogroup" aria-label={`Pilihan jawaban soal nomor ${questionIndex + 1}`} className="space-y-2">
                        {activeQuestion.options.map((opt, optIdx) => {
                          const selected = answers[activeQuestion.id] === optIdx;
                          const letter = String.fromCharCode(65 + optIdx);
                          return (
                            <label
                              key={optIdx}
                              className={`flex min-h-[48px] items-center gap-3 rounded-2xl border px-3.5 py-2 text-sm transition-all cursor-pointer ${
                                selected
                                  ? 'bg-[#F1EFFE] dark:bg-indigo-950/70 border-[#5B52EA] text-slate-900 dark:text-white font-bold shadow-2xs'
                                  : 'bg-white dark:bg-slate-900/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-[#FAF9FF] dark:hover:bg-slate-800'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`question_${activeQuestion.id}`}
                                checked={selected}
                                disabled={submitting || (isStudent && remainingSec <= 0)}
                                onChange={() => void handleSaveAnswer(activeQuestion.id, optIdx)}
                                className="sr-only"
                              />
                              <span
                                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 transition-colors ${
                                  selected
                                    ? 'bg-[#5B52EA] text-white'
                                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                                }`}
                              >
                                {letter}
                              </span>
                              <span className="flex-1 leading-snug">{opt}</span>
                            </label>
                          );
                        })}
                      </div>

                      {/* Teacher Preview AI helper (never shown during live student exam!) */}
                      {!isStudent && canOpenAi && onOpenAi && (
                        <div className="rounded-2xl bg-gradient-to-r from-[#F1EFFE] to-[#F7F5FF] dark:from-indigo-950/60 dark:to-slate-900 border border-indigo-100 dark:border-indigo-900/70 p-3 space-y-2">
                          <div className="flex items-center gap-2.5">
                            <EdumoraAiBotArt className="w-10 h-10 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-extrabold text-[#4F46E5] dark:text-indigo-300">
                                Edumora AI · Bantuan Pengajar
                              </div>
                              <div className="text-[11px] text-slate-600 dark:text-slate-300">
                                Butuh rubrik pembahasan atau variasi soal setara? Tanyakan di sini.
                              </div>
                            </div>
                          </div>
                          <form
                            onSubmit={e => {
                              e.preventDefault();
                              const promptText =
                                previewAiQuery.trim() ||
                                `Buat pembahasan singkat untuk soal: "${activeQuestion.prompt}"`;
                              closeExam();
                              onOpenAi(promptText);
                            }}
                            className="flex items-center gap-1.5 rounded-full bg-white dark:bg-slate-950 border border-indigo-200/80 dark:border-slate-700 pl-3 pr-1 py-1"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-[#5B52EA] shrink-0" />
                            <input
                              type="text"
                              value={previewAiQuery}
                              onChange={e => setPreviewAiQuery(e.target.value)}
                              placeholder="Tanya Edumora AI..."
                              aria-label="Tanya Edumora AI tentang soal ini"
                              className="flex-1 min-w-0 bg-transparent text-xs text-slate-800 dark:text-white focus:outline-none"
                            />
                            <button
                              type="submit"
                              aria-label="Kirim ke Edumora AI"
                              className="w-7 h-7 rounded-full bg-[#5B52EA] text-white flex items-center justify-center shrink-0 cursor-pointer"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </form>
                        </div>
                      )}
                    </section>
                  )}
                </>
              )}
            </div>
          </div>

          {/* PINNED BOTTOM NAVIGATION & SUBMIT BAR */}
          {!result && (
            <footer className="shrink-0 z-20 bg-white/95 dark:bg-[#141c28]/95 backdrop-blur-md border-t border-indigo-100/80 dark:border-slate-800 px-3.5 sm:px-6 py-2.5 shadow-[0_-6px_18px_-10px_rgba(79,70,229,0.16)]">
              <div className="max-w-3xl mx-auto space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 min-w-0">
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        saveState === 'error'
                          ? 'text-rose-500'
                          : saveState === 'saved'
                            ? 'text-emerald-600'
                            : 'text-[#5B52EA]'
                      }`}
                    />
                    <span className="truncate">
                      {isStudent
                        ? saveState === 'saving'
                          ? 'Menyimpan…'
                          : saveState === 'saved'
                            ? 'Tersimpan'
                            : saveState === 'error'
                              ? 'Gagal simpan'
                              : 'Auto-simpan'
                        : 'Mode Pratinjau'}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={questionIndex === 0}
                      onClick={() => setQuestionIndex(i => Math.max(0, i - 1))}
                      className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-indigo-200/80 dark:border-slate-700 bg-white dark:bg-[#141c28] disabled:opacity-40 px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>Sebelumnya</span>
                    </button>
                    <button
                      type="button"
                      disabled={questionIndex >= questions.length - 1}
                      onClick={() => setQuestionIndex(i => Math.min(questions.length - 1, i + 1))}
                      className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] disabled:opacity-40 text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <span>Berikutnya</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isStudent ? (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirmSubmit(true)}
                    className="w-full min-h-[44px] rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7467F2] hover:from-[#4B42D8] hover:to-[#6356E0] disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-all"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Kirim Jawaban</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={closeExam}
                    className="w-full min-h-[40px] rounded-xl border border-indigo-200 dark:border-slate-700 bg-[#F8F7FC] dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-xs font-extrabold cursor-pointer hover:bg-indigo-50"
                  >
                    Tutup Pratinjau Soal
                  </button>
                )}
              </div>
            </footer>
          )}

          {/* SUBMIT CONFIRMATION MODAL (BEFORE FINALIZING) */}
          {confirmSubmit && isStudent && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Konfirmasi pengiriman jawaban"
              className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100 dark:border-slate-800 p-5 shadow-2xl space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">
                      Kirim Jawaban Sekarang?
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                      Setelah dikirim, jawaban akan dikunci dan dinilai otomatis oleh server.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/50 p-2">
                    <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums">
                      {answeredCount}
                    </div>
                    <div className="text-[10.5px] font-semibold text-emerald-700/80 dark:text-emerald-300/80">
                      Dijawab
                    </div>
                  </div>
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/50 p-2">
                    <div className="text-lg font-extrabold text-amber-700 dark:text-amber-300 tabular-nums">
                      {flaggedCount}
                    </div>
                    <div className="text-[10.5px] font-semibold text-amber-700/80 dark:text-amber-300/80">
                      Ragu-ragu
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-100 dark:bg-slate-800 p-2">
                    <div className="text-lg font-extrabold text-slate-700 dark:text-slate-200 tabular-nums">
                      {Math.max(0, questions.length - answeredCount)}
                    </div>
                    <div className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">
                      Kosong
                    </div>
                  </div>
                </div>

                {flaggedCount > 0 && (
                  <p className="text-[11.5px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-xl px-3 py-2">
                    Masih ada {flaggedCount} soal yang ditandai ragu-ragu. Anda masih bisa memeriksanya sebelum mengirim.
                  </p>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirmSubmit(false)}
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Periksa Lagi
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSubmit(false)}
                    className="min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
                  >
                    {submitting ? 'Mengirim…' : 'Ya, Kirim Sekarang'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================================================================== */}
      {/* DASHBOARD MODALS: JADWAL / BANK SOAL / HASIL / PENGATURAN / BUAT   */}
      {/* ================================================================== */}
      {modal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg max-h-[86vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100 dark:border-slate-800 p-4 sm:p-5 shadow-2xl space-y-3.5">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
              <h3 className="font-sans text-sm font-extrabold text-slate-900 dark:text-white">
                {modal === 'schedule' && 'Jadwal Ujian Online CBT'}
                {modal === 'bank' && (isStudent ? 'Kisi-Kisi & Materi Persiapan' : 'Bank Soal CBT')}
                {modal === 'results' && 'Hasil & Nilai Ujian CBT'}
                {modal === 'settings' && 'Pengaturan Keamanan & Mode Ujian'}
                {modal === 'create_exam' && 'Buat Paket Ujian CBT Baru'}
              </h3>
              <button
                type="button"
                aria-label="Tutup dialog"
                onClick={() => setModal(null)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modal === 'schedule' && (
              <div className="space-y-2.5">
                {isStaff && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setNewClassId(classrooms[0]?.id || '');
                        setNewSubjectId(subjects[0]?.id || '');
                        setModal('create_exam');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#5B52EA] text-white px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Jadwalkan Ujian Baru</span>
                    </button>
                  </div>
                )}
                {exams.map(e => (
                  <div
                    key={e.id}
                    className="rounded-2xl bg-[#F7F6FE] dark:bg-slate-900 border border-indigo-100/80 dark:border-slate-700 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-[#5B52EA] dark:text-indigo-300">
                        {e.subjectName} · {e.classroomName}
                      </div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">{e.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {e.durationMinutes} Menit · {e.questionsCount ?? 0} Soal · {formatDateShort(e.createdAt)}
                      </div>
                    </div>
                    <span
                      className={`text-[10.5px] font-bold px-2 py-0.5 rounded-md shrink-0 ${
                        e.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {e.isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {modal === 'bank' && (
              <div className="space-y-2.5">
                {isStudent ? (
                  <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300">
                    <p>
                      Bank soal kunci jawaban hanya dapat diakses oleh guru. Pelajari ringkasan materi dan latihan tugas di LMS E-Learning untuk persiapan ujian.
                    </p>
                    {canOpenLms && onOpenLms && (
                      <button
                        type="button"
                        onClick={() => {
                          setModal(null);
                          onOpenLms();
                        }}
                        className="w-full rounded-xl bg-[#5B52EA] text-white py-2.5 text-xs font-bold cursor-pointer"
                      >
                        Buka Materi di LMS E-Learning
                      </button>
                    )}
                  </div>
                ) : loadingBank ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Memuat bank soal…</p>
                ) : bankQuestions.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Belum ada butir soal di bank soal.</p>
                ) : (
                  bankQuestions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="rounded-2xl bg-[#F7F6FE] dark:bg-slate-900 border border-indigo-100/80 dark:border-slate-700 p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-bold text-[#5B52EA] dark:text-indigo-300">
                          #{idx + 1} · {q.subjectName}
                        </span>
                        <span className="tabular-nums">Bobot {q.scoreWeight}</span>
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">{q.prompt}</div>
                      <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                        Kunci: {String.fromCharCode(65 + q.correctOptionIndex)}. {q.options[q.correctOptionIndex]}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {modal === 'results' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <select
                    aria-label="Filter hasil berdasarkan ujian"
                    value={resultsFilterExamId}
                    onChange={e => setResultsFilterExamId(e.target.value)}
                    className="flex-1 min-w-0 rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-800 dark:text-white"
                  >
                    <option value="">Semua Paket Ujian</option>
                    {exams.map(e => (
                      <option key={e.id} value={e.id}>
                        {e.title}
                      </option>
                    ))}
                  </select>
                  {isStaff && filteredResults.length > 0 && (
                    <button
                      type="button"
                      onClick={exportResultsCsv}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#5B52EA] text-white px-3 py-1.5 text-xs font-bold shrink-0 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>CSV</span>
                    </button>
                  )}
                </div>

                {loadingResults ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Memuat hasil ujian…</p>
                ) : filteredResults.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">Belum ada peserta yang menyelesaikan ujian ini.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredResults.map(res => (
                      <div key={res.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white truncate">{res.studentName}</div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {res.examTitle} · {res.classroomName}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-mono text-sm font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {res.autoScore}
                          </div>
                          <div className="text-[10.5px] text-slate-500">
                            {res.isFinalized ? 'Selesai' : 'Berlangsung'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {modal === 'settings' && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-[#F7F6FE] dark:bg-slate-900 border border-indigo-100/80 dark:border-slate-700 p-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#5B52EA]" />
                      <span>Mode Fullscreen Fokus Otomatis</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      Aktifkan layar penuh secara otomatis saat ujian dimulai agar peserta lebih fokus.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={autoFullscreenPref}
                    onClick={() => setAutoFullscreenPref(v => !v)}
                    className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                      autoFullscreenPref ? 'bg-[#5B52EA]' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                        autoFullscreenPref ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {isStaff && (
                  <div className="space-y-2">
                    <div className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                      Status Aktif Paket Ujian
                    </div>
                    {exams.map(e => (
                      <div
                        key={e.id}
                        className="rounded-xl border border-slate-100 dark:border-slate-800 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                      >
                        <span className="font-semibold text-slate-800 dark:text-slate-100 truncate">{e.title}</span>
                        <button
                          type="button"
                          disabled={togglingExamId === e.id}
                          onClick={() => void handleToggleExamActive(e)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold shrink-0 cursor-pointer ${
                            e.isActive
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {togglingExamId === e.id ? '…' : e.isActive ? 'Aktif' : 'Nonaktif'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {modal === 'create_exam' && isStaff && (
              <form onSubmit={handleCreateExam} className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Kelas</span>
                    <select
                      required
                      value={newClassId}
                      onChange={e => setNewClassId(e.target.value)}
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    >
                      {classrooms.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Mata Pelajaran</span>
                    <select
                      required
                      value={newSubjectId}
                      onChange={e => setNewSubjectId(e.target.value)}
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
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="Judul paket ujian CBT..."
                  className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-3 py-2 text-xs text-slate-800 dark:text-white"
                />
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Durasi (Menit)</span>
                    <input
                      type="number"
                      min={5}
                      max={180}
                      value={newDuration}
                      onChange={e => setNewDuration(e.target.value)}
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs text-slate-800 dark:text-white"
                    />
                  </label>
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300 space-y-1">
                    <span>Token (Opsional)</span>
                    <input
                      type="text"
                      value={newToken}
                      onChange={e => setNewToken(e.target.value)}
                      placeholder="Otomatis"
                      className="w-full rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-2 text-xs font-mono text-slate-800 dark:text-white"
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
                    disabled={creatingExam}
                    className="rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] disabled:opacity-50 text-white px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    {creatingExam ? 'Menyimpan…' : 'Aktifkan Ujian'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

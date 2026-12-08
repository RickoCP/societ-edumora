import React, { useEffect, useState } from 'react';
import { BarChart3, CheckCircle2, Clock, Plus, Power, Trash2, WifiOff } from 'lucide-react';
import { schoolRequest } from '../../services/apiClient.ts';

export interface CbtExamPaperItem {
  id: string;
  title: string;
  classroomId?: string;
  subjectId?: string;
  classroomName?: string;
  subjectName?: string;
  durationMinutes: number;
  token: string;
  isActive: boolean;
  questionsCount?: number;
  attemptsCount?: number;
  myAttempt?: {
    status?: 'FINALIZED' | 'IN_PROGRESS';
    isFinalized: boolean;
    autoScore: number;
    submittedAt?: string;
  } | 'FINALIZED' | 'IN_PROGRESS' | null;
}

interface CbtQuestionItem {
  id: string;
  subjectId?: string;
  subjectName?: string;
  prompt: string;
  options: string[];
  scoreWeight: number;
  correctOptionIndex?: number;
}

interface CbtWorkspaceProps {
  token: string;
  schoolId: string;
  role: string;
  exams: CbtExamPaperItem[];
  classrooms?: Array<{ id: string; name: string }>;
  subjects?: Array<{ id: string; name: string; code: string }>;
  notify: (message: string, type?: 'success' | 'error') => void;
  onRefresh?: () => void;
}

const isFinalizedAttempt = (attempt: CbtExamPaperItem['myAttempt']) =>
  typeof attempt === 'string' ? attempt === 'FINALIZED' : Boolean(attempt?.isFinalized);

export default function CbtWorkspace({
  token,
  schoolId,
  role,
  exams,
  classrooms = [],
  subjects = [],
  notify,
  onRefresh,
}: CbtWorkspaceProps) {
  const isStudent = role === 'STUDENT';
  const canAuthor = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'TEACHER', 'HOMEROOM_TEACHER', 'PLATFORM_SUPER_ADMIN'].includes(role);
  const canDelete = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(role);

  const [viewMode, setViewMode] = useState<'exams' | 'bank'>('exams');
  const [tokens, setTokens] = useState<Record<string, string>>({});
  const [activeExam, setActiveExam] = useState<CbtExamPaperItem | null>(null);
  const [questions, setQuestions] = useState<CbtQuestionItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [activeTokenInput, setActiveTokenInput] = useState('');
  const [result, setResult] = useState<{ autoScore: number; submittedAt?: string } | null>(null);
  const [deadlineMs, setDeadlineMs] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [startingExamId, setStartingExamId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [autoSubmittedExamId, setAutoSubmittedExamId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));

  // Educator management state
  const [bankQuestions, setBankQuestions] = useState<CbtQuestionItem[]>([]);
  const [managingBusy, setManagingBusy] = useState(false);
  const [confirmDeleteExamId, setConfirmDeleteExamId] = useState<string | null>(null);
  const [confirmDeleteQuestionId, setConfirmDeleteQuestionId] = useState<string | null>(null);
  const [showCreateExam, setShowCreateExam] = useState(false);
  const [showCreateQuestion, setShowCreateQuestion] = useState(false);
  const [attemptsModal, setAttemptsModal] = useState<{ examTitle: string; questionsCount: number; attempts: any[] } | null>(null);

  const [examForm, setExamForm] = useState({
    title: '',
    classroomId: '',
    subjectId: '',
    durationMinutes: 45,
    token: '',
    isActive: true,
    questionIds: [] as string[],
  });

  const [qForm, setQForm] = useState({
    subjectId: '',
    prompt: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctOptionIndex: 0,
    scoreWeight: 20,
  });

  const loadQuestionBank = async () => {
    if (!canAuthor || !token || !schoolId) return;
    try {
      const data = await schoolRequest<CbtQuestionItem[]>(token, schoolId, 'cbt/questions');
      setBankQuestions(Array.isArray(data) ? data : []);
    } catch {
      // ignore on read-only fallback
    }
  };

  useEffect(() => {
    if (canAuthor) void loadQuestionBank();
  }, [canAuthor, token, schoolId]);

  useEffect(() => {
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  useEffect(() => {
    if (!deadlineMs || !activeExam || result) return;
    const tick = () => setRemainingSec(Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000)));
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [deadlineMs, activeExam, result]);

  useEffect(() => {
    if (
      isStudent &&
      activeExam &&
      !result &&
      deadlineMs > 0 &&
      remainingSec === 0 &&
      !submitting &&
      autoSubmittedExamId !== activeExam.id
    ) {
      setAutoSubmittedExamId(activeExam.id);
      void handleSubmit(true);
    }
  }, [isStudent, activeExam, result, deadlineMs, remainingSec, submitting, autoSubmittedExamId]);

  const handleStart = async (exam: CbtExamPaperItem) => {
    if (!token || !schoolId || startingExamId) return;
    setStartingExamId(exam.id);
    setResult(null);
    setAnswers({});
    setQuestionIndex(0);
    setConfirmSubmit(false);
    setConfirmExit(false);
    setSaveState('idle');
    setAutoSubmittedExamId(null);

    const examToken = isStudent ? tokens[exam.id]?.trim() || '' : exam.token || '';
    if (isStudent && !examToken && !exam.myAttempt) {
      setStartingExamId(null);
      notify('Masukkan token ujian dari pengawas terlebih dahulu.', 'error');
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
            `cbt/exams/${encodeURIComponent(exam.id)}/questions`,
            examToken ? { headers: { 'X-Exam-Token': examToken } } : undefined,
          );

      setActiveExam(exam);
      setQuestions(data.questions || []);
      setAnswers(data.answers || {});
      if (data.isFinalized) {
        setResult(data);
      }
      const ms = isStudent
        ? Date.parse(data.deadlineAt) - Date.parse(data.serverNow)
        : Math.max(1, exam.durationMinutes) * 60_000;
      setRemainingSec(Math.max(0, Math.ceil(ms / 1000)));
      setDeadlineMs(Date.now() + Math.max(0, ms));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memulai ujian CBT', 'error');
    } finally {
      setStartingExamId(null);
    }
  };

  const handleSaveAnswer = async (questionId: string, optionIndex: number) => {
    if (!isStudent) {
      setAnswers(prev => ({ ...prev, [questionId]: optionIndex }));
      return;
    }
    if (!activeExam || submitting || remainingSec <= 0) return;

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
        onRefresh?.();
      }
    } catch (err) {
      setSaveState('error');
      notify(err instanceof Error ? err.message : 'Jawaban belum tersimpan', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (autoExpired = false) => {
    if (!token || !schoolId || !activeExam || submitting || !isStudent) return;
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
      onRefresh?.();
      notify(
        autoExpired
          ? `Waktu ujian habis — jawaban otomatis difinalisasi! Nilai: ${data.autoScore}/100`
          : `Ujian berhasil disubmit! Nilai otomatis: ${data.autoScore}/100`,
        'success',
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal submit ujian', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (managingBusy) return;
    setManagingBusy(true);
    try {
      await schoolRequest(token, schoolId, 'cbt/exams', {
        method: 'POST',
        body: {
          title: examForm.title.trim(),
          classroomId: examForm.classroomId,
          subjectId: examForm.subjectId,
          durationMinutes: Number(examForm.durationMinutes) || 45,
          token: examForm.token.trim() || undefined,
          questionIds: examForm.questionIds,
          isActive: examForm.isActive,
        },
      });
      notify('Paket ujian CBT berhasil dibuat!', 'success');
      setShowCreateExam(false);
      setExamForm({ title: '', classroomId: classrooms[0]?.id || '', subjectId: subjects[0]?.id || '', durationMinutes: 45, token: '', isActive: true, questionIds: [] });
      onRefresh?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal membuat paket ujian', 'error');
    } finally {
      setManagingBusy(false);
    }
  };

  const handleToggleExamActive = async (exam: CbtExamPaperItem) => {
    if (managingBusy) return;
    setManagingBusy(true);
    try {
      await schoolRequest(token, schoolId, `cbt/exams/${encodeURIComponent(exam.id)}`, {
        method: 'PATCH',
        body: { isActive: !exam.isActive },
      });
      notify(`Paket ujian "${exam.title}" ${exam.isActive ? 'dinonaktifkan' : 'diaktifkan'}.`, 'success');
      onRefresh?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal mengubah status ujian', 'error');
    } finally {
      setManagingBusy(false);
    }
  };

  const handleDeleteExam = async (examId: string) => {
    setConfirmDeleteExamId(null);
    setManagingBusy(true);
    try {
      await schoolRequest(token, schoolId, `cbt/exams/${encodeURIComponent(examId)}`, { method: 'DELETE' });
      notify('Paket ujian berhasil dihapus.', 'success');
      onRefresh?.();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menghapus paket ujian', 'error');
    } finally {
      setManagingBusy(false);
    }
  };

  const handleOpenAttempts = async (exam: CbtExamPaperItem) => {
    try {
      const data = await schoolRequest<any>(token, schoolId, `cbt/exams/${encodeURIComponent(exam.id)}/attempts`);
      setAttemptsModal({
        examTitle: data.exam?.title || exam.title,
        questionsCount: data.exam?.questionsCount ?? exam.questionsCount ?? 0,
        attempts: data.attempts || [],
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memuat rekap nilai CBT', 'error');
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (managingBusy) return;
    const options = [qForm.optA, qForm.optB, qForm.optC, qForm.optD].map(o => o.trim()).filter(Boolean);
    if (options.length < 2) {
      notify('Minimal 2 pilihan jawaban wajib diisi.', 'error');
      return;
    }
    setManagingBusy(true);
    try {
      await schoolRequest(token, schoolId, 'cbt/questions', {
        method: 'POST',
        body: {
          subjectId: qForm.subjectId,
          prompt: qForm.prompt.trim(),
          options,
          correctOptionIndex: Math.min(qForm.correctOptionIndex, options.length - 1),
          scoreWeight: Number(qForm.scoreWeight) || 20,
        },
      });
      notify('Butir soal berhasil ditambahkan ke Bank Soal!', 'success');
      setShowCreateQuestion(false);
      setQForm({ subjectId: subjects[0]?.id || '', prompt: '', optA: '', optB: '', optC: '', optD: '', correctOptionIndex: 0, scoreWeight: 20 });
      void loadQuestionBank();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menambah butir soal', 'error');
    } finally {
      setManagingBusy(false);
    }
  };

  const handleDeleteQuestion = async (qId: string) => {
    setConfirmDeleteQuestionId(null);
    setManagingBusy(true);
    try {
      await schoolRequest(token, schoolId, `cbt/questions/${encodeURIComponent(qId)}`, { method: 'DELETE' });
      notify('Soal berhasil dihapus dari Bank Soal.', 'success');
      void loadQuestionBank();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menghapus soal', 'error');
    } finally {
      setManagingBusy(false);
    }
  };

  const closeExam = () => {
    setActiveExam(null);
    setConfirmExit(false);
    setConfirmSubmit(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-xl font-bold tracking-tight text-stone-900 dark:text-slate-100">
            Ujian berbasis komputer (CBT)
          </h1>
          <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
            Ujian dengan proteksi token, simpan otomatis per soal, batas waktu diverifikasi server, dan finalisasi otomatis saat waktu habis.
          </p>
        </div>

        {canAuthor && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setViewMode('exams')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${viewMode === 'exams' ? 'bg-indigo-950 text-white dark:bg-indigo-600' : 'text-stone-600 dark:text-slate-300'}`}
              >
                Paket Ujian ({exams.length})
              </button>
              <button
                type="button"
                onClick={() => setViewMode('bank')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${viewMode === 'bank' ? 'bg-indigo-950 text-white dark:bg-indigo-600' : 'text-stone-600 dark:text-slate-300'}`}
              >
                Bank Soal ({bankQuestions.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setExamForm(f => ({ ...f, classroomId: f.classroomId || classrooms[0]?.id || '', subjectId: f.subjectId || subjects[0]?.id || '' }));
                setShowCreateExam(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-950 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-900 dark:bg-indigo-600"
            >
              <Plus className="w-3.5 h-3.5" /> Buat Paket Ujian
            </button>
            <button
              type="button"
              onClick={() => {
                setQForm(f => ({ ...f, subjectId: f.subjectId || subjects[0]?.id || '' }));
                setShowCreateQuestion(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-900 hover:bg-indigo-100 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200"
            >
              <Plus className="w-3.5 h-3.5" /> Tambah Soal
            </button>
          </div>
        )}
      </div>

      {viewMode === 'bank' && canAuthor ? (
        <div className="space-y-3">
          {bankQuestions.length === 0 ? (
            <div className="rounded-2xl border border-[#e8e3d8] bg-white p-6 text-center text-xs text-stone-500 dark:border-slate-800 dark:bg-[#141c28]">
              Belum ada soal di Bank Soal sekolah ini. Klik "Tambah Soal" untuk memulai.
            </div>
          ) : (
            bankQuestions.map((q, idx) => (
              <div key={q.id} className="rounded-2xl border border-[#e8e3d8] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {q.subjectName || 'Mata Pelajaran'} · Bobot {q.scoreWeight}
                    </span>
                    <p className="mt-1.5 text-sm font-bold text-stone-900 dark:text-white">
                      {idx + 1}. {q.prompt}
                    </p>
                  </div>
                  {canDelete && (
                    confirmDeleteQuestionId === q.id ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button type="button" onClick={() => void handleDeleteQuestion(q.id)} className="rounded bg-rose-600 px-2 py-1 text-[10px] font-bold text-white">Hapus</button>
                        <button type="button" onClick={() => setConfirmDeleteQuestionId(null)} className="rounded border px-2 py-1 text-[10px]">Batal</button>
                      </div>
                    ) : (
                      <button type="button" onClick={() => setConfirmDeleteQuestionId(q.id)} className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600" title="Hapus Soal">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>
                <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                  {q.options.map((opt, oIdx) => (
                    <div
                      key={oIdx}
                      className={`rounded-lg border px-2.5 py-1.5 ${
                        q.correctOptionIndex === oIdx
                          ? 'border-emerald-300 bg-emerald-50 font-semibold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                          : 'border-stone-200 bg-stone-50 text-stone-700 dark:border-slate-700 dark:bg-slate-800/50 dark:text-slate-300'
                      }`}
                    >
                      {String.fromCharCode(65 + oIdx)}. {opt} {q.correctOptionIndex === oIdx ? '✓' : ''}
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      ) : exams.length === 0 ? (
        <div className="rounded-2xl border border-[#e8e3d8] bg-white p-6 text-center text-sm text-stone-500 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-400">
          Belum ada paket ujian CBT yang aktif pada sekolah ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {exams.map(exam => {
            const finalized = isFinalizedAttempt(exam.myAttempt);
            return (
              <div
                key={exam.id}
                data-record-id={exam.id}
                className="flex flex-col justify-between rounded-2xl border border-[#e8e3d8] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                      {exam.subjectName}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                        exam.isActive
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-stone-200 bg-stone-100 text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {exam.isActive ? 'AKTIF' : 'NONAKTIF'}
                    </span>
                  </div>

                  <div className="mt-2 text-sm font-bold text-stone-900 dark:text-slate-100">
                    {exam.title}
                  </div>
                  <div className="mt-0.5 text-xs text-stone-500 dark:text-slate-400 tabular-nums">
                    {exam.classroomName} · {exam.durationMinutes} Menit
                    {!isStudent && typeof exam.attemptsCount === 'number' ? ` · ${exam.attemptsCount} selesai` : ''}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-stone-200 bg-stone-50 p-2.5 text-xs dark:border-slate-700 dark:bg-slate-800/70">
                    <span className="font-medium text-stone-600 dark:text-slate-300">Token Akses:</span>
                    {isStudent ? (
                      <input
                        aria-label={`Token ujian ${exam.title}`}
                        type="password"
                        autoComplete="off"
                        value={tokens[exam.id] || ''}
                        onChange={e => setTokens(prev => ({ ...prev, [exam.id]: e.target.value }))}
                        className="min-w-0 w-28 rounded-lg border border-stone-300 bg-white p-2 text-xs text-stone-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                        placeholder={finalized ? 'Sudah selesai' : 'Token guru'}
                      />
                    ) : (
                      <span className="font-mono font-bold tracking-wider text-indigo-700 dark:text-indigo-300">
                        {exam.token}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-4 space-y-2 border-t border-stone-100 pt-3 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-stone-500 dark:text-slate-400 tabular-nums">
                      {exam.questionsCount ?? 0} Butir Soal
                    </span>
                    <button
                      type="button"
                      disabled={startingExamId === exam.id || (isStudent && !exam.isActive && !exam.myAttempt)}
                      onClick={() => void handleStart(exam)}
                      className="rounded-xl bg-indigo-950 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-900 disabled:opacity-50 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                    >
                      {startingExamId === exam.id
                        ? 'Memuat…'
                        : isStudent
                          ? finalized
                            ? 'Lihat hasil'
                            : exam.myAttempt
                              ? 'Lanjutkan ujian'
                              : 'Mulai ujian'
                          : 'Pratinjau soal'}
                    </button>
                  </div>

                  {canAuthor && (
                    <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={managingBusy}
                          onClick={() => void handleToggleExamActive(exam)}
                          className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-200"
                        >
                          <Power className="w-3 h-3" /> {exam.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleOpenAttempts(exam)}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50/70 px-2 py-1 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-200"
                        >
                          <BarChart3 className="w-3 h-3" /> Rekap Nilai
                        </button>
                      </div>
                      {canDelete && (
                        confirmDeleteExamId === exam.id ? (
                          <span className="inline-flex items-center gap-1">
                            <button type="button" onClick={() => void handleDeleteExam(exam.id)} className="rounded bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">Hapus</button>
                            <button type="button" onClick={() => setConfirmDeleteExamId(null)} className="rounded border px-2 py-0.5 text-[10px]">Batal</button>
                          </span>
                        ) : (
                          <button type="button" onClick={() => setConfirmDeleteExamId(exam.id)} className="rounded p-1 text-stone-400 hover:text-rose-600" title="Hapus Paket Ujian">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Buat Paket Ujian CBT */}
      {showCreateExam && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreateExam} className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-5 space-y-3 border border-stone-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <h2 className="text-base font-serif font-bold">Buat Paket Ujian CBT Baru</h2>
            <input required minLength={3} value={examForm.title} onChange={e => setExamForm({ ...examForm, title: e.target.value })} placeholder="Judul ujian (mis: PTS Matematika Semester Ganjil) *" className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800" />
            <div className="grid grid-cols-2 gap-2.5">
              <select required value={examForm.classroomId} onChange={e => setExamForm({ ...examForm, classroomId: e.target.value })} className="rounded-xl border p-2.5 text-xs dark:bg-slate-800">
                <option value="">Pilih kelas *</option>
                {classrooms.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select required value={examForm.subjectId} onChange={e => setExamForm({ ...examForm, subjectId: e.target.value })} className="rounded-xl border p-2.5 text-xs dark:bg-slate-800">
                <option value="">Pilih mapel *</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input type="number" min={5} max={300} required value={examForm.durationMinutes} onChange={e => setExamForm({ ...examForm, durationMinutes: Number(e.target.value) })} placeholder="Durasi (menit)" className="rounded-xl border p-2.5 text-xs dark:bg-slate-800" />
              <input type="text" value={examForm.token} onChange={e => setExamForm({ ...examForm, token: e.target.value })} placeholder="Token (kosong = otomatis)" className="rounded-xl border p-2.5 text-xs font-mono uppercase dark:bg-slate-800" />
            </div>
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input type="checkbox" checked={examForm.isActive} onChange={e => setExamForm({ ...examForm, isActive: e.target.checked })} />
              Langsung aktifkan ujian untuk siswa
            </label>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold">Pilih Butir Soal dari Bank Soal ({examForm.questionIds.length} dipilih)</p>
              <div className="max-h-40 overflow-y-auto rounded-xl border p-2 space-y-1.5 dark:border-slate-700">
                {bankQuestions.length === 0 ? (
                  <p className="text-[11px] text-stone-500 p-2">Belum ada soal di Bank Soal. Anda bisa menambahkan soal terlebih dahulu.</p>
                ) : (
                  bankQuestions.map(q => {
                    const checked = examForm.questionIds.includes(q.id);
                    return (
                      <label key={q.id} className="flex items-start gap-2 text-xs p-1.5 rounded hover:bg-stone-50 dark:hover:bg-slate-800 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => setExamForm(f => ({
                            ...f,
                            questionIds: checked ? f.questionIds.filter(x => x !== q.id) : [...f.questionIds, q.id],
                          }))}
                          className="mt-0.5"
                        />
                        <span className="line-clamp-2">{q.prompt} <em className="text-stone-400">({q.subjectName})</em></span>
                      </label>
                    );
                  })
                )}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <button type="button" onClick={() => setShowCreateExam(false)} className="rounded-xl border px-3.5 py-2 text-xs">Batal</button>
              <button type="submit" disabled={managingBusy} className="rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-indigo-600">
                {managingBusy ? 'Menyimpan…' : 'Simpan Paket Ujian'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Tambah Soal Bank Soal */}
      {showCreateQuestion && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleCreateQuestion} className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-5 space-y-3 border border-stone-200 dark:border-slate-700 max-h-[90vh] overflow-y-auto">
            <h2 className="text-base font-serif font-bold">Tambah Soal ke Bank Soal CBT</h2>
            <div className="grid grid-cols-2 gap-2.5">
              <select required value={qForm.subjectId} onChange={e => setQForm({ ...qForm, subjectId: e.target.value })} className="rounded-xl border p-2.5 text-xs dark:bg-slate-800">
                <option value="">Pilih mapel *</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <input type="number" min={1} max={100} required value={qForm.scoreWeight} onChange={e => setQForm({ ...qForm, scoreWeight: Number(e.target.value) })} placeholder="Bobot skor" className="rounded-xl border p-2.5 text-xs dark:bg-slate-800" />
            </div>
            <textarea required minLength={5} rows={3} value={qForm.prompt} onChange={e => setQForm({ ...qForm, prompt: e.target.value })} placeholder="Tuliskan pertanyaan soal *" className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800" />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input required value={qForm.optA} onChange={e => setQForm({ ...qForm, optA: e.target.value })} placeholder="Opsi A *" className="rounded-xl border p-2 text-xs dark:bg-slate-800" />
              <input required value={qForm.optB} onChange={e => setQForm({ ...qForm, optB: e.target.value })} placeholder="Opsi B *" className="rounded-xl border p-2 text-xs dark:bg-slate-800" />
              <input value={qForm.optC} onChange={e => setQForm({ ...qForm, optC: e.target.value })} placeholder="Opsi C" className="rounded-xl border p-2 text-xs dark:bg-slate-800" />
              <input value={qForm.optD} onChange={e => setQForm({ ...qForm, optD: e.target.value })} placeholder="Opsi D" className="rounded-xl border p-2 text-xs dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Kunci Jawaban Benar</label>
              <select value={qForm.correctOptionIndex} onChange={e => setQForm({ ...qForm, correctOptionIndex: Number(e.target.value) })} className="w-full rounded-xl border p-2.5 text-xs dark:bg-slate-800">
                <option value={0}>Opsi A</option>
                <option value={1}>Opsi B</option>
                <option value={2}>Opsi C</option>
                <option value={3}>Opsi D</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t">
              <button type="button" onClick={() => setShowCreateQuestion(false)} className="rounded-xl border px-3.5 py-2 text-xs">Batal</button>
              <button type="submit" disabled={managingBusy} className="rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 dark:bg-indigo-600">
                {managingBusy ? 'Menyimpan…' : 'Simpan Soal'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Rekap Hasil & Nilai Siswa */}
      {attemptsModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full p-5 space-y-4 border border-stone-200 dark:border-slate-700 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-base font-serif font-bold">Rekap Hasil CBT: {attemptsModal.examTitle}</h2>
                <p className="text-xs text-stone-500">{attemptsModal.attempts.length} peserta tercatat · {attemptsModal.questionsCount} butir soal</p>
              </div>
              <button type="button" onClick={() => setAttemptsModal(null)} className="text-xs text-stone-500 hover:underline">Tutup</button>
            </div>
            {attemptsModal.attempts.length === 0 ? (
              <p className="py-6 text-center text-xs text-stone-500">Belum ada siswa yang mengerjakan paket ujian ini.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b text-[10px] uppercase text-stone-500">
                      <th className="py-2 pr-3">Siswa</th>
                      <th className="py-2 pr-3">NIS</th>
                      <th className="py-2 pr-3">Status</th>
                      <th className="py-2 pr-3">Terjawab</th>
                      <th className="py-2 text-right">Nilai</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-slate-800">
                    {attemptsModal.attempts.map(a => (
                      <tr key={a.id}>
                        <td className="py-2 pr-3 font-semibold">{a.studentName}</td>
                        <td className="py-2 pr-3 font-mono text-stone-500">{a.studentNis}</td>
                        <td className="py-2 pr-3">
                          <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${a.isFinalized ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                            {a.isFinalized ? 'SELESAI' : 'MENGERJAKAN'}
                          </span>
                        </td>
                        <td className="py-2 pr-3 font-mono">{a.answeredCount}/{attemptsModal.questionsCount}</td>
                        <td className="py-2 text-right font-mono font-bold text-indigo-700 dark:text-indigo-300">{a.autoScore}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {activeExam && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Ujian CBT ${activeExam.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4 backdrop-blur-xs"
        >
          <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-y-auto rounded-2xl border border-[#e8e3d8] bg-white p-5 sm:p-6 shadow-2xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-start justify-between gap-3 border-b border-stone-200 pb-3 dark:border-slate-800">
              <div>
                <h2 className="font-serif text-base font-bold text-stone-900 dark:text-white">
                  {activeExam.title}
                </h2>
                <div className="text-xs text-stone-500 dark:text-slate-400">
                  {activeExam.subjectName} · {activeExam.classroomName}
                </div>
              </div>
              {isStudent && !result ? (
                confirmExit ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={closeExam}
                      className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                    >
                      Keluar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmExit(false)}
                      className="rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-medium dark:border-slate-700"
                    >
                      Lanjutkan
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmExit(true)}
                    className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    Keluar
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={closeExam}
                  className="rounded-lg border border-stone-200 px-2.5 py-1 text-xs font-medium text-stone-600 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Tutup
                </button>
              )}
            </div>

            {offline && isStudent && !result && (
              <div
                role="alert"
                className="mt-3 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
              >
                <WifiOff className="h-4 w-4 shrink-0" />
                <span>Koneksi terputus. Jawaban tersimpan di server hingga soal terakhir yang terkonfirmasi.</span>
              </div>
            )}

            <div className="mt-4">
              {result ? (
                <div className="py-8 text-center space-y-3">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-emerald-200 bg-emerald-100 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div className="text-lg font-bold text-stone-900 dark:text-white">Ujian Selesai &amp; Tersimpan!</div>
                  <div className="font-mono text-3xl font-extrabold text-indigo-700 dark:text-indigo-400 tabular-nums">
                    Nilai: {result.autoScore} / 100
                  </div>
                  <p className="text-xs text-stone-500 dark:text-slate-400">
                    Hasil jawaban telah dikoreksi otomatis oleh server dan dicatat ke audit log.
                  </p>
                  <button
                    type="button"
                    onClick={closeExam}
                    className="mt-3 rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-900 dark:bg-indigo-600"
                  >
                    Kembali ke Portal
                  </button>
                </div>
              ) : questions.length === 0 ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-sm font-semibold text-stone-700 dark:text-slate-200">
                    Belum ada butir soal pada paket ujian ini.
                  </p>
                  <button
                    type="button"
                    onClick={closeExam}
                    className="rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-900 dark:bg-indigo-600"
                  >
                    Tutup
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium tabular-nums">
                      Soal {questionIndex + 1}/{questions.length}
                    </span>
                    <div className="flex items-center gap-3">
                      {isStudent && (
                        <span className="text-xs text-stone-500 dark:text-slate-400">
                          {saveState === 'saving'
                            ? 'Menyimpan jawaban…'
                            : saveState === 'saved'
                              ? 'Tersimpan di server'
                              : saveState === 'error'
                                ? 'Gagal menyimpan, coba pilih ulang'
                                : 'Simpan otomatis aktif'}
                        </span>
                      )}
                      <span
                        role="status"
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-sm font-bold tabular-nums ${
                          remainingSec <= 120
                            ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                            : 'border-stone-200 bg-stone-50 text-stone-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100'
                        }`}
                      >
                        <Clock className="h-3.5 w-3.5" />
                        {Math.floor(remainingSec / 60)}:{String(remainingSec % 60).padStart(2, '0')}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {questions.map((q, i) => (
                      <button
                        type="button"
                        key={q.id}
                        aria-label={`Soal ${i + 1}`}
                        aria-current={i === questionIndex ? 'step' : undefined}
                        onClick={() => setQuestionIndex(i)}
                        className={`touch-target rounded-lg border px-3 text-xs font-semibold tabular-nums transition ${
                          i === questionIndex
                            ? 'border-indigo-950 bg-indigo-950 text-white dark:border-indigo-500 dark:bg-indigo-600'
                            : answers[q.id] !== undefined
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                              : 'border-stone-300 bg-white text-stone-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {i + 1}
                      </button>
                    ))}
                  </div>

                  {questions.map(
                    (q, qIdx) =>
                      qIdx === questionIndex && (
                        <div
                          key={q.id}
                          className="rounded-xl border border-stone-200 bg-stone-50/70 p-4 dark:border-slate-700 dark:bg-slate-800/50"
                        >
                          <div className="mb-3 flex items-start justify-between gap-2 text-sm font-bold text-stone-900 dark:text-white">
                            <span>Soal No. {qIdx + 1}: {q.prompt}</span>
                            <span className="shrink-0 rounded-md bg-stone-200/70 px-2 py-0.5 font-mono text-[11px] font-semibold text-stone-700 dark:bg-slate-700 dark:text-slate-200">
                              Bobot {q.scoreWeight}
                            </span>
                          </div>
                          <div className="space-y-2">
                            {q.options.map((opt, optIdx) => {
                              const isCorrectKey = !isStudent && q.correctOptionIndex === optIdx;
                              return (
                                <label
                                  key={optIdx}
                                  className={`flex min-h-[44px] cursor-pointer items-center justify-between gap-2.5 rounded-xl border p-2.5 text-xs transition-colors ${
                                    answers[q.id] === optIdx
                                      ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-950 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-100'
                                      : isCorrectKey
                                        ? 'border-emerald-400 bg-emerald-50/70 text-emerald-950 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100'
                                        : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                                  }`}
                                >
                                  <span className="flex items-center gap-2.5">
                                    <input
                                      type="radio"
                                      name={`question_${q.id}`}
                                      checked={answers[q.id] === optIdx}
                                      disabled={isStudent ? (submitting || remainingSec <= 0) : false}
                                      onChange={() => void handleSaveAnswer(q.id, optIdx)}
                                      className="text-indigo-600"
                                    />
                                    <span>{opt}</span>
                                  </span>
                                  {isCorrectKey && (
                                    <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                      Kunci Jawaban
                                    </span>
                                  )}
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ),
                  )}

                  <div className="flex justify-between gap-2">
                    <button
                      type="button"
                      className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold dark:border-slate-700"
                      disabled={questionIndex === 0}
                      onClick={() => setQuestionIndex(i => i - 1)}
                    >
                      Sebelumnya
                    </button>
                    <button
                      type="button"
                      className="rounded-xl border border-stone-300 px-4 py-2 text-xs font-semibold dark:border-slate-700"
                      disabled={questionIndex >= questions.length - 1}
                      onClick={() => setQuestionIndex(i => i + 1)}
                    >
                      Berikutnya
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-3 dark:border-slate-800">
                    <span className="text-xs text-stone-500 dark:text-slate-400 tabular-nums">
                      Tersimpan {Object.keys(answers).length} dari {questions.length} butir
                      {remainingSec === 0 ? ' · Waktu habis, kirim hasil' : ''}
                    </span>
                    {isStudent && (
                      confirmSubmit ? (
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-medium text-amber-800 dark:text-amber-300">
                            Kirim jawaban final sekarang?
                          </span>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => void handleSubmit(false)}
                            className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            Ya, kirim sekarang
                          </button>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => setConfirmSubmit(false)}
                            className="rounded-xl border border-stone-300 px-3 py-2 text-xs font-medium dark:border-slate-700"
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => setConfirmSubmit(true)}
                          className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-emerald-700"
                        >
                          Kirim Jawaban &amp; Selesai
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

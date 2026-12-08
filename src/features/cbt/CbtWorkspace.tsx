import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, WifiOff } from 'lucide-react';
import { schoolRequest } from '../../services/apiClient.ts';

export interface CbtExamPaperItem {
  id: string;
  title: string;
  classroomName?: string;
  subjectName?: string;
  durationMinutes: number;
  token: string;
  isActive: boolean;
  questionsCount?: number;
  myAttempt?: {
    isFinalized: boolean;
    autoScore: number;
  } | null;
}

interface CbtQuestionItem {
  id: string;
  prompt: string;
  options: string[];
  scoreWeight: number;
}

interface CbtWorkspaceProps {
  token: string;
  schoolId: string;
  role: string;
  exams: CbtExamPaperItem[];
  notify: (message: string, type?: 'success' | 'error') => void;
}

export default function CbtWorkspace({ token, schoolId, role, exams, notify }: CbtWorkspaceProps) {
  const isStudent = role === 'STUDENT';
  const [tokens, setTokens] = useState<Record<string, string>>({});
  const [activeExam, setActiveExam] = useState<CbtExamPaperItem | null>(null);
  const [questions, setQuestions] = useState<CbtQuestionItem[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [activeTokenInput, setActiveTokenInput] = useState('');
  const [result, setResult] = useState<{ autoScore: number; submittedAt?: string } | null>(null);
  const [deadlineMs, setDeadlineMs] = useState(0);
  const [remainingSec, setRemainingSec] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const [offline, setOffline] = useState(() => (typeof navigator !== 'undefined' ? !navigator.onLine : false));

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

  const handleStart = async (exam: CbtExamPaperItem) => {
    if (!token || !schoolId) return;
    setResult(null);
    setAnswers({});
    setQuestionIndex(0);
    setConfirmSubmit(false);
    setConfirmExit(false);
    setSaveState('idle');

    const examToken = isStudent ? tokens[exam.id]?.trim() || '' : exam.token;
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
      }
      const ms = isStudent
        ? Date.parse(data.deadlineAt) - Date.parse(data.serverNow)
        : exam.durationMinutes * 60_000;
      setRemainingSec(Math.max(0, Math.ceil(ms / 1000)));
      setDeadlineMs(Date.now() + Math.max(0, ms));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memulai ujian CBT', 'error');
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
      }
    } catch (err) {
      setSaveState('error');
      notify(err instanceof Error ? err.message : 'Jawaban belum tersimpan', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async () => {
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
      notify(`Ujian berhasil disubmit! Nilai otomatis: ${data.autoScore}/100`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal submit ujian', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const closeExam = () => {
    setActiveExam(null);
    setConfirmExit(false);
    setConfirmSubmit(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-xl font-bold tracking-tight text-stone-900 dark:text-slate-100">
          Ujian berbasis komputer
        </h1>
        <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
          Ujian dengan proteksi token, simpan otomatis per soal, batas waktu diverifikasi server, dan finalisasi otomatis saat waktu habis.
        </p>
      </div>

      {exams.length === 0 ? (
        <div className="rounded-2xl border border-[#e8e3d8] bg-white p-6 text-center text-sm text-stone-500 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-400">
          Belum ada paket ujian CBT yang aktif pada sekolah ini.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {exams.map(exam => (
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
                      placeholder="Token guru"
                    />
                  ) : (
                    <span className="font-mono font-bold tracking-wider text-indigo-700 dark:text-indigo-300">
                      {exam.token}
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3 dark:border-slate-800">
                <span className="font-mono text-[11px] text-stone-500 dark:text-slate-400 tabular-nums">
                  {exam.questionsCount} Butir Soal
                </span>
                <button
                  type="button"
                  disabled={!exam.isActive && !exam.myAttempt}
                  onClick={() => void handleStart(exam)}
                  className="rounded-xl bg-indigo-950 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-900 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                >
                  {isStudent ? (exam.myAttempt?.isFinalized ? 'Lihat hasil' : 'Mulai ujian') : 'Pratinjau soal'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeExam && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ujian"
          className="fixed inset-0 z-[60] overflow-y-auto bg-[#fbf8f1] p-3 text-stone-900 dark:bg-[#0b111b] dark:text-slate-100 sm:p-6"
        >
          <div className="mx-auto w-full max-w-3xl space-y-4 rounded-2xl border border-[#e8e3d8] bg-white p-4 shadow-lg dark:border-slate-800 dark:bg-[#141c28] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3 dark:border-slate-800">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
                  {isStudent ? 'Ujian berlangsung' : 'Pratinjau soal'}
                </div>
                <h2 className="mt-0.5 font-serif text-base font-bold text-stone-900 dark:text-white">
                  {activeExam.title}
                </h2>
              </div>
              {confirmExit ? (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-amber-800 dark:text-amber-300">
                    Jawaban tersimpan tetap dapat dilanjutkan sebelum batas waktu.
                  </span>
                  <button
                    type="button"
                    onClick={closeExam}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white"
                  >
                    Ya, keluar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmExit(false)}
                    className="rounded-lg border border-stone-300 px-3 py-1.5 font-medium dark:border-slate-700"
                  >
                    Lanjutkan ujian
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (result || !isStudent) closeExam();
                    else setConfirmExit(true);
                  }}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-semibold text-stone-600 hover:bg-stone-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Tutup
                </button>
              )}
            </div>

            {offline && !result && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200"
              >
                <WifiOff className="h-4 w-4 shrink-0" />
                Koneksi terputus. Jawaban terakhir Anda yang berhasil tersimpan aman di server; sambungkan ulang internet sebelum batas waktu habis.
              </div>
            )}

            {result ? (
              <div className="space-y-3 py-8 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-serif text-lg font-bold text-stone-900 dark:text-white">
                  Ujian Berhasil Disubmit
                </h3>
                <div className="font-mono text-3xl font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {result.autoScore} / 100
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
                        <div className="mb-3 text-sm font-bold text-stone-900 dark:text-white">
                          Soal No. {qIdx + 1}: {q.prompt}
                        </div>
                        <div className="space-y-2">
                          {q.options.map((opt, optIdx) => (
                            <label
                              key={optIdx}
                              className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 text-xs transition-colors ${
                                answers[q.id] === optIdx
                                  ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-950 dark:border-indigo-400 dark:bg-indigo-950/60 dark:text-indigo-100'
                                  : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                              }`}
                            >
                              <input
                                type="radio"
                                name={`question_${q.id}`}
                                checked={answers[q.id] === optIdx}
                                disabled={submitting || remainingSec <= 0}
                                onChange={() => void handleSaveAnswer(q.id, optIdx)}
                                className="text-indigo-600"
                              />
                              <span>{opt}</span>
                            </label>
                          ))}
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
                          onClick={() => void handleSubmit()}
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
      )}
    </div>
  );
}

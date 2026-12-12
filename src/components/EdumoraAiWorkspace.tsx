import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  Copy,
  Download,
  FileCheck2,
  FilePlus2,
  FileText,
  GraduationCap,
  Languages,
  Layers,
  LayoutGrid,
  Lightbulb,
  MessageSquare,
  Mic,
  Pencil,
  Printer,
  RefreshCw,
  Save,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { TabId } from '../app/navigation.ts';

export type AiTaskType =
  | 'ask'
  | 'summary'
  | 'questions'
  | 'rpp'
  | 'grades'
  | 'report'
  | 'ideas'
  | 'translate'
  | 'admin';

export interface StructuredQuestionDraft {
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  scoreWeight: number;
}

export interface AiQuotaSnapshot {
  planCode: string;
  planName: string;
  month: string;
  used: number;
  limit: number;
  remaining: number;
  percentUsed: number;
  budgetedTokens: number;
  monthlyTokenBudget: number;
  hasKnowledgeHub: boolean;
  hasLms: boolean;
  hasCbt: boolean;
  aiConfigured: boolean;
  demoMode: boolean;
}

export interface SavedAiDraft {
  id: string;
  schoolId: string;
  title: string;
  taskType: AiTaskType | string;
  subject: string;
  gradeLevel: string;
  prompt: string;
  content: string;
  structuredQuestions: StructuredQuestionDraft[];
  status: 'DRAFT' | 'REVIEWED' | 'PUBLISHED' | string;
  publishedTarget?: string | null;
  reviewedAt?: string | null;
  createdAt: string;
}

interface EdumoraAiWorkspaceProps {
  token: string;
  schoolId: string;
  schoolName?: string;
  userRole: string;
  roleLabel?: string;
  userName: string;
  planModules: string[];
  classrooms: Array<{ id: string; name: string; gradeLevel?: string | number }>;
  subjects: Array<{ id: string; name: string; code?: string }>;
  onNavigate?: (tab: TabId) => void;
  onPublishedRefresh?: () => void | Promise<void>;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

type SubTab = 'ask' | 'create' | 'tools' | 'history';
type PublishTarget = 'lms_module' | 'lms_assignment' | 'cbt_question';

const FEATURE_TOOLS: Array<{
  id: AiTaskType;
  title: string;
  subtitle: string;
  starterPrompt: string;
  icon: React.ComponentType<{ className?: string }>;
  tileBg: string;
  iconBox: string;
}> = [
  {
    id: 'summary',
    title: 'Rangkuman Materi',
    subtitle: 'Ringkas materi pelajaran',
    starterPrompt: 'Buatkan rangkuman materi pecahan senilai yang mudah dipahami siswa lengkap dengan contoh sehari-hari.',
    icon: BookOpen,
    tileBg: 'bg-violet-50/75 dark:bg-violet-950/30 border-violet-100/90 dark:border-violet-900/50',
    iconBox: 'bg-violet-100 text-violet-700 dark:bg-violet-900/70 dark:text-violet-300',
  },
  {
    id: 'questions',
    title: 'Buat Soal',
    subtitle: 'Pilihan ganda, isian, uraian',
    starterPrompt: 'Susun 4 soal pilihan ganda beserta kunci jawaban untuk mengevaluasi pemahaman konsep inti kelas ini.',
    icon: ClipboardList,
    tileBg: 'bg-sky-50/75 dark:bg-sky-950/30 border-sky-100/90 dark:border-sky-900/50',
    iconBox: 'bg-sky-100 text-sky-700 dark:bg-sky-900/70 dark:text-sky-300',
  },
  {
    id: 'rpp',
    title: 'Susun Rencana Pembelajaran',
    subtitle: 'RPP/Modul ajar',
    starterPrompt: 'Susun RPP / Modul Ajar ringkas 2 x 35 menit berdiferensiasi sesuai Kurikulum Merdeka lengkap dengan KKTP.',
    icon: Layers,
    tileBg: 'bg-emerald-50/75 dark:bg-emerald-950/30 border-emerald-100/90 dark:border-emerald-900/50',
    iconBox: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/70 dark:text-emerald-300',
  },
  {
    id: 'grades',
    title: 'Analisis Nilai',
    subtitle: 'Interpretasi & saran tindak lanjut',
    starterPrompt: 'Bantu analisis sebaran nilai kelas, rencana remedial dan pengayaan, serta draf catatan deskripsi rapor.',
    icon: BarChart3,
    tileBg: 'bg-amber-50/75 dark:bg-amber-950/30 border-amber-100/90 dark:border-amber-900/50',
    iconBox: 'bg-amber-100 text-amber-700 dark:bg-amber-900/70 dark:text-amber-300',
  },
  {
    id: 'report',
    title: 'Buat Laporan',
    subtitle: 'Notulensi, berita acara, rekap kegiatan',
    starterPrompt: 'Buat draf notulensi rapat evaluasi pembelajaran bulanan lengkap dengan poin tindak lanjut guru.',
    icon: FileText,
    tileBg: 'bg-indigo-50/75 dark:bg-indigo-950/30 border-indigo-100/90 dark:border-indigo-900/50',
    iconBox: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/70 dark:text-indigo-300',
  },
  {
    id: 'ideas',
    title: 'Ide Pembelajaran',
    subtitle: 'Metode & aktivitas menarik',
    starterPrompt: 'Berikan 3 ide aktivitas belajar kelompok yang aktif, menyenangkan, dan ramah untuk kelas dengan kemampuan beragam.',
    icon: Lightbulb,
    tileBg: 'bg-fuchsia-50/70 dark:bg-fuchsia-950/30 border-fuchsia-100/90 dark:border-fuchsia-900/50',
    iconBox: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-900/70 dark:text-fuchsia-300',
  },
  {
    id: 'translate',
    title: 'Terjemahkan Teks',
    subtitle: 'Dukungan multi-bahasa',
    starterPrompt: 'Terjemahkan panduan kegiatan belajar dan pengumuman orang tua berikut ke Bahasa Inggris yang santun.',
    icon: Languages,
    tileBg: 'bg-purple-50/75 dark:bg-purple-950/30 border-purple-100/90 dark:border-purple-900/50',
    iconBox: 'bg-purple-100 text-purple-700 dark:bg-purple-900/70 dark:text-purple-300',
  },
  {
    id: 'admin',
    title: 'Asisten Administrasi',
    subtitle: 'Surat, pengumuman, atau template sekolah',
    starterPrompt: 'Susun surat edaran resmi sekolah mengenai jadwal pembagian rapor dan pertemuan orang tua semester ini.',
    icon: Sparkles,
    tileBg: 'bg-slate-50/90 dark:bg-slate-800/60 border-slate-200/80 dark:border-slate-700/70',
    iconBox: 'bg-violet-100 text-violet-700 dark:bg-violet-900/60 dark:text-violet-300',
  },
];

const QUICK_CHIPS: Array<{ label: string; taskType: AiTaskType; prompt: string }> = [
  {
    label: 'Buat RPP singkat',
    taskType: 'rpp',
    prompt: 'Buatkan RPP singkat / Modul Ajar Kurikulum Merdeka 2 JP lengkap dengan diferensiasi dan asesmen formatif.',
  },
  {
    label: 'Ide aktivitas kelas',
    taskType: 'ideas',
    prompt: 'Berikan ide aktivitas literasi dan diskusi kelompok kreatif yang bisa langsung diterapkan di kelas.',
  },
  {
    label: 'Rumus soal matematika',
    taskType: 'questions',
    prompt: 'Susun 4 soal latihan matematika pilihan ganda beserta kunci jawaban dan pembahasannya.',
  },
  {
    label: 'Bantu susun rapor',
    taskType: 'grades',
    prompt: 'Bantu susun draf narasi deskripsi rapor yang positif, spesifik, dan sesuai capaian pembelajaran siswa.',
  },
];

function formatRelativeTimeId(iso?: string): string {
  if (!iso) return 'Baru saja';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const now = new Date();
  const timeStr = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
  if (d.toDateString() === now.toDateString()) return `Hari ini, ${timeStr}`;
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return `Kemarin, ${timeStr}`;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

/** Friendly 3D-styled Edumora AI Robot SVG (left side of hero) */
function EdumoraAiRobotArt() {
  return (
    <svg
      viewBox="0 0 112 112"
      fill="none"
      aria-hidden="true"
      className="w-20 h-20 sm:w-28 sm:h-28 shrink-0 drop-shadow-[0_12px_18px_rgba(30,10,80,0.35)] select-none"
    >
      <defs>
        <linearGradient id="aiBotHead" x1="20" y1="14" x2="88" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </linearGradient>
        <linearGradient id="aiBotVisor" x1="28" y1="30" x2="78" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </linearGradient>
        <linearGradient id="aiBotBody" x1="30" y1="70" x2="82" y2="108" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
      </defs>
      {/* Antenna */}
      <line x1="54" y1="18" x2="54" y2="9" stroke="#E0E7FF" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="54" cy="8" r="4.5" fill="#FDE68A" />
      {/* Side ear pods */}
      <rect x="17" y="38" width="9" height="18" rx="4.5" fill="#A5B4FC" />
      <rect x="82" y="38" width="9" height="18" rx="4.5" fill="#A5B4FC" />
      {/* Head */}
      <rect x="23" y="18" width="62" height="50" rx="22" fill="url(#aiBotHead)" />
      {/* Face visor */}
      <rect x="31" y="29" width="46" height="28" rx="13" fill="url(#aiBotVisor)" />
      {/* Happy curved eyes & smile */}
      <path d="M40 42 Q44 36 48 42" stroke="#C4B5FD" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M60 42 Q64 36 68 42" stroke="#C4B5FD" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M49 48 Q54 53 59 48" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      {/* Waving arm */}
      <path d="M81 82 C92 78 97 68 99 58" stroke="#EEF2FF" strokeWidth="10" strokeLinecap="round" />
      <circle cx="100" cy="56" r="5" fill="#FFFFFF" />
      {/* Left arm */}
      <path d="M28 84 C20 88 18 96 20 104" stroke="#E0E7FF" strokeWidth="10" strokeLinecap="round" />
      {/* Body */}
      <path d="M31 73 C31 69 35 66 39 66 H69 C73 66 77 69 77 73 L81 108 H27 L31 73 Z" fill="url(#aiBotBody)" />
      {/* Edumora hexagon chest emblem */}
      <polygon points="54,78 62,82.5 62,91.5 54,96 46,91.5 46,82.5" fill="#6D28D9" />
      <polygon points="54,82 58.5,84.5 58.5,89.5 54,92 49.5,89.5 49.5,84.5" fill="#FFFFFF" />
    </svg>
  );
}

/** Sparkling Laptop + Books SVG (right side of hero) */
function EdumoraAiLaptopArt() {
  return (
    <svg
      viewBox="0 0 132 104"
      fill="none"
      aria-hidden="true"
      className="w-28 h-22 sm:w-36 sm:h-28 shrink-0 drop-shadow-[0_12px_18px_rgba(30,10,80,0.3)] select-none"
    >
      <defs>
        <linearGradient id="aiLapScreen" x1="48" y1="16" x2="116" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="50%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="aiLeaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>
      {/* Green leaves behind books */}
      <path d="M35 64 C20 52 20 34 33 22 C41 36 44 50 35 64 Z" fill="url(#aiLeaf)" />
      <path d="M42 64 C44 48 52 38 60 32 C58 46 53 56 42 64 Z" fill="#4ADE80" />
      {/* Stacked books */}
      <rect x="12" y="60" width="44" height="11" rx="5.5" fill="#FDE68A" />
      <rect x="8" y="73" width="50" height="12" rx="6" fill="#C4B5FD" />
      {/* Laptop body */}
      <path d="M52 20 C52 16 55 13 59 13 H113 C117 13 120 16 120 20 L114 68 C114 71 111 74 107 74 H54 C50 74 47 71 48 68 L52 20 Z" fill="#EEF2FF" />
      <path d="M56 22 C56 19.5 58 17.5 60.5 17.5 H110 C112.5 17.5 114.5 19.5 114 22 L109 65 C109 67.5 107 69.5 104.5 69.5 H57.5 C55 69.5 53 67.5 53.5 65 L56 22 Z" fill="url(#aiLapScreen)" />
      {/* Laptop base */}
      <path d="M36 74 H116 C119 74 121 76 120 79 L116 86 C115 88 113 89 110 89 H38 C35 89 33 87 34 84 L36 74 Z" fill="#DDD6FE" />
      {/* Sparkles on laptop screen */}
      <path d="M84 30 L86.8 38.2 L95 41 L86.8 43.8 L84 52 L81.2 43.8 L73 41 L81.2 38.2 Z" fill="#FFFFFF" />
      <path d="M71 49 L72.5 53.5 L77 55 L72.5 56.5 L71 61 L69.5 56.5 L65 55 L69.5 53.5 Z" fill="#FDE68A" />
    </svg>
  );
}

export default function EdumoraAiWorkspace({
  token,
  schoolId,
  schoolName,
  userRole,
  roleLabel,
  userName,
  planModules,
  classrooms,
  subjects,
  onNavigate,
  notify,
}: EdumoraAiWorkspaceProps) {
  const [subTab, setSubTab] = useState<SubTab>('ask');
  const [taskType, setTaskType] = useState<AiTaskType>('ask');
  const [prompt, setPrompt] = useState(() => {
    const context = sessionStorage.getItem('edumora.ai.context');
    sessionStorage.removeItem('edumora.ai.context');
    return context
      ? `Berdasarkan konteks "${context}", berikan rekomendasi praktis dan langkah tindak lanjut terbaik.`
      : '';
  });
  const [subject, setSubject] = useState(() => subjects[0]?.name || 'Matematika');
  const [gradeLevel, setGradeLevel] = useState('5');
  const [studentNeeds, setStudentNeeds] = useState('Diferensiasi kesiapan belajar murid di kelas');
  const [targetLanguage, setTargetLanguage] = useState('Bahasa Inggris');
  const [showContextParams, setShowContextParams] = useState(false);

  // Generation & editable review state
  const [generating, setGenerating] = useState(false);
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [lastPublishedInfo, setLastPublishedInfo] = useState<{ target: PublishTarget; label: string } | null>(null);
  const [resultTitle, setResultTitle] = useState('');
  const [resultText, setResultText] = useState('');
  const [isEditingResult, setIsEditingResult] = useState(false);
  const [resultStatus, setResultStatus] = useState<'DRAFT' | 'REVIEWED' | 'PUBLISHED'>('DRAFT');
  const [resultMode, setResultMode] = useState('');
  const [resultSources, setResultSources] = useState<Array<{ id: string; title: string }>>([]);
  const [structuredQuestions, setStructuredQuestions] = useState<StructuredQuestionDraft[]>([]);
  const [copied, setCopied] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [listeningVoice, setListeningVoice] = useState(false);

  // SaaS Quota & History
  const [quota, setQuota] = useState<AiQuotaSnapshot | null>(null);
  const [drafts, setDrafts] = useState<SavedAiDraft[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [historyFilter, setHistoryFilter] = useState<'ALL' | 'DRAFT' | 'REVIEWED' | 'PUBLISHED'>('ALL');

  // Publish Review Modal (Teacher review before publishing to LMS / Bank Soal / Modul Ajar)
  const [publishTarget, setPublishTarget] = useState<PublishTarget | null>(null);
  const [publishClassroomId, setPublishClassroomId] = useState(classrooms[0]?.id || '');
  const [publishSubjectId, setPublishSubjectId] = useState(subjects[0]?.id || '');
  const [publishTitle, setPublishTitle] = useState('');
  const [publishDescription, setPublishDescription] = useState('');
  const [publishDueDate, setPublishDueDate] = useState(() => {
    const d = new Date(Date.now() + 7 * 24 * 3600 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [publishMaxScore, setPublishMaxScore] = useState(100);
  const [publishQuestions, setPublishQuestions] = useState<StructuredQuestionDraft[]>([]);
  const [teacherReviewed, setTeacherReviewed] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const composerRef = useRef<HTMLTextAreaElement>(null);

  const canPublishLms = planModules.includes('M09') && classrooms.length > 0 && subjects.length > 0;
  const canPublishCbt = planModules.includes('M10') && subjects.length > 0;

  useEffect(() => {
    if (subjects.length > 0 && !subjects.some(s => s.name === subject)) {
      setSubject(subjects[0].name);
    }
    if (classrooms.length > 0 && !publishClassroomId) {
      setPublishClassroomId(classrooms[0].id);
    }
    if (subjects.length > 0 && !publishSubjectId) {
      setPublishSubjectId(subjects[0].id);
    }
  }, [classrooms, subjects, subject, publishClassroomId, publishSubjectId]);

  const loadQuotaAndDrafts = async () => {
    if (!token) return;
    setLoadingMeta(true);
    try {
      const [qRes, dRes] = await Promise.all([
        fetch('/api/v1/ai/quota', { headers: { Authorization: `Bearer ${token}` } }),
        fetch(`/api/v1/ai/drafts${schoolId ? `?schoolId=${encodeURIComponent(schoolId)}` : ''}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (qRes.ok) {
        const qJson = await qRes.json();
        if (qJson?.data) setQuota(qJson.data);
      }
      if (dRes.ok) {
        const dJson = await dRes.json();
        if (Array.isArray(dJson?.data)) setDrafts(dJson.data);
      }
    } catch {
      // Keep UI responsive even if network flickers
    } finally {
      setLoadingMeta(false);
    }
  };

  useEffect(() => {
    void loadQuotaAndDrafts();
  }, [token, schoolId]);

  const handleGenerate = async (override?: { prompt?: string; taskType?: AiTaskType }) => {
    const activePrompt = (override?.prompt ?? prompt).trim();
    const activeTask = override?.taskType ?? taskType;
    if (!activePrompt) {
      notify('Tuliskan pertanyaan atau perintah untuk Edumora AI terlebih dahulu.', 'error');
      composerRef.current?.focus();
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch('/api/v1/ai/generate-pedagogical-advice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          prompt: activePrompt,
          subject,
          gradeLevel: Number(gradeLevel) || 5,
          studentNeeds,
          schoolId: schoolId || undefined,
          taskType: activeTask,
          targetLanguage: activeTask === 'translate' ? targetLanguage : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(data.error?.message || 'Gagal menghasilkan respon Edumora AI.', 'error');
        return;
      }

      const d = data.data;
      setResultText(d.advice || '');
      const toolLabel = FEATURE_TOOLS.find(t => t.id === activeTask)?.title || 'Hasil Edumora AI';
      const conciseTitle = activePrompt.length > 52 ? `${activePrompt.slice(0, 52)}…` : activePrompt;
      setResultTitle(`${toolLabel}: ${conciseTitle}`);
      setActiveDraftId(null);
      setLastPublishedInfo(null);
      setResultStatus('DRAFT');
      setIsEditingResult(false);
      setResultMode(
        `${d.sourceMode === 'AI' ? 'Model AI Aktif' : 'Mode Demo Terstruktur'} · ${
          d.retrievalMode === 'SEMANTIC' ? 'RAG Semantik' : 'Referensi Sekolah'
        }`,
      );
      setResultSources(Array.isArray(d.sources) ? d.sources : []);
      setStructuredQuestions(Array.isArray(d.structuredQuestions) ? d.structuredQuestions : []);
      if (d.quota) setQuota(d.quota);
      notify('Hasil Edumora AI siap ditinjau sebelum disimpan atau dipublikasikan.');
    } catch {
      notify('Koneksi ke layanan Edumora AI gagal.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleCopyResult = async () => {
    if (!resultText) return;
    try {
      await navigator.clipboard.writeText(resultText);
      setCopied(true);
      notify('Hasil AI berhasil disalin ke papan klip.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notify('Gagal menyalin otomatis. Gunakan mode Edit untuk menyalin teks.', 'error');
    }
  };

  const handleSaveDraft = async (nextStatus?: 'DRAFT' | 'REVIEWED' | 'PUBLISHED', publishedTarget?: string) => {
    if (!resultText.trim() || !schoolId) {
      notify('Belum ada hasil AI untuk disimpan.', 'error');
      return null;
    }
    setSavingDraft(true);
    const statusToSave = nextStatus || (isEditingResult ? 'REVIEWED' : resultStatus);
    try {
      if (activeDraftId) {
        const res = await fetch(`/api/v1/ai/drafts/${encodeURIComponent(activeDraftId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            title: resultTitle.trim() || 'Draf Edumora AI',
            content: resultText,
            status: statusToSave,
            ...(publishedTarget ? { publishedTarget } : {}),
          }),
        });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) {
          notify(j.error?.message || 'Gagal memperbarui draf tersimpan.', 'error');
          return null;
        }
        setResultStatus(j.data.status);
        setDrafts(prev => prev.map(item => (item.id === j.data.id ? j.data : item)));
        notify(
          statusToSave === 'PUBLISHED'
            ? 'Status draf diperbarui menjadi Dipublikasikan.'
            : 'Perubahan draf AI berhasil disimpan.',
        );
        return j.data as SavedAiDraft;
      }

      const res = await fetch('/api/v1/ai/drafts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          schoolId,
          title: resultTitle.trim() || 'Draf Edumora AI',
          content: resultText,
          taskType,
          subject,
          gradeLevel,
          prompt,
          structuredQuestions,
          status: statusToSave,
          ...(publishedTarget ? { publishedTarget } : {}),
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) {
        notify(j.error?.message || 'Gagal menyimpan hasil AI.', 'error');
        return null;
      }
      setActiveDraftId(j.data.id);
      setResultStatus(j.data.status);
      setDrafts(prev => [j.data, ...prev]);
      notify('Hasil AI berhasil disimpan ke Riwayat Percakapan & Draf.');
      return j.data as SavedAiDraft;
    } catch {
      notify('Gagal menghubungi server saat menyimpan draf.', 'error');
      return null;
    } finally {
      setSavingDraft(false);
    }
  };

  const handleDeleteDraft = async (id: string) => {
    try {
      const res = await fetch(`/api/v1/ai/drafts/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        notify('Gagal menghapus draf.', 'error');
        return;
      }
      setDrafts(prev => prev.filter(d => d.id !== id));
      if (activeDraftId === id) setActiveDraftId(null);
      notify('Riwayat draf berhasil dihapus.');
    } catch {
      notify('Koneksi ke server gagal.', 'error');
    }
  };

  const handleExportResult = (format: 'doc' | 'txt') => {
    if (!resultText.trim()) return;
    const safeName = (resultTitle || 'hasil-edumora-ai')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .slice(0, 48);
    if (format === 'doc') {
      const esc = (s: string) =>
        s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('\n', '<br/>');
      const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(
        resultTitle || 'Edumora AI',
      )}</title></head><body style="font-family:Arial,sans-serif;line-height:1.6;padding:24px;"><h2>${esc(
        resultTitle || 'Hasil Edumora AI',
      )}</h2><p style="color:#555;font-size:12px;">${esc(schoolName || 'Sekolah')} · ${esc(
        subject,
      )} · Kelas ${esc(gradeLevel)} · Disusun oleh ${esc(userName)}</p><hr/><div>${esc(resultText)}</div></body></html>`;
      const url = URL.createObjectURL(new Blob([html], { type: 'application/msword;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName}.doc`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify('Hasil AI berhasil diekspor ke dokumen Word (.doc).');
    } else {
      const textDoc = `${resultTitle || 'Hasil Edumora AI'}\n${schoolName || ''} | ${subject} | Kelas ${gradeLevel}\n\n${resultText}\n`;
      const url = URL.createObjectURL(new Blob([textDoc], { type: 'text/plain;charset=utf-8' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeName}.txt`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify('Hasil AI berhasil diekspor ke berkas teks (.txt).');
    }
  };

  const handleVoiceInput = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      notify('Input suara belum didukung pada browser ini. Silakan ketik perintah secara langsung.', 'error');
      return;
    }
    try {
      const recognition = new SpeechRec();
      recognition.lang = 'id-ID';
      recognition.interimResults = false;
      recognition.onstart = () => setListeningVoice(true);
      recognition.onend = () => setListeningVoice(false);
      recognition.onerror = () => {
        setListeningVoice(false);
        notify('Tidak dapat menangkap suara. Pastikan izin mikrofon aktif.', 'error');
      };
      recognition.onresult = (event: any) => {
        const transcript = event?.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setPrompt(prev => (prev ? `${prev} ${transcript}` : transcript));
          notify('Perintah suara ditambahkan ke kotak pertanyaan.');
        }
      };
      recognition.start();
    } catch {
      setListeningVoice(false);
      notify('Gagal mengaktifkan mikrofon.', 'error');
    }
  };

  const openPublishSheet = (target: PublishTarget) => {
    if (!resultText.trim()) {
      notify('Hasilkan atau buka draf AI terlebih dahulu sebelum mempublikasikan.', 'error');
      return;
    }
    const matchedSubj = subjects.find(s => s.name.toLowerCase() === subject.toLowerCase()) || subjects[0];
    setPublishSubjectId(matchedSubj?.id || '');
    setPublishClassroomId(classrooms[0]?.id || '');
    setPublishTitle(resultTitle.replace(/^[^:]+:\s*/, '').slice(0, 120) || `${subject} — Materi AI`);
    setPublishDescription(`Disusun dengan Edumora AI dan telah ditinjau oleh ${userName}.`);
    setTeacherReviewed(false);
    if (target === 'cbt_question') {
      if (structuredQuestions.length > 0) {
        setPublishQuestions(structuredQuestions.map(q => ({ ...q, options: [...q.options] })));
      } else {
        setPublishQuestions([
          {
            prompt: `${subject} Kelas ${gradeLevel}: ${resultText.replace(/[#*_]/g, '').trim().slice(0, 220)}`,
            options: [
              'Pilihan A (sesuaikan jawaban benar)',
              'Pilihan B',
              'Pilihan C',
              'Pilihan D',
            ],
            correctOptionIndex: 0,
            scoreWeight: 25,
          },
        ]);
      }
    }
    setPublishTarget(target);
  };

  const handleConfirmPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!publishTarget || !teacherReviewed) return;
    setPublishing(true);
    try {
      if (publishTarget === 'lms_module') {
        const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/lms/modules`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            subjectId: publishSubjectId,
            classroomId: publishClassroomId,
            title: publishTitle.trim(),
            description: publishDescription.trim(),
            content: resultText,
          }),
        });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) {
          notify(j.error?.message || 'Gagal menerbitkan Modul Ajar ke LMS.', 'error');
          return;
        }
        await handleSaveDraft('PUBLISHED', 'Modul Ajar LMS');
        setLastPublishedInfo({ target: 'lms_module', label: `Modul Ajar "${publishTitle}" diterbitkan ke LMS` });
        setPublishTarget(null);
        notify(`Modul Ajar "${publishTitle}" berhasil ditinjau & diterbitkan ke LMS.`);
      } else if (publishTarget === 'lms_assignment') {
        const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/lms/assignments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            classroomId: publishClassroomId,
            subjectId: publishSubjectId,
            title: publishTitle.trim(),
            instructions: resultText.slice(0, 3900),
            dueDate: publishDueDate,
            maxScore: Number(publishMaxScore) || 100,
          }),
        });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) {
          notify(j.error?.message || 'Gagal menerbitkan Tugas ke LMS.', 'error');
          return;
        }
        await handleSaveDraft('PUBLISHED', 'Tugas LMS');
        setLastPublishedInfo({ target: 'lms_assignment', label: `Tugas "${publishTitle}" diterbitkan ke LMS` });
        setPublishTarget(null);
        notify(`Tugas LMS "${publishTitle}" berhasil ditinjau & diterbitkan.`);
      } else if (publishTarget === 'cbt_question') {
        let publishedCount = 0;
        for (const q of publishQuestions) {
          const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/cbt/questions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({
              subjectId: publishSubjectId,
              prompt: q.prompt.trim(),
              options: q.options.map(o => o.trim()).filter(Boolean),
              correctOptionIndex: q.correctOptionIndex,
              scoreWeight: Number(q.scoreWeight) || 25,
            }),
          });
          if (!res.ok) {
            const j = await res.json().catch(() => ({}));
            notify(j.error?.message || `Gagal menyimpan soal ke-${publishedCount + 1} ke Bank Soal.`, 'error');
            return;
          }
          publishedCount++;
        }
        await handleSaveDraft('PUBLISHED', `Bank Soal CBT (${publishedCount} butir)`);
        setLastPublishedInfo({ target: 'cbt_question', label: `${publishedCount} butir soal disimpan ke Bank Soal CBT` });
        setPublishTarget(null);
        notify(`${publishedCount} butir soal berhasil ditinjau & disimpan ke Bank Soal CBT.`);
      }
    } catch {
      notify('Gagal menghubungi server saat publikasi.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const openDraftForReview = (draft: SavedAiDraft) => {
    setActiveDraftId(draft.id);
    setResultTitle(draft.title);
    setResultText(draft.content);
    setPrompt(draft.prompt || draft.title);
    if (draft.subject) setSubject(draft.subject);
    if (draft.gradeLevel) setGradeLevel(draft.gradeLevel);
    setTaskType((draft.taskType as AiTaskType) || 'ask');
    setStructuredQuestions(draft.structuredQuestions || []);
    setResultStatus((draft.status as 'DRAFT' | 'REVIEWED' | 'PUBLISHED') || 'DRAFT');
    setIsEditingResult(false);
    setResultMode(draft.publishedTarget ? `Dipublikasikan ke ${draft.publishedTarget}` : 'Draf Tersimpan Sekolah');
    setSubTab('ask');
  };

  const launchTool = (tool: (typeof FEATURE_TOOLS)[number]) => {
    setTaskType(tool.id);
    setPrompt(tool.starterPrompt);
    setSubTab('ask');
    setTimeout(() => composerRef.current?.focus(), 60);
  };

  const filteredDrafts = useMemo(() => {
    if (historyFilter === 'ALL') return drafts;
    return drafts.filter(d => d.status === historyFilter);
  }, [drafts, historyFilter]);

  const navTiles: Array<{ id: SubTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'ask', label: 'Tanya AI', icon: MessageSquare },
    { id: 'create', label: 'Buat Konten', icon: FilePlus2 },
    { id: 'tools', label: 'Alat Bantu', icon: LayoutGrid },
    { id: 'history', label: 'Inspirasi', icon: Bookmark },
  ];

  const quotaPct = quota ? quota.percentUsed : 0;
  const quotaBarColor =
    quotaPct >= 90 ? 'bg-rose-500' : quotaPct >= 70 ? 'bg-amber-500' : 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED]';

  return (
    <div className="space-y-3.5 sm:space-y-4 max-w-full overflow-x-hidden pb-6 print:pb-0">
      {/* 1. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#4C1D95] via-[#6D28D9] to-[#7C3AED] px-4 py-4 sm:px-6 sm:py-5 text-white shadow-[0_14px_32px_-12px_rgba(91,33,182,0.5)] print:hidden">
        <div className="pointer-events-none absolute -top-12 -left-10 w-40 h-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 right-1/4 w-48 h-48 rounded-full bg-fuchsia-400/20 blur-3xl" />

        <div className="relative flex items-center justify-between gap-2.5 sm:gap-4">
          <EdumoraAiRobotArt />

          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="font-sans text-xl sm:text-2xl font-extrabold tracking-tight leading-tight text-white">
              Edumora AI
            </h1>
            <p className="text-xs sm:text-sm text-violet-100/95 leading-snug">
              Asisten cerdas untuk mendukung aktivitas pembelajaran, administrasi, dan pengelolaan sekolah.
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px] font-semibold text-white/95">
                <ShieldCheck className="w-3 h-3 text-emerald-300 shrink-0" />
                <span className="truncate max-w-[165px]">
                  {roleLabel || userRole} · {schoolName || 'Sekolah Aktif'}
                </span>
              </span>
            </div>
          </div>

          <div className="hidden sm:block">
            <EdumoraAiLaptopArt />
          </div>
        </div>
      </section>

      {/* 2. 4-TILE NAVIGATION */}
      <nav aria-label="Navigasi Edumora AI" className="grid grid-cols-4 gap-2 print:hidden">
        {navTiles.map(tile => {
          const Icon = tile.icon;
          const active = subTab === tile.id;
          return (
            <button
              key={tile.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => setSubTab(tile.id)}
              className={`min-w-0 flex flex-col items-center justify-center gap-1.5 rounded-2xl px-1.5 py-2.5 sm:py-3 text-center transition-all cursor-pointer border ${
                active
                  ? 'bg-gradient-to-br from-[#5B21B6] to-[#7C3AED] text-white border-violet-600 shadow-[0_8px_20px_-8px_rgba(109,40,217,0.65)]'
                  : 'bg-white dark:bg-[#141c28] text-slate-700 dark:text-slate-200 border-violet-100/80 dark:border-slate-800 hover:border-violet-300 dark:hover:border-violet-700'
              }`}
            >
              <Icon className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${active ? 'text-white' : 'text-violet-600 dark:text-violet-400'}`} />
              <span className="text-[11px] sm:text-xs font-bold leading-tight truncate max-w-full">
                {tile.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* 3. LIVE SAAS AI QUOTA STRIP */}
      <section
        aria-label="Kuota penggunaan Edumora AI"
        className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100/90 dark:border-slate-800 px-3.5 py-3 shadow-2xs print:hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-violet-100 dark:bg-violet-950/70 text-violet-800 dark:text-violet-200 font-bold text-[11px] shrink-0">
              <Sparkles className="w-3 h-3" />
              Paket {quota?.planName || 'Sekolah'}
            </span>
            <span className="text-slate-600 dark:text-slate-300 font-semibold truncate">
              {loadingMeta && !quota
                ? 'Memuat kuota AI…'
                : quota
                  ? `Kuota AI bulan ini: ${quota.used} / ${quota.limit} permintaan`
                  : 'Kuota mengikuti paket SaaS sekolah'}
            </span>
          </div>
          {quota && (
            <span className="text-[11px] font-bold text-violet-700 dark:text-violet-300 tabular-nums shrink-0">
              Sisa {quota.remaining} · {quota.aiConfigured ? 'Model Live' : 'Mode Demo'}
            </span>
          )}
        </div>
        {quota && (
          <div className="mt-2 h-1.5 w-full rounded-full bg-violet-100 dark:bg-slate-800 overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-300 ${quotaBarColor}`} style={{ width: `${Math.max(4, quotaPct)}%` }} />
          </div>
        )}
      </section>

      {/* ==================== SUB-VIEW 1: TANYA AI (HOME) ==================== */}
      {subTab === 'ask' && (
        <div className="space-y-4">
          {/* Prompt Composer Card */}
          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100/90 dark:border-slate-800 p-4 shadow-xs space-y-3 print:hidden">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-300 flex items-center justify-center shrink-0 mt-0.5">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 leading-snug">
                  Tanyakan apa saja ke Edumora AI
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Dapat membantu materi ajar, administrasi, penilaian, laporan, dan ide pembelajaran.
                </p>
              </div>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                void handleGenerate();
              }}
              className="space-y-2.5"
            >
              <div className="rounded-2xl border border-violet-200/80 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/70 p-2.5 focus-within:ring-2 focus-within:ring-violet-500/30 focus-within:border-violet-400 transition-all">
                <textarea
                  ref={composerRef}
                  rows={3}
                  aria-label="Pertanyaan atau perintah Edumora AI"
                  placeholder="Tuliskan pertanyaan atau perintah Anda..."
                  value={prompt}
                  onChange={e => setPrompt(e.target.value)}
                  className="w-full resize-none bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none leading-relaxed"
                />

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-violet-100/80 dark:bg-violet-950/60 text-violet-800 dark:text-violet-200 text-[11px] font-bold truncate max-w-[140px]">
                      {FEATURE_TOOLS.find(t => t.id === taskType)?.title || 'Tanya Umum'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowContextParams(v => !v)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-violet-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>{subject} · Kls {gradeLevel}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      aria-label="Input suara"
                      title="Input suara (Bahasa Indonesia)"
                      onClick={handleVoiceInput}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                        listeningVoice
                          ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300 animate-pulse'
                          : 'text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800'
                      }`}
                    >
                      <Mic className="w-4 h-4" />
                    </button>

                    <button
                      type="submit"
                      disabled={generating || Boolean(quota && quota.remaining <= 0)}
                      aria-label="Kirim ke Edumora AI"
                      className="h-9 px-3.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] hover:from-[#4C1D95] hover:to-[#6D28D9] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50 cursor-pointer"
                    >
                      {generating ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      <span className="hidden sm:inline">{generating ? 'Memproses…' : 'Kirim'}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Optional Context Selector (Subject, Grade, Needs) */}
              {showContextParams && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-2xl bg-violet-50/60 dark:bg-slate-900/70 border border-violet-100 dark:border-slate-800 p-3 text-xs">
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Mata Pelajaran
                    <select
                      value={subject}
                      onChange={e => setSubject(e.target.value)}
                      className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs"
                    >
                      {subjects.length > 0 ? (
                        subjects.map(s => (
                          <option key={s.id} value={s.name}>
                            {s.name}
                          </option>
                        ))
                      ) : (
                        <>
                          <option value="Matematika">Matematika</option>
                          <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                          <option value="IPAS">IPAS</option>
                          <option value="Bahasa Inggris">Bahasa Inggris</option>
                        </>
                      )}
                    </select>
                  </label>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    Kelas / Fase
                    <select
                      value={gradeLevel}
                      onChange={e => setGradeLevel(e.target.value)}
                      className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs"
                    >
                      {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => (
                        <option key={g} value={g}>
                          Kelas {g}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block font-semibold text-slate-700 dark:text-slate-300">
                    {taskType === 'translate' ? 'Bahasa Tujuan' : 'Catatan Kebutuhan Murid'}
                    {taskType === 'translate' ? (
                      <select
                        value={targetLanguage}
                        onChange={e => setTargetLanguage(e.target.value)}
                        className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs"
                      >
                        <option value="Bahasa Inggris">Bahasa Inggris</option>
                        <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                        <option value="Bahasa Arab">Bahasa Arab</option>
                        <option value="Bahasa Daerah / Santun">Bahasa Daerah / Santun</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={studentNeeds}
                        onChange={e => setStudentNeeds(e.target.value)}
                        className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1.5 text-xs"
                      />
                    )}
                  </label>
                </div>
              )}

              {/* Quick Example Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-1 rounded-full bg-violet-100/80 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 text-[11px] font-bold">
                  Contoh:
                </span>
                {QUICK_CHIPS.map(chip => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      setTaskType(chip.taskType);
                      setPrompt(chip.prompt);
                      composerRef.current?.focus();
                    }}
                    className="px-2.5 py-1 rounded-full border border-violet-100 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-violet-50 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </form>
          </section>

          {/* AI OUTPUT REVIEW, EDIT & PUBLISH CARD */}
          {resultText && (
            <section
              aria-label="Hasil Edumora AI"
              className="rounded-2xl bg-white dark:bg-[#141c28] border-2 border-violet-200 dark:border-violet-800/80 p-4 shadow-sm space-y-3"
            >
              {/* Teacher review notice */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-violet-100 dark:border-slate-800">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        resultStatus === 'PUBLISHED'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : resultStatus === 'REVIEWED'
                            ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                      }`}
                    >
                      <FileCheck2 className="w-3 h-3" />
                      {resultStatus === 'PUBLISHED'
                        ? 'Dipublikasikan'
                        : resultStatus === 'REVIEWED'
                          ? 'Sudah Ditinjau Guru'
                          : 'Perlu Tinjauan Guru'}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">{resultMode}</span>
                  </div>
                  {isEditingResult ? (
                    <input
                      type="text"
                      aria-label="Judul hasil AI"
                      value={resultTitle}
                      onChange={e => setResultTitle(e.target.value)}
                      className="mt-1.5 w-full rounded-xl border border-violet-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-sm font-bold"
                    />
                  ) : (
                    <h3 className="mt-1 text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 break-words">
                      {resultTitle}
                    </h3>
                  )}
                </div>
              </div>

              {/* Editable or Preview Content */}
              {isEditingResult ? (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-violet-800 dark:text-violet-300">
                    Mode Tinjauan & Sunting Guru (perubahan akan digunakan saat simpan, ekspor, dan publikasi)
                  </label>
                  <textarea
                    rows={10}
                    aria-label="Editor hasil AI"
                    value={resultText}
                    onChange={e => {
                      setResultText(e.target.value);
                      if (resultStatus === 'DRAFT') setResultStatus('REVIEWED');
                    }}
                    className="w-full rounded-2xl border border-violet-300 dark:border-violet-700 bg-violet-50/30 dark:bg-slate-900 p-3 text-xs sm:text-sm font-sans leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                  />
                </div>
              ) : (
                <div className="rounded-2xl bg-slate-50/80 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800 p-3.5 text-xs sm:text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap leading-relaxed max-h-[380px] overflow-y-auto print:max-h-none">
                  {resultText}
                </div>
              )}

              {resultSources.length > 0 && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Referensi dokumen sekolah: <strong>{resultSources.map(s => s.title).join(', ')}</strong>
                </p>
              )}

              {/* 5 CORE RESULT ACTIONS: Salin, Edit, Regenerasi, Simpan, Ekspor */}
              <div className="flex flex-wrap items-center gap-2 pt-1 print:hidden">
                <button
                  type="button"
                  onClick={handleCopyResult}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-violet-50 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5 text-violet-600" />}
                  <span>{copied ? 'Tersalin' : 'Salin'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsEditingResult(v => !v)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    isEditingResult
                      ? 'bg-violet-700 text-white border-violet-700'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-violet-50'
                  }`}
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>{isEditingResult ? 'Selesai Edit' : 'Edit'}</span>
                </button>

                <button
                  type="button"
                  disabled={generating}
                  onClick={() => void handleGenerate()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-violet-50 text-xs font-bold text-slate-700 dark:text-slate-200 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-violet-600 ${generating ? 'animate-spin' : ''}`} />
                  <span>Regenerasi</span>
                </button>

                <button
                  type="button"
                  disabled={savingDraft}
                  onClick={() => void handleSaveDraft()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50 dark:bg-violet-950/60 hover:bg-violet-100 text-xs font-bold text-violet-800 dark:text-violet-200 disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{savingDraft ? 'Menyimpan…' : 'Simpan'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleExportResult('doc')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-violet-50 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-violet-600" />
                  <span>Ekspor (.doc)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleExportResult('txt')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-violet-50 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-slate-500" />
                  <span>Ekspor (.txt)</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-violet-50 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                  <span>Cetak</span>
                </button>
              </div>

              {/* TEACHER-REVIEWED PUBLISH TO LMS, MODUL AJAR, BANK SOAL */}
              {(canPublishLms || canPublishCbt) && (
                <div className="rounded-2xl bg-violet-50/70 dark:bg-violet-950/30 border border-violet-200/80 dark:border-violet-800/60 p-3 space-y-2 print:hidden">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-violet-900 dark:text-violet-200">
                      Integrasi ke Pembelajaran (Wajib Tinjauan Guru)
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {canPublishLms && (
                      <button
                        type="button"
                        onClick={() => openPublishSheet('lms_module')}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-violet-700 hover:bg-violet-800 text-white text-xs font-bold cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span>Kirim ke Modul Ajar</span>
                      </button>
                    )}
                    {canPublishLms && (
                      <button
                        type="button"
                        onClick={() => openPublishSheet('lms_assignment')}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-violet-300 dark:border-violet-700 text-violet-800 dark:text-violet-200 text-xs font-bold hover:bg-violet-100/60 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        <span>Jadikan Tugas LMS</span>
                      </button>
                    )}
                    {canPublishCbt && (
                      <button
                        type="button"
                        onClick={() => openPublishSheet('cbt_question')}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-violet-300 dark:border-violet-700 text-violet-800 dark:text-violet-200 text-xs font-bold hover:bg-violet-100/60 cursor-pointer"
                      >
                        <ClipboardList className="w-3.5 h-3.5 shrink-0" />
                        <span>Simpan ke Bank Soal</span>
                      </button>
                    )}
                  </div>
                  {lastPublishedInfo && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 mt-1 border-t border-violet-200/70 dark:border-violet-800/60">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{lastPublishedInfo.label}</span>
                      </span>
                      {onNavigate && (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate(lastPublishedInfo.target === 'cbt_question' ? 'cbt' : 'lms')
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-violet-700 dark:text-violet-300 hover:underline cursor-pointer"
                        >
                          <span>
                            {lastPublishedInfo.target === 'cbt_question' ? 'Buka Bank Soal' : 'Buka LMS'}
                          </span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* FITUR UNGGULAN GRID (8 Pastel Cards) */}
          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100/90 dark:border-slate-800 p-4 shadow-xs space-y-3 print:hidden">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                  Fitur Unggulan
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('tools')}
                className="inline-flex items-center gap-0.5 text-xs font-bold text-violet-700 dark:text-violet-300 hover:underline cursor-pointer"
              >
                <span>Lihat Semua</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {FEATURE_TOOLS.map(tool => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => launchTool(tool)}
                    className={`min-w-0 text-left rounded-2xl border p-3 transition-all hover:shadow-xs hover:border-violet-300 dark:hover:border-violet-700 cursor-pointer flex flex-col gap-2 ${tool.tileBg}`}
                  >
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${tool.iconBox}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-slate-100 leading-snug break-words">
                        {tool.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5 line-clamp-2">
                        {tool.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* RIWAYAT PERCAKAPAN (Real Server-Persisted Drafts) */}
          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100/90 dark:border-slate-800 p-4 shadow-xs space-y-3 print:hidden">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-violet-600 dark:text-violet-400" />
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                  Riwayat Percakapan
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSubTab('history')}
                className="inline-flex items-center gap-0.5 text-xs font-bold text-violet-700 dark:text-violet-300 hover:underline cursor-pointer"
              >
                <span>Lihat Semua</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {drafts.length === 0 ? (
              <div className="rounded-xl bg-violet-50/50 dark:bg-slate-900/70 border border-dashed border-violet-200 dark:border-slate-700 p-4 text-center space-y-1">
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  Belum ada riwayat tersimpan di akun Anda
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Hasil yang Anda simpan akan muncul di sini dan terisolasi khusus untuk akun serta sekolah Anda.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {drafts.slice(0, 4).map(draft => (
                  <button
                    key={draft.id}
                    type="button"
                    onClick={() => openDraftForReview(draft)}
                    className="w-full text-left flex items-center justify-between gap-3 rounded-2xl border border-violet-100/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 hover:border-violet-300 px-3 py-2.5 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-violet-100/80 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
                        <MessageSquare className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {draft.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {formatRelativeTimeId(draft.createdAt)} ·{' '}
                          {draft.status === 'PUBLISHED'
                            ? `Dipublikasikan${draft.publishedTarget ? ` (${draft.publishedTarget})` : ''}`
                            : draft.status === 'REVIEWED'
                              ? 'Sudah Ditinjau'
                              : 'Draf'}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== SUB-VIEW 2: BUAT KONTEN (STUDIO TERSTRUKTUR) ==================== */}
      {subTab === 'create' && (
        <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-4 space-y-4">
          <div>
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
              Studio Pembuatan Konten Pembelajaran
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Buat Modul Ajar, Bank Soal pilihan ganda, atau Rangkuman Materi lalu tinjau sebelum dikirim ke LMS atau CBT.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              Jenis Konten
              <select
                value={taskType}
                onChange={e => setTaskType(e.target.value as AiTaskType)}
                className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold"
              >
                <option value="rpp">Modul Ajar / RPP Ringkas</option>
                <option value="questions">Bank Soal Pilihan Ganda (CBT)</option>
                <option value="summary">Rangkuman Materi LMS</option>
                <option value="ideas">Ide Aktivitas & LKPD Kelas</option>
                <option value="grades">Analisis Nilai & Catatan Rapor</option>
              </select>
            </label>

            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              Mata Pelajaran
              <select
                value={subject}
                onChange={e => setSubject(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold"
              >
                {subjects.length > 0 ? (
                  subjects.map(s => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))
                ) : (
                  <option value="Matematika">Matematika</option>
                )}
              </select>
            </label>

            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              Kelas / Fase
              <select
                value={gradeLevel}
                onChange={e => setGradeLevel(e.target.value)}
                className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs font-semibold"
              >
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'].map(g => (
                  <option key={g} value={g}>
                    Kelas {g}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Topik, Capaian Pembelajaran, atau Instruksi Spesifik
            <textarea
              rows={3}
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder="Contoh: Operasi hitung pecahan berpenyebut berbeda dengan pendekatan kontekstual belanja sehari-hari..."
              className="mt-1 w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 text-xs sm:text-sm"
            />
          </label>

          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
            Profil Kebutuhan Murid (Diferensiasi)
            <input
              type="text"
              value={studentNeeds}
              onChange={e => setStudentNeeds(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs"
            />
          </label>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Hasil akan dibuka pada panel tinjauan guru sebelum masuk ke LMS atau Bank Soal.
            </span>
            <button
              type="button"
              disabled={generating || Boolean(quota && quota.remaining <= 0)}
              onClick={async () => {
                const chosenTask = taskType === 'ask' ? 'rpp' : taskType;
                const chosenPrompt =
                  prompt.trim() ||
                  `Susun ${FEATURE_TOOLS.find(t => t.id === chosenTask)?.title || 'materi ajar'} untuk ${subject} Kelas ${gradeLevel}.`;
                setPrompt(chosenPrompt);
                setTaskType(chosenTask);
                await handleGenerate({ prompt: chosenPrompt, taskType: chosenTask });
                setSubTab('ask');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-xs font-bold shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{generating ? 'Menyusun Konten…' : 'Buat Draf Konten AI'}</span>
            </button>
          </div>
        </section>
      )}

      {/* ==================== SUB-VIEW 3: ALAT BANTU ==================== */}
      {subTab === 'tools' && (
        <div className="space-y-3.5">
          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-4 space-y-3">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                Semua Alat Bantu Edumora AI
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Pilih asisten khusus sesuai kebutuhan mengajar, penilaian, atau administrasi sekolah.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FEATURE_TOOLS.map(tool => {
                const Icon = tool.icon;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => launchTool(tool)}
                    className={`text-left rounded-2xl border p-3.5 transition-all hover:border-violet-400 cursor-pointer flex items-start gap-3 ${tool.tileBg}`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${tool.iconBox}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold text-slate-900 dark:text-slate-100">{tool.title}</p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{tool.subtitle}</p>
                      <p className="text-[11px] text-violet-700 dark:text-violet-300 font-semibold mt-1.5 inline-flex items-center gap-1">
                        <span>Gunakan alat ini</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Direct Shortcuts to Connected School Modules */}
          {onNavigate && (
            <section className="rounded-2xl bg-violet-50/70 dark:bg-slate-900/70 border border-violet-100 dark:border-slate-800 p-4 space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-violet-900 dark:text-violet-300">
                Terhubung Langsung ke Modul Sekolah
              </h3>
              <div className="flex flex-wrap gap-2">
                {planModules.includes('M09') && (
                  <button
                    type="button"
                    onClick={() => onNavigate('lms')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-violet-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-violet-600" />
                    <span>Buka LMS & Modul Ajar</span>
                  </button>
                )}
                {planModules.includes('M10') && (
                  <button
                    type="button"
                    onClick={() => onNavigate('cbt')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-violet-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <ClipboardList className="w-3.5 h-3.5 text-violet-600" />
                    <span>Buka Bank Soal & Ujian</span>
                  </button>
                )}
                {planModules.includes('M47') && ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'].includes(userRole) && (
                  <button
                    type="button"
                    onClick={() => onNavigate('knowledge')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-violet-200 dark:border-slate-700 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    <GraduationCap className="w-3.5 h-3.5 text-violet-600" />
                    <span>Pusat Pengetahuan Sekolah</span>
                  </button>
                )}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ==================== SUB-VIEW 4: INSPIRASI & RIWAYAT TERSIMPAN ==================== */}
      {subTab === 'history' && (
        <div className="space-y-3.5">
          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100">
                  Draf & Riwayat Tersimpan
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Seluruh draf pribadi Anda tersimpan aman sesuai isolasi sekolah & peran pengguna.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['ALL', 'Semua'],
                    ['DRAFT', 'Draf'],
                    ['REVIEWED', 'Ditinjau'],
                    ['PUBLISHED', 'Dipublikasikan'],
                  ] as const
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setHistoryFilter(val)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer border ${
                      historyFilter === val
                        ? 'bg-violet-700 text-white border-violet-700'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {filteredDrafts.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                Belum ada draf pada kategori ini. Simpan hasil dari tab Tanya AI untuk meninjau ulang kapan saja.
              </p>
            ) : (
              <div className="space-y-2">
                {filteredDrafts.map(draft => (
                  <div
                    key={draft.id}
                    className="rounded-2xl border border-violet-100 dark:border-slate-800 p-3 flex items-start justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => openDraftForReview(draft)}
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {draft.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {formatRelativeTimeId(draft.createdAt)} · {draft.subject || 'Umum'} ·{' '}
                        {draft.status === 'PUBLISHED'
                          ? `Dipublikasikan${draft.publishedTarget ? ` ke ${draft.publishedTarget}` : ''}`
                          : draft.status === 'REVIEWED'
                            ? 'Sudah Ditinjau'
                            : 'Draf'}
                      </p>
                    </button>
                    <button
                      type="button"
                      aria-label={`Hapus draf ${draft.title}`}
                      onClick={() => void handleDeleteDraft(draft.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-4 space-y-2.5">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              Inspirasi Perintah Siap Pakai
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {[
                {
                  title: 'Modul Ajar Proyek P5 Ekosistem',
                  taskType: 'rpp' as AiTaskType,
                  text: 'Susun Modul Ajar P5 bertema menjaga ekosistem sekolah untuk 2 pertemuan lengkap dengan rubrik observasi.',
                },
                {
                  title: 'Bank Soal Diagnostik Awal Semester',
                  taskType: 'questions' as AiTaskType,
                  text: 'Buat 4 soal pilihan ganda asesmen diagnostik awal semester untuk memetakan kesiapan murid.',
                },
                {
                  title: 'Surat Undangan Konsultasi Wali Murid',
                  taskType: 'admin' as AiTaskType,
                  text: 'Buat template surat undangan pertemuan wali kelas dan orang tua membahas perkembangan belajar siswa.',
                },
                {
                  title: 'Ice Breaking & Literasi 10 Menit',
                  taskType: 'ideas' as AiTaskType,
                  text: 'Berikan 3 ide kegiatan pemanasan literasi 10 menit sebelum pelajaran dimulai tanpa alat rumit.',
                },
              ].map(item => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => {
                    setTaskType(item.taskType);
                    setPrompt(item.text);
                    setSubTab('ask');
                  }}
                  className="text-left rounded-2xl border border-violet-100 dark:border-slate-800 bg-violet-50/40 dark:bg-slate-900/60 hover:border-violet-300 p-3 cursor-pointer"
                >
                  <p className="text-xs font-extrabold text-violet-900 dark:text-violet-200">{item.title}</p>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">{item.text}</p>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ==================== BOTTOM SHEET / MODAL: TINJAUAN GURU & PUBLIKASI ==================== */}
      {publishTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tinjau dan publikasikan hasil AI"
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleConfirmPublish}
            className="w-full sm:max-w-xl max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-[#141c28] border border-violet-100 dark:border-slate-800 p-5 shadow-2xl space-y-4"
          >
            <div className="w-10 h-1 rounded-full bg-slate-200 dark:bg-slate-700 mx-auto sm:hidden" />

            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                  {publishTarget === 'lms_module'
                    ? 'Tinjau & Terbitkan Modul Ajar (LMS)'
                    : publishTarget === 'lms_assignment'
                      ? 'Tinjau & Terbitkan Tugas LMS'
                      : 'Tinjau & Simpan ke Bank Soal (CBT)'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Periksa seluruh isi hasil AI sebelum dipublikasikan ke kelas atau bank soal sekolah.
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup publikasi AI"
                onClick={() => setPublishTarget(null)}
                className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {publishTarget !== 'cbt_question' && (
                <label className="block font-semibold text-slate-700 dark:text-slate-300">
                  Kelas Tujuan
                  <select
                    required
                    value={publishClassroomId}
                    onChange={e => setPublishClassroomId(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                  >
                    {classrooms.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block font-semibold text-slate-700 dark:text-slate-300">
                Mata Pelajaran
                <select
                  required
                  value={publishSubjectId}
                  onChange={e => setPublishSubjectId(e.target.value)}
                  className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {publishTarget !== 'cbt_question' ? (
              <>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Judul {publishTarget === 'lms_module' ? 'Modul Ajar' : 'Tugas LMS'}
                  <input
                    type="text"
                    required
                    value={publishTitle}
                    onChange={e => setPublishTitle(e.target.value)}
                    className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                  />
                </label>

                {publishTarget === 'lms_module' ? (
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Ringkasan Singkat
                    <input
                      type="text"
                      value={publishDescription}
                      onChange={e => setPublishDescription(e.target.value)}
                      className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                    />
                  </label>
                ) : (
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <label className="block font-semibold text-slate-700 dark:text-slate-300">
                      Batas Pengumpulan
                      <input
                        type="date"
                        required
                        value={publishDueDate}
                        onChange={e => setPublishDueDate(e.target.value)}
                        className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                      />
                    </label>
                    <label className="block font-semibold text-slate-700 dark:text-slate-300">
                      Skor Maksimal
                      <input
                        type="number"
                        min={1}
                        max={1000}
                        value={publishMaxScore}
                        onChange={e => setPublishMaxScore(Number(e.target.value))}
                        className="mt-1 block w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs"
                      />
                    </label>
                  </div>
                )}

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Isi Konten (Dapat Disunting Sebelum Publikasi)
                  <textarea
                    rows={6}
                    required
                    value={resultText}
                    onChange={e => setResultText(e.target.value)}
                    className="mt-1 block w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-3 text-xs leading-relaxed"
                  />
                </label>
              </>
            ) : (
              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {publishQuestions.map((q, qi) => (
                  <div
                    key={qi}
                    className="rounded-2xl border border-violet-100 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/70 p-3 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-violet-800 dark:text-violet-300">Butir Soal #{qi + 1}</span>
                      <label className="inline-flex items-center gap-1 text-[11px] font-semibold">
                        Bobot
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={q.scoreWeight}
                          onChange={e =>
                            setPublishQuestions(prev =>
                              prev.map((item, idx) =>
                                idx === qi ? { ...item, scoreWeight: Number(e.target.value) || 25 } : item,
                              ),
                            )
                          }
                          className="w-14 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-0.5 text-xs"
                        />
                      </label>
                    </div>
                    <textarea
                      rows={2}
                      required
                      value={q.prompt}
                      onChange={e =>
                        setPublishQuestions(prev =>
                          prev.map((item, idx) => (idx === qi ? { ...item, prompt: e.target.value } : item)),
                        )
                      }
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 p-2 text-xs"
                    />
                    <div className="space-y-1.5">
                      {q.options.map((opt, oi) => (
                        <div key={oi} className="flex items-center gap-2">
                          <input
                            type="radio"
                            name={`correct-${qi}`}
                            checked={q.correctOptionIndex === oi}
                            onChange={() =>
                              setPublishQuestions(prev =>
                                prev.map((item, idx) => (idx === qi ? { ...item, correctOptionIndex: oi } : item)),
                              )
                            }
                            aria-label={`Kunci jawaban soal ${qi + 1} opsi ${String.fromCharCode(65 + oi)}`}
                          />
                          <span className="font-bold w-4">{String.fromCharCode(65 + oi)}.</span>
                          <input
                            type="text"
                            required
                            value={opt}
                            onChange={e =>
                              setPublishQuestions(prev =>
                                prev.map((item, idx) =>
                                  idx === qi
                                    ? {
                                        ...item,
                                        options: item.options.map((o, k) => (k === oi ? e.target.value : o)),
                                      }
                                    : item,
                                ),
                              )
                            }
                            className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Mandatory Teacher Review Confirmation */}
            <label className="flex items-start gap-2.5 rounded-2xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 p-3 text-xs text-amber-950 dark:text-amber-200 cursor-pointer">
              <input
                type="checkbox"
                checked={teacherReviewed}
                onChange={e => setTeacherReviewed(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-violet-700 shrink-0"
              />
              <span>
                <strong>Konfirmasi Tinjauan Guru:</strong> Saya telah memeriksa keakuratan, kesesuaian kurikulum, dan kelayakan bahasa hasil AI ini sebelum dipublikasikan.
              </span>
            </label>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPublishTarget(null)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={!teacherReviewed || publishing}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{publishing ? 'Mempublikasikan…' : 'Publikasikan Sekarang'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

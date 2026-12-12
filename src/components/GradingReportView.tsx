import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Download,
  Eye,
  FileText,
  GraduationCap,
  Home,
  Lock,
  PencilLine,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  Trophy,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { downloadCsv } from './AcademicWorkspace.tsx';
import TeacherGradeMatrixSection from './TeacherGradeMatrixSection.tsx';
import {
  EdumoraAiBotArt,
  ERaporDocMedalArt,
  ReportBookBannerArt,
  StudentCharacterAvatar,
  TeacherAvatarArt,
} from './ParentIllustrations.tsx';

export interface SubjectAssessmentScore {
  id: string;
  title: string;
  type: string;
  score: number;
  maxScore: number;
  weight: number;
  dueDate: string;
  feedback: string;
}

export interface SubjectScoreSummary {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  kkm: number;
  average: number;
  predicate: string;
  passed: boolean;
  assessments: SubjectAssessmentScore[];
}

export interface EnrichedReportCardItem {
  id: string;
  studentId: string;
  studentName?: string;
  studentNis?: string;
  classroomId?: string;
  classroomName?: string;
  academicYearName?: string;
  semester?: string;
  finalAverage: number;
  predicate: string;
  status: string;
  homeroomNotes?: string;
  headmasterApprovedAt?: string;
  publishedAt?: string;
  version?: number;
  classRank?: number | null;
  classSize?: number;
  subjectScores?: SubjectScoreSummary[];
  attendanceSummary?: {
    totalDays: number;
    present: number;
    late: number;
    sick: number;
    permit: number;
    absent: number;
    rate: number;
  };
  behaviorSummary?: {
    meritPoints: number;
    demeritPoints: number;
    records: Array<{ id: string; type: string; category: string; description: string; points: number; date: string }>;
  };
  extracurriculars?: Array<{ id: string; title: string; kind: string; status: string; startAt: string }>;
}

interface GradingReportViewProps {
  role: string;
  userName?: string;
  schoolId: string;
  schoolName: string;
  token: string;
  reportCards: EnrichedReportCardItem[];
  students: Array<{ id: string; fullName: string; nis?: string; classroomId: string; classroomName?: string; status: string }>;
  assessments: Array<{ id: string; title: string; classroomId: string; classroomName?: string; subjectName?: string; maxScore: number; dueDate?: string; type?: string }>;
  grades: Array<{ id: string; assessmentId: string; studentId: string; studentName?: string; assessmentTitle?: string; score: number; feedback?: string; gradedAt?: string }>;
  canEditGrades: boolean;
  canAuthorizeReport: boolean;
  canOpenTimetables?: boolean;
  canOpenAttendance?: boolean;
  canOpenAi?: boolean;
  onNavigate?: (tab: 'timetables' | 'attendance' | 'grading') => void;
  onOpenAi?: (promptContext: string) => void;
  onApproveReportCard: (reportId: string) => void;
  onPublishReportCard: (reportId: string) => void;
  onSaved: () => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

type TeacherTabId = 'beranda' | 'rapor' | 'mapel' | 'sikap' | 'kehadiran' | 'prestasi' | 'pengaturan';
type ParentTabId = 'rapor' | 'mapel' | 'sikap' | 'kehadiran' | 'prestasi';
type StatusFilter = 'ALL' | 'PUBLISHED' | 'APPROVED' | 'DRAFT';

const MONTH_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatDateId(iso?: string): string {
  if (!iso) return 'Menunggu terbit';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getDate()} ${MONTH_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function formatDateTimeId(iso?: string): string {
  if (!iso) return 'Baru saja';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 16);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${d.getDate()} ${MONTH_SHORT_ID[d.getMonth()]} ${d.getFullYear()}, ${hh}:${mm}`;
}

function formatScoreId(val?: number | null): string {
  if (val == null || Number.isNaN(val)) return '—';
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(val);
}

function predicateFromScore(score: number): string {
  if (score >= 90) return 'Sangat Baik';
  if (score >= 80) return 'Baik';
  if (score >= 70) return 'Cukup';
  return 'Perlu Bimbingan';
}

function formatPredicateLabel(raw?: string): string {
  if (!raw) return 'Baik';
  if (raw === 'SANGAT_BAIK') return 'Sangat Baik';
  if (raw === 'BAIK') return 'Baik';
  if (raw === 'CUKUP') return 'Cukup';
  if (raw === 'PERLU_BIMBINGAN') return 'Perlu Bimbingan';
  return raw.replaceAll('_', ' ');
}

function formatStatusLabel(status?: string): { text: string; badgeClass: string } {
  switch (status) {
    case 'PUBLISHED':
      return {
        text: 'Terbit',
        badgeClass:
          'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
      };
    case 'APPROVED':
      return {
        text: 'Disetujui',
        badgeClass:
          'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
      };
    case 'SUBMITTED':
      return {
        text: 'Diajukan',
        badgeClass:
          'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
      };
    default:
      return {
        text: 'Disiapkan',
        badgeClass:
          'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
      };
  }
}

function roleBadgeTitle(role: string, className?: string): string {
  if (role === 'HOMEROOM_TEACHER') return className ? `Wali ${className}` : 'Wali Kelas';
  if (role === 'TEACHER') return className ? `Guru ${className}` : 'Guru Mapel';
  if (role === 'SCHOOL_PRINCIPAL') return 'Kepala Sekolah';
  if (role === 'YAYASAN_ADMIN') return 'Admin Yayasan';
  if (role === 'SCHOOL_ADMIN') return 'Admin Sekolah';
  return className || 'Tenaga Pendidik';
}

export default function GradingReportView({
  role,
  userName,
  schoolId,
  schoolName,
  token,
  reportCards,
  students,
  assessments,
  grades,
  canEditGrades,
  canAuthorizeReport,
  canOpenTimetables = false,
  canOpenAttendance = false,
  canOpenAi = false,
  onNavigate,
  onOpenAi,
  onApproveReportCard,
  onPublishReportCard,
  onSaved,
  notify,
}: GradingReportViewProps) {
  const isParentOrStudent = role === 'PARENT_GUARDIAN' || role === 'STUDENT';
  const isTeacherWorkspace = canEditGrades && !isParentOrStudent;

  const visibleCards = useMemo(() => {
    const filtered = reportCards.filter(r => !isParentOrStudent || r.status === 'PUBLISHED');
    return filtered.sort((a, b) => (b.version || 1) - (a.version || 1));
  }, [reportCards, isParentOrStudent]);

  const [selectedCardId, setSelectedCardId] = useState<string>('');
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>('2026/2027');
  const [teacherTab, setTeacherTab] = useState<TeacherTabId>('beranda');
  const [parentTab, setParentTab] = useState<ParentTabId>('rapor');
  const [openSubjectAccordion, setOpenSubjectAccordion] = useState<boolean>(false);
  const [openProgressAccordion, setOpenProgressAccordion] = useState<boolean>(false);
  const [showFullReportModal, setShowFullReportModal] = useState<boolean>(false);

  // Teacher Search & Report Status Filter
  const [reportSearch, setReportSearch] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  // Contextual AI prompt input
  const [aiQuery, setAiQuery] = useState<string>('');

  // Teacher Modals: Input Nilai (Individual & Massal) & Otorisasi Rapor
  const [gradeModalOpen, setGradeModalOpen] = useState<boolean>(false);
  const [gradeInputMode, setGradeInputMode] = useState<'individual' | 'bulk'>('individual');
  const [gradeAssessment, setGradeAssessment] = useState<string>('');
  const [submittingGrade, setSubmittingGrade] = useState<boolean>(false);
  const [bulkAssessmentId, setBulkAssessmentId] = useState<string>('');
  const [bulkScores, setBulkScores] = useState<Record<string, string>>({});
  const [bulkQuickFill, setBulkQuickFill] = useState<string>('');
  const [savingBulkModal, setSavingBulkModal] = useState<boolean>(false);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);

  const academicYears = useMemo(() => {
    const set = new Set<string>(['2026/2027']);
    visibleCards.forEach(c => {
      if (c.academicYearName) set.add(c.academicYearName);
    });
    return Array.from(set);
  }, [visibleCards]);

  const activeCard = useMemo(() => {
    if (!visibleCards.length) return null;
    if (selectedCardId) {
      const found = visibleCards.find(c => c.id === selectedCardId);
      if (found) return found;
    }
    return visibleCards[0];
  }, [visibleCards, selectedCardId]);

  const filteredReportCards = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return visibleCards.filter(rep => {
      const matchesStatus =
        statusFilter === 'ALL'
          ? true
          : statusFilter === 'DRAFT'
            ? rep.status === 'DRAFT' || rep.status === 'SUBMITTED'
            : rep.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        (rep.studentName || '').toLowerCase().includes(q) ||
        (rep.studentNis || '').toLowerCase().includes(q) ||
        (rep.classroomName || '').toLowerCase().includes(q)
      );
    });
  }, [visibleCards, reportSearch, statusFilter]);

  const statusCounts = useMemo(() => {
    let published = 0;
    let approved = 0;
    let draft = 0;
    visibleCards.forEach(c => {
      if (c.status === 'PUBLISHED') published += 1;
      else if (c.status === 'APPROVED') approved += 1;
      else draft += 1;
    });
    return { all: visibleCards.length, published, approved, draft };
  }, [visibleCards]);

  const classAverage = useMemo(() => {
    if (!visibleCards.length) return null;
    const sum = visibleCards.reduce((acc, c) => acc + (c.finalAverage || 0), 0);
    return Math.round((sum / visibleCards.length) * 10) / 10;
  }, [visibleCards]);

  const classCompletionPct = useMemo(() => {
    if (!visibleCards.length) return 0;
    const passed = visibleCards.filter(c => (c.finalAverage || 0) >= 75).length;
    return Math.round((passed * 100) / visibleCards.length);
  }, [visibleCards]);

  const subjectScores: SubjectScoreSummary[] = useMemo(() => {
    if (activeCard?.subjectScores && activeCard.subjectScores.length > 0) {
      return activeCard.subjectScores;
    }
    return [];
  }, [activeCard]);

  const studentCompletionPct = useMemo(() => {
    if (!subjectScores.length) return activeCard ? (activeCard.finalAverage >= 75 ? 100 : 80) : 0;
    const passed = subjectScores.filter(s => s.passed).length;
    return Math.round((passed * 100) / subjectScores.length);
  }, [subjectScores, activeCard]);

  const allAssessmentsFlat = useMemo(() => {
    return subjectScores
      .flatMap(sub =>
        sub.assessments.map(a => ({
          ...a,
          subjectName: sub.subjectName,
          subjectCode: sub.subjectCode,
        })),
      )
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [subjectScores]);

  // Real derived activity feed for teacher Beranda
  const recentActivities = useMemo(() => {
    const items: Array<{ id: string; title: string; time: string; tone: 'emerald' | 'indigo' | 'violet' }> = [];
    const latestPublished = visibleCards.find(c => c.publishedAt);
    if (latestPublished) {
      items.push({
        id: `pub-${latestPublished.id}`,
        title: `Rapor Semester ${latestPublished.semester || 'Ganjil'} diterbitkan`,
        time: formatDateTimeId(latestPublished.publishedAt),
        tone: 'emerald',
      });
    }
    const latestGrade = [...grades].sort((a, b) => (b.gradedAt || '').localeCompare(a.gradedAt || ''))[0];
    if (latestGrade) {
      items.push({
        id: `grd-${latestGrade.id}`,
        title: `Nilai ${latestGrade.assessmentTitle || 'asesmen'} diperbarui`,
        time: formatDateTimeId(latestGrade.gradedAt),
        tone: 'indigo',
      });
    }
    if (statusCounts.approved > 0 || statusCounts.published > 0) {
      items.push({
        id: 'auth-summary',
        title: `Otorisasi rapor: ${statusCounts.published + statusCounts.approved} dari ${statusCounts.all} siswa siap/terbit`,
        time: formatDateId(latestPublished?.headmasterApprovedAt || latestPublished?.publishedAt),
        tone: 'violet',
      });
    }
    if (items.length === 0) {
      items.push({
        id: 'init-activity',
        title: `${assessments.length} asesmen aktif siap dinilai`,
        time: `Tahun Ajaran ${selectedAcademicYear}`,
        tone: 'indigo',
      });
    }
    return items.slice(0, 4);
  }, [visibleCards, grades, statusCounts, assessments.length, selectedAcademicYear]);

  const handleDownloadReport = () => {
    if (!activeCard) return;
    const studentName = activeCard.studentName || 'Siswa';
    const rowsHtml = (
      subjectScores.length > 0
        ? subjectScores
        : [
            {
              subjectName: 'Rata-rata Nilai Semester',
              kkm: 75,
              average: activeCard.finalAverage,
              predicate: formatPredicateLabel(activeCard.predicate),
              passed: true,
            },
          ]
    )
      .map(
        (s, idx) =>
          `<tr><td style="padding:8px;border:1px solid #cbd5e1;text-align:center">${idx + 1}</td><td style="padding:8px;border:1px solid #cbd5e1;font-weight:600">${s.subjectName}</td><td style="padding:8px;border:1px solid #cbd5e1;text-align:center">${s.kkm}</td><td style="padding:8px;border:1px solid #cbd5e1;text-align:center;font-weight:700">${formatScoreId(s.average)}</td><td style="padding:8px;border:1px solid #cbd5e1">${s.predicate}</td></tr>`,
      )
      .join('');

    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"/><title>E-Rapor Digital - ${studentName}</title></head><body style="font-family:system-ui,-apple-system,sans-serif;max-width:760px;margin:28px auto;color:#0f172a;line-height:1.5"><div style="border-bottom:3px solid #4f46e5;padding-bottom:12px;margin-bottom:20px"><h1 style="margin:0;font-size:20px;color:#312e81">E-RAPOR DIGITAL KURIKULUM MERDEKA</h1><p style="margin:4px 0 0;font-size:13px;color:#475569">${schoolName} · Tahun Ajaran ${activeCard.academicYearName || selectedAcademicYear} (${activeCard.semester || 'Ganjil'})</p></div><table style="width:100%;margin-bottom:16px;font-size:13px"><tr><td><strong>Nama Siswa:</strong> ${studentName}</td><td><strong>Kelas:</strong> ${activeCard.classroomName || '—'}</td></tr><tr><td><strong>NIS:</strong> ${activeCard.studentNis || '—'}</td><td><strong>Status Rapor:</strong> ${formatStatusLabel(activeCard.status).text}</td></tr></table><table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:18px"><thead><tr style="background:#eef2ff"><th style="padding:8px;border:1px solid #cbd5e1">No</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left">Mata Pelajaran</th><th style="padding:8px;border:1px solid #cbd5e1">KKM</th><th style="padding:8px;border:1px solid #cbd5e1">Nilai Akhir</th><th style="padding:8px;border:1px solid #cbd5e1;text-align:left">Predikat</th></tr></thead><tbody>${rowsHtml}</tbody></table><div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;margin-bottom:16px;font-size:13px"><strong>Rata-rata Akhir:</strong> ${formatScoreId(activeCard.finalAverage)} (${formatPredicateLabel(activeCard.predicate)}) · <strong>Kehadiran:</strong> ${activeCard.attendanceSummary?.rate ?? 100}%</div><div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px;font-size:13px"><strong>Catatan Wali Kelas:</strong><p style="margin:6px 0 0">${activeCard.homeroomNotes || 'Ananda menunjukkan perkembangan akademik dan karakter yang sangat baik sepanjang semester.'}</p></div><p style="margin-top:24px;font-size:11px;color:#64748b">Diterbitkan secara digital melalui Edumora pada ${formatDateId(activeCard.publishedAt || activeCard.headmasterApprovedAt)}.</p></body></html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `E-Rapor-${studentName.replace(/\s+/g, '-')}-${selectedAcademicYear.replace('/', '-')}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Dokumen E-Rapor Digital berhasil diunduh.', 'success');
  };

  const handleShareReport = async () => {
    if (!activeCard) return;
    const summaryText = `E-Rapor Digital ${schoolName}\nSiswa: ${activeCard.studentName} (${activeCard.classroomName || 'Kelas'})\nSemester ${activeCard.semester || 'Ganjil'} ${activeCard.academicYearName || selectedAcademicYear}\nRata-rata Akhir: ${formatScoreId(activeCard.finalAverage)} (${formatPredicateLabel(activeCard.predicate)})`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `E-Rapor Digital - ${activeCard.studentName}`,
          text: summaryText,
        });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
        notify('Ringkasan E-Rapor berhasil disalin untuk dibagikan.', 'success');
        return;
      }
      notify('Ringkasan E-Rapor siap dibagikan.', 'success');
    } catch {
      notify('Berbagi dibatalkan.', 'error');
    }
  };

  const handleQuickGradeSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const f = Object.fromEntries(new FormData(formEl));
    setSubmittingGrade(true);
    try {
      const r = await fetch(`/api/v1/schools/${schoolId}/grades`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, score: Number(f.score) }),
      });
      const j = await r.json();
      notify(r.ok ? 'Nilai siswa berhasil disimpan.' : j.error?.message || 'Gagal menyimpan nilai.', r.ok ? 'success' : 'error');
      if (r.ok) {
        formEl.reset();
        setGradeModalOpen(false);
        onSaved();
      }
    } catch {
      notify('Koneksi gagal saat menyimpan nilai.', 'error');
    } finally {
      setSubmittingGrade(false);
    }
  };

  const openGradeEntryModal = (mode: 'individual' | 'bulk' = 'individual') => {
    const firstAssId = assessments[0]?.id || '';
    if (!gradeAssessment && firstAssId) setGradeAssessment(firstAssId);
    const chosenBulkId = bulkAssessmentId || firstAssId;
    setBulkAssessmentId(chosenBulkId);
    hydrateBulkAssessmentScores(chosenBulkId);
    setGradeInputMode(mode);
    setGradeModalOpen(true);
  };

  const hydrateBulkAssessmentScores = (assId: string) => {
    const ass = assessments.find(a => a.id === assId);
    if (!ass) {
      setBulkScores({});
      return;
    }
    const next: Record<string, string> = {};
    students
      .filter(s => s.classroomId === ass.classroomId && s.status === 'ACTIVE')
      .forEach(s => {
        const found = grades.find(g => g.studentId === s.id && g.assessmentId === assId);
        next[s.id] = found !== undefined ? String(found.score) : '';
      });
    setBulkScores(next);
  };

  const bulkSelectedAssessment = assessments.find(a => a.id === bulkAssessmentId);
  const bulkClassStudents = useMemo(() => {
    if (!bulkSelectedAssessment) return [];
    return students.filter(s => s.classroomId === bulkSelectedAssessment.classroomId && s.status === 'ACTIVE');
  }, [students, bulkSelectedAssessment]);

  const handleBulkModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bulkSelectedAssessment) return;
    const rows = bulkClassStudents
      .map(s => {
        const raw = bulkScores[s.id];
        if (raw === undefined || raw === '') return null;
        const score = Number(raw);
        if (!Number.isFinite(score) || score < 0 || score > bulkSelectedAssessment.maxScore) return null;
        return { studentId: s.id, assessmentId: bulkSelectedAssessment.id, score };
      })
      .filter((r): r is { studentId: string; assessmentId: string; score: number } => r !== null);

    if (!rows.length) {
      notify('Isi minimal satu nilai siswa terlebih dahulu.', 'error');
      return;
    }
    setSavingBulkModal(true);
    try {
      const r = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/grades/bulk`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ classroomId: bulkSelectedAssessment.classroomId, rows }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error?.message || 'Gagal menyimpan nilai massal.');
      notify(`${rows.length} nilai berhasil disimpan untuk ${bulkSelectedAssessment.title}.`, 'success');
      setGradeModalOpen(false);
      onSaved();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan nilai massal.', 'error');
    } finally {
      setSavingBulkModal(false);
    }
  };

  const statusMeta = formatStatusLabel(activeCard?.status);
  const studentInitial = (activeCard?.studentName || students[0]?.fullName || 'S').trim().charAt(0).toUpperCase();
  const displayStudentName = activeCard?.studentName || students[0]?.fullName || 'Belum Ada Rapor';
  const displayStudentNis = activeCard?.studentNis || students[0]?.nis || '—';
  const displayClassName = activeCard?.classroomName || students[0]?.classroomName || 'Kelas 5-A';

  const sikapDimensions = [
    {
      title: 'Beriman, Bertakwa & Berakhlak Mulia',
      level: activeCard && activeCard.finalAverage >= 85 ? 'Sangat Berkembang' : 'Berkembang Sesuai Harapan',
      note: 'Menunjukkan sikap santun, jujur, dan peduli terhadap guru serta teman sebaya.',
    },
    {
      title: 'Mandiri & Tanggung Jawab Belajar',
      level: studentCompletionPct >= 100 ? 'Sangat Berkembang' : 'Berkembang Sesuai Harapan',
      note: 'Menyelesaikan asesmen formatif dan proyek kelas tepat waktu dengan inisiatif tinggi.',
    },
    {
      title: 'Bergotong Royong & Kolaborasi',
      level: (activeCard?.behaviorSummary?.meritPoints || 0) >= 10 ? 'Sangat Berkembang' : 'Berkembang Sesuai Harapan',
      note: 'Aktif berdiskusi kelompok dan membantu penyelesaian tugas proyek kolaboratif.',
    },
    {
      title: 'Bernalar Kritis & Kreatif',
      level: activeCard && activeCard.finalAverage >= 88 ? 'Sangat Berkembang' : 'Berkembang Sesuai Harapan',
      note: 'Mampu menganalisis persoalan kontekstual dan menyampaikan gagasan secara terstruktur.',
    },
  ];

  // Shared detailed tab content renderers (used by both Teacher sub-tabs & Parent tabs)
  const renderSubjectDetailTab = () => (
    <section className="space-y-3">
      <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-4 shadow-xs flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-sans text-[15px] font-bold text-slate-900 dark:text-white">
            Rincian Nilai per Mata Pelajaran
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {displayStudentName} &bull; Rekap asesmen formatif, sumatif lingkup materi, dan capaian kompetensi.
          </p>
        </div>
        {subjectScores.length > 0 && (
          <button
            type="button"
            onClick={() =>
              downloadCsv(`nilai-mapel-${displayStudentName.replace(/\s+/g, '-')}`, [
                ['Mata Pelajaran', 'KKM', 'Nilai Akhir', 'Predikat', 'Status'],
                ...subjectScores.map(s => [
                  s.subjectName,
                  s.kkm,
                  s.average,
                  s.predicate,
                  s.passed ? 'Tuntas' : 'Perlu Bimbingan',
                ]),
              ])
            }
            className="min-h-[38px] px-3 py-1.5 rounded-xl border border-indigo-200/80 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer hover:bg-indigo-50/50 dark:hover:bg-slate-800"
          >
            <Download className="w-3.5 h-3.5 text-[#5B52EA]" />
            <span>Ekspor CSV</span>
          </button>
        )}
      </div>

      {subjectScores.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {subjectScores.map(sub => (
            <article
              key={sub.subjectId}
              className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-4 shadow-xs space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#5B52EA] dark:text-indigo-400">
                    {sub.subjectCode} &bull; KKM {sub.kkm}
                  </div>
                  <h3 className="font-sans text-[15px] font-bold text-slate-900 dark:text-white leading-snug">
                    {sub.subjectName}
                  </h3>
                </div>
                <div className="text-right shrink-0 rounded-xl bg-[#F2F0FF] dark:bg-indigo-950/60 px-3 py-1.5">
                  <div className="text-lg font-extrabold text-[#4F46E5] dark:text-indigo-300 tabular-nums leading-none">
                    {formatScoreId(sub.average)}
                  </div>
                  <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">
                    {sub.predicate}
                  </div>
                </div>
              </div>

              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#5B52EA] to-[#818CF8]"
                  style={{ width: `${Math.min(100, Math.max(0, sub.average))}%` }}
                />
              </div>

              {sub.assessments.length > 0 && (
                <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
                  {sub.assessments.map(ass => (
                    <div key={ass.id} className="flex items-start justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 leading-snug">
                          {ass.title}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {ass.type.replaceAll('_', ' ')} &bull; {formatDateId(ass.dueDate)}
                        </div>
                        {ass.feedback && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 italic">
                            &ldquo;{ass.feedback}&rdquo;
                          </p>
                        )}
                      </div>
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums shrink-0 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-lg">
                        {ass.score}/{ass.maxScore}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
          Belum ada rincian nilai asesmen per mata pelajaran yang tercatat untuk siswa ini.
        </div>
      )}
    </section>
  );

  const renderSikapTab = () => (
    <section className="space-y-3">
      <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-4 shadow-xs space-y-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#5D53EA] dark:text-indigo-400" />
          <h2 className="font-sans text-[15px] font-bold text-slate-900 dark:text-white">
            Catatan Wali Kelas &bull; {displayStudentName}
          </h2>
        </div>
        <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-200 leading-relaxed bg-[#FAF9FF] dark:bg-slate-900/60 border border-indigo-50 dark:border-slate-800 rounded-xl p-3">
          {activeCard?.homeroomNotes ||
            'Ananda menunjukkan karakter positif, kedisiplinan yang baik, dan antusiasme tinggi selama proses pembelajaran.'}
        </p>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-4 shadow-xs space-y-3">
        <h3 className="font-sans text-sm font-bold text-slate-900 dark:text-white">
          Capaian Sikap &amp; Profil Pelajar Pancasila
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {sikapDimensions.map(dim => (
            <div
              key={dim.title}
              className="rounded-xl border border-slate-100 dark:border-slate-800 bg-[#FCFCFF] dark:bg-slate-900/50 p-3 space-y-1"
            >
              <div className="text-xs font-bold text-slate-900 dark:text-white">{dim.title}</div>
              <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">{dim.level}</div>
              <p className="text-[11.5px] text-slate-600 dark:text-slate-300 leading-relaxed">{dim.note}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );

  const renderKehadiranTab = () => (
    <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-4 shadow-xs space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-sans text-[15px] font-bold text-slate-900 dark:text-white">
            Rekap Kehadiran Semester &bull; {displayStudentName}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Tahun Ajaran {activeCard?.academicYearName || selectedAcademicYear} &bull; Semester {activeCard?.semester || 'Ganjil'}
          </p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums leading-none">
            {activeCard?.attendanceSummary?.rate ?? 100}%
          </div>
          <div className="text-[10.5px] font-semibold text-slate-500 dark:text-slate-400">Tingkat Kehadiran</div>
        </div>
      </div>

      <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
          style={{ width: `${activeCard?.attendanceSummary?.rate ?? 100}%` }}
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-xl bg-[#EBFBF3] dark:bg-emerald-950/40 p-3">
          <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Hadir</div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
            {activeCard?.attendanceSummary?.present ?? 0}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">hari aktif</div>
        </div>
        <div className="rounded-xl bg-[#ECF6FF] dark:bg-sky-950/40 p-3">
          <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">Izin</div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
            {activeCard?.attendanceSummary?.permit ?? 0}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">hari izin</div>
        </div>
        <div className="rounded-xl bg-[#FFF9E6] dark:bg-amber-950/40 p-3">
          <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">Sakit</div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
            {activeCard?.attendanceSummary?.sick ?? 0}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">hari sakit</div>
        </div>
        <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 p-3">
          <div className="text-[11px] font-semibold text-rose-700 dark:text-rose-300">Tanpa Keterangan</div>
          <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
            {activeCard?.attendanceSummary?.absent ?? 0}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">hari alpha</div>
        </div>
      </div>
    </section>
  );

  const renderPrestasiTab = () => (
    <section className="space-y-3">
      <div className="rounded-2xl bg-gradient-to-br from-[#F4F1FF] via-white to-[#FFF9E6] dark:from-indigo-950/50 dark:via-[#141c28] dark:to-amber-950/30 border border-indigo-100/80 dark:border-slate-800 p-4 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Total Poin Prestasi &bull; {displayStudentName}
          </div>
          <div className="text-3xl font-extrabold text-[#4F46E5] dark:text-indigo-300 tabular-nums mt-0.5">
            {activeCard?.behaviorSummary?.meritPoints ?? 0}{' '}
            <span className="text-xs font-semibold text-slate-500">poin</span>
          </div>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
          <Trophy className="w-6 h-6" />
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-4 space-y-2.5">
        <h2 className="font-sans text-[15px] font-bold text-slate-900 dark:text-white">
          Catatan Prestasi &amp; Apresiasi
        </h2>
        {activeCard?.behaviorSummary?.records && activeCard.behaviorSummary.records.length > 0 ? (
          <div className="space-y-2">
            {activeCard.behaviorSummary.records.map(rec => (
              <div
                key={rec.id}
                className="rounded-xl border border-slate-100 dark:border-slate-800 bg-[#FCFCFF] dark:bg-slate-900/50 p-3 flex items-start justify-between gap-2.5"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white">{rec.category}</div>
                  <p className="text-[11.5px] text-slate-600 dark:text-slate-300 mt-0.5">{rec.description}</p>
                  <div className="text-[10.5px] text-slate-400 mt-1">{formatDateId(rec.date)}</div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums shrink-0 ${
                    rec.type === 'MERIT'
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  {rec.type === 'MERIT' ? `+${rec.points}` : `-${Math.abs(rec.points)}`}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">Belum ada catatan poin prestasi tambahan pada semester ini.</p>
        )}
      </div>

      <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-4 space-y-2.5">
        <h3 className="font-sans text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <GraduationCap className="w-4 h-4 text-[#5D53EA] dark:text-indigo-400" />
          <span>Ekstrakurikuler &amp; Kegiatan</span>
        </h3>
        {activeCard?.extracurriculars && activeCard.extracurriculars.length > 0 ? (
          <div className="space-y-2">
            {activeCard.extracurriculars.map(ex => (
              <div
                key={ex.id}
                className="rounded-xl bg-[#FAF9FF] dark:bg-slate-900/60 border border-indigo-50 dark:border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{ex.title}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">{formatDateId(ex.startAt)}</div>
                </div>
                <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                  Aktif
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">Siswa belum terdaftar pada kegiatan ekstrakurikuler semester ini.</p>
        )}
      </div>
    </section>
  );

  // =========================================================================
  // TEACHER / PRINCIPAL / ADMIN REDESIGNED WORKSPACE
  // =========================================================================
  if (isTeacherWorkspace) {
    const teacherTabs: Array<{ id: TeacherTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
      { id: 'beranda', label: 'Beranda', icon: Home },
      { id: 'rapor', label: 'Rapor', icon: FileText },
      { id: 'mapel', label: 'Nilai Mapel', icon: BookOpen },
      { id: 'sikap', label: 'Sikap', icon: UserCheck },
      { id: 'kehadiran', label: 'Kehadiran', icon: CalendarCheck },
      { id: 'prestasi', label: 'Prestasi', icon: Trophy },
      { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
    ];

    const switcherItems: Array<{ id: 'timetables' | 'attendance' | 'grading'; label: string; icon: React.ComponentType<{ className?: string }> }> = [];
    if (canOpenTimetables) switcherItems.push({ id: 'timetables', label: 'Jadwal Pelajaran', icon: Calendar });
    if (canOpenAttendance) switcherItems.push({ id: 'attendance', label: 'Presensi Digital', icon: CalendarCheck });
    switcherItems.push({ id: 'grading', label: 'Rapor Digital', icon: FileText });

    const displayedAverage = teacherTab === 'beranda' ? classAverage ?? activeCard?.finalAverage : activeCard?.finalAverage;
    const displayedPredicate =
      teacherTab === 'beranda' && classAverage !== null
        ? predicateFromScore(classAverage)
        : formatPredicateLabel(activeCard?.predicate);

    return (
      <div className="max-w-6xl mx-auto space-y-3.5 pb-6 font-sans">
        {/* 1. TOP CONTEXTUAL SWITCHER: Jadwal Pelajaran | Presensi Digital | Rapor Digital */}
        {switcherItems.length > 1 && onNavigate && (
          <div
            className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-1 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.12)] grid gap-1"
            style={{ gridTemplateColumns: `repeat(${switcherItems.length}, minmax(0, 1fr))` }}
          >
            {switcherItems.map(item => {
              const Icon = item.icon;
              const isActive = item.id === 'grading';
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => !isActive && onNavigate(item.id)}
                  className={`min-h-[40px] px-2 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap truncate ${
                    isActive
                      ? 'bg-gradient-to-r from-[#5B52EA] to-[#7467F2] text-white shadow-xs cursor-default'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-[#F5F4FD] dark:hover:bg-slate-800 cursor-pointer'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* 2. PURPLE GRADIENT HERO BANNER */}
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B52EA] via-[#6E63F0] to-[#8C7FF8] text-white px-4 py-4 sm:px-6 sm:py-5 shadow-[0_12px_28px_-14px_rgba(79,70,229,0.55)]">
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div className="min-w-0 max-w-[65%] sm:max-w-[68%]">
              <h1 className="font-sans text-[20px] sm:text-[26px] font-extrabold tracking-tight leading-tight text-white">
                Penilaian &amp; Rapor Digital
              </h1>
              <p className="text-[11.5px] sm:text-sm text-indigo-100/95 leading-snug mt-1">
                Kelola nilai, asesmen, sikap, kehadiran, dan penerbitan rapor secara terintegrasi.
              </p>
            </div>
            <div className="shrink-0 w-[112px] sm:w-[158px] -mr-2 -my-2">
              <ReportBookBannerArt className="w-full h-auto drop-shadow-md" />
            </div>
          </div>
        </section>

        {/* 3. TEACHER IDENTITY & TAHUN AJARAN STRIP */}
        <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 px-3 py-2.5 sm:px-4 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.12)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <TeacherAvatarArt className="w-10 h-10 shrink-0" />
            <div className="min-w-0 flex flex-wrap items-center gap-1.5">
              <span className="text-[13.5px] sm:text-sm font-extrabold text-slate-900 dark:text-white truncate">
                {userName || 'Guru Pengampu'}
              </span>
              <span className="inline-flex items-center rounded-full bg-[#EFEFFD] dark:bg-indigo-950/70 text-[#4F46E5] dark:text-indigo-300 px-2.5 py-0.5 text-[10.5px] font-bold whitespace-nowrap">
                {roleBadgeTitle(role, displayClassName)}
              </span>
            </div>
          </div>

          <label className="relative flex items-center gap-1.5 rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-1.5 shrink-0 cursor-pointer">
            <Calendar className="w-3.5 h-3.5 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
            <div className="leading-none">
              <span className="block text-[9px] font-medium text-slate-500 dark:text-slate-400">Tahun Ajaran</span>
              <select
                aria-label="Tahun Ajaran"
                value={selectedAcademicYear}
                onChange={e => setSelectedAcademicYear(e.target.value)}
                className="appearance-none bg-transparent pr-3.5 text-[11px] font-extrabold text-slate-900 dark:text-white focus:outline-none cursor-pointer tabular-nums mt-0.5"
              >
                {academicYears.map(ay => (
                  <option key={ay} value={ay} className="text-slate-900">
                    {ay}
                  </option>
                ))}
              </select>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 -ml-3.5 pointer-events-none" />
          </label>
        </section>

        {/* 4. COMPACT CONTEXTUAL EDUMORA AI BAR */}
        {canOpenAi && onOpenAi && (
          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 px-3 py-2 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.12)] flex items-center gap-2.5">
            <EdumoraAiBotArt className="w-9 h-9 shrink-0" />
            <form
              onSubmit={e => {
                e.preventDefault();
                onOpenAi(
                  aiQuery.trim() ||
                    `Bantu susun catatan wali kelas, analisis ketuntasan belajar, dan deskripsi capaian rapor untuk ${displayClassName}.`,
                );
              }}
              className="flex-1 min-w-0 flex items-center gap-1.5 rounded-full bg-[#F6F5FC] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 pl-3.5 pr-1 py-1"
            >
              <input
                type="text"
                value={aiQuery}
                onChange={e => setAiQuery(e.target.value)}
                placeholder="Tanya Edumora AI untuk catatan rapor & analisis nilai..."
                aria-label="Tanya Edumora AI tentang penilaian dan rapor"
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

        {/* 5. 7-TAB NAVIGATION STRIP (Horizontal scroll on narrow mobile, 7-col grid on sm+) */}
        <div
          role="tablist"
          aria-label="Menu penilaian dan rapor guru"
          className="flex sm:grid sm:grid-cols-7 gap-1.5 overflow-x-auto pb-0.5"
        >
          {teacherTabs.map(tab => {
            const Icon = tab.icon;
            const active = teacherTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTeacherTab(tab.id)}
                className={`min-w-[70px] sm:min-w-0 shrink-0 min-h-[56px] px-2 py-2 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-br from-[#5B52EA] to-[#776CF5] border-[#5B52EA] text-white shadow-sm'
                    : 'bg-white dark:bg-[#141c28] border-indigo-100/80 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-indigo-300'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-[#5B52EA] dark:text-indigo-400'}`} />
                <span className="text-[10.5px] font-bold leading-none whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ACTIVE STUDENT PICKER BAR (Shown on Student-Scoped Tabs: Rapor, Mapel, Sikap, Kehadiran, Prestasi) */}
        {teacherTab !== 'beranda' && teacherTab !== 'pengaturan' && visibleCards.length > 0 && (
          <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <StudentCharacterAvatar name={displayStudentName} className="w-9 h-9 shrink-0" />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Siswa Dipilih</div>
                <select
                  aria-label="Pilih siswa untuk ditinjau"
                  value={activeCard?.id || ''}
                  onChange={e => setSelectedCardId(e.target.value)}
                  className="bg-transparent text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white focus:outline-none cursor-pointer max-w-full"
                >
                  {visibleCards.map(c => (
                    <option key={c.id} value={c.id} className="text-slate-900">
                      {c.studentName || 'Siswa'} · {c.classroomName || 'Kelas'} ({formatScoreId(c.finalAverage)})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border shrink-0 ${statusMeta.badgeClass}`}>
              {statusMeta.text}
            </span>
          </div>
        )}

        {/* ================================================================= */}
        {/* TEACHER TAB 1: BERANDA (Complete Integrated Mockup Dashboard)     */}
        {/* ================================================================= */}
        {teacherTab === 'beranda' && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
              {/* LEFT COLUMN: Rapor & Publikasi + Otorisasi & Daftar Rapor Siswa */}
              <div className="lg:col-span-6 space-y-3.5">
                {/* Card A: Rapor & Publikasi */}
                <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-[0_4px_18px_-8px_rgba(79,70,229,0.14)] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
                      <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white truncate">
                        Rapor &amp; Publikasi
                      </h2>
                    </div>
                    {activeCard && (
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border shrink-0 ${statusMeta.badgeClass}`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {statusMeta.text}
                      </span>
                    )}
                  </div>

                  {activeCard ? (
                    <div className="rounded-2xl border border-indigo-50 dark:border-slate-800 bg-[#FCFCFF] dark:bg-slate-900/50 p-3 space-y-3">
                      <div className="flex items-center gap-2.5 sm:gap-3.5">
                        <div className="w-[64px] sm:w-[82px] shrink-0">
                          <ERaporDocMedalArt className="w-full h-auto" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <h3 className="font-sans text-[13.5px] sm:text-[15px] font-extrabold text-slate-900 dark:text-white leading-snug">
                            Rapor Semester {activeCard.semester || 'Ganjil'}
                          </h3>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300">
                            Tahun Ajaran {activeCard.academicYearName || selectedAcademicYear}
                          </p>
                          <p className="text-[10.5px] text-slate-500 dark:text-slate-400 flex items-center gap-1 pt-0.5">
                            <Calendar className="w-3 h-3 shrink-0" />
                            <span className="truncate">
                              {activeCard.publishedAt
                                ? `Terbit: ${formatDateId(activeCard.publishedAt)}`
                                : activeCard.headmasterApprovedAt
                                  ? `Disetujui: ${formatDateId(activeCard.headmasterApprovedAt)}`
                                  : 'Menunggu persetujuan'}
                            </span>
                          </p>
                        </div>

                        <div className="shrink-0 w-[86px] sm:w-[106px] rounded-2xl bg-[#F0EFFE] dark:bg-indigo-950/60 border border-indigo-100/80 dark:border-indigo-900/60 px-2 py-2 text-center">
                          <div className="text-[9.5px] font-semibold text-slate-600 dark:text-slate-300 leading-tight">
                            Rata-rata Kelas
                          </div>
                          <div className="text-[20px] sm:text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                            {formatScoreId(displayedAverage)}
                          </div>
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded-full bg-emerald-100/90 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[9.5px] font-bold leading-none whitespace-nowrap">
                            {displayedPredicate}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => setShowFullReportModal(true)}
                          className="min-h-[40px] px-2 py-2 rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7467F2] hover:from-[#4B42D8] hover:to-[#6356E0] text-white text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
                        >
                          <Eye className="w-3.5 h-3.5 shrink-0" />
                          <span>Lihat Rapor</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadReport}
                          className="min-h-[40px] px-2 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-800 dark:text-slate-100 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5 shrink-0 text-slate-600 dark:text-slate-300" />
                          <span>Unduh PDF</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleShareReport()}
                          className="min-h-[40px] px-2 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-800 dark:text-slate-100 text-[11.5px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Share2 className="w-3.5 h-3.5 shrink-0 text-slate-600 dark:text-slate-300" />
                          <span>Bagikan</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-5 text-center text-xs text-slate-500">
                      Belum ada dokumen rapor pada periode ini.
                    </div>
                  )}
                </section>

                {/* Card B: Otorisasi & Daftar Rapor Siswa (With Search & Status Filter) */}
                <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-[0_4px_18px_-8px_rgba(79,70,229,0.14)] space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
                        <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white">
                          Otorisasi &amp; Daftar Rapor Siswa
                        </h2>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Pilih siswa untuk pratinjau rapor atau kelola persetujuan &amp; penerbitan ke wali.
                      </p>
                    </div>
                    <span className="rounded-full bg-[#F4F3FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-indigo-300 px-2.5 py-0.5 text-[11px] font-bold tabular-nums shrink-0">
                      {visibleCards.length} siswa
                    </span>
                  </div>

                  {/* Search & Status Filter Controls */}
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={reportSearch}
                        onChange={e => setReportSearch(e.target.value)}
                        placeholder="Cari nama siswa atau NIS..."
                        aria-label="Cari siswa pada daftar rapor"
                        className="w-full min-h-[40px] rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 pl-8.5 pr-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#5B52EA]/35"
                      />
                    </div>

                    <div role="group" aria-label="Filter status rapor" className="grid grid-cols-4 gap-1 bg-[#F5F4FD] dark:bg-slate-900 p-1 rounded-xl">
                      {(
                        [
                          { id: 'ALL', label: `Semua (${statusCounts.all})` },
                          { id: 'PUBLISHED', label: `Terbit (${statusCounts.published})` },
                          { id: 'APPROVED', label: `Setuju (${statusCounts.approved})` },
                          { id: 'DRAFT', label: `Draft (${statusCounts.draft})` },
                        ] as Array<{ id: StatusFilter; label: string }>
                      ).map(f => (
                        <button
                          key={f.id}
                          type="button"
                          aria-pressed={statusFilter === f.id}
                          onClick={() => setStatusFilter(f.id)}
                          className={`min-h-[32px] px-1 py-1 rounded-lg text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap truncate ${
                            statusFilter === f.id
                              ? 'bg-white dark:bg-[#1e293b] text-[#4F46E5] dark:text-indigo-300 shadow-2xs'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Student Report Rows */}
                  <div className="space-y-2">
                    {filteredReportCards.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-4 text-center text-xs text-slate-500">
                        Tidak ada rapor siswa yang sesuai dengan filter.
                      </div>
                    ) : (
                      filteredReportCards.map(rep => {
                        const meta = formatStatusLabel(rep.status);
                        const isSelected = activeCard?.id === rep.id;
                        return (
                          <div
                            key={rep.id}
                            data-record-id={rep.id}
                            className={`rounded-2xl border px-3 py-2.5 transition-colors space-y-2 ${
                              isSelected
                                ? 'border-[#5B52EA] bg-[#F7F6FF] dark:bg-indigo-950/35'
                                : 'border-slate-100 dark:border-slate-800 bg-[#FCFCFF] dark:bg-slate-900/40 hover:border-indigo-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCardId(rep.id);
                                  setShowFullReportModal(true);
                                }}
                                className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <StudentCharacterAvatar name={rep.studentName || 'Siswa'} className="w-9 h-9 shrink-0" />
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                                    {rep.studentName}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                    Rata-rata{' '}
                                    <strong className="text-slate-800 dark:text-slate-100">
                                      {formatScoreId(rep.finalAverage)}
                                    </strong>{' '}
                                    &bull; {rep.classroomName || 'Kelas'}
                                  </div>
                                </div>
                              </button>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold border ${meta.badgeClass}`}
                                >
                                  {rep.status === 'PUBLISHED' && <Lock className="w-2.5 h-2.5" />}
                                  {meta.text}
                                </span>
                                <button
                                  type="button"
                                  aria-label={`Pratinjau rapor ${rep.studentName}`}
                                  onClick={() => {
                                    setSelectedCardId(rep.id);
                                    setShowFullReportModal(true);
                                  }}
                                  className="w-7 h-7 rounded-lg text-slate-400 hover:text-[#5B52EA] hover:bg-indigo-50 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                                >
                                  <ChevronRight className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Role-Gated Authorization Bar (Strictly preserves Principal/Admin RBAC) */}
                            {(canAuthorizeReport && (rep.status === 'DRAFT' || rep.status === 'APPROVED')) ||
                            rep.status === 'PUBLISHED' ? (
                              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-indigo-50/90 dark:border-slate-800">
                                <span className="text-[10.5px] text-slate-500 dark:text-slate-400 tabular-nums">
                                  NIS {rep.studentNis || '—'}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {canAuthorizeReport && rep.status === 'DRAFT' && (
                                    <button
                                      type="button"
                                      onClick={() => onApproveReportCard(rep.id)}
                                      className="min-h-[30px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      Setujui Rapor
                                    </button>
                                  )}
                                  {canAuthorizeReport && rep.status === 'APPROVED' && (
                                    <button
                                      type="button"
                                      onClick={() => onPublishReportCard(rep.id)}
                                      className="min-h-[30px] px-2.5 py-1 rounded-lg bg-[#5B52EA] hover:bg-[#4B42D8] text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      Terbitkan ke Wali
                                    </button>
                                  )}
                                  {rep.status === 'PUBLISHED' && (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                                      <Lock className="w-3 h-3" />
                                      Sah &amp; Terkunci
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : null}
                          </div>
                        );
                      })
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="w-full min-h-[42px] rounded-xl border border-indigo-200/80 dark:border-slate-700 bg-[#F7F6FF] dark:bg-indigo-950/40 hover:bg-[#EFEFFD] text-[#4F46E5] dark:text-indigo-300 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <PencilLine className="w-3.5 h-3.5" />
                    <span>Atur Otorisasi Rapor</span>
                  </button>
                </section>
              </div>

              {/* RIGHT COLUMN: Ringkasan Hasil Belajar + Quick Actions + Aktivitas Terbaru */}
              <div className="lg:col-span-6 space-y-3.5">
                {/* Card C: Ringkasan Hasil Belajar (4 Pastel Stat Tiles) */}
                <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-[0_4px_18px_-8px_rgba(79,70,229,0.14)] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
                      <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white">
                        Ringkasan Hasil Belajar
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setTeacherTab('mapel')}
                      className="text-xs font-bold text-[#5B52EA] dark:text-indigo-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>Lihat Detail</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <div className="rounded-2xl bg-[#EBFBF3] dark:bg-emerald-950/40 border border-emerald-100/80 dark:border-emerald-900/50 p-3 text-center space-y-1">
                      <div className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto">
                        <Star className="w-3.5 h-3.5 fill-white" />
                      </div>
                      <div className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 leading-tight">
                        Rata-rata Kelas
                      </div>
                      <div className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums leading-none pt-0.5">
                        {formatScoreId(classAverage ?? activeCard?.finalAverage)}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#F4F1FF] dark:bg-violet-950/40 border border-violet-100/80 dark:border-violet-900/50 p-3 text-center space-y-1">
                      <div className="w-7 h-7 rounded-full bg-violet-500 text-white flex items-center justify-center mx-auto">
                        <Award className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 leading-tight">
                        Predikat Capaian
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white leading-tight pt-1">
                        {displayedPredicate}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#ECF6FF] dark:bg-sky-950/40 border border-sky-100/80 dark:border-sky-900/50 p-3 text-center space-y-1">
                      <div className="w-7 h-7 rounded-full bg-sky-500 text-white flex items-center justify-center mx-auto">
                        <BarChart3 className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 leading-tight">
                        Rapor Terbit
                      </div>
                      <div className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums leading-none pt-0.5">
                        {statusCounts.published} / {statusCounts.all}
                      </div>
                    </div>

                    <div className="rounded-2xl bg-[#FFF9E6] dark:bg-amber-950/40 border border-amber-100/80 dark:border-amber-900/50 p-3 text-center space-y-1">
                      <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center mx-auto">
                        <Trophy className="w-3.5 h-3.5" />
                      </div>
                      <div className="text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 leading-tight">
                        Ketuntasan Belajar
                      </div>
                      <div className="text-lg font-extrabold text-slate-900 dark:text-white tabular-nums leading-none pt-0.5">
                        {classCompletionPct}%
                      </div>
                    </div>
                  </div>
                </section>

                {/* Card D: 3 Quick Action Disclosure Cards (Matching Mockup!) */}
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => openGradeEntryModal('individual')}
                    className="w-full min-h-[54px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 hover:border-[#5B52EA]/50 px-4 py-3 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.12)] flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-[#F0EFFE] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0">
                        <PencilLine className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-extrabold text-slate-900 dark:text-white truncate">
                          Input Nilai &amp; Asesmen
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Input individual per siswa atau massal per asesmen
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>

                  {/* Accordion: Ringkasan Nilai per Mata Pelajaran */}
                  <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.12)] overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={openSubjectAccordion}
                      onClick={() => setOpenSubjectAccordion(v => !v)}
                      className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-indigo-50/30 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-[#F0EFFE] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <span className="text-[13.5px] font-extrabold text-slate-900 dark:text-white truncate">
                          Ringkasan Nilai per Mata Pelajaran
                        </span>
                      </div>
                      {openSubjectAccordion ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>

                    {openSubjectAccordion && (
                      <div className="px-4 pb-3.5 pt-1 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        {subjectScores.length > 0 ? (
                          subjectScores.map(sub => (
                            <div
                              key={sub.subjectId}
                              className="rounded-xl bg-[#FAF9FF] dark:bg-slate-900/60 border border-indigo-50 dark:border-slate-800 p-2.5 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {sub.subjectName}
                                </div>
                                <div className="text-[10.5px] text-slate-500">
                                  KKM {sub.kkm} &bull; {sub.predicate}
                                </div>
                              </div>
                              <div className="text-right shrink-0">
                                <div className="text-sm font-extrabold text-[#4F46E5] dark:text-indigo-300 tabular-nums">
                                  {formatScoreId(sub.average)}
                                </div>
                                <div className="text-[10px] font-bold text-emerald-600">
                                  {sub.passed ? 'Tuntas' : 'Remedial'}
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-slate-500 py-1">
                            Rata-rata kelas saat ini {formatScoreId(displayedAverage)}.
                          </p>
                        )}
                      </div>
                    )}
                  </section>

                  {/* Accordion: Perkembangan Belajar */}
                  <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.12)] overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={openProgressAccordion}
                      onClick={() => setOpenProgressAccordion(v => !v)}
                      className="w-full min-h-[52px] px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-indigo-50/30 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-[#F0EFFE] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0">
                          <TrendingUp className="w-4 h-4" />
                        </div>
                        <span className="text-[13.5px] font-extrabold text-slate-900 dark:text-white truncate">
                          Perkembangan Belajar
                        </span>
                      </div>
                      {openProgressAccordion ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>

                    {openProgressAccordion && (
                      <div className="px-4 pb-3.5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                        {allAssessmentsFlat.length > 0 && (
                          <div className="flex items-end gap-2 h-24 pt-2 rounded-xl bg-[#FAF9FF] dark:bg-slate-900/60 p-2.5">
                            {allAssessmentsFlat.slice(0, 6).map(item => {
                              const pct = Math.min(100, Math.max(15, Math.round((item.score / (item.maxScore || 100)) * 100)));
                              return (
                                <div key={item.id} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                                  <span className="text-[10px] font-bold text-[#4F46E5] dark:text-indigo-300 tabular-nums">
                                    {item.score}
                                  </span>
                                  <div className="w-full max-w-[30px] h-12 rounded-lg bg-indigo-100/80 dark:bg-slate-800 flex items-end overflow-hidden">
                                    <div
                                      className="w-full rounded-t-md bg-gradient-to-t from-[#5B52EA] to-[#8B82FA]"
                                      style={{ height: `${pct}%` }}
                                    />
                                  </div>
                                  <span className="text-[9.5px] font-semibold text-slate-500 truncate max-w-full">
                                    {item.subjectCode}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 p-2.5 text-xs text-slate-700 dark:text-slate-200">
                          <span className="font-bold text-emerald-800 dark:text-emerald-300">Catatan: </span>
                          {activeCard?.homeroomNotes || 'Capaian kelas konsisten di atas KKM.'}
                        </div>
                      </div>
                    )}
                  </section>
                </div>

                {/* Card E: Aktivitas Terbaru */}
                <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-3.5 sm:p-4 shadow-[0_4px_18px_-8px_rgba(79,70,229,0.14)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
                      <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white">
                        Aktivitas Terbaru
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAuthModalOpen(true)}
                      className="text-xs font-bold text-[#5B52EA] dark:text-indigo-400 hover:underline inline-flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
                    >
                      <span>Lihat Semua</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {recentActivities.map(act => (
                      <div key={act.id} className="py-2 first:pt-0.5 last:pb-0 flex items-center gap-3">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                            act.tone === 'emerald'
                              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : act.tone === 'violet'
                                ? 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300'
                                : 'bg-indigo-50 text-[#5B52EA] dark:bg-indigo-950/60 dark:text-indigo-300'
                          }`}
                        >
                          {act.tone === 'emerald' ? (
                            <CheckCircle2 className="w-4 h-4" />
                          ) : act.tone === 'violet' ? (
                            <Users className="w-4 h-4" />
                          ) : (
                            <PencilLine className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                            {act.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {act.time}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>

            {/* FULL-WIDTH BOTTOM SECTION: MATRIKS NILAI KELAS (Mobile Per-Siswa Cards + Desktop Matrix + Excel Import/Export) */}
            {schoolId && (
              <TeacherGradeMatrixSection
                students={students}
                assessments={assessments}
                grades={grades}
                token={token}
                schoolId={schoolId}
                onSaved={onSaved}
                notify={notify}
              />
            )}
          </div>
        )}

        {/* TEACHER TAB 2: RAPOR */}
        {teacherTab === 'rapor' && (
          <div className="space-y-3.5">
            {activeCard ? (
              <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 space-y-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h2 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">
                      E-Rapor {activeCard.studentName}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      NIS {activeCard.studentNis || '—'} &bull; {activeCard.classroomName || 'Kelas'} &bull; Semester{' '}
                      {activeCard.semester || 'Ganjil'} {activeCard.academicYearName || selectedAcademicYear}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {canAuthorizeReport && activeCard.status === 'DRAFT' && (
                      <button
                        type="button"
                        onClick={() => onApproveReportCard(activeCard.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        Setujui Rapor
                      </button>
                    )}
                    {canAuthorizeReport && activeCard.status === 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => onPublishReportCard(activeCard.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white text-xs font-bold cursor-pointer"
                      >
                        Terbitkan ke Wali
                      </button>
                    )}
                    {activeCard.status === 'PUBLISHED' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 px-3 py-1 text-xs font-bold">
                        <Lock className="w-3.5 h-3.5" />
                        Sah &amp; Terkunci
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl bg-[#EBFBF3] dark:bg-emerald-950/40 p-3">
                    <div className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Rata-rata Akhir</div>
                    <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {formatScoreId(activeCard.finalAverage)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#F4F1FF] dark:bg-violet-950/40 p-3">
                    <div className="text-[11px] font-semibold text-violet-700 dark:text-violet-300">Predikat</div>
                    <div className="text-base font-extrabold text-slate-900 dark:text-white mt-1">
                      {formatPredicateLabel(activeCard.predicate)}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#ECF6FF] dark:bg-sky-950/40 p-3">
                    <div className="text-[11px] font-semibold text-sky-700 dark:text-sky-300">Peringkat Kelas</div>
                    <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {activeCard.classRank ? `${activeCard.classRank} / ${activeCard.classSize || activeCard.classRank}` : '—'}
                    </div>
                  </div>
                  <div className="rounded-xl bg-[#FFF9E6] dark:bg-amber-950/40 p-3">
                    <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">Kehadiran</div>
                    <div className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-0.5">
                      {activeCard.attendanceSummary?.rate ?? 100}%
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFullReportModal(true)}
                    className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7467F2] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Pratinjau Rapor Lengkap</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadReport}
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Unduh Dokumen</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShareReport()}
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>Bagikan Ringkasan</span>
                  </button>
                </div>
              </section>
            ) : (
              <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-slate-200 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
                Belum ada rapor digital yang tersedia.
              </div>
            )}
          </div>
        )}

        {teacherTab === 'mapel' && renderSubjectDetailTab()}
        {teacherTab === 'sikap' && renderSikapTab()}
        {teacherTab === 'kehadiran' && renderKehadiranTab()}
        {teacherTab === 'prestasi' && renderPrestasiTab()}

        {/* TEACHER TAB 7: PENGATURAN */}
        {teacherTab === 'pengaturan' && (
          <section className="space-y-3">
            <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/80 dark:border-slate-800 p-4 space-y-3 shadow-xs">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#5B52EA]" />
                <h2 className="font-sans text-[15px] font-extrabold text-slate-900 dark:text-white">
                  Pengaturan Penilaian &amp; Hak Akses Otorisasi
                </h2>
              </div>

              <div className="rounded-xl bg-[#FAF9FF] dark:bg-slate-900/60 border border-indigo-100/80 dark:border-slate-800 p-3.5 text-xs space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white">
                  Peran Aktif: {roleBadgeTitle(role, displayClassName)}
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  {canAuthorizeReport
                    ? 'Anda memiliki wewenang penuh untuk menginput nilai, menyetujui rapor, menerbitkan rapor ke wali murid, serta mengunci rapor yang telah sah.'
                    : 'Anda dapat menginput nilai individual/massal, mengimpor nilai Excel, serta mempratinjau rapor siswa. Persetujuan, penerbitan ke wali, dan penguncian rapor dilakukan oleh Kepala Sekolah.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 space-y-1">
                  <div className="font-bold text-slate-900 dark:text-white">Rentang Predikat Kurikulum Merdeka</div>
                  <div className="text-slate-600 dark:text-slate-300 tabular-nums">
                    90 – 100: Sangat Baik &bull; 80 – 89: Baik
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 tabular-nums">
                    70 – 79: Cukup &bull; &lt; 70: Perlu Bimbingan
                  </div>
                </div>
                <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-3 space-y-1">
                  <div className="font-bold text-slate-900 dark:text-white">Standar Ketuntasan Minimum (KKM)</div>
                  <div className="text-slate-600 dark:text-slate-300 tabular-nums">
                    KKM Sekolah: <strong>75</strong> &bull; Semester Ganjil {selectedAcademicYear}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => openGradeEntryModal('bulk')}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white text-xs font-bold cursor-pointer"
                >
                  Buka Input Nilai Massal
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsv(`rekap-rapor-${selectedAcademicYear.replace('/', '-')}`, [
                      ['NIS', 'Nama Siswa', 'Kelas', 'Rata-rata', 'Predikat', 'Status'],
                      ...visibleCards.map(c => [
                        c.studentNis || '',
                        c.studentName || '',
                        c.classroomName || '',
                        c.finalAverage,
                        formatPredicateLabel(c.predicate),
                        formatStatusLabel(c.status).text,
                      ]),
                    ])
                  }
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-indigo-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Ekspor Rekap Rapor CSV</span>
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ================================================================= */}
        {/* MODAL: INPUT NILAI INDIVIDUAL & MASSAL                            */}
        {/* ================================================================= */}
        {gradeModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Input Nilai dan Asesmen"
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div className="bg-white dark:bg-[#141c28] w-full sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-indigo-100 dark:border-slate-800 shadow-2xl p-4 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h2 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">
                    Input Nilai &amp; Asesmen
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Pilih input per siswa atau input massal untuk satu asesmen sekaligus.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup modal input nilai"
                  onClick={() => setGradeModalOpen(false)}
                  className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Switcher: Individual vs Massal */}
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#F4F3FF] dark:bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => setGradeInputMode('individual')}
                  className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    gradeInputMode === 'individual'
                      ? 'bg-[#5B52EA] text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Input Individual
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGradeInputMode('bulk');
                    const id = bulkAssessmentId || assessments[0]?.id || '';
                    setBulkAssessmentId(id);
                    hydrateBulkAssessmentScores(id);
                  }}
                  className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                    gradeInputMode === 'bulk'
                      ? 'bg-[#5B52EA] text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  Input Massal
                </button>
              </div>

              {gradeInputMode === 'individual' ? (
                <form className="grid gap-3 sm:grid-cols-2" onSubmit={handleQuickGradeSubmit}>
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 sm:col-span-2">
                    Asesmen
                    <select
                      name="assessmentId"
                      required
                      value={gradeAssessment}
                      onChange={e => setGradeAssessment(e.target.value)}
                      className="mt-1 block w-full min-h-[42px] border border-indigo-100 dark:border-slate-700 rounded-xl px-3 py-2 bg-[#FAF9FF] dark:bg-slate-900 text-xs"
                    >
                      <option value="">Pilih asesmen</option>
                      {assessments.map(a => (
                        <option key={a.id} value={a.id}>
                          {a.title} &middot; {a.classroomName}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 sm:col-span-2">
                    Siswa
                    <select
                      name="studentId"
                      required
                      className="mt-1 block w-full min-h-[42px] border border-indigo-100 dark:border-slate-700 rounded-xl px-3 py-2 bg-[#FAF9FF] dark:bg-slate-900 text-xs"
                    >
                      <option value="">Pilih siswa</option>
                      {students
                        .filter(x => !gradeAssessment || x.classroomId === assessments.find(a => a.id === gradeAssessment)?.classroomId)
                        .map(x => (
                          <option key={x.id} value={x.id}>
                            {x.fullName} {x.nis ? `(${x.nis})` : ''}
                          </option>
                        ))}
                    </select>
                  </label>

                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Nilai (Maks. {assessments.find(a => a.id === gradeAssessment)?.maxScore || 100})
                    <input
                      name="score"
                      type="number"
                      inputMode="decimal"
                      required
                      min="0"
                      max={assessments.find(a => a.id === gradeAssessment)?.maxScore || 100}
                      className="mt-1 block w-full min-h-[42px] border border-indigo-100 dark:border-slate-700 rounded-xl px-3 py-2 bg-[#FAF9FF] dark:bg-slate-900 text-xs tabular-nums"
                    />
                  </label>

                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    Catatan / Umpan Balik
                    <input
                      name="feedback"
                      placeholder="Opsional..."
                      className="mt-1 block w-full min-h-[42px] border border-indigo-100 dark:border-slate-700 rounded-xl px-3 py-2 bg-[#FAF9FF] dark:bg-slate-900 text-xs"
                    />
                  </label>

                  <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setGradeModalOpen(false)}
                      className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={submittingGrade}
                      className="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7467F2] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      {submittingGrade ? 'Menyimpan...' : 'Simpan Nilai'}
                    </button>
                  </div>
                </form>
              ) : (
                <form className="space-y-3" onSubmit={handleBulkModalSubmit}>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Pilih Asesmen Kelas
                    <select
                      value={bulkAssessmentId}
                      onChange={e => {
                        setBulkAssessmentId(e.target.value);
                        hydrateBulkAssessmentScores(e.target.value);
                      }}
                      className="mt-1 block w-full min-h-[42px] border border-indigo-100 dark:border-slate-700 rounded-xl px-3 py-2 bg-[#FAF9FF] dark:bg-slate-900 text-xs"
                    >
                      {assessments.map(a => (
                        <option key={a.id} value={a.id}>
                          {a.title} &middot; {a.classroomName} (Maks. {a.maxScore})
                        </option>
                      ))}
                    </select>
                  </label>

                  {/* Quick Fill Helper */}
                  <div className="flex items-center gap-2 rounded-xl bg-[#FAF9FF] dark:bg-slate-900/60 border border-indigo-100/80 dark:border-slate-800 p-2.5">
                    <input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={bulkSelectedAssessment?.maxScore || 100}
                      value={bulkQuickFill}
                      onChange={e => setBulkQuickFill(e.target.value)}
                      placeholder="Nilai default..."
                      aria-label="Nilai default untuk baris kosong"
                      className="flex-1 min-w-0 min-h-[36px] rounded-lg border border-indigo-100 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!bulkQuickFill) return;
                        setBulkScores(prev => {
                          const next = { ...prev };
                          bulkClassStudents.forEach(s => {
                            if (!next[s.id]) next[s.id] = bulkQuickFill;
                          });
                          return next;
                        });
                      }}
                      className="min-h-[36px] px-3 rounded-lg bg-[#EFEFFD] dark:bg-indigo-950/70 text-[#4F46E5] dark:text-indigo-300 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      Isi yang Kosong
                    </button>
                  </div>

                  {/* Student Score Stack */}
                  <div className="space-y-2 max-h-[42vh] overflow-y-auto pr-0.5">
                    {bulkClassStudents.map(s => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-[#FCFCFF] dark:bg-slate-900/50 px-3 py-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <StudentCharacterAvatar name={s.fullName} className="w-8 h-8 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{s.fullName}</div>
                            <div className="text-[10.5px] text-slate-500 tabular-nums">NIS {s.nis || '—'}</div>
                          </div>
                        </div>
                        <input
                          type="number"
                          inputMode="decimal"
                          min={0}
                          max={bulkSelectedAssessment?.maxScore || 100}
                          step="any"
                          placeholder="—"
                          aria-label={`Nilai massal ${s.fullName}`}
                          value={bulkScores[s.id] ?? ''}
                          onChange={e => setBulkScores(prev => ({ ...prev, [s.id]: e.target.value }))}
                          className="w-20 min-h-[38px] rounded-xl border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 text-center text-xs font-extrabold tabular-nums"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => setGradeModalOpen(false)}
                      className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={savingBulkModal}
                      className="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#7467F2] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      {savingBulkModal ? 'Menyimpan...' : 'Simpan Semua Nilai'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* MODAL: ATUR OTORISASI, PERSETUJUAN & PENGUNCIAN RAPOR             */}
        {/* ================================================================= */}
        {authModalOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Atur Otorisasi Rapor"
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div className="bg-white dark:bg-[#141c28] w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-indigo-100 dark:border-slate-800 shadow-2xl p-4 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h2 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">
                    Otorisasi, Persetujuan &amp; Penguncian Rapor
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {canAuthorizeReport
                      ? 'Setujui draft rapor lalu terbitkan ke wali murid untuk mengunci dokumen secara resmi.'
                      : 'Pantau progres persetujuan rapor. Persetujuan & penerbitan resmi dilakukan oleh Kepala Sekolah.'}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup modal otorisasi rapor"
                  onClick={() => setAuthModalOpen(false)}
                  className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                {visibleCards.map(rep => {
                  const meta = formatStatusLabel(rep.status);
                  return (
                    <div
                      key={rep.id}
                      className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-[#FCFCFF] dark:bg-slate-900/50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <StudentCharacterAvatar name={rep.studentName || 'Siswa'} className="w-9 h-9 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-xs font-extrabold text-slate-900 dark:text-white truncate">
                            {rep.studentName}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            NIS {rep.studentNis || '—'} &bull; {rep.classroomName || 'Kelas'} &bull; Nilai{' '}
                            <strong className="text-slate-800 dark:text-slate-100">{formatScoreId(rep.finalAverage)}</strong>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2 shrink-0">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border ${meta.badgeClass}`}>
                          {meta.text}
                        </span>
                        {canAuthorizeReport && rep.status === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={() => onApproveReportCard(rep.id)}
                            className="min-h-[34px] px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                          >
                            Setujui Rapor
                          </button>
                        )}
                        {canAuthorizeReport && rep.status === 'APPROVED' && (
                          <button
                            type="button"
                            onClick={() => onPublishReportCard(rep.id)}
                            className="min-h-[34px] px-3 py-1 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white text-xs font-bold cursor-pointer"
                          >
                            Terbitkan ke Wali
                          </button>
                        )}
                        {rep.status === 'PUBLISHED' && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            <Lock className="w-3.5 h-3.5" />
                            Sah &amp; Terkunci
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}

        {/* FULL OFFICIAL E-RAPOR MODAL ("Lihat Rapor") */}
        {showFullReportModal && activeCard && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pratinjau E-Rapor Digital"
            className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <div className="bg-white dark:bg-[#141c28] w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-indigo-100 dark:border-slate-800 shadow-2xl p-4 sm:p-6 space-y-4">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <div className="text-[11px] font-semibold text-[#5B52EA] dark:text-indigo-400">
                    {schoolName} &bull; Kurikulum Merdeka
                  </div>
                  <h2 className="font-sans text-lg font-extrabold text-slate-900 dark:text-white">
                    E-Rapor Semester {activeCard.semester || 'Ganjil'} {activeCard.academicYearName || selectedAcademicYear}
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Tutup pratinjau rapor"
                  onClick={() => setShowFullReportModal(false)}
                  className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-[#FAF9FF] dark:bg-slate-900/60 rounded-2xl p-3 border border-indigo-50 dark:border-slate-800">
                <div>
                  <div className="text-[10.5px] text-slate-500">Nama Siswa</div>
                  <div className="font-bold text-slate-900 dark:text-white">{activeCard.studentName}</div>
                </div>
                <div>
                  <div className="text-[10.5px] text-slate-500">NIS / Kelas</div>
                  <div className="font-bold text-slate-900 dark:text-white tabular-nums">
                    {activeCard.studentNis} &bull; {activeCard.classroomName}
                  </div>
                </div>
                <div>
                  <div className="text-[10.5px] text-slate-500">Rata-rata Akhir</div>
                  <div className="font-extrabold text-[#4F46E5] dark:text-indigo-300 tabular-nums">
                    {formatScoreId(activeCard.finalAverage)} ({formatPredicateLabel(activeCard.predicate)})
                  </div>
                </div>
                <div>
                  <div className="text-[10.5px] text-slate-500">Kehadiran</div>
                  <div className="font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {activeCard.attendanceSummary?.rate ?? 100}%
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800">
                      <th className="py-2.5 px-3">Mata Pelajaran</th>
                      <th className="py-2.5 px-3 text-center">KKM</th>
                      <th className="py-2.5 px-3 text-center">Nilai</th>
                      <th className="py-2.5 px-3">Predikat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {subjectScores.length > 0 ? (
                      subjectScores.map(sub => (
                        <tr key={sub.subjectId}>
                          <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{sub.subjectName}</td>
                          <td className="py-2.5 px-3 text-center text-slate-500 tabular-nums">{sub.kkm}</td>
                          <td className="py-2.5 px-3 text-center font-bold text-[#4F46E5] dark:text-indigo-300 tabular-nums">
                            {formatScoreId(sub.average)}
                          </td>
                          <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{sub.predicate}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">Capaian Rata-rata Semester</td>
                        <td className="py-2.5 px-3 text-center text-slate-500 tabular-nums">75</td>
                        <td className="py-2.5 px-3 text-center font-bold text-[#4F46E5] dark:text-indigo-300 tabular-nums">
                          {formatScoreId(activeCard.finalAverage)}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                          {formatPredicateLabel(activeCard.predicate)}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 p-3.5 text-xs space-y-1">
                <div className="font-bold text-emerald-800 dark:text-emerald-300">Catatan Wali Kelas</div>
                <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                  {activeCard.homeroomNotes || 'Ananda menunjukkan prestasi belajar dan sikap yang sangat baik.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {canAuthorizeReport && activeCard.status === 'DRAFT' && (
                  <button
                    type="button"
                    onClick={() => onApproveReportCard(activeCard.id)}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Setujui Rapor
                  </button>
                )}
                {canAuthorizeReport && activeCard.status === 'APPROVED' && (
                  <button
                    type="button"
                    onClick={() => onPublishReportCard(activeCard.id)}
                    className="px-4 py-2 rounded-xl bg-indigo-950 dark:bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Terbitkan ke Wali
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="px-4 py-2 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Dokumen E-Rapor</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowFullReportModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // PARENT / STUDENT E-RAPOR DIGITAL VIEW (Preserved Cleanly)
  // =========================================================================
  const parentTabs: Array<{ id: ParentTabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'rapor', label: 'Rapor', icon: FileText },
    { id: 'mapel', label: 'Nilai Mapel', icon: BookOpen },
    { id: 'sikap', label: 'Sikap', icon: Award },
    { id: 'kehadiran', label: 'Kehadiran', icon: CalendarCheck },
    { id: 'prestasi', label: 'Prestasi', icon: Trophy },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-3.5 pb-6 font-sans">
      {/* 1. COMPACT GRADIENT HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B60EC] via-[#7A79F6] to-[#AEA7FB] text-white shadow-[0_12px_28px_-12px_rgba(91,96,236,0.45)]">
        <div className="relative z-10 px-4 py-4 sm:px-6 sm:py-5">
          <h1 className="font-sans text-[17.5px] sm:text-2xl font-extrabold tracking-tight leading-snug text-white whitespace-nowrap">
            Penilaian &bull; E-Rapor Digital
          </h1>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-[11.5px] sm:text-[13px] text-white/90 leading-relaxed max-w-[62%] sm:max-w-[66%]">
              Hasil belajar, sikap, dan perkembangan anak di sekolah dalam satu tempat.
            </p>
            <div className="shrink-0 w-[114px] sm:w-[156px] -mt-5 sm:-mt-7 -mr-1 sm:mr-0 -mb-2">
              <ReportBookBannerArt className="w-full h-auto drop-shadow-md" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. STUDENT IDENTITY & ACADEMIC YEAR BAR */}
      <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 px-3 py-2.5 sm:px-4 sm:py-3 shadow-[0_4px_18px_-8px_rgba(79,70,229,0.14)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-full bg-[#E8E6FD] dark:bg-indigo-950/80 text-[#4F46E5] dark:text-indigo-300 font-bold text-base flex items-center justify-center shrink-0 ring-3 ring-[#F4F3FF] dark:ring-indigo-950/40">
            {studentInitial}
          </div>
          <div className="min-w-0 flex-1">
            {visibleCards.length > 1 ? (
              <div className="relative inline-flex items-center max-w-full">
                <select
                  aria-label="Pilih siswa rapor"
                  value={activeCard?.id || ''}
                  onChange={e => setSelectedCardId(e.target.value)}
                  className="appearance-none bg-transparent pr-5 text-[14.5px] font-bold text-slate-900 dark:text-white leading-tight truncate focus:outline-none cursor-pointer max-w-full"
                >
                  {visibleCards.map(c => (
                    <option key={c.id} value={c.id} className="text-slate-900">
                      {c.studentName || 'Siswa'} ({c.classroomName || 'Kelas'})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 -ml-4 pointer-events-none shrink-0" />
              </div>
            ) : (
              <div className="text-[14.5px] font-bold text-slate-900 dark:text-white leading-tight truncate">
                {displayStudentName}
              </div>
            )}
            <div className="text-[10.5px] sm:text-[11.5px] text-slate-500 dark:text-slate-400 whitespace-nowrap mt-0.5 tabular-nums tracking-tight">
              NIS: {displayStudentNis} &bull; {displayClassName.startsWith('Kelas') ? displayClassName : `Kelas ${displayClassName}`}
            </div>
          </div>
        </div>

        <label className="relative flex items-center gap-1.5 rounded-full border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-1.5 shrink-0 cursor-pointer">
          <Calendar className="w-3.5 h-3.5 text-[#5D53EA] dark:text-indigo-400 shrink-0" />
          <div className="leading-none">
            <span className="block text-[9px] font-medium text-slate-500 dark:text-slate-400">Tahun Ajaran</span>
            <select
              aria-label="Tahun Ajaran"
              value={selectedAcademicYear}
              onChange={e => setSelectedAcademicYear(e.target.value)}
              className="appearance-none bg-transparent pr-3.5 text-[11.5px] font-bold text-slate-900 dark:text-white focus:outline-none cursor-pointer tabular-nums mt-0.5"
            >
              {academicYears.map(ay => (
                <option key={ay} value={ay} className="text-slate-900">
                  {ay}
                </option>
              ))}
            </select>
          </div>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 -ml-3.5 pointer-events-none" />
        </label>
      </section>

      {/* 3. 5-SEGMENT COMPACT HORIZONTAL ICON TAB BAR */}
      <div
        role="tablist"
        aria-label="Kategori penilaian dan rapor"
        className="grid grid-cols-5 rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-0.5 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.14)] overflow-hidden"
      >
        {parentTabs.map((tab, idx) => {
          const Icon = tab.icon;
          const active = parentTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setParentTab(tab.id)}
              className={`relative min-h-[54px] px-1 py-2 flex flex-col items-center justify-center gap-1 rounded-[14px] transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-br from-[#5B52EA] to-[#776CF5] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-indigo-50/50 dark:hover:bg-slate-800/60'
              }`}
            >
              {idx > 0 && !active && parentTab !== parentTabs[idx - 1].id && (
                <span aria-hidden="true" className="absolute left-0 top-3 bottom-3 w-px bg-slate-100 dark:bg-slate-800" />
              )}
              <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-[#5D53EA] dark:text-indigo-400'}`} />
              <span className="text-[10.5px] sm:text-xs font-semibold leading-none whitespace-nowrap tracking-tight">
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {parentTab === 'rapor' && (
        <div className="space-y-3.5">
          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-3.5 sm:p-4 shadow-[0_4px_18px_-8px_rgba(79,70,229,0.14)] space-y-3">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#5D53EA] dark:text-indigo-400 shrink-0" />
              <h2 className="font-sans text-[15px] font-bold text-slate-900 dark:text-white tracking-tight">
                Rapor &amp; Publikasi
              </h2>
              {activeCard && (
                <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.badgeClass}`}>
                  <CheckCircle2 className="w-3 h-3" />
                  {statusMeta.text}
                </span>
              )}
            </div>

            {activeCard ? (
              <div className="rounded-2xl border border-slate-100 dark:border-slate-800 bg-[#FCFCFF] dark:bg-slate-900/50 p-2.5 sm:p-3.5 space-y-3">
                <div className="flex items-center gap-2 sm:gap-4">
                  <div className="w-[68px] sm:w-[100px] shrink-0">
                    <ERaporDocMedalArt className="w-full h-auto" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h3 className="font-sans text-[13px] sm:text-base font-bold text-slate-900 dark:text-white leading-snug">
                      Rapor Semester {activeCard.semester || 'Ganjil'}
                    </h3>
                    <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300">
                      Tahun Ajaran {activeCard.academicYearName || selectedAcademicYear}
                    </p>
                    <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 pt-0.5 whitespace-nowrap">
                      <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                      <span>Terbit: {formatDateId(activeCard.publishedAt)}</span>
                    </p>
                  </div>
                  <div className="shrink-0 w-[84px] sm:w-[116px] rounded-2xl bg-[#F0EFFE] dark:bg-indigo-950/60 border border-indigo-100/80 dark:border-indigo-900/60 px-1.5 py-2 sm:px-2 sm:py-2.5 text-center">
                    <div className="text-[9.5px] sm:text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      Rata-rata Akhir
                    </div>
                    <div className="text-[20px] sm:text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
                      {formatScoreId(activeCard.finalAverage)}
                    </div>
                    <span className="inline-block mt-1 px-1.5 py-0.5 rounded-full bg-emerald-100/90 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[9.5px] sm:text-[10px] font-bold leading-none whitespace-nowrap">
                      {formatPredicateLabel(activeCard.predicate)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setShowFullReportModal(true)}
                    className="min-h-[40px] px-2 py-2 rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#6D62F3] text-white text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span>Lihat Rapor</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadReport}
                    className="min-h-[40px] px-2 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>Unduh PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleShareReport()}
                    className="min-h-[40px] px-2 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Share2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Bagikan</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
                Belum ada dokumen E-Rapor yang diterbitkan untuk periode ini.
              </div>
            )}
          </section>

          <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-3.5 sm:p-4 shadow-[0_4px_18px_-8px_rgba(79,70,229,0.14)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#5D53EA] dark:text-indigo-400 shrink-0" />
                <h2 className="font-sans text-[15px] font-bold text-slate-900 dark:text-white tracking-tight">
                  Ringkasan Hasil Belajar
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setParentTab('mapel')}
                className="text-[12px] font-semibold text-[#5B52EA] dark:text-indigo-400 hover:underline flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
              >
                <span>Lihat Detail</span>
                <span aria-hidden="true">&rarr;</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
              <div className="rounded-xl sm:rounded-2xl bg-[#EBFBF3] dark:bg-emerald-950/40 border border-emerald-100/80 dark:border-emerald-900/50 px-1.5 py-2 sm:p-3 flex flex-col justify-between min-w-0">
                <div className="flex items-start gap-1">
                  <Target className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-500 shrink-0 mt-0.5" />
                  <span className="text-[9px] sm:text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-[1.15]">
                    Rata-rata Akhir
                  </span>
                </div>
                <div className="text-[15px] sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums leading-none mt-2 text-center sm:text-left">
                  {formatScoreId(activeCard?.finalAverage)}
                </div>
              </div>

              <div className="rounded-xl sm:rounded-2xl bg-[#F4F1FF] dark:bg-violet-950/40 border border-violet-100/80 dark:border-violet-900/50 px-1.5 py-2 sm:p-3 flex flex-col justify-between min-w-0">
                <div className="flex items-start gap-1">
                  <Star className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-violet-500 fill-violet-500 shrink-0 mt-0.5" />
                  <span className="text-[9px] sm:text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-[1.15]">
                    Predikat Capaian
                  </span>
                </div>
                <div className="text-[11px] sm:text-[15px] font-extrabold text-slate-900 dark:text-white leading-tight mt-2 text-center sm:text-left whitespace-nowrap">
                  {formatPredicateLabel(activeCard?.predicate)}
                </div>
              </div>

              <div className="rounded-xl sm:rounded-2xl bg-[#ECF6FF] dark:bg-sky-950/40 border border-sky-100/80 dark:border-sky-900/50 px-1.5 py-2 sm:p-3 flex flex-col justify-between min-w-0">
                <div className="flex items-start gap-1">
                  <BarChart3 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-sky-500 shrink-0 mt-0.5" />
                  <span className="text-[9px] sm:text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-[1.15]">
                    Peringkat Kelas
                  </span>
                </div>
                <div className="text-[15px] sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums leading-none mt-2 text-center sm:text-left">
                  {activeCard?.classRank ? `${activeCard.classRank} / ${activeCard.classSize || activeCard.classRank}` : '—'}
                </div>
              </div>

              <div className="rounded-xl sm:rounded-2xl bg-[#FFF9E6] dark:bg-amber-950/40 border border-amber-100/80 dark:border-amber-900/50 px-1.5 py-2 sm:p-3 flex flex-col justify-between min-w-0">
                <div className="flex items-start gap-1">
                  <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500 shrink-0 mt-0.5" />
                  <span className="text-[9px] sm:text-[11px] font-semibold text-slate-600 dark:text-slate-300 leading-[1.15]">
                    Ketuntasan Belajar
                  </span>
                </div>
                <div className="text-[15px] sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums leading-none mt-2 text-center sm:text-left">
                  {studentCompletionPct}%
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {parentTab === 'mapel' && renderSubjectDetailTab()}
      {parentTab === 'sikap' && renderSikapTab()}
      {parentTab === 'kehadiran' && renderKehadiranTab()}
      {parentTab === 'prestasi' && renderPrestasiTab()}

      {showFullReportModal && activeCard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau E-Rapor Digital"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-indigo-100 dark:border-slate-800 shadow-2xl p-4 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-semibold text-[#5B52EA] dark:text-indigo-400">
                  {schoolName} &bull; Kurikulum Merdeka
                </div>
                <h2 className="font-sans text-lg font-extrabold text-slate-900 dark:text-white">
                  E-Rapor Semester {activeCard.semester || 'Ganjil'} {activeCard.academicYearName || selectedAcademicYear}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup pratinjau rapor"
                onClick={() => setShowFullReportModal(false)}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800">
                    <th className="py-2.5 px-3">Mata Pelajaran</th>
                    <th className="py-2.5 px-3 text-center">KKM</th>
                    <th className="py-2.5 px-3 text-center">Nilai</th>
                    <th className="py-2.5 px-3">Predikat</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {subjectScores.length > 0 ? (
                    subjectScores.map(sub => (
                      <tr key={sub.subjectId}>
                        <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">{sub.subjectName}</td>
                        <td className="py-2.5 px-3 text-center text-slate-500 tabular-nums">{sub.kkm}</td>
                        <td className="py-2.5 px-3 text-center font-bold text-[#4F46E5] dark:text-indigo-300 tabular-nums">
                          {formatScoreId(sub.average)}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{sub.predicate}</td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">Capaian Rata-rata Semester</td>
                      <td className="py-2.5 px-3 text-center text-slate-500 tabular-nums">75</td>
                      <td className="py-2.5 px-3 text-center font-bold text-[#4F46E5] dark:text-indigo-300 tabular-nums">
                        {formatScoreId(activeCard.finalAverage)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                        {formatPredicateLabel(activeCard.predicate)}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleDownloadReport}
                className="px-4 py-2 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh Dokumen E-Rapor</span>
              </button>
              <button
                type="button"
                onClick={() => setShowFullReportModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

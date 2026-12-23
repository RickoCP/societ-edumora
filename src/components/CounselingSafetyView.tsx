import React, { useMemo, useState } from 'react';
import {
  Accessibility,
  Activity,
  AlertTriangle,
  BarChart3,
  BriefcaseMedical,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Download,
  EyeOff,
  FileText,
  Flame,
  Heart,
  HeartHandshake,
  HeartPulse,
  LayoutGrid,
  Lock,
  Megaphone,
  MessageSquareHeart,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Sparkles,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

export interface CounselingStudentOption {
  id: string;
  fullName: string;
  classroomName?: string;
}

export interface CounselingSafetyViewProps {
  planModules: string[];
  token: string;
  schoolId: string;
  schoolName?: string;
  userRole: string;
  students?: CounselingStudentOption[];
  canUseAI?: boolean;
  notify: (msg: string, type?: 'success' | 'error') => void;
  counselingCases: any[];
  behaviorRecords: any[];
  emergencyDrills: any[];
  bullyingReports: any[];
  inclusivePlans: any[];
  healthProfiles: any[];
  clinicVisits: any[];
  onRefresh: () => void | Promise<void>;
  onOpenAI?: (context: string) => void;
}

type SectionTab = 'beranda' | 'bk' | 'bullying' | 'emergency' | 'inclusive' | 'uks';

type DetailTarget =
  | { kind: 'bk'; item: any }
  | { kind: 'bullying'; item: any }
  | { kind: 'drill'; item: any }
  | { kind: 'iep'; item: any }
  | { kind: 'visit'; item: any }
  | { kind: 'health'; item: any }
  | null;

function formatShortDate(value?: string): string {
  if (!value) return 'Baru saja';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function caseStatusBadge(status?: string) {
  switch (status) {
    case 'RESOLVED':
      return {
        label: 'Selesai',
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
      };
    case 'IN_PROGRESS':
      return {
        label: 'Dalam Proses',
        cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
      };
    case 'INVESTIGATING':
      return {
        label: 'Investigasi',
        cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
      };
    case 'TRIAGED':
      return {
        label: 'Triase',
        cls: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800',
      };
    case 'REPORTED':
      return {
        label: 'Dilaporkan',
        cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
      };
    default:
      return {
        label: 'Penanganan',
        cls: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800',
      };
  }
}

function incidentLabel(type?: string): string {
  switch (type) {
    case 'VERBAL':
      return 'Verbal';
    case 'PHYSICAL':
      return 'Fisik';
    case 'CYBER':
      return 'Siber';
    case 'SOCIAL':
      return 'Sosial';
    default:
      return type || 'Umum';
  }
}

function severityLabel(sev?: string) {
  switch (sev) {
    case 'CRITICAL':
      return { label: 'Kritis', cls: 'bg-rose-100 text-rose-800 border-rose-300' };
    case 'HIGH':
      return { label: 'Tinggi', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'MEDIUM':
      return { label: 'Sedang', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
    default:
      return { label: 'Rendah', cls: 'bg-slate-100 text-slate-700 border-slate-200' };
  }
}

function drillMeta(drillType?: string) {
  switch (drillType) {
    case 'FIRE':
      return {
        title: 'Simulasi Kebakaran',
        icon: Flame,
        iconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400',
      };
    case 'LOCKDOWN':
      return {
        title: 'Simulasi Lockdown',
        icon: Lock,
        iconBg: 'bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-400',
      };
    default:
      return {
        title: 'Simulasi Gempa Bumi',
        icon: Activity,
        iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400',
      };
  }
}

function CounselingHeroIllustration() {
  return (
    <svg
      viewBox="0 0 210 120"
      className="h-24 w-40 shrink-0 select-none sm:h-28 sm:w-48"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bkSofa" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id="bkHijab" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="100%" stopColor="#A78BFA" />
        </linearGradient>
        <linearGradient id="bkTablet" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#64748B" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
      </defs>
      {/* Background plant silhouettes */}
      <ellipse cx="32" cy="96" rx="16" ry="20" fill="#4ADE80" opacity="0.7" />
      <ellipse cx="22" cy="100" rx="11" ry="15" fill="#22C55E" opacity="0.85" />
      <ellipse cx="185" cy="94" rx="15" ry="20" fill="#4ADE80" opacity="0.7" />
      <ellipse cx="195" cy="99" rx="10" ry="14" fill="#22C55E" opacity="0.85" />
      {/* Warm couch */}
      <rect x="40" y="72" width="136" height="42" rx="14" fill="url(#bkSofa)" />
      <rect x="34" y="84" width="18" height="30" rx="9" fill="#F59E0B" />
      <rect x="164" y="84" width="18" height="30" rx="9" fill="#F59E0B" />
      {/* Speech bubble */}
      <rect x="108" y="16" width="38" height="24" rx="12" fill="#EDE9FE" opacity="0.96" />
      <polygon points="118,39 124,39 116,46" fill="#EDE9FE" opacity="0.96" />
      <circle cx="119" cy="28" r="2.6" fill="#6D28D9" />
      <circle cx="127" cy="28" r="2.6" fill="#6D28D9" />
      <circle cx="135" cy="28" r="2.6" fill="#6D28D9" />
      {/* Counselor character (left) */}
      <circle cx="78" cy="48" r="21" fill="url(#bkHijab)" />
      <circle cx="80" cy="49" r="14" fill="#FDE4CF" />
      <circle cx="75" cy="47" r="2" fill="#312E81" />
      <circle cx="85" cy="47" r="2" fill="#312E81" />
      <path d="M76 54 Q80 57 84 54" stroke="#B45309" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M56 88 C56 70, 100 70, 100 88 L100 112 L56 112 Z" fill="#C4B5FD" />
      <path d="M66 78 L90 78 L94 112 L62 112 Z" fill="#4F46E5" />
      {/* Tablet in hand */}
      <rect x="82" y="84" width="28" height="20" rx="4" transform="rotate(-12 82 84)" fill="url(#bkTablet)" />
      <rect x="85" y="87" width="22" height="14" rx="2" transform="rotate(-12 85 87)" fill="#E0E7FF" opacity="0.45" />
      {/* Student character (right) */}
      <circle cx="144" cy="54" r="16" fill="#1E1B4B" />
      <circle cx="144" cy="58" r="14" fill="#FDE4CF" />
      <path d="M131 53 Q144 42 157 53 L156 46 Q144 38 132 46 Z" fill="#1E1B4B" />
      <circle cx="139" cy="57" r="1.9" fill="#1E1B4B" />
      <circle cx="149" cy="57" r="1.9" fill="#1E1B4B" />
      <path d="M140 64 Q144 67 148 64" stroke="#B45309" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M126 90 C126 76, 162 76, 162 90 L162 112 L126 112 Z" fill="#FFFFFF" />
      <polygon points="144,78 140,86 144,102 148,86" fill="#6366F1" />
      <rect x="130" y="99" width="28" height="13" rx="3" fill="#475569" />
    </svg>
  );
}

function EdumoraBotMascot() {
  return (
    <svg viewBox="0 0 88 80" className="h-16 w-16 shrink-0 select-none sm:h-20 sm:w-20" aria-hidden="true">
      <defs>
        <linearGradient id="bkBotBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
      </defs>
      <circle cx="44" cy="11" r="4.5" fill="#C4B5FD" />
      <rect x="42.5" y="13" width="3" height="8" rx="1.5" fill="#E9D5FF" />
      <rect x="20" y="20" width="48" height="34" rx="17" fill="url(#bkBotBody)" />
      <rect x="26" y="27" width="36" height="20" rx="10" fill="#1E1B4B" />
      <circle cx="37" cy="36" r="3.5" fill="#38BDF8" />
      <circle cx="51" cy="36" r="3.5" fill="#38BDF8" />
      <path d="M39 42 Q44 46 49 42" stroke="#38BDF8" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <rect x="27" y="55" width="34" height="20" rx="10" fill="url(#bkBotBody)" />
      <circle cx="44" cy="65" r="4" fill="#7C3AED" opacity="0.3" />
      <path d="M68 48 Q77 38 73 27" stroke="#EDE9FE" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="75" cy="24" r="4" fill="#FDE047" />
    </svg>
  );
}

export default function CounselingSafetyView({
  planModules,
  token,
  schoolId,
  schoolName,
  userRole,
  students = [],
  canUseAI = false,
  notify,
  counselingCases,
  behaviorRecords,
  emergencyDrills,
  bullyingReports,
  inclusivePlans,
  healthProfiles,
  clinicVisits,
  onRefresh,
  onOpenAI,
}: CounselingSafetyViewProps) {
  const hasBk = planModules.includes('M19');
  const hasBullying = planModules.includes('M36');
  const hasEmergency = planModules.includes('M35');
  const hasInclusive = planModules.includes('M37');
  const hasUks = planModules.includes('M27');

  const [activeTab, setActiveTab] = useState<SectionTab>('beranda');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  // Modals
  const [detailTarget, setDetailTarget] = useState<DetailTarget>(null);
  const [showBullyingModal, setShowBullyingModal] = useState(false);
  const [showCaseModal, setShowCaseModal] = useState(false);
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [showDrillModal, setShowDrillModal] = useState(false);
  const [showIepModal, setShowIepModal] = useState(false);
  const [editingIep, setEditingIep] = useState<any | null>(null);
  const [editIepForm, setEditIepForm] = useState({ diagnosis: '', accommodationsText: '', learningGoals: '', reviewDate: '' });
  const [showHealthModal, setShowHealthModal] = useState(false);
  const [healthForm, setHealthForm] = useState({ studentId: '', bloodType: 'O', allergiesText: '', emergencyContact: '', emergencyPhone: '' });
  const [submittingHealth, setSubmittingHealth] = useState(false);
  const [drillDrafts, setDrillDrafts] = useState<Record<string, string>>({});

  // Submitting states
  const [submittingBullying, setSubmittingBullying] = useState(false);
  const [submittingCase, setSubmittingCase] = useState(false);
  const [submittingVisit, setSubmittingVisit] = useState(false);
  const [submittingDrill, setSubmittingDrill] = useState(false);
  const [submittingIep, setSubmittingIep] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Forms
  const [newBullyingReport, setNewBullyingReport] = useState({
    incidentType: 'VERBAL',
    incidentDetails: '',
    severity: 'MEDIUM',
    isAnonymous: true,
  });

  const [newCaseForm, setNewCaseForm] = useState({
    studentId: '',
    caseTitle: '',
    confidentialNotes: '',
    confidentialityLevel: 'STRICT_BK_ONLY' as 'STRICT_BK_ONLY' | 'MANAGEMENT_SHARED',
    status: 'IN_PROGRESS' as 'OPEN' | 'IN_PROGRESS' | 'RESOLVED',
  });

  const [newVisitForm, setNewVisitForm] = useState({
    studentId: '',
    complaint: '',
    diagnosis: '',
    treatment: '',
    restedInClinic: true,
  });

  const [newDrillForm, setNewDrillForm] = useState({
    drillType: 'FIRE' as 'FIRE' | 'EARTHQUAKE' | 'LOCKDOWN',
    musterPoint: 'Lapangan Utama Upacara',
    totalPresent: '382',
    totalAccounted: '382',
    status: 'RESOLVED' as 'ACTIVE' | 'RESOLVED',
  });

  const [newIepForm, setNewIepForm] = useState({
    studentId: '',
    diagnosis: '',
    accommodationsText: '',
    learningGoals: '',
    reviewDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });

  const isTeacher = userRole === 'HOMEROOM_TEACHER' || userRole === 'TEACHER';
  const canManageLeadership = ['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(userRole);
  const canRecordUks = canManageLeadership || isTeacher;

  // Derived student options fallback from existing records if students prop is empty
  const studentSelectOptions = useMemo(() => {
    if (students.length > 0) return students;
    const map = new Map<string, CounselingStudentOption>();
    for (const c of [...counselingCases, ...healthProfiles, ...clinicVisits, ...inclusivePlans, ...behaviorRecords]) {
      if (c?.studentId && !map.has(c.studentId)) {
        map.set(c.studentId, { id: c.studentId, fullName: c.studentName || c.studentId });
      }
    }
    return Array.from(map.values());
  }, [students, counselingCases, healthProfiles, clinicVisits, inclusivePlans, behaviorRecords]);

  // Donut Chart Metrics (Counseling case status breakdown; falls back to bullying reports if teacher restricted)
  const statusSummary = useMemo(() => {
    const source = !isTeacher && counselingCases.length > 0 ? counselingCases : bullyingReports;
    const total = source.length;
    if (!isTeacher && counselingCases.length > 0) {
      const inProgress = counselingCases.filter(c => c.status === 'IN_PROGRESS').length;
      const handling = counselingCases.filter(c => c.status === 'OPEN').length;
      const resolved = counselingCases.filter(c => c.status === 'RESOLVED').length;
      return {
        label: 'Kasus',
        total,
        segments: [
          { key: 'inProgress', label: 'Dalam Proses', count: inProgress, color: '#6D28D9' },
          { key: 'handling', label: 'Penanganan', count: handling, color: '#A5B4FC' },
          { key: 'resolved', label: 'Selesai', count: resolved, color: '#22C55E' },
        ],
      };
    }
    const investigating = bullyingReports.filter(r => r.status === 'INVESTIGATING').length;
    const open = bullyingReports.filter(r => r.status === 'REPORTED' || r.status === 'TRIAGED').length;
    const resolved = bullyingReports.filter(r => r.status === 'RESOLVED').length;
    return {
      label: 'Laporan',
      total,
      segments: [
        { key: 'investigating', label: 'Investigasi', count: investigating, color: '#6D28D9' },
        { key: 'open', label: 'Penanganan', count: open, color: '#A5B4FC' },
        { key: 'resolved', label: 'Selesai', count: resolved, color: '#22C55E' },
      ],
    };
  }, [counselingCases, bullyingReports, isTeacher]);

  // Unified Latest Active Cases Feed for Beranda
  const latestUnifiedCases = useMemo(() => {
    const items: Array<{
      id: string;
      kind: 'bk' | 'bullying' | 'visit';
      title: string;
      subtitle: string;
      status: string;
      date: string;
      raw: any;
    }> = [];

    if (!isTeacher && hasBk) {
      for (const c of counselingCases) {
        items.push({
          id: `bk_${c.id}`,
          kind: 'bk',
          title: c.caseTitle,
          subtitle: `${c.studentName || 'Siswa'} · Konseling BK`,
          status: c.status,
          date: c.openedAt,
          raw: c,
        });
      }
    }

    if (hasBullying) {
      for (const b of bullyingReports) {
        items.push({
          id: `bully_${b.id}`,
          kind: 'bullying',
          title: b.incidentDetails.length > 52 ? `${b.incidentDetails.slice(0, 52)}…` : b.incidentDetails,
          subtitle: `${b.isAnonymous ? 'Anonim' : b.complainantName || 'Pelapor'} · Anti-Bullying (${incidentLabel(b.incidentType)})`,
          status: b.status,
          date: b.reportedAt,
          raw: b,
        });
      }
    }

    if (hasUks) {
      for (const v of clinicVisits.slice(0, 2)) {
        items.push({
          id: `visit_${v.id}`,
          kind: 'visit',
          title: v.complaint,
          subtitle: `${v.studentName || 'Siswa'} · UKS & Alergi`,
          status: 'RESOLVED',
          date: v.visitedAt,
          raw: v,
        });
      }
    }

    return items
      .sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime())
      .slice(0, 4);
  }, [counselingCases, bullyingReports, clinicVisits, isTeacher, hasBk, hasBullying, hasUks]);

  // Program & Agenda Timeline derived from live IEP reviews & safety drills
  const programAgenda = useMemo(() => {
    const entries: Array<{ id: string; title: string; dateLabel: string; done: boolean; tab: SectionTab }> = [];

    for (const d of emergencyDrills.slice(0, 2)) {
      const m = drillMeta(d.drillType);
      entries.push({
        id: `ag_drill_${d.id}`,
        title: `${m.title} (${d.totalAccounted}/${d.totalPresent})`,
        dateLabel: formatShortDate(d.initiatedAt),
        done: d.status === 'RESOLVED',
        tab: 'emergency',
      });
    }

    for (const iep of inclusivePlans.slice(0, 2)) {
      entries.push({
        id: `ag_iep_${iep.id}`,
        title: `Tinjauan IEP · ${iep.studentName || 'Siswa Inklusi'}`,
        dateLabel: formatShortDate(iep.reviewDate),
        done: false,
        tab: 'inclusive',
      });
    }

    if (entries.length < 4 && hasUks) {
      entries.push({
        id: 'ag_uks_screen',
        title: `Skrining Alergi & Kesehatan (${healthProfiles.length} profil)`,
        dateLabel: 'Semester Berjalan',
        done: healthProfiles.length > 0,
        tab: 'uks',
      });
    }
    if (entries.length < 4 && hasBullying) {
      entries.push({
        id: 'ag_tppk_eval',
        title: 'Evaluasi Pos Ramah Anak TPPK',
        dateLabel: 'Bulanan',
        done: bullyingReports.every(b => b.status === 'RESOLVED'),
        tab: 'bullying',
      });
    }

    return entries.slice(0, 4);
  }, [emergencyDrills, inclusivePlans, healthProfiles.length, bullyingReports, hasUks, hasBullying]);

  const handleSync = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setRefreshing(false), 300);
    }
  };

  const handleExportCsv = () => {
    const rows: string[][] = [
      ['Kategori', 'Judul / Ringkasan', 'Subjek / Siswa', 'Status', 'Tanggal'],
    ];
    if (!isTeacher) {
      for (const c of counselingCases) {
        rows.push(['Konseling BK', c.caseTitle || '', c.studentName || c.studentId || '', c.status || '', formatShortDate(c.openedAt)]);
      }
    }
    for (const b of bullyingReports) {
      rows.push([
        `Anti-Bullying (${incidentLabel(b.incidentType)})`,
        b.incidentDetails || '',
        b.isAnonymous ? 'Anonim' : b.complainantName || 'Pelapor',
        b.status || '',
        formatShortDate(b.reportedAt),
      ]);
    }
    for (const d of emergencyDrills) {
      rows.push([
        drillMeta(d.drillType).title,
        d.musterPoint || '',
        `${d.totalAccounted}/${d.totalPresent} siswa`,
        d.status || '',
        formatShortDate(d.initiatedAt),
      ]);
    }
    for (const iep of inclusivePlans) {
      rows.push(['Inklusi IEP', iep.diagnosis || '', iep.studentName || iep.studentId || '', 'Aktif', formatShortDate(iep.reviewDate)]);
    }
    for (const v of clinicVisits) {
      rows.push(['Klinik UKS', v.complaint || '', v.studentName || v.studentId || '', v.restedInClinic ? 'Istirahat UKS' : 'Ditangani', formatShortDate(v.visitedAt)]);
    }

    const csv = rows
      .map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-bk-keselamatan-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Rekap CSV Bimbingan Konseling & Keselamatan berhasil diunduh.', 'success');
  };

  const handleUpdateReportStatus = async (reportId: string, status: 'INVESTIGATING' | 'RESOLVED') => {
    if (updatingId) return;
    setUpdatingId(reportId);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/wellbeing/reports/${encodeURIComponent(reportId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Status laporan TPPK diperbarui menjadi ${caseStatusBadge(status).label}.`, 'success');
        setDetailTarget(null);
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal memperbarui status laporan', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleUpdateCaseStatus = async (caseId: string, status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED') => {
    if (updatingId) return;
    setUpdatingId(caseId);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/counseling/cases/${encodeURIComponent(caseId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Status kasus BK diubah menjadi ${caseStatusBadge(status).label}.`, 'success');
        setDetailTarget(null);
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal memperbarui status kasus BK', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleReportBullying = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingBullying) return;
    setSubmittingBullying(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/wellbeing/report`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newBullyingReport),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Laporan pengaduan berhasil dikirim dan tercatat di TPPK.', 'success');
        setShowBullyingModal(false);
        setNewBullyingReport({ incidentType: 'VERBAL', incidentDetails: '', severity: 'MEDIUM', isAnonymous: true });
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal mengirim laporan pengaduan', 'error');
      }
    } catch {
      notify('Gagal mengirim laporan', 'error');
    } finally {
      setSubmittingBullying(false);
    }
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingCase) return;
    setSubmittingCase(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/counseling/cases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newCaseForm),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Kasus bimbingan konseling baru berhasil dicatat secara terenkripsi.', 'success');
        setShowCaseModal(false);
        setNewCaseForm({
          studentId: studentSelectOptions[0]?.id || '',
          caseTitle: '',
          confidentialNotes: '',
          confidentialityLevel: 'STRICT_BK_ONLY',
          status: 'IN_PROGRESS',
        });
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal mencatat kasus konseling', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setSubmittingCase(false);
    }
  };

  const handleCreateVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingVisit) return;
    setSubmittingVisit(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/health/clinic-visits`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          studentId: newVisitForm.studentId,
          complaint: newVisitForm.complaint,
          diagnosis: newVisitForm.diagnosis.trim() || 'Observasi awal UKS',
          treatment: newVisitForm.treatment,
          restedInClinic: newVisitForm.restedInClinic,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Kunjungan klinik UKS berhasil dicatat.', 'success');
        setShowVisitModal(false);
        setNewVisitForm({
          studentId: studentSelectOptions[0]?.id || '',
          complaint: '',
          diagnosis: '',
          treatment: '',
          restedInClinic: true,
        });
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal mencatat layanan UKS', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setSubmittingVisit(false);
    }
  };

  const handleCreateDrill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingDrill) return;
    setSubmittingDrill(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/emergency/drills`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          drillType: newDrillForm.drillType,
          musterPoint: newDrillForm.musterPoint,
          totalPresent: Number(newDrillForm.totalPresent),
          totalAccounted: Number(newDrillForm.totalAccounted),
          status: newDrillForm.status,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Catatan simulasi kesiapsiagaan darurat berhasil disimpan.', 'success');
        setShowDrillModal(false);
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal mencatat simulasi darurat', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setSubmittingDrill(false);
    }
  };

  const handleCreateIep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingIep) return;
    const accommodations = newIepForm.accommodationsText
      .split(/\n|,/)
      .map(s => s.trim())
      .filter(Boolean);
    if (accommodations.length === 0) {
      notify('Masukkan minimal satu akomodasi pembelajaran.', 'error');
      return;
    }
    setSubmittingIep(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/inclusive/iep-plans`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          studentId: newIepForm.studentId,
          diagnosis: newIepForm.diagnosis,
          accommodations,
          learningGoals: newIepForm.learningGoals,
          reviewDate: newIepForm.reviewDate,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Rencana Pembelajaran Individual (IEP) berhasil ditambahkan.', 'success');
        setShowIepModal(false);
        setNewIepForm({
          studentId: studentSelectOptions[0]?.id || '',
          diagnosis: '',
          accommodationsText: '',
          learningGoals: '',
          reviewDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
        });
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal menyimpan rencana IEP', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setSubmittingIep(false);
    }
  };

  const handleUpdateDrill = async (drill: any, nextStatus?: 'ACTIVE' | 'RESOLVED') => {
    setUpdatingId(drill.id);
    try {
      const rawAccounted = drillDrafts[drill.id];
      const totalAccounted = rawAccounted !== undefined && rawAccounted !== '' ? Number(rawAccounted) : drill.totalAccounted;
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/emergency/drills/${encodeURIComponent(drill.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          totalAccounted,
          ...(nextStatus ? { status: nextStatus } : {}),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(nextStatus === 'RESOLVED' ? 'Simulasi darurat ditutup (selesai).' : 'Jumlah terkonfirmasi simulasi berhasil diperbarui.', 'success');
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal memperbarui simulasi darurat', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  const openEditIepModal = (iep: any) => {
    setEditingIep(iep);
    setEditIepForm({
      diagnosis: iep.diagnosis || '',
      accommodationsText: Array.isArray(iep.accommodations) ? iep.accommodations.join(', ') : '',
      learningGoals: iep.learningGoals || '',
      reviewDate: (iep.reviewDate || '').slice(0, 10) || new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    });
  };

  const handleUpdateIep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingIep || submittingIep) return;
    const accommodations = editIepForm.accommodationsText.split(/\n|,/).map(s => s.trim()).filter(Boolean);
    if (accommodations.length === 0) {
      notify('Masukkan minimal satu akomodasi pembelajaran.', 'error');
      return;
    }
    setSubmittingIep(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/inclusive/iep-plans/${encodeURIComponent(editingIep.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          diagnosis: editIepForm.diagnosis,
          accommodations,
          learningGoals: editIepForm.learningGoals,
          reviewDate: editIepForm.reviewDate,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Revisi rencana IEP berhasil disimpan.', 'success');
        setEditingIep(null);
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal merevisi rencana IEP', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setSubmittingIep(false);
    }
  };

  const openHealthProfileModal = (profile?: any) => {
    setHealthForm({
      studentId: profile?.studentId || studentSelectOptions[0]?.id || '',
      bloodType: profile?.bloodType || 'O',
      allergiesText: Array.isArray(profile?.allergies) ? profile.allergies.join(', ') : '',
      emergencyContact: profile?.emergencyContact || '',
      emergencyPhone: profile?.emergencyPhone || '',
    });
    setShowHealthModal(true);
  };

  const handleSaveHealthProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!healthForm.studentId || submittingHealth) return;
    setSubmittingHealth(true);
    try {
      const allergies = healthForm.allergiesText.split(/\n|,/).map(s => s.trim()).filter(Boolean);
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/health/profiles/${encodeURIComponent(healthForm.studentId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          bloodType: healthForm.bloodType.trim(),
          allergies,
          emergencyContact: healthForm.emergencyContact.trim(),
          emergencyPhone: healthForm.emergencyPhone.trim(),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Profil kesehatan & alergi siswa berhasil diperbarui.', 'success');
        setShowHealthModal(false);
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal menyimpan profil kesehatan', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setSubmittingHealth(false);
    }
  };

  const openCaseModal = () => {
    if (isTeacher) {
      notify('Catatan BK bersifat rahasia khusus Guru BK & Kepala Sekolah (UU PDP 27/2022).', 'error');
      return;
    }
    setNewCaseForm(prev => ({ ...prev, studentId: prev.studentId || studentSelectOptions[0]?.id || '' }));
    setShowCaseModal(true);
  };

  const openVisitModal = () => {
    if (!canRecordUks) {
      notify('Pencatatan kunjungan UKS khusus petugas sekolah atau guru.', 'error');
      return;
    }
    setNewVisitForm(prev => ({ ...prev, studentId: prev.studentId || studentSelectOptions[0]?.id || '' }));
    setShowVisitModal(true);
  };

  const openIepModal = () => {
    if (!canManageLeadership) {
      setActiveTab('inclusive');
      return;
    }
    setNewIepForm(prev => ({ ...prev, studentId: prev.studentId || studentSelectOptions[0]?.id || '' }));
    setShowIepModal(true);
  };

  // Tabs bar config
  const workflowTabs = useMemo(() => {
    const tabs: Array<{ id: SectionTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
      { id: 'beranda', label: 'Beranda', icon: Users },
    ];
    if (hasBk) tabs.push({ id: 'bk', label: 'Konseling', icon: MessageSquareHeart });
    if (hasBullying) tabs.push({ id: 'bullying', label: 'Anti-Bullying', icon: ShieldCheck });
    if (hasEmergency) tabs.push({ id: 'emergency', label: 'Darurat', icon: Siren });
    if (hasInclusive) tabs.push({ id: 'inclusive', label: 'Inklusi', icon: Accessibility });
    if (hasUks) tabs.push({ id: 'uks', label: 'UKS & Alergi', icon: HeartPulse });
    return tabs;
  }, [hasBk, hasBullying, hasEmergency, hasInclusive, hasUks]);

  // SVG Donut ring geometry
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const donutArcs = useMemo(() => {
    const total = statusSummary.total;
    if (total === 0) return [];
    let offset = 0;
    return statusSummary.segments
      .filter(s => s.count > 0)
      .map(s => {
        const dash = (s.count / total) * circumference;
        const arc = { ...s, dash, offset };
        offset += dash;
        return arc;
      });
  }, [statusSummary, circumference]);

  const queryNorm = searchQuery.trim().toLowerCase();

  const filteredCases = useMemo(() => {
    if (!queryNorm) return counselingCases;
    return counselingCases.filter(c =>
      `${c.caseTitle || ''} ${c.studentName || ''} ${c.confidentialNotes || ''}`.toLowerCase().includes(queryNorm)
    );
  }, [counselingCases, queryNorm]);

  const filteredBullying = useMemo(() => {
    if (!queryNorm) return bullyingReports;
    return bullyingReports.filter(b =>
      `${b.incidentDetails || ''} ${b.incidentType || ''} ${b.complainantName || 'anonim'}`.toLowerCase().includes(queryNorm)
    );
  }, [bullyingReports, queryNorm]);

  const filteredVisits = useMemo(() => {
    if (!queryNorm) return clinicVisits;
    return clinicVisits.filter(v =>
      `${v.studentName || ''} ${v.complaint || ''} ${v.diagnosis || ''} ${v.treatment || ''}`.toLowerCase().includes(queryNorm)
    );
  }, [clinicVisits, queryNorm]);

  const filteredProfiles = useMemo(() => {
    if (!queryNorm) return healthProfiles;
    return healthProfiles.filter(h =>
      `${h.studentName || ''} ${h.bloodType || ''} ${(h.allergies || []).join(' ')}`.toLowerCase().includes(queryNorm)
    );
  }, [healthProfiles, queryNorm]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-3.5 pb-4">
      {/* 1. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5D2EE0] via-[#7A42F4] to-[#521FCC] p-4 text-white shadow-[0_14px_34px_-14px_rgba(93,46,224,0.6)] sm:p-5">
        <div className="pointer-events-none absolute -top-14 right-1/4 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-fuchsia-400/20 blur-2xl" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-inner backdrop-blur-sm sm:h-14 sm:w-14">
              <HeartHandshake className="h-6 w-6 text-white sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold tracking-tight text-white leading-tight sm:text-2xl">
                Bimbingan Konseling &amp; Keselamatan
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-indigo-100/95 sm:text-sm max-w-xl">
                Layanan konseling, pencegahan perundungan, kesiapsiagaan darurat, pendidikan inklusi, serta layanan UKS &amp; alergi siswa.
              </p>
            </div>
          </div>

          <div className="hidden sm:block">
            <CounselingHeroIllustration />
          </div>
        </div>
      </section>

      {/* 2. HORIZONTAL 6-TAB WORKFLOW STRIP */}
      <div
        role="tablist"
        aria-label="Navigasi Bimbingan Konseling dan Keselamatan"
        className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-6 md:overflow-visible"
      >
        {workflowTabs.map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-w-[88px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border px-2.5 py-2.5 text-[11px] font-bold transition-all cursor-pointer md:min-w-0 ${
                active
                  ? 'border-transparent bg-gradient-to-b from-[#6B3BF0] to-[#4F21C8] text-white shadow-[0_8px_20px_-8px_rgba(93,46,224,0.65)]'
                  : 'border-indigo-100/90 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-200'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-[#5B2EE0] dark:text-indigo-400'}`} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ============================ TAB: BERANDA ============================ */}
      {activeTab === 'beranda' && (
        <div className="space-y-3.5">
          {/* ROW 1: Ringkasan Layanan + Status Kasus Konseling */}
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {/* Ringkasan Layanan */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Ringkasan Layanan</h2>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSync()}
                  className="inline-flex items-center gap-1 rounded-xl border border-indigo-100 bg-indigo-50/70 px-2.5 py-1 text-[11px] font-bold text-[#5D2EE0] hover:bg-indigo-100/70 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
                >
                  <RefreshCw className={`h-3 w-3 ${refreshing ? 'animate-spin' : ''}`} />
                  <span>Sinkron</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => hasBk && setActiveTab('bk')}
                  className="flex items-center gap-2.5 rounded-2xl bg-[#F4F0FF] p-3 text-left transition-transform hover:scale-[1.01] cursor-pointer dark:bg-violet-950/35"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#6D28D9] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                    <Users className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-extrabold leading-none text-[#1E1748] dark:text-white">
                      {isTeacher ? '—' : counselingCases.length}
                    </div>
                    <div className="mt-1 truncate text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Kasus Konseling
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => hasBullying && setActiveTab('bullying')}
                  className="flex items-center gap-2.5 rounded-2xl bg-[#ECFDF3] p-3 text-left transition-transform hover:scale-[1.01] cursor-pointer dark:bg-emerald-950/35"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-xs dark:bg-emerald-900/50 dark:text-emerald-300">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-extrabold leading-none text-[#1E1748] dark:text-white">
                      {bullyingReports.length}
                    </div>
                    <div className="mt-1 truncate text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Laporan Bullying
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => hasUks && setActiveTab('uks')}
                  className="flex items-center gap-2.5 rounded-2xl bg-[#FFF7E6] p-3 text-left transition-transform hover:scale-[1.01] cursor-pointer dark:bg-amber-950/35"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-xs dark:bg-amber-900/50 dark:text-amber-300">
                    <BriefcaseMedical className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-extrabold leading-none text-[#1E1748] dark:text-white">
                      {clinicVisits.length}
                    </div>
                    <div className="mt-1 truncate text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Layanan UKS
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => hasInclusive && setActiveTab('inclusive')}
                  className="flex items-center gap-2.5 rounded-2xl bg-[#EDF6FF] p-3 text-left transition-transform hover:scale-[1.01] cursor-pointer dark:bg-sky-950/35"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-xs dark:bg-sky-900/50 dark:text-sky-300">
                    <Accessibility className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-extrabold leading-none text-[#1E1748] dark:text-white">
                      {inclusivePlans.length}
                    </div>
                    <div className="mt-1 truncate text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Siswa Inklusi
                    </div>
                  </div>
                </button>
              </div>
            </section>

            {/* Status Kasus Konseling (Donut Chart) */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">
                    {isTeacher ? 'Status Laporan TPPK' : 'Status Kasus Konseling'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab(isTeacher ? 'bullying' : 'bk')}
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#5D2EE0] hover:underline cursor-pointer dark:text-indigo-300"
                >
                  <span>Detail</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative h-28 w-28 shrink-0">
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="none"
                      stroke="currentColor"
                      className="text-indigo-100 dark:text-slate-800"
                      strokeWidth="12"
                    />
                    {donutArcs.map(arc => (
                      <circle
                        key={arc.key}
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="none"
                        stroke={arc.color}
                        strokeWidth="12"
                        strokeDasharray={`${arc.dash} ${circumference - arc.dash}`}
                        strokeDashoffset={-arc.offset}
                        strokeLinecap="butt"
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-xl font-extrabold leading-none text-[#1E1748] dark:text-white">
                      {statusSummary.total}
                    </span>
                    <span className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      {statusSummary.label}
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-2.5">
                  {statusSummary.segments.map(seg => {
                    const pct = statusSummary.total > 0 ? Math.round((seg.count / statusSummary.total) * 100) : 0;
                    return (
                      <div key={seg.key} className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex min-w-0 items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: seg.color }}
                          />
                          <span className="truncate font-semibold text-slate-700 dark:text-slate-200">
                            {seg.label}
                          </span>
                        </div>
                        <span className="shrink-0 font-bold text-[#1E1748] dark:text-white">
                          {seg.count} <span className="font-medium text-slate-500 dark:text-slate-400">({pct}%)</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          </div>

          {/* ROW 2: Kasus Aktif Terbaru + Simulasi & Kesiapsiagaan */}
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {/* Kasus Aktif Terbaru */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ClipboardList className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Kasus Aktif Terbaru</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab(isTeacher ? 'bullying' : 'bk')}
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#5D2EE0] hover:underline cursor-pointer dark:text-indigo-300"
                >
                  <span>Lihat Semua</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {latestUnifiedCases.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-900/60">
                  Belum ada kasus aktif atau laporan terbaru.
                </p>
              ) : (
                <div className="space-y-2">
                  {latestUnifiedCases.map(item => {
                    const badge = caseStatusBadge(item.status);
                    const Icon =
                      item.kind === 'bk' ? User : item.kind === 'bullying' ? ShieldAlert : Heart;
                    const iconTone =
                      item.kind === 'bk'
                        ? 'bg-indigo-50 text-[#5D2EE0] dark:bg-indigo-950/60 dark:text-indigo-300'
                        : item.kind === 'bullying'
                          ? 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-300'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setDetailTarget(
                            item.kind === 'bk'
                              ? { kind: 'bk', item: item.raw }
                              : item.kind === 'bullying'
                                ? { kind: 'bullying', item: item.raw }
                                : { kind: 'visit', item: item.raw }
                          )
                        }
                        className="flex w-full items-center gap-2.5 rounded-2xl border border-indigo-50 bg-[#FBFCFF] p-2.5 text-left transition-colors hover:border-indigo-200 hover:bg-indigo-50/40 cursor-pointer dark:border-slate-800 dark:bg-slate-900/50 dark:hover:border-slate-700"
                      >
                        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconTone}`}>
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-[#1E1748] dark:text-white">
                            {item.title}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {item.subtitle}
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-0.5">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                          <span className="text-[10px] text-slate-400">{formatShortDate(item.date)}</span>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 dark:text-slate-600" />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Simulasi & Kesiapsiagaan */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Siren className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Simulasi &amp; Kesiapsiagaan</h2>
                </div>
                {hasEmergency && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('emergency')}
                    className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#5D2EE0] hover:underline cursor-pointer dark:text-indigo-300"
                  >
                    <span>Lihat Semua</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {emergencyDrills.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-900/60">
                  Belum ada catatan simulasi darurat.
                </p>
              ) : (
                <div className="space-y-2">
                  {emergencyDrills.slice(0, 3).map(drill => {
                    const meta = drillMeta(drill.drillType);
                    const Icon = meta.icon;
                    const pct =
                      drill.totalPresent > 0
                        ? Math.min(100, Math.round((drill.totalAccounted / drill.totalPresent) * 100))
                        : 0;
                    return (
                      <button
                        key={drill.id}
                        type="button"
                        onClick={() => setDetailTarget({ kind: 'drill', item: drill })}
                        className="flex w-full items-center gap-3 rounded-2xl border border-indigo-50 bg-[#FBFCFF] p-2.5 text-left transition-colors hover:border-indigo-200 hover:bg-indigo-50/40 cursor-pointer dark:border-slate-800 dark:bg-slate-900/50"
                      >
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.iconBg}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-[#1E1748] dark:text-white">
                            {meta.title}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            {drill.totalAccounted} / {drill.totalPresent} siswa ({pct}%)
                          </div>
                        </div>
                        {drill.status === 'RESOLVED' ? (
                          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                        ) : (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                            Aktif
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          {/* ROW 3: FITUR CEPAT (6 COMPACT SHORTCUT TILES) */}
          <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mb-3 flex items-center gap-2">
              <LayoutGrid className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
              <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Fitur Cepat</h2>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              <button
                type="button"
                onClick={openCaseModal}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F3F0FF] px-2 py-3 text-center transition-colors hover:bg-[#EAE4FF] cursor-pointer dark:bg-violet-950/35 dark:hover:bg-violet-950/60"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5D2EE0] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                  <Plus className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold leading-tight text-[#271C5A] dark:text-slate-200">
                  Buat Kasus Konseling
                </span>
              </button>

              <button
                type="button"
                onClick={() => setShowBullyingModal(true)}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F3F0FF] px-2 py-3 text-center transition-colors hover:bg-[#EAE4FF] cursor-pointer dark:bg-violet-950/35 dark:hover:bg-violet-950/60"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5D2EE0] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                  <Megaphone className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold leading-tight text-[#271C5A] dark:text-slate-200">
                  Lapor Perundungan
                </span>
              </button>

              <button
                type="button"
                onClick={openVisitModal}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F3F0FF] px-2 py-3 text-center transition-colors hover:bg-[#EAE4FF] cursor-pointer dark:bg-violet-950/35 dark:hover:bg-violet-950/60"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5D2EE0] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                  <BriefcaseMedical className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold leading-tight text-[#271C5A] dark:text-slate-200">
                  Catat Layanan UKS
                </span>
              </button>

              <button
                type="button"
                onClick={openIepModal}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F3F0FF] px-2 py-3 text-center transition-colors hover:bg-[#EAE4FF] cursor-pointer dark:bg-violet-950/35 dark:hover:bg-violet-950/60"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5D2EE0] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                  <UserPlus className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold leading-tight text-[#271C5A] dark:text-slate-200">
                  Kelola Siswa Inklusi
                </span>
              </button>

              <button
                type="button"
                onClick={() => (canManageLeadership ? setShowDrillModal(true) : setActiveTab('emergency'))}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F3F0FF] px-2 py-3 text-center transition-colors hover:bg-[#EAE4FF] cursor-pointer dark:bg-violet-950/35 dark:hover:bg-violet-950/60"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5D2EE0] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                  <Calendar className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold leading-tight text-[#271C5A] dark:text-slate-200">
                  Jadwal &amp; Simulasi
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F3F0FF] px-2 py-3 text-center transition-colors hover:bg-[#EAE4FF] cursor-pointer dark:bg-violet-950/35 dark:hover:bg-violet-950/60"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5D2EE0] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                  <FileText className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold leading-tight text-[#271C5A] dark:text-slate-200">
                  Laporan &amp; Evaluasi
                </span>
              </button>
            </div>
          </section>

          {/* ROW 4: Kunjungan Klinik UKS Terakhir + Program & Agenda */}
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {/* Kunjungan Klinik UKS Terakhir */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <HeartPulse className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">
                    Kunjungan Klinik UKS Terakhir
                  </h2>
                </div>
                {hasUks && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('uks')}
                    className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#5D2EE0] hover:underline cursor-pointer dark:text-indigo-300"
                  >
                    <span>Lihat Semua</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {clinicVisits.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500 dark:bg-slate-900/60">
                  Belum ada catatan kunjungan klinik UKS.
                </p>
              ) : (
                <div className="space-y-2">
                  {clinicVisits.slice(0, 3).map((v, idx) => {
                    const iconCls =
                      idx % 3 === 0
                        ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300'
                        : idx % 3 === 1
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-300';
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setDetailTarget({ kind: 'visit', item: v })}
                        className="flex w-full items-center gap-2.5 rounded-2xl border border-indigo-50 bg-[#FBFCFF] p-2.5 text-left transition-colors hover:border-indigo-200 hover:bg-indigo-50/40 cursor-pointer dark:border-slate-800 dark:bg-slate-900/50"
                      >
                        <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${iconCls}`}>
                          <BriefcaseMedical className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-[#1E1748] dark:text-white">
                            {v.studentName || v.studentId}
                          </div>
                          <div className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {v.complaint}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          <span>{formatShortDate(v.visitedAt)}</span>
                          <ChevronRight className="h-3.5 w-3.5 text-slate-300" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Program & Agenda */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Program &amp; Agenda</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('emergency')}
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#5D2EE0] hover:underline cursor-pointer dark:text-indigo-300"
                >
                  <span>Lihat Semua</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-3 pl-1">
                {programAgenda.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.tab)}
                    className="relative flex w-full items-center justify-between gap-3 text-left group cursor-pointer"
                  >
                    {idx < programAgenda.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute left-[9px] top-6 h-5 w-0.5 bg-indigo-100 dark:bg-slate-800"
                      />
                    )}
                    <div className="flex min-w-0 items-center gap-2.5">
                      {item.done ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />
                      ) : (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[#6D28D9] bg-white dark:bg-[#141c28]">
                          <span className="h-2 w-2 rounded-full bg-[#6D28D9]" />
                        </span>
                      )}
                      <span className="truncate text-xs font-bold text-[#1E1748] group-hover:text-[#5D2EE0] dark:text-white dark:group-hover:text-indigo-300">
                        {item.title}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {item.dateLabel}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* ============================ TAB: KONSELING (BK) ============================ */}
      {activeTab === 'bk' && (
        <div className="space-y-3.5">
          {isTeacher ? (
            <section className="rounded-3xl border border-amber-200 bg-amber-50/90 p-6 text-center shadow-xs dark:border-amber-900/60 dark:bg-amber-950/30">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-base font-extrabold text-amber-950 dark:text-amber-200">
                Akses Dossier Kasus BK Dibatasi Ketat
              </h2>
              <p className="mx-auto mt-1.5 max-w-xl text-xs leading-relaxed text-amber-900/90 dark:text-amber-200/80">
                Sesuai UU Perlindungan Data Pribadi (UU PDP No. 27/2022) dan Kode Etik Bimbingan Konseling, catatan psikologis dan sesi konseling siswa terenkripsi dan <strong>hanya dapat diakses oleh Guru BK Bersertifikasi dan Kepala Sekolah</strong>.
              </p>
              <div className="mt-3 inline-block rounded-xl border border-amber-300 bg-amber-100/80 px-3 py-1 text-[11px] font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-900/40 dark:text-amber-200">
                Peran Anda saat ini: {userRole}
              </div>
            </section>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-3">
              {/* Kasus Konseling List */}
              <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] lg:col-span-2 dark:border-slate-800 dark:bg-[#141c28]">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                      <Lock className="h-4 w-4 text-[#5D2EE0]" />
                      <span>Kasus Konseling Rahasia ({filteredCases.length})</span>
                    </h2>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Terenkripsi sesuai standar perlindungan privasi anak (UU PDP 27/2022).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openCaseModal}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#5D2EE0] px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#4B21C2] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Buat Kasus</span>
                  </button>
                </div>

                <div className="relative mb-3">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Cari nama siswa atau topik konseling..."
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] py-2 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>

                {filteredCases.length === 0 ? (
                  <p className="rounded-2xl bg-slate-50 p-5 text-center text-xs text-slate-500 dark:bg-slate-900/50">
                    Belum ada kasus konseling yang cocok.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {filteredCases.map(c => {
                      const badge = caseStatusBadge(c.status);
                      return (
                        <div
                          key={c.id}
                          className="rounded-2xl border border-indigo-100/80 bg-[#FBFCFF] p-3.5 text-xs space-y-2 dark:border-slate-800 dark:bg-slate-900/60"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="font-extrabold text-[#1E1748] text-sm dark:text-white">
                                {c.caseTitle}
                              </div>
                              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                Siswa: <strong className="text-slate-800 dark:text-slate-200">{c.studentName || c.studentId}</strong> · Dibuka {formatShortDate(c.openedAt)}
                              </div>
                            </div>
                            <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                              {badge.label}
                            </span>
                          </div>
                          <p className="rounded-xl border border-indigo-50 bg-white p-2.5 text-slate-700 italic dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-300">
                            &ldquo;{c.confidentialNotes}&rdquo;
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                              {c.confidentialityLevel === 'STRICT_BK_ONLY' ? 'Khusus Guru BK' : 'Terbatas Pimpinan'}
                            </span>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {c.status === 'OPEN' && (
                                <button
                                  type="button"
                                  disabled={updatingId === c.id}
                                  onClick={() => void handleUpdateCaseStatus(c.id, 'IN_PROGRESS')}
                                  className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                                >
                                  Mulai Pendampingan
                                </button>
                              )}
                              {c.status !== 'RESOLVED' && (
                                <button
                                  type="button"
                                  disabled={updatingId === c.id}
                                  onClick={() => void handleUpdateCaseStatus(c.id, 'RESOLVED')}
                                  className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                                >
                                  Tandai Selesai
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Catatan Karakter & Prestasi Adab */}
              <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                  <UserCheck className="h-4 w-4 text-emerald-600" />
                  <span>Catatan Karakter &amp; Adab</span>
                </h2>
                {behaviorRecords.length === 0 ? (
                  <p className="rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                    Belum ada catatan karakter siswa.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {behaviorRecords.map(b => {
                      const isDemerit = b.type === 'DEMERIT';
                      return (
                        <div
                          key={b.id}
                          className="rounded-2xl border border-indigo-50 bg-[#FBFCFF] p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-bold text-[#1E1748] dark:text-white">
                              {b.studentName || b.studentId}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                isDemerit
                                  ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                  : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              }`}
                            >
                              {isDemerit ? `-${b.points}` : `+${b.points}`} Poin
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                            {b.description}
                          </p>
                          <div className="mt-1.5 text-[10px] font-medium text-slate-400">
                            {formatShortDate(b.date)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {/* ============================ TAB: ANTI-BULLYING ============================ */}
      {activeTab === 'bullying' && (
        <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                <span>Pos Pengaduan Ramah Anak &amp; TPPK ({filteredBullying.length})</span>
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Pelaporan aman &amp; anonim ditindaklanjuti oleh Tim Pencegahan dan Penanganan Kekerasan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowBullyingModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700 cursor-pointer"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Lapor Perundungan</span>
            </button>
          </div>

          {filteredBullying.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 p-5 text-center text-xs text-slate-500">
              Belum ada laporan perundungan yang masuk.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filteredBullying.map(rep => {
                const badge = caseStatusBadge(rep.status);
                const sev = severityLabel(rep.severity);
                return (
                  <div
                    key={rep.id}
                    className="rounded-2xl border border-indigo-100/80 bg-[#FBFCFF] p-3.5 text-xs space-y-2.5 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-extrabold text-[#5D2EE0] dark:bg-indigo-950/60 dark:text-indigo-300">
                          {incidentLabel(rep.incidentType)}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${sev.cls}`}>
                          Keparahan: {sev.label}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {canManageLeadership && (rep.status === 'REPORTED' || rep.status === 'TRIAGED') && (
                          <button
                            type="button"
                            disabled={updatingId === rep.id}
                            onClick={() => void handleUpdateReportStatus(rep.id, 'INVESTIGATING')}
                            className="rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                          >
                            Investigasi
                          </button>
                        )}
                        {canManageLeadership && rep.status !== 'RESOLVED' && (
                          <button
                            type="button"
                            disabled={updatingId === rep.id}
                            onClick={() => void handleUpdateReportStatus(rep.id, 'RESOLVED')}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                          >
                            Selesaikan
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="rounded-xl border border-indigo-50 bg-white p-3 leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-300">
                      {rep.incidentDetails}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        Pelapor:{' '}
                        <strong className="text-slate-700 dark:text-slate-200">
                          {rep.isAnonymous ? 'Anonim (Dilindungi)' : rep.complainantName || 'Teridentifikasi'}
                        </strong>
                      </span>
                      <span>{formatShortDate(rep.reportedAt)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ============================ TAB: DARURAT ============================ */}
      {activeTab === 'emergency' && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <Siren className="h-4 w-4 text-[#5D2EE0]" />
                <span>Simulasi &amp; Kesiapsiagaan Darurat ({emergencyDrills.length})</span>
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Roster evakuasi offline-first untuk pencocokan kehadiran fisik saat tanggap darurat.
              </p>
            </div>
            {canManageLeadership && (
              <button
                type="button"
                onClick={() => setShowDrillModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#5D2EE0] px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#4B21C2] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Catat Simulasi</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {emergencyDrills.map(drill => {
              const meta = drillMeta(drill.drillType);
              const Icon = meta.icon;
              const pct =
                drill.totalPresent > 0
                  ? Math.min(100, Math.round((drill.totalAccounted / drill.totalPresent) * 100))
                  : 0;
              return (
                <div
                  key={drill.id}
                  className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] space-y-3 dark:border-slate-800 dark:bg-[#141c28]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${meta.iconBg}`}>
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-sm font-extrabold text-[#1E1748] dark:text-white">{meta.title}</h3>
                        <p className="text-[11px] text-slate-500">{formatShortDate(drill.initiatedAt)}</p>
                      </div>
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                        drill.status === 'RESOLVED'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-amber-200 bg-amber-50 text-amber-700'
                      }`}
                    >
                      {drill.status === 'RESOLVED' ? 'Selesai' : 'Aktif'}
                    </span>
                  </div>

                  <div className="rounded-2xl bg-[#F8F9FE] p-3 text-xs space-y-1.5 dark:bg-slate-900/60">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-slate-500">Titik Kumpul:</span>
                      <span className="text-right font-bold text-[#1E1748] dark:text-white">{drill.musterPoint}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Terhitung Selamat:</span>
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        {drill.totalAccounted} / {drill.totalPresent} siswa ({pct}%)
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      <span>Verifikasi Headcount Lapangan</span>
                      <span className="text-emerald-600">{pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#6D28D9] to-emerald-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  {canManageLeadership && (
                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-indigo-50 dark:border-slate-800">
                      <input
                        type="number"
                        min={0}
                        max={drill.totalPresent}
                        aria-label={`Jumlah terkonfirmasi ${meta.title}`}
                        value={drillDrafts[drill.id] ?? String(drill.totalAccounted ?? 0)}
                        onChange={e => setDrillDrafts(prev => ({ ...prev, [drill.id]: e.target.value }))}
                        className="w-24 rounded-xl border border-indigo-100 bg-[#F8F9FE] px-2.5 py-1.5 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        disabled={updatingId === drill.id}
                        onClick={() => void handleUpdateDrill(drill)}
                        className="rounded-xl border border-indigo-200 bg-indigo-50/80 px-2.5 py-1.5 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200 cursor-pointer"
                      >
                        Simpan Jumlah
                      </button>
                      <button
                        type="button"
                        disabled={updatingId === drill.id}
                        onClick={() => void handleUpdateDrill(drill, drill.status === 'RESOLVED' ? 'ACTIVE' : 'RESOLVED')}
                        className={`ml-auto rounded-xl px-2.5 py-1.5 text-[11px] font-bold disabled:opacity-50 cursor-pointer ${
                          drill.status === 'RESOLVED'
                            ? 'border border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {drill.status === 'RESOLVED' ? 'Buka Kembali' : 'Tutup Simulasi'}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ============================ TAB: INKLUSI (IEP) ============================ */}
      {activeTab === 'inclusive' && (
        <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] space-y-3 dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <Accessibility className="h-4 w-4 text-[#5D2EE0]" />
                <span>Program Pembelajaran Individual (IEP · {inclusivePlans.length})</span>
              </h2>
              <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Akomodasi kurikulum, asesmen adaptif, dan target belajar peserta didik inklusi.
              </p>
            </div>
            {canManageLeadership && (
              <button
                type="button"
                onClick={openIepModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#5D2EE0] px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#4B21C2] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah IEP</span>
              </button>
            )}
          </div>

          {inclusivePlans.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 p-5 text-center text-xs text-slate-500">
              Belum ada rencana IEP inklusi yang terdaftar.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {inclusivePlans.map(iep => (
                <div
                  key={iep.id}
                  className="rounded-2xl border border-indigo-100/80 bg-[#FBFCFF] p-4 text-xs space-y-2.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-extrabold text-sm text-[#1E1748] dark:text-white">
                      {iep.studentName || iep.studentId}
                    </div>
                    <span className="shrink-0 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                      Tinjau: {formatShortDate(iep.reviewDate)}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">
                    <strong className="text-[#1E1748] dark:text-white">Kebutuhan:</strong> {iep.diagnosis}
                  </p>
                  <div className="space-y-1">
                    <div className="font-bold text-[#1E1748] dark:text-white">Akomodasi Pembelajaran:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {(iep.accommodations || []).map((acc: string, idx: number) => (
                        <span
                          key={idx}
                          className="rounded-xl border border-indigo-100 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-[#141c28] dark:text-slate-200"
                        >
                          {acc}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 p-2.5 text-slate-700 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-slate-200">
                    <strong className="text-[#5D2EE0] dark:text-indigo-300">Target Belajar:</strong> {iep.learningGoals}
                  </div>
                  {canManageLeadership && (
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => openEditIepModal(iep)}
                        className="rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-[11px] font-bold text-[#5D2EE0] hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300 cursor-pointer"
                      >
                        Revisi IEP
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ============================ TAB: UKS & ALERGI ============================ */}
      {activeTab === 'uks' && (
        <div className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Cari siswa, alergi, atau keluhan UKS..."
                className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] py-2 pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
            {canRecordUks && (
              <button
                type="button"
                onClick={openVisitModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#5D2EE0] px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#4B21C2] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Catat Layanan UKS</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {/* Profil Medis & Alergi */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] space-y-2.5 dark:border-slate-800 dark:bg-[#141c28]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                  <HeartPulse className="h-4 w-4 text-rose-600" />
                  <span>Profil Medis &amp; Alergi ({filteredProfiles.length})</span>
                </h2>
                {canManageLeadership && (
                  <button
                    type="button"
                    onClick={() => openHealthProfileModal()}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" /> Profil Medis
                  </button>
                )}
              </div>
              {filteredProfiles.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  Belum ada profil medis siswa.
                </p>
              ) : (
                filteredProfiles.map(h => (
                  <div
                    key={h.id}
                    className="rounded-2xl border border-indigo-50 bg-[#FBFCFF] p-3 text-xs space-y-1.5 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#1E1748] dark:text-white">
                        {h.studentName || h.studentId}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                          Gol. Darah {h.bloodType}
                        </span>
                        {canManageLeadership && (
                          <button
                            type="button"
                            onClick={() => openHealthProfileModal(h)}
                            className="rounded-lg border border-indigo-200 bg-white px-2 py-0.5 text-[10px] font-bold text-indigo-700 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300 cursor-pointer"
                          >
                            Edit
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-700 dark:text-slate-300">
                      <span className="font-bold text-rose-600 dark:text-rose-400">Alergi:</span>{' '}
                      {(h.allergies || []).length > 0 ? (h.allergies || []).join(', ') : 'Tidak ada alergi tercatat'}
                    </div>
                    <div className="flex items-center gap-1.5 pt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      <Phone className="h-3 w-3 text-[#5D2EE0]" />
                      <span className="truncate">
                        {h.emergencyContact} ({h.emergencyPhone})
                      </span>
                    </div>
                  </div>
                ))
              )}
            </section>

            {/* Kunjungan Klinik UKS */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] space-y-2.5 dark:border-slate-800 dark:bg-[#141c28]">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <BriefcaseMedical className="h-4 w-4 text-[#5D2EE0]" />
                <span>Riwayat Kunjungan UKS ({filteredVisits.length})</span>
              </h2>
              {filteredVisits.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  Belum ada catatan kunjungan klinik UKS.
                </p>
              ) : (
                filteredVisits.map(v => (
                  <div
                    key={v.id}
                    className="rounded-2xl border border-indigo-50 bg-[#FBFCFF] p-3 text-xs space-y-1.5 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#1E1748] dark:text-white">
                        {v.studentName || v.studentId}
                      </span>
                      <span className="text-[10px] font-semibold text-slate-400">
                        {formatShortDate(v.visitedAt)}
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                      Keluhan: {v.complaint}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Tindakan: {v.treatment}
                    </p>
                    {v.restedInClinic && (
                      <span className="inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        Istirahat di ruang UKS
                      </span>
                    )}
                  </div>
                ))
              )}
            </section>
          </div>
        </div>
      )}

      {/* 3. BOTTOM PURPLE EDUMORA AI BANNER */}
      {canUseAI && onOpenAI && (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5D2EE0] via-[#7A42F4] to-[#521FCC] p-4 text-white shadow-[0_12px_30px_-14px_rgba(93,46,224,0.65)]">
          <div className="relative z-10 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <EdumoraBotMascot />
              <div className="min-w-0">
                <h2 className="text-base font-extrabold tracking-tight text-white">Edumora AI</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-indigo-100">
                  Analisis pola kasus, rekomendasi intervensi, dan program pencegahan yang tepat.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onOpenAI(
                  `Bimbingan Konseling & Keselamatan ${schoolName || 'Sekolah'}: ${
                    isTeacher ? 'Akses BK terbatas' : `${counselingCases.length} kasus BK`
                  }, ${bullyingReports.length} laporan anti-bullying, ${emergencyDrills.length} simulasi darurat, ${inclusivePlans.length} rencana inklusi IEP, dan ${clinicVisits.length} kunjungan UKS. Berikan rekomendasi pencegahan dan prioritas intervensi.`
                )
              }
              className="inline-flex w-full shrink-0 items-center justify-center gap-1 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#4B1FC4] shadow-md transition-transform hover:scale-[1.02] cursor-pointer sm:w-auto"
            >
              <span>Coba Sekarang</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* ======================= MODAL: DETAIL ITEM ======================= */}
      {detailTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detail layanan konseling dan keselamatan"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-start justify-between gap-3 border-b border-indigo-50 pb-3 dark:border-slate-800">
              <div className="min-w-0">
                <h3 className="text-sm font-extrabold text-[#1E1748] dark:text-white">
                  {detailTarget.kind === 'bk'
                    ? detailTarget.item.caseTitle
                    : detailTarget.kind === 'bullying'
                      ? `Laporan Anti-Bullying (${incidentLabel(detailTarget.item.incidentType)})`
                      : detailTarget.kind === 'drill'
                        ? drillMeta(detailTarget.item.drillType).title
                        : detailTarget.kind === 'visit'
                          ? `Kunjungan UKS · ${detailTarget.item.studentName || detailTarget.item.studentId}`
                          : 'Detail Layanan'}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  {detailTarget.kind === 'bk'
                    ? `Siswa: ${detailTarget.item.studentName || detailTarget.item.studentId}`
                    : detailTarget.kind === 'bullying'
                      ? `Pelapor: ${detailTarget.item.isAnonymous ? 'Anonim (Dilindungi)' : detailTarget.item.complainantName || 'Teridentifikasi'}`
                      : detailTarget.kind === 'drill'
                        ? `Titik Kumpul: ${detailTarget.item.musterPoint}`
                        : detailTarget.kind === 'visit'
                          ? formatShortDate(detailTarget.item.visitedAt)
                          : ''}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup detail"
                onClick={() => setDetailTarget(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3.5 space-y-3 text-xs text-slate-700 dark:text-slate-300">
              {detailTarget.kind === 'bk' && (
                <>
                  <p className="rounded-2xl bg-[#F8F9FE] p-3 italic dark:bg-slate-900/70">
                    &ldquo;{detailTarget.item.confidentialNotes}&rdquo;
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {detailTarget.item.status === 'OPEN' && (
                      <button
                        type="button"
                        disabled={updatingId === detailTarget.item.id}
                        onClick={() => void handleUpdateCaseStatus(detailTarget.item.id, 'IN_PROGRESS')}
                        className="flex-1 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
                      >
                        Mulai Pendampingan
                      </button>
                    )}
                    {detailTarget.item.status !== 'RESOLVED' && (
                      <button
                        type="button"
                        disabled={updatingId === detailTarget.item.id}
                        onClick={() => void handleUpdateCaseStatus(detailTarget.item.id, 'RESOLVED')}
                        className="flex-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        Tandai Selesai
                      </button>
                    )}
                  </div>
                </>
              )}

              {detailTarget.kind === 'bullying' && (
                <>
                  <p className="rounded-2xl bg-[#F8F9FE] p-3 leading-relaxed dark:bg-slate-900/70">
                    {detailTarget.item.incidentDetails}
                  </p>
                  {canManageLeadership && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {(detailTarget.item.status === 'REPORTED' || detailTarget.item.status === 'TRIAGED') && (
                        <button
                          type="button"
                          disabled={updatingId === detailTarget.item.id}
                          onClick={() => void handleUpdateReportStatus(detailTarget.item.id, 'INVESTIGATING')}
                          className="flex-1 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
                        >
                          Mulai Investigasi
                        </button>
                      )}
                      {detailTarget.item.status !== 'RESOLVED' && (
                        <button
                          type="button"
                          disabled={updatingId === detailTarget.item.id}
                          onClick={() => void handleUpdateReportStatus(detailTarget.item.id, 'RESOLVED')}
                          className="flex-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                        >
                          Selesaikan Kasus
                        </button>
                      )}
                    </div>
                  )}
                </>
              )}

              {detailTarget.kind === 'drill' && (
                <div className="rounded-2xl bg-[#F8F9FE] p-3.5 space-y-2 dark:bg-slate-900/70">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tanggal Pelaksanaan</span>
                    <span className="font-bold text-[#1E1748] dark:text-white">
                      {formatShortDate(detailTarget.item.initiatedAt)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Tally Headcount</span>
                    <span className="font-bold text-emerald-700">
                      {detailTarget.item.totalAccounted} / {detailTarget.item.totalPresent} siswa
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Status</span>
                    <span className="font-bold text-[#5D2EE0]">
                      {detailTarget.item.status === 'RESOLVED' ? 'Selesai & Terverifikasi' : 'Sedang Berjalan'}
                    </span>
                  </div>
                </div>
              )}

              {detailTarget.kind === 'visit' && (
                <div className="rounded-2xl bg-[#F8F9FE] p-3.5 space-y-2 dark:bg-slate-900/70">
                  <div>
                    <div className="text-[11px] font-bold text-slate-500">Keluhan</div>
                    <div className="font-semibold text-[#1E1748] dark:text-white">{detailTarget.item.complaint}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-500">Diagnosa Awal</div>
                    <div>{detailTarget.item.diagnosis}</div>
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-slate-500">Tindakan UKS</div>
                    <div>{detailTarget.item.treatment}</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================= MODAL: LAPOR PERUNDUNGAN ======================= */}
      {showBullyingModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pos Pengaduan Ramah Anak"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <ShieldAlert className="h-4 w-4 text-rose-600" />
                <span>Pos Pengaduan Ramah Anak</span>
              </h2>
              <button
                type="button"
                aria-label="Tutup form laporan"
                onClick={() => setShowBullyingModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleReportBullying} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Bentuk Perundungan
                  </label>
                  <select
                    value={newBullyingReport.incidentType}
                    onChange={e => setNewBullyingReport({ ...newBullyingReport, incidentType: e.target.value })}
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="VERBAL">Verbal (Ejekan)</option>
                    <option value="PHYSICAL">Fisik (Dorongan/Pukulan)</option>
                    <option value="CYBER">Siber (Media Sosial/WA)</option>
                    <option value="SOCIAL">Sosial (Pengucilan)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Tingkat Keparahan
                  </label>
                  <select
                    value={newBullyingReport.severity}
                    onChange={e => setNewBullyingReport({ ...newBullyingReport, severity: e.target.value })}
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="LOW">Rendah</option>
                    <option value="MEDIUM">Sedang</option>
                    <option value="HIGH">Tinggi</option>
                    <option value="CRITICAL">Kritis / Mendesak</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Rincian Peristiwa &amp; Lokasi *
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={newBullyingReport.incidentDetails}
                  onChange={e => setNewBullyingReport({ ...newBullyingReport, incidentDetails: e.target.value })}
                  placeholder="Ceritakan kejadian secara objektif untuk ditindaklanjuti TPPK..."
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <label className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-[11px] font-medium text-emerald-800 cursor-pointer dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
                <input
                  type="checkbox"
                  checked={newBullyingReport.isAnonymous}
                  onChange={e => setNewBullyingReport({ ...newBullyingReport, isAnonymous: e.target.checked })}
                  className="rounded border-emerald-400 text-emerald-700"
                />
                <EyeOff className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
                <span>Kirim secara anonim (identitas pelapor disembunyikan).</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={submittingBullying}
                  onClick={() => setShowBullyingModal(false)}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingBullying}
                  className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                >
                  {submittingBullying ? 'Mengirim…' : 'Kirim Pengaduan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================= MODAL: BUAT KASUS KONSELING ======================= */}
      {showCaseModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Buat kasus konseling baru"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <Lock className="h-4 w-4 text-[#5D2EE0]" />
                <span>Buat Kasus Konseling BK</span>
              </h2>
              <button
                type="button"
                aria-label="Tutup form kasus BK"
                onClick={() => setShowCaseModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCase} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Siswa *</label>
                <select
                  required
                  value={newCaseForm.studentId}
                  onChange={e => setNewCaseForm({ ...newCaseForm, studentId: e.target.value })}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">Pilih siswa</option>
                  {studentSelectOptions.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                      {s.classroomName ? ` (${s.classroomName})` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Judul / Topik Pendampingan *
                </label>
                <input
                  required
                  minLength={3}
                  value={newCaseForm.caseTitle}
                  onChange={e => setNewCaseForm({ ...newCaseForm, caseTitle: e.target.value })}
                  placeholder="Contoh: Pendampingan Fokus Belajar & Motivasi"
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Kerahasiaan
                  </label>
                  <select
                    value={newCaseForm.confidentialityLevel}
                    onChange={e =>
                      setNewCaseForm({
                        ...newCaseForm,
                        confidentialityLevel: e.target.value as 'STRICT_BK_ONLY' | 'MANAGEMENT_SHARED',
                      })
                    }
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="STRICT_BK_ONLY">Khusus Guru BK</option>
                    <option value="MANAGEMENT_SHARED">Terbatas Pimpinan</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Status</label>
                  <select
                    value={newCaseForm.status}
                    onChange={e =>
                      setNewCaseForm({
                        ...newCaseForm,
                        status: e.target.value as 'OPEN' | 'IN_PROGRESS' | 'RESOLVED',
                      })
                    }
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="OPEN">Penanganan Awal</option>
                    <option value="IN_PROGRESS">Dalam Proses</option>
                    <option value="RESOLVED">Selesai</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Catatan Konseling Rahasia *
                </label>
                <textarea
                  required
                  minLength={5}
                  rows={3}
                  value={newCaseForm.confidentialNotes}
                  onChange={e => setNewCaseForm({ ...newCaseForm, confidentialNotes: e.target.value })}
                  placeholder="Ringkasan asesmen awal dan rencana tindak lanjut..."
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCaseModal(false)}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingCase}
                  className="rounded-xl bg-[#5D2EE0] px-4 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer"
                >
                  {submittingCase ? 'Menyimpan…' : 'Simpan Kasus BK'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================= MODAL: CATAT LAYANAN UKS ======================= */}
      {showVisitModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Catat kunjungan klinik UKS"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <BriefcaseMedical className="h-4 w-4 text-[#5D2EE0]" />
                <span>Catat Layanan Klinik UKS</span>
              </h2>
              <button
                type="button"
                aria-label="Tutup form UKS"
                onClick={() => setShowVisitModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateVisit} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Siswa *</label>
                <select
                  required
                  value={newVisitForm.studentId}
                  onChange={e => setNewVisitForm({ ...newVisitForm, studentId: e.target.value })}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">Pilih siswa</option>
                  {studentSelectOptions.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Keluhan *</label>
                <input
                  required
                  minLength={3}
                  value={newVisitForm.complaint}
                  onChange={e => setNewVisitForm({ ...newVisitForm, complaint: e.target.value })}
                  placeholder="Contoh: Pusing ringan setelah upacara"
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Diagnosa Awal
                </label>
                <input
                  value={newVisitForm.diagnosis}
                  onChange={e => setNewVisitForm({ ...newVisitForm, diagnosis: e.target.value })}
                  placeholder="Contoh: Dehidrasi ringan / kelelahan"
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Tindakan Petugas UKS *
                </label>
                <textarea
                  required
                  minLength={3}
                  rows={2}
                  value={newVisitForm.treatment}
                  onChange={e => setNewVisitForm({ ...newVisitForm, treatment: e.target.value })}
                  placeholder="Contoh: Diberikan air minum hangat dan istirahat 20 menit"
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={newVisitForm.restedInClinic}
                  onChange={e => setNewVisitForm({ ...newVisitForm, restedInClinic: e.target.checked })}
                  className="rounded border-indigo-300 text-[#5D2EE0]"
                />
                <span>Siswa beristirahat di ruang UKS</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowVisitModal(false)}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingVisit}
                  className="rounded-xl bg-[#5D2EE0] px-4 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer"
                >
                  {submittingVisit ? 'Menyimpan…' : 'Simpan Kunjungan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================= MODAL: CATAT SIMULASI DARURAT ======================= */}
      {showDrillModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Catat simulasi darurat"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <Siren className="h-4 w-4 text-[#5D2EE0]" />
                <span>Catat Simulasi Kesiapsiagaan</span>
              </h2>
              <button
                type="button"
                aria-label="Tutup form simulasi"
                onClick={() => setShowDrillModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateDrill} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Jenis Simulasi
                </label>
                <select
                  value={newDrillForm.drillType}
                  onChange={e =>
                    setNewDrillForm({
                      ...newDrillForm,
                      drillType: e.target.value as 'FIRE' | 'EARTHQUAKE' | 'LOCKDOWN',
                    })
                  }
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="FIRE">Simulasi Kebakaran</option>
                  <option value="EARTHQUAKE">Simulasi Gempa Bumi</option>
                  <option value="LOCKDOWN">Simulasi Lockdown</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Titik Kumpul Utama *
                </label>
                <input
                  required
                  minLength={3}
                  value={newDrillForm.musterPoint}
                  onChange={e => setNewDrillForm({ ...newDrillForm, musterPoint: e.target.value })}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Total Hadir
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newDrillForm.totalPresent}
                    onChange={e => setNewDrillForm({ ...newDrillForm, totalPresent: e.target.value })}
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    Terhitung Selamat
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newDrillForm.totalAccounted}
                    onChange={e => setNewDrillForm({ ...newDrillForm, totalAccounted: e.target.value })}
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDrillModal(false)}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingDrill}
                  className="rounded-xl bg-[#5D2EE0] px-4 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer"
                >
                  {submittingDrill ? 'Menyimpan…' : 'Simpan Simulasi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================= MODAL: TAMBAH RENCANA IEP ======================= */}
      {showIepModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah rencana inklusi IEP"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <Accessibility className="h-4 w-4 text-[#5D2EE0]" />
                <span>Tambah Rencana Inklusi (IEP)</span>
              </h2>
              <button
                type="button"
                aria-label="Tutup form IEP"
                onClick={() => setShowIepModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateIep} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Siswa *</label>
                <select
                  required
                  value={newIepForm.studentId}
                  onChange={e => setNewIepForm({ ...newIepForm, studentId: e.target.value })}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">Pilih siswa</option>
                  {studentSelectOptions.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Diagnosa &amp; Kebutuhan Belajar *
                </label>
                <input
                  required
                  minLength={4}
                  value={newIepForm.diagnosis}
                  onChange={e => setNewIepForm({ ...newIepForm, diagnosis: e.target.value })}
                  placeholder="Contoh: Akomodasi fokus belajar & visual"
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Daftar Akomodasi (pisahkan dengan koma) *
                </label>
                <textarea
                  required
                  rows={2}
                  value={newIepForm.accommodationsText}
                  onChange={e => setNewIepForm({ ...newIepForm, accommodationsText: e.target.value })}
                  placeholder="Duduk barisan depan, Waktu ujian +15 menit"
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Target Pembelajaran *
                </label>
                <input
                  required
                  minLength={4}
                  value={newIepForm.learningGoals}
                  onChange={e => setNewIepForm({ ...newIepForm, learningGoals: e.target.value })}
                  placeholder="Contoh: Ketuntasan literasi & numerasi adaptif"
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Jadwal Tinjau Ulang *
                </label>
                <input
                  type="date"
                  required
                  value={newIepForm.reviewDate}
                  onChange={e => setNewIepForm({ ...newIepForm, reviewDate: e.target.value })}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowIepModal(false)}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingIep}
                  className="rounded-xl bg-[#5D2EE0] px-4 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer"
                >
                  {submittingIep ? 'Menyimpan…' : 'Simpan Rencana IEP'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: REVISI IEP (M37) */}
      {editingIep && (
        <div role="dialog" aria-modal="true" aria-label="Revisi Rencana IEP" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-indigo-100 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Revisi Rencana IEP · {editingIep.studentName || editingIep.studentId}</h3>
              <button type="button" onClick={() => setEditingIep(null)} className="rounded-lg p-1 text-slate-500 cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleUpdateIep} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Diagnosis / Kebutuhan *</label>
                <input required minLength={4} value={editIepForm.diagnosis} onChange={e => setEditIepForm(f => ({ ...f, diagnosis: e.target.value }))} className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Akomodasi (pisahkan dengan koma) *</label>
                <textarea required rows={2} value={editIepForm.accommodationsText} onChange={e => setEditIepForm(f => ({ ...f, accommodationsText: e.target.value }))} className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Target Pembelajaran *</label>
                <input required minLength={4} value={editIepForm.learningGoals} onChange={e => setEditIepForm(f => ({ ...f, learningGoals: e.target.value }))} className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Jadwal Tinjau Ulang *</label>
                <input type="date" required value={editIepForm.reviewDate} onChange={e => setEditIepForm(f => ({ ...f, reviewDate: e.target.value }))} className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingIep(null)} className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Batal</button>
                <button type="submit" disabled={submittingIep} className="rounded-xl bg-[#5D2EE0] px-4 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer">{submittingIep ? 'Menyimpan…' : 'Simpan Revisi'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PROFIL KESEHATAN & ALERGI (M27) */}
      {showHealthModal && (
        <div role="dialog" aria-modal="true" aria-label="Edit Profil Kesehatan Siswa" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl border border-indigo-100 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Profil Kesehatan &amp; Alergi Siswa (M27)</h3>
              <button type="button" onClick={() => setShowHealthModal(false)} className="rounded-lg p-1 text-slate-500 cursor-pointer"><X className="h-4 w-4" /></button>
            </div>
            <form onSubmit={handleSaveHealthProfile} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Siswa *</label>
                <select required value={healthForm.studentId} onChange={e => setHealthForm(f => ({ ...f, studentId: e.target.value }))} className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white">
                  {studentSelectOptions.map(s => <option key={s.id} value={s.id}>{s.fullName}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Golongan Darah *</label>
                  <input required value={healthForm.bloodType} onChange={e => setHealthForm(f => ({ ...f, bloodType: e.target.value }))} placeholder="A / B / AB / O" className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Telp Darurat *</label>
                  <input required minLength={6} value={healthForm.emergencyPhone} onChange={e => setHealthForm(f => ({ ...f, emergencyPhone: e.target.value }))} placeholder="0812..." className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Kontak Darurat (Nama / Hubungan) *</label>
                <input required minLength={2} value={healthForm.emergencyContact} onChange={e => setHealthForm(f => ({ ...f, emergencyContact: e.target.value }))} placeholder="Contoh: Ibu Rina (Wali)" className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Daftar Alergi (pisahkan dengan koma)</label>
                <input value={healthForm.allergiesText} onChange={e => setHealthForm(f => ({ ...f, allergiesText: e.target.value }))} placeholder="Contoh: Kacang, Debu, Penisilin" className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowHealthModal(false)} className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Batal</button>
                <button type="submit" disabled={submittingHealth} className="rounded-xl bg-[#5D2EE0] px-4 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer">{submittingHealth ? 'Menyimpan…' : 'Simpan Profil'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

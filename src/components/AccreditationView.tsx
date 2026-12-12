import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileCheck2,
  FileText,
  FolderOpen,
  Home,
  Image as ImageIcon,
  Info,
  Layers,
  Plus,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  X,
} from 'lucide-react';

export interface AccreditationStandardItem {
  id: string;
  standardCode: string;
  title: string;
  selfScore: number;
  maxScore: number;
  evidenceCount: number;
  status: 'COMPLIANT' | 'PARTIAL' | 'DEFICIENT';
}

export interface SchoolDocumentItem {
  id: string;
  referenceNumber: string;
  title: string;
  category: string;
  currentApproverRole?: string;
  status: string;
}

export interface AccreditationViewProps {
  token: string;
  schoolId: string;
  schoolName?: string;
  schoolLevel?: string;
  npsn?: string;
  userRole: string;
  accreditationStandards: AccreditationStandardItem[];
  documents: SchoolDocumentItem[];
  canUseAI?: boolean;
  canOpenKnowledge?: boolean;
  notify: (msg: string, type?: 'success' | 'error') => void;
  onRefresh: () => void;
  onNavigate?: (tab: 'knowledge' | 'portals' | 'analytics') => void;
  onOpenAI?: (context: string) => void;
}

function AccreditationHeroIllustration({ gradeLetter }: { gradeLetter: string }) {
  return (
    <svg
      viewBox="0 0 216 118"
      fill="none"
      aria-hidden="true"
      className="h-24 w-42 shrink-0 sm:h-28 sm:w-52 select-none"
    >
      <defs>
        <linearGradient id="accBoard" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E9D5FF" />
          <stop offset="100%" stopColor="#A78BFA" />
        </linearGradient>
        <linearGradient id="accRibbon" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="accRoof" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>

      {/* Soft glows */}
      <circle cx="88" cy="56" r="44" fill="#FFFFFF" fillOpacity="0.14" />
      <circle cx="164" cy="60" r="38" fill="#C4B5FD" fillOpacity="0.16" />

      {/* Left tree */}
      <circle cx="24" cy="84" r="13" fill="#4ADE80" />
      <circle cx="31" cy="92" r="10" fill="#22C55E" />
      <rect x="23" y="96" width="4" height="14" rx="2" fill="#92400E" />

      {/* Clipboard */}
      <rect x="38" y="14" width="66" height="86" rx="12" fill="url(#accBoard)" />
      <rect x="57" y="8" width="28" height="12" rx="6" fill="#C4B5FD" />
      <circle cx="71" cy="14" r="3" fill="#6D28D9" />
      <rect x="44" y="24" width="54" height="68" rx="8" fill="#FFFFFF" />
      {/* Checklist rows */}
      <path d="M51 39L54.5 42.5L61 35.5" stroke="#22C55E" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="66" y="37" width="25" height="4.5" rx="2.2" fill="#CBD5E1" />
      <path d="M51 55L54.5 58.5L61 51.5" stroke="#22C55E" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="66" y="53" width="22" height="4.5" rx="2.2" fill="#CBD5E1" />
      <path d="M51 71L54.5 74.5L61 67.5" stroke="#22C55E" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="66" y="69" width="26" height="4.5" rx="2.2" fill="#CBD5E1" />

      {/* School Building */}
      <rect x="116" y="52" width="76" height="56" rx="6" fill="#EEF2FF" />
      <rect x="136" y="42" width="36" height="66" rx="4" fill="#FFFFFF" />
      <polygon points="154,22 128,46 180,46" fill="url(#accRoof)" />
      <line x1="154" y1="12" x2="154" y2="23" stroke="#E0E7FF" strokeWidth="2.2" />
      <path d="M154 12L166 15.5L154 19Z" fill="#EF4444" />
      {/* Building windows */}
      <rect x="122" y="62" width="10" height="10" rx="2" fill="#818CF8" />
      <rect x="122" y="78" width="10" height="10" rx="2" fill="#818CF8" />
      <rect x="176" y="62" width="10" height="10" rx="2" fill="#818CF8" />
      <rect x="176" y="78" width="10" height="10" rx="2" fill="#818CF8" />
      <circle cx="154" cy="54" r="5" fill="#DDD6FE" />
      {/* Door */}
      <rect x="147" y="82" width="14" height="26" rx="4" fill="#F59E0B" />

      {/* Right tree */}
      <circle cx="196" cy="84" r="13" fill="#4ADE80" />
      <circle cx="202" cy="94" r="9" fill="#22C55E" />
      <rect x="195" y="96" width="4" height="14" rx="2" fill="#92400E" />

      {/* Golden Medallion Ribbon */}
      <path d="M101 82L95 107L105 101L111 107L112 82Z" fill="#EF4444" />
      <path d="M111 82L115 107L121 101L129 107L121 82Z" fill="#DC2626" />
      <circle cx="111" cy="70" r="20" fill="#F59E0B" />
      <circle cx="111" cy="70" r="15.5" fill="url(#accRibbon)" stroke="#FEF08A" strokeWidth="2" />
      <text
        x="111"
        y="76"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="18"
        fontWeight="900"
        fontFamily="system-ui, sans-serif"
      >
        {gradeLetter}
      </text>
    </svg>
  );
}

function AiMascotMini() {
  return (
    <svg viewBox="0 0 84 78" fill="none" aria-hidden="true" className="h-14 w-16 shrink-0 select-none">
      <circle cx="42" cy="40" r="32" fill="#FFFFFF" fillOpacity="0.14" />
      <line x1="42" y1="8" x2="42" y2="16" stroke="#E0E7FF" strokeWidth="3" strokeLinecap="round" />
      <circle cx="42" cy="7" r="4" fill="#FDE047" />
      <rect x="14" y="28" width="8" height="18" rx="4" fill="#C4B5FD" />
      <rect x="62" y="28" width="8" height="18" rx="4" fill="#C4B5FD" />
      <rect x="20" y="16" width="44" height="39" rx="17" fill="#F8FAFC" />
      <rect x="26" y="24" width="32" height="21" rx="9" fill="#1E1B4B" />
      <path d="M32 34C33.5 31.5 36.5 31.5 38 34" stroke="#67E8F9" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M46 34C47.5 31.5 50.5 31.5 52 34" stroke="#67E8F9" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M38 40C40.2 42.2 43.8 42.2 46 40" stroke="#A5F3FC" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M28 60C28 56.5 31 54 35 54H49C53 54 56 56.5 56 60V70H28V60Z" fill="#EEF2FF" />
      <path d="M70 15L72 20L77 22L72 24L70 29L68 24L63 22L68 20L70 15Z" fill="#FDE047" />
    </svg>
  );
}

function ReadinessRing({ pct }: { pct: number }) {
  const radius = 34;
  const stroke = 9;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, pct));
  const dash = (clamped / 100) * circumference;

  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 88 88" className="h-full w-full -rotate-90" role="img" aria-label={`Kesiapan dokumen ${clamped}%`}>
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-indigo-100 dark:text-slate-800"
          strokeWidth={stroke}
        />
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke="url(#accRingGrad)"
          strokeWidth={stroke}
          strokeDasharray={`${dash} ${circumference}`}
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="accRingGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#5B35D5" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
          {clamped}%
        </span>
      </div>
    </div>
  );
}

const REFERENCE_GUIDES = [
  {
    code: 'IASP 2020 / BAN-PDM',
    title: 'Instrumen Akreditasi Satuan Pendidikan Dasar & Menengah',
    desc: 'Acuan komponen mutu lulusan, proses pembelajaran, mutu guru, dan manajemen sekolah.',
  },
  {
    code: '8 Standar Nasional Pendidikan',
    title: 'Kelengkapan Portofolio 8 SNP (SKL, Isi, Proses, PTK, Sarpras, Pengelolaan, Pembiayaan, Penilaian)',
    desc: 'Pastikan setiap standar memiliki bukti fisik mutakhir berupa SK, RKAS, kurikulum operasional, dan rapor mutu.',
  },
  {
    code: 'UU PDP & Tata Naskah',
    title: 'Kerahasiaan Bukti Fisik & Validasi Dokumen',
    desc: 'Dokumen bukti evaluasi diri tidak boleh memuat data pribadi sensitif siswa yang melanggar isolasi data sekolah.',
  },
];

export default function AccreditationView({
  token,
  schoolId,
  schoolName,
  schoolLevel,
  npsn,
  userRole,
  accreditationStandards,
  documents,
  canUseAI = true,
  canOpenKnowledge = false,
  notify,
  onRefresh,
  onNavigate,
  onOpenAI,
}: AccreditationViewProps) {
  const [subTab, setSubTab] = useState<'dashboard' | 'standards' | 'documents' | 'evidence' | 'actions' | 'report'>('dashboard');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLIANT' | 'PARTIAL' | 'DEFICIENT'>('ALL');
  const [selectedStandard, setSelectedStandard] = useState<AccreditationStandardItem | null>(null);
  const [editScore, setEditScore] = useState<number>(90);
  const [editEvidence, setEditEvidence] = useState<number>(10);
  const [editStatus, setEditStatus] = useState<'COMPLIANT' | 'PARTIAL' | 'DEFICIENT'>('COMPLIANT');
  const [saving, setSaving] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showScoreInfo, setShowScoreInfo] = useState(false);

  const canEdit = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'].includes(userRole);

  const sortedStandards = useMemo(
    () => [...accreditationStandards].sort((a, b) => a.standardCode.localeCompare(b.standardCode)),
    [accreditationStandards]
  );

  const summary = useMemo(() => {
    const count = sortedStandards.length;
    const totalScore = sortedStandards.reduce(
      (sum, s) => sum + (s.maxScore > 0 ? (s.selfScore / s.maxScore) * 100 : 0),
      0
    );
    const avgScore = count > 0 ? Math.round((totalScore / count) * 10) / 10 : 0;
    const totalEvidence = sortedStandards.reduce((sum, s) => sum + (Number(s.evidenceCount) || 0), 0);
    const compliantCount = sortedStandards.filter(s => s.status === 'COMPLIANT').length;
    const partialCount = sortedStandards.filter(s => s.status === 'PARTIAL').length;
    const deficientCount = sortedStandards.filter(s => s.status === 'DEFICIENT').length;
    const needActionCount = sortedStandards.filter(
      s => s.status !== 'COMPLIANT' || (s.maxScore > 0 && (s.selfScore / s.maxScore) * 100 < 95)
    ).length;

    // Target documents estimated honestly from existing evidence + remaining gap on non-compliant standards
    const gapDocs = sortedStandards.reduce((acc, s) => {
      if (s.status === 'COMPLIANT') return acc;
      if (s.status === 'PARTIAL') return acc + Math.max(4, Math.ceil((s.evidenceCount || 8) * 0.35));
      return acc + Math.max(8, Math.ceil((s.evidenceCount || 6) * 0.6));
    }, 0);
    const targetEvidence = totalEvidence + gapDocs;
    const readinessPct =
      targetEvidence > 0 ? Math.round((totalEvidence / targetEvidence) * 100) : count > 0 ? 100 : 0;

    let statusLabel = 'Dalam Persiapan';
    let gradeLetter = 'B';
    if (count === 0) {
      statusLabel = 'Belum Dinilai';
      gradeLetter = '—';
    } else if (avgScore >= 91) {
      statusLabel = 'Terakreditasi A';
      gradeLetter = 'A';
    } else if (avgScore >= 81) {
      statusLabel = 'Terakreditasi B';
      gradeLetter = 'B';
    } else if (avgScore >= 71) {
      statusLabel = 'Terakreditasi C';
      gradeLetter = 'C';
    } else {
      statusLabel = 'Perlu Pembinaan';
      gradeLetter = 'C';
    }

    return {
      count,
      avgScore,
      totalEvidence,
      targetEvidence,
      readinessPct,
      compliantCount,
      partialCount,
      deficientCount,
      needActionCount,
      statusLabel,
      gradeLetter,
    };
  }, [sortedStandards]);

  const filteredStandards = useMemo(() => {
    if (statusFilter === 'ALL') return sortedStandards;
    return sortedStandards.filter(s => s.status === statusFilter);
  }, [sortedStandards, statusFilter]);

  const actionItems = useMemo(() => {
    return sortedStandards
      .map(s => {
        const pct = s.maxScore > 0 ? Math.round((s.selfScore / s.maxScore) * 100) : 0;
        const done = s.status === 'COMPLIANT' && pct >= 95;
        return {
          ...s,
          pct,
          done,
          recommendation:
            s.status === 'DEFICIENT'
              ? 'Prioritas utama: lengkapi bukti fisik inti dan lakukan evaluasi ulang.'
              : s.status === 'PARTIAL'
              ? 'Lengkapi dokumen pendukung yang belum terverifikasi agar berstatus terpenuhi.'
              : pct < 95
              ? 'Tingkatkan kelengkapan dokumentasi mutu untuk mencapai skor optimal (≥ 95).'
              : 'Standar terpenuhi optimal — pertahankan pembaruan bukti berkala.',
        };
      })
      .sort((a, b) => Number(a.done) - Number(b.done) || a.pct - b.pct);
  }, [sortedStandards]);

  const openEditor = (std: AccreditationStandardItem) => {
    setSelectedStandard(std);
    setEditScore(std.selfScore);
    setEditEvidence(std.evidenceCount);
    setEditStatus(std.status);
  };

  const handleSaveStandard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStandard || !token) return;
    setSaving(true);
    try {
      const res = await fetch(
        `/api/v1/schools/${encodeURIComponent(schoolId)}/accreditation/standards/${encodeURIComponent(selectedStandard.id)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            selfScore: Number(editScore),
            evidenceCount: Number(editEvidence),
            status: editStatus,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        notify(json.error?.message || 'Gagal memperbarui standar akreditasi', 'error');
      } else {
        notify(`Standar ${selectedStandard.standardCode} berhasil diperbarui.`, 'success');
        setSelectedStandard(null);
        onRefresh();
      }
    } catch {
      notify('Koneksi ke server gagal saat menyimpan standar.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    const rows = [
      ['Kode Standar', 'Komponen Standar', 'Skor Evaluasi Diri', 'Skor Maks', 'Persentase (%)', 'Bukti Dokumen', 'Status Kepatuhan'],
      ...sortedStandards.map(s => [
        s.standardCode,
        s.title,
        s.selfScore,
        s.maxScore,
        s.maxScore > 0 ? Math.round((s.selfScore / s.maxScore) * 100) : 0,
        s.evidenceCount,
        s.status,
      ]),
    ];
    const csv = rows
      .map(r =>
        r
          .map(v => {
            const str = String(v ?? '');
            return str.includes(',') || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
          })
          .join(',')
      )
      .join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'edumora-akreditasi-sekolah.csv';
    a.click();
    URL.revokeObjectURL(url);
    notify('Laporan CSV Akreditasi berhasil diunduh.', 'success');
  };

  const handleOpenAi = () => {
    const gaps = sortedStandards
      .filter(s => s.status !== 'COMPLIANT' || s.selfScore < 95)
      .map(s => `${s.standardCode} ${s.title} (${s.selfScore}/${s.maxScore}, ${s.evidenceCount} dokumen, ${s.status})`)
      .join('; ');
    const prompt = `Analisis kesiapan akreditasi ${schoolName || 'sekolah'}: Skor total ${summary.avgScore}/100 (${summary.statusLabel}), ${summary.totalEvidence} dokumen terverifikasi di ${summary.count} standar SNP. Fokus peningkatan: ${gaps || 'Pertahankan semua standar'}. Berikan rekomendasi perbaikan konkret dan draf rencana tindak lanjut.`;
    if (onOpenAI) {
      onOpenAI(prompt);
    } else if (onNavigate) {
      sessionStorage.setItem('edumora.ai.context', prompt);
      onNavigate('portals');
    }
  };

  const statusBadge = (st: AccreditationStandardItem['status']) => {
    if (st === 'COMPLIANT') {
      return 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900';
    }
    if (st === 'PARTIAL') {
      return 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900';
    }
    return 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-900';
  };

  const statusText = (st: AccreditationStandardItem['status']) =>
    st === 'COMPLIANT' ? 'Terpenuhi' : st === 'PARTIAL' ? 'Dalam Proses' : 'Perlu Lengkapi';

  const navItems: Array<{
    id: typeof subTab;
    label: string;
    icon: typeof Home;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'standards', label: 'Standar', icon: Layers },
    { id: 'documents', label: 'Dokumen', icon: FolderOpen },
    { id: 'evidence', label: 'Evidence', icon: ImageIcon },
    { id: 'actions', label: 'Rencana Aksi', icon: Target },
    { id: 'report', label: 'Laporan', icon: BarChart3 },
  ];

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* 1. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B35D5] via-[#6C42E4] to-[#8762F3] p-5 text-white shadow-md">
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3.5">
            <span className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
              <Award className="h-6 w-6 text-white" />
            </span>
            <div className="min-w-0">
              <div className="mb-1 flex items-center gap-2 sm:hidden">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                  <Award className="h-4.5 w-4.5 text-white" />
                </span>
                <span className="truncate text-[11px] font-semibold text-white/90">
                  {schoolName || 'Sekolah'}
                </span>
              </div>
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                Akreditasi Sekolah
              </h1>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-white/90 sm:text-sm">
                Kelola kesiapan, pemenuhan dokumen, dan monitoring akreditasi secara terintegrasi.
              </p>
            </div>
          </div>
          <AccreditationHeroIllustration gradeLetter={summary.gradeLetter} />
        </div>
      </section>

      {/* 2. 6-TAB SEGMENTED NAVIGATION (3x2 on mobile, 6-col on md+) */}
      <nav
        aria-label="Navigasi Akreditasi Sekolah"
        className="grid grid-cols-3 gap-2 md:grid-cols-6"
      >
        {navItems.map(item => {
          const Icon = item.icon;
          const active = subTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSubTab(item.id)}
              className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[11px] font-bold transition cursor-pointer ${
                active
                  ? 'bg-gradient-to-b from-[#5B35D5] to-[#7448EE] text-white shadow-sm'
                  : 'border border-indigo-100/90 bg-white text-slate-800 hover:bg-indigo-50/70 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* TAB 1: DASHBOARD */}
      {subTab === 'dashboard' && (
        <div className="space-y-4">
          {/* Top 2-col Bento: Status Akreditasi + Kesiapan Dokumen */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Status Akreditasi */}
            <section className="rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Status Akreditasi
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onRefresh}
                  aria-label="Sinkronkan data akreditasi"
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-indigo-100 text-slate-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-indigo-50 bg-[#F8F8FD] p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <div>
                  <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Status Saat Ini
                  </p>
                  <span className="mt-1.5 inline-flex items-center rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                    {summary.statusLabel}
                  </span>
                </div>
                <div className="border-l border-indigo-100 pl-3 dark:border-slate-800">
                  <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                    Standar Terpenuhi
                  </p>
                  <p className="mt-1.5 text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                    {summary.compliantCount} / {summary.count} SNP
                  </p>
                </div>
              </div>
            </section>

            {/* Kesiapan Dokumen */}
            <section className="rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-2 flex items-center gap-2">
                <FolderOpen className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Kesiapan Dokumen
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <ReadinessRing pct={summary.readinessPct} />
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    <p className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                      {summary.totalEvidence} / {summary.targetEvidence}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      bukti terverifikasi · {documents.length} naskah dinas
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubTab('documents')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95 cursor-pointer"
                  >
                    <span>Lengkapi Dokumen</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Middle 2-col Bento: Target Akreditasi Berikutnya + Tindak Lanjut */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <section className="rounded-3xl border border-indigo-100/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-2.5 flex items-center gap-2">
                <Calendar className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Target Akreditasi Berikutnya
                </h2>
              </div>
              <div className="rounded-2xl bg-[#F4F2FF] px-3.5 py-2.5 dark:bg-slate-900/70">
                <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Siklus Evaluasi Mutu · {schoolLevel || 'Satuan Pendidikan'} {npsn ? `· NPSN ${npsn}` : ''}
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-slate-900 dark:text-white">
                  Tahun Ajaran 2026/2027
                </p>
              </div>
            </section>

            <section className="rounded-3xl border border-indigo-100/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Tindak Lanjut
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSubTab('actions')}
                  className="text-xs font-bold text-violet-700 hover:underline dark:text-violet-400 cursor-pointer"
                >
                  Lihat Rencana
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSubTab('actions')}
                  className="flex min-h-[54px] items-center gap-2.5 rounded-2xl bg-[#FFF8EB] px-3 py-2 text-left transition hover:bg-amber-100/70 dark:bg-amber-950/30 cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300">
                    <Clock className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold tabular-nums text-amber-900 dark:text-amber-200">
                      {summary.needActionCount} standar
                    </p>
                    <p className="truncate text-[10px] font-medium text-amber-800 dark:text-amber-300">
                      perlu tindak lanjut
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setSubTab('standards')}
                  className="flex min-h-[54px] items-center gap-2.5 rounded-2xl bg-[#EFFCF5] px-3 py-2 text-left transition hover:bg-emerald-100/70 dark:bg-emerald-950/30 cursor-pointer"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold tabular-nums text-emerald-900 dark:text-emerald-200">
                      {summary.compliantCount} standar
                    </p>
                    <p className="truncate text-[10px] font-medium text-emerald-800 dark:text-emerald-300">
                      terpenuhi
                    </p>
                  </div>
                </button>
              </div>
            </section>
          </div>

          {/* 3. PEMENUHAN STANDAR AKREDITASI (ALL REAL SNP) */}
          <section className="rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BarChart3 className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
                <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                  Pemenuhan Standar Akreditasi
                </h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowScoreInfo(v => !v)}
                  aria-label="Informasi perhitungan skor akreditasi"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-indigo-100 text-slate-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  <Info className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-1.5 rounded-full bg-[#F3EFFE] px-3 py-1 text-xs font-bold text-slate-800 dark:bg-violet-950/60 dark:text-slate-200">
                  <span className="text-slate-600 dark:text-slate-400">Skor Total</span>
                  <span className="font-extrabold tabular-nums text-violet-800 dark:text-violet-300">
                    {summary.avgScore.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">/ 100</span>
                </div>
              </div>
            </div>

            {showScoreInfo && (
              <p className="mb-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                Skor total dihitung dari rata-rata persentase capaian seluruh {summary.count} komponen Standar Nasional Pendidikan (SNP) yang tercatat untuk unit sekolah ini. Ketuk standar mana pun untuk melihat detail atau memperbarui evaluasi diri.
              </p>
            )}

            {sortedStandards.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 py-8 text-center text-xs text-slate-600 dark:border-slate-700 dark:text-slate-400">
                Belum ada data standar akreditasi untuk unit sekolah ini.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {sortedStandards.map((std, idx) => {
                  const pct = std.maxScore > 0 ? Math.round((std.selfScore / std.maxScore) * 100) : 0;
                  return (
                    <button
                      key={std.id}
                      type="button"
                      onClick={() => openEditor(std)}
                      className="flex w-full items-center gap-3 py-3 text-left transition hover:bg-indigo-50/40 dark:hover:bg-slate-800/40 rounded-xl px-1.5 -mx-1.5 cursor-pointer"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#F0ECFE] text-xs font-extrabold text-violet-800 dark:bg-violet-950/70 dark:text-violet-300">
                        {idx + 1}
                      </span>

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900 sm:text-sm dark:text-white">
                              {std.title}
                            </p>
                            <p className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                              <FileText className="h-3 w-3 shrink-0" />
                              <span className="tabular-nums">{std.evidenceCount} dokumen</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{std.standardCode}</span>
                              {std.status !== 'COMPLIANT' && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-semibold text-amber-700 dark:text-amber-400">
                                    {statusText(std.status)}
                                  </span>
                                </>
                              )}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-xs font-extrabold tabular-nums text-slate-900 dark:text-white">
                              {pct}%
                            </p>
                            <p className="text-[10px] font-medium tabular-nums text-slate-600 dark:text-slate-400">
                              ({std.selfScore}/{std.maxScore})
                            </p>
                          </div>
                        </div>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100/90 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full ${
                              std.status === 'COMPLIANT'
                                ? 'bg-gradient-to-r from-[#5B35D5] to-[#8762F3]'
                                : 'bg-gradient-to-r from-amber-500 to-orange-500'
                            }`}
                            style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                          />
                        </div>
                      </div>

                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: STANDAR (FILTERABLE + EDITABLE) */}
      {subTab === 'standards' && (
        <section className="space-y-3 rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Evaluasi Diri 8 Standar Nasional Pendidikan
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Ketuk standar untuk memperbarui skor evaluasi diri, jumlah bukti, dan status kepatuhan.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['ALL', `Semua (${sortedStandards.length})`],
                  ['COMPLIANT', `Terpenuhi (${summary.compliantCount})`],
                  ['PARTIAL', `Proses (${summary.partialCount})`],
                  ['DEFICIENT', `Kurang (${summary.deficientCount})`],
                ] as const
              ).map(([val, lbl]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setStatusFilter(val)}
                  className={`min-h-[36px] rounded-xl px-3 py-1 text-xs font-bold transition cursor-pointer ${
                    statusFilter === val
                      ? 'bg-violet-700 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filteredStandards.map(std => {
              const pct = std.maxScore > 0 ? Math.round((std.selfScore / std.maxScore) * 100) : 0;
              return (
                <div
                  key={std.id}
                  className="flex flex-col justify-between rounded-2xl border border-indigo-100/80 bg-[#FAFAFE] p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold text-violet-700 dark:text-violet-400">
                        {std.standardCode}
                      </span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusBadge(std.status)}`}>
                        {statusText(std.status)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      {std.title}
                    </h3>
                    <div className="mt-2.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>Bukti: <strong className="tabular-nums text-slate-900 dark:text-white">{std.evidenceCount} dokumen</strong></span>
                      <span>Skor: <strong className="tabular-nums text-violet-800 dark:text-violet-300">{std.selfScore}/{std.maxScore} ({pct}%)</strong></span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#5B35D5] to-[#8762F3]"
                        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                      />
                    </div>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <button
                      type="button"
                      onClick={() => openEditor(std)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-violet-800 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-violet-300 cursor-pointer"
                    >
                      <span>{canEdit ? 'Kelola & Nilai' : 'Lihat Detail'}</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
            {filteredStandards.length === 0 && (
              <p className="col-span-full py-6 text-center text-xs text-slate-600 dark:text-slate-400">
                Tidak ada standar pada filter status ini.
              </p>
            )}
          </div>
        </section>
      )}

      {/* TAB 3: DOKUMEN */}
      {subTab === 'documents' && (
        <section className="space-y-4 rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Repositori Dokumen Akreditasi &amp; Naskah Dinas
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                {summary.totalEvidence} bukti fisik terverifikasi pada {summary.count} standar · {documents.length} naskah dinas sekolah
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh Daftar CSV</span>
            </button>
          </div>

          {documents.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Naskah Dinas &amp; SK Pendukung Sekolah
              </h3>
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                {documents.map(doc => (
                  <div key={doc.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900 dark:text-white">{doc.title}</p>
                      <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                        <span className="font-mono">{doc.referenceNumber}</span> · {doc.category}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                      {doc.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Kelengkapan Dokumen per Standar SNP
            </h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {sortedStandards.map(std => (
                <button
                  key={std.id}
                  type="button"
                  onClick={() => openEditor(std)}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-100/80 bg-[#FAFAFE] px-3.5 py-3 text-left hover:border-violet-300 dark:border-slate-800 dark:bg-slate-900/60 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {std.standardCode} · {std.title}
                    </p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                      {std.evidenceCount} bukti terverifikasi
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-violet-100 px-2.5 py-1 text-[11px] font-bold text-violet-800 dark:bg-violet-950/70 dark:text-violet-300">
                    <Plus className="h-3 w-3" />
                    <span>Perbarui</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: EVIDENCE */}
      {subTab === 'evidence' && (
        <section className="space-y-3 rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Brankas Bukti Fisik (Evidence Vault)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Total {summary.totalEvidence} bukti fisik terverifikasi siap visitasi BAN-PDM/BAN-S/M.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {sortedStandards.map(std => (
              <div
                key={std.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-100/80 bg-[#FAFAFE] p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                    <FileCheck2 className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{std.title}</p>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                      {std.standardCode} · {std.evidenceCount} bukti · {statusText(std.status)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openEditor(std)}
                  className="shrink-0 min-h-[36px] rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-bold text-violet-800 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-violet-300 cursor-pointer"
                >
                  Catat Bukti
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 5: RENCANA AKSI */}
      {subTab === 'actions' && (
        <section className="space-y-3 rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              Rencana Aksi &amp; Tindak Lanjut Mutu
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Prioritas otomatis berdasarkan standar dengan status belum penuh atau skor di bawah 95.
            </p>
          </div>
          <div className="space-y-2.5">
            {actionItems.map(item => (
              <div
                key={item.id}
                className={`flex flex-col gap-2.5 rounded-2xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                  item.done
                    ? 'border-emerald-100 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20'
                    : 'border-amber-200/80 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-violet-800 dark:text-violet-300">
                      {item.standardCode}
                    </span>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${statusBadge(item.status)}`}>
                      {item.done ? 'Selesai Optimal' : 'Dalam Proses'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-slate-900 dark:text-white">{item.title}</p>
                  <p className="mt-0.5 text-[11px] text-slate-700 dark:text-slate-300">
                    {item.recommendation}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openEditor(item)}
                  className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1 rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-violet-800 border border-indigo-200 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-800 dark:text-violet-300 cursor-pointer"
                >
                  <span>Tindak Lanjuti</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 6: LAPORAN */}
      {subTab === 'report' && (
        <section className="space-y-4 rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Laporan Evaluasi Diri Sekolah (EDS)
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Skor Total {summary.avgScore.toLocaleString('id-ID')}/100 · {summary.statusLabel}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Unduh CSV</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-bold text-indigo-900 hover:bg-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>Cetak / PDF</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2.5 font-bold">Kode</th>
                  <th className="px-3 py-2.5 font-bold">Komponen Standar</th>
                  <th className="px-3 py-2.5 text-right font-bold">Skor</th>
                  <th className="px-3 py-2.5 text-right font-bold">Dokumen</th>
                  <th className="px-3 py-2.5 text-right font-bold">Status</th>
                </tr>
              </thead>
              <tbody>
                {sortedStandards.map(s => (
                  <tr key={s.id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className="px-3 py-2 font-mono font-bold text-violet-700 dark:text-violet-400">
                      {s.standardCode}
                    </td>
                    <td className="px-3 py-2 font-semibold text-slate-900 dark:text-white">{s.title}</td>
                    <td className="px-3 py-2 text-right font-mono font-bold tabular-nums">
                      {s.selfScore}/{s.maxScore}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">{s.evidenceCount}</td>
                    <td className="px-3 py-2 text-right font-bold">{statusText(s.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 4. BOTTOM 2-COLUMN BANNER ROW: EDUMORA AI & PANDUAN REFERENSI */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {canUseAI && (
          <button
            type="button"
            onClick={handleOpenAi}
            className="flex items-center justify-between gap-3 overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B35D5] via-[#6C42E4] to-[#8762F3] p-4 text-left text-white shadow-md transition hover:opacity-95 cursor-pointer"
          >
            <div className="flex min-w-0 items-center gap-3">
              <AiMascotMini />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  <span className="text-base font-extrabold tracking-tight">Edumora AI</span>
                </div>
                <p className="mt-0.5 text-xs leading-snug text-white/90">
                  Analisis kesiapan, rekomendasi perbaikan, dan draf dokumen.
                </p>
              </div>
            </div>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#5B35D5] shadow-xs">
              <ChevronRight className="h-5 w-5" />
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowGuideModal(true)}
          className={`flex items-center justify-between gap-3 rounded-3xl border border-indigo-100/90 bg-white p-4 text-left shadow-xs transition hover:border-violet-300 dark:border-slate-800 dark:bg-[#141c28] cursor-pointer ${
            !canUseAI ? 'md:col-span-2' : ''
          }`}
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F2EEFF] text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              <BookOpen className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                Panduan &amp; Referensi
              </p>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                Regulasi, juknis, dan contoh dokumen akreditasi.
              </p>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-slate-500" />
        </button>
      </div>

      {/* BOTTOM SHEET / MODAL: DETAIL & EDIT STANDAR AKREDITASI */}
      {selectedStandard && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detail ${selectedStandard.title}`}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <span className="font-mono text-xs font-extrabold text-violet-700 dark:text-violet-400">
                  {selectedStandard.standardCode}
                </span>
                <h3 className="mt-0.5 text-base font-extrabold text-slate-900 dark:text-white">
                  {selectedStandard.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStandard(null)}
                aria-label="Tutup dialog"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStandard} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Skor Evaluasi Diri (maks {selectedStandard.maxScore})
                  <input
                    type="number"
                    min={0}
                    max={selectedStandard.maxScore}
                    step="0.5"
                    disabled={!canEdit || saving}
                    value={editScore}
                    onChange={e => setEditScore(Number(e.target.value))}
                    className="mt-1 block min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </label>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Jumlah Bukti Dokumen
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    disabled={!canEdit || saving}
                    value={editEvidence}
                    onChange={e => setEditEvidence(Number(e.target.value))}
                    className="mt-1 block min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </label>
              </div>

              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Status Kepatuhan
                <select
                  disabled={!canEdit || saving}
                  value={editStatus}
                  onChange={e => setEditStatus(e.target.value as AccreditationStandardItem['status'])}
                  className="mt-1 block min-h-[42px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="COMPLIANT">Terpenuhi (Compliant)</option>
                  <option value="PARTIAL">Dalam Proses (Partial)</option>
                  <option value="DEFICIENT">Perlu Lengkapi (Deficient)</option>
                </select>
              </label>

              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Setiap pembaruan skor dan bukti akreditasi dicatat otomatis dalam log audit sekolah.
              </p>

              <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setSelectedStandard(null)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Tutup
                </button>
                {canEdit && (
                  <button
                    type="submit"
                    disabled={saving}
                    className="min-h-[42px] rounded-xl bg-violet-700 px-5 py-2 text-xs font-bold text-white hover:bg-violet-800 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? 'Menyimpan…' : 'Simpan Pembaruan'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PANDUAN & REFERENSI */}
      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Panduan dan Referensi Akreditasi"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="w-full max-w-lg rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-violet-700 dark:text-violet-400" />
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Panduan &amp; Referensi Akreditasi
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Tutup panduan"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {REFERENCE_GUIDES.map(g => (
                <div
                  key={g.code}
                  className="rounded-2xl border border-indigo-100/80 bg-[#FAFAFE] p-3.5 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <p className="text-[11px] font-extrabold text-violet-700 dark:text-violet-400">{g.code}</p>
                  <p className="mt-0.5 text-xs font-bold text-slate-900 dark:text-white">{g.title}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-400">{g.desc}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {canOpenKnowledge && onNavigate && (
                <button
                  type="button"
                  onClick={() => {
                    setShowGuideModal(false);
                    onNavigate('knowledge');
                  }}
                  className="min-h-[40px] rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
                >
                  Buka Pusat Pengetahuan
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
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

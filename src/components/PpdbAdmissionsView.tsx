import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  Copy,
  Download,
  FilePlus2,
  GraduationCap,
  Home,
  Hourglass,
  Link2,
  Phone,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type { TabId } from '../app/navigation.ts';

export interface PpdbApplicationItem {
  id: string;
  periodId?: string;
  registrationNumber: string;
  candidateName: string;
  candidateNisn: string;
  guardianName: string;
  guardianPhone: string;
  chosenLevel?: string;
  status: string;
  submittedAt?: string;
}

export interface PpdbPeriodItem {
  id: string;
  title: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  quota: number;
  isOpen: boolean;
}

export interface PpdbAdmissionsViewProps {
  token: string;
  schoolId: string;
  schoolName?: string;
  schoolLevel?: string;
  schoolDomain?: string;
  applications: PpdbApplicationItem[];
  classrooms: Array<{ id: string; name: string }>;
  canOpenStudents?: boolean;
  canUseAI?: boolean;
  notify: (msg: string, type?: 'success' | 'error') => void;
  onRefresh: () => void | Promise<void>;
  onNavigate?: (tab: TabId) => void;
  onOpenAI?: (context: string) => void;
}

type PpdbTab = 'beranda' | 'pendaftaran' | 'seleksi' | 'verifikasi' | 'penetapan' | 'laporan';

function statusMeta(status: string) {
  switch ((status || '').toUpperCase()) {
    case 'ENROLLED':
      return {
        label: 'Siswa Aktif',
        cls: 'bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-900',
      };
    case 'ACCEPTED':
      return {
        label: 'Diterima',
        cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200/90 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-900',
      };
    case 'VERIFIED':
      return {
        label: 'Terverifikasi',
        cls: 'bg-sky-50 text-sky-700 border border-sky-200/90 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-900',
      };
    case 'SUBMITTED':
      return {
        label: 'Belum Verifikasi',
        cls: 'bg-amber-50 text-amber-700 border border-amber-200/90 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-900',
      };
    case 'REJECTED':
      return {
        label: 'Ditolak',
        cls: 'bg-rose-50 text-rose-700 border border-rose-200/90 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-900',
      };
    default:
      return {
        label: status || 'Terdaftar',
        cls: 'bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-900',
      };
  }
}

function formatDateId(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatPct(n: number): string {
  if (!Number.isFinite(n)) return '0%';
  return `${(Math.round(n * 10) / 10).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
}

function PpdbHeroIllustration() {
  return (
    <svg
      viewBox="0 0 214 114"
      className="h-20 w-36 shrink-0 select-none sm:h-24 sm:w-44"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="ppdbRoof" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="ppdbWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EDE9FE" />
        </linearGradient>
      </defs>
      {/* Left tree */}
      <ellipse cx="26" cy="84" rx="14" ry="20" fill="#4ADE80" />
      <rect x="24" y="96" width="4" height="12" rx="2" fill="#92400E" />
      {/* School side wings */}
      <rect x="42" y="56" width="128" height="48" rx="6" fill="#E0E7FF" />
      <rect x="42" y="48" width="128" height="10" rx="4" fill="#A5B4FC" />
      {/* Center facade */}
      <rect x="76" y="34" width="60" height="70" rx="5" fill="url(#ppdbWall)" />
      <polygon points="106,12 69,38 143,38" fill="url(#ppdbRoof)" />
      {/* Flag */}
      <rect x="105" y="4" width="2.2" height="11" fill="#FDE047" />
      <polygon points="107,4 121,8 107,12" fill="#FB923C" />
      {/* Clock */}
      <circle cx="106" cy="28" r="6" fill="#FEF08A" />
      <path d="M106 25v3.5l2.5 1.5" stroke="#7C2D12" strokeWidth="1.6" strokeLinecap="round" fill="none" />
      {/* Windows */}
      <rect x="86" y="48" width="12" height="14" rx="2.5" fill="#93C5FD" />
      <rect x="114" y="48" width="12" height="14" rx="2.5" fill="#93C5FD" />
      <rect x="50" y="64" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="63" y="64" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="50" y="81" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="63" y="81" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="139" y="64" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="152" y="64" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="139" y="81" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="152" y="81" width="10" height="12" rx="2" fill="#93C5FD" />
      {/* Arch door + steps */}
      <rect x="95" y="74" width="22" height="30" rx="10" fill="#F59E0B" />
      <rect x="87" y="102" width="38" height="4" rx="2" fill="#CBD5E1" />
      <rect x="82" y="106" width="48" height="4" rx="2" fill="#E2E8F0" />
      {/* Right tree */}
      <ellipse cx="188" cy="80" rx="15" ry="22" fill="#4ADE80" />
      <rect x="186" y="96" width="4" height="12" rx="2" fill="#92400E" />
    </svg>
  );
}

function EdumoraAiBotSvg() {
  return (
    <svg viewBox="0 0 88 88" className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" aria-hidden="true">
      <defs>
        <linearGradient id="ppdbBotBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
      </defs>
      <line x1="44" y1="10" x2="44" y2="21" stroke="#E9D5FF" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="44" cy="9" r="5" fill="#FDE047" />
      <rect x="19" y="21" width="50" height="38" rx="16" fill="url(#ppdbBotBody)" />
      <rect x="26" y="28" width="36" height="24" rx="10" fill="#1E1B4B" />
      <circle cx="37" cy="39" r="3.6" fill="#38BDF8" />
      <circle cx="51" cy="39" r="3.6" fill="#38BDF8" />
      <path d="M39 45.5c2 2.4 8 2.4 10 0" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <rect x="12" y="33" width="7" height="14" rx="3.5" fill="#C4B5FD" />
      <rect x="69" y="33" width="7" height="14" rx="3.5" fill="#C4B5FD" />
      <path d="M27 62c0-4 6-6 17-6s17 2 17 6v14H27V62z" fill="url(#ppdbBotBody)" />
      <path d="M74 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FDE047" />
    </svg>
  );
}

export default function PpdbAdmissionsView({
  token,
  schoolId,
  schoolName,
  schoolLevel = 'SD',
  schoolDomain,
  applications,
  classrooms,
  canOpenStudents = true,
  canUseAI = false,
  notify,
  onRefresh,
  onNavigate,
  onOpenAI,
}: PpdbAdmissionsViewProps) {
  const [activeTab, setActiveTab] = useState<PpdbTab>('beranda');
  const [periods, setPeriods] = useState<PpdbPeriodItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [syncing, setSyncing] = useState(false);

  // Quick Online Registration Form state
  const [candidateName, setCandidateName] = useState('');
  const [candidateNisn, setCandidateNisn] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianPhone, setGuardianPhone] = useState('');
  const [chosenLevel, setChosenLevel] = useState(schoolLevel || 'SD');
  const [selectedPeriodId, setSelectedPeriodId] = useState('');
  const [submittingApp, setSubmittingApp] = useState(false);

  // Open Period Modal state
  const [showPeriodModal, setShowPeriodModal] = useState(false);
  const [periodForm, setPeriodForm] = useState({
    title: `PPDB Gelombang Baru ${new Date().getFullYear() + 1}/${new Date().getFullYear() + 2}`,
    academicYear: `${new Date().getFullYear() + 1}/${new Date().getFullYear() + 2}`,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10),
    quota: '60',
  });
  const [savingPeriod, setSavingPeriod] = useState(false);

  // QR Code Modal state
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);

  // Applicant Detail & Conversion Modal state
  const [selectedApp, setSelectedApp] = useState<PpdbApplicationItem | null>(null);
  const [enrollClassroom, setEnrollClassroom] = useState(classrooms[0]?.id || '');
  const [enrollGender, setEnrollGender] = useState<'L' | 'P'>('L');
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    let active = true;
    if (!token || !schoolId) return;
    fetch(`/api/v1/schools/${schoolId}/admissions/periods`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => (r.ok ? r.json() : null))
      .then(json => {
        if (!active || !json?.data) return;
        const rows = Array.isArray(json.data) ? (json.data as PpdbPeriodItem[]) : [];
        setPeriods(rows);
        if (rows.length > 0 && !selectedPeriodId) {
          const openPeriod = rows.find(p => p.isOpen) || rows[0];
          setSelectedPeriodId(openPeriod.id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token, schoolId]);

  useEffect(() => {
    if (!enrollClassroom && classrooms[0]?.id) {
      setEnrollClassroom(classrooms[0].id);
    }
  }, [classrooms, enrollClassroom]);

  const publicLink = useMemo(() => {
    if (schoolDomain) {
      return schoolDomain.startsWith('http') ? schoolDomain : `https://${schoolDomain}`;
    }
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/school/${schoolId}`;
    }
    return `https://ppdb.edumora.id/${schoolId}`;
  }, [schoolDomain, schoolId]);

  const openQrCode = async () => {
    setShowQrModal(true);
    try {
      const url = await QRCode.toDataURL(publicLink, {
        width: 240,
        margin: 2,
        color: { dark: '#3B1FA8', light: '#FFFFFF' },
      });
      setQrDataUrl(url);
    } catch {
      setQrDataUrl('');
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicLink);
      setCopiedLink(true);
      notify('Tautan pendaftaran PPDB disalin ke clipboard.', 'success');
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      notify('Gagal menyalin tautan pendaftaran.', 'error');
    }
  };

  const handleShareLink = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `PPDB Online ${schoolName || 'Sekolah'}`,
          text: `Daftar PPDB Online ${schoolName || 'Sekolah'} melalui tautan resmi ini:`,
          url: publicLink,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    await handleCopyLink();
  };

  const stats = useMemo(() => {
    const total = applications.length;
    const submitted = applications.filter(a => a.status === 'SUBMITTED').length;
    const verified = applications.filter(a => a.status === 'VERIFIED').length;
    const accepted = applications.filter(a => a.status === 'ACCEPTED').length;
    const enrolled = applications.filter(a => a.status === 'ENROLLED').length;
    const rejected = applications.filter(a => a.status === 'REJECTED').length;

    const diterimaTotal = accepted + enrolled;
    const terverifikasiTotal = verified + accepted + enrolled;
    const diterimaPct = total > 0 ? (diterimaTotal / total) * 100 : 0;
    const seleksiPct = total > 0 ? (verified / total) * 100 : 0;
    const belumPct = total > 0 ? (submitted / total) * 100 : 0;

    return {
      total,
      submitted,
      verified,
      accepted,
      enrolled,
      rejected,
      diterimaTotal,
      terverifikasiTotal,
      diterimaPct,
      seleksiPct,
      belumPct,
    };
  }, [applications]);

  const activePeriod = useMemo(() => {
    return periods.find(p => p.isOpen) || periods[0] || null;
  }, [periods]);

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter(a => {
      if (activeTab === 'verifikasi' && a.status !== 'SUBMITTED') return false;
      if (activeTab === 'seleksi' && a.status !== 'VERIFIED') return false;
      if (activeTab === 'penetapan' && !['ACCEPTED', 'ENROLLED'].includes(a.status)) return false;
      if (
        q &&
        !`${a.candidateName} ${a.registrationNumber} ${a.guardianName} ${a.guardianPhone} ${a.candidateNisn}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [applications, activeTab, searchQuery]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setSyncing(false), 350);
    }
  };

  const handleCreateApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !schoolId) return;
    const targetPeriod = selectedPeriodId || activePeriod?.id;
    if (!targetPeriod) {
      notify('Buka periode PPDB terlebih dahulu sebelum mendaftarkan calon siswa.', 'error');
      return;
    }
    setSubmittingApp(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/admissions/applications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          periodId: targetPeriod,
          candidateName: candidateName.trim(),
          candidateNisn: candidateNisn.trim(),
          guardianName: guardianName.trim(),
          guardianPhone: guardianPhone.trim(),
          chosenLevel,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Pendaftaran ${json.data?.candidateName || candidateName} berhasil dibuat.`, 'success');
        setCandidateName('');
        setCandidateNisn('');
        setGuardianName('');
        setGuardianPhone('');
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal membuat pendaftaran calon siswa.', 'error');
      }
    } catch {
      notify('Koneksi ke server terputus.', 'error');
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleCreatePeriod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !schoolId) return;
    setSavingPeriod(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/admissions/periods`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: periodForm.title.trim(),
          academicYear: periodForm.academicYear.trim(),
          startDate: periodForm.startDate,
          endDate: periodForm.endDate,
          quota: Number(periodForm.quota),
          isOpen: true,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Periode PPDB baru berhasil dibuka.', 'success');
        setShowPeriodModal(false);
        if (json.data) {
          setPeriods(prev => [json.data, ...prev]);
          setSelectedPeriodId(json.data.id);
        }
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal membuka periode PPDB.', 'error');
      }
    } catch {
      notify('Koneksi ke server terputus.', 'error');
    } finally {
      setSavingPeriod(false);
    }
  };

  const handleUpdateStatus = async (appId: string, status: 'VERIFIED' | 'ACCEPTED' | 'REJECTED') => {
    if (!token || !schoolId) return;
    setActionBusy(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/admissions/applications/${appId}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        const msg =
          status === 'VERIFIED'
            ? 'Berkas calon siswa berhasil diverifikasi.'
            : status === 'ACCEPTED'
            ? 'Calon siswa dinyatakan diterima.'
            : 'Status pendaftaran diperbarui menjadi ditolak.';
        notify(msg, 'success');
        if (selectedApp?.id === appId) {
          setSelectedApp({ ...selectedApp, status });
        }
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal memperbarui status pendaftaran.', 'error');
      }
    } catch {
      notify('Koneksi ke server terputus.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleEnrollStudent = async (appId: string) => {
    if (!token || !schoolId) return;
    if (!enrollClassroom || !enrollGender) {
      notify('Pilih kelas tujuan dan jenis kelamin terlebih dahulu.', 'error');
      return;
    }
    setActionBusy(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/admissions/applications/${appId}/enroll`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ classroomId: enrollClassroom, gender: enrollGender }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Calon siswa dikonversi ke buku induk siswa dengan NIS ${json.data?.student?.nis || ''}.`, 'success');
        setSelectedApp(null);
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal mengonversi calon siswa.', 'error');
      }
    } catch {
      notify('Koneksi ke server terputus.', 'error');
    } finally {
      setActionBusy(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['No. Registrasi', 'Nama Calon Siswa', 'NISN', 'Nama Wali', 'Telepon Wali', 'Jenjang', 'Status', 'Tanggal Daftar'];
    const rows = applications.map(a => [
      a.registrationNumber,
      `"${a.candidateName.replace(/"/g, '""')}"`,
      a.candidateNisn || '-',
      `"${a.guardianName.replace(/"/g, '""')}"`,
      a.guardianPhone,
      a.chosenLevel || schoolLevel,
      statusMeta(a.status).label,
      formatDateId(a.submittedAt),
    ].join(','));
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-ppdb-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Laporan PPDB CSV berhasil diunduh.', 'success');
  };

  const donutRadius = 42;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const donutOffset = donutCircumference * (1 - Math.min(100, Math.max(0, stats.diterimaPct)) / 100);

  const aiContextPayload = `Analisis PPDB & Admisi ${schoolName || 'Sekolah'}: Total ${stats.total} pendaftar (${stats.diterimaTotal} diterima/aktif, ${stats.verified} terverifikasi menunggu seleksi, ${stats.submitted} belum verifikasi, ${stats.rejected} ditolak). Kuota periode aktif: ${activePeriod ? `${activePeriod.quota} kursi (${activePeriod.title})` : 'belum dibuka'}. Berikan analisis minat pendaftar, strategi konversi daftar ulang, dan optimasi alur verifikasi PPDB.`;

  return (
    <div className="mx-auto max-w-5xl space-y-3.5 pb-6">
      {/* 1. PURPLE GRADIENT HERO BANNER */}
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#532ED2] via-[#673DE6] to-[#7B52F4] px-4 py-4 text-white shadow-[0_14px_30px_-14px_rgba(91,53,213,0.55)] sm:px-6 sm:py-5">
        <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 left-1/3 h-28 w-28 rounded-full bg-fuchsia-300/15 blur-2xl" />
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 shadow-inner sm:flex">
              <GraduationCap className="h-6 w-6 text-white" />
            </span>
            <div className="min-w-0">
              <div className="mb-1 flex items-center gap-2 sm:hidden">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                  <GraduationCap className="h-4 w-4 text-white" />
                </span>
                <span className="truncate text-[11px] font-semibold text-white/90">
                  {schoolName || 'Unit Sekolah'}
                </span>
              </div>
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                PPDB &amp; Admisi Siswa Baru
              </h1>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-white/90 sm:text-sm">
                Kelola pendaftaran, seleksi, verifikasi, hingga penetapan siswa baru secara online.
              </p>
            </div>
          </div>
          <PpdbHeroIllustration />
        </div>
      </section>

      {/* 3. 6-TAB PPDB WORKFLOW STRIP */}
      <nav
        aria-label="Navigasi PPDB"
        className="flex gap-2 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-6 sm:overflow-visible"
      >
        {(
          [
            { id: 'beranda', label: 'Beranda', icon: Home },
            { id: 'pendaftaran', label: 'Pendaftaran', icon: FilePlus2 },
            { id: 'verifikasi', label: 'Verifikasi', icon: ShieldCheck },
            { id: 'seleksi', label: 'Seleksi', icon: ClipboardCheck },
            { id: 'penetapan', label: 'Penetapan', icon: Users },
            { id: 'laporan', label: 'Laporan', icon: BarChart3 },
          ] as const
        ).map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[54px] min-w-[82px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl px-3 py-2 text-[11px] font-bold transition cursor-pointer sm:min-w-0 sm:shrink ${
                active
                  ? 'bg-gradient-to-r from-[#5B35D5] to-[#7448EE] text-white shadow-sm'
                  : 'border border-indigo-100/90 bg-white text-slate-800 hover:bg-indigo-50/70 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 4. TWO-COLUMN EXECUTIVE SUMMARY: RINGKASAN PPDB + PROGRESS PENERIMAAN */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Left: Ringkasan PPDB */}
        <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Ringkasan PPDB
              </h2>
            </div>
            <button
              type="button"
              onClick={handleSync}
              aria-label="Sinkronisasi data PPDB"
              className="inline-flex min-h-[30px] items-center gap-1 rounded-xl border border-indigo-100 bg-indigo-50/50 px-2.5 py-1 text-[11px] font-bold text-violet-800 hover:bg-indigo-100/70 dark:border-slate-700 dark:bg-slate-800 dark:text-violet-300 cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${syncing ? 'animate-spin' : ''}`} />
              <span>Sinkron</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('beranda')}
              className="flex items-center gap-2.5 rounded-2xl bg-[#F5F3FF] p-3 text-left dark:bg-slate-900/70 cursor-pointer"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                <Users className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {stats.total}
                </p>
                <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Pendaftar
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('seleksi')}
              className="flex items-center gap-2.5 rounded-2xl bg-[#EFFCF5] p-3 text-left dark:bg-slate-900/70 cursor-pointer"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                <CheckCircle2 className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {stats.terverifikasiTotal}
                </p>
                <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Terverifikasi
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('penetapan')}
              className="flex items-center gap-2.5 rounded-2xl bg-[#FFF8EB] p-3 text-left dark:bg-slate-900/70 cursor-pointer"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
                <UserCheck className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {stats.diterimaTotal}
                </p>
                <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Diterima
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('verifikasi')}
              className="flex items-center gap-2.5 rounded-2xl bg-[#FFF5EB] p-3 text-left dark:bg-slate-900/70 cursor-pointer"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300">
                <Hourglass className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {stats.submitted}
                </p>
                <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                  Belum Verifikasi
                </p>
              </div>
            </button>
          </div>
        </section>

        {/* Right: Progress Penerimaan */}
        <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Progress Penerimaan
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
              <svg viewBox="0 0 112 112" className="h-full w-full -rotate-90" aria-hidden="true">
                <defs>
                  <linearGradient id="ppdbDonutGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#5B35D5" />
                    <stop offset="100%" stopColor="#8B5CF6" />
                  </linearGradient>
                </defs>
                <circle
                  cx="56"
                  cy="56"
                  r={donutRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="13"
                  className="text-indigo-100 dark:text-slate-800"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={donutRadius}
                  fill="none"
                  stroke="url(#ppdbDonutGrad)"
                  strokeWidth="13"
                  strokeLinecap="round"
                  strokeDasharray={donutCircumference}
                  strokeDashoffset={donutOffset}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {formatPct(stats.diterimaPct)}
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-violet-600" />
                  Diterima
                </span>
                <span className="font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {stats.diterimaTotal} ({formatPct(stats.diterimaPct)})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-sky-400" />
                  Proses Seleksi
                </span>
                <span className="font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {stats.verified} ({formatPct(stats.seleksiPct)})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-300">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-200 dark:bg-slate-600" />
                  Belum Verifikasi
                </span>
                <span className="font-extrabold tabular-nums text-slate-900 dark:text-white">
                  {stats.submitted} ({formatPct(stats.belumPct)})
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* 5. FORMULIR PENDAFTARAN ONLINE + TAUTAN & JADWAL PPDB (ON BERANDA & PENDAFTARAN) */}
      {(activeTab === 'beranda' || activeTab === 'pendaftaran') && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {/* Left: Formulir Pendaftaran Online */}
          <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div className="flex items-start gap-2">
                <FilePlus2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-violet-700 dark:text-violet-400" />
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Formulir Pendaftaran Online
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Input cepat pendaftaran calon siswa baru langsung ke jalur seleksi.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleCreateApplication} className="space-y-2.5">
              <div>
                <label htmlFor="ppdb-candidate-name" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Nama Lengkap Calon Siswa *
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="ppdb-candidate-name"
                    type="text"
                    required
                    placeholder="Masukkan nama lengkap"
                    value={candidateName}
                    onChange={e => setCandidateName(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50/70 pl-9 pr-3 text-xs font-medium text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label htmlFor="ppdb-guardian-name" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Nama Orang Tua / Wali *
                  </label>
                  <input
                    id="ppdb-guardian-name"
                    type="text"
                    required
                    placeholder="Nama wali murid"
                    value={guardianName}
                    onChange={e => setGuardianName(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50/70 px-3 text-xs font-medium text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="ppdb-guardian-phone" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Kontak Wali *
                  </label>
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      id="ppdb-guardian-phone"
                      type="tel"
                      required
                      placeholder="0812xxxxxxxx"
                      value={guardianPhone}
                      onChange={e => setGuardianPhone(e.target.value)}
                      className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50/70 pl-8 pr-3 text-xs font-medium text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="ppdb-nisn" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    NISN (Opsional)
                  </label>
                  <input
                    id="ppdb-nisn"
                    type="text"
                    placeholder="10 digit NISN"
                    value={candidateNisn}
                    onChange={e => setCandidateNisn(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50/70 px-3 text-xs font-medium tabular-nums text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="ppdb-level" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Tingkat / Jenjang Tujuan
                  </label>
                  <select
                    id="ppdb-level"
                    value={chosenLevel}
                    onChange={e => setChosenLevel(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50/70 px-3 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="TK">TK / PAUD</option>
                    <option value="SD">SD · Kelas 1</option>
                    <option value="SMP">SMP · Kelas 7</option>
                    <option value="SMA">SMA · Kelas 10</option>
                    <option value="SMK">SMK · Kelas 10</option>
                  </select>
                </div>
              </div>

              {periods.length > 0 && (
                <div>
                  <label htmlFor="ppdb-period-select" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Periode PPDB
                  </label>
                  <select
                    id="ppdb-period-select"
                    value={selectedPeriodId || activePeriod?.id || ''}
                    onChange={e => setSelectedPeriodId(e.target.value)}
                    className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50/70 px-3 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    {periods.map(p => (
                      <option key={p.id} value={p.id}>
                        {p.title} (Kuota {p.quota})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={submittingApp}
                className="mt-1 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#532ED2] to-[#7448EE] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-4 w-4" />
                <span>{submittingApp ? 'Menyimpan…' : 'Buat Pendaftaran'}</span>
              </button>
            </form>
          </section>

          {/* Right Column: Tautan Pendaftaran + Jadwal PPDB */}
          <div className="space-y-3">
            {/* Tautan Pendaftaran */}
            <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-2.5 flex items-start gap-2">
                <Link2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-violet-700 dark:text-violet-400" />
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Tautan Pendaftaran
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Bagikan tautan pendaftaran kepada orang tua.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-indigo-100 bg-[#F7F6FF] px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
                <span className="min-w-0 flex-1 truncate text-xs font-bold text-slate-800 dark:text-slate-200">
                  {publicLink}
                </span>
                <button
                  type="button"
                  aria-label="Salin tautan pendaftaran"
                  onClick={handleCopyLink}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-violet-700 shadow-xs hover:bg-violet-50 dark:bg-slate-800 dark:text-violet-300 cursor-pointer"
                >
                  {copiedLink ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>

              <div className="mt-2.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleShareLink}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-indigo-50/70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5 text-violet-700 dark:text-violet-400" />
                  <span>Bagikan</span>
                </button>
                <button
                  type="button"
                  onClick={openQrCode}
                  className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-indigo-50/70 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  <QrCode className="h-3.5 w-3.5 text-violet-700 dark:text-violet-400" />
                  <span>Kode QR</span>
                </button>
              </div>
            </section>

            {/* Jadwal PPDB */}
            <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Jadwal PPDB
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowPeriodModal(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:underline dark:text-violet-400 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Buka Periode</span>
                </button>
              </div>

              <ol className="relative space-y-2.5 border-l-2 border-indigo-100 pl-4 dark:border-slate-800">
                <li className="relative flex items-center justify-between gap-2 text-xs">
                  <span className="absolute -left-[21px] flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">Pendaftaran Dibuka</span>
                  <span className="shrink-0 tabular-nums text-[11px] font-semibold text-slate-500">
                    {activePeriod ? formatDateId(activePeriod.startDate) : '1 Nov 2026'}
                  </span>
                </li>
                <li className="relative flex items-center justify-between gap-2 text-xs">
                  <span className="absolute -left-[21px] h-3.5 w-3.5 rounded-full border-2 border-violet-600 bg-violet-100 dark:bg-violet-950" />
                  <span className="font-bold text-slate-900 dark:text-white">Seleksi &amp; Verifikasi</span>
                  <span className="shrink-0 tabular-nums text-[11px] font-semibold text-slate-500">
                    {stats.submitted + stats.verified} Berkas Aktif
                  </span>
                </li>
                <li className="relative flex items-center justify-between gap-2 text-xs">
                  <span className="absolute -left-[21px] h-3.5 w-3.5 rounded-full bg-indigo-200 dark:bg-slate-700" />
                  <span className="font-bold text-slate-900 dark:text-white">Penutupan &amp; Penetapan</span>
                  <span className="shrink-0 tabular-nums text-[11px] font-semibold text-slate-500">
                    {activePeriod ? formatDateId(activePeriod.endDate) : '30 Des 2026'}
                  </span>
                </li>
                <li className="relative flex items-center justify-between gap-2 text-xs">
                  <span className="absolute -left-[21px] h-3.5 w-3.5 rounded-full bg-indigo-200 dark:bg-slate-700" />
                  <span className="font-bold text-slate-900 dark:text-white">Kuota Penerimaan</span>
                  <span className="shrink-0 tabular-nums text-[11px] font-bold text-violet-700 dark:text-violet-400">
                    {activePeriod ? `${activePeriod.quota} Kursi` : '120 Kursi'}
                  </span>
                </li>
              </ol>
            </section>
          </div>
        </div>
      )}

      {/* 6. DAFTAR PENDAFTAR / QUEUE / LAPORAN */}
      {activeTab === 'laporan' ? (
        <section className="space-y-3 rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                Laporan Rekapitulasi PPDB
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ekspor daftar pendaftar, status verifikasi, dan penetapan siswa baru dalam format CSV.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Unduh Laporan CSV</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-indigo-100 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-indigo-50/70 text-[11px] font-bold text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2.5">Calon Siswa</th>
                  <th className="px-3 py-2.5">No. Reg</th>
                  <th className="px-3 py-2.5">Wali</th>
                  <th className="px-3 py-2.5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-50 dark:divide-slate-800">
                {applications.map(a => {
                  const st = statusMeta(a.status);
                  return (
                    <tr key={a.id} className="hover:bg-indigo-50/30 dark:hover:bg-slate-800/30">
                      <td className="px-3 py-2.5 font-bold text-slate-900 dark:text-white">{a.candidateName}</td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500">{a.registrationNumber}</td>
                      <td className="px-3 py-2.5 text-slate-600 dark:text-slate-300">{a.guardianName}</td>
                      <td className="px-3 py-2.5 text-right">
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
              <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                {activeTab === 'verifikasi'
                  ? 'Antrean Verifikasi Berkas'
                  : activeTab === 'seleksi'
                  ? 'Tahap Seleksi & Penerimaan'
                  : activeTab === 'penetapan'
                  ? 'Penetapan & Konversi Buku Induk'
                  : 'Daftar Pendaftar Terbaru'}
              </h2>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-bold tabular-nums text-violet-800 dark:bg-violet-950/60 dark:text-violet-300">
                {filteredApplications.length}
              </span>
            </div>

            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Cari calon siswa"
                placeholder="Cari nama, no. reg, atau wali..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="min-h-[38px] w-full rounded-xl border border-indigo-100 bg-slate-50/70 pl-9 pr-3 text-xs font-medium text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          {filteredApplications.length === 0 ? (
            <div className="rounded-xl border border-dashed border-indigo-200 bg-indigo-50/30 p-6 text-center dark:border-slate-700 dark:bg-slate-900/40">
              <p className="text-xs font-semibold text-slate-500">
                Tidak ada pendaftar pada tahap atau pencarian ini.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-indigo-50 dark:divide-slate-800">
              {filteredApplications.map(app => {
                const st = statusMeta(app.status);
                return (
                  <button
                    key={app.id}
                    type="button"
                    data-record-id={app.id}
                    onClick={() => setSelectedApp(app)}
                    className="flex w-full flex-col gap-2 py-3 text-left transition hover:bg-indigo-50/40 sm:flex-row sm:items-center sm:justify-between sm:gap-3 dark:hover:bg-slate-800/40 rounded-xl px-1 -mx-1 cursor-pointer"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                        <User className="h-4.5 w-4.5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-extrabold text-slate-900 sm:text-sm dark:text-white">
                          {app.candidateName}
                        </p>
                        <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                          {app.registrationNumber} · Wali: {app.guardianName}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pl-12 sm:shrink-0 sm:pl-0">
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {app.chosenLevel || schoolLevel}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${st.cls}`}>
                        {st.label}
                      </span>
                      <span className="hidden text-[11px] font-semibold tabular-nums text-slate-500 sm:inline">
                        {formatDateId(app.submittedAt)}
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 7. BOTTOM PURPLE EDUMORA AI CTA BANNER */}
      {canUseAI && onOpenAI && (
        <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#532ED2] via-[#6B3EE8] to-[#865AF7] px-4 py-4 text-white shadow-[0_12px_28px_-12px_rgba(91,53,213,0.55)] sm:px-6">
          <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/15 blur-2xl" />
          <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <EdumoraAiBotSvg />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-base font-extrabold tracking-tight sm:text-lg">
                    Edumora AI
                  </h2>
                  <Sparkles className="h-4 w-4 text-amber-300" />
                </div>
                <p className="mt-0.5 max-w-md text-xs leading-relaxed text-white/90">
                  Analisis minat, rekomendasi seleksi, dan optimasi proses penerimaan siswa baru.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenAI(aiContextPayload)}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-extrabold text-[#4E2BC9] shadow-sm transition hover:bg-indigo-50 cursor-pointer"
            >
              <span>Coba Sekarang</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* MODAL: DETAIL PENDAFTAR & TINDAKAN SELEKSI / KONVERSI */}
      {selectedApp && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detail calon siswa PPDB"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-start justify-between gap-3 border-b border-indigo-50 pb-3 dark:border-slate-800">
              <div className="min-w-0">
                <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${statusMeta(selectedApp.status).cls}`}>
                  {statusMeta(selectedApp.status).label}
                </span>
                <h3 className="mt-1 text-base font-extrabold text-slate-900 dark:text-white">
                  {selectedApp.candidateName}
                </h3>
                <p className="text-xs font-mono text-slate-500">{selectedApp.registrationNumber}</p>
              </div>
              <button
                type="button"
                aria-label="Tutup detail pendaftar"
                onClick={() => setSelectedApp(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3.5 space-y-3">
              <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-[#F5F3FF] p-3 text-xs dark:bg-slate-900">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">NISN</p>
                  <p className="font-extrabold tabular-nums text-slate-900 dark:text-white">
                    {selectedApp.candidateNisn || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Jenjang</p>
                  <p className="font-extrabold text-slate-900 dark:text-white">
                    {selectedApp.chosenLevel || schoolLevel}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Nama Wali</p>
                  <p className="font-extrabold text-slate-900 dark:text-white">
                    {selectedApp.guardianName}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Kontak Wali</p>
                  <p className="font-extrabold tabular-nums text-slate-900 dark:text-white">
                    {selectedApp.guardianPhone}
                  </p>
                </div>
              </div>

              {selectedApp.status === 'ACCEPTED' && (
                <div className="space-y-2.5 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
                  <p className="text-xs font-extrabold text-emerald-900 dark:text-emerald-300">
                    Konversi ke Buku Induk Siswa
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label htmlFor="enroll-class" className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Kelas Tujuan
                      </label>
                      <select
                        id="enroll-class"
                        value={enrollClassroom}
                        onChange={e => setEnrollClassroom(e.target.value)}
                        className="min-h-[38px] w-full rounded-xl border border-emerald-200 bg-white px-2.5 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      >
                        {classrooms.map(c => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="enroll-gender" className="mb-1 block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Jenis Kelamin
                      </label>
                      <select
                        id="enroll-gender"
                        value={enrollGender}
                        onChange={e => setEnrollGender(e.target.value as 'L' | 'P')}
                        className="min-h-[38px] w-full rounded-xl border border-emerald-200 bg-white px-2.5 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      >
                        <option value="L">Laki-laki</option>
                        <option value="P">Perempuan</option>
                      </select>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleEnrollStudent(selectedApp.id)}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                  >
                    <UserCheck className="h-4 w-4" />
                    <span>{actionBusy ? 'Memproses…' : 'Konversi ke Buku Induk Siswa'}</span>
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {selectedApp.status === 'SUBMITTED' && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleUpdateStatus(selectedApp.id, 'VERIFIED')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-4 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-60 cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    <span>Verifikasi Berkas</span>
                  </button>
                )}
                {selectedApp.status === 'VERIFIED' && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleUpdateStatus(selectedApp.id, 'ACCEPTED')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Terima Calon Siswa</span>
                  </button>
                )}
                {['SUBMITTED', 'VERIFIED', 'ACCEPTED'].includes(selectedApp.status) && (
                  <button
                    type="button"
                    disabled={actionBusy}
                    onClick={() => handleUpdateStatus(selectedApp.id, 'REJECTED')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-60 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300 cursor-pointer"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Tolak</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BUKA PERIODE PPDB BARU */}
      {showPeriodModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Buka periode PPDB baru"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Buka Periode PPDB Baru
              </h3>
              <button
                type="button"
                aria-label="Tutup form periode PPDB"
                onClick={() => setShowPeriodModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePeriod} className="mt-4 space-y-3">
              <div>
                <label htmlFor="period-title" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Nama Periode
                </label>
                <input
                  id="period-title"
                  type="text"
                  required
                  value={periodForm.title}
                  onChange={e => setPeriodForm(prev => ({ ...prev, title: e.target.value }))}
                  className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="period-year" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Tahun Ajaran
                  </label>
                  <input
                    id="period-year"
                    type="text"
                    required
                    value={periodForm.academicYear}
                    onChange={e => setPeriodForm(prev => ({ ...prev, academicYear: e.target.value }))}
                    className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="period-quota" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Kuota Kursi
                  </label>
                  <input
                    id="period-quota"
                    type="number"
                    min={1}
                    required
                    value={periodForm.quota}
                    onChange={e => setPeriodForm(prev => ({ ...prev, quota: e.target.value }))}
                    className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-bold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="period-start" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Tanggal Mulai
                  </label>
                  <input
                    id="period-start"
                    type="date"
                    required
                    value={periodForm.startDate}
                    onChange={e => setPeriodForm(prev => ({ ...prev, startDate: e.target.value }))}
                    className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-semibold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="period-end" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Tanggal Selesai
                  </label>
                  <input
                    id="period-end"
                    type="date"
                    required
                    value={periodForm.endDate}
                    onChange={e => setPeriodForm(prev => ({ ...prev, endDate: e.target.value }))}
                    className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-semibold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPeriodModal(false)}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingPeriod}
                  className="min-h-[40px] rounded-xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-4 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {savingPeriod ? 'Menyimpan…' : 'Buka Pendaftaran'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: KODE QR PENDAFTARAN PPDB */}
      {showQrModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Kode QR pendaftaran PPDB"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-xs rounded-3xl border border-indigo-100 bg-white p-5 text-center shadow-2xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between pb-2">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Kode QR PPDB Online
              </h3>
              <button
                type="button"
                aria-label="Tutup kode QR"
                onClick={() => setShowQrModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pindai untuk membuka formulir pendaftaran resmi {schoolName || 'sekolah'}.
            </p>
            <div className="my-4 flex justify-center">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Kode QR pendaftaran ${schoolName || 'PPDB'}`}
                  className="h-48 w-48 rounded-2xl border border-indigo-100 p-2"
                />
              ) : (
                <div className="flex h-48 w-48 items-center justify-center rounded-2xl bg-indigo-50 text-xs font-semibold text-slate-500">
                  Membuat QR…
                </div>
              )}
            </div>
            <p className="mb-3 truncate text-[11px] font-semibold text-violet-700 dark:text-violet-400">
              {publicLink}
            </p>
            {qrDataUrl && (
              <a
                href={qrDataUrl}
                download={`qr-ppdb-${schoolId}.png`}
                className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-4 py-2 text-xs font-bold text-white shadow-sm"
              >
                <Download className="h-4 w-4" />
                <span>Unduh Gambar QR</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

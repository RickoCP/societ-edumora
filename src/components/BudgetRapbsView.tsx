import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Coins,
  Download,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Home,
  Layers,
  PieChart,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Settings,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { TabId } from '../app/navigation.ts';

export interface BudgetPlanItem {
  id: string;
  tenantId?: string;
  schoolId?: string;
  fiscalYear: string;
  programName: string;
  category: 'SARPRAS' | 'KURIKULUM' | 'SDM' | 'OPERASIONAL' | string;
  plannedAmount: number;
  spentAmount: number;
}

export interface BudgetRapbsViewProps {
  token: string;
  schoolId: string;
  schoolName?: string;
  userRole: string;
  budgetPlans: BudgetPlanItem[];
  canOpenFinance?: boolean;
  canUseAI?: boolean;
  notify: (msg: string, type?: 'success' | 'error') => void;
  onRefresh: () => void | Promise<void>;
  onNavigate?: (tab: TabId) => void;
  onOpenAI?: (context: string) => void;
}

type RapbsTab = 'beranda' | 'rencana' | 'realisasi' | 'evaluasi' | 'laporan';
type FundingKey = 'ALL' | 'BOS' | 'YAYASAN' | 'LAINNYA';

function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString('id-ID')}`;
}

function formatPct(value: number): string {
  if (!Number.isFinite(value)) return '0%';
  const rounded = Math.round(value * 10) / 10;
  return `${rounded.toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
}

function categoryToFunding(category: string): Exclude<FundingKey, 'ALL'> {
  if (category === 'SARPRAS') return 'YAYASAN';
  if (category === 'SDM') return 'LAINNYA';
  return 'BOS';
}

function categoryLabel(category: string): string {
  switch (category) {
    case 'SARPRAS':
      return 'Sarana & Prasarana';
    case 'KURIKULUM':
      return 'Kurikulum & Literasi';
    case 'SDM':
      return 'Pengembangan SDM';
    case 'OPERASIONAL':
      return 'Operasional & Kesiswaan';
    default:
      return category || 'Umum';
  }
}

function programIconMeta(name: string, category: string) {
  const lower = name.toLowerCase();
  if (lower.includes('robot') || lower.includes('ai') || lower.includes('komputer') || lower.includes('lab')) {
    return {
      icon: Bot,
      tone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
    };
  }
  if (lower.includes('pelatihan') || lower.includes('guru') || category === 'SDM') {
    return {
      icon: GraduationCap,
      tone: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
    };
  }
  if (lower.includes('buku') || lower.includes('perpustakaan') || lower.includes('literasi') || category === 'KURIKULUM') {
    return {
      icon: BookOpen,
      tone: 'bg-rose-100 text-rose-600 dark:bg-rose-950/70 dark:text-rose-300',
    };
  }
  if (lower.includes('beasiswa') || lower.includes('seragam') || lower.includes('prestasi')) {
    return {
      icon: Trophy,
      tone: 'bg-amber-100 text-amber-600 dark:bg-amber-950/70 dark:text-amber-300',
    };
  }
  return {
    icon: Settings,
    tone: 'bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300',
  };
}

function programStatusMeta(pct: number) {
  if (pct >= 100) {
    return {
      label: 'Terealisasi',
      cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300',
    };
  }
  if (pct >= 50) {
    return {
      label: 'Berjalan',
      cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900',
    };
  }
  return {
    label: 'Dalam Proses',
    cls: 'bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900',
  };
}

function RapbsHeroIllustration() {
  return (
    <svg
      viewBox="0 0 210 116"
      className="h-20 w-36 shrink-0 select-none sm:h-24 sm:w-44"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="rapbsClip" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EDE9FE" />
        </linearGradient>
        <linearGradient id="rapbsCoin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="rapbsRoof" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#5B21B6" />
        </linearGradient>
      </defs>
      {/* Left foliage */}
      <ellipse cx="22" cy="94" rx="14" ry="18" fill="#4ADE80" opacity="0.88" />
      <ellipse cx="32" cy="98" rx="10" ry="13" fill="#22C55E" opacity="0.95" />
      {/* Clipboard */}
      <rect x="34" y="16" width="60" height="86" rx="11" fill="#C4B5FD" opacity="0.45" />
      <rect x="31" y="12" width="60" height="86" rx="11" fill="url(#rapbsClip)" />
      <rect x="49" y="6" width="24" height="12" rx="6" fill="#A78BFA" />
      <circle cx="61" cy="12" r="2.6" fill="#FFFFFF" />
      {/* Checkmarks + lines */}
      <path d="M41 37l4 4 8-8" stroke="#16A34A" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="57" y="34" width="24" height="5" rx="2.5" fill="#C4B5FD" />
      <path d="M41 55l4 4 8-8" stroke="#16A34A" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="57" y="52" width="24" height="5" rx="2.5" fill="#C4B5FD" />
      <path d="M41 73l4 4 8-8" stroke="#16A34A" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="57" y="70" width="20" height="5" rx="2.5" fill="#C4B5FD" />
      {/* School building */}
      <rect x="112" y="52" width="76" height="50" rx="6" fill="#E0E7FF" />
      <rect x="132" y="42" width="36" height="60" rx="5" fill="#F5F3FF" />
      <polygon points="150,20 124,44 176,44" fill="url(#rapbsRoof)" />
      <polygon points="150,18 150,8 162,13 150,17" fill="#FB923C" />
      <rect x="148.5" y="10" width="2.2" height="11" fill="#FDE047" />
      <circle cx="150" cy="36" r="5" fill="#FEF08A" />
      <rect x="143" y="76" width="14" height="26" rx="7" fill="#F59E0B" />
      <rect x="118" y="64" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="118" y="81" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="172" y="64" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="172" y="81" width="10" height="12" rx="2" fill="#93C5FD" />
      {/* Right tree */}
      <ellipse cx="192" cy="84" rx="12" ry="18" fill="#4ADE80" />
      <rect x="190" y="96" width="4" height="8" rx="2" fill="#92400E" />
      {/* Gold coin stack */}
      <ellipse cx="96" cy="95" rx="14" ry="5" fill="#D97706" />
      <rect x="82" y="87" width="28" height="8" fill="url(#rapbsCoin)" />
      <ellipse cx="96" cy="87" rx="14" ry="5" fill="#FEF08A" />
      <rect x="82" y="78" width="28" height="8" fill="url(#rapbsCoin)" />
      <ellipse cx="96" cy="78" rx="14" ry="5" fill="#FEF08A" />
      <rect x="82" y="69" width="28" height="8" fill="url(#rapbsCoin)" />
      <ellipse cx="96" cy="69" rx="14" ry="5" fill="#FEF08A" />
      <ellipse cx="77" cy="96" rx="11" ry="4.5" fill="#D97706" />
      <rect x="66" y="89" width="22" height="7" fill="url(#rapbsCoin)" />
      <ellipse cx="77" cy="89" rx="11" ry="4.5" fill="#FEF08A" />
    </svg>
  );
}

function EdumoraAiBotSvg() {
  return (
    <svg viewBox="0 0 88 88" className="h-16 w-16 shrink-0 sm:h-20 sm:w-20" aria-hidden="true">
      <defs>
        <linearGradient id="rapbsBotBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
      </defs>
      <line x1="44" y1="10" x2="44" y2="21" stroke="#E9D5FF" strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="44" cy="9" r="5" fill="#FDE047" />
      <rect x="19" y="21" width="50" height="38" rx="16" fill="url(#rapbsBotBody)" />
      <rect x="26" y="28" width="36" height="24" rx="10" fill="#1E1B4B" />
      <circle cx="37" cy="39" r="3.6" fill="#38BDF8" />
      <circle cx="51" cy="39" r="3.6" fill="#38BDF8" />
      <path d="M39 45.5c2 2.4 8 2.4 10 0" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <rect x="12" y="33" width="7" height="14" rx="3.5" fill="#C4B5FD" />
      <rect x="69" y="33" width="7" height="14" rx="3.5" fill="#C4B5FD" />
      <path d="M27 62c0-4 6-6 17-6s17 2 17 6v14H27V62z" fill="url(#rapbsBotBody)" />
      <path d="M74 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#FDE047" />
    </svg>
  );
}

export default function BudgetRapbsView({
  token,
  schoolId,
  schoolName,
  userRole,
  budgetPlans,
  canOpenFinance = true,
  canUseAI = false,
  notify,
  onRefresh,
  onNavigate,
  onOpenAI,
}: BudgetRapbsViewProps) {
  const [activeTab, setActiveTab] = useState<RapbsTab>('beranda');
  const [selectedYear, setSelectedYear] = useState<string>('2026/2027');
  const [fundingFilter, setFundingFilter] = useState<FundingKey>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [syncing, setSyncing] = useState(false);

  const [selectedPlan, setSelectedPlan] = useState<BudgetPlanItem | null>(null);
  const [editSpent, setEditSpent] = useState('');
  const [editPlanned, setEditPlanned] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    programName: '',
    category: 'OPERASIONAL' as 'SARPRAS' | 'KURIKULUM' | 'SDM' | 'OPERASIONAL',
    fiscalYear: '2026/2027',
    plannedAmount: '',
    spentAmount: '0',
  });
  const [savingAdd, setSavingAdd] = useState(false);

  const canManage = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'FINANCE_OFFICER'].includes(userRole);

  const fiscalYears = useMemo(() => {
    const set = new Set<string>(['2026/2027']);
    for (const b of budgetPlans) {
      if (b.fiscalYear) set.add(b.fiscalYear);
    }
    return Array.from(set).sort().reverse();
  }, [budgetPlans]);

  const yearScopedPlans = useMemo(() => {
    if (selectedYear === 'ALL') return budgetPlans;
    return budgetPlans.filter(b => b.fiscalYear === selectedYear);
  }, [budgetPlans, selectedYear]);

  const summary = useMemo(() => {
    const totalPlanned = yearScopedPlans.reduce((sum, b) => sum + (Number(b.plannedAmount) || 0), 0);
    const totalSpent = yearScopedPlans.reduce((sum, b) => sum + (Number(b.spentAmount) || 0), 0);
    const totalRemaining = Math.max(0, totalPlanned - totalSpent);
    const pct = totalPlanned > 0 ? (totalSpent / totalPlanned) * 100 : 0;
    const remPct = totalPlanned > 0 ? Math.max(0, 100 - pct) : 0;

    const byFunding: Record<Exclude<FundingKey, 'ALL'>, { amount: number; spent: number; count: number }> = {
      BOS: { amount: 0, spent: 0, count: 0 },
      YAYASAN: { amount: 0, spent: 0, count: 0 },
      LAINNYA: { amount: 0, spent: 0, count: 0 },
    };

    for (const b of yearScopedPlans) {
      const f = categoryToFunding(b.category);
      byFunding[f].amount += Number(b.plannedAmount) || 0;
      byFunding[f].spent += Number(b.spentAmount) || 0;
      byFunding[f].count += 1;
    }

    const fundingSources = [
      {
        key: 'BOS' as const,
        name: 'BOS',
        subtitle: 'Kurikulum & Operasional',
        amount: byFunding.BOS.amount,
        spent: byFunding.BOS.spent,
        count: byFunding.BOS.count,
        pct: totalPlanned > 0 ? (byFunding.BOS.amount / totalPlanned) * 100 : 0,
        icon: Coins,
        iconTone: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
      },
      {
        key: 'YAYASAN' as const,
        name: 'Yayasan',
        subtitle: 'Sarpras & Fasilitas',
        amount: byFunding.YAYASAN.amount,
        spent: byFunding.YAYASAN.spent,
        count: byFunding.YAYASAN.count,
        pct: totalPlanned > 0 ? (byFunding.YAYASAN.amount / totalPlanned) * 100 : 0,
        icon: Users,
        iconTone: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
      },
      {
        key: 'LAINNYA' as const,
        name: 'Lainnya',
        subtitle: 'Pengembangan SDM',
        amount: byFunding.LAINNYA.amount,
        spent: byFunding.LAINNYA.spent,
        count: byFunding.LAINNYA.count,
        pct: totalPlanned > 0 ? (byFunding.LAINNYA.amount / totalPlanned) * 100 : 0,
        icon: Layers,
        iconTone: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/70 dark:text-yellow-300',
      },
    ];

    const byCategory = (['SARPRAS', 'KURIKULUM', 'SDM', 'OPERASIONAL'] as const).map(cat => {
      const items = yearScopedPlans.filter(b => b.category === cat);
      const planned = items.reduce((s, b) => s + (Number(b.plannedAmount) || 0), 0);
      const spent = items.reduce((s, b) => s + (Number(b.spentAmount) || 0), 0);
      return {
        category: cat,
        label: categoryLabel(cat),
        count: items.length,
        planned,
        spent,
        remaining: Math.max(0, planned - spent),
        pct: planned > 0 ? (spent / planned) * 100 : 0,
      };
    });

    return {
      totalPlanned,
      totalSpent,
      totalRemaining,
      pct,
      remPct,
      fundingSources,
      byCategory,
    };
  }, [yearScopedPlans]);

  const filteredPlans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return yearScopedPlans.filter(b => {
      if (fundingFilter !== 'ALL' && categoryToFunding(b.category) !== fundingFilter) return false;
      if (q && !`${b.programName} ${categoryLabel(b.category)} ${b.fiscalYear}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [yearScopedPlans, fundingFilter, searchQuery]);

  const handleSync = async () => {
    setSyncing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setSyncing(false), 350);
    }
  };

  const openDetailModal = (plan: BudgetPlanItem) => {
    setSelectedPlan(plan);
    setEditPlanned(String(plan.plannedAmount));
    setEditSpent(String(plan.spentAmount));
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan || !token) return;
    const plannedNum = Number(editPlanned);
    const spentNum = Number(editSpent);
    if (!Number.isFinite(plannedNum) || plannedNum <= 0 || !Number.isFinite(spentNum) || spentNum < 0) {
      notify('Nominal pagu dan realisasi harus berupa angka yang valid.', 'error');
      return;
    }
    setSavingEdit(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/budget/plans/${selectedPlan.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          plannedAmount: plannedNum,
          spentAmount: spentNum,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Realisasi anggaran berhasil diperbarui.', 'success');
        setSelectedPlan(null);
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal memperbarui realisasi anggaran.', 'error');
      }
    } catch {
      notify('Koneksi ke server terputus saat menyimpan perubahan.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const plannedNum = Number(addForm.plannedAmount);
    const spentNum = Number(addForm.spentAmount || 0);
    if (!addForm.programName.trim() || !Number.isFinite(plannedNum) || plannedNum <= 0) {
      notify('Lengkapi nama program dan pagu anggaran yang valid.', 'error');
      return;
    }
    setSavingAdd(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/budget/plans`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          programName: addForm.programName.trim(),
          category: addForm.category,
          fiscalYear: addForm.fiscalYear,
          plannedAmount: plannedNum,
          spentAmount: Math.max(0, spentNum),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Program RAPBS baru berhasil ditambahkan.', 'success');
        setShowAddModal(false);
        setAddForm({
          programName: '',
          category: 'OPERASIONAL',
          fiscalYear: selectedYear === 'ALL' ? '2026/2027' : selectedYear,
          plannedAmount: '',
          spentAmount: '0',
        });
        await onRefresh();
      } else {
        notify(json.error?.message || 'Gagal menambah program anggaran.', 'error');
      }
    } catch {
      notify('Koneksi ke server terputus saat menambah program.', 'error');
    } finally {
      setSavingAdd(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['Tahun Anggaran', 'Nama Program', 'Kategori', 'Sumber Dana', 'Pagu Anggaran', 'Realisasi', 'Sisa Anggaran', 'Serapan (%)'];
    const rows = yearScopedPlans.map(b => {
      const pct = b.plannedAmount > 0 ? ((b.spentAmount / b.plannedAmount) * 100).toFixed(1) : '0.0';
      const rem = Math.max(0, b.plannedAmount - b.spentAmount);
      return [
        b.fiscalYear,
        `"${b.programName.replace(/"/g, '""')}"`,
        categoryLabel(b.category),
        categoryToFunding(b.category),
        String(b.plannedAmount),
        String(b.spentAmount),
        String(rem),
        pct,
      ].join(',');
    });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-rapbs-${selectedYear.replace('/', '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Laporan RAPBS CSV berhasil diunduh.', 'success');
  };

  const donutRadius = 46;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const clampedPct = Math.min(100, Math.max(0, summary.pct));
  const donutOffset = donutCircumference * (1 - clampedPct / 100);

  const aiContextPayload = `Analisis Anggaran RAPBS ${schoolName || 'Sekolah'} Tahun ${selectedYear}: Total Anggaran ${formatRupiah(summary.totalPlanned)}, Realisasi ${formatRupiah(summary.totalSpent)} (${formatPct(summary.pct)}), Sisa Anggaran ${formatRupiah(summary.totalRemaining)} dari ${yearScopedPlans.length} program. Berikan evaluasi efisiensi penyerapan dan rekomendasi prioritas program semester ini.`;

  return (
    <div className="mx-auto max-w-5xl space-y-3.5 pb-6">
      {/* 1. PURPLE GRADIENT HERO BANNER */}
      <section className="relative overflow-hidden rounded-[22px] bg-gradient-to-r from-[#532ED2] via-[#673DE6] to-[#7B52F4] px-4 py-4 text-white shadow-[0_14px_30px_-14px_rgba(91,53,213,0.55)] sm:px-6 sm:py-5">
        <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 left-1/3 h-28 w-28 rounded-full bg-fuchsia-300/15 blur-2xl" />
        <div className="relative flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 shadow-inner sm:flex">
              <PieChart className="h-6 w-6 text-white" />
            </span>
            <div className="min-w-0">
              <div className="mb-1 flex items-center gap-2 sm:hidden">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                  <PieChart className="h-4 w-4 text-white" />
                </span>
                <span className="truncate text-[11px] font-semibold text-white/90">
                  {schoolName || 'Unit Sekolah'}
                </span>
              </div>
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                Anggaran RAPBS
              </h1>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-white/90 sm:text-sm">
                Rencana Anggaran Pendapatan &amp; Belanja Sekolah untuk mendukung program dan mutu pendidikan.
              </p>
            </div>
          </div>
          <RapbsHeroIllustration />
        </div>
      </section>

      {/* 3. 5-TAB RAPBS NAVIGATION STRIP */}
      <nav
        aria-label="Navigasi Anggaran RAPBS"
        className="flex gap-2 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-5 sm:overflow-visible"
      >
        {(
          [
            { id: 'beranda', label: 'Beranda', icon: Home },
            { id: 'rencana', label: 'Rencana', icon: FileText },
            { id: 'realisasi', label: 'Realisasi', icon: BarChart3 },
            { id: 'evaluasi', label: 'Evaluasi', icon: PieChart },
            { id: 'laporan', label: 'Laporan', icon: FileSpreadsheet },
          ] as const
        ).map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition cursor-pointer sm:shrink sm:px-3 ${
                active
                  ? 'bg-gradient-to-r from-[#5B35D5] to-[#7448EE] text-white shadow-sm'
                  : 'border border-indigo-100/90 bg-white text-slate-800 hover:bg-indigo-50/70 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 4. FISCAL YEAR SELECTOR & SYNC CONTROL ROW */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-indigo-100 bg-white px-3 py-1.5 shadow-xs sm:max-w-xs dark:border-slate-800 dark:bg-[#141c28]">
          <Calendar className="h-4 w-4 shrink-0 text-violet-700 dark:text-violet-400" />
          <label htmlFor="rapbs-year-select" className="hidden text-xs font-semibold text-slate-600 sm:inline dark:text-slate-400">
            Tahun Anggaran
          </label>
          <select
            id="rapbs-year-select"
            aria-label="Tahun Anggaran"
            value={selectedYear}
            onChange={e => setSelectedYear(e.target.value)}
            className="min-h-[34px] min-w-0 flex-1 bg-transparent text-xs font-extrabold text-slate-900 focus:outline-none dark:text-white cursor-pointer"
          >
            {fiscalYears.map(y => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
            <option value="ALL">Semua Tahun</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          {canManage && (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:brightness-105 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Tambah Program</span>
              <span className="sm:hidden">Program</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleSync}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border border-indigo-100 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-xs transition hover:bg-indigo-50/70 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-200 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-amber-600 ${syncing ? 'animate-spin' : ''}`} />
            <span>Sinkron</span>
          </button>
        </div>
      </div>

      {/* 5. 4-CARD KPI SUMMARY STRIP */}
      <section aria-label="Ringkasan Anggaran RAPBS" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 bg-[#F5F3FF] p-3 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
            <Wallet className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Total Anggaran
            </p>
            <p className="truncate text-[13px] font-extrabold tabular-nums text-slate-900 sm:text-sm dark:text-white">
              {formatRupiah(summary.totalPlanned)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-100 bg-[#EFFCF5] p-3 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
            <Coins className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Realisasi
            </p>
            <p className="truncate text-[13px] font-extrabold tabular-nums text-slate-900 sm:text-sm dark:text-white">
              {formatRupiah(summary.totalSpent)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl border border-sky-100 bg-[#F0F7FF] p-3 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">
            <PieChart className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Persentase
            </p>
            <p className="truncate text-[13px] font-extrabold tabular-nums text-slate-900 sm:text-sm dark:text-white">
              {formatPct(summary.pct)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-100 bg-[#FFF8EB] p-3 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
            <TrendingUp className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Sisa Anggaran
            </p>
            <p className="truncate text-[13px] font-extrabold tabular-nums text-slate-900 sm:text-sm dark:text-white">
              {formatRupiah(summary.totalRemaining)}
            </p>
          </div>
        </div>
      </section>

      {/* TAB: BERANDA (MAIN EXECUTIVE OVERVIEW) */}
      {activeTab === 'beranda' && (
        <>
          {/* 6. TWO-COLUMN ANALYTICS: REALISASI ANGGARAN DONUT + SUMBER PENDAPATAN */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* Left Card: Realisasi Anggaran */}
            <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center gap-2">
                <BarChart3 className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Realisasi Anggaran
                </h2>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative flex h-28 w-28 shrink-0 items-center justify-center sm:h-32 sm:w-32">
                  <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
                    <defs>
                      <linearGradient id="rapbsDonutGrad" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor="#5B35D5" />
                        <stop offset="100%" stopColor="#8B5CF6" />
                      </linearGradient>
                    </defs>
                    <circle
                      cx="60"
                      cy="60"
                      r={donutRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="14"
                      className="text-indigo-100 dark:text-slate-800"
                    />
                    <circle
                      cx="60"
                      cy="60"
                      r={donutRadius}
                      fill="none"
                      stroke="url(#rapbsDonutGrad)"
                      strokeWidth="14"
                      strokeLinecap="round"
                      strokeDasharray={donutCircumference}
                      strokeDashoffset={donutOffset}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-base font-extrabold tabular-nums text-slate-900 sm:text-lg dark:text-white">
                      {formatPct(summary.pct)}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Terserap
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-violet-600" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Terserap
                      </p>
                      <p className="truncate text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                        {formatRupiah(summary.totalSpent)}{' '}
                        <span className="text-slate-500">({formatPct(summary.pct)})</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-indigo-200 dark:bg-slate-600" />
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                        Sisa
                      </p>
                      <p className="truncate text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                        {formatRupiah(summary.totalRemaining)}{' '}
                        <span className="text-slate-500">({formatPct(summary.remPct)})</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Right Card: Sumber Pendapatan */}
            <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
                  <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Sumber Pendapatan
                  </h2>
                </div>
                {fundingFilter !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => setFundingFilter('ALL')}
                    className="text-[11px] font-bold text-violet-700 hover:underline dark:text-violet-400 cursor-pointer"
                  >
                    Tampilkan Semua
                  </button>
                )}
              </div>

              <div className="divide-y divide-indigo-50 dark:divide-slate-800">
                {summary.fundingSources.map(src => {
                  const Icon = src.icon;
                  const active = fundingFilter === src.key;
                  return (
                    <button
                      key={src.key}
                      type="button"
                      onClick={() => setFundingFilter(active ? 'ALL' : src.key)}
                      className={`flex w-full items-center justify-between gap-2.5 py-2.5 text-left transition first:pt-0.5 last:pb-0.5 cursor-pointer ${
                        active
                          ? 'rounded-xl bg-violet-50/80 px-2 -mx-2 dark:bg-violet-950/40'
                          : 'hover:bg-indigo-50/40 dark:hover:bg-slate-800/40 rounded-xl px-1 -mx-1'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${src.iconTone}`}>
                          <Icon className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 dark:text-white">
                            {src.name}
                          </p>
                          <p className="truncate text-xs font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                            {formatRupiah(src.amount)}{' '}
                            <span className="text-slate-500">({formatPct(src.pct)})</span>
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* 7. RENCANA PROGRAM & KEGIATAN LIST */}
          <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-4.5 w-4.5 shrink-0 text-violet-700 dark:text-violet-400" />
                <h2 className="truncate text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                  Rencana Program &amp; Kegiatan
                </h2>
                {fundingFilter !== 'ALL' && (
                  <span className="rounded-lg bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-800 dark:bg-violet-950/70 dark:text-violet-300">
                    {fundingFilter === 'BOS' ? 'BOS' : fundingFilter === 'YAYASAN' ? 'Yayasan' : 'Lainnya'}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('rencana')}
                className="inline-flex shrink-0 items-center gap-0.5 text-xs font-bold text-violet-700 hover:underline dark:text-violet-400 cursor-pointer"
              >
                <span>Lihat Semua</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            {filteredPlans.length === 0 ? (
              <div className="rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 p-6 text-center dark:border-slate-700 dark:bg-slate-900/40">
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                  Belum ada program anggaran untuk filter yang dipilih.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-indigo-50 dark:divide-slate-800">
                {filteredPlans.map(plan => {
                  const pct = plan.plannedAmount > 0 ? Math.round((plan.spentAmount / plan.plannedAmount) * 100) : 0;
                  const clamped = Math.min(100, Math.max(0, pct));
                  const iconMeta = programIconMeta(plan.programName, plan.category);
                  const Icon = iconMeta.icon;
                  const status = programStatusMeta(pct);
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => openDetailModal(plan)}
                      className="flex w-full flex-col gap-2 py-3 text-left transition hover:bg-indigo-50/40 sm:flex-row sm:items-center sm:gap-3.5 dark:hover:bg-slate-800/40 rounded-xl px-1 -mx-1 cursor-pointer"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconMeta.tone}`}>
                          <Icon className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-xs font-extrabold leading-snug text-slate-900 sm:text-[13px] dark:text-white">
                            {plan.programName}
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:hidden">
                            {categoryLabel(plan.category)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3 pl-13 sm:w-[340px] sm:shrink-0 sm:pl-0">
                        <div className="min-w-0 flex-1">
                          <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#5B35D5] to-[#8B5CF6]"
                              style={{ width: `${clamped}%` }}
                            />
                          </div>
                          <p className="mt-1 truncate text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-400">
                            {formatRupiah(plan.spentAmount)} / {formatRupiah(plan.plannedAmount)}
                          </p>
                        </div>

                        <span className="w-10 shrink-0 text-right text-xs font-extrabold tabular-nums text-slate-900 dark:text-white">
                          {pct}%
                        </span>

                        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${status.cls}`}>
                          {status.label}
                        </span>

                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* TAB: RENCANA (PLANNING & SEARCHABLE CATALOG) */}
      {activeTab === 'rencana' && (
        <section className="space-y-3 rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Daftar Rencana Program RAPBS
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ketuk program untuk melihat rincian pagu atau memperbarui realisasi serapan.
              </p>
            </div>
            <div className="relative sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Cari program anggaran"
                placeholder="Cari program atau pos..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="min-h-[40px] w-full rounded-xl border border-indigo-100 bg-slate-50/70 pl-9 pr-3 text-xs font-medium text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['ALL', 'Semua Sumber'],
                ['BOS', 'Dana BOS'],
                ['YAYASAN', 'Dana Yayasan'],
                ['LAINNYA', 'Pengembangan & Lainnya'],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setFundingFilter(k)}
                className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  fundingFilter === k
                    ? 'bg-violet-700 text-white'
                    : 'bg-indigo-50/80 text-slate-700 hover:bg-indigo-100 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {filteredPlans.map(plan => {
              const pct = plan.plannedAmount > 0 ? Math.round((plan.spentAmount / plan.plannedAmount) * 100) : 0;
              const rem = Math.max(0, plan.plannedAmount - plan.spentAmount);
              const iconMeta = programIconMeta(plan.programName, plan.category);
              const Icon = iconMeta.icon;
              const status = programStatusMeta(pct);
              return (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => openDetailModal(plan)}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-indigo-100/90 bg-[#FAF9FF] p-3.5 text-left transition hover:border-violet-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/60 cursor-pointer"
                >
                  <div className="flex items-start gap-3">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconMeta.tone}`}>
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wide text-violet-700 dark:text-violet-400">
                          {categoryLabel(plan.category)}
                        </span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${status.cls}`}>
                          {status.label}
                        </span>
                      </div>
                      <h3 className="mt-0.5 line-clamp-2 text-xs font-extrabold text-slate-900 dark:text-white">
                        {plan.programName}
                      </h3>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                      <span>Pagu: {formatRupiah(plan.plannedAmount)}</span>
                      <span className="font-extrabold text-violet-700 dark:text-violet-400">{pct}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#5B35D5] to-[#8B5CF6]"
                        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                      <span>Terserap: {formatRupiah(plan.spentAmount)}</span>
                      <span>Sisa: {formatRupiah(rem)}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB: REALISASI (DIRECT SPENDING UPDATE WORKBENCH) */}
      {activeTab === 'realisasi' && (
        <section className="space-y-3 rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Pemantauan &amp; Pembaruan Realisasi Serapan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Catat realisasi belanja aktual untuk setiap program RAPBS secara langsung dan teraudit.
            </p>
          </div>

          <div className="divide-y divide-indigo-50 dark:divide-slate-800">
            {yearScopedPlans.map(plan => {
              const pct = plan.plannedAmount > 0 ? Math.round((plan.spentAmount / plan.plannedAmount) * 100) : 0;
              const rem = Math.max(0, plan.plannedAmount - plan.spentAmount);
              return (
                <div
                  key={plan.id}
                  className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                        {plan.programName}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-400">
                      <span>Realisasi: <strong className="text-violet-700 dark:text-violet-400">{formatRupiah(plan.spentAmount)}</strong></span>
                      <span>Pagu: {formatRupiah(plan.plannedAmount)}</span>
                      <span>Sisa: {formatRupiah(rem)}</span>
                    </div>
                    <div className="h-2 w-full max-w-md overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#5B35D5] to-[#8B5CF6]"
                        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 sm:justify-end">
                    <span className="text-xs font-extrabold tabular-nums text-slate-900 dark:text-white">
                      {pct}%
                    </span>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => openDetailModal(plan)}
                        className="min-h-[36px] rounded-xl border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-bold text-violet-800 hover:bg-violet-100 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300 cursor-pointer"
                      >
                        Perbarui Realisasi
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB: EVALUASI (ABSORPTION EFFICIENCY & CATEGORY ANALYSIS) */}
      {activeTab === 'evaluasi' && (
        <section className="space-y-3 rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div>
            <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
              Evaluasi Serapan per Pos Anggaran
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Identifikasi pos anggaran dengan serapan tertinggi maupun program yang perlu percepatan.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {summary.byCategory
              .filter(c => c.count > 0)
              .map(cat => {
                const isHigh = cat.pct >= 85;
                const isLow = cat.pct < 50;
                return (
                  <div
                    key={cat.category}
                    className="rounded-2xl border border-indigo-100 bg-[#FAF9FF] p-3.5 space-y-2 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {cat.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isHigh
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                            : isLow
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                            : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-300'
                        }`}
                      >
                        {isHigh ? (
                          <CheckCircle2 className="h-3 w-3" />
                        ) : isLow ? (
                          <AlertCircle className="h-3 w-3" />
                        ) : null}
                        {isHigh ? 'Serapan Optimal' : isLow ? 'Perlu Percepatan' : 'Sesuai Jadwal'}
                      </span>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#5B35D5] to-[#8B5CF6]"
                        style={{ width: `${Math.min(100, Math.max(0, cat.pct))}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums text-slate-600 dark:text-slate-300">
                      <span>{formatRupiah(cat.spent)} / {formatRupiah(cat.planned)}</span>
                      <span className="font-extrabold text-violet-700 dark:text-violet-400">
                        {formatPct(cat.pct)}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* TAB: LAPORAN (STRUCTURED SUMMARY + CSV EXPORT) */}
      {activeTab === 'laporan' && (
        <section className="space-y-3 rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Laporan Rekapitulasi RAPBS {selectedYear === 'ALL' ? 'Semua Tahun' : selectedYear}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Siap diunduh untuk rapat komite, yayasan, dan pelaporan dana BOS.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-4 py-2 text-xs font-bold text-white shadow-xs hover:brightness-105 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              <span>Unduh Laporan CSV</span>
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-indigo-100 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-indigo-50/70 text-[11px] font-bold text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                <tr>
                  <th className="px-3 py-2.5">Program</th>
                  <th className="px-3 py-2.5">Sumber</th>
                  <th className="px-3 py-2.5 text-right">Pagu</th>
                  <th className="px-3 py-2.5 text-right">Realisasi</th>
                  <th className="px-3 py-2.5 text-right">Serapan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-indigo-50 dark:divide-slate-800">
                {yearScopedPlans.map(b => {
                  const pct = b.plannedAmount > 0 ? (b.spentAmount / b.plannedAmount) * 100 : 0;
                  return (
                    <tr key={b.id} className="hover:bg-indigo-50/30 dark:hover:bg-slate-800/30">
                      <td className="px-3 py-2.5 font-semibold text-slate-900 dark:text-white">
                        {b.programName}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600 dark:text-slate-400">
                        {categoryToFunding(b.category)}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-700 dark:text-slate-300">
                        {formatRupiah(b.plannedAmount)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-bold tabular-nums text-violet-700 dark:text-violet-400">
                        {formatRupiah(b.spentAmount)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-extrabold tabular-nums text-slate-900 dark:text-white">
                        {formatPct(pct)}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-indigo-50/60 font-extrabold text-slate-900 dark:bg-slate-800/60 dark:text-white">
                  <td className="px-3 py-2.5" colSpan={2}>Total Keseluruhan</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatRupiah(summary.totalPlanned)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums text-violet-700 dark:text-violet-400">{formatRupiah(summary.totalSpent)}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatPct(summary.pct)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* 8. BOTTOM PURPLE EDUMORA AI CTA BANNER */}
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
                  Analisis anggaran, efisiensi, dan rekomendasi program prioritas sekolah.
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

      {/* MODAL: DETAIL & UPDATE REALISASI PROGRAM */}
      {selectedPlan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detail program anggaran"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-start justify-between gap-3 border-b border-indigo-50 pb-3 dark:border-slate-800">
              <div className="min-w-0">
                <span className="inline-block rounded-lg bg-violet-100 px-2 py-0.5 text-[10px] font-bold uppercase text-violet-800 dark:bg-violet-950/70 dark:text-violet-300">
                  {categoryLabel(selectedPlan.category)} · {selectedPlan.fiscalYear}
                </span>
                <h3 className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                  {selectedPlan.programName}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Tutup detail anggaran"
                onClick={() => setSelectedPlan(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-2.5 rounded-2xl bg-[#F5F3FF] p-3 text-xs dark:bg-slate-900">
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Sumber Dana</p>
                  <p className="font-extrabold text-slate-900 dark:text-white">
                    {categoryToFunding(selectedPlan.category)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Sisa Anggaran</p>
                  <p className="font-extrabold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatRupiah(Math.max(0, Number(editPlanned || 0) - Number(editSpent || 0)))}
                  </p>
                </div>
              </div>

              <div>
                <label htmlFor="edit-planned-amount" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Pagu Anggaran (Rp)
                </label>
                <input
                  id="edit-planned-amount"
                  type="number"
                  min={1000}
                  step={50000}
                  disabled={!canManage}
                  value={editPlanned}
                  onChange={e => setEditPlanned(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-bold tabular-nums text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="edit-spent-amount" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Realisasi Penyerapan (Rp)
                </label>
                <input
                  id="edit-spent-amount"
                  type="number"
                  min={0}
                  step={50000}
                  disabled={!canManage}
                  value={editSpent}
                  onChange={e => setEditSpent(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-bold tabular-nums text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Tutup
                </button>
                {canManage && (
                  <button
                    type="submit"
                    disabled={savingEdit}
                    className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-4 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-60 cursor-pointer"
                  >
                    {savingEdit ? 'Menyimpan…' : 'Simpan Realisasi'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH PROGRAM RAPBS BARU */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah program anggaran baru"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Tambah Program Anggaran RAPBS
              </h3>
              <button
                type="button"
                aria-label="Tutup form tambah program"
                onClick={() => setShowAddModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreatePlan} className="mt-4 space-y-3">
              <div>
                <label htmlFor="add-program-name" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Nama Program &amp; Kegiatan
                </label>
                <input
                  id="add-program-name"
                  type="text"
                  required
                  placeholder="Contoh: Pengadaan Perangkat Lab Sains"
                  value={addForm.programName}
                  onChange={e => setAddForm(prev => ({ ...prev, programName: e.target.value }))}
                  className="min-h-[42px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-medium text-slate-900 focus:border-violet-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="add-program-category" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Pos Kategori
                  </label>
                  <select
                    id="add-program-category"
                    value={addForm.category}
                    onChange={e => setAddForm(prev => ({ ...prev, category: e.target.value as 'SARPRAS' | 'KURIKULUM' | 'SDM' | 'OPERASIONAL' }))}
                    className="min-h-[42px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="OPERASIONAL">Operasional (BOS)</option>
                    <option value="KURIKULUM">Kurikulum (BOS)</option>
                    <option value="SARPRAS">Sarpras (Yayasan)</option>
                    <option value="SDM">SDM (Lainnya)</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="add-program-year" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Tahun Anggaran
                  </label>
                  <input
                    id="add-program-year"
                    type="text"
                    required
                    value={addForm.fiscalYear}
                    onChange={e => setAddForm(prev => ({ ...prev, fiscalYear: e.target.value }))}
                    className="min-h-[42px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="add-planned-amount" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Pagu Anggaran (Rp)
                  </label>
                  <input
                    id="add-planned-amount"
                    type="number"
                    required
                    min={1000}
                    placeholder="25000000"
                    value={addForm.plannedAmount}
                    onChange={e => setAddForm(prev => ({ ...prev, plannedAmount: e.target.value }))}
                    className="min-h-[42px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-bold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="add-spent-amount" className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Realisasi Awal (Rp)
                  </label>
                  <input
                    id="add-spent-amount"
                    type="number"
                    min={0}
                    placeholder="0"
                    value={addForm.spentAmount}
                    onChange={e => setAddForm(prev => ({ ...prev, spentAmount: e.target.value }))}
                    className="min-h-[42px] w-full rounded-xl border border-indigo-100 bg-slate-50 px-3 text-xs font-bold tabular-nums text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingAdd}
                  className="min-h-[42px] rounded-xl bg-gradient-to-r from-[#5B35D5] to-[#7448EE] px-4 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {savingAdd ? 'Menyimpan…' : 'Simpan Program'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

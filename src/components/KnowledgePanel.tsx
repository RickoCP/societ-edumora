import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  Bookmark,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Flame,
  Lightbulb,
  Lock,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  Workflow,
  X,
} from 'lucide-react';
import type { TabId } from '../app/navigation.ts';

export interface KnowledgeDocumentItem {
  id: string;
  title: string;
  category: 'SOP' | 'POLICY' | 'REGULATION' | 'CURRICULUM_GUIDE' | string;
  content: string;
  accessRole: 'ALL' | 'STAFF_ONLY' | 'MANAGEMENT_ONLY' | string;
  updatedAt?: string;
}

export interface KnowledgePanelProps {
  token: string;
  schoolId: string;
  schoolName?: string;
  canOpenPortals?: boolean;
  canUseAI?: boolean;
  notify?: (msg: string, type?: 'success' | 'error') => void;
  onNavigate?: (tab: TabId) => void;
  onOpenAI?: (context: string) => void;
}

type FilterTab = 'latest' | 'CURRICULUM_GUIDE' | 'SOP' | 'POLICY' | 'REGULATION' | 'saved';

function formatShortDate(value?: string): string {
  if (!value) return 'Terbaru';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function categoryMeta(category?: string) {
  switch (category) {
    case 'SOP':
      return {
        label: 'SOP',
        fullLabel: 'SOP & Alur Kerja',
        badgeCls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800',
        iconBg: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300',
        icon: Settings2,
      };
    case 'POLICY':
      return {
        label: 'Kebijakan',
        fullLabel: 'Kebijakan & PDP',
        badgeCls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
        iconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-300',
        icon: ShieldCheck,
      };
    case 'REGULATION':
      return {
        label: 'Regulasi',
        fullLabel: 'Kebijakan & Regulasi',
        badgeCls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
        iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300',
        icon: Scale,
      };
    default:
      return {
        label: 'Panduan',
        fullLabel: 'Panduan Kurikulum',
        badgeCls: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800',
        iconBg: 'bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300',
        icon: BookOpen,
      };
  }
}

function accessMeta(role?: string) {
  switch (role) {
    case 'ALL':
      return { label: 'Semua Warga Sekolah', short: 'Umum' };
    case 'STAFF_ONLY':
      return { label: 'Guru & Staf', short: 'Staf' };
    default:
      return { label: 'Khusus Pimpinan', short: 'Pimpinan' };
  }
}

function KnowledgeHeroIllustration() {
  return (
    <svg viewBox="0 0 210 118" className="h-24 w-44 shrink-0 select-none sm:h-28 sm:w-52" aria-hidden="true">
      <defs>
        <linearGradient id="kbAmberBook" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="kbBlueBook" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
        <linearGradient id="kbBulb" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      {/* Leaves */}
      <ellipse cx="176" cy="84" rx="14" ry="24" transform="rotate(24 176 84)" fill="#4ADE80" opacity="0.82" />
      <ellipse cx="186" cy="94" rx="10" ry="18" transform="rotate(42 186 94)" fill="#22C55E" opacity="0.92" />
      {/* Glowing lightbulb */}
      <circle cx="48" cy="54" r="24" fill="#FDE047" opacity="0.18" />
      <g stroke="#FEF08A" strokeWidth="2.4" strokeLinecap="round">
        <line x1="48" y1="20" x2="48" y2="27" />
        <line x1="25" y1="34" x2="31" y2="39" />
        <line x1="71" y1="34" x2="65" y2="39" />
        <line x1="20" y1="54" x2="27" y2="54" />
        <line x1="76" y1="54" x2="69" y2="54" />
      </g>
      <circle cx="48" cy="54" r="15" fill="url(#kbBulb)" />
      <rect x="41" y="67" width="14" height="9" rx="3" fill="#CBD5E1" />
      <rect x="43" y="76" width="10" height="4" rx="2" fill="#94A3B8" />
      {/* Stack of books */}
      <rect x="78" y="76" width="96" height="24" rx="7" fill="url(#kbAmberBook)" />
      <rect x="84" y="81" width="84" height="14" rx="4" fill="#FEF3C7" opacity="0.85" />
      <rect x="86" y="54" width="88" height="22" rx="7" fill="url(#kbBlueBook)" />
      <rect x="92" y="59" width="76" height="12" rx="4" fill="#EFF6FF" opacity="0.85" />
      {/* Graduation cap on top */}
      <polygon points="130,18 172,33 130,48 88,33" fill="#4338CA" />
      <polygon points="130,22 164,33 130,44 96,33" fill="#6366F1" />
      <path d="M107 40 L107 52 Q130 60 153 52 L153 40 Z" fill="#312E81" />
      <line x1="166" y1="35" x2="166" y2="52" stroke="#FDE047" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="166" cy="54" r="3" fill="#F59E0B" />
    </svg>
  );
}

function FeaturedGuideIllustration() {
  return (
    <svg viewBox="0 0 180 120" className="h-24 w-36 shrink-0 select-none sm:h-28 sm:w-44" aria-hidden="true">
      <defs>
        <linearGradient id="kbClip" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5F3FF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
      </defs>
      {/* School building on right */}
      <rect x="108" y="52" width="58" height="54" rx="6" fill="#FDE68A" />
      <polygon points="137,32 172,54 102,54" fill="#4F46E5" />
      <rect x="129" y="84" width="16" height="22" rx="4" fill="#6366F1" />
      <rect x="115" y="62" width="10" height="12" rx="2" fill="#93C5FD" />
      <rect x="149" y="62" width="10" height="12" rx="2" fill="#93C5FD" />
      <line x1="137" y1="20" x2="137" y2="33" stroke="#FEF08A" strokeWidth="2" />
      <polygon points="137,20 148,24 137,28" fill="#FB923C" />
      {/* Clipboard on left */}
      <rect x="22" y="20" width="76" height="86" rx="14" fill="url(#kbClip)" />
      <rect x="44" y="13" width="32" height="14" rx="7" fill="#A78BFA" />
      <circle cx="60" cy="20" r="3" fill="#FFFFFF" />
      {[42, 60, 78, 93].map((y, idx) => (
        <g key={idx}>
          <path
            d={`M34 ${y} L38 ${y + 4} L45 ${y - 4}`}
            stroke="#22C55E"
            strokeWidth="2.8"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="52" y={y - 3} width={idx % 2 === 0 ? 34 : 26} height="6" rx="3" fill="#A5B4FC" />
        </g>
      ))}
      <ellipse cx="96" cy="96" rx="12" ry="15" fill="#22C55E" />
      <ellipse cx="166" cy="94" rx="10" ry="14" fill="#4ADE80" />
    </svg>
  );
}

function EdumoraBotMascot() {
  return (
    <svg viewBox="0 0 88 80" className="h-16 w-16 shrink-0 select-none sm:h-20 sm:w-20" aria-hidden="true">
      <defs>
        <linearGradient id="kbBotBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
      </defs>
      <circle cx="44" cy="11" r="4.5" fill="#C4B5FD" />
      <rect x="42.5" y="13" width="3" height="8" rx="1.5" fill="#E9D5FF" />
      <rect x="20" y="20" width="48" height="34" rx="17" fill="url(#kbBotBody)" />
      <rect x="26" y="27" width="36" height="20" rx="10" fill="#1E1B4B" />
      <circle cx="37" cy="36" r="3.5" fill="#38BDF8" />
      <circle cx="51" cy="36" r="3.5" fill="#38BDF8" />
      <path d="M39 42 Q44 46 49 42" stroke="#38BDF8" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <rect x="27" y="55" width="34" height="20" rx="10" fill="url(#kbBotBody)" />
      <path d="M68 48 Q77 38 73 27" stroke="#EDE9FE" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="75" cy="24" r="4" fill="#FDE047" />
    </svg>
  );
}

export default function KnowledgePanel({
  token,
  schoolId,
  schoolName,
  canOpenPortals = false,
  canUseAI = false,
  notify,
  onNavigate,
  onOpenAI,
}: KnowledgePanelProps) {
  const [rows, setRows] = useState<KnowledgeDocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categorySelect, setCategorySelect] = useState<string>('ALL');
  const [activeFilterTab, setActiveFilterTab] = useState<FilterTab>('latest');
  const [featuredIndex, setFeaturedIndex] = useState(0);

  // Saved bookmarks in localStorage per school
  const bookmarkKey = `edumora.kb.saved.${schoolId}`;
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(bookmarkKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  // Modals
  const [readerDoc, setReaderDoc] = useState<KnowledgeDocumentItem | null>(null);
  const [confirmIndexId, setConfirmIndexId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const base = '/api/v1/schools/' + encodeURIComponent(schoolId) + '/knowledge/documents';

  const api = async (path = '', body?: unknown) => {
    const r = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error?.message || 'Permintaan gagal');
    return j.data;
  };

  const refresh = () => api().then(data => setRows(Array.isArray(data) ? data : []));

  useEffect(() => {
    let active = true;
    setLoading(true);
    api()
      .then(data => {
        if (active) setRows(Array.isArray(data) ? data : []);
      })
      .catch(e => {
        if (active) setMessage(e instanceof Error ? e.message : String(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token, schoolId]);

  const toggleSave = (docId: string) => {
    setSavedIds(prev => {
      const next = prev.includes(docId) ? prev.filter(id => id !== docId) : [...prev, docId];
      try {
        localStorage.setItem(bookmarkKey, JSON.stringify(next));
      } catch {
        // ignore storage quota
      }
      return next;
    });
  };

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setMessage('');
    try {
      await fn();
      await refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Permintaan gagal';
      setMessage(msg);
      notify?.(msg, 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadDoc = (doc: KnowledgeDocumentItem) => {
    const content = `${doc.title}\nKategori: ${categoryMeta(doc.category).fullLabel}\nAkses: ${accessMeta(doc.accessRole).label}\nDiperbarui: ${formatShortDate(doc.updatedAt)}\n\n${doc.content}\n`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    notify?.('Dokumen berhasil diunduh.', 'success');
  };

  const featuredDocs = useMemo(() => rows.slice(0, 3), [rows]);
  const currentFeatured = featuredDocs[featuredIndex % Math.max(1, featuredDocs.length)] || null;

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter(d => {
      if (categorySelect !== 'ALL' && d.category !== categorySelect) return false;
      if (activeFilterTab === 'saved') {
        if (!savedIds.includes(d.id)) return false;
      } else if (activeFilterTab !== 'latest' && d.category !== activeFilterTab) {
        return false;
      }
      if (!q) return true;
      return `${d.title} ${d.content} ${d.category} ${d.accessRole}`.toLowerCase().includes(q);
    });
  }, [rows, searchQuery, categorySelect, activeFilterTab, savedIds]);

  const categoryShortcuts = [
    {
      id: 'CURRICULUM_GUIDE' as const,
      label: 'Panduan Kurikulum',
      bg: 'bg-[#F4F0FF] dark:bg-violet-950/35',
      iconCls: 'text-[#6D28D9] dark:text-violet-300',
      icon: BookOpen,
      onClick: () => {
        setCategorySelect('ALL');
        setActiveFilterTab(prev => (prev === 'CURRICULUM_GUIDE' ? 'latest' : 'CURRICULUM_GUIDE'));
      },
      active: activeFilterTab === 'CURRICULUM_GUIDE',
    },
    {
      id: 'SOP' as const,
      label: 'SOP & Alur Kerja',
      bg: 'bg-[#EDF6FF] dark:bg-sky-950/35',
      iconCls: 'text-sky-600 dark:text-sky-300',
      icon: Workflow,
      onClick: () => {
        setCategorySelect('ALL');
        setActiveFilterTab(prev => (prev === 'SOP' ? 'latest' : 'SOP'));
      },
      active: activeFilterTab === 'SOP',
    },
    {
      id: 'REGULATION' as const,
      label: 'Kebijakan & Regulasi',
      bg: 'bg-[#FFF7E6] dark:bg-amber-950/35',
      iconCls: 'text-amber-600 dark:text-amber-300',
      icon: Scale,
      onClick: () => {
        setCategorySelect('ALL');
        setActiveFilterTab(prev => (prev === 'REGULATION' ? 'latest' : 'REGULATION'));
      },
      active: activeFilterTab === 'REGULATION',
    },
    {
      id: 'ALL_DOCS' as const,
      label: 'Akreditasi & Mutu',
      bg: 'bg-[#ECFDF3] dark:bg-emerald-950/35',
      iconCls: 'text-emerald-600 dark:text-emerald-300',
      icon: Award,
      onClick: () => {
        setCategorySelect('ALL');
        setActiveFilterTab('latest');
      },
      active: activeFilterTab === 'latest' && categorySelect === 'ALL',
    },
    {
      id: 'POLICY' as const,
      label: 'Keamanan & PDP',
      bg: 'bg-[#FFF1F5] dark:bg-rose-950/35',
      iconCls: 'text-rose-600 dark:text-rose-300',
      icon: ShieldCheck,
      onClick: () => {
        setCategorySelect('ALL');
        setActiveFilterTab(prev => (prev === 'POLICY' ? 'latest' : 'POLICY'));
      },
      active: activeFilterTab === 'POLICY',
    },
    {
      id: 'SAVED' as const,
      label: 'Tersimpan',
      bg: 'bg-[#F3F0FF] dark:bg-indigo-950/35',
      iconCls: 'text-indigo-600 dark:text-indigo-300',
      icon: Lightbulb,
      onClick: () => {
        setCategorySelect('ALL');
        setActiveFilterTab(prev => (prev === 'saved' ? 'latest' : 'saved'));
      },
      active: activeFilterTab === 'saved',
    },
  ];

  const listFilterTabs: Array<{ id: FilterTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'latest', label: 'Terbaru', icon: Clock },
    { id: 'CURRICULUM_GUIDE', label: 'Panduan', icon: BookOpen },
    { id: 'SOP', label: 'SOP', icon: Settings2 },
    { id: 'REGULATION', label: 'Regulasi', icon: Scale },
    { id: 'POLICY', label: 'Kebijakan', icon: ShieldCheck },
    { id: 'saved', label: `Tersimpan (${savedIds.length})`, icon: Bookmark },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl space-y-3.5 pb-4">
      {/* 1. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5D2EE0] via-[#7A42F4] to-[#521FCC] p-4 text-white shadow-[0_14px_34px_-14px_rgba(93,46,224,0.6)] sm:p-5">
        <div className="pointer-events-none absolute -top-14 right-1/4 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-fuchsia-400/20 blur-2xl" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-inner backdrop-blur-sm sm:h-14 sm:w-14">
              <BookOpen className="h-6 w-6 text-white sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold tracking-tight text-white leading-tight sm:text-2xl">
                Pusat Pengetahuan Sekolah
              </h1>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-indigo-100/95 sm:text-sm">
                Panduan, regulasi, SOP, dan praktik baik pengelolaan sekolah dalam satu tempat.
              </p>
            </div>
          </div>

          <div className="hidden sm:block">
            <KnowledgeHeroIllustration />
          </div>
        </div>
      </section>

      {/* 3. SEARCH + CATEGORY SELECT + ADD DOCUMENT */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Cari panduan, regulasi, atau topik..."
            className="w-full rounded-2xl border border-indigo-100 bg-white py-2.5 pl-10 pr-3 text-xs font-medium text-slate-800 shadow-xs placeholder:text-slate-400 focus:border-[#5D2EE0] focus:outline-none dark:border-slate-800 dark:bg-[#141c28] dark:text-white"
          />
        </div>

        <select
          aria-label="Filter kategori dokumen"
          value={categorySelect}
          onChange={e => setCategorySelect(e.target.value)}
          className="rounded-2xl border border-indigo-100 bg-white px-3 py-2.5 text-xs font-bold text-[#1E1748] shadow-xs focus:border-[#5D2EE0] focus:outline-none cursor-pointer dark:border-slate-800 dark:bg-[#141c28] dark:text-white"
        >
          <option value="ALL">Semua Kategori</option>
          <option value="SOP">SOP &amp; Alur Kerja</option>
          <option value="CURRICULUM_GUIDE">Panduan Kurikulum</option>
          <option value="POLICY">Kebijakan &amp; PDP</option>
          <option value="REGULATION">Regulasi Sekolah</option>
        </select>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-1.5 rounded-2xl bg-[#5D2EE0] px-3.5 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-[#4B21C2] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Tambah Dokumen</span>
        </button>
      </div>

      {/* 4. 6 TINTED CATEGORY SHORTCUT TILES */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {categoryShortcuts.map(item => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-3 text-center transition-all cursor-pointer ${item.bg} ${
                item.active
                  ? 'border-[#5D2EE0] ring-2 ring-[#5D2EE0]/20'
                  : 'border-transparent hover:border-indigo-200 dark:hover:border-slate-700'
              }`}
            >
              <Icon className={`h-5 w-5 ${item.iconCls}`} />
              <span className="text-[11px] font-bold leading-tight text-[#1E1748] dark:text-slate-100">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {message && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-3.5 py-2.5 text-xs font-semibold text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200"
        >
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')} aria-label="Tutup pesan" className="cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 5. ARTIKEL PILIHAN + TERPOPULER */}
      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-5">
        {/* Artikel Pilihan */}
        <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] lg:col-span-3 dark:border-slate-800 dark:bg-[#141c28]">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
              <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Artikel Pilihan</h2>
            </div>
            <button
              type="button"
              onClick={() => void run(async () => {})}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#5D2EE0] hover:underline cursor-pointer dark:text-indigo-300"
            >
              <RefreshCw className={`h-3 w-3 ${busy ? 'animate-spin' : ''}`} />
              <span>Sinkron</span>
            </button>
          </div>

          {loading ? (
            <div className="flex h-40 items-center justify-center rounded-2xl bg-indigo-50/60 text-xs text-slate-500">
              <RefreshCw className="mr-2 h-4 w-4 animate-spin text-[#5D2EE0]" />
              Memuat dokumen pengetahuan…
            </div>
          ) : currentFeatured ? (
            <>
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#5A2BE0] via-[#7A44F5] to-[#5321C9] p-4 text-white">
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-2">
                    <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                      {categoryMeta(currentFeatured.category).label}
                    </span>
                    <h3 className="line-clamp-2 text-base font-extrabold leading-snug text-white">
                      {currentFeatured.title}
                    </h3>
                    <p className="line-clamp-2 text-xs leading-relaxed text-indigo-100/90">
                      {currentFeatured.content}
                    </p>
                    <button
                      type="button"
                      onClick={() => setReaderDoc(currentFeatured)}
                      className="mt-1 inline-flex items-center gap-1 rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-[#4B1FC4] shadow-sm hover:bg-indigo-50 cursor-pointer"
                    >
                      <span>Baca Sekarang</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="hidden sm:block">
                    <FeaturedGuideIllustration />
                  </div>
                </div>
              </div>

              {featuredDocs.length > 1 && (
                <div className="mt-3 flex items-center justify-center gap-1.5">
                  {featuredDocs.map((doc, idx) => (
                    <button
                      key={doc.id}
                      type="button"
                      aria-label={`Artikel pilihan ${idx + 1}`}
                      onClick={() => setFeaturedIndex(idx)}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === featuredIndex % featuredDocs.length
                          ? 'w-5 bg-[#5D2EE0]'
                          : 'w-2 bg-indigo-200 hover:bg-indigo-300 dark:bg-slate-700'
                      }`}
                    />
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-indigo-200 p-6 text-center text-xs text-slate-500">
              Belum ada dokumen pengetahuan. Tambahkan dokumen SOP atau panduan sekolah pertama Anda.
            </div>
          )}
        </section>

        {/* Terpopuler */}
        <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] lg:col-span-2 dark:border-slate-800 dark:bg-[#141c28]">
          <div className="mb-3 flex items-center gap-2">
            <Flame className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
            <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Terpopuler</h2>
          </div>

          {rows.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500">
              Belum ada dokumen tersedia.
            </p>
          ) : (
            <div className="space-y-2">
              {rows.slice(0, 4).map(doc => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => setReaderDoc(doc)}
                  className="flex w-full items-center gap-2.5 rounded-2xl border border-indigo-50 bg-[#FBFCFF] p-2.5 text-left transition-colors hover:border-indigo-200 hover:bg-indigo-50/40 cursor-pointer dark:border-slate-800 dark:bg-slate-900/50"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#5D2EE0] dark:bg-indigo-950/60 dark:text-indigo-300">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="line-clamp-2 text-xs font-bold leading-snug text-[#1E1748] dark:text-white">
                      {doc.title}
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 6. FILTER TABS & FULL KNOWLEDGE DIRECTORY */}
      <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] space-y-3 dark:border-slate-800 dark:bg-[#141c28]">
        <div
          role="tablist"
          aria-label="Filter daftar dokumen pengetahuan"
          className="flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {listFilterTabs.map(tab => {
            const Icon = tab.icon;
            const active = activeFilterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilterTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#5D2EE0] to-[#7A42F4] text-white shadow-sm'
                    : 'bg-indigo-50/60 text-slate-600 hover:bg-indigo-100/70 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
            <RefreshCw className="h-4 w-4 animate-spin text-[#5D2EE0]" />
            <span>Memuat daftar dokumen…</span>
          </div>
        ) : filteredDocs.length === 0 ? (
          <p className="rounded-2xl bg-slate-50 p-6 text-center text-xs text-slate-500 dark:bg-slate-900/50">
            Tidak ada dokumen yang sesuai dengan pencarian atau filter ini.
          </p>
        ) : (
          <div className="divide-y divide-indigo-50 dark:divide-slate-800">
            {filteredDocs.map(doc => {
              const meta = categoryMeta(doc.category);
              const Icon = meta.icon;
              const isSaved = savedIds.includes(doc.id);
              return (
                <article
                  key={doc.id}
                  className="flex items-center gap-3 py-3 first:pt-1 last:pb-1"
                >
                  <button
                    type="button"
                    onClick={() => setReaderDoc(doc)}
                    className="flex min-w-0 flex-1 items-center gap-3 text-left group cursor-pointer"
                  >
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.iconBg}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-extrabold text-[#1E1748] group-hover:text-[#5D2EE0] sm:text-sm dark:text-white dark:group-hover:text-indigo-300">
                        {doc.title}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {doc.content}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.badgeCls}`}>
                          {meta.label}
                        </span>
                        <span className="text-[10px] font-medium text-slate-400">
                          {formatShortDate(doc.updatedAt)}
                        </span>
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          <Lock className="h-2.5 w-2.5" />
                          {accessMeta(doc.accessRole).short}
                        </span>
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    aria-label={isSaved ? 'Hapus dari tersimpan' : 'Simpan artikel'}
                    onClick={() => toggleSave(doc.id)}
                    className={`shrink-0 rounded-xl p-2 transition-colors cursor-pointer ${
                      isSaved
                        ? 'bg-indigo-50 text-[#5D2EE0] dark:bg-indigo-950/60 dark:text-indigo-300'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 7. BOTTOM PURPLE EDUMORA AI BANNER */}
      {canUseAI && onOpenAI && (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5D2EE0] via-[#7A42F4] to-[#521FCC] p-4 text-white shadow-[0_12px_30px_-14px_rgba(93,46,224,0.65)]">
          <div className="relative z-10 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <EdumoraBotMascot />
              <div className="min-w-0">
                <h2 className="text-base font-extrabold tracking-tight text-white">Edumora AI</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-indigo-100">
                  Temukan jawaban cepat, ringkasan panduan, dan rekomendasi artikel sesuai kebutuhan sekolah.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onOpenAI(
                  `Pusat Pengetahuan Sekolah ${schoolName || ''}: tersedia ${rows.length} dokumen SOP, kebijakan, regulasi, dan panduan kurikulum (${rows.slice(0, 4).map(r => r.title).join('; ')}). Bantu saya merangkum kebijakan prioritas sekolah.`
                )
              }
              className="inline-flex w-full shrink-0 items-center justify-center gap-1 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#4B1FC4] shadow-md transition-transform hover:scale-[1.02] cursor-pointer sm:w-auto"
            >
              <span>Tanya Sekarang</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* ======================= MODAL: READER & INDEKS SEMANTIK ======================= */}
      {readerDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pembaca dokumen pengetahuan"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-start justify-between gap-3 border-b border-indigo-50 pb-3 dark:border-slate-800">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${categoryMeta(readerDoc.category).badgeCls}`}>
                    {categoryMeta(readerDoc.category).fullLabel}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                    {accessMeta(readerDoc.accessRole).label}
                  </span>
                </div>
                <h3 className="mt-1.5 text-base font-extrabold text-[#1E1748] dark:text-white">
                  {readerDoc.title}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Diperbarui: {formatShortDate(readerDoc.updatedAt)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup pembaca dokumen"
                onClick={() => {
                  setReaderDoc(null);
                  setConfirmIndexId(null);
                }}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 whitespace-pre-line rounded-2xl bg-[#F8F9FE] p-4 text-xs leading-relaxed text-slate-700 dark:bg-slate-900/70 dark:text-slate-200">
              {readerDoc.content}
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-indigo-50 pt-3 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleDownloadDoc(readerDoc)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-3 py-2 text-xs font-bold text-[#1E1748] hover:bg-indigo-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <Download className="h-3.5 w-3.5 text-[#5D2EE0]" />
                  <span>Unduh</span>
                </button>

                {confirmIndexId === readerDoc.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        const docId = readerDoc.id;
                        setConfirmIndexId(null);
                        void run(async () => {
                          const result = await api('/' + encodeURIComponent(docId) + '/index', {});
                          const okMsg = `${result.chunks} chunk berhasil diindeks untuk pencarian semantik AI.`;
                          setMessage(okMsg);
                          notify?.(okMsg, 'success');
                        });
                      }}
                      className="rounded-xl bg-[#5D2EE0] px-3 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      Konfirmasi Indeks
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmIndexId(null)}
                      className="rounded-xl border px-2.5 py-2 text-xs font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmIndexId(readerDoc.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Buat Indeks Semantik</span>
                  </button>
                )}
              </div>

              {canUseAI && onOpenAI && (
                <button
                  type="button"
                  onClick={() => {
                    const doc = readerDoc;
                    setReaderDoc(null);
                    onOpenAI(`Jelaskan dan rangkum poin penting dari dokumen "${doc.title}": ${doc.content.slice(0, 400)}`);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#5D2EE0] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] cursor-pointer"
                >
                  <span>Tanya AI</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================= MODAL: TAMBAH DOKUMEN PENGETAHUAN ======================= */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah dokumen pengetahuan sekolah"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <BookMarked className="h-4 w-4 text-[#5D2EE0]" />
                <span>Tambah Dokumen Pengetahuan</span>
              </h2>
              <button
                type="button"
                aria-label="Tutup form dokumen"
                onClick={() => setShowCreateModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-2.5 text-[11px] leading-relaxed text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              Dokumen ini menjadi referensi resmi sekolah &amp; Edumora AI. Jangan mencantumkan data pribadi sensitif siswa (UU PDP).
            </p>

            <form
              className="mt-3.5 space-y-3"
              onSubmit={e => {
                e.preventDefault();
                const form = e.currentTarget;
                const payload = Object.fromEntries(new FormData(form));
                void run(async () => {
                  await api('', payload);
                  form.reset();
                  setShowCreateModal(false);
                  const okMsg = 'Dokumen pengetahuan sekolah berhasil disimpan.';
                  setMessage(okMsg);
                  notify?.(okMsg, 'success');
                });
              }}
            >
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Judul Dokumen *
                </label>
                <input
                  name="title"
                  required
                  minLength={3}
                  maxLength={150}
                  placeholder="Contoh: Panduan Lengkap Pengelolaan PPDB"
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Kategori</label>
                  <select
                    name="category"
                    defaultValue="SOP"
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="SOP">SOP &amp; Alur Kerja</option>
                    <option value="CURRICULUM_GUIDE">Panduan Kurikulum</option>
                    <option value="POLICY">Kebijakan &amp; PDP</option>
                    <option value="REGULATION">Regulasi Sekolah</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Hak Akses</label>
                  <select
                    name="accessRole"
                    defaultValue="STAFF_ONLY"
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="ALL">Semua Warga Sekolah</option>
                    <option value="STAFF_ONLY">Guru &amp; Staf</option>
                    <option value="MANAGEMENT_ONLY">Khusus Pimpinan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Isi Panduan / Regulasi *
                </label>
                <textarea
                  name="content"
                  required
                  minLength={20}
                  maxLength={30000}
                  rows={4}
                  placeholder="Tuliskan prosedur, regulasi, atau langkah-langkah panduan secara ringkas dan jelas..."
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#5D2EE0] px-4 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Menyimpan…' : 'Simpan Dokumen'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CloudUpload,
  Database,
  Download,
  FileImage,
  FileText,
  Folder,
  FolderPlus,
  LayoutGrid,
  List as ListIcon,
  Lock,
  Monitor,
  MoreHorizontal,
  MoreVertical,
  RefreshCw,
  RotateCcw,
  Scale,
  Search,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { TabId } from '../app/navigation.ts';

export type MediaCategory =
  | 'KURIKULUM'
  | 'SOP'
  | 'REGULASI'
  | 'PANDUAN'
  | 'LAPORAN'
  | 'LAINNYA';

export type MediaAccessScope = 'ALL_STAFF' | 'MANAGEMENT_ONLY' | 'PUBLIC_LINK';

export interface MediaFileItem {
  id: string;
  name: string;
  contentType: string;
  size: number;
  sha256: string;
  createdBy: string;
  createdAt: string;
  deletedAt?: string;
  purgeAfter?: string;
  category?: MediaCategory;
  folder?: string;
  accessScope?: MediaAccessScope;
}

interface MediaPayload {
  files: MediaFileItem[];
  folders?: string[];
  usedBytes: number;
  quotaBytes: number;
  storageAdapter: string;
}

export interface MediaPanelProps {
  token: string;
  schoolId: string;
  schoolName?: string;
  canOpenWebsite?: boolean;
  canUseAI?: boolean;
  notify?: (msg: string, type?: 'success' | 'error') => void;
  onNavigate?: (tab: TabId) => void;
  onOpenAI?: (context: string) => void;
}

type CategoryFilter = 'ALL' | MediaCategory;
type StatusFilter = 'active' | 'archived' | 'all';
type SortMode = 'newest' | 'name' | 'size';

const CATEGORY_TILES: Array<{
  id: CategoryFilter;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  iconCls: string;
}> = [
  { id: 'ALL', label: 'Semua Dokumen', icon: Folder, iconCls: 'text-indigo-600 dark:text-indigo-400' },
  { id: 'KURIKULUM', label: 'Kurikulum', icon: BookOpen, iconCls: 'text-sky-600 dark:text-sky-400' },
  { id: 'SOP', label: 'SOP', icon: ShieldCheck, iconCls: 'text-indigo-600 dark:text-indigo-400' },
  { id: 'REGULASI', label: 'Regulasi', icon: Scale, iconCls: 'text-amber-600 dark:text-amber-400' },
  { id: 'PANDUAN', label: 'Panduan', icon: FileText, iconCls: 'text-violet-600 dark:text-violet-400' },
  { id: 'LAPORAN', label: 'Laporan', icon: BarChart3, iconCls: 'text-fuchsia-600 dark:text-fuchsia-400' },
  { id: 'LAINNYA', label: 'Lainnya', icon: MoreHorizontal, iconCls: 'text-slate-600 dark:text-slate-300' },
];

function categoryLabel(cat?: string): string {
  switch (cat) {
    case 'KURIKULUM':
      return 'Kurikulum';
    case 'SOP':
      return 'SOP';
    case 'REGULASI':
      return 'Regulasi';
    case 'PANDUAN':
      return 'Panduan';
    case 'LAPORAN':
      return 'Laporan';
    default:
      return 'Lainnya';
  }
}

function accessScopeLabel(scope?: string): string {
  if (scope === 'MANAGEMENT_ONLY') return 'Khusus Pimpinan';
  if (scope === 'PUBLIC_LINK') return 'Tautan Publik';
  return 'Semua Staf';
}

function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

function formatStorageMb(bytes: number): string {
  const mb = bytes / 1048576;
  if (mb === 0) return '0 MB';
  if (mb < 1) return `${mb.toFixed(2).replace('.', ',')} MB`;
  return `${Math.round(mb).toLocaleString('id-ID')} MB`;
}

function formatShortDateTime(iso?: string): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const datePart = d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  const timePart = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  return `${datePart}, ${timePart}`;
}

function fileExtensionLabel(contentType: string, name: string): string {
  if (contentType === 'application/pdf' || name.toLowerCase().endsWith('.pdf')) return 'PDF';
  if (contentType === 'image/png' || name.toLowerCase().endsWith('.png')) return 'PNG';
  if (contentType === 'image/jpeg' || /\.(jpg|jpeg)$/i.test(name)) return 'JPG';
  return 'DOC';
}

/* Bespoke Inline SVG Illustrations (No external image URLs) */
const VaultHeroIllustration: React.FC = () => (
  <svg
    viewBox="0 0 210 112"
    className="w-32 sm:w-44 md:w-48 h-auto shrink-0 select-none"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="vaultFolderGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
      <linearGradient id="vaultLockGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#7C3AED" />
        <stop offset="100%" stopColor="#4F46E5" />
      </linearGradient>
    </defs>
    {/* Back Paper Sheet */}
    <rect x="66" y="14" width="54" height="68" rx="8" fill="#FFFFFF" transform="rotate(-6 93 48)" />
    <rect x="78" y="26" width="28" height="4.5" rx="2" fill="#CBD5E1" transform="rotate(-6 92 28)" />
    <rect x="79" y="36" width="32" height="4.5" rx="2" fill="#E2E8F0" transform="rotate(-6 95 38)" />
    <rect x="80" y="46" width="22" height="4.5" rx="2" fill="#E2E8F0" transform="rotate(-6 91 48)" />
    {/* Photo Card */}
    <rect x="122" y="16" width="54" height="44" rx="9" fill="#FFFFFF" transform="rotate(8 149 38)" />
    <rect x="128" y="22" width="42" height="32" rx="5" fill="#DBEAFE" transform="rotate(8 149 38)" />
    <circle cx="155" cy="31" r="4" fill="#60A5FA" />
    <path d="M126 51 L139 39 L148 47 L156 41 L167 54 L126 54 Z" fill="#3B82F6" />
    {/* Video Card */}
    <rect x="136" y="56" width="46" height="36" rx="8" fill="#FFFFFF" transform="rotate(6 159 74)" />
    <polygon points="154,67 167,74 154,81" fill="#F97316" />
    {/* Golden Folder */}
    <path d="M22 38 C22 33 26 30 31 30 H62 L71 39 H116 C121 39 125 43 125 48 V92 C125 97 121 101 116 101 H31 C26 101 22 97 22 92 Z" fill="url(#vaultFolderGrad)" />
    <rect x="22" y="46" width="103" height="55" rx="10" fill="#FBBF24" fillOpacity="0.45" />
    {/* Security Lock Badge */}
    <circle cx="128" cy="84" r="22" fill="url(#vaultLockGrad)" stroke="#FFFFFF" strokeWidth="3" />
    <path d="M121 82 V76 C121 72 124 69 128 69 C132 69 135 72 135 76 V82" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
    <rect x="118" y="81" width="20" height="15" rx="4" fill="#FFFFFF" />
    <circle cx="128" cy="88" r="2.2" fill="#4F46E5" />
  </svg>
);

const VaultAiRobotSvg: React.FC = () => (
  <svg viewBox="0 0 96 96" className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 select-none" aria-hidden="true">
    <defs>
      <linearGradient id="vaultAiBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#E0E7FF" />
      </linearGradient>
    </defs>
    <circle cx="48" cy="50" r="38" fill="#FFFFFF" fillOpacity="0.14" />
    <line x1="48" y1="14" x2="48" y2="25" stroke="#E0E7FF" strokeWidth="3.5" strokeLinecap="round" />
    <circle cx="48" cy="12" r="4.5" fill="#FDE047" />
    <rect x="22" y="24" width="52" height="36" rx="16" fill="url(#vaultAiBody)" />
    <rect x="29" y="31" width="38" height="22" rx="10" fill="#1E1B4B" />
    <circle cx="41" cy="41" r="3.6" fill="#38BDF8" />
    <circle cx="55" cy="41" r="3.6" fill="#38BDF8" />
    <path d="M42 47 Q48 51 54 47" stroke="#38BDF8" strokeWidth="2.2" fill="none" strokeLinecap="round" />
    <rect x="16" y="36" width="6" height="12" rx="3" fill="#C4B5FD" />
    <rect x="74" y="36" width="6" height="12" rx="3" fill="#C4B5FD" />
    <rect x="30" y="62" width="36" height="22" rx="10" fill="url(#vaultAiBody)" />
    <circle cx="48" cy="73" r="5" fill="#6D41F7" />
    <path d="M70 67 Q83 58 80 46" stroke="#E0E7FF" strokeWidth="7" fill="none" strokeLinecap="round" />
    <circle cx="80" cy="45" r="4" fill="#FFFFFF" />
  </svg>
);

export default function MediaPanel({
  token,
  schoolId,
  schoolName = 'Sekolah',
  canOpenWebsite = false,
  canUseAI = false,
  notify,
  onNavigate,
  onOpenAI,
}: MediaPanelProps) {
  const [data, setData] = useState<MediaPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Filters & view state
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('ALL');
  const [folderFilter, setFolderFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('active');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [viewMode, setViewMode] = useState<'list' | 'grid'>('list');
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [confirmArchiveId, setConfirmArchiveId] = useState<string | null>(null);

  // Modals
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [accessModalOpen, setAccessModalOpen] = useState(false);
  const [detailFile, setDetailFile] = useState<MediaFileItem | null>(null);

  // Form states
  const [uploadCategory, setUploadCategory] = useState<MediaCategory>('KURIKULUM');
  const [uploadFolder, setUploadFolder] = useState('Dokumen Umum');
  const [uploadScope, setUploadScope] = useState<MediaAccessScope>('ALL_STAFF');
  const [newFolderName, setNewFolderName] = useState('');
  const [editCategory, setEditCategory] = useState<MediaCategory>('LAINNYA');
  const [editFolder, setEditFolder] = useState('Dokumen Umum');
  const [editScope, setEditScope] = useState<MediaAccessScope>('ALL_STAFF');

  const base = '/api/v1/schools/' + encodeURIComponent(schoolId) + '/media';
  const headers = useMemo(() => ({ Authorization: 'Bearer ' + token }), [token]);

  const emit = (text: string, type: 'success' | 'error' = 'success') => {
    setMessage(text);
    notify?.(text, type);
  };

  const load = async () => {
    const r = await fetch(base, { headers });
    const j = await r.json();
    if (!r.ok) throw Error(j.error?.message || 'Media tidak tersedia');
    setData(j.data);
  };

  useEffect(() => {
    setData(null);
    setMessage('');
    setLoading(true);
    load()
      .catch(e => setMessage(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, [token, schoolId]);

  const files = data?.files || [];
  const folders = data?.folders || [
    'Dokumen Umum',
    'Kurikulum & Akademik',
    'SOP & Keselamatan',
    'Publikasi & PPDB',
  ];

  const activeCount = useMemo(() => files.filter(f => !f.deletedAt).length, [files]);
  const archivedCount = useMemo(() => files.filter(f => Boolean(f.deletedAt)).length, [files]);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = files.filter(f => {
      if (statusFilter === 'active' && f.deletedAt) return false;
      if (statusFilter === 'archived' && !f.deletedAt) return false;
      if (categoryFilter !== 'ALL' && (f.category || 'LAINNYA') !== categoryFilter) return false;
      if (folderFilter !== 'ALL' && (f.folder || 'Dokumen Umum') !== folderFilter) return false;
      if (q) {
        const hay = `${f.name} ${f.folder || ''} ${categoryLabel(f.category)}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortMode === 'name') return a.name.localeCompare(b.name, 'id');
      if (sortMode === 'size') return b.size - a.size;
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
  }, [files, statusFilter, categoryFilter, folderFilter, searchQuery, sortMode]);

  const usedBytes = data?.usedBytes ?? 0;
  const quotaBytes = data?.quotaBytes ?? 20 * 1024 * 1024 * 1024;
  const pct = Math.min(100, Math.round((usedBytes / Math.max(1, quotaBytes)) * 100));

  const handleDownload = async (f: MediaFileItem) => {
    try {
      const r = await fetch(base + '/' + encodeURIComponent(f.id), { headers });
      if (!r.ok) throw Error('Unduhan gagal');
      const url = URL.createObjectURL(await r.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = f.name;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      emit(err instanceof Error ? err.message : String(err), 'error');
    }
  };

  const handleArchive = async (fileId: string) => {
    setConfirmArchiveId(null);
    setBusy(true);
    try {
      const r = await fetch(base + '/' + encodeURIComponent(fileId) + '/archive', {
        method: 'POST',
        headers,
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(j.error?.message || 'Gagal mengarsipkan dokumen');
      emit('Dokumen dipindahkan ke arsip retensi aman.');
      await load();
      if (detailFile?.id === fileId) setDetailFile(null);
    } catch (err) {
      emit(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (fileId: string) => {
    setBusy(true);
    try {
      const r = await fetch(base + '/' + encodeURIComponent(fileId) + '/restore', {
        method: 'POST',
        headers,
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(j.error?.message || 'Gagal memulihkan arsip');
      emit('Dokumen berhasil dipulihkan dari arsip.');
      await load();
      if (detailFile?.id === fileId) setDetailFile(null);
    } catch (err) {
      emit(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formEl = e.currentTarget;
    const file = new FormData(formEl).get('file');
    if (!(file instanceof File) || file.size > 5 * 1048576) {
      emit('Pilih file PDF, PNG, atau JPEG berukuran maksimum 5 MB.', 'error');
      return;
    }
    setBusy(true);
    try {
      const b = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const r = await fetch(base, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: file.name,
          contentType: file.type,
          base64: b,
          category: uploadCategory,
          folder: uploadFolder,
          accessScope: uploadScope,
        }),
      });
      const j = await r.json();
      if (!r.ok) throw Error(j.error?.message || 'Upload gagal');
      formEl.reset();
      setUploadModalOpen(false);
      emit('File tersimpan setelah pemeriksaan keamanan (magic-byte & antivirus).');
      await load();
    } catch (err) {
      emit(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim() || busy) return;
    setBusy(true);
    try {
      const r = await fetch(base + '/folders', {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newFolderName.trim() }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(j.error?.message || 'Gagal membuat folder');
      const created = j.data?.folder || newFolderName.trim();
      setNewFolderName('');
      setFolderModalOpen(false);
      setShowFilterBar(true);
      setFolderFilter(created);
      emit(`Folder "${created}" berhasil dibuat.`);
      await load();
    } catch (err) {
      emit(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handlePatchMetadata = async (
    fileId: string,
    patch: { category?: MediaCategory; folder?: string; accessScope?: MediaAccessScope },
    closeDetail = false,
  ) => {
    setBusy(true);
    try {
      const r = await fetch(base + '/' + encodeURIComponent(fileId), {
        method: 'PATCH',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw Error(j.error?.message || 'Gagal memperbarui metadata dokumen');
      emit('Pengaturan dokumen berhasil diperbarui.');
      await load();
      if (closeDetail) setDetailFile(null);
    } catch (err) {
      emit(err instanceof Error ? err.message : String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const openDetailModal = (f: MediaFileItem) => {
    setDetailFile(f);
    setEditCategory((f.category || 'LAINNYA') as MediaCategory);
    setEditFolder(f.folder || 'Dokumen Umum');
    setEditScope((f.accessScope || 'ALL_STAFF') as MediaAccessScope);
  };

  return (
    <div className="space-y-4 pb-6 max-w-6xl mx-auto">
      {/* 1. Purple Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#5B3DF5] via-[#6D41F7] to-[#7C3AED] px-4 py-4 sm:px-6 sm:py-5 text-white shadow-md shadow-indigo-500/20">
        <div
          className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl"
          aria-hidden="true"
        />
        <div className="relative flex items-center justify-between gap-3 sm:gap-5">
          <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-11 h-11 sm:w-13 sm:h-13 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center shrink-0">
              <CloudUpload className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold tracking-tight text-white leading-tight">
                Penyimpanan Dokumen Aman
              </h1>
              <p className="text-xs sm:text-sm text-indigo-100 mt-1 leading-snug max-w-xl">
                Simpan, kelola, dan bagikan dokumen sekolah dengan aman, terstruktur, dan terkendali.
              </p>
            </div>
          </div>
          <div className="hidden xs:block sm:block shrink-0">
            <VaultHeroIllustration />
          </div>
        </div>
      </section>

      {/* 3. Storage Capacity + 3 Quick Action Tiles Card */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 shadow-2xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Left: Capacity Info & Progress */}
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                  Kapasitas Penyimpanan
                </h2>
                {data?.storageAdapter === 'DEMO_STORAGE' && (
                  <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300 shrink-0">
                    Mode Demo
                  </span>
                )}
              </div>
              <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 tabular-nums">
                {formatStorageMb(usedBytes)}{' '}
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  / {formatStorageMb(quotaBytes)} ({pct}%)
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#5B3DF5] to-[#7C3AED] transition-all duration-300"
                  style={{ width: `${Math.max(usedBytes > 0 ? 3 : 0, pct)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Right: 3 Quick Action Tiles */}
          <div className="grid grid-cols-3 gap-2 md:w-auto md:min-w-[300px] shrink-0 md:border-l md:border-slate-100 md:dark:border-slate-800 md:pl-4">
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="min-h-[68px] px-2.5 py-2 rounded-xl bg-indigo-50/75 dark:bg-indigo-950/40 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/70 border border-indigo-100 dark:border-indigo-900/60 flex flex-col items-center justify-center text-center gap-1 transition-colors cursor-pointer"
            >
              <Upload className="w-4.5 h-4.5 text-[#5B3DF5] dark:text-indigo-400 shrink-0" />
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
                Unggah Dokumen
              </span>
            </button>

            <button
              type="button"
              onClick={() => setFolderModalOpen(true)}
              className="min-h-[68px] px-2.5 py-2 rounded-xl bg-indigo-50/75 dark:bg-indigo-950/40 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/70 border border-indigo-100 dark:border-indigo-900/60 flex flex-col items-center justify-center text-center gap-1 transition-colors cursor-pointer"
            >
              <FolderPlus className="w-4.5 h-4.5 text-[#5B3DF5] dark:text-indigo-400 shrink-0" />
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
                Buat Folder
              </span>
            </button>

            <button
              type="button"
              onClick={() => setAccessModalOpen(true)}
              className="min-h-[68px] px-2.5 py-2 rounded-xl bg-indigo-50/75 dark:bg-indigo-950/40 hover:bg-indigo-100/80 dark:hover:bg-indigo-950/70 border border-indigo-100 dark:border-indigo-900/60 flex flex-col items-center justify-center text-center gap-1 transition-colors cursor-pointer"
            >
              <Settings className="w-4.5 h-4.5 text-[#5B3DF5] dark:text-indigo-400 shrink-0" />
              <span className="text-[11px] font-bold text-slate-800 dark:text-slate-100 leading-tight">
                Kelola Akses
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Inline Status Notification */}
      {message && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/90 px-3.5 py-2.5 text-xs font-medium text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200"
        >
          <span>{message}</span>
          <button
            type="button"
            onClick={() => setMessage('')}
            aria-label="Tutup pemberitahuan"
            className="p-1 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/60 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4. Search + Filter + Category Dropdown Row */}
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Cari dokumen atau folder..."
            aria-label="Cari dokumen atau folder"
            className="w-full min-h-[42px] pl-10 pr-3.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <button
          type="button"
          onClick={() => setShowFilterBar(v => !v)}
          aria-label="Tampilkan filter folder dan status arsip"
          aria-expanded={showFilterBar}
          className={`min-h-[42px] min-w-[42px] px-3 rounded-2xl border flex items-center justify-center gap-1.5 text-xs font-semibold shadow-2xs transition-colors cursor-pointer shrink-0 ${
            showFilterBar || folderFilter !== 'ALL' || statusFilter !== 'active'
              ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300'
              : 'bg-white dark:bg-slate-900 border-slate-200/80 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>

        <select
          value={categoryFilter}
          onChange={e => setCategoryFilter(e.target.value as CategoryFilter)}
          aria-label="Pilih kategori dokumen"
          className="min-h-[42px] px-3.5 py-2 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-500 shrink-0"
        >
          <option value="ALL">Semua Kategori</option>
          <option value="KURIKULUM">Kurikulum</option>
          <option value="SOP">SOP</option>
          <option value="REGULASI">Regulasi</option>
          <option value="PANDUAN">Panduan</option>
          <option value="LAPORAN">Laporan</option>
          <option value="LAINNYA">Lainnya</option>
        </select>
      </div>

      {/* Collapsible Folder & Archive Filter Strip */}
      {showFilterBar && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-3 border border-slate-200/70 dark:border-slate-800 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
              {(
                [
                  { id: 'active', label: `Aktif (${activeCount})` },
                  { id: 'archived', label: `Arsip (${archivedCount})` },
                  { id: 'all', label: `Semua (${files.length})` },
                ] as const
              ).map(st => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    statusFilter === st.id
                      ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-white shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {(folderFilter !== 'ALL' || categoryFilter !== 'ALL' || statusFilter !== 'active' || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setFolderFilter('ALL');
                  setCategoryFilter('ALL');
                  setStatusFilter('active');
                  setSearchQuery('');
                }}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Reset filter
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <button
              type="button"
              onClick={() => setFolderFilter('ALL')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                folderFilter === 'ALL'
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              Semua Folder
            </button>
            {folders.map(folderName => (
              <button
                key={folderName}
                type="button"
                onClick={() => setFolderFilter(folderName)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border flex items-center gap-1.5 transition-colors cursor-pointer ${
                  folderFilter === folderName
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Folder className="w-3.5 h-3.5 shrink-0" />
                <span>{folderName}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 5. Category Shortcut Tiles (Horizontal Scroll Mobile / 7-Col Desktop) */}
      <div
        role="tablist"
        aria-label="Filter kategori dokumen cepat"
        className="flex md:grid md:grid-cols-7 gap-2 overflow-x-auto no-scrollbar pb-1"
      >
        {CATEGORY_TILES.map(tile => {
          const Icon = tile.icon;
          const active = categoryFilter === tile.id;
          return (
            <button
              key={tile.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategoryFilter(tile.id)}
              className={`min-w-[88px] md:min-w-0 min-h-[72px] px-2.5 py-2.5 rounded-2xl flex flex-col items-center justify-center text-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-br from-[#5B3DF5] to-[#7C3AED] text-white shadow-md shadow-indigo-500/25'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-700 shadow-2xs'
              }`}
            >
              <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-white' : tile.iconCls}`} />
              <span className="text-[11px] font-semibold leading-tight">{tile.label}</span>
            </button>
          );
        })}
      </div>

      {/* 6. Daftar Dokumen Card */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/70 dark:border-slate-800 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
              Daftar Dokumen ({filteredFiles.length})
            </h2>
            {archivedCount > 0 && statusFilter === 'active' && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('archived');
                  setShowFilterBar(true);
                }}
                className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap cursor-pointer"
              >
                · {archivedCount} arsip
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={sortMode}
              onChange={e => setSortMode(e.target.value as SortMode)}
              aria-label="Urutkan daftar dokumen"
              className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="newest">Urutkan: Terbaru</option>
              <option value="name">Urutkan: Nama A–Z</option>
              <option value="size">Urutkan: Ukuran</option>
            </select>

            <div className="flex items-center p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="Tampilan daftar"
                aria-pressed={viewMode === 'list'}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[#6D41F7] text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <ListIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label="Tampilan kisi"
                aria-pressed={viewMode === 'grid'}
                className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                  viewMode === 'grid'
                    ? 'bg-[#6D41F7] text-white shadow-2xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
            <RefreshCw className="w-4 h-4 animate-spin text-indigo-600" />
            <span>Memuat arsip dokumen sekolah…</span>
          </div>
        ) : filteredFiles.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center space-y-2">
            <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Tidak ada dokumen yang cocok dengan filter saat ini.
            </p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('ALL');
                  setFolderFilter('ALL');
                  setStatusFilter('active');
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 cursor-pointer"
              >
                Tampilkan Semua
              </button>
              <button
                type="button"
                onClick={() => setUploadModalOpen(true)}
                className="px-3 py-1.5 rounded-lg bg-[#6D41F7] text-white text-xs font-semibold cursor-pointer"
              >
                Unggah Dokumen
              </button>
            </div>
          </div>
        ) : viewMode === 'list' ? (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredFiles.map(f => {
              const ext = fileExtensionLabel(f.contentType, f.name);
              const isPdf = ext === 'PDF';
              const isArchived = Boolean(f.deletedAt);
              return (
                <div
                  key={f.id}
                  className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Crisp File Type Icon */}
                    <div
                      className={`w-10 h-11 rounded-xl flex flex-col items-center justify-center shrink-0 border ${
                        isPdf
                          ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200/80 dark:border-rose-900 text-rose-600 dark:text-rose-400'
                          : 'bg-sky-50 dark:bg-sky-950/50 border-sky-200/80 dark:border-sky-900 text-sky-600 dark:text-sky-400'
                      }`}
                    >
                      {isPdf ? <FileText className="w-4 h-4" /> : <FileImage className="w-4 h-4" />}
                      <span className="text-[9px] font-extrabold leading-none mt-0.5">{ext}</span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => openDetailModal(f)}
                        className="text-left text-xs sm:text-sm font-bold text-slate-900 dark:text-white hover:text-indigo-600 dark:hover:text-indigo-400 truncate block max-w-full cursor-pointer"
                      >
                        {f.name}
                      </button>
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                        <span>{ext}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatFileSize(f.size)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatShortDateTime(f.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{categoryLabel(f.category)}</span>
                        {isArchived && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-amber-600 dark:text-amber-400">
                              Diarsipkan
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action Controls */}
                  <div className="flex items-center gap-1.5 sm:shrink-0 pl-[52px] sm:pl-0">
                    {!isArchived && (
                      <button
                        type="button"
                        onClick={() => handleDownload(f)}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-indigo-50/80 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-950 text-[#5B3DF5] dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/80 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh</span>
                      </button>
                    )}

                    {confirmArchiveId === f.id && !isArchived ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleArchive(f.id)}
                          className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                        >
                          Konfirmasi
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmArchiveId(null)}
                          className="min-h-[36px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : isArchived ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRestore(f.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Pulihkan</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmArchiveId(f.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                      >
                        <Archive className="w-3.5 h-3.5" />
                        <span>Arsipkan</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openDetailModal(f)}
                      aria-label={`Detail dan pengaturan ${f.name}`}
                      className="min-h-[36px] min-w-[36px] rounded-xl bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center cursor-pointer"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredFiles.map(f => {
              const ext = fileExtensionLabel(f.contentType, f.name);
              const isPdf = ext === 'PDF';
              const isArchived = Boolean(f.deletedAt);
              return (
                <div
                  key={f.id}
                  className="rounded-xl p-3.5 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/80 flex flex-col justify-between gap-3"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div
                      className={`w-10 h-11 rounded-xl flex flex-col items-center justify-center shrink-0 border ${
                        isPdf
                          ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200/80 text-rose-600'
                          : 'bg-sky-50 dark:bg-sky-950/50 border-sky-200/80 text-sky-600'
                      }`}
                    >
                      {isPdf ? <FileText className="w-4 h-4" /> : <FileImage className="w-4 h-4" />}
                      <span className="text-[9px] font-extrabold leading-none mt-0.5">{ext}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => openDetailModal(f)}
                        className="text-left text-xs font-bold text-slate-900 dark:text-white line-clamp-2 hover:text-indigo-600 cursor-pointer"
                      >
                        {f.name}
                      </button>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                        {formatFileSize(f.size)} · {categoryLabel(f.category)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                    {!isArchived ? (
                      <button
                        type="button"
                        onClick={() => handleDownload(f)}
                        className="text-xs font-semibold text-[#5B3DF5] dark:text-indigo-400 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Unduh
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRestore(f.id)}
                        className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Pulihkan
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openDetailModal(f)}
                      className="text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-indigo-600 cursor-pointer"
                    >
                      Detail
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 7. Bottom 2-Column Row: Keamanan & Kontrol Akses + Edumora AI */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Keamanan & Kontrol Akses */}
        <section className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/70 dark:border-slate-800 shadow-2xs flex flex-col justify-between gap-3">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <ShieldCheck className="w-4.5 h-4.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  Keamanan &amp; Kontrol Akses
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAccessModalOpen(true)}
                className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Atur Akses
              </button>
            </div>

            <ul className="space-y-2.5">
              {[
                'Penyimpanan terenkripsi & pemindaian antivirus',
                'Atur hak akses per peran dan dokumen',
                'Riwayat aktivitas dokumen tercatat di audit',
                'Isolasi data ketat setiap sekolah & yayasan',
              ].map(point => (
                <li
                  key={point}
                  className="flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Edumora AI Card */}
        <section className="lg:col-span-6 relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#5B3DF5] via-[#6D41F7] to-[#7C3AED] p-4 sm:p-5 text-white shadow-md shadow-indigo-500/20 flex items-center justify-between gap-3">
          <div
            className="pointer-events-none absolute -right-6 -bottom-10 w-36 h-36 rounded-full bg-white/10 blur-2xl"
            aria-hidden="true"
          />
          <VaultAiRobotSvg />
          <div className="relative flex-1 min-w-0 space-y-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
              <h2 className="text-base font-bold text-white leading-tight">Edumora AI</h2>
            </div>
            <p className="text-xs text-indigo-100 leading-relaxed">
              Bantu mengelola dokumen, mencari referensi, dan meringkas isi dokumen.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  if (canUseAI && onOpenAI) {
                    onOpenAI(`Penyimpanan Dokumen Aman (${schoolName})`);
                  } else {
                    setUploadModalOpen(true);
                  }
                }}
                className="min-h-[40px] px-4 py-2 rounded-full bg-white hover:bg-indigo-50 text-[#5B3DF5] text-xs font-bold shadow-sm inline-flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>Coba Sekarang</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* ================================================================= */}
      {/* MODAL 1: UNGGAH DOKUMEN AMAN                                      */}
      {/* ================================================================= */}
      {uploadModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setUploadModalOpen(false)}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Unggah dokumen aman"
            onClick={e => e.stopPropagation()}
            onSubmit={handleUploadSubmit}
            className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Unggah Dokumen Sekolah
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Format PDF, PNG, atau JPEG (maksimum 5 MB).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                aria-label="Tutup form unggah dokumen"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Pilih Berkas *
                </label>
                <input
                  type="file"
                  name="file"
                  accept="application/pdf,image/png,image/jpeg"
                  required
                  className="block w-full text-xs text-slate-600 dark:text-slate-300 p-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 file:mr-3 file:rounded-lg file:border-0 file:bg-[#6D41F7] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kategori
                  </label>
                  <select
                    value={uploadCategory}
                    onChange={e => setUploadCategory(e.target.value as MediaCategory)}
                    className="w-full min-h-[40px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="KURIKULUM">Kurikulum</option>
                    <option value="SOP">SOP</option>
                    <option value="REGULASI">Regulasi</option>
                    <option value="PANDUAN">Panduan</option>
                    <option value="LAPORAN">Laporan</option>
                    <option value="LAINNYA">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Folder Tujuan
                  </label>
                  <select
                    value={uploadFolder}
                    onChange={e => setUploadFolder(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    {folders.map(fl => (
                      <option key={fl} value={fl}>
                        {fl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Hak Akses Dokumen
                </label>
                <select
                  value={uploadScope}
                  onChange={e => setUploadScope(e.target.value as MediaAccessScope)}
                  className="w-full min-h-[40px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="ALL_STAFF">Semua Staf &amp; Guru Sekolah</option>
                  <option value="MANAGEMENT_ONLY">Khusus Pimpinan &amp; Admin</option>
                  <option value="PUBLIC_LINK">Tautan Publik Sekolah</option>
                </select>
              </div>

              <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900 flex items-start gap-2 text-[11px] text-emerald-900 dark:text-emerald-200">
                <Lock className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Setiap unggahan diverifikasi magic-byte, checksum SHA-256, dan pemindaian antivirus otomatis.
                </span>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7C3AED] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {busy ? 'Mengunggah…' : 'Unggah Dokumen'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 2: BUAT FOLDER DOKUMEN                                      */}
      {/* ================================================================= */}
      {folderModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setFolderModalOpen(false)}
        >
          <form
            role="dialog"
            aria-modal="true"
            aria-label="Buat folder dokumen"
            onClick={e => e.stopPropagation()}
            onSubmit={handleCreateFolder}
            className="w-full sm:max-w-sm bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Buat Folder Baru
              </h3>
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                aria-label="Tutup form folder"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Folder *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  placeholder="Contoh: Arsip Akreditasi 2026"
                  value={newFolderName}
                  onChange={e => setNewFolderName(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Folder aktif saat ini: {folders.join(', ')}.
              </p>
            </div>
            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFolderModalOpen(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={busy || newFolderName.trim().length < 2}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7C3AED] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                Simpan Folder
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 3: KELOLA AKSES DOKUMEN                                     */}
      {/* ================================================================= */}
      {accessModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setAccessModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Kelola akses dokumen"
            onClick={e => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[88vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Kelola Akses Dokumen
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Atur cakupan visibilitas untuk setiap dokumen aktif di {schoolName}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAccessModalOpen(false)}
                aria-label="Tutup kelola akses"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {files.filter(f => !f.deletedAt).length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Belum ada dokumen aktif untuk diatur hak aksesnya.
                </p>
              ) : (
                files
                  .filter(f => !f.deletedAt)
                  .map(f => (
                    <div key={f.id} className="py-3 first:pt-1 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {f.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {f.folder || 'Dokumen Umum'} · {categoryLabel(f.category)}
                        </div>
                      </div>
                      <select
                        value={f.accessScope || 'ALL_STAFF'}
                        disabled={busy}
                        aria-label={`Hak akses untuk ${f.name}`}
                        onChange={e =>
                          handlePatchMetadata(f.id, {
                            accessScope: e.target.value as MediaAccessScope,
                          })
                        }
                        className="min-h-[36px] px-2.5 py-1 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 shrink-0"
                      >
                        <option value="ALL_STAFF">Semua Staf</option>
                        <option value="MANAGEMENT_ONLY">Khusus Pimpinan</option>
                        <option value="PUBLIC_LINK">Tautan Publik</option>
                      </select>
                    </div>
                  ))
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => setAccessModalOpen(false)}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7C3AED] text-white text-xs font-bold cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* MODAL 4: DETAIL & PENGATURAN DOKUMEN                              */}
      {/* ================================================================= */}
      {detailFile && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDetailFile(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Detail dokumen"
            onClick={e => e.stopPropagation()}
            className="w-full sm:max-w-md max-h-[90vh] bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {detailFile.name}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {fileExtensionLabel(detailFile.contentType, detailFile.name)} ·{' '}
                  {formatFileSize(detailFile.size)} · {formatShortDateTime(detailFile.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailFile(null)}
                aria-label="Tutup detail dokumen"
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3.5">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Integritas Berkas (SHA-256)
                </div>
                <div className="text-[11px] font-mono text-slate-700 dark:text-slate-200 break-all">
                  {detailFile.sha256}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Kategori
                  </label>
                  <select
                    value={editCategory}
                    onChange={e => setEditCategory(e.target.value as MediaCategory)}
                    className="w-full min-h-[40px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    <option value="KURIKULUM">Kurikulum</option>
                    <option value="SOP">SOP</option>
                    <option value="REGULASI">Regulasi</option>
                    <option value="PANDUAN">Panduan</option>
                    <option value="LAPORAN">Laporan</option>
                    <option value="LAINNYA">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Folder
                  </label>
                  <select
                    value={editFolder}
                    onChange={e => setEditFolder(e.target.value)}
                    className="w-full min-h-[40px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                  >
                    {folders.map(fl => (
                      <option key={fl} value={fl}>
                        {fl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Hak Akses ({accessScopeLabel(editScope)})
                </label>
                <select
                  value={editScope}
                  onChange={e => setEditScope(e.target.value as MediaAccessScope)}
                  className="w-full min-h-[40px] px-3 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  <option value="ALL_STAFF">Semua Staf &amp; Guru</option>
                  <option value="MANAGEMENT_ONLY">Khusus Pimpinan</option>
                  <option value="PUBLIC_LINK">Tautan Publik</option>
                </select>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {!detailFile.deletedAt ? (
                  <button
                    type="button"
                    onClick={() => handleDownload(detailFile)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> Unduh
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleRestore(detailFile.id)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Pulihkan
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  handlePatchMetadata(
                    detailFile.id,
                    { category: editCategory, folder: editFolder, accessScope: editScope },
                    true,
                  )
                }
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7C3AED] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

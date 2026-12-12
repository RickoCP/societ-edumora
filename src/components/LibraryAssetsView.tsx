import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Box,
  RotateCcw,
  Plus,
  RefreshCw,
  AlertTriangle,
  Pencil,
  Trash2,
  X,
  Search,
  Calendar,
  MapPin,
  Bookmark,
  CheckCircle2,
  Clock,
  Layers,
  Laptop,
  Microscope,
  Armchair,
  Bus,
} from 'lucide-react';
import { BookCoverIllustration } from './StudentPortalViews.tsx';

function getBookCoverId(title: string, category: string): string {
  const t = (title + ' ' + category).toLowerCase();
  if (t.includes('matematika') || t.includes('pecahan') || t.includes('hitung') || t.includes('gasing')) return 'matematika';
  if (t.includes('langit') || t.includes('tata surya') || t.includes('antariksa') || t.includes('astronomi')) return 'langit';
  if (t.includes('kebun') || t.includes('tumbuhan') || t.includes('tanaman') || t.includes('botani')) return 'tumbuhan';
  if (t.includes('hewan') || t.includes('dinosaurus') || t.includes('fauna')) return 'hewan';
  if (t.includes('pahlawan') || t.includes('ki hajar') || t.includes('biografi') || t.includes('pancasila')) return 'pahlawan';
  if (t.includes('bumi') || t.includes('coding') || t.includes('teknologi') || t.includes('sains') || t.includes('scratch')) return 'bumi';
  if (t.includes('nusantara') || t.includes('atlas') || t.includes('sejarah') || t.includes('budaya') || t.includes('laskar') || t.includes('kamus') || t.includes('bahasa')) return 'nusantara';
  return 'kebun';
}

function getTodayWibYmd(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function formatDateId(ymd?: string): string {
  if (!ymd) return '—';
  const parsed = new Date(`${ymd.slice(0, 10)}T00:00:00+07:00`);
  if (Number.isNaN(parsed.getTime())) return ymd;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Jakarta',
  }).format(parsed);
}

function getLoanTiming(loan: any, todayYmd: string) {
  const isReturned = String(loan.status || '').toUpperCase() === 'RETURNED';
  if (isReturned) {
    return { isReturned: true, isOverdue: false, overdueDays: 0, remainingDays: 0 };
  }
  const due = String(loan.dueDate || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) {
    const flagged = String(loan.status || '').toUpperCase() === 'OVERDUE';
    return { isReturned: false, isOverdue: flagged, overdueDays: 0, remainingDays: 0 };
  }
  const todayMs = Date.parse(`${todayYmd}T00:00:00Z`);
  const dueMs = Date.parse(`${due}T00:00:00Z`);
  const diffDays = Math.round((todayMs - dueMs) / 86400000);
  if (diffDays > 0 || String(loan.status || '').toUpperCase() === 'OVERDUE') {
    return { isReturned: false, isOverdue: true, overdueDays: Math.max(1, diffDays), remainingDays: 0 };
  }
  return { isReturned: false, isOverdue: false, overdueDays: 0, remainingDays: Math.abs(diffDays) };
}

function formatRp(amount: number) {
  return `Rp${Math.round(Number(amount || 0)).toLocaleString('id-ID')}`;
}

function assetCategoryMeta(cat?: string) {
  switch (String(cat || '').toUpperCase()) {
    case 'IT_EQUIPMENT':
      return { label: 'IT & Elektronik', Icon: Laptop, tint: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/50 dark:text-indigo-300' };
    case 'LAB_INSTRUMENT':
      return { label: 'Alat Lab', Icon: Microscope, tint: 'bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300' };
    case 'FURNITURE':
      return { label: 'Furnitur & Ruang', Icon: Armchair, tint: 'bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300' };
    case 'VEHICLE':
      return { label: 'Kendaraan', Icon: Bus, tint: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300' };
    default:
      return { label: cat || 'Sarpras', Icon: Box, tint: 'bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-300' };
  }
}

function assetConditionMeta(cond?: string) {
  switch (String(cond || '').toUpperCase()) {
    case 'EXCELLENT':
      return { label: 'Sangat Baik', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800' };
    case 'GOOD':
      return { label: 'Baik', cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800' };
    case 'REPAIR_NEEDED':
      return { label: 'Perlu Perawatan', cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800' };
    case 'DAMAGED':
      return { label: 'Rusak Berat', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800' };
    default:
      return { label: cond || 'Tercatat', cls: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' };
  }
}

function LibraryGlobeIllustration({ className = 'w-28 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 120" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="libBook1" x1="20" y1="88" x2="108" y2="108" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="libBook2" x1="28" y1="68" x2="112" y2="88" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60A5FA" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="libTablet" x1="118" y1="36" x2="164" y2="104" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F5F3FF" />
          <stop offset="1" stopColor="#C4B5FD" />
        </linearGradient>
      </defs>
      {/* Decorative leaves */}
      <ellipse cx="32" cy="54" rx="13" ry="22" transform="rotate(-24 32 54)" fill="#4ADE80" fillOpacity="0.85" />
      <ellipse cx="48" cy="48" rx="10" ry="18" transform="rotate(-6 48 48)" fill="#22C55E" fillOpacity="0.85" />
      {/* Tablet / E-Reader */}
      <rect x="116" y="34" width="48" height="68" rx="10" transform="rotate(8 116 34)" fill="url(#libTablet)" stroke="#EDE9FE" strokeWidth="2" />
      <rect x="122" y="42" width="35" height="50" rx="6" transform="rotate(8 122 42)" fill="#6D28D9" fillOpacity="0.35" />
      {/* Globe */}
      <circle cx="96" cy="42" r="24" fill="#38BDF8" />
      <path d="M84 26C91 29 94 37 89 44C84 50 92 56 101 55C108 54 114 48 117 42C111 36 106 28 98 22C93 21 88 22 84 26Z" fill="#4ADE80" />
      <path d="M74 52C82 67 109 68 118 52" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <rect x="92" y="64" width="8" height="10" rx="2" fill="#F59E0B" />
      <rect x="82" y="72" width="28" height="6" rx="3" fill="#FBBF24" />
      {/* Stacked books */}
      <rect x="24" y="74" width="84" height="16" rx="5" fill="url(#libBook2)" />
      <rect x="30" y="78" width="70" height="8" rx="3" fill="#EFF6FF" />
      <rect x="18" y="90" width="94" height="18" rx="6" fill="url(#libBook1)" />
      <rect x="26" y="95" width="78" height="8" rx="3" fill="#FEFCE8" />
      <rect x="90" y="84" width="44" height="22" rx="6" fill="#A78BFA" />
      <rect x="96" y="90" width="32" height="10" rx="3" fill="#F5F3FF" />
    </svg>
  );
}

interface LibraryAssetsViewProps {
  planModules: string[];
  token: string;
  schoolId: string;
  userRole?: string;
  notify: (msg: string, type?: 'success' | 'error') => void;
  books?: any[];
  assets?: any[];
  onRefresh?: () => void;
}

export default function LibraryAssetsView({
  planModules,
  token,
  schoolId,
  userRole = 'SCHOOL_PRINCIPAL',
  notify,
  books: propBooks = [],
  assets: propAssets = [],
  onRefresh,
}: LibraryAssetsViewProps) {
  const isStudent = userRole === 'STUDENT';
  const isLibrarian = userRole === 'LIBRARIAN';
  const isAdminRole = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(userRole);

  const hasLibraryModule = planModules.includes('M17');
  const hasAssetsModule = planModules.includes('M18');
  const canViewAssets = hasAssetsModule && isAdminRole;
  const canManageBooks = hasLibraryModule && (isAdminRole || isLibrarian);
  const canManageCirculation = hasLibraryModule && (isAdminRole || isLibrarian);
  const canManageAssets = canViewAssets;

  const [activeTab, setActiveTab] = useState<'library' | 'assets'>(hasLibraryModule ? 'library' : 'assets');
  const [books, setBooks] = useState<any[]>(propBooks);
  const [assets, setAssets] = useState<any[]>(propAssets);
  const [loans, setLoans] = useState<any[]>([]);
  const [borrowers, setBorrowers] = useState<Array<{ id: string; fullName: string; nis: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  // Search & filters
  const [search, setSearch] = useState('');
  const [bookCategory, setBookCategory] = useState('ALL');
  const [assetCategory, setAssetCategory] = useState('ALL');
  const [loanFilter, setLoanFilter] = useState<'ACTIVE' | 'ALL'>('ACTIVE');

  // Detail bottom sheet & modals
  const [detailBook, setDetailBook] = useState<any | null>(null);
  const [borrowModalBook, setBorrowModalBook] = useState<any | null>(null);
  const [borrowStudentId, setBorrowStudentId] = useState('');
  const [borrowDays, setBorrowDays] = useState(7);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [showAddAssetModal, setShowAddAssetModal] = useState(false);
  const [editingBook, setEditingBook] = useState<any | null>(null);
  const [editingAsset, setEditingAsset] = useState<any | null>(null);
  const [confirmDeleteBookId, setConfirmDeleteBookId] = useState<string | null>(null);
  const [confirmDeleteAssetId, setConfirmDeleteAssetId] = useState<string | null>(null);

  const [newBookForm, setNewBookForm] = useState({
    title: '',
    author: '',
    publisher: '',
    isbn: '',
    category: 'Fiksi & Sastra',
    shelfLocation: 'Rak A-01',
    totalCopies: 5,
  });

  const [newAssetForm, setNewAssetForm] = useState({
    assetCode: '',
    name: '',
    category: 'IT_EQUIPMENT',
    roomName: '',
    condition: 'EXCELLENT',
    purchaseValue: 1500000,
  });

  const catalogRef = useRef<HTMLDivElement>(null);
  const loansRef = useRef<HTMLDivElement>(null);

  const scrollTo = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  useEffect(() => {
    if (propBooks.length > 0) setBooks(propBooks);
  }, [propBooks]);

  useEffect(() => {
    if (propAssets.length > 0) setAssets(propAssets);
  }, [propAssets]);

  useEffect(() => {
    if (!canViewAssets && activeTab === 'assets') setActiveTab('library');
  }, [canViewAssets, activeTab]);

  const apiFetch = async (path: string, init?: RequestInit) => {
    const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/${path}`, {
      ...init,
      headers: {
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        Authorization: `Bearer ${token}`,
        ...(init?.headers || {}),
      },
    });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(j.error?.message || 'Permintaan gagal');
    return j.data;
  };

  const loadWorkspace = async (silent = false) => {
    if (!token || !schoolId) return;
    if (!silent) setLoading(true);
    setErrorBanner('');
    try {
      const promises: Promise<any>[] = [
        hasLibraryModule ? apiFetch('library/books').catch(() => propBooks) : Promise.resolve(propBooks),
        hasLibraryModule ? apiFetch('library/my-loans').catch(() => []) : Promise.resolve([]),
        canManageCirculation ? apiFetch('library/borrowers').catch(() => []) : Promise.resolve([]),
        canViewAssets ? apiFetch('assets').catch(() => propAssets) : Promise.resolve([]),
      ];
      const [bookData, loanData, borrowerData, assetData] = await Promise.all(promises);
      if (Array.isArray(bookData)) setBooks(bookData);
      if (Array.isArray(loanData)) setLoans(loanData);
      if (canManageCirculation) {
        const list = Array.isArray(borrowerData) ? borrowerData : borrowerData?.students || [];
        setBorrowers(list);
        setBorrowStudentId(prev => (list.some((s: any) => s.id === prev) ? prev : list[0]?.id || ''));
      }
      if (canViewAssets && Array.isArray(assetData)) setAssets(assetData);
    } catch (e) {
      setErrorBanner(e instanceof Error ? e.message : 'Gagal memuat data perpustakaan dan aset.');
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, [schoolId, token, userRole]);

  const handleRefreshAll = async () => {
    await loadWorkspace();
    onRefresh?.();
  };

  // Real date-based loan timing & overdue detection
  const todayWib = getTodayWibYmd();
  const enrichedLoans = useMemo(() => {
    return loans
      .map(l => {
        const book = books.find(b => b.id === l.bookId);
        const timing = getLoanTiming(l, todayWib);
        return {
          ...l,
          title: l.title || book?.title || l.bookId,
          author: l.author || book?.author || '',
          category: l.category || book?.category || '',
          shelfLocation: l.shelfLocation || book?.shelfLocation || '',
          ...timing,
        };
      })
      .sort((a, b) => {
        if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
        if (a.isReturned !== b.isReturned) return a.isReturned ? 1 : -1;
        return String(a.dueDate || '').localeCompare(String(b.dueDate || ''));
      });
  }, [loans, books, todayWib]);

  const activeLoans = useMemo(() => enrichedLoans.filter(l => !l.isReturned), [enrichedLoans]);
  const overdueLoans = useMemo(() => activeLoans.filter(l => l.isOverdue), [activeLoans]);
  const displayedLoans = useMemo(
    () => (loanFilter === 'ACTIVE' ? activeLoans : enrichedLoans),
    [loanFilter, activeLoans, enrichedLoans]
  );

  // Real book categories derived dynamically from the 8 books
  const bookCategories = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of books) {
      const cat = String(b.category || 'Umum').trim();
      map.set(cat, (map.get(cat) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter(b => {
      const matchCat = bookCategory === 'ALL' || String(b.category || 'Umum').trim() === bookCategory;
      const matchQ =
        !q ||
        String(b.title || '').toLowerCase().includes(q) ||
        String(b.author || '').toLowerCase().includes(q) ||
        String(b.category || '').toLowerCase().includes(q) ||
        String(b.shelfLocation || '').toLowerCase().includes(q) ||
        String(b.isbn || '').toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [books, search, bookCategory]);

  // Real asset summaries & filters (Admin only)
  const assetSummary = useMemo(() => {
    const total = assets.length;
    const goodCount = assets.filter(a => ['EXCELLENT', 'GOOD'].includes(String(a.condition || '').toUpperCase())).length;
    const repairCount = assets.filter(a => ['REPAIR_NEEDED', 'DAMAGED'].includes(String(a.condition || '').toUpperCase())).length;
    const totalValue = assets.reduce((sum, a) => sum + Number(a.purchaseValue || 0), 0);
    return { total, goodCount, repairCount, totalValue };
  }, [assets]);

  const assetCategories = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of assets) {
      const cat = String(a.category || 'OTHER').toUpperCase();
      map.set(cat, (map.get(cat) || 0) + 1);
    }
    return Array.from(map.entries()).map(([code, count]) => ({ code, label: assetCategoryMeta(code).label, count }));
  }, [assets]);

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter(a => {
      const matchCat = assetCategory === 'ALL' || String(a.category || '').toUpperCase() === assetCategory;
      const matchQ =
        !q ||
        String(a.name || '').toLowerCase().includes(q) ||
        String(a.assetCode || '').toLowerCase().includes(q) ||
        String(a.roomName || '').toLowerCase().includes(q) ||
        assetCategoryMeta(a.category).label.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [assets, search, assetCategory]);

  // Mutations (staff / admin only)
  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageBooks) return;
    setIsSubmitting(true);
    try {
      await apiFetch('library/books', { method: 'POST', body: JSON.stringify(newBookForm) });
      notify(`Buku "${newBookForm.title}" berhasil ditambahkan.`, 'success');
      setShowAddBookModal(false);
      setNewBookForm({ title: '', author: '', publisher: '', isbn: '', category: 'Fiksi & Sastra', shelfLocation: 'Rak A-01', totalCopies: 5 });
      await handleRefreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menambah buku', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageBooks || !editingBook) return;
    setIsSubmitting(true);
    try {
      await apiFetch(`library/books/${encodeURIComponent(editingBook.id)}`, { method: 'PUT', body: JSON.stringify(editingBook) });
      notify(`Buku "${editingBook.title}" berhasil diperbarui.`, 'success');
      setEditingBook(null);
      setDetailBook(null);
      await handleRefreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memperbarui buku', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteBook = async (bookId: string, bookTitle: string) => {
    setConfirmDeleteBookId(null);
    if (!canManageBooks) return;
    try {
      await apiFetch(`library/books/${encodeURIComponent(bookId)}`, { method: 'DELETE' });
      notify(`Buku "${bookTitle}" berhasil dihapus.`, 'success');
      setDetailBook(null);
      await handleRefreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menghapus buku', 'error');
    }
  };

  const handleBorrowSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageCirculation || !borrowModalBook || !borrowStudentId) return;
    setIsSubmitting(true);
    try {
      await apiFetch('library/borrow', {
        method: 'POST',
        body: JSON.stringify({
          bookId: borrowModalBook.id,
          studentId: borrowStudentId,
          durationDays: Number(borrowDays) || 7,
        }),
      });
      notify(`Buku "${borrowModalBook.title}" berhasil dipinjamkan untuk ${borrowDays} hari.`, 'success');
      setBorrowModalBook(null);
      setDetailBook(null);
      await handleRefreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memproses peminjaman', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReturnLoan = async (loanId: string) => {
    if (!canManageCirculation) return;
    setIsSubmitting(true);
    try {
      await apiFetch('library/return', { method: 'POST', body: JSON.stringify({ loanId }) });
      notify('Buku berhasil dikembalikan dan stok eksemplar diperbarui.', 'success');
      await handleRefreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memproses pengembalian buku', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageAssets) return;
    setIsSubmitting(true);
    try {
      await apiFetch('assets', {
        method: 'POST',
        body: JSON.stringify({ ...newAssetForm, purchaseValue: Number(newAssetForm.purchaseValue) }),
      });
      notify(`Aset "${newAssetForm.name}" berhasil ditambahkan.`, 'success');
      setShowAddAssetModal(false);
      setNewAssetForm({ assetCode: '', name: '', category: 'IT_EQUIPMENT', roomName: '', condition: 'EXCELLENT', purchaseValue: 1500000 });
      await handleRefreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menambah aset', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageAssets || !editingAsset) return;
    setIsSubmitting(true);
    try {
      await apiFetch(`assets/${encodeURIComponent(editingAsset.id)}`, { method: 'PUT', body: JSON.stringify(editingAsset) });
      notify(`Aset "${editingAsset.name}" berhasil diperbarui.`, 'success');
      setEditingAsset(null);
      await handleRefreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memperbarui aset', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAsset = async (assetId: string, assetName: string) => {
    setConfirmDeleteAssetId(null);
    if (!canManageAssets) return;
    try {
      await apiFetch(`assets/${encodeURIComponent(assetId)}`, { method: 'DELETE' });
      notify(`Aset "${assetName}" berhasil dihapus.`, 'success');
      await handleRefreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menghapus aset', 'error');
    }
  };

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {/* 1. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B2ED6] via-[#6D3BE8] to-[#8C5CF7] text-white p-4 sm:p-5 shadow-lg shadow-indigo-500/15">
        <div className="absolute -right-8 -top-10 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-12 w-36 h-36 rounded-full bg-purple-300/15 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-xs flex items-center justify-center shrink-0 mt-0.5">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-tight text-white">
                {canViewAssets ? 'Pustaka & Aset' : 'Perpustakaan Sekolah'}
              </h1>
              <p className="text-xs sm:text-sm text-indigo-100/95 mt-1 leading-snug max-w-md">
                {canViewAssets
                  ? 'Koleksi buku perpustakaan, sirkulasi peminjaman, dan inventaris aset sekolah.'
                  : 'Jelajahi katalog buku perpustakaan dan pantau status peminjamanmu.'}
              </p>
            </div>
          </div>

          <div className="shrink-0 hidden min-[360px]:block">
            <LibraryGlobeIllustration className="w-24 h-20 sm:w-36 sm:h-24 drop-shadow-md" />
          </div>
        </div>
      </section>

      {/* 2. SEGMENTED MODE SWITCHER (Perpustakaan | Aset Sekolah for Admin, or Katalog | Peminjaman quick bar for Student/Librarian) */}
      <div className="flex items-center gap-2">
        {canViewAssets ? (
          <div className="grid grid-cols-2 gap-2 flex-1 bg-white dark:bg-[#141c28] p-1.5 rounded-2xl border border-indigo-100/90 dark:border-slate-800 shadow-2xs">
            <button
              type="button"
              onClick={() => {
                setActiveTab('library');
                setSearch('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'library'
                  ? 'bg-gradient-to-r from-[#5B2ED6] to-[#7C3AED] text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-indigo-50/70 dark:hover:bg-slate-800'
              }`}
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Perpustakaan ({books.length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('assets');
                setSearch('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeTab === 'assets'
                  ? 'bg-gradient-to-r from-[#5B2ED6] to-[#7C3AED] text-white shadow-xs'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-indigo-50/70 dark:hover:bg-slate-800'
              }`}
            >
              <Box className="w-4 h-4 shrink-0" />
              <span>Aset Sekolah ({assets.length})</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 flex-1 bg-white dark:bg-[#141c28] p-1.5 rounded-2xl border border-indigo-100/90 dark:border-slate-800 shadow-2xs">
            <button
              type="button"
              onClick={() => scrollTo(catalogRef)}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-gradient-to-r from-[#5B2ED6] to-[#7C3AED] text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
            >
              <BookOpen className="w-4 h-4 shrink-0" />
              <span>Katalog Buku ({books.length})</span>
            </button>
            <button
              type="button"
              onClick={() => scrollTo(loansRef)}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-[#F5F3FF] dark:bg-slate-800 text-[#2E1F7A] dark:text-indigo-200 hover:bg-indigo-100/80 text-xs sm:text-sm font-bold cursor-pointer"
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>Peminjaman ({activeLoans.length})</span>
              {overdueLoans.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold tabular-nums">
                  !
                </span>
              )}
            </button>
          </div>
        )}

        <button
          type="button"
          aria-label="Segarkan data pustaka dan aset"
          onClick={() => void handleRefreshAll()}
          disabled={loading}
          className="p-2.5 rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/90 dark:border-slate-800 text-[#5B2ED6] dark:text-indigo-300 hover:bg-indigo-50 cursor-pointer shrink-0 shadow-2xs disabled:opacity-50"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300 flex items-center justify-between gap-2"
        >
          <span>{errorBanner}</span>
          <button type="button" onClick={() => void handleRefreshAll()} className="underline font-bold shrink-0 cursor-pointer">
            Muat ulang
          </button>
        </div>
      )}

      {/* 3. OVERDUE WARNING BANNER (Explicitly highlights Laskar Pelangi overdue by dueDate!) */}
      {activeTab === 'library' && overdueLoans.length > 0 && (
        <section
          role="alert"
          aria-label="Peringatan keterlambatan pengembalian"
          className="rounded-2xl border border-rose-200 dark:border-rose-800/80 bg-rose-50/95 dark:bg-rose-950/35 p-3.5 flex items-start gap-3 text-rose-950 dark:text-rose-100"
        >
          <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0 mt-0.5">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs sm:text-sm font-extrabold text-rose-800 dark:text-rose-200">
                Peringatan Keterlambatan Pengembalian
              </span>
              <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold tabular-nums">
                {overdueLoans.length} buku terlambat
              </span>
            </div>
            <ul className="text-[11px] sm:text-xs text-rose-900/90 dark:text-rose-200/90 space-y-0.5">
              {overdueLoans.map(loan => (
                <li key={loan.id} className="leading-snug">
                  <strong>{loan.title}</strong>
                  {!isStudent && loan.studentName ? ` (${loan.studentName})` : ''} telah melewati jatuh tempo{' '}
                  <strong>{formatDateId(loan.dueDate)}</strong> ({loan.overdueDays} hari terlambat). Segera kembalikan ke perpustakaan.
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* 4. SEARCH BAR & REAL CATEGORY CHIPS */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Cari katalog"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={
              activeTab === 'library'
                ? 'Cari judul buku, penulis, kategori, atau lokasi rak…'
                : 'Cari nama aset, kode inventaris, atau ruangan…'
            }
            className="w-full rounded-2xl border border-indigo-100/90 dark:border-slate-800 bg-white dark:bg-[#141c28] pl-10 pr-4 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[#6D3BE8]/30"
          />
        </div>

        {activeTab === 'library' ? (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setBookCategory('ALL')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                bookCategory === 'ALL'
                  ? 'bg-[#5B2ED6] text-white shadow-2xs'
                  : 'bg-white dark:bg-[#141c28] border border-indigo-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50/70'
              }`}
            >
              Semua ({books.length})
            </button>
            {bookCategories.map(cat => (
              <button
                key={cat.name}
                type="button"
                onClick={() => setBookCategory(cat.name)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                  bookCategory === cat.name
                    ? 'bg-[#5B2ED6] text-white shadow-2xs'
                    : 'bg-white dark:bg-[#141c28] border border-indigo-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50/70'
                }`}
              >
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setAssetCategory('ALL')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                assetCategory === 'ALL'
                  ? 'bg-[#5B2ED6] text-white shadow-2xs'
                  : 'bg-white dark:bg-[#141c28] border border-indigo-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50/70'
              }`}
            >
              Semua ({assets.length})
            </button>
            {assetCategories.map(cat => (
              <button
                key={cat.code}
                type="button"
                onClick={() => setAssetCategory(cat.code)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                  assetCategory === cat.code
                    ? 'bg-[#5B2ED6] text-white shadow-2xs'
                    : 'bg-white dark:bg-[#141c28] border border-indigo-100 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50/70'
                }`}
              >
                {cat.label} ({cat.count})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 5. VIEW: PERPUSTAKAAN (KATALOG 8 BUKU + RIWAYAT PEMINJAMAN) */}
      {activeTab === 'library' && hasLibraryModule && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* LEFT / TOP (7 cols): KATALOG BUKU PERPUSTAKAAN */}
          <section
            ref={catalogRef}
            className="lg:col-span-7 bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#5B2ED6] dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white leading-tight">
                    Perpustakaan
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Katalog {books.length} buku koleksi sekolah beserta ketersediaan stok
                  </p>
                </div>
              </div>

              {canManageBooks && (
                <button
                  type="button"
                  onClick={() => setShowAddBookModal(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5B2ED6] hover:bg-[#4C22C2] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Buku</span>
                </button>
              )}
            </div>

            {filteredBooks.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Tidak ada buku yang cocok dengan pencarian Anda.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredBooks.map(book => {
                  const available = Number(book.availableCopies || 0);
                  const total = Number(book.totalCopies || 0);
                  return (
                    <article
                      key={book.id}
                      data-record-id={book.id}
                      className="rounded-2xl border border-indigo-100/80 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/60 hover:border-indigo-300 dark:hover:border-indigo-700 p-3 flex flex-col justify-between gap-2.5 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => setDetailBook(book)}
                        className="flex items-start gap-3 text-left min-w-0 w-full cursor-pointer"
                      >
                        <div className="w-12 h-16 rounded-xl overflow-hidden shrink-0 shadow-xs border border-indigo-100 dark:border-slate-700">
                          <BookCoverIllustration bookId={getBookCoverId(book.title, book.category)} className="w-full h-full" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-[#5B2ED6] dark:text-indigo-300">
                            {book.category || 'Umum'}
                          </span>
                          <h3 className="text-xs sm:text-sm font-extrabold text-[#1E164B] dark:text-white leading-snug line-clamp-2">
                            {book.title}
                          </h3>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate">
                            {book.author}
                          </p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-0.5">
                              <MapPin className="w-3 h-3 shrink-0" />
                              {book.shelfLocation || 'Rak Utama'}
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="pt-2 border-t border-indigo-100/70 dark:border-slate-800 flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-bold tabular-nums ${
                            available > 0
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                              : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                          }`}
                        >
                          {available > 0 ? `Tersedia ${available}/${total}` : `Habis (0/${total})`}
                        </span>

                        <div className="flex items-center gap-1">
                          {canManageBooks && (
                            <>
                              <button
                                type="button"
                                aria-label={`Edit ${book.title}`}
                                onClick={() => setEditingBook(book)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-[#5B2ED6] hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              {confirmDeleteBookId === book.id ? (
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteBook(book.id, book.title)}
                                    className="px-2 py-1 text-[10px] font-bold bg-rose-600 text-white rounded-md cursor-pointer"
                                  >
                                    Hapus
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteBookId(null)}
                                    className="px-2 py-1 text-[10px] font-semibold border border-slate-300 dark:border-slate-700 rounded-md cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  aria-label={`Hapus ${book.title}`}
                                  onClick={() => setConfirmDeleteBookId(book.id)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </>
                          )}

                          {canManageCirculation ? (
                            <button
                              type="button"
                              disabled={isSubmitting || available <= 0}
                              onClick={() => {
                                setBorrowModalBook(book);
                                if (!borrowStudentId && borrowers[0]?.id) setBorrowStudentId(borrowers[0].id);
                              }}
                              className="px-2.5 py-1 rounded-xl bg-[#5B2ED6] hover:bg-[#4C22C2] text-white text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                            >
                              Pinjamkan
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDetailBook(book)}
                              className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-indigo-100 dark:border-slate-700 text-[#5B2ED6] dark:text-indigo-300 text-[11px] font-bold hover:bg-indigo-50 cursor-pointer"
                            >
                              Detail
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* RIGHT / BOTTOM (5 cols): RIWAYAT PEMINJAMAN (Peminjaman Saya / Sirkulasi Aktif) */}
          <section
            ref={loansRef}
            className="lg:col-span-5 bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                  <Bookmark className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white leading-tight">
                    Riwayat peminjaman
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {isStudent
                      ? `${activeLoans.length} buku sedang kamu pinjam`
                      : `${activeLoans.length} aktif · ${enrichedLoans.length} total catatan`}
                  </p>
                </div>
              </div>

              {enrichedLoans.length > activeLoans.length && (
                <div className="flex items-center gap-1 bg-[#F5F3FF] dark:bg-slate-800 p-0.5 rounded-xl shrink-0">
                  <button
                    type="button"
                    onClick={() => setLoanFilter('ACTIVE')}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                      loanFilter === 'ACTIVE' ? 'bg-[#5B2ED6] text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Aktif ({activeLoans.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoanFilter('ALL')}
                    className={`px-2 py-1 rounded-lg text-[10px] font-bold cursor-pointer ${
                      loanFilter === 'ALL' ? 'bg-[#5B2ED6] text-white' : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Semua ({enrichedLoans.length})
                  </button>
                </div>
              )}
            </div>

            {displayedLoans.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-indigo-200/80 dark:border-slate-700 bg-[#F8F7FE]/70 dark:bg-slate-900/50 p-5 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">Belum ada peminjaman buku tercatat.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {displayedLoans.map(loan => (
                  <article
                    key={loan.id}
                    data-loan-id={loan.id}
                    className={`rounded-2xl border p-3 space-y-2.5 transition-colors ${
                      loan.isOverdue
                        ? 'border-rose-200 bg-rose-50/60 dark:border-rose-900/70 dark:bg-rose-950/25'
                        : 'border-indigo-100/80 bg-[#FAF9FF] dark:border-slate-800 dark:bg-slate-900/60'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-14 rounded-xl overflow-hidden shrink-0 shadow-xs border border-indigo-100 dark:border-slate-700">
                        <BookCoverIllustration bookId={getBookCoverId(loan.title, loan.category)} className="w-full h-full" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-xs sm:text-sm font-extrabold text-[#1E164B] dark:text-white leading-snug">
                            {loan.title}
                          </h3>
                          <span
                            className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold tabular-nums ${
                              loan.isReturned
                                ? 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                                : loan.isOverdue
                                  ? 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                            }`}
                          >
                            {loan.isReturned
                              ? 'Dikembalikan'
                              : loan.isOverdue
                                ? `Terlambat ${loan.overdueDays} hr`
                                : 'Dipinjam'}
                          </span>
                        </div>

                        {!isStudent && loan.studentName && (
                          <p className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                            Peminjam: {loan.studentName}
                          </p>
                        )}
                        {isStudent && loan.author && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{loan.author}</p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300 pt-0.5">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-indigo-500 shrink-0" />
                            Dipinjam: {formatDateId(loan.borrowDate)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 font-semibold ${
                              loan.isOverdue ? 'text-rose-700 dark:text-rose-300' : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            <Clock className="w-3 h-3 shrink-0" />
                            Kembali: {formatDateId(loan.dueDate)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {loan.isOverdue && (
                      <div className="rounded-xl bg-rose-100/80 dark:bg-rose-900/40 px-2.5 py-1.5 text-[11px] font-semibold text-rose-800 dark:text-rose-200 flex items-center justify-between gap-2">
                        <span>Melewati jatuh tempo {loan.overdueDays} hari — segera kembalikan ke petugas.</span>
                        {Number(loan.overdueFine || 0) > 0 && (
                          <span className="font-mono font-bold shrink-0 tabular-nums">
                            Denda {formatRp(loan.overdueFine)}
                          </span>
                        )}
                      </div>
                    )}

                    {!loan.isReturned && !loan.isOverdue && (
                      <div className="flex items-center justify-between text-[11px] text-emerald-700 dark:text-emerald-300 px-1">
                        <span className="inline-flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {loan.remainingDays === 0 ? 'Jatuh tempo hari ini' : `Sisa waktu ${loan.remainingDays} hari lagi`}
                        </span>
                      </div>
                    )}

                    {canManageCirculation && !loan.isReturned && (
                      <div className="pt-2 border-t border-indigo-100/70 dark:border-slate-800 flex justify-end">
                        <button
                          type="button"
                          disabled={isSubmitting}
                          onClick={() => void handleReturnLoan(loan.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Kembalikan Buku</span>
                        </button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* 6. VIEW: ASET SEKOLAH (ADMIN / PRINCIPAL / YAYASAN ONLY — 100% REAL DATA) */}
      {activeTab === 'assets' && canViewAssets && (
        <div className="space-y-4">
          {/* Real Asset Summary Strip */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-3.5 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Total Aset Tercatat</div>
              <div className="text-lg sm:text-xl font-extrabold text-[#1E164B] dark:text-white tabular-nums mt-0.5">
                {assetSummary.total} aset
              </div>
            </div>
            <div className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-3.5 shadow-2xs">
              <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">Kondisi Baik</div>
              <div className="text-lg sm:text-xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">
                {assetSummary.goodCount} aset
              </div>
            </div>
            <div className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-3.5 shadow-2xs">
              <div className="text-[11px] font-semibold text-amber-600 dark:text-amber-400">Perlu Perawatan</div>
              <div className="text-lg sm:text-xl font-extrabold text-amber-700 dark:text-amber-300 tabular-nums mt-0.5">
                {assetSummary.repairCount} aset
              </div>
            </div>
            <div className="bg-white dark:bg-[#141c28] rounded-2xl border border-indigo-100/90 dark:border-slate-800 p-3.5 shadow-2xs">
              <div className="text-[11px] font-semibold text-slate-500">Total Nilai Perolehan</div>
              <div className="text-sm sm:text-base font-extrabold text-[#5B2ED6] dark:text-indigo-300 tabular-nums mt-1 truncate">
                {formatRp(assetSummary.totalValue)}
              </div>
            </div>
          </section>

          {/* Asset Cards List (Zero horizontal table scrolling on 390px) */}
          <section className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#5B2ED6] dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <Box className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white leading-tight">
                    Inventaris Aset Sekolah
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Daftar peralatan dan sarana prasarana beserta kondisi terkini
                  </p>
                </div>
              </div>

              {canManageAssets && (
                <button
                  type="button"
                  onClick={() => setShowAddAssetModal(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5B2ED6] hover:bg-[#4C22C2] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Aset</span>
                </button>
              )}
            </div>

            {filteredAssets.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Belum ada aset yang cocok dengan filter pencarian.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {filteredAssets.map(asset => {
                  const catMeta = assetCategoryMeta(asset.category);
                  const condMeta = assetConditionMeta(asset.condition);
                  const CatIcon = catMeta.Icon;
                  return (
                    <article
                      key={asset.id}
                      data-record-id={asset.id}
                      className="rounded-2xl border border-indigo-100/80 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/60 p-3.5 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${catMeta.tint}`}>
                            <CatIcon className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[10px] font-mono font-bold text-[#5B2ED6] dark:text-indigo-300">
                              {asset.assetCode}
                            </div>
                            <h3 className="text-xs sm:text-sm font-extrabold text-[#1E164B] dark:text-white leading-snug">
                              {asset.name}
                            </h3>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                              <MapPin className="w-3 h-3 shrink-0" />
                              <span className="truncate">{asset.roomName || 'Belum ditentukan'}</span>
                            </p>
                          </div>
                        </div>

                        <span className={`shrink-0 px-2 py-0.5 rounded-md border text-[10px] font-bold ${condMeta.cls}`}>
                          {condMeta.label}
                        </span>
                      </div>

                      <div className="pt-2 border-t border-indigo-100/70 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{catMeta.label}</span>
                          <span className="text-slate-300">&bull;</span>
                          <span className="font-bold text-[#1E164B] dark:text-white tabular-nums">
                            {formatRp(asset.purchaseValue)}
                          </span>
                        </div>

                        {canManageAssets && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              aria-label={`Edit ${asset.name}`}
                              onClick={() => setEditingAsset(asset)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#5B2ED6] hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteAssetId === asset.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteAsset(asset.id, asset.name)}
                                  className="px-2 py-1 text-[10px] font-bold bg-rose-600 text-white rounded-md cursor-pointer"
                                >
                                  Hapus
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteAssetId(null)}
                                  className="px-2 py-1 text-[10px] font-semibold border border-slate-300 dark:border-slate-700 rounded-md cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label={`Hapus ${asset.name}`}
                                onClick={() => setConfirmDeleteAssetId(asset.id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* BOTTOM SHEET / MODAL: DETAIL BUKU */}
      {detailBook && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detail buku perpustakaan"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md p-5 border border-indigo-100 dark:border-slate-800 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-16 h-22 rounded-xl overflow-hidden shrink-0 shadow-sm border border-indigo-100 dark:border-slate-700">
                  <BookCoverIllustration bookId={getBookCoverId(detailBook.title, detailBook.category)} className="w-full h-full" />
                </div>
                <div className="min-w-0 space-y-1">
                  <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-[#5B2ED6] dark:text-indigo-300">
                    {detailBook.category || 'Umum'}
                  </span>
                  <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white leading-snug">
                    {detailBook.title}
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{detailBook.author}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup detail buku"
                onClick={() => setDetailBook(null)}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#F8F7FE] dark:bg-slate-900/70 border border-indigo-100 dark:border-slate-800 p-3.5 grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[10px] font-semibold text-slate-500">Penerbit</div>
                <div className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">{detailBook.publisher || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500">ISBN</div>
                <div className="font-mono font-bold text-slate-800 dark:text-slate-100 mt-0.5">{detailBook.isbn || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500">Lokasi Rak</div>
                <div className="font-bold text-slate-800 dark:text-slate-100 mt-0.5">{detailBook.shelfLocation || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-slate-500">Ketersediaan Stok</div>
                <div className="font-bold text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">
                  {detailBook.availableCopies} dari {detailBook.totalCopies} eksemplar
                </div>
              </div>
            </div>

            {isStudent ? (
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Kunjungi petugas perpustakaan di <strong>{detailBook.shelfLocation || 'ruang perpustakaan'}</strong> untuk meminjam buku fisik ini menggunakan kartu pelajar.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                {canManageCirculation && (
                  <button
                    type="button"
                    disabled={isSubmitting || Number(detailBook.availableCopies || 0) <= 0}
                    onClick={() => {
                      setBorrowModalBook(detailBook);
                      if (!borrowStudentId && borrowers[0]?.id) setBorrowStudentId(borrowers[0].id);
                    }}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#5B2ED6] hover:bg-[#4C22C2] text-white text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Pinjamkan Buku
                  </button>
                )}
                {canManageBooks && (
                  <button
                    type="button"
                    onClick={() => setEditingBook(detailBook)}
                    className="py-2 px-3 rounded-xl border border-indigo-200 dark:border-slate-700 text-xs font-bold text-[#2E1F7A] dark:text-indigo-200 cursor-pointer"
                  >
                    Edit Data
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: PINJAMKAN BUKU (STAFF / LIBRARIAN ONLY) */}
      {borrowModalBook && canManageCirculation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pinjamkan buku perpustakaan"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] rounded-t-3xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 border border-indigo-100 dark:border-slate-800">
            <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white">
              Pinjamkan Buku: {borrowModalBook.title}
            </h2>
            <form onSubmit={handleBorrowSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Siswa Peminjam *</label>
                {borrowers.length === 0 ? (
                  <p className="text-xs text-rose-600 dark:text-rose-400">Belum ada siswa aktif pada sekolah ini.</p>
                ) : (
                  <select
                    required
                    value={borrowStudentId}
                    onChange={e => setBorrowStudentId(e.target.value)}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  >
                    {borrowers.map(st => (
                      <option key={st.id} value={st.id}>
                        {st.fullName} ({st.nis})
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Durasi Pinjam (Hari)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  required
                  value={borrowDays}
                  onChange={e => setBorrowDays(Number(e.target.value))}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setBorrowModalBook(null)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || !borrowStudentId}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#5B2ED6] hover:bg-[#4C22C2] disabled:opacity-50 rounded-xl cursor-pointer"
                >
                  {isSubmitting ? 'Memproses…' : 'Konfirmasi Pinjam'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH BUKU */}
      {showAddBookModal && canManageBooks && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah koleksi buku perpustakaan"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] rounded-t-3xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 border border-indigo-100 dark:border-slate-800">
            <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white">Tambah Koleksi Buku</h2>
            <form onSubmit={handleCreateBook} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Judul Buku *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Matematika Kurikulum Merdeka Kelas 5"
                  value={newBookForm.title}
                  onChange={e => setNewBookForm({ ...newBookForm, title: e.target.value })}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Pengarang *</label>
                  <input
                    type="text"
                    required
                    value={newBookForm.author}
                    onChange={e => setNewBookForm({ ...newBookForm, author: e.target.value })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Penerbit</label>
                  <input
                    type="text"
                    value={newBookForm.publisher}
                    onChange={e => setNewBookForm({ ...newBookForm, publisher: e.target.value })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">ISBN</label>
                  <input
                    type="text"
                    placeholder="978-xxx-xxx"
                    value={newBookForm.isbn}
                    onChange={e => setNewBookForm({ ...newBookForm, isbn: e.target.value })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Jumlah Eksemplar *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newBookForm.totalCopies}
                    onChange={e => setNewBookForm({ ...newBookForm, totalCopies: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kategori</label>
                  <input
                    type="text"
                    value={newBookForm.category}
                    onChange={e => setNewBookForm({ ...newBookForm, category: e.target.value })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Lokasi Rak</label>
                  <input
                    type="text"
                    value={newBookForm.shelfLocation}
                    onChange={e => setNewBookForm({ ...newBookForm, shelfLocation: e.target.value })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddBookModal(false)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#5B2ED6] hover:bg-[#4C22C2] disabled:opacity-50 rounded-xl cursor-pointer"
                >
                  {isSubmitting ? 'Menyimpan…' : 'Simpan Buku'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT BUKU */}
      {editingBook && canManageBooks && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit data buku"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] rounded-t-3xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 border border-indigo-100 dark:border-slate-800">
            <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white">Edit Data Buku</h2>
            <form onSubmit={handleUpdateBook} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Judul Buku *</label>
                <input
                  type="text"
                  required
                  value={editingBook.title}
                  onChange={e => setEditingBook({ ...editingBook, title: e.target.value })}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Pengarang *</label>
                <input
                  type="text"
                  required
                  value={editingBook.author}
                  onChange={e => setEditingBook({ ...editingBook, author: e.target.value })}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Lokasi Rak</label>
                  <input
                    type="text"
                    value={editingBook.shelfLocation || ''}
                    onChange={e => setEditingBook({ ...editingBook, shelfLocation: e.target.value })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kategori</label>
                  <input
                    type="text"
                    value={editingBook.category || ''}
                    onChange={e => setEditingBook({ ...editingBook, category: e.target.value })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingBook(null)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#5B2ED6] hover:bg-[#4C22C2] disabled:opacity-50 rounded-xl cursor-pointer"
                >
                  {isSubmitting ? 'Menyimpan…' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH ASET */}
      {showAddAssetModal && canManageAssets && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah inventaris aset sekolah"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] rounded-t-3xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 border border-indigo-100 dark:border-slate-800">
            <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white">Tambah Inventaris Aset</h2>
            <form onSubmit={handleCreateAsset} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kode Aset *</label>
                  <input
                    type="text"
                    required
                    placeholder="AST-SDN-2026-01"
                    value={newAssetForm.assetCode}
                    onChange={e => setNewAssetForm({ ...newAssetForm, assetCode: e.target.value })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kategori</label>
                  <select
                    value={newAssetForm.category}
                    onChange={e => setNewAssetForm({ ...newAssetForm, category: e.target.value })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  >
                    <option value="IT_EQUIPMENT">IT &amp; Elektronik</option>
                    <option value="LAB_INSTRUMENT">Alat Lab</option>
                    <option value="FURNITURE">Furnitur &amp; Ruang</option>
                    <option value="VEHICLE">Kendaraan</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Nama Peralatan *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Proyektor Ruang Kelas"
                  value={newAssetForm.name}
                  onChange={e => setNewAssetForm({ ...newAssetForm, name: e.target.value })}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Penempatan Ruangan *</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Lab Komputer"
                    value={newAssetForm.roomName}
                    onChange={e => setNewAssetForm({ ...newAssetForm, roomName: e.target.value })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Nilai Perolehan (IDR)</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={newAssetForm.purchaseValue}
                    onChange={e => setNewAssetForm({ ...newAssetForm, purchaseValue: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kondisi Fisik</label>
                <select
                  value={newAssetForm.condition}
                  onChange={e => setNewAssetForm({ ...newAssetForm, condition: e.target.value })}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="EXCELLENT">Sangat Baik</option>
                  <option value="GOOD">Baik</option>
                  <option value="REPAIR_NEEDED">Perlu Perawatan</option>
                  <option value="DAMAGED">Rusak Berat</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddAssetModal(false)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#5B2ED6] hover:bg-[#4C22C2] disabled:opacity-50 rounded-xl cursor-pointer"
                >
                  {isSubmitting ? 'Menyimpan…' : 'Simpan Aset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT ASET */}
      {editingAsset && canManageAssets && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit aset sekolah"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] rounded-t-3xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 border border-indigo-100 dark:border-slate-800">
            <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white">
              Edit Aset ({editingAsset.assetCode})
            </h2>
            <form onSubmit={handleUpdateAsset} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Nama Peralatan *</label>
                <input
                  type="text"
                  required
                  value={editingAsset.name}
                  onChange={e => setEditingAsset({ ...editingAsset, name: e.target.value })}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Penempatan Ruangan</label>
                <input
                  type="text"
                  value={editingAsset.roomName || ''}
                  onChange={e => setEditingAsset({ ...editingAsset, roomName: e.target.value })}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kondisi Fisik</label>
                <select
                  value={editingAsset.condition}
                  onChange={e => setEditingAsset({ ...editingAsset, condition: e.target.value })}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="EXCELLENT">Sangat Baik</option>
                  <option value="GOOD">Baik</option>
                  <option value="REPAIR_NEEDED">Perlu Perawatan</option>
                  <option value="DAMAGED">Rusak Berat</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setEditingAsset(null)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#5B2ED6] hover:bg-[#4C22C2] disabled:opacity-50 rounded-xl cursor-pointer"
                >
                  {isSubmitting ? 'Menyimpan…' : 'Simpan Aset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

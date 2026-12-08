import React, { useState } from 'react';
import { BookOpen, Box, ArrowRight, CheckCircle2, RotateCcw, Plus, RefreshCw, AlertTriangle, Pencil, Trash2, X } from 'lucide-react';
import { LibraryAssetsHeroEngraving } from './GoldEngravings.tsx';
import { BookCoverIllustration } from './StudentPortalViews.tsx';

function getBookCoverId(title: string, category: string): string {
  const t = (title + ' ' + category).toLowerCase();
  if (t.includes('matematika') || t.includes('pecahan') || t.includes('hitung')) return 'b1';
  if (t.includes('ipa') || t.includes('sains') || t.includes('tata surya') || t.includes('alam')) return 'b2';
  if (t.includes('indonesia') || t.includes('bahasa') || t.includes('cerita') || t.includes('kancil')) return 'b3';
  if (t.includes('ips') || t.includes('peta') || t.includes('indonesia') || t.includes('geografi')) return 'b4';
  if (t.includes('inggris') || t.includes('english')) return 'b5';
  if (t.includes('seni') || t.includes('budaya') || t.includes('pancasila') || t.includes('ppkn')) return 'b6';
  if (t.includes('ensiklopedia') || t.includes('hewan') || t.includes('dinosaurus')) return 'b7';
  return 'b8';
}

interface LibraryAssetsViewProps {
  planModules:string[];
  token: string;
  schoolId: string;
  notify: (msg: string, type?: 'success' | 'error') => void;
  books: any[];
  assets: any[];
  onRefresh: () => void;
}

export default function LibraryAssetsView({
  planModules, token,
  schoolId,
  notify,
  books,
  assets,
  onRefresh,
}: LibraryAssetsViewProps) {
  const [activeTab, setActiveTab] = useState<'library' | 'assets'>(planModules.includes('M17')?'library':'assets');
  const [borrowingBookId, setBorrowingBookId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddBookModal, setShowAddBookModal] = useState(false);
  const [newBookForm, setNewBookForm] = useState({
    title: '',
    author: '',
    publisher: '',
    isbn: '',
    category: 'UMUM',
    shelfLocation: 'RAK-A1',
    totalCopies: 5,
  });
  const [editingBook, setEditingBook] = useState<any | null>(null);
  const [editingAsset, setEditingAsset] = useState<any | null>(null);

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/library/books`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newBookForm),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Buku "${newBookForm.title}" berhasil ditambahkan!`, 'success');
        setShowAddBookModal(false);
        setNewBookForm({ title: '', author: '', publisher: '', isbn: '', category: 'UMUM', shelfLocation: 'RAK-A1', totalCopies: 5 });
        onRefresh();
      } else {
        notify(data.error?.message || 'Gagal menambah buku', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingBook) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/library/books/${editingBook.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(editingBook),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Buku "${editingBook.title}" berhasil diperbarui!`, 'success');
        setEditingBook(null);
        onRefresh();
      } else {
        notify(data.error?.message || 'Gagal memperbarui buku', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const [confirmDeleteBookId, setConfirmDeleteBookId] = useState<string | null>(null);
  const [confirmDeleteAssetId, setConfirmDeleteAssetId] = useState<string | null>(null);

  const handleDeleteBook = async (bookId: string, bookTitle: string) => {
    setConfirmDeleteBookId(null);
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/library/books/${bookId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify(`Buku "${bookTitle}" berhasil dihapus`, 'success');
        onRefresh();
      } else {
        notify('Gagal menghapus buku', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    }
  };

  const handleUpdateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingAsset) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/assets/${editingAsset.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(editingAsset),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Aset "${editingAsset.name}" berhasil diperbarui!`, 'success');
        setEditingAsset(null);
        onRefresh();
      } else {
        notify(data.error?.message || 'Gagal memperbarui aset', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAsset = async (assetId: string, assetName: string) => {
    setConfirmDeleteAssetId(null);
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/assets/${assetId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify(`Aset "${assetName}" berhasil dihapus`, 'success');
        onRefresh();
      } else {
        notify('Gagal menghapus aset', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    }
  };

  const handleBorrow = async (bookId: string) => {
    if (!token) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/library/borrow`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          bookId,
          studentId: 'std_001', // Kenji Pratama
          durationDays: 14,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        notify('Buku berhasil dipinjam untuk 14 hari kedepan.', 'success');
        onRefresh();
      } else {
        notify(data.error?.message || 'Gagal meminjam buku', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Academic Institution Masthead Banner */}
      <div className="bg-[#19183F] dark:bg-[#12112E] border border-[#B48228] text-white rounded-2xl p-3 sm:p-4 relative overflow-hidden shadow-academic-lg">
        <div className="absolute top-0 right-1/4 w-80 h-80 bg-[#B48228]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 relative z-10">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-6 bg-[#B48228] rounded-full inline-block" />
              <h1 className="text-xl sm:text-2xl font-serif font-bold text-white tracking-tight">
                Pustaka &amp; Inventaris Aset
              </h1>
            </div>
            <p className="text-xs sm:text-sm font-serif italic text-[#E5DFD5] pl-3.5">
              Sirkulasi peminjaman buku ber-ISBN dan pelacakan inventaris sarana prasarana sekolah.
            </p>
            <div className="flex items-center gap-2 pt-2 pl-3.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-[#B48228]/20 text-[#DFBF73] border border-[#B48228]/40">
                {books.length} Judul Buku ISBN
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-white/10 text-stone-200 border border-white/20">
                {assets.length} Unit Sarpras
              </span>
            </div>
          </div>

          <div className="hidden lg:flex w-36 h-16 shrink-0 items-center justify-center">
            <LibraryAssetsHeroEngraving className="w-full h-full max-h-32 object-contain" />
          </div>
        </div>
      </div>

      {/* 2. Section Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <h2 className="text-lg sm:text-xl font-serif font-bold text-[#19183F] dark:text-[#FBF8F1] tracking-tight shrink-0">
            Sirkulasi Pustaka &amp; Logistik
          </h2>
          <div className="h-[1px] bg-[#B48228]/40 flex-1 hidden sm:block" />
        </div>

        <button
          onClick={onRefresh}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#19183F] dark:text-[#E2E1F0] bg-white dark:bg-[#15142E] hover:bg-stone-50 border border-[#EADBCE] dark:border-[#2D2B59] rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#B48228]" />
          <span>Sinkron Sirkulasi</span>
        </button>
      </div>

      {/* 3. Sub-navigation tabs with Gold Academic styling */}
      <div className="flex flex-wrap items-center gap-2.5 pb-1">
        <button
          hidden={!planModules.includes('M17')} onClick={() => setActiveTab('library')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border ${
            activeTab === 'library'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          Katalog Buku &amp; Sirkulasi (M17) ({books.length})
        </button>
        <button
          hidden={!planModules.includes('M18')} onClick={() => setActiveTab('assets')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border ${
            activeTab === 'assets'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          Inventaris Aset &amp; Sarpras (M18) ({assets.length})
        </button>
      </div>

      {/* View: Library */}
      {activeTab === 'library' && (
        <div className="bg-white dark:bg-[#15142E] rounded-2xl border border-[#EADBCE] dark:border-[#2D2B59] overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-[#EADBCE] dark:border-[#2D2B59] bg-[#FBF8F1] dark:bg-[#100F24] flex items-center justify-between">
            <div>
              <h3 className="font-serif font-bold text-sm text-[#19183F] dark:text-white">Koleksi Pustaka &amp; Eksemplar Tersedia</h3>
              <span className="text-xs text-[#79768F] dark:text-[#A8A5C0]">Peminjaman Otomatis &amp; Denda Keterlambatan</span>
            </div>
            <button
              type="button"
              onClick={() => setShowAddBookModal(true)}
              className="px-2.5 py-1 bg-[#19183F] dark:bg-[#B48228] text-white hover:bg-[#252355] rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer inline-flex items-center gap-1"
            >
              <Plus className="w-3 h-3 text-[#DFBF73] dark:text-white" />
              <span>Buku</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FBF8F1] dark:bg-[#100F24] text-[#79768F] dark:text-[#8E8CA8] font-mono font-bold uppercase text-[10px] tracking-wider border-b border-[#EADBCE] dark:border-[#2D2B59]">
                <tr>
                  <th className="px-5 py-3.5">Judul Buku &amp; Pengarang</th>
                  <th className="px-5 py-3.5">ISBN</th>
                  <th className="px-5 py-3.5">Kategori</th>
                  <th className="px-5 py-3.5">Lokasi Rak</th>
                  <th className="px-5 py-3.5 text-center">Ketersediaan</th>
                  <th className="px-5 py-3.5 text-right">Sirkulasi &amp; Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBCE]/60 dark:divide-[#2D2B59]">
                {books.map(b => (
                  <tr key={b.id} className="hover:bg-[#FBF8F1]/60 dark:hover:bg-[#1B193A]/50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-12 rounded-lg overflow-hidden shrink-0 shadow-xs border border-[#EADBCE] dark:border-[#2D2B59]">
                          <BookCoverIllustration bookId={getBookCoverId(b.title, b.category)} className="w-full h-full" />
                        </div>
                        <div>
                          <div className="font-serif font-bold text-sm text-[#19183F] dark:text-white">{b.title}</div>
                          <div className="text-[11px] text-[#79768F] dark:text-[#A8A5C0]">{b.author} &bull; {b.publisher}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[#79768F] dark:text-[#A8A5C0] tabular-nums">{b.isbn}</td>
                    <td className="px-5 py-3.5 text-[#19183F] dark:text-[#E2E1F0] font-medium">{b.category}</td>
                    <td className="px-5 py-3.5 font-mono text-[#79768F] dark:text-[#A8A5C0]">{b.shelfLocation}</td>
                    <td className="px-5 py-3.5 text-center font-mono">
                      <span className={`font-bold px-2.5 py-1 rounded-md text-[10px] border tabular-nums ${
                        b.availableCopies > 0
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                          : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800'
                      }`}>
                        {b.availableCopies} / {b.totalCopies} Eks
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingBook(b)}
                          title="Edit Buku"
                          className="p-1 rounded-lg text-stone-500 hover:text-[#19183F] hover:bg-[#EADBCE]/50 dark:hover:bg-[#2D2B59] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteBookId === b.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteBook(b.id, b.title)}
                              className="px-2 py-1 text-[10px] font-bold bg-rose-600 text-white rounded-md"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteBookId(null)}
                              className="px-2 py-1 text-[10px] font-medium border border-stone-300 rounded-md"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteBookId(b.id)}
                            title="Hapus Buku"
                            className="p-1 rounded-lg text-stone-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          disabled={isSubmitting || b.availableCopies <= 0}
                          onClick={() => handleBorrow(b.id)}
                          className="px-2.5 py-1.5 bg-[#19183F] dark:bg-[#252355] hover:bg-[#232152] text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-40 shadow-xs cursor-pointer border border-[#B48228]/40"
                        >
                          Pinjam
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View: Assets & Facilities */}
      {activeTab === 'assets' && (
        <div className="bg-white dark:bg-[#15142E] rounded-2xl border border-[#EADBCE] dark:border-[#2D2B59] overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-[#EADBCE] dark:border-[#2D2B59] bg-[#FBF8F1] dark:bg-[#100F24] flex items-center justify-between">
            <div>
              <h3 className="font-serif font-bold text-sm text-[#19183F] dark:text-white">Registri Peralatan &amp; Sarana Prasarana (M18)</h3>
              <span className="text-xs text-[#79768F] dark:text-[#A8A5C0]">Pelacakan Kondisi &amp; Perawatan Rutin</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FBF8F1] dark:bg-[#100F24] text-[#79768F] dark:text-[#8E8CA8] font-mono font-bold uppercase text-[10px] tracking-wider border-b border-[#EADBCE] dark:border-[#2D2B59]">
                <tr>
                  <th className="px-5 py-3.5">Kode Aset</th>
                  <th className="px-5 py-3.5">Nama Peralatan</th>
                  <th className="px-5 py-3.5">Kategori</th>
                  <th className="px-5 py-3.5">Penempatan Ruangan</th>
                  <th className="px-5 py-3.5">Kondisi Fisik</th>
                  <th className="px-5 py-3.5">Nilai Perolehan</th>
                  <th className="px-5 py-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBCE]/60 dark:divide-[#2D2B59]">
                {assets.map(a => (
                  <tr key={a.id} className="hover:bg-[#FBF8F1]/60 dark:hover:bg-[#1B193A]/50 transition-colors">
                    <td className="px-5 py-3.5 font-mono font-bold text-[#19183F] dark:text-[#DFBF73] tabular-nums">{a.assetCode}</td>
                    <td className="px-5 py-3.5 font-serif font-bold text-sm text-[#19183F] dark:text-white">{a.name}</td>
                    <td className="px-5 py-3.5 text-[#79768F] dark:text-[#A8A5C0]">{a.category}</td>
                    <td className="px-5 py-3.5 text-[#19183F] dark:text-[#E2E1F0] font-medium">{a.roomName}</td>
                    <td className="px-5 py-3.5">
                      <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-md border ${
                        a.condition === 'EXCELLENT' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' :
                        a.condition === 'GOOD' ? 'bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800' :
                        'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                      }`}>
                        {a.condition}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-[#19183F] dark:text-white tabular-nums">
                      Rp {a.purchaseValue.toLocaleString('id-ID')}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingAsset(a)}
                          title="Edit Kondisi / Ruangan Aset"
                          className="p-1 rounded-lg text-stone-500 hover:text-[#19183F] hover:bg-[#EADBCE]/50 dark:hover:bg-[#2D2B59] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteAssetId === a.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteAsset(a.id, a.name)}
                              className="px-2 py-1 text-[10px] font-bold bg-rose-600 text-white rounded-md"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAssetId(null)}
                              className="px-2 py-1 text-[10px] font-medium border border-stone-300 rounded-md"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteAssetId(a.id)}
                            title="Hapus Aset"
                            className="p-1 rounded-lg text-stone-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Tambah Buku Baru */}
      {showAddBookModal && (
        <div className="fixed inset-0 z-50 bg-[#19183F]/70 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">
              Tambah Koleksi Buku Perpustakaan
            </h2>
            <form onSubmit={handleCreateBook} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Judul Buku *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Matematika Kurikulum Merdeka Kelas 5"
                  value={newBookForm.title}
                  onChange={e => setNewBookForm({ ...newBookForm, title: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Pengarang *</label>
                  <input
                    type="text"
                    required
                    placeholder="Nama pengarang"
                    value={newBookForm.author}
                    onChange={e => setNewBookForm({ ...newBookForm, author: e.target.value })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Penerbit</label>
                  <input
                    type="text"
                    placeholder="Penerbit"
                    value={newBookForm.publisher}
                    onChange={e => setNewBookForm({ ...newBookForm, publisher: e.target.value })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">ISBN</label>
                  <input
                    type="text"
                    placeholder="978-xxx-xxx"
                    value={newBookForm.isbn}
                    onChange={e => setNewBookForm({ ...newBookForm, isbn: e.target.value })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Jumlah Eksemplar</label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={newBookForm.totalCopies}
                    onChange={e => setNewBookForm({ ...newBookForm, totalCopies: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none font-mono"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddBookModal(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#19183F] dark:bg-[#B48228] hover:bg-[#252355] rounded-xl shadow-xs cursor-pointer"
                >
                  Simpan Buku
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Buku */}
      {editingBook && (
        <div className="fixed inset-0 z-50 bg-[#19183F]/70 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">
              Edit Data Buku
            </h2>
            <form onSubmit={handleUpdateBook} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Judul Buku *</label>
                <input
                  type="text"
                  required
                  value={editingBook.title}
                  onChange={e => setEditingBook({ ...editingBook, title: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Pengarang *</label>
                <input
                  type="text"
                  required
                  value={editingBook.author}
                  onChange={e => setEditingBook({ ...editingBook, author: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Lokasi Rak</label>
                  <input
                    type="text"
                    value={editingBook.shelfLocation || ''}
                    onChange={e => setEditingBook({ ...editingBook, shelfLocation: e.target.value })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Kategori</label>
                  <input
                    type="text"
                    value={editingBook.category || ''}
                    onChange={e => setEditingBook({ ...editingBook, category: e.target.value })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingBook(null)}
                  className="px-3.5 py-2 text-xs font-semibold text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#19183F] dark:bg-[#B48228] hover:bg-[#252355] rounded-xl shadow-xs cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Aset Sarpras */}
      {editingAsset && (
        <div className="fixed inset-0 z-50 bg-[#19183F]/70 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">
              Edit Aset / Sarpras ({editingAsset.assetCode})
            </h2>
            <form onSubmit={handleUpdateAsset} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Nama Peralatan *</label>
                <input
                  type="text"
                  required
                  value={editingAsset.name}
                  onChange={e => setEditingAsset({ ...editingAsset, name: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Penempatan Ruangan</label>
                <input
                  type="text"
                  value={editingAsset.roomName || ''}
                  onChange={e => setEditingAsset({ ...editingAsset, roomName: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Kondisi Fisik</label>
                <select
                  value={editingAsset.condition}
                  onChange={e => setEditingAsset({ ...editingAsset, condition: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                >
                  <option value="EXCELLENT">Sangat Baik (Excellent)</option>
                  <option value="GOOD">Baik &amp; Layak (Good)</option>
                  <option value="FAIR">Cukup / Perlu Perawatan Ringan (Fair)</option>
                  <option value="POOR">Rusak / Perlu Perbaikan (Poor)</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingAsset(null)}
                  className="px-3.5 py-2 text-xs font-semibold text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-[#19183F] dark:bg-[#B48228] hover:bg-[#252355] rounded-xl shadow-xs cursor-pointer"
                >
                  Simpan Aset
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

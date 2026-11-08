import React, { useState } from 'react';
import { BookOpen, Box, ArrowRight, CheckCircle2, RotateCcw, Plus, RefreshCw, AlertTriangle } from 'lucide-react';

interface LibraryAssetsViewProps {
  token: string;
  schoolId: string;
  notify: (msg: string, type?: 'success' | 'error') => void;
  books: any[];
  assets: any[];
  onRefresh: () => void;
}

export default function LibraryAssetsView({
  token,
  schoolId,
  notify,
  books,
  assets,
  onRefresh,
}: LibraryAssetsViewProps) {
  const [activeTab, setActiveTab] = useState<'library' | 'assets'>('library');
  const [borrowingBookId, setBorrowingBookId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
              FASE 5 · CIRCULATION & SARPRAS
            </span>
            <span className="text-xs font-bold text-slate-500">M17, M18</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">Perpustakaan Digital & Manajemen Aset Kampus</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sirkulasi peminjaman eksemplar buku ber-ISBN dan pelacakan inventaris sarana prasarana sekolah.
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-200"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Sinkron Sirkulasi</span>
        </button>
      </div>

      {/* Internal Tabs */}
      <div className="flex items-center gap-4 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
        <button
          onClick={() => setActiveTab('library')}
          className={`pb-2 transition-colors ${activeTab === 'library' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'hover:text-slate-800'}`}
        >
          Katalog Buku & Sirkulasi (M17) ({books.length})
        </button>
        <button
          onClick={() => setActiveTab('assets')}
          className={`pb-2 transition-colors ${activeTab === 'assets' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'hover:text-slate-800'}`}
        >
          Inventaris Aset & Sarpras (M18) ({assets.length})
        </button>
      </div>

      {/* View: Library */}
      {activeTab === 'library' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Koleksi Pustaka & Eksemplar Tersedia</h3>
            <span className="text-xs text-slate-500">Peminjaman Otomatis & Denda Keterlambatan</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Judul Buku &amp; Pengarang</th>
                  <th className="px-4 py-3">ISBN</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Lokasi Rak</th>
                  <th className="px-4 py-3 text-center">Ketersediaan</th>
                  <th className="px-4 py-3 text-right">Sirkulasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {books.map(b => (
                  <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-bold text-slate-900">{b.title}</div>
                      <div className="text-[11px] text-slate-500">{b.author} · {b.publisher}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600">{b.isbn}</td>
                    <td className="px-4 py-3 text-slate-700">{b.category}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{b.shelfLocation}</td>
                    <td className="px-4 py-3 text-center font-mono">
                      <span className={`font-bold px-2 py-0.5 rounded text-[11px] border ${
                        b.availableCopies > 0
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}>
                        {b.availableCopies} / {b.totalCopies} Eks
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        disabled={isSubmitting || b.availableCopies <= 0}
                        onClick={() => handleBorrow(b.id)}
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold transition-colors disabled:opacity-40 shadow-xs"
                      >
                        Pinjamkan
                      </button>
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
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Registri Peralatan & Sarana Prasarana (M18)</h3>
            <span className="text-xs text-slate-500">Pelacakan Kondisi & Perawatan Rutin</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Kode Aset</th>
                  <th className="px-4 py-3">Nama Peralatan</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Penempatan Ruangan</th>
                  <th className="px-4 py-3">Kondisi Fisik</th>
                  <th className="px-4 py-3 text-right">Nilai Perolehan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {assets.map(a => (
                  <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">{a.assetCode}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{a.name}</td>
                    <td className="px-4 py-3 text-slate-600">{a.category}</td>
                    <td className="px-4 py-3 text-slate-700">{a.roomName}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        a.condition === 'EXCELLENT' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        a.condition === 'GOOD' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                        'bg-amber-50 text-amber-700 border-amber-200'
                      }`}>
                        {a.condition}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-800">
                      Rp {a.purchaseValue.toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

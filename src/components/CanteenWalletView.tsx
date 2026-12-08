import React, { useState } from 'react';
import { Wallet, ShoppingBag, QrCode, Plus, ArrowUpRight, Shield, RefreshCw, CheckCircle2, AlertCircle, Pencil, Trash2, X } from 'lucide-react';
import { CanteenWalletHeroEngraving } from './GoldEngravings.tsx';
import { FoodIllustration } from './StudentPortalViews.tsx';

const getFoodType = (name: string) => {
  const n = (name || '').toLowerCase();
  if (n.includes('ayam') || n.includes('nasi')) return 'nasi_ayam';
  if (n.includes('roti') || n.includes('keju')) return 'roti_keju';
  if (n.includes('susu')) return 'susu';
  if (n.includes('teh')) return 'teh_manis';
  if (n.includes('mie') || n.includes('goreng')) return 'mie_goreng';
  if (n.includes('bakso')) return 'bakso';
  if (n.includes('pisang')) return 'pisang_goreng';
  if (n.includes('puding')) return 'puding_cokelat';
  return 'nasi_ayam';
};

interface CanteenWalletViewProps {
  planModules:string[];
  token: string;
  schoolId: string;
  userRole: string;
  notify: (msg: string, type?: 'success' | 'error') => void;
  wallets: any[];
  canteenItems: any[];
  smartCards: any[];
  onRefresh: () => void;
}

export default function CanteenWalletView({
  planModules, token,
  schoolId,
  userRole,
  notify,
  wallets,
  canteenItems,
  smartCards,
  onRefresh,
}: CanteenWalletViewProps) {
  const canManageMenu = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'CANTEEN_OPERATOR', 'PLATFORM_SUPER_ADMIN'].includes(userRole);
  const [selectedStudentId, setSelectedStudentId] = useState<string>(wallets[0]?.studentId || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [newItemForm, setNewItemForm] = useState({ name: '', price: 10000, stock: 20, category: 'SNACK' });
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [showTxModal, setShowTxModal] = useState(false);
  const [walletTxs, setWalletTxs] = useState<any[]>([]);
  const [loadingTxs, setLoadingTxs] = useState(false);

  const loadWalletTransactions = async (studentId: string) => {
    if (!token || !studentId) return;
    setShowTxModal(true);
    setLoadingTxs(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/wallets/${encodeURIComponent(studentId)}/transactions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) setWalletTxs(Array.isArray(j.data) ? j.data : []);
      else notify(j.error?.message || 'Gagal memuat riwayat transaksi', 'error');
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setLoadingTxs(false);
    }
  };

  const handleCreateCanteenItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/canteen/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newItemForm),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Menu ${newItemForm.name} berhasil ditambahkan!`, 'success');
        setShowAddItemModal(false);
        setNewItemForm({ name: '', price: 10000, stock: 20, category: 'SNACK' });
        onRefresh();
      } else {
        notify(data.error?.message || 'Gagal menambah menu', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateCanteenItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingItem) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/canteen/items/${editingItem.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(editingItem),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Menu ${editingItem.name} berhasil diperbarui!`, 'success');
        setEditingItem(null);
        onRefresh();
      } else {
        notify(data.error?.message || 'Gagal mengubah menu', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);

  const handleDeleteCanteenItem = async (itemId: string, itemName: string) => {
    setConfirmDeleteItemId(null);
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/canteen/items/${itemId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify(`Menu "${itemName}" berhasil dihapus`, 'success');
        onRefresh();
      } else {
        notify('Gagal menghapus menu', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    }
  };

  const activeWallet = wallets.find(w => w.studentId === selectedStudentId) || wallets[0];
  const activeCard = smartCards.find(c => c.studentId === activeWallet?.studentId);

  const handleTopup = async (amount: number) => {
    if (!token || !activeWallet) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/wallets/${activeWallet.studentId}/topup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount }),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Top-up Rp ${amount.toLocaleString('id-ID')} berhasil. Saldo baru: Rp ${data.data.newBalance.toLocaleString('id-ID')}`, 'success');
        onRefresh();
      } else {
        notify(data.error?.message || 'Top-up gagal', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBuyItem = async (item: any) => {
    if (!token || !activeWallet) return;
    if (activeWallet.balance < item.price) {
      notify(`Saldo dompet tidak mencukupi (Harga: Rp ${item.price.toLocaleString('id-ID')}, Saldo: Rp ${activeWallet.balance.toLocaleString('id-ID')})`, 'error');
      return;
    }
    if (item.stock <= 0) {
      notify('Stok habis', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/canteen/order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          studentId: activeWallet.studentId,
          items: [{ itemId: item.id, qty: 1 }],
          paymentMethod: 'WALLET',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Pembelian ${item.name} berhasil diproses dengan saldo dompet.`, 'success');
        onRefresh();
      } else {
        notify(data.error?.message || 'Pembelian gagal', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleFreeze = async (cardId: string) => {
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/smart-cards/${cardId}/toggle-freeze`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Status kartu diubah menjadi: ${data.data.status}`, 'success');
        onRefresh();
      }
    } catch {
      notify('Gagal mengubah status kartu', 'error');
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
                Dompet Digital &amp; POS Kantin
              </h1>
            </div>
            <p className="text-xs sm:text-sm font-serif italic text-[#E5DFD5] pl-3.5">
              Sistem pembayaran non-tunai nir-sentuh kartu pintar RFID dan kasir kantin cerdas terintegrasi.
            </p>
            <div className="flex items-center gap-2 pt-2 pl-3.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-[#B48228]/20 text-[#DFBF73] border border-[#B48228]/40">
                NFC &amp; QR Dinamis
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-white/10 text-stone-200 border border-white/20">
                M12, M13, M14 Operasional
              </span>
            </div>
          </div>

          <div className="hidden lg:flex w-36 h-16 shrink-0 items-center justify-center">
            <CanteenWalletHeroEngraving className="w-full h-full max-h-32 object-contain" />
          </div>
        </div>
      </div>

      {/* 2. Section Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <h2 className="text-lg sm:text-xl font-serif font-bold text-[#19183F] dark:text-[#FBF8F1] tracking-tight shrink-0">
            Transaksi Digital &amp; Kasir Kantin
          </h2>
          <div className="h-[1px] bg-[#B48228]/40 flex-1 hidden sm:block" />
        </div>

        <button
          onClick={onRefresh}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#19183F] dark:text-[#E2E1F0] bg-white dark:bg-[#15142E] hover:bg-stone-50 border border-[#EADBCE] dark:border-[#2D2B59] rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#B48228]" />
          <span>Refresh Saldo &amp; Stok</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Card 1: Student Digital Wallet */}
        <div hidden={!planModules.includes('M12')} className="bg-white dark:bg-[#15142E] rounded-2xl border border-[#EADBCE] dark:border-[#2D2B59] p-6 flex flex-col justify-between shadow-xs hover:border-[#B48228] transition-all">
          <div>
            <label className="block text-xs mb-3">Pilih siswa<select className="block w-full mt-1 border rounded-lg p-2" value={activeWallet?.studentId||''} onChange={e=>setSelectedStudentId(e.target.value)}>{wallets.map(w=><option key={w.studentId} value={w.studentId}>{w.studentName}</option>)}</select></label>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#19183F] text-[#DFBF73] flex items-center justify-center border border-[#B48228]/40">
                  <Wallet className="w-4 h-4" />
                </div>
                <h3 className="font-serif font-bold text-base text-[#19183F] dark:text-white">Dompet Siswa</h3>
              </div>
              <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-md border ${activeWallet?.isFrozen ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800' : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'}`}>
                {!activeWallet?'BELUM TERSEDIA':activeWallet.isFrozen ? 'DIBEKUKAN' : 'AKTIF'}
              </span>
            </div>

            <div className="mt-4 p-5 bg-[#19183F] text-white rounded-xl shadow-xs border border-[#B48228]/40 relative overflow-hidden">
              <div className="text-[11px] text-[#DFBF73] font-mono uppercase tracking-wider font-semibold">Saldo Tersedia</div>
              <div className="text-3xl font-mono font-bold mt-1 text-white tabular-nums">
                Rp {(activeWallet?.balance || 0).toLocaleString('id-ID')}
              </div>
              <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-[#E5DFD5]">
                <span>Pemilik: <strong className="text-white">{activeWallet?.studentName || 'Belum tersedia'}</strong></span>
                <span className="font-mono">NIS: {activeWallet?.nis || '—'}</span>
              </div>
            </div>

            <div className="mt-4 text-xs text-[#4A4868] dark:text-[#C5C3DC] space-y-2">
              <div className="flex justify-between">
                <span className="text-[#79768F] dark:text-[#A8A5C0]">Batas Belanja Harian:</span>
                <span className="font-mono font-bold text-[#19183F] dark:text-white tabular-nums">Rp {(activeWallet?.dailySpendingLimit ?? 0).toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#79768F] dark:text-[#A8A5C0]">Perlindungan Orang Tua:</span>
                <span className="font-mono text-emerald-700 dark:text-emerald-400 font-semibold text-[11px]">Aktif</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-[#EADBCE]/60 dark:border-[#2D2B59] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-xs font-serif font-bold text-[#19183F] dark:text-white">Top-up Saldo Cepat</div>
              {activeWallet && (
                <button
                  type="button"
                  onClick={() => void loadWalletTransactions(activeWallet.studentId)}
                  className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 underline underline-offset-2 cursor-pointer"
                >
                  Riwayat Mutasi
                </button>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[25000, 50000, 100000].map(amt => (
                <button
                  key={amt}
                  disabled={isSubmitting || !activeWallet}
                  onClick={() => handleTopup(amt)}
                  className="px-3 py-2 bg-[#FBF8F1] dark:bg-[#100F24] hover:bg-[#19183F] hover:text-white border border-[#EADBCE] dark:border-[#2D2B59] rounded-xl text-xs font-mono font-bold transition-all text-[#19183F] dark:text-white text-center disabled:opacity-50 cursor-pointer shadow-xs"
                >
                  +{amt / 1000}k
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Card 2: Virtual Smart Student Card (NFC/QR) */}
        <div hidden={!planModules.includes('M14')} className="bg-white dark:bg-[#15142E] rounded-2xl border border-[#EADBCE] dark:border-[#2D2B59] p-6 flex flex-col justify-between shadow-xs hover:border-[#B48228] transition-all">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#19183F] text-[#DFBF73] flex items-center justify-center border border-[#B48228]/40">
                  <QrCode className="w-4 h-4" />
                </div>
                <h3 className="font-serif font-bold text-base text-[#19183F] dark:text-white">Kartu Pelajar Pintar</h3>
              </div>
              <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-md border ${activeCard?.status === 'ACTIVE' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800'}`}>
                {activeCard?.status || '—'}
              </span>
            </div>

            <div className="mt-4 p-5 border border-dashed border-[#B48228]/50 rounded-xl bg-[#FBF8F1] dark:bg-[#100F24] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-[#79768F] dark:text-[#A8A5C0]">UID Chip RFID/NFC</div>
                <div className="text-xs font-mono font-bold text-[#19183F] dark:text-[#DFBF73] mt-0.5">{activeCard?.cardUid || '—'}</div>
                <div className="text-[10px] font-mono text-[#79768F] dark:text-[#A8A5C0] mt-2.5">Token Dinamis Anti-Clone:</div>
                <div className="text-xs font-mono text-[#19183F] dark:text-white font-semibold truncate max-w-[140px]">{activeCard?.qrToken || '—'}</div>
              </div>
              <div className="w-16 h-16 bg-[#19183F] border border-[#B48228] rounded-xl flex items-center justify-center p-2 shadow-xs shrink-0">
                <span className="font-serif font-bold text-sm text-[#DFBF73]">QR</span>
              </div>
            </div>

            <p className="mt-3.5 text-xs text-[#4A4868] dark:text-[#C5C3DC] leading-relaxed">
              Dapat di-tap di gerbang presensi RFID, peminjaman buku perpustakaan, dan kasir kantin tanpa uang tunai fisik.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#EADBCE]/60 dark:border-[#2D2B59] flex items-center justify-between">
            <span className="text-xs text-[#79768F] dark:text-[#A8A5C0]">Status Keamanan:</span>
            {activeCard && (
              <button
                onClick={() => handleToggleFreeze(activeCard.id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors border cursor-pointer ${
                  activeCard.status === 'ACTIVE'
                    ? 'bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                }`}
              >
                {activeCard.status === 'ACTIVE' ? 'Bekukan Kartu' : 'Aktifkan Kembali'}
              </button>
            )}
          </div>
        </div>

        {/* Card 3: Canteen POS Terminal Menu */}
        <div hidden={!planModules.includes('M13')} className="bg-white dark:bg-[#15142E] rounded-2xl border border-[#EADBCE] dark:border-[#2D2B59] p-6 flex flex-col justify-between shadow-xs hover:border-[#B48228] transition-all">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#19183F] text-[#DFBF73] flex items-center justify-center border border-[#B48228]/40">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <h3 className="font-serif font-bold text-base text-[#19183F] dark:text-white">Kantin Sehat POS</h3>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-md">
                  KASIR
                </span>
                {canManageMenu && (
                  <button
                    type="button"
                    onClick={() => setShowAddItemModal(true)}
                    className="px-2.5 py-1 bg-[#19183F] dark:bg-[#B48228] text-white hover:bg-[#252355] rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3 text-[#DFBF73] dark:text-white" />
                    <span>Menu</span>
                  </button>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
              {canteenItems.length === 0 ? (
                <p className="text-xs text-stone-500 italic py-4 text-center">Belum ada menu kantin tersedia.</p>
              ) : canteenItems.map((item: any) => (
                <div key={item.id} data-record-id={item.id} className="p-3 bg-[#FBF8F1] dark:bg-[#100F24] hover:bg-[#F4EFE6] dark:hover:bg-[#1B193A] rounded-xl border border-[#EADBCE] dark:border-[#2D2B59] flex items-center justify-between text-xs transition-colors gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-white dark:bg-stone-800 flex items-center justify-center shrink-0 border border-stone-200/80 shadow-2xs">
                      <FoodIllustration type={getFoodType(item.name)} className="w-8 h-8" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-serif font-bold text-sm text-[#19183F] dark:text-white truncate">{item.name}</div>
                      <div className="text-[11px] text-[#79768F] dark:text-[#A8A5C0] mt-0.5 flex items-center gap-2">
                        <span className="font-mono text-amber-600 dark:text-amber-400 font-bold tabular-nums">Rp {item.price.toLocaleString('id-ID')}</span>
                        <span>&bull;</span>
                        <span className="font-mono tabular-nums">Stok: {item.stock}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {canManageMenu && (
                      <>
                        <button
                          type="button"
                          onClick={() => setEditingItem(item)}
                          title="Edit Menu"
                          className="p-1 rounded-lg text-stone-500 hover:text-[#19183F] hover:bg-[#EADBCE]/50 dark:hover:bg-[#2D2B59] cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {confirmDeleteItemId === item.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteCanteenItem(item.id, item.name)}
                              className="px-2 py-1 text-[10px] font-bold bg-rose-600 text-white rounded-md"
                            >
                              Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteItemId(null)}
                              className="px-2 py-1 text-[10px] font-medium border border-stone-300 rounded-md"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteItemId(item.id)}
                            title="Hapus Menu"
                            className="p-1 rounded-lg text-stone-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </>
                    )}
                    <button
                      disabled={isSubmitting || item.stock <= 0 || !activeWallet}
                      onClick={() => handleBuyItem(item)}
                      className="px-2.5 py-1.5 bg-[#19183F] dark:bg-[#252355] hover:bg-[#232152] text-white rounded-xl text-xs font-semibold transition-colors shadow-xs disabled:opacity-40 cursor-pointer border border-[#B48228]/40"
                    >
                      Beli
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#EADBCE]/60 dark:border-[#2D2B59] text-[11px] text-[#79768F] dark:text-[#A8A5C0]">
            Transaksi otomatis memotong saldo dompet siswa dan mengurangi stok fisik kantin secara instan.
          </div>
        </div>
      </div>

      {/* Modal: Riwayat Mutasi Dompet */}
      {showTxModal && (
        <div role="dialog" aria-modal="true" aria-label="Riwayat Mutasi Dompet" className="fixed inset-0 z-50 bg-[#19183F]/70 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-[#e8e3d8] dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">Riwayat Mutasi Dompet</h2>
                <p className="text-xs text-stone-500">{activeWallet?.studentName || 'Siswa'}</p>
              </div>
              <button type="button" onClick={() => setShowTxModal(false)} className="p-1.5 rounded-lg border cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            {loadingTxs ? (
              <p className="text-xs text-stone-500 py-4 text-center">Memuat riwayat mutasi…</p>
            ) : walletTxs.length === 0 ? (
              <p className="text-xs text-stone-500 italic py-4 text-center">Belum ada transaksi tercatat.</p>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-stone-200 dark:divide-slate-800 text-xs">
                {walletTxs.map(tx => (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-stone-900 dark:text-slate-100">{tx.description || tx.type}</div>
                      <div className="text-[11px] text-stone-500 font-mono">{tx.timestamp ? new Date(tx.timestamp).toLocaleString('id-ID') : ''}</div>
                    </div>
                    <span className={`font-mono font-bold tabular-nums ${tx.type === 'TOPUP' ? 'text-emerald-700' : 'text-rose-600'}`}>
                      {tx.type === 'TOPUP' ? '+' : '-'}Rp {Number(tx.amount || 0).toLocaleString('id-ID')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Tambah Menu Kantin */}
      {showAddItemModal && (
        <div className="fixed inset-0 z-50 bg-[#19183F]/70 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">
              Tambah Menu Kantin Baru
            </h2>
            <form onSubmit={handleCreateCanteenItem} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Nama Menu Makanan / Minuman *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Roti Bakar Gandum Cokelat"
                  value={newItemForm.name}
                  onChange={e => setNewItemForm({ ...newItemForm, name: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Kategori</label>
                <select
                  value={newItemForm.category}
                  onChange={e => setNewItemForm({ ...newItemForm, category: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100"
                >
                  <option value="FOOD">Makanan Berat</option>
                  <option value="BEVERAGE">Minuman</option>
                  <option value="SNACK">Camilan Sehat</option>
                  <option value="STATIONERY">Alat Tulis / Koperasi</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Harga (IDR) *</label>
                  <input
                    type="number"
                    required
                    min="500"
                    step="500"
                    value={newItemForm.price}
                    onChange={e => setNewItemForm({ ...newItemForm, price: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Jumlah Stok Fisik *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={newItemForm.stock}
                    onChange={e => setNewItemForm({ ...newItemForm, stock: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none font-mono"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddItemModal(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#19183F] dark:bg-[#B48228] hover:bg-[#252355] disabled:opacity-50 rounded-xl shadow-xs cursor-pointer"
                >
                  {isSubmitting ? 'Menyimpan…' : 'Tambah Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Menu Kantin */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-[#19183F]/70 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">
              Edit Menu Kantin
            </h2>
            <form onSubmit={handleUpdateCanteenItem} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Nama Menu *</label>
                <input
                  type="text"
                  required
                  value={editingItem.name}
                  onChange={e => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Kategori</label>
                <select
                  value={editingItem.category || 'SNACK'}
                  onChange={e => setEditingItem({ ...editingItem, category: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100"
                >
                  <option value="FOOD">Makanan Berat</option>
                  <option value="BEVERAGE">Minuman</option>
                  <option value="SNACK">Camilan Sehat</option>
                  <option value="STATIONERY">Alat Tulis / Koperasi</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Harga (IDR) *</label>
                  <input
                    type="number"
                    required
                    min="500"
                    step="500"
                    value={editingItem.price}
                    onChange={e => setEditingItem({ ...editingItem, price: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Stok Fisik *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={editingItem.stock}
                    onChange={e => setEditingItem({ ...editingItem, stock: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none font-mono"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-3.5 py-2 text-xs font-semibold text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#19183F] dark:bg-[#B48228] hover:bg-[#252355] disabled:opacity-50 rounded-xl shadow-xs cursor-pointer"
                >
                  {isSubmitting ? 'Menyimpan…' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

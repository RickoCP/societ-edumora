import React, { useState } from 'react';
import { Wallet, ShoppingBag, QrCode, Plus, ArrowUpRight, Shield, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';

interface CanteenWalletViewProps {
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
  token,
  schoolId,
  userRole,
  notify,
  wallets,
  canteenItems,
  smartCards,
  onRefresh,
}: CanteenWalletViewProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<string>(wallets[0]?.studentId || 'std_001');
  const [topupAmount, setTopupAmount] = useState<number>(50000);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeWallet = wallets.find(w => w.studentId === selectedStudentId) || wallets[0];
  const activeCard = smartCards.find(c => c.studentId === selectedStudentId) || smartCards[0];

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
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
              FASE 5 · OPERASIONAL
            </span>
            <span className="text-xs font-bold text-slate-500">M12, M13, M14</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 mt-1">Dompet Digital Siswa, Kantin Cerdas & Kartu Pintar (NFC/QR)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Sistem pembayaran non-tunai nir-sentuh dengan batas transaksi harian perlindungan orang tua dan audit saldo ganda.
          </p>
        </div>
        <button
          onClick={onRefresh}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-200 self-start md:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Saldo & Stok</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Student Digital Wallet */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Wallet className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Dompet Digital Siswa (M12)</h3>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${activeWallet?.isFrozen ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                {activeWallet?.isFrozen ? 'DIBEKUKAN' : 'AKTIF'}
              </span>
            </div>

            <div className="mt-4 p-4 bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-xl shadow-xs">
              <div className="text-[11px] text-indigo-200 font-medium">Saldo Tersedia</div>
              <div className="text-2xl font-mono font-bold mt-1 tabular-nums">
                Rp {(activeWallet?.balance || 0).toLocaleString('id-ID')}
              </div>
              <div className="mt-3 pt-3 border-t border-indigo-800/60 flex items-center justify-between text-[11px] text-indigo-200">
                <span>Pemilik: <strong className="text-white">{activeWallet?.studentName || 'Kenji Pratama'}</strong></span>
                <span className="font-mono">NIS: {activeWallet?.nis || '202605001'}</span>
              </div>
            </div>

            <div className="mt-4 text-xs text-slate-600 space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Batas Belanja Harian:</span>
                <span className="font-mono font-semibold text-slate-800">Rp {(activeWallet?.dailySpendingLimit || 50000).toLocaleString('id-ID')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pembaruan Terakhir:</span>
                <span className="font-mono text-slate-500 text-[11px]">Hari ini</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-700 mb-2">Isi Saldo Cepat (Top-up VA / Tunai)</div>
            <div className="grid grid-cols-3 gap-2">
              {[25000, 50000, 100000].map(amt => (
                <button
                  key={amt}
                  disabled={isSubmitting}
                  onClick={() => handleTopup(amt)}
                  className="px-2.5 py-1.5 bg-slate-50 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-300 border border-slate-200 rounded text-xs font-mono font-semibold transition-colors text-slate-700 text-center disabled:opacity-50"
                >
                  +{amt / 1000}k
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Card 2: Virtual Smart Student Card (NFC/QR) */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Kartu Pelajar Pintar (M14)</h3>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${activeCard?.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                {activeCard?.status || 'ACTIVE'}
              </span>
            </div>

            <div className="mt-4 p-4 border border-dashed border-slate-300 rounded-xl bg-slate-50 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">UID Chip NFC</div>
                <div className="text-xs font-mono font-bold text-slate-900 mt-0.5">{activeCard?.cardUid || 'NFC-SDN-882190'}</div>
                <div className="text-[10px] font-mono text-slate-500 mt-2">Token Dinamis Anti-Clone:</div>
                <div className="text-xs font-mono text-indigo-700 font-semibold truncate max-w-[140px]">{activeCard?.qrToken || 'EDUMORA_TOKEN_KENJI'}</div>
              </div>
              <div className="w-16 h-16 bg-white border border-slate-300 rounded-lg flex items-center justify-center p-1.5 shadow-xs shrink-0">
                <div className="w-full h-full bg-slate-900 rounded-xs flex items-center justify-center text-[10px] font-mono text-white font-bold">
                  QR
                </div>
              </div>
            </div>

            <p className="mt-3 text-[11px] text-slate-500 leading-relaxed">
              Dapat di-tap di gerbang presensi RFID, peminjaman buku perpustakaan, dan kasir kantin tanpa uang tunai fisik.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">Status Keamanan:</span>
            {activeCard && (
              <button
                onClick={() => handleToggleFreeze(activeCard.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors border ${
                  activeCard.status === 'ACTIVE'
                    ? 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                    : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                }`}
              >
                {activeCard.status === 'ACTIVE' ? 'Bekukan Kartu' : 'Aktifkan Kembali'}
              </button>
            )}
          </div>
        </div>

        {/* Card 3: Canteen POS Terminal Menu */}
        <div className="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-indigo-600" />
                <h3 className="text-sm font-bold text-slate-900">Kantin Sehat POS (M13)</h3>
              </div>
              <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded">
                KASIR TERKONEKSI
              </span>
            </div>

            <div className="mt-4 space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
              {canteenItems.map((item: any) => (
                <div key={item.id} className="p-2.5 bg-slate-50 hover:bg-slate-100/80 rounded-lg border border-slate-200 flex items-center justify-between text-xs transition-colors">
                  <div>
                    <div className="font-semibold text-slate-900">{item.name}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                      <span className="font-mono text-indigo-700 font-bold">Rp {item.price.toLocaleString('id-ID')}</span>
                      <span>·</span>
                      <span className="font-mono">Stok: {item.stock}</span>
                    </div>
                  </div>
                  <button
                    disabled={isSubmitting || item.stock <= 0}
                    onClick={() => handleBuyItem(item)}
                    className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[11px] font-semibold transition-colors shadow-xs disabled:opacity-40"
                  >
                    Beli (Debit)
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400">
            Transaksi otomatis memotong saldo dompet siswa dan mengurangi stok fisik kantin secara instan.
          </div>
        </div>
      </div>
    </div>
  );
}

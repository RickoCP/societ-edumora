import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Wallet,
  ShoppingBag,
  QrCode,
  Plus,
  Minus,
  ShieldCheck,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Search,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Receipt,
  BarChart3,
  Download,
  Lock,
  ExternalLink,
  Sparkles,
  Store,
} from 'lucide-react';
import { FoodIllustration } from './StudentPortalViews.tsx';
import { CooperativeStoreSection, SmartCardLifecycleControls } from './DomainModulesPanel.tsx';

const getFoodType = (name: string) => {
  const n = (name || '').toLowerCase();
  if (n.includes('puding') || n.includes('coklat') && !n.includes('susu')) return 'puding_cokelat';
  if (n.includes('susu') || n.includes('yogurt')) return 'susu';
  if (n.includes('jus') || n.includes('teh') || n.includes('mineral') || n.includes('air')) return 'teh_manis';
  if (n.includes('roti') || n.includes('sandwich') || n.includes('keju')) return 'roti_keju';
  if (n.includes('mie') || n.includes('goreng')) return 'mie_goreng';
  if (n.includes('soto') || n.includes('bakso')) return 'bakso';
  if (n.includes('pisang') || n.includes('salad') || n.includes('buah')) return 'pisang_goreng';
  if (n.includes('ayam') || n.includes('nasi') || n.includes('bento')) return 'nasi_ayam';
  return 'nasi_ayam';
};

const formatRp = (amount: number) => `Rp${Math.round(Number(amount || 0)).toLocaleString('id-ID')}`;

const categoryLabel = (cat?: string) => {
  switch (String(cat || '').toUpperCase()) {
    case 'FOOD':
      return 'Makanan';
    case 'BEVERAGE':
      return 'Minuman';
    case 'SNACK':
      return 'Camilan';
    case 'STATIONERY':
      return 'Koperasi';
    default:
      return 'Menu';
  }
};

const paymentStatusMeta = (status?: string) => {
  const s = String(status || '').toUpperCase();
  if (s === 'PAID' || s === 'SETTLEMENT') {
    return {
      label: 'Lunas',
      cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
    };
  }
  if (s === 'PENDING' || s === 'REVIEW') {
    return {
      label: s === 'REVIEW' ? 'Perlu Tinjauan' : 'Menunggu Pembayaran',
      cls: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
    };
  }
  if (s === 'CANCELLED' || s === 'EXPIRED' || s === 'FAILED') {
    return {
      label: s === 'CANCELLED' ? 'Dibatalkan' : 'Kedaluwarsa',
      cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
    };
  }
  return {
    label: s || 'Diproses',
    cls: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  };
};

function downloadCsv(name: string, rows: (string | number)[][]) {
  const safe = (v: string | number) => {
    const s = String(v ?? '');
    const clean = /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
    return '"' + clean.replaceAll('"', '""') + '"';
  };
  const csv = rows.map(r => r.map(safe).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `${name}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function CanteenBoothIllustration({ className = 'w-28 h-24' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 128" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="canteenRoof" x1="28" y1="22" x2="152" y2="54" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#DDD6FE" />
        </linearGradient>
        <linearGradient id="canteenBody" x1="40" y1="54" x2="140" y2="118" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F5F3FF" />
          <stop offset="1" stopColor="#C4B5FD" />
        </linearGradient>
        <linearGradient id="coinGold" x1="0" y1="0" x2="26" y2="26" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FDE047" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      {/* Decorative foliage */}
      <ellipse cx="26" cy="96" rx="18" ry="24" fill="#4ADE80" fillOpacity="0.85" />
      <ellipse cx="158" cy="96" rx="15" ry="22" fill="#4ADE80" fillOpacity="0.8" />
      {/* Booth body */}
      <rect x="38" y="48" width="104" height="68" rx="12" fill="url(#canteenBody)" />
      {/* Inner counter window */}
      <rect x="48" y="56" width="84" height="40" rx="8" fill="#4C1D95" fillOpacity="0.82" />
      {/* Healthy bowls & drink inside counter */}
      <ellipse cx="68" cy="88" rx="12" ry="6" fill="#FBBF24" />
      <path d="M58 86C58 78 78 78 78 86H58Z" fill="#FB923C" />
      <ellipse cx="90" cy="88" rx="11" ry="5.5" fill="#FDE68A" />
      <path d="M81 86C81 79 99 79 99 86H81Z" fill="#34D399" />
      <rect x="108" y="70" width="15" height="22" rx="4" fill="#FEF08A" />
      <rect x="106" y="67" width="19" height="4" rx="2" fill="#FFFFFF" />
      <path d="M117 67L121 59" stroke="#F472B6" strokeWidth="2.5" strokeLinecap="round" />
      {/* Counter ledge */}
      <rect x="34" y="94" width="112" height="10" rx="5" fill="#EDE9FE" />
      {/* Striped awning */}
      <path d="M32 32H148L154 52C154 57 148 60 142 60C136 60 132 57 132 52C132 57 126 60 120 60C114 60 110 57 110 52C110 57 104 60 98 60C92 60 88 57 88 52C88 57 82 60 76 60C70 60 66 57 66 52C66 57 60 60 54 60C48 60 44 57 44 52C44 57 38 60 32 60C28 60 26 56 27 52L32 32Z" fill="url(#canteenRoof)" />
      <path d="M44 32H66L66 55C66 58 60 60 54 60C48 60 44 58 44 55V32Z" fill="#8B5CF6" />
      <path d="M88 32H110L110 55C110 58 104 60 98 60C92 60 88 58 88 55V32Z" fill="#8B5CF6" />
      <path d="M132 32H148L154 52C154 57 148 60 142 60C136 60 132 57 132 52V32Z" fill="#8B5CF6" />
      {/* Top sign */}
      <rect x="44" y="14" width="92" height="18" rx="7" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.5" />
      <text x="90" y="26" textAnchor="middle" fill="#4C1D95" fontSize="8.5" fontWeight="800" fontFamily="system-ui, sans-serif">
        KANTIN SEKOLAH
      </text>
      {/* Golden coin stack */}
      <ellipse cx="22" cy="112" rx="12" ry="4.5" fill="#D97706" />
      <ellipse cx="22" cy="107" rx="12" ry="4.5" fill="url(#coinGold)" />
      <ellipse cx="22" cy="102" rx="12" ry="4.5" fill="#FDE047" />
      <ellipse cx="154" cy="111" rx="10" ry="4" fill="#F59E0B" />
      <ellipse cx="154" cy="106" rx="10" ry="4" fill="#FDE047" />
    </svg>
  );
}

function StudentAvatarBadge({ name }: { name: string }) {
  const initial = (name || 'S').trim().charAt(0).toUpperCase();
  return (
    <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#EDE9FE] to-[#DDD6FE] dark:from-indigo-900/70 dark:to-purple-900/70 border-2 border-white dark:border-slate-700 shadow-xs flex items-center justify-center shrink-0 overflow-hidden">
      <svg viewBox="0 0 44 44" className="w-11 h-11" aria-hidden="true">
        <circle cx="22" cy="22" r="22" fill="#EDE9FE" />
        <path d="M10 42C11 33 16 30 22 30C28 30 33 33 34 42" fill="#FFFFFF" />
        <path d="M19 30L22 36L25 30" fill="#6D28D9" />
        <circle cx="22" cy="19" r="8.5" fill="#FCD5B5" />
        <path d="M13.5 18C13.5 12 17 9 22 9C27 9 30.5 12 30.5 18C29 14.5 25.5 13.5 22 13.5C18.5 13.5 15 14.5 13.5 18Z" fill="#312E81" />
        <circle cx="19" cy="19.5" r="1.1" fill="#1E1B4B" />
        <circle cx="25" cy="19.5" r="1.1" fill="#1E1B4B" />
        <path d="M19.5 23C20.8 24.2 23.2 24.2 24.5 23" stroke="#9A3412" strokeWidth="1.2" strokeLinecap="round" fill="none" />
        <title>{initial}</title>
      </svg>
    </div>
  );
}

interface CanteenWalletViewProps {
  planModules: string[];
  demo?: boolean;
  token: string;
  schoolId: string;
  userRole: string;
  notify: (msg: string, type?: 'success' | 'error') => void;
  wallets?: any[];
  canteenItems?: any[];
  smartCards?: any[];
  onRefresh?: () => void;
}

export default function CanteenWalletView({
  planModules,
  demo = true,
  token,
  schoolId,
  userRole,
  notify,
  wallets: propWallets = [],
  canteenItems: propItems = [],
  smartCards: propSmartCards = [],
  onRefresh,
}: CanteenWalletViewProps) {
  const isStudent = userRole === 'STUDENT';
  const isCanteenStaff = ['CANTEEN_OPERATOR', 'SCHOOL_ADMIN', 'SCHOOL_PRINCIPAL', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(userRole);
  const canManageMenu = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'CANTEEN_OPERATOR', 'PLATFORM_SUPER_ADMIN'].includes(userRole);
  const canTopupDemo = Boolean(demo && ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(userRole));
  const canFreezeCard = ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(userRole);

  const hasWalletModule = planModules.includes('M12');
  const hasCanteenModule = planModules.includes('M13');
  const hasCardModule = planModules.includes('M14');

  // Unified data state (hydrates directly from live API endpoints for all roles)
  const [items, setItems] = useState<any[]>(propItems);
  const [wallets, setWallets] = useState<any[]>(propWallets);
  const [smartCards, setSmartCards] = useState<any[]>(propSmartCards);
  const [meData, setMeData] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [report, setReport] = useState<any>(null);
  const [paymentConfig, setPaymentConfig] = useState<{ enabled: boolean; mode: string }>({
    enabled: false,
    mode: demo ? 'DEMO_WALLET' : 'NOT_CONFIGURED',
  });
  const [loadingData, setLoadingData] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');

  // UI state
  const [selectedStudentId, setSelectedStudentId] = useState<string>(propWallets[0]?.studentId || '');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [cart, setCart] = useState<Record<string, number>>({});
  const [confirmOrder, setConfirmOrder] = useState(false);
  const [orderKey, setOrderKey] = useState(() => crypto.randomUUID());
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Modals / Bottom sheets
  const [showQrSheet, setShowQrSheet] = useState(false);
  const [showTxModal, setShowTxModal] = useState(false);
  const [staffWalletTxs, setStaffWalletTxs] = useState<any[]>([]);
  const [loadingTxs, setLoadingTxs] = useState(false);
  const [showAddItemModal, setShowAddItemModal] = useState(false);
  const [newItemForm, setNewItemForm] = useState({ name: '', price: 10000, stock: 20, category: 'SNACK' });
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [confirmDeleteItemId, setConfirmDeleteItemId] = useState<string | null>(null);

  // Section refs for quick navigation
  const menuRef = useRef<HTMLDivElement>(null);
  const cartRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<HTMLDivElement>(null);
  const reportRef = useRef<HTMLDivElement>(null);

  const scrollTo = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // Sync incoming props if parent refreshes
  useEffect(() => {
    if (propItems.length > 0) setItems(propItems);
  }, [propItems]);

  useEffect(() => {
    if (propWallets.length > 0) {
      setWallets(propWallets);
      setSelectedStudentId(prev => prev || propWallets[0]?.studentId || '');
    }
  }, [propWallets]);

  useEffect(() => {
    if (propSmartCards.length > 0) setSmartCards(propSmartCards);
  }, [propSmartCards]);

  const apiFetch = async (path: string, init?: RequestInit) => {
    const res = await fetch(`/api/v1/schools/${schoolId}/${path}`, {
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
    if (!silent) setLoadingData(true);
    setErrorBanner('');
    try {
      const [catalogData, cfgData, paymentData] = await Promise.all([
        hasCanteenModule ? apiFetch('canteen/items').catch(() => propItems) : Promise.resolve(propItems),
        hasCanteenModule
          ? apiFetch('canteen/payment-config').catch(() => ({ enabled: false, mode: demo ? 'DEMO_WALLET' : 'NOT_CONFIGURED' }))
          : Promise.resolve({ enabled: false, mode: demo ? 'DEMO_WALLET' : 'NOT_CONFIGURED' }),
        hasCanteenModule ? apiFetch('canteen/payments').catch(() => []) : Promise.resolve([]),
      ]);
      if (Array.isArray(catalogData)) setItems(catalogData);
      if (cfgData) setPaymentConfig({ enabled: Boolean(cfgData.enabled), mode: cfgData.mode || (demo ? 'DEMO_WALLET' : 'NOT_CONFIGURED') });
      if (Array.isArray(paymentData)) setPayments(paymentData);

      if (isStudent) {
        const own = await apiFetch('canteen/me');
        setMeData(own);
        setSelectedStudentId(own?.studentId || '');
      } else if (isCanteenStaff) {
        const [buyerData, reportData, cardData] = await Promise.all([
          apiFetch(demo ? 'wallets' : 'canteen/buyers').catch(() => propWallets),
          hasCanteenModule ? apiFetch('canteen/report').catch(() => null) : Promise.resolve(null),
          canFreezeCard && hasCardModule ? apiFetch('smart-cards').catch(() => propSmartCards) : Promise.resolve(propSmartCards),
        ]);
        if (Array.isArray(buyerData)) {
          setWallets(buyerData);
          setSelectedStudentId(prev => (buyerData.some((b: any) => b.studentId === prev) ? prev : buyerData[0]?.studentId || ''));
        }
        if (reportData) setReport(reportData);
        if (Array.isArray(cardData)) setSmartCards(cardData);
      }
    } catch (e) {
      setErrorBanner(e instanceof Error ? e.message : 'Gagal memuat data kantin & dompet.');
    } finally {
      if (!silent) setLoadingData(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, [schoolId, token, userRole, demo]);

  // Poll pending Midtrans checkout creation in non-demo mode
  useEffect(() => {
    if (demo || !payments.some(p => p.status === 'PENDING' && p.checkoutState === 'CREATING')) return;
    const timer = setTimeout(() => void loadWorkspace(true), 5000);
    return () => clearTimeout(timer);
  }, [payments, demo]);

  // Derived active wallet & card
  const activeWallet = useMemo(() => {
    if (isStudent) {
      return meData?.wallet
        ? {
            studentId: meData.studentId,
            studentName: meData.studentName,
            nis: meData.nis,
            classroomName: meData.classroomName,
            balance: meData.wallet.balance,
            dailySpendingLimit: meData.wallet.dailySpendingLimit,
            isFrozen: meData.wallet.isFrozen,
          }
        : null;
    }
    return wallets.find(w => w.studentId === selectedStudentId) || wallets[0] || null;
  }, [isStudent, meData, wallets, selectedStudentId]);

  const activeCard = useMemo(() => {
    if (isStudent) return meData?.card || null;
    return smartCards.find(c => c.studentId === activeWallet?.studentId) || null;
  }, [isStudent, meData, smartCards, activeWallet?.studentId]);

  const studentIdForOrder = isStudent ? meData?.studentId || '' : selectedStudentId;
  const studentTransactions: any[] = isStudent ? (Array.isArray(meData?.transactions) ? meData.transactions : []) : staffWalletTxs;
  const spentToday = isStudent ? Number(meData?.spentToday || 0) : 0;
  const dailyLimit = Number(activeWallet?.dailySpendingLimit || 0);
  const dailyLimitPct = dailyLimit > 0 ? Math.min(100, Math.round((spentToday / dailyLimit) * 100)) : 0;

  // Real computed spending total from actual recorded payments (NO fabricated stats!)
  const settledPayments = useMemo(
    () => payments.filter(p => String(p.status || '').toUpperCase() === 'PAID'),
    [payments]
  );
  const totalSettledGateway = useMemo(
    () => settledPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [settledPayments]
  );

  // Payment Mode Display Meta (clearly distinguishing Demo vs Real Transactions)
  const paymentModeBanner = useMemo(() => {
    const mode = paymentConfig.mode || (demo ? 'DEMO_WALLET' : 'NOT_CONFIGURED');
    if (demo || mode === 'DEMO_WALLET') {
      return {
        isDemo: true,
        badge: 'Mode Demo · Dompet Sintetis',
        title: 'Mode Pembayaran Demo (Dompet Sintetis)',
        desc: 'Transaksi menggunakan saldo dompet demo simulasi. Tidak memproses dana asli maupun gateway pembayaran Midtrans.',
        cardCls: 'bg-amber-50/95 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/70 text-amber-950 dark:text-amber-100',
        badgeCls: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-900/50 dark:text-amber-200 dark:border-amber-700',
      };
    }
    if (mode === 'PRODUCTION') {
      return {
        isDemo: false,
        badge: 'Transaksi Sebenarnya · Midtrans',
        title: 'Transaksi Sebenarnya (Midtrans Produksi)',
        desc: 'Pembayaran riil diproses melalui Midtrans Snap; total dihitung ulang di server dan status diverifikasi lewat webhook & rekonsiliasi.',
        cardCls: 'bg-emerald-50/95 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70 text-emerald-950 dark:text-emerald-100',
        badgeCls: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-200 dark:border-emerald-700',
      };
    }
    if (mode === 'SANDBOX') {
      return {
        isDemo: false,
        badge: 'Midtrans Sandbox · Uji Gateway',
        title: 'Transaksi Gateway Midtrans Sandbox',
        desc: 'Menggunakan lingkungan uji Midtrans Sandbox (bukan dana riil produksi) dengan verifikasi webhook dan rekonsiliasi server.',
        cardCls: 'bg-sky-50/95 dark:bg-sky-950/30 border-sky-200 dark:border-sky-800/70 text-sky-950 dark:text-sky-100',
        badgeCls: 'bg-sky-100 text-sky-800 border-sky-300 dark:bg-sky-900/50 dark:text-sky-200 dark:border-sky-700',
      };
    }
    return {
      isDemo: false,
      badge: 'Gateway Belum Aktif',
      title: 'Gateway Pembayaran Belum Dikonfigurasi',
      desc: 'Transaksi sebenarnya memerlukan konfigurasi Midtrans pada profil environment sekolah. Hubungi administrator sekolah.',
      cardCls: 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200',
      badgeCls: 'bg-slate-200 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-600',
    };
  }, [demo, paymentConfig.mode]);

  // Cart helpers
  const updateCart = (itemId: string, delta: number) => {
    const product = items.find(d => d.id === itemId);
    if (!product) return;
    setOrderKey(crypto.randomUUID());
    setConfirmOrder(false);
    setCart(prev => {
      const nextQty = (prev[itemId] || 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: Math.min(nextQty, Math.max(1, Number(product.stock || 1))) };
    });
  };

  const cartLines = useMemo(
    () =>
      Object.entries(cart)
        .map(([itemId, qty]) => {
          const product = items.find(d => d.id === itemId);
          return product && qty > 0
            ? { itemId, qty, name: product.name, price: Number(product.price || 0), stock: Number(product.stock || 0) }
            : null;
        })
        .filter((x): x is { itemId: string; qty: number; name: string; price: number; stock: number } => Boolean(x)),
    [cart, items]
  );

  const cartCount = useMemo(() => cartLines.reduce((sum, l) => sum + l.qty, 0), [cartLines]);
  const cartTotal = useMemo(() => cartLines.reduce((sum, l) => sum + l.price * l.qty, 0), [cartLines]);

  const canPayCanteen =
    !isSubmitting &&
    cartLines.length > 0 &&
    Boolean(studentIdForOrder) &&
    (demo
      ? hasWalletModule && (!isStudent || (Boolean(activeWallet) && !activeWallet.isFrozen))
      : paymentConfig.enabled);

  // Filtered products
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: items.length, FOOD: 0, BEVERAGE: 0, SNACK: 0 };
    for (const it of items) {
      const c = String(it.category || '').toUpperCase();
      if (c in counts) counts[c] += 1;
    }
    return counts;
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter(it => {
      const matchCat = categoryFilter === 'ALL' || String(it.category || '').toUpperCase() === categoryFilter;
      const matchQuery = !q || String(it.name || '').toLowerCase().includes(q) || categoryLabel(it.category).toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [items, search, categoryFilter]);

  // Actions
  const handleRefreshAll = async () => {
    await loadWorkspace();
    onRefresh?.();
  };

  const handleSubmitOrder = async () => {
    if (!cartLines.length || !studentIdForOrder) return;
    if (demo && isStudent && activeWallet && activeWallet.balance < cartTotal) {
      notify(`Saldo dompet tidak mencukupi (Total: ${formatRp(cartTotal)}, Saldo: ${formatRp(activeWallet.balance)})`, 'error');
      return;
    }
    setIsSubmitting(true);
    setErrorBanner('');
    try {
      const payloadItems = cartLines.map(({ itemId, qty }) => ({ itemId, qty }));
      if (demo) {
        await apiFetch('canteen/order', {
          method: 'POST',
          body: JSON.stringify({
            studentId: studentIdForOrder,
            items: payloadItems,
            paymentMethod: 'WALLET',
            idempotencyKey: orderKey,
          }),
        });
        notify(`Pembelian senilai ${formatRp(cartTotal)} berhasil diproses menggunakan Dompet Demo.`, 'success');
      } else {
        const res = await apiFetch('canteen/checkout', {
          method: 'POST',
          body: JSON.stringify({
            studentId: studentIdForOrder,
            items: payloadItems,
            idempotencyKey: orderKey,
          }),
        });
        notify(
          res?.paymentUrl
            ? 'Pesanan Midtrans siap dibayar. Buka tautan pembayaran di riwayat.'
            : 'Pesanan dicatat; sistem sedang menyiapkan tautan pembayaran Midtrans.',
          'success'
        );
      }
      setCart({});
      setConfirmOrder(false);
      setOrderKey(crypto.randomUUID());
      await handleRefreshAll();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Pembayaran gagal diproses.';
      setErrorBanner(msg);
      notify(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReconcilePayment = async (paymentId: string) => {
    setIsSubmitting(true);
    try {
      await apiFetch(`canteen/payments/${encodeURIComponent(paymentId)}/reconcile`, {
        method: 'POST',
        body: JSON.stringify({}),
      });
      notify('Status pembayaran telah diperiksa ulang ke server.', 'success');
      await loadWorkspace(true);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memeriksa status pembayaran', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTopupDemo = async (amount: number) => {
    if (!canTopupDemo || !activeWallet?.studentId) return;
    setIsSubmitting(true);
    try {
      const res = await apiFetch(`wallets/${encodeURIComponent(activeWallet.studentId)}/topup`, {
        method: 'POST',
        body: JSON.stringify({ amount }),
      });
      notify(
        `Top-up demo ${formatRp(amount)} berhasil. Saldo baru: ${formatRp(res?.newBalance ?? 0)}`,
        'success'
      );
      await handleRefreshAll();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Top-up gagal', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const loadStaffWalletTransactions = async (studentId: string) => {
    if (!token || !studentId) return;
    setShowTxModal(true);
    setLoadingTxs(true);
    try {
      const data = await apiFetch(`wallets/${encodeURIComponent(studentId)}/transactions`);
      setStaffWalletTxs(Array.isArray(data) ? data : []);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memuat riwayat mutasi', 'error');
    } finally {
      setLoadingTxs(false);
    }
  };

  const handleToggleFreeze = async (cardId: string) => {
    if (!canFreezeCard || !cardId) return;
    setIsSubmitting(true);
    try {
      const data = await apiFetch(`smart-cards/${encodeURIComponent(cardId)}/toggle-freeze`, {
        method: 'POST',
      });
      notify(`Status kartu diubah menjadi: ${data?.status || 'diperbarui'}`, 'success');
      await handleRefreshAll();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal mengubah status kartu', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateCanteenItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageMenu) return;
    setIsSubmitting(true);
    try {
      await apiFetch('canteen/items', {
        method: 'POST',
        body: JSON.stringify(newItemForm),
      });
      notify(`Menu ${newItemForm.name} berhasil ditambahkan.`, 'success');
      setShowAddItemModal(false);
      setNewItemForm({ name: '', price: 10000, stock: 20, category: 'SNACK' });
      await handleRefreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menambah menu', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateCanteenItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageMenu || !editingItem) return;
    setIsSubmitting(true);
    try {
      await apiFetch(`canteen/items/${encodeURIComponent(editingItem.id)}`, {
        method: 'PUT',
        body: JSON.stringify(editingItem),
      });
      notify(`Menu ${editingItem.name} berhasil diperbarui.`, 'success');
      setEditingItem(null);
      await handleRefreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memperbarui menu', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCanteenItem = async (itemId: string, itemName: string) => {
    setConfirmDeleteItemId(null);
    if (!canManageMenu) return;
    try {
      await apiFetch(`canteen/items/${encodeURIComponent(itemId)}`, { method: 'DELETE' });
      notify(`Menu "${itemName}" berhasil dihapus.`, 'success');
      await handleRefreshAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menghapus menu', 'error');
    }
  };

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {/* 1. PURPLE HERO BANNER (Edumora Mobile-First Identity) */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B2ED6] via-[#6D3BE8] to-[#8C5CF7] text-white p-4 sm:p-5 shadow-lg shadow-indigo-500/15">
        <div className="absolute -right-8 -top-10 w-44 h-44 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="absolute -left-10 -bottom-12 w-36 h-36 rounded-full bg-purple-300/15 blur-2xl pointer-events-none" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-xs flex items-center justify-center shrink-0 mt-0.5">
              <Wallet className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-tight text-white">
                Kantin &amp; Dompet
              </h1>
              <p className="text-xs sm:text-sm text-indigo-100/95 mt-1 leading-snug max-w-md">
                Belanja di kantin sekolah, kelola saldo, dan pantau transaksi dengan mudah.
              </p>
            </div>
          </div>

          <div className="shrink-0 hidden min-[360px]:block">
            <CanteenBoothIllustration className="w-24 h-20 sm:w-36 sm:h-24 drop-shadow-md" />
          </div>
        </div>
      </section>

      {/* 2. EXPLICIT PAYMENT MODE DISTINCTION BANNER (Demo vs Real Transactions) */}
      <section
        aria-label="Mode Pembayaran Kantin"
        className={`rounded-2xl border p-3 sm:p-3.5 flex items-start gap-3 ${paymentModeBanner.cardCls}`}
      >
        <div className="mt-0.5 shrink-0">
          {paymentModeBanner.isDemo ? (
            <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          ) : paymentConfig.enabled ? (
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          )}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-bold leading-snug">{paymentModeBanner.title}</span>
            <span className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-bold ${paymentModeBanner.badgeCls}`}>
              {paymentModeBanner.badge}
            </span>
          </div>
          <p className="text-[11px] sm:text-xs opacity-90 leading-relaxed">{paymentModeBanner.desc}</p>
        </div>
      </section>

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

      {/* 3. STUDENT / WALLET HERO CARD */}
      {hasWalletModule && (
        <section className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3.5">
          {/* Header Row: Profile / Picker + QR Pembayaran */}
          <div className="flex items-center justify-between gap-2.5">
            {isStudent ? (
              <div className="flex items-center gap-3 min-w-0">
                <StudentAvatarBadge name={activeWallet?.studentName || 'Siswa'} />
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white truncate">
                    {activeWallet?.studentName || 'Dompet Siswa'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {activeWallet?.classroomName ? activeWallet.classroomName : activeWallet?.nis ? `NIS ${activeWallet.nis}` : 'Akun Siswa'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex-1 min-w-0">
                <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Pilih Siswa / Pembeli Kantin
                </label>
                <select
                  aria-label="Pilih siswa kantin"
                  value={selectedStudentId}
                  onChange={e => {
                    setSelectedStudentId(e.target.value);
                    setOrderKey(crypto.randomUUID());
                  }}
                  className="w-full max-w-sm rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#F8F7FE] dark:bg-slate-900 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white"
                >
                  {wallets.length === 0 && <option value="">Belum ada data siswa</option>}
                  {wallets.map(w => (
                    <option key={w.studentId} value={w.studentId}>
                      {w.studentName} {w.nis ? `· ${w.nis}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-1.5 shrink-0">
              {hasCardModule && (
                <button
                  type="button"
                  onClick={() => setShowQrSheet(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gradient-to-r from-[#5B2ED6] to-[#7C3AED] hover:opacity-95 text-white text-xs font-bold shadow-xs cursor-pointer transition-opacity"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>QR Pembayaran</span>
                </button>
              )}
              <button
                type="button"
                aria-label="Segarkan saldo dan stok"
                onClick={() => void handleRefreshAll()}
                disabled={loadingData}
                className="p-2 rounded-xl border border-indigo-100 dark:border-slate-700 bg-[#F8F7FE] dark:bg-slate-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* Balance & Daily Limit Panel */}
          <div className="rounded-2xl bg-[#F5F3FF] dark:bg-indigo-950/35 border border-indigo-100/80 dark:border-indigo-900/50 p-3.5 sm:p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-800 flex items-center justify-center shrink-0 text-[#5B2ED6] dark:text-indigo-400 shadow-2xs">
                  <Wallet className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Saldo Dompet</span>
                    {activeWallet && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                          activeWallet.isFrozen
                            ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800'
                            : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                        }`}
                      >
                        {activeWallet.isFrozen ? 'Dibekukan' : 'Aktif'}
                      </span>
                    )}
                  </div>
                  <div className="text-2xl sm:text-3xl font-extrabold text-[#1E164B] dark:text-white tabular-nums tracking-tight mt-0.5">
                    {activeWallet ? formatRp(activeWallet.balance) : demo ? 'Rp0' : 'Mode Gateway'}
                  </div>
                </div>
              </div>

              {/* Action Buttons (Role-appropriate; NO Transfer / Self-Topup for Student) */}
              <div className="flex flex-wrap items-center gap-2">
                {isStudent ? (
                  <>
                    <button
                      type="button"
                      onClick={() => scrollTo(historyRef)}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 text-xs font-bold text-[#2E1F7A] dark:text-indigo-200 hover:bg-indigo-50/70 cursor-pointer shadow-2xs"
                    >
                      <Receipt className="w-3.5 h-3.5 text-[#6D3BE8]" />
                      <span>Riwayat</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollTo(menuRef)}
                      className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B2ED6] hover:bg-[#4C22C2] text-white text-xs font-bold cursor-pointer shadow-2xs"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Belanja Kantin</span>
                    </button>
                  </>
                ) : (
                  <>
                    {activeWallet && (
                      <button
                        type="button"
                        onClick={() => void loadStaffWalletTransactions(activeWallet.studentId)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 text-xs font-bold text-[#2E1F7A] dark:text-indigo-200 hover:bg-indigo-50/70 cursor-pointer"
                      >
                        <Receipt className="w-3.5 h-3.5 text-[#6D3BE8]" />
                        <span>Riwayat Mutasi</span>
                      </button>
                    )}
                    {canManageMenu && (
                      <button
                        type="button"
                        onClick={() => setShowAddItemModal(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#5B2ED6] hover:bg-[#4C22C2] text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Menu</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Daily Spending Limit Progress */}
            {activeWallet && dailyLimit > 0 && (
              <div className="mt-3 pt-3 border-t border-indigo-200/60 dark:border-indigo-800/50 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 dark:text-slate-300 font-medium">
                    Batas Pengeluaran Harian
                  </span>
                  <span className="font-bold text-[#1E164B] dark:text-white tabular-nums">
                    {formatRp(dailyLimit)}
                  </span>
                </div>
                {isStudent && (
                  <>
                    <div className="h-2 w-full rounded-full bg-indigo-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          dailyLimitPct >= 90 ? 'bg-rose-500' : 'bg-gradient-to-r from-[#5B2ED6] to-[#8C5CF7]'
                        }`}
                        style={{ width: `${dailyLimitPct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>Terpakai hari ini: {formatRp(spentToday)}</span>
                      <span>Sisa kuota hari ini: {formatRp(Math.max(0, dailyLimit - spentToday))}</span>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Admin-only Demo Quick Topup */}
            {canTopupDemo && activeWallet && (
              <div className="mt-3 pt-3 border-t border-indigo-200/60 dark:border-indigo-800/50 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#4C1D95] dark:text-indigo-300">
                  Isi Saldo Demo (Admin):
                </span>
                <div className="flex items-center gap-1.5">
                  {[25000, 50000, 100000].map(amt => (
                    <button
                      key={amt}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleTopupDemo(amt)}
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 hover:bg-[#5B2ED6] hover:text-white text-[#2E1F7A] dark:text-indigo-200 text-xs font-bold tabular-nums transition-colors cursor-pointer disabled:opacity-50"
                    >
                      +{amt / 1000}rb
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Student Security Policy Notice (explicitly explaining no P2P transfer & parental/admin topup) */}
          {isStudent && (
            <div className="flex items-start gap-2 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 px-3 py-2.5 text-[11px] text-slate-600 dark:text-slate-300">
              <Lock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {meData?.policy?.transferNotice || 'Transfer saldo antar siswa tidak diaktifkan sesuai kebijakan keamanan sekolah.'}{' '}
                {meData?.policy?.topupNotice || 'Pengisian saldo dompet dilakukan oleh orang tua atau admin sekolah.'}
              </p>
            </div>
          )}
        </section>
      )}

      {/* 4. COMPACT QUICK NAVIGATION STRIP (4 columns, zero horizontal overflow) */}
      <section aria-label="Pintasan Kantin" className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-2.5 sm:p-3 shadow-xs">
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={() => scrollTo(menuRef)}
            className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-2xl hover:bg-[#F5F3FF] dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <div className="relative w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#5B2ED6] dark:text-indigo-300 flex items-center justify-center">
              <Store className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#5B2ED6] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {items.length}
              </span>
            </div>
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-tight text-center">
              Menu Kantin
            </span>
          </button>

          <button
            type="button"
            onClick={() => scrollTo(cartRef)}
            className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-2xl hover:bg-[#F5F3FF] dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <div className="relative w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartCount}
                </span>
              )}
            </div>
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-tight text-center">
              Keranjang
            </span>
          </button>

          <button
            type="button"
            onClick={() => scrollTo(historyRef)}
            className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-2xl hover:bg-[#F5F3FF] dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-tight text-center">
              Riwayat
            </span>
          </button>

          {isCanteenStaff && report ? (
            <button
              type="button"
              onClick={() => scrollTo(reportRef)}
              className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-2xl hover:bg-[#F5F3FF] dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-300 flex items-center justify-center">
                <BarChart3 className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-tight text-center">
                Laporan
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowQrSheet(true)}
              className="flex flex-col items-center justify-center gap-1.5 p-2 rounded-2xl hover:bg-[#F5F3FF] dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-300 flex items-center justify-center">
                <QrCode className="w-5 h-5" />
              </div>
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 leading-tight text-center">
                Kartu QR
              </span>
            </button>
          )}
        </div>
      </section>

      {/* 5. MAIN 2-COLUMN WORKSPACE ON DESKTOP / STACKED ON MOBILE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN (7 cols): KATALOG 10 PRODUK KANTIN */}
        {hasCanteenModule && (
          <section
            ref={menuRef}
            className="lg:col-span-7 bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#5B2ED6] dark:text-indigo-300 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white leading-tight">
                    Menu Kantin Sekolah
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {items.length} produk tersedia dengan harga &amp; stok terkini
                  </p>
                </div>
              </div>

              {canManageMenu && (
                <button
                  type="button"
                  onClick={() => setShowAddItemModal(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#5B2ED6] hover:bg-[#4C22C2] text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Menu</span>
                </button>
              )}
            </div>

            {/* Search & Category Filter */}
            <div className="space-y-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  aria-label="Cari katalog"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Cari menu kantin…"
                  className="w-full rounded-2xl border border-indigo-100 dark:border-slate-700 bg-[#F8F7FE] dark:bg-slate-900 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#6D3BE8]/30"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'ALL', label: `Semua (${categoryCounts.ALL})` },
                  { id: 'FOOD', label: `Makanan (${categoryCounts.FOOD})` },
                  { id: 'BEVERAGE', label: `Minuman (${categoryCounts.BEVERAGE})` },
                  { id: 'SNACK', label: `Camilan (${categoryCounts.SNACK})` },
                ].map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                      categoryFilter === cat.id
                        ? 'bg-[#5B2ED6] text-white shadow-2xs'
                        : 'bg-[#F5F3FF] dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-100/70'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Product List (All 10 items preserved with exact name, price, stock) */}
            {filteredItems.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-6">
                Tidak ada menu kantin yang cocok dengan pencarian Anda.
              </p>
            ) : (
              <div className="divide-y divide-indigo-50 dark:divide-slate-800/90">
                {filteredItems.map(item => {
                  const inCart = cart[item.id] || 0;
                  const outOfStock = !item.isAvailable || Number(item.stock || 0) <= 0;
                  return (
                    <div
                      key={item.id}
                      data-record-id={item.id}
                      className={`py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-2.5 transition-colors ${
                        inCart > 0 ? 'bg-indigo-50/40 dark:bg-indigo-950/20 -mx-2 px-2 rounded-2xl' : ''
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-12 h-12 rounded-2xl bg-[#F8F7FE] dark:bg-slate-800 border border-indigo-100/80 dark:border-slate-700 flex items-center justify-center shrink-0">
                          <FoodIllustration type={getFoodType(item.name)} className="w-9 h-9" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-xs sm:text-sm font-bold text-[#1E164B] dark:text-white leading-snug">
                            {item.name}
                          </h3>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] sm:text-xs">
                            <span className="font-extrabold text-[#5B2ED6] dark:text-indigo-300 tabular-nums">
                              {formatRp(item.price)}
                            </span>
                            <span className="text-slate-300 dark:text-slate-600">&bull;</span>
                            <span className={`font-semibold tabular-nums ${outOfStock ? 'text-rose-600' : 'text-slate-500 dark:text-slate-400'}`}>
                              Stok {item.stock}
                            </span>
                            <span className="hidden sm:inline text-slate-300 dark:text-slate-600">&bull;</span>
                            <span className="hidden sm:inline text-slate-500 dark:text-slate-400">
                              {categoryLabel(item.category)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {canManageMenu && (
                          <>
                            <button
                              type="button"
                              aria-label={`Edit ${item.name}`}
                              onClick={() => setEditingItem(item)}
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#5B2ED6] hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeleteItemId === item.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteCanteenItem(item.id, item.name)}
                                  className="px-2 py-1 text-[10px] font-bold bg-rose-600 text-white rounded-lg cursor-pointer"
                                >
                                  Hapus
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteItemId(null)}
                                  className="px-2 py-1 text-[10px] font-semibold border border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer"
                                >
                                  Batal
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                aria-label={`Hapus ${item.name}`}
                                onClick={() => setConfirmDeleteItemId(item.id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </>
                        )}

                        {outOfStock ? (
                          <span className="px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-[11px] font-bold text-slate-500">
                            Habis
                          </span>
                        ) : inCart > 0 ? (
                          <div className="flex items-center gap-1 bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 rounded-xl p-0.5">
                            <button
                              type="button"
                              aria-label={`Kurangi ${item.name}`}
                              onClick={() => updateCart(item.id, -1)}
                              className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-slate-800 text-[#5B2ED6] dark:text-indigo-300 flex items-center justify-center hover:bg-indigo-100 cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center text-xs font-extrabold text-[#1E164B] dark:text-white tabular-nums">
                              {inCart}
                            </span>
                            <button
                              type="button"
                              aria-label={`Tambah ${item.name}`}
                              disabled={inCart >= item.stock}
                              onClick={() => updateCart(item.id, 1)}
                              className="w-7 h-7 rounded-lg bg-[#5B2ED6] text-white flex items-center justify-center hover:bg-[#4C22C2] disabled:opacity-40 cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            aria-label={`Tambah ${item.name}`}
                            onClick={() => updateCart(item.id, 1)}
                            className="w-9 h-9 rounded-full bg-gradient-to-br from-[#5B2ED6] to-[#7C3AED] hover:opacity-95 text-white flex items-center justify-center shadow-xs cursor-pointer transition-opacity"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* RIGHT COLUMN (5 cols): KERANJANG & RIWAYAT PEMBAYARAN */}
        <div className="lg:col-span-5 space-y-4">
          {/* Keranjang & Konfirmasi Pembayaran */}
          {hasCanteenModule && (
            <section
              ref={cartRef}
              className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-300 flex items-center justify-center">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
                    Keranjang Belanja
                  </h2>
                </div>
                {cartCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setCart({});
                      setConfirmOrder(false);
                    }}
                    className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Kosongkan
                  </button>
                )}
              </div>

              {cartLines.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-indigo-200/80 dark:border-slate-700 bg-[#F8F7FE]/70 dark:bg-slate-900/50 p-4 text-center">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tekan tombol <strong>+</strong> pada menu kantin untuk menambahkan pesanan ke keranjang.
                  </p>
                </div>
              ) : (
                <div className="space-y-2 rounded-2xl bg-[#F8F7FE] dark:bg-slate-900/70 border border-indigo-100 dark:border-slate-800 p-3">
                  {cartLines.map(line => (
                    <div key={line.itemId} className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-700 dark:text-slate-200 truncate">
                        {line.name} &times; <strong className="tabular-nums">{line.qty}</strong>
                      </span>
                      <span className="font-bold text-[#1E164B] dark:text-white tabular-nums shrink-0">
                        {formatRp(line.price * line.qty)}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-indigo-200/60 dark:border-slate-700 flex items-center justify-between text-xs sm:text-sm font-extrabold text-[#1E164B] dark:text-white">
                    <span>Total (diverifikasi server)</span>
                    <span className="tabular-nums text-[#5B2ED6] dark:text-indigo-300">{formatRp(cartTotal)}</span>
                  </div>
                </div>
              )}

              {confirmOrder ? (
                <div className="rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 p-3 space-y-2.5 text-xs text-amber-950 dark:text-amber-100">
                  <p className="leading-relaxed font-medium">
                    {demo
                      ? `Konfirmasi pembelian ${cartCount} item senilai ${formatRp(cartTotal)} menggunakan Mode Pembayaran Demo (Dompet Sintetis)?`
                      : `Buat transaksi sebenarnya melalui Midtrans Snap untuk ${cartCount} item senilai ${formatRp(cartTotal)}?`}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={!canPayCanteen}
                      onClick={() => void handleSubmitOrder()}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#5B2ED6] hover:bg-[#4C22C2] text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      {isSubmitting ? 'Memproses…' : 'Ya, Proses Sekarang'}
                    </button>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => setConfirmOrder(false)}
                      className="py-2 px-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={!canPayCanteen}
                  onClick={() => setConfirmOrder(true)}
                  className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-[#5B2ED6] to-[#7C3AED] hover:opacity-95 text-white text-xs sm:text-sm font-bold shadow-sm disabled:opacity-45 cursor-pointer transition-opacity"
                >
                  {demo
                    ? `Bayar via Dompet Demo · ${formatRp(cartTotal)}`
                    : `Bayar via Midtrans · ${formatRp(cartTotal)}`}
                </button>
              )}
            </section>
          )}

          {/* Riwayat Pembayaran & Mutasi Terbaru (Real Data Only) */}
          <section
            ref={historyRef}
            className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white leading-tight">
                    Riwayat Pembayaran
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Catatan transaksi kantin yang tercatat di sistem
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-[#5B2ED6] dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-1 rounded-lg tabular-nums">
                {payments.length} transaksi
              </span>
            </div>

            {payments.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
                Belum ada riwayat pembayaran kantin tercatat.
              </p>
            ) : (
              <div className="space-y-2.5">
                {payments.map(p => {
                  const meta = paymentStatusMeta(p.status);
                  return (
                    <article
                      key={p.id}
                      className="rounded-2xl border border-indigo-100/80 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/60 p-3 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-sm font-extrabold text-[#1E164B] dark:text-white tabular-nums">
                              {formatRp(p.amount)}
                            </span>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-bold ${meta.cls}`}>
                              {String(p.status || '').toUpperCase() === 'PAID' && <CheckCircle2 className="w-3 h-3" />}
                              {meta.label}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-snug">
                            {(p.items || []).map((i: any) => `${i.name} × ${i.qty}`).join(', ')}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-indigo-100/70 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                        <span>
                          {p.providerStatus ? `Status provider: ${p.providerStatus}` : p.provider || 'Dompet Sekolah'}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {p.status === 'PENDING' && p.paymentUrl && (
                            <a
                              href={p.paymentUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#5B2ED6] text-white font-bold text-[11px]"
                            >
                              <span>Bayar Midtrans</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {!demo && ['PENDING', 'PAID', 'REVIEW'].includes(p.status) && (
                            <button
                              type="button"
                              disabled={isSubmitting}
                              onClick={() => void handleReconcilePayment(p.id)}
                              className="px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-[11px] text-slate-700 dark:text-slate-200 cursor-pointer"
                            >
                              Periksa Status
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Mutasi Dompet Siswa (real walletTransactions from /canteen/me) */}
            {isStudent && studentTransactions.length > 0 && (
              <div className="pt-3 border-t border-indigo-100/80 dark:border-slate-800 space-y-2">
                <h3 className="text-xs font-extrabold text-[#1E164B] dark:text-white">
                  Mutasi Dompet Terbaru
                </h3>
                <div className="divide-y divide-indigo-50 dark:divide-slate-800 text-xs">
                  {studentTransactions.slice(0, 6).map(tx => (
                    <div key={tx.id} className="py-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-800 dark:text-slate-100 truncate">
                          {tx.description || (tx.type === 'TOPUP' ? 'Pengisian Saldo' : 'Pembelian Kantin')}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {tx.createdAt ? new Date(tx.createdAt).toLocaleString('id-ID') : ''}
                        </div>
                      </div>
                      <span
                        className={`font-bold tabular-nums shrink-0 ${
                          tx.type === 'TOPUP' ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {tx.type === 'TOPUP' ? '+' : '-'}
                        {formatRp(tx.amount)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Ringkasan Transaksi Nyata (real computed summary only, zero illustrative/fabricated charts) */}
            <div className="pt-3 border-t border-indigo-100/80 dark:border-slate-800 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-[#F5F3FF] dark:bg-indigo-950/35 p-3">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Pembayaran Lunas</div>
                <div className="text-base font-extrabold text-[#1E164B] dark:text-white tabular-nums mt-0.5">
                  {formatRp(totalSettledGateway)}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {settledPayments.length} transaksi tercatat
                </div>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/70 p-3">
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">Batas Harian</div>
                <div className="text-base font-extrabold text-[#1E164B] dark:text-white tabular-nums mt-0.5">
                  {formatRp(dailyLimit)}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {isStudent ? `Terpakai hari ini ${formatRp(spentToday)}` : 'Perlindungan orang tua'}
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* 6. LAPORAN PENJUALAN KANTIN (STAFF / ADMIN ONLY) */}
      {isCanteenStaff && report && (
        <section
          ref={reportRef}
          className="bg-white dark:bg-[#141c28] rounded-3xl border border-indigo-100/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-300 flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
                Laporan Penjualan Kantin
              </h2>
            </div>
            <button
              type="button"
              onClick={() =>
                downloadCsv('laporan-kantin', [
                  ['Produk', 'Qty Terjual', 'Pendapatan (IDR)'],
                  ...(report.topItems || []).map((i: any) => [i.name, i.qty, i.revenue]),
                ])
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-slate-700 bg-[#F8F7FE] dark:bg-slate-800 text-xs font-bold text-[#2E1F7A] dark:text-indigo-200 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor Laporan CSV</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-100 dark:border-emerald-900/50 p-3">
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">Total Lunas</span>
              <p className="mt-1 text-sm sm:text-base font-extrabold text-emerald-800 dark:text-emerald-200 tabular-nums">
                {formatRp(report.totalSettledAmount || 0)}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8F7FE] dark:bg-slate-900/70 border border-indigo-100 dark:border-slate-800 p-3">
              <span className="text-[11px] font-semibold text-slate-500">Gateway Lunas</span>
              <p className="mt-1 text-sm font-extrabold text-[#1E164B] dark:text-white tabular-nums">
                {report.gateway?.PAID?.count || 0} trx · {formatRp(report.gateway?.PAID?.amount || 0)}
              </p>
            </div>
            <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-100 dark:border-amber-900/50 p-3">
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">Menunggu / Tinjauan</span>
              <p className="mt-1 text-sm font-extrabold text-amber-800 dark:text-amber-200 tabular-nums">
                {report.gateway?.PENDING?.count || 0} / {report.gateway?.REVIEW?.count || 0}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F8F7FE] dark:bg-slate-900/70 border border-indigo-100 dark:border-slate-800 p-3">
              <span className="text-[11px] font-semibold text-slate-500">Dompet Siswa</span>
              <p className="mt-1 text-sm font-extrabold text-[#1E164B] dark:text-white tabular-nums">
                {report.wallet?.count || 0} trx · {formatRp(report.wallet?.amount || 0)}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* M41: KOPERASI & TOKO SEKOLAH */}
      <CooperativeStoreSection
        token={token}
        schoolId={schoolId}
        role={userRole}
        demo={demo}
        wallets={wallets}
        notify={notify}
      />

      {/* SHEET / MODAL: QR PEMBAYARAN & KARTU PELAJAR PINTAR */}
      {showQrSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="QR Pembayaran dan Kartu Pelajar Pintar"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-md p-5 border border-indigo-100 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#5B2ED6] dark:text-indigo-300 flex items-center justify-center">
                  <QrCode className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white">QR Pembayaran &amp; Kartu Pintar</h2>
                  <p className="text-xs text-slate-500">{activeWallet?.studentName || 'Siswa'}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Tutup QR Pembayaran"
                onClick={() => setShowQrSheet(false)}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-gradient-to-br from-[#5B2ED6] to-[#7C3AED] text-white p-4 flex items-center justify-between gap-3">
              <div className="min-w-0 space-y-1.5">
                <span className="inline-block text-[10px] font-bold uppercase tracking-wider bg-white/15 px-2 py-0.5 rounded-md">
                  {activeCard?.status === 'ACTIVE' ? 'Kartu Aktif' : activeCard?.status || 'Belum Diterbitkan'}
                </span>
                <div>
                  <div className="text-[10px] text-indigo-100/80 uppercase">UID Chip RFID/NFC</div>
                  <div className="text-xs font-mono font-bold truncate">{activeCard?.cardUid || 'Belum tersedia'}</div>
                </div>
                <div>
                  <div className="text-[10px] text-indigo-100/80 uppercase">Token QR Dinamis</div>
                  <div className="text-xs font-mono font-semibold truncate max-w-[180px]">{activeCard?.qrToken || '—'}</div>
                </div>
              </div>

              <div className="w-20 h-20 rounded-2xl bg-white p-2 flex items-center justify-center shrink-0 shadow-md">
                <QrCode className="w-14 h-14 text-[#2E1F7A]" />
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Tunjukkan QR atau tap kartu pelajar RFID/NFC di kasir kantin, gerbang presensi, dan perpustakaan sekolah.
            </p>

            {canFreezeCard && activeCard && (
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Kontrol Keamanan Kartu</span>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void handleToggleFreeze(activeCard.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    activeCard.status === 'ACTIVE'
                      ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                  }`}
                >
                  {activeCard.status === 'ACTIVE' ? 'Bekukan Kartu' : 'Aktifkan Kembali'}
                </button>
              </div>
            )}

            <SmartCardLifecycleControls
              token={token}
              schoolId={schoolId}
              studentId={activeWallet?.studentId}
              activeCard={activeCard}
              canManage={['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'].includes(userRole) || Boolean(demo && userRole === 'PLATFORM_SUPER_ADMIN')}
              notify={notify}
              onMutated={async () => {
                await loadWorkspace(true);
                await onRefresh?.();
              }}
            />
          </div>
        </div>
      )}

      {/* MODAL: RIWAYAT MUTASI DOMPET (STAFF) */}
      {showTxModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Riwayat Mutasi Dompet"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] rounded-t-3xl sm:rounded-3xl shadow-2xl max-w-lg w-full p-5 border border-indigo-100 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white">Riwayat Mutasi Dompet</h2>
                <p className="text-xs text-slate-500">{activeWallet?.studentName || 'Siswa'}</p>
              </div>
              <button
                type="button"
                aria-label="Tutup Riwayat Mutasi"
                onClick={() => setShowTxModal(false)}
                className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {loadingTxs ? (
              <p className="text-xs text-slate-500 py-6 text-center">Memuat riwayat mutasi…</p>
            ) : staffWalletTxs.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">Belum ada mutasi dompet tercatat.</p>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {staffWalletTxs.map(tx => (
                  <div key={tx.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-slate-100 truncate">{tx.description || tx.type}</div>
                      <div className="text-[11px] text-slate-500">
                        {tx.createdAt || tx.timestamp ? new Date(tx.createdAt || tx.timestamp).toLocaleString('id-ID') : ''}
                      </div>
                    </div>
                    <span
                      className={`font-bold tabular-nums shrink-0 ${
                        tx.type === 'TOPUP' ? 'text-emerald-600' : 'text-rose-600'
                      }`}
                    >
                      {tx.type === 'TOPUP' ? '+' : '-'}
                      {formatRp(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: TAMBAH MENU KANTIN */}
      {showAddItemModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah Menu Kantin Baru"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] rounded-t-3xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 border border-indigo-100 dark:border-slate-800">
            <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white">Tambah Menu Kantin Baru</h2>
            <form onSubmit={handleCreateCanteenItem} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Nama Menu Makanan / Minuman *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Roti Bakar Gandum Cokelat"
                  value={newItemForm.name}
                  onChange={e => setNewItemForm({ ...newItemForm, name: e.target.value })}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kategori</label>
                <select
                  value={newItemForm.category}
                  onChange={e => setNewItemForm({ ...newItemForm, category: e.target.value })}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="FOOD">Makanan Berat</option>
                  <option value="BEVERAGE">Minuman</option>
                  <option value="SNACK">Camilan Sehat</option>
                  <option value="STATIONERY">Alat Tulis / Koperasi</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Harga (IDR) *</label>
                  <input
                    type="number"
                    required
                    min="500"
                    step="500"
                    value={newItemForm.price}
                    onChange={e => setNewItemForm({ ...newItemForm, price: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Stok Fisik *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={newItemForm.stock}
                    onChange={e => setNewItemForm({ ...newItemForm, stock: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddItemModal(false)}
                  className="px-3.5 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#5B2ED6] hover:bg-[#4C22C2] disabled:opacity-50 rounded-xl cursor-pointer"
                >
                  {isSubmitting ? 'Menyimpan…' : 'Tambah Menu'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT MENU KANTIN */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit Menu Kantin"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] rounded-t-3xl sm:rounded-3xl shadow-2xl max-w-md w-full p-5 border border-indigo-100 dark:border-slate-800">
            <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white">Edit Menu Kantin</h2>
            <form onSubmit={handleUpdateCanteenItem} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Nama Menu *</label>
                <input
                  type="text"
                  required
                  value={editingItem.name}
                  onChange={e => setEditingItem({ ...editingItem, name: e.target.value })}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Kategori</label>
                <select
                  value={editingItem.category || 'SNACK'}
                  onChange={e => setEditingItem({ ...editingItem, category: e.target.value })}
                  className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                >
                  <option value="FOOD">Makanan Berat</option>
                  <option value="BEVERAGE">Minuman</option>
                  <option value="SNACK">Camilan Sehat</option>
                  <option value="STATIONERY">Alat Tulis / Koperasi</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Harga (IDR) *</label>
                  <input
                    type="number"
                    required
                    min="500"
                    step="500"
                    value={editingItem.price}
                    onChange={e => setEditingItem({ ...editingItem, price: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">Stok Fisik *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={editingItem.stock}
                    onChange={e => setEditingItem({ ...editingItem, stock: Number(e.target.value) })}
                    className="w-full text-xs p-2.5 bg-[#F8F7FE] dark:bg-slate-900 border border-indigo-100 dark:border-slate-700 rounded-xl font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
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
    </div>
  );
}

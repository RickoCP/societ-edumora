import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Download,
  FileText,
  Layers,
  Pencil,
  Printer,
  Receipt,
  RefreshCw,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { canCap, createPlatformApi, formatIDR } from './types.ts';
import {
  cardCls,
  fieldCls,
  formatShortDate,
  primaryBtnCls,
  SchoolCardThumb,
  secondaryBtnCls,
} from '../yayasan/YayasanVisuals.tsx';

interface AddonCatalogItem {
  kind: string;
  unitPrice: number;
  days?: number;
}

interface PlatformBillingTabProps {
  token: string;
  role: string;
  tenants: any[];
  revOps?: any;
  stats?: any;
  addonCatalog?: AddonCatalogItem[];
  onBack?: () => void;
  onSelectTenant?: (tenantId: string) => void;
  onRefreshOverview: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

type BillingSubTab = 'paket' | 'langganan' | 'invoice' | 'pembayaran';

const ALL_MODULES = Array.from({ length: 50 }, (_, i) => 'M' + String(i + 1).padStart(2, '0'));
const INV_LIMIT = 15;

export default function PlatformBillingTab({
  token,
  role,
  tenants,
  revOps,
  stats,
  addonCatalog = [],
  onBack,
  onSelectTenant,
  onRefreshOverview,
  notify,
}: PlatformBillingTabProps) {
  const api = createPlatformApi(token);
  const [subTab, setSubTab] = useState<BillingSubTab>('langganan');
  const [plans, setPlans] = useState<any[]>([]);
  const [addons, setAddons] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [effectiveCatalog, setEffectiveCatalog] = useState<AddonCatalogItem[]>(addonCatalog);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [invSearch, setInvSearch] = useState('');
  const [invStatus, setInvStatus] = useState('ALL');
  const [invPage, setInvPage] = useState(1);
  const [invTotal, setInvTotal] = useState(0);
  const [invTotalPages, setInvTotalPages] = useState(1);
  const [moduleCatalog, setModuleCatalog] = useState<Array<{ code: string; name: string; category?: string }>>([]);

  // Plan editor
  const [selectedPlanCode, setSelectedPlanCode] = useState<string>('PRO');
  const [planForm, setPlanForm] = useState<{
    price: string;
    annualPrice: string;
    maxSchools: string;
    maxStudents: string;
    maxUsers: string;
    aiMonthly: string;
    modules: string[];
  }>({ price: '0', annualPrice: '', maxSchools: '1', maxStudents: '200', maxUsers: '500', aiMonthly: '0', modules: [] });

  // Addon prices override
  const [addonPrices, setAddonPrices] = useState<Record<string, string>>({
    AI_REQUESTS: '',
    STUDENTS: '',
    SCHOOLS: '',
    USERS: '',
  });

  // Grant addon
  const [grantForm, setGrantForm] = useState({
    tenantId: '',
    kind: 'STUDENTS',
    quantity: '100',
    reference: '',
    expiresAt: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  });
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);

  // Coupon form + inline edit state
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'PERCENT',
    discountValue: '15',
    maxUses: '50',
    validUntil: '',
  });
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [editCouponForm, setEditCouponForm] = useState({ maxUses: '0', validUntil: '' });

  // Manual B2B invoice form
  const [manualForm, setManualForm] = useState({
    tenantId: '',
    plan: 'PRO',
    billingCycle: 'ANNUAL',
    amount: '6990000',
    settlementMethod: 'BANK_TRANSFER',
    manualReference: '',
    note: '',
  });

  // Resolve invoice inline state
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolveForm, setResolveForm] = useState({ status: 'PAID', note: '', manualReference: '' });

  // Printable receipt modal (inline HTML preview, zero window.open)
  const [receiptModal, setReceiptModal] = useState<any>(null);
  const [receiptHtml, setReceiptHtml] = useState<string>('');
  const [loadingReceiptHtml, setLoadingReceiptHtml] = useState(false);

  useEffect(() => {
    if (addonCatalog.length > 0) setEffectiveCatalog(addonCatalog);
  }, [addonCatalog]);

  const loadInvoices = async (pageOverride = invPage, statusOverride = invStatus, searchOverride = invSearch) => {
    if (!canCap(role, 'billing.read')) return;
    try {
      const inv = await api(
        `/saas/platform/invoices?page=${pageOverride}&limit=${INV_LIMIT}&status=${statusOverride}&q=${encodeURIComponent(searchOverride.trim())}`
      );
      setInvoices(inv?.items || []);
      setInvTotal(Number(inv?.total ?? (inv?.items?.length || 0)));
      setInvTotalPages(Math.max(1, Number(inv?.totalPages || 1)));
      setInvPage(Number(inv?.page || pageOverride));
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memuat daftar tagihan.', 'error');
    }
  };

  const loadAll = async (pageOverride = invPage) => {
    try {
      const [p, a, c, inv, mods, settings] = await Promise.all([
        api('/saas/plans'),
        canCap(role, 'billing.read') ? api('/saas/platform/addons') : Promise.resolve([]),
        canCap(role, 'billing.read') ? api('/saas/platform/coupons') : Promise.resolve([]),
        canCap(role, 'billing.read')
          ? api(`/saas/platform/invoices?page=${pageOverride}&limit=${INV_LIMIT}&status=${invStatus}&q=${encodeURIComponent(invSearch.trim())}`)
          : Promise.resolve({ items: [], total: 0, page: 1, totalPages: 1 }),
        api('/modules').catch(() => []),
        api('/saas/platform/settings').catch(() => null),
      ]);
      setPlans(p || []);
      setAddons(a || []);
      setCoupons(c || []);
      setInvoices(inv?.items || []);
      setInvTotal(Number(inv?.total ?? (inv?.items?.length || 0)));
      setInvTotalPages(Math.max(1, Number(inv?.totalPages || 1)));
      setInvPage(Number(inv?.page || pageOverride));
      setModuleCatalog(Array.isArray(mods) ? mods : []);
      if (settings?.addonPrices) {
        setAddonPrices({
          AI_REQUESTS: settings.addonPrices.AI_REQUESTS?.toString() || '',
          STUDENTS: settings.addonPrices.STUDENTS?.toString() || '',
          SCHOOLS: settings.addonPrices.SCHOOLS?.toString() || '',
          USERS: settings.addonPrices.USERS?.toString() || '',
        });
      }
      const activePlan = (p || []).find((x: any) => x.code === selectedPlanCode) || p?.[0];
      if (activePlan) {
        setSelectedPlanCode(activePlan.code);
        setPlanForm({
          price: String(activePlan.price ?? 0),
          annualPrice: activePlan.annualPrice ? String(activePlan.annualPrice) : '',
          maxSchools: String(activePlan.maxSchools ?? 1),
          maxStudents: String(activePlan.maxStudents ?? 200),
          maxUsers: String(activePlan.maxUsers ?? 500),
          aiMonthly: String(activePlan.aiMonthly ?? 0),
          modules: Array.isArray(activePlan.modules) ? [...activePlan.modules] : [],
        });
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memuat data billing.', 'error');
    }
  };

  useEffect(() => {
    void loadAll(1);
  }, []);

  useEffect(() => {
    const p = plans.find(x => x.code === selectedPlanCode);
    if (p) {
      setPlanForm({
        price: String(p.price ?? 0),
        annualPrice: p.annualPrice ? String(p.annualPrice) : '',
        maxSchools: String(p.maxSchools ?? 1),
        maxStudents: String(p.maxStudents ?? 200),
        maxUsers: String(p.maxUsers ?? 500),
        aiMonthly: String(p.aiMonthly ?? 0),
        modules: Array.isArray(p.modules) ? [...p.modules] : [],
      });
    }
  }, [selectedPlanCode]);

  const toggleModule = (code: string) => {
    setPlanForm(prev => ({
      ...prev,
      modules: prev.modules.includes(code)
        ? prev.modules.filter(m => m !== code)
        : [...prev.modules, code].sort(),
    }));
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(`/saas/platform/plans/${selectedPlanCode}`, 'PATCH', {
        price: Number(planForm.price),
        ...(planForm.annualPrice.trim() ? { annualPrice: Number(planForm.annualPrice) } : {}),
        maxSchools: Number(planForm.maxSchools),
        maxStudents: Number(planForm.maxStudents),
        maxUsers: Number(planForm.maxUsers),
        aiMonthly: Number(planForm.aiMonthly),
        modules: planForm.modules,
      });
      notify(`Paket ${selectedPlanCode} berhasil diperbarui.`);
      await loadAll(invPage);
      await onRefreshOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memperbarui paket.', 'error');
    }
  };

  const handleSaveAddonPrices = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Record<string, number> = {};
    for (const [k, v] of Object.entries(addonPrices)) {
      if (v.trim()) payload[k] = Number(v);
    }
    try {
      const res = await api('/saas/platform/addon-prices', 'PATCH', payload);
      if (Array.isArray(res?.catalog)) {
        setEffectiveCatalog(res.catalog);
      }
      notify('Harga add-on runtime berhasil diperbarui.');
      await onRefreshOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memperbarui harga add-on.', 'error');
    }
  };

  const handleGrantAddon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/saas/platform/addons', 'POST', {
        tenantId: grantForm.tenantId || tenants[0]?.id,
        kind: grantForm.kind,
        quantity: Number(grantForm.quantity),
        reference: grantForm.reference.trim(),
        expiresAt: new Date(grantForm.expiresAt + 'T23:59:59.000Z').toISOString(),
      });
      setGrantForm({ ...grantForm, reference: '' });
      notify('Add-on berhasil diberikan ke tenant.');
      await loadAll(invPage);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memberi add-on.', 'error');
    }
  };

  const handleRevokeAddon = async (id: string) => {
    try {
      await api(`/saas/platform/addons/${id}/revoke`, 'POST');
      setConfirmRevokeId(null);
      notify('Add-on berhasil dicabut.');
      await loadAll(invPage);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal mencabut add-on.', 'error');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/saas/platform/coupons', 'POST', {
        code: couponForm.code.trim().toUpperCase(),
        discountType: couponForm.discountType,
        discountValue: Number(couponForm.discountValue),
        maxUses: Number(couponForm.maxUses),
        ...(couponForm.validUntil ? { validUntil: new Date(couponForm.validUntil + 'T23:59:59.000Z').toISOString() } : {}),
        isActive: true,
        applicablePlans: [],
      });
      setCouponForm({ ...couponForm, code: '', validUntil: '' });
      notify('Kode promo berhasil dibuat.');
      await loadAll(invPage);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal membuat kode promo.', 'error');
    }
  };

  const handleSaveCouponEdit = async (couponId: string, code: string) => {
    try {
      await api(`/saas/platform/coupons/${couponId}`, 'PATCH', {
        maxUses: Math.max(0, Number(editCouponForm.maxUses) || 0),
        validUntil: editCouponForm.validUntil
          ? new Date(editCouponForm.validUntil + 'T23:59:59.000Z').toISOString()
          : null,
      });
      setEditingCouponId(null);
      notify(`Kupon ${code} berhasil diperbarui.`);
      await loadAll(invPage);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memperbarui kupon.', 'error');
    }
  };

  const handleManualInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/saas/platform/invoices/manual', 'POST', {
        tenantId: manualForm.tenantId || tenants[0]?.id,
        plan: manualForm.plan,
        billingCycle: manualForm.billingCycle,
        amount: Number(manualForm.amount),
        settlementMethod: manualForm.settlementMethod,
        manualReference: manualForm.manualReference.trim(),
        note: manualForm.note.trim() || undefined,
      });
      setManualForm({ ...manualForm, manualReference: '', note: '' });
      notify('Pembayaran B2B manual tercatat & langganan tenant diaktifkan.');
      await loadAll(1);
      await onRefreshOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal mencatat pembayaran manual.', 'error');
    }
  };

  const handleResolveInvoice = async (id: string) => {
    try {
      await api(`/saas/platform/invoices/${id}/resolve`, 'PATCH', {
        status: resolveForm.status,
        note: resolveForm.note.trim(),
        manualReference: resolveForm.manualReference.trim() || undefined,
      });
      setResolvingId(null);
      setResolveForm({ status: 'PAID', note: '', manualReference: '' });
      notify('Status invoice berhasil diselesaikan.');
      await loadAll(invPage);
      await onRefreshOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyelesaikan invoice.', 'error');
    }
  };

  const handleReconcile = async (id: string) => {
    try {
      await api(`/saas/platform/invoices/${id}/reconcile`, 'POST');
      notify('Rekonsiliasi Midtrans selesai.');
      await loadAll(invPage);
      await onRefreshOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal merekonsiliasi invoice.', 'error');
    }
  };

  const handleOpenReceipt = async (id: string) => {
    try {
      setReceiptHtml('');
      const data = await api(`/saas/platform/invoices/${id}/receipt`);
      setReceiptModal(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memuat struk.', 'error');
    }
  };

  const handleLoadReceiptHtml = async (download = false) => {
    if (!receiptModal) return;
    setLoadingReceiptHtml(true);
    try {
      let html = receiptHtml;
      if (!html) {
        const res = await fetch(`/api/v1/saas/platform/invoices/${receiptModal.invoiceId}/receipt?format=html`, {
          headers: { Authorization: 'Bearer ' + token },
        });
        if (!res.ok) throw new Error('Gagal memuat versi cetak.');
        html = await res.text();
        setReceiptHtml(html);
      }
      if (download) {
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `struk-${receiptModal.invoiceNumber || receiptModal.invoiceId}.html`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10_000);
        notify('Struk HTML berhasil diunduh.');
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memuat versi cetak.', 'error');
    } finally {
      setLoadingReceiptHtml(false);
    }
  };

  const modLabel = (code: string) => moduleCatalog.find(m => m.code === code)?.name || code;
  const effectiveAddonFor = (kind: string) => effectiveCatalog.find(item => item.kind === kind);

  // Tier counts for mini revenue chart
  const tierDistribution = ['BASIC', 'PRO', 'FOUNDATION', 'ENTERPRISE'].map(tier => ({
    tier,
    count: tenants.filter(t => t.tier === tier).length,
  }));
  const maxTierCount = Math.max(1, ...tierDistribution.map(x => x.count));
  const activeSubs = tenants.filter(t => ['ACTIVE', 'TRIAL'].includes(t.status));

  const subTabs: Array<{ id: BillingSubTab; label: string }> = [
    { id: 'paket', label: 'Paket' },
    { id: 'langganan', label: 'Langganan' },
    { id: 'invoice', label: 'Invoice' },
    { id: 'pembayaran', label: 'Pembayaran' },
  ];

  return (
    <div className="min-w-0 space-y-4 text-sm">
      {/* Sub-page Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Kembali ke Beranda"
              className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-white text-slate-700 transition hover:bg-indigo-50 dark:border-slate-800 dark:bg-[#141C2B] dark:text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
              Paket & Billing
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kelola paket langganan, kuota, invoice, kupon promo, dan settlement B2B.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadAll(invPage)}
          aria-label="Muat ulang billing"
          className={secondaryBtnCls + ' !min-h-[38px] !px-3 !text-xs'}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Muat Ulang</span>
        </button>
      </div>

      {/* 4-segment Sub-tabs matching Screen 3 */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-indigo-100/90 bg-white p-1 dark:border-slate-800 dark:bg-[#141C2B]">
        {subTabs.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[38px] rounded-xl px-1.5 py-1.5 text-[11px] font-semibold transition whitespace-nowrap cursor-pointer sm:text-xs ${
              subTab === t.id
                ? 'bg-[#5B2ED6] text-white shadow-xs'
                : 'text-slate-600 hover:bg-indigo-50/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ================= SUB-TAB: LANGGANAN (Default — Screen 3) ================= */}
      {subTab === 'langganan' && (
        <div className="space-y-4">
          {/* Ringkasan Pendapatan Card matching Screen 3 */}
          <section className={cardCls}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-100/80 text-[#5B2ED6] dark:bg-violet-950/60 dark:text-violet-300">
                  <TrendingUp className="h-6 w-6" />
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Ringkasan Pendapatan
                  </div>
                  <div className="mt-0.5 text-xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-2xl dark:text-white">
                    {formatIDR(revOps?.monthCollected ?? stats?.collected ?? 0)}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    MRR {formatIDR(revOps?.mrr || 0)} · ARR {formatIDR(revOps?.arr || 0)} · Konversi {revOps?.trialConversionRate || 0}%
                  </div>
                </div>
              </div>

              {/* Clean proportional tier bar visual */}
              <div className="flex items-end gap-2 self-end" aria-label="Distribusi paket tenant">
                {tierDistribution.map((bar, idx) => {
                  const hPct = Math.max(22, Math.round((bar.count / maxTierCount) * 100));
                  const tones = ['bg-indigo-200 dark:bg-indigo-900', 'bg-violet-400', 'bg-indigo-500', 'bg-[#5B2ED6]'];
                  return (
                    <div key={bar.tier} className="flex flex-col items-center gap-1">
                      <div className="flex h-12 w-5 items-end">
                        <div className={`w-full rounded-t-md ${tones[idx]}`} style={{ height: `${hPct}%` }} />
                      </div>
                      <span className="font-mono text-[9px] text-slate-500">{bar.tier.slice(0, 3)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Aksi Cepat 3 Tiles matching Screen 3 */}
          <section className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={() => setSubTab('pembayaran')}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-indigo-100/90 bg-white p-3.5 text-center shadow-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#141C2B] cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-[#5B2ED6] dark:bg-indigo-950/60 dark:text-violet-300">
                <FileText className="h-5 w-5" />
              </span>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">Buat Invoice</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('paket')}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-indigo-100/90 bg-white p-3.5 text-center shadow-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#141C2B] cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-[#5B2ED6] dark:bg-violet-950/60 dark:text-violet-300">
                <Layers className="h-5 w-5" />
              </span>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">Atur Paket</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('pembayaran')}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-indigo-100/90 bg-white p-3.5 text-center shadow-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#141C2B] cursor-pointer"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Tag className="h-5 w-5" />
              </span>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">Promo & Kupon</span>
            </button>
          </section>

          {/* Langganan Aktif List matching Screen 3 */}
          <section className={cardCls}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Langganan Aktif ({activeSubs.length})
              </h3>
              <button
                type="button"
                onClick={() => setSubTab('invoice')}
                className="text-xs font-semibold text-[#5B2ED6] hover:underline dark:text-violet-400 cursor-pointer"
              >
                Lihat Invoice ({invTotal})
              </button>
            </div>
            <div className="mt-3 divide-y divide-indigo-50 dark:divide-slate-800/80">
              {activeSubs.length === 0 ? (
                <p className="py-5 text-center text-xs text-slate-500">Belum ada langganan aktif.</p>
              ) : (
                activeSubs.map((t: any, idx: number) => {
                  const planObj = plans.find(p => p.code === t.tier);
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <SchoolCardThumb
                          level={idx % 3 === 0 ? 'SD' : idx % 3 === 1 ? 'SMP' : 'SMA'}
                          className="h-12 w-14 shrink-0 rounded-xl"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {t.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            {t.tier} · {t.schoolsCount} sekolah · {Number(t.studentsCount || 0).toLocaleString('id-ID')} siswa
                          </div>
                          <div className="mt-0.5 font-mono text-[11px] font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                            {planObj ? `${formatIDR(planObj.price)}/bln` : t.tier} · s/d {t.periodEnd ? formatShortDate(t.periodEnd) : '-'}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span
                          className={`text-xs font-bold ${
                            t.status === 'ACTIVE'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-sky-700 dark:text-sky-400'
                          }`}
                        >
                          {t.status === 'ACTIVE' ? 'Aktif' : 'Trial'}
                        </span>
                        {onSelectTenant && (
                          <button
                            type="button"
                            onClick={() => onSelectTenant(t.id)}
                            aria-label={`Detail langganan ${t.name}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-[#5B2ED6] dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>
      )}

      {/* ================= SUB-TAB: PAKET (Plan Editor & Add-on Prices) ================= */}
      {subTab === 'paket' && (
        <div className="space-y-4">
          <section className={cardCls}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Editor Paket & Matriks 50 Modul
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Atur harga bulanan, tahunan, kuota, serta modul aktif untuk setiap paket.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {plans.map(p => (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => setSelectedPlanCode(p.code)}
                    className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      selectedPlanCode === p.code
                        ? 'bg-[#5B2ED6] text-white shadow-xs'
                        : 'border border-indigo-100 bg-white text-slate-700 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {p.code}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSavePlan} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3 lg:grid-cols-6">
                <label className="min-w-0 font-medium text-slate-700 dark:text-slate-300">
                  Harga Bulanan (IDR)
                  <input type="number" min={0} value={planForm.price} onChange={e => setPlanForm({ ...planForm, price: e.target.value })} className={fieldCls + ' !py-2 font-mono'} />
                </label>
                <label className="min-w-0 font-medium text-slate-700 dark:text-slate-300">
                  Harga Tahunan (IDR)
                  <input type="number" min={0} placeholder="Opsional" value={planForm.annualPrice} onChange={e => setPlanForm({ ...planForm, annualPrice: e.target.value })} className={fieldCls + ' !py-2 font-mono'} />
                </label>
                <label className="min-w-0 font-medium text-slate-700 dark:text-slate-300">
                  Maks. Sekolah
                  <input type="number" min={1} value={planForm.maxSchools} onChange={e => setPlanForm({ ...planForm, maxSchools: e.target.value })} className={fieldCls + ' !py-2 font-mono'} />
                </label>
                <label className="min-w-0 font-medium text-slate-700 dark:text-slate-300">
                  Maks. Siswa
                  <input type="number" min={1} value={planForm.maxStudents} onChange={e => setPlanForm({ ...planForm, maxStudents: e.target.value })} className={fieldCls + ' !py-2 font-mono'} />
                </label>
                <label className="min-w-0 font-medium text-slate-700 dark:text-slate-300">
                  Maks. User
                  <input type="number" min={1} value={planForm.maxUsers} onChange={e => setPlanForm({ ...planForm, maxUsers: e.target.value })} className={fieldCls + ' !py-2 font-mono'} />
                </label>
                <label className="min-w-0 font-medium text-slate-700 dark:text-slate-300">
                  Kuota AI / bln
                  <input type="number" min={0} value={planForm.aiMonthly} onChange={e => setPlanForm({ ...planForm, aiMonthly: e.target.value })} className={fieldCls + ' !py-2 font-mono'} />
                </label>
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    Modul Aktif ({planForm.modules.length}/50)
                  </span>
                  <span className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPlanForm({ ...planForm, modules: [...ALL_MODULES] })}
                      className="rounded-lg border border-indigo-100 px-2.5 py-1 font-medium text-slate-700 hover:bg-indigo-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Pilih Semua
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlanForm({ ...planForm, modules: [] })}
                      className="rounded-lg border border-indigo-100 px-2.5 py-1 font-medium text-slate-700 hover:bg-indigo-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Kosongkan
                    </button>
                  </span>
                </div>
                <div className="grid max-h-60 grid-cols-2 gap-1.5 overflow-y-auto rounded-xl border border-indigo-100 p-2.5 sm:grid-cols-4 md:grid-cols-5 dark:border-slate-800">
                  {ALL_MODULES.map(code => {
                    const checked = planForm.modules.includes(code);
                    return (
                      <label
                        key={code}
                        className={`flex min-w-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] transition ${
                          checked
                            ? 'border-[#5B2ED6]/40 bg-indigo-50/80 text-indigo-950 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
                            : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleModule(code)}
                          disabled={!canCap(role, 'plans.write')}
                          className="accent-[#5B2ED6]"
                        />
                        <span className="min-w-0 truncate" title={modLabel(code)}>
                          <strong>{code}</strong> {modLabel(code) !== code ? modLabel(code) : ''}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {canCap(role, 'plans.write') && (
                <button type="submit" className={primaryBtnCls + ' w-full sm:w-auto'}>
                  Simpan Paket {selectedPlanCode}
                </button>
              )}
            </form>
          </section>

          {canCap(role, 'plans.write') && (
            <section className={cardCls}>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Override Harga Add-on Runtime
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Mengganti harga bawaan untuk pesanan add-on 30 hari. Kosongkan untuk kembali ke default sistem.
              </p>
              <form onSubmit={handleSaveAddonPrices} className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                {(['AI_REQUESTS', 'STUDENTS', 'SCHOOLS', 'USERS'] as const).map(k => {
                  const eff = effectiveAddonFor(k);
                  const hasOverride = Boolean(addonPrices[k]?.trim());
                  return (
                    <label key={k} className="min-w-0 space-y-1 font-medium text-slate-700 dark:text-slate-300">
                      <span className="flex items-center justify-between gap-1">
                        <span className="truncate">{k}</span>
                        <span className="shrink-0 text-[10px] font-semibold text-slate-500">
                          {hasOverride ? 'Override' : 'Default'}
                        </span>
                      </span>
                      <input
                        type="number"
                        min={1}
                        placeholder="Default env"
                        value={addonPrices[k] || ''}
                        onChange={e => setAddonPrices({ ...addonPrices, [k]: e.target.value })}
                        className={fieldCls + ' !mt-0 !py-2 font-mono'}
                      />
                      {eff && (
                        <span className="block text-[11px] font-normal text-slate-500">
                          Efektif: <strong className="font-mono text-slate-700 tabular-nums dark:text-slate-300">{formatIDR(eff.unitPrice)}</strong>/{eff.days || 30} hr
                        </span>
                      )}
                    </label>
                  );
                })}
                <div className="col-span-2 sm:col-span-4">
                  <button type="submit" className={primaryBtnCls + ' w-full sm:w-auto'}>
                    Simpan Harga Add-on
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      )}

      {/* ================= SUB-TAB: INVOICE (Global Invoice Ledger) ================= */}
      {subTab === 'invoice' && (
        <section className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-white">
              <Receipt className="h-4 w-4 shrink-0 text-[#5B2ED6]" />
              Buku Besar Tagihan SaaS ({invTotal})
            </h3>
            <div className="flex w-full flex-wrap gap-2 text-xs sm:w-auto">
              <input
                value={invSearch}
                onChange={e => setInvSearch(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void loadInvoices(1, invStatus, invSearch);
                  }
                }}
                placeholder="Cari tenant / nomor / ref..."
                className={fieldCls + ' !mt-0 !py-2 min-w-0 flex-1 sm:w-52 sm:flex-none'}
              />
              <select
                value={invStatus}
                onChange={e => {
                  const nextStatus = e.target.value;
                  setInvStatus(nextStatus);
                  void loadInvoices(1, nextStatus, invSearch);
                }}
                className={fieldCls + ' !mt-0 !py-2 w-auto'}
              >
                {['ALL', 'PENDING', 'REVIEW', 'PAID', 'REFUNDED', 'CANCELLED', 'EXPIRED'].map(s => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => void loadInvoices(1, invStatus, invSearch)}
                className={secondaryBtnCls + ' !min-h-[36px] !px-3 !text-xs'}
              >
                <RefreshCw className="h-3.5 w-3.5" /> Muat
              </button>
            </div>
          </div>

          <div className="mt-3 space-y-2.5 text-xs">
            {invoices.length === 0 ? (
              <p className="py-6 text-center text-slate-500">Tidak ada invoice sesuai filter.</p>
            ) : (
              invoices.map(inv => (
                <div key={inv.id} className="rounded-xl border border-indigo-100/80 bg-[#FAF9FF]/60 p-3 dark:border-slate-800 dark:bg-slate-900/60">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 break-words">
                      <div className="flex flex-wrap items-center gap-x-2">
                        <span className="font-bold text-slate-900 dark:text-white">{inv.tenantName}</span>
                        <span className="font-mono text-[11px] text-slate-500">{inv.invoiceNumber || inv.id}</span>
                      </div>
                      <div className="mt-0.5 text-slate-600 tabular-nums dark:text-slate-400">
                        {inv.plan} ({inv.billingCycle || 'MONTHLY'}) · <strong className="text-slate-900 dark:text-slate-100">{formatIDR(inv.amount)}</strong> · {inv.settlementMethod || 'MIDTRANS'}
                        {inv.manualReference ? ` · Ref: ${inv.manualReference}` : ''}
                        {inv.couponCode ? ` · Kupon: ${inv.couponCode}` : ''}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`text-[11px] font-bold ${
                          inv.status === 'PAID'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : inv.status === 'REVIEW'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {inv.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleOpenReceipt(inv.id)}
                        className="rounded-lg border border-indigo-100 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                      >
                        Struk
                      </button>
                      {canCap(role, 'billing.write') && ['PENDING', 'REVIEW'].includes(inv.status) && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleReconcile(inv.id)}
                            className="rounded-lg border border-indigo-100 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                          >
                            Rekonsiliasi
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setResolvingId(resolvingId === inv.id ? null : inv.id);
                              setResolveForm({ status: 'PAID', note: '', manualReference: '' });
                            }}
                            className="rounded-lg bg-[#5B2ED6] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Selesaikan
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {resolvingId === inv.id && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-100 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-950">
                      <select
                        value={resolveForm.status}
                        onChange={e => setResolveForm({ ...resolveForm, status: e.target.value })}
                        className="rounded-lg border border-indigo-100 px-2 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                      >
                        <option value="PAID">PAID (Aktifkan)</option>
                        <option value="CANCELLED">CANCELLED</option>
                        <option value="REFUNDED">REFUNDED</option>
                      </select>
                      <input
                        placeholder="Catatan resolusi (wajib)"
                        value={resolveForm.note}
                        onChange={e => setResolveForm({ ...resolveForm, note: e.target.value })}
                        className="min-w-[150px] flex-1 rounded-lg border border-indigo-100 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                      />
                      <input
                        placeholder="Ref manual (opsional)"
                        value={resolveForm.manualReference}
                        onChange={e => setResolveForm({ ...resolveForm, manualReference: e.target.value })}
                        className="min-w-0 rounded-lg border border-indigo-100 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => void handleResolveInvoice(inv.id)}
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 font-semibold text-white cursor-pointer"
                      >
                        Simpan
                      </button>
                      <button
                        type="button"
                        onClick={() => setResolvingId(null)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1.5 dark:border-slate-700 cursor-pointer"
                      >
                        Batal
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-indigo-50 pt-3 text-xs dark:border-slate-800">
            <span className="text-slate-500">
              Menampilkan {invoices.length} dari {invTotal} tagihan
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={invPage <= 1}
                onClick={() => void loadInvoices(invPage - 1)}
                className="rounded-lg border border-indigo-100 px-2.5 py-1 font-medium disabled:opacity-40 dark:border-slate-700 cursor-pointer"
              >
                Sebelumnya
              </button>
              <span className="font-mono text-[11px] font-medium tabular-nums">
                Hal {invPage} / {invTotalPages}
              </span>
              <button
                type="button"
                disabled={invPage >= invTotalPages}
                onClick={() => void loadInvoices(invPage + 1)}
                className="rounded-lg border border-indigo-100 px-2.5 py-1 font-medium disabled:opacity-40 dark:border-slate-700 cursor-pointer"
              >
                Berikutnya
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ================= SUB-TAB: PEMBAYARAN (B2B Settlement, Coupons, Add-on Grants) ================= */}
      {subTab === 'pembayaran' && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            {canCap(role, 'billing.write') && (
              <section className={cardCls}>
                <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-white">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  Catat Pembayaran B2B Manual
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Buat invoice transfer bank / PO yang langsung lunas dan mengaktifkan langganan tenant.
                </p>
                <form onSubmit={handleManualInvoice} className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
                  <select required value={manualForm.tenantId || tenants[0]?.id || ''} onChange={e => setManualForm({ ...manualForm, tenantId: e.target.value })} className={fieldCls + ' !mt-0 !py-2'}>
                    {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                  <select value={manualForm.plan} onChange={e => setManualForm({ ...manualForm, plan: e.target.value })} className={fieldCls + ' !mt-0 !py-2'}>
                    {['BASIC', 'PRO', 'FOUNDATION', 'ENTERPRISE'].map(p => <option key={p}>{p}</option>)}
                  </select>
                  <select value={manualForm.billingCycle} onChange={e => setManualForm({ ...manualForm, billingCycle: e.target.value })} className={fieldCls + ' !mt-0 !py-2'}>
                    <option value="MONTHLY">Bulanan (30 hari)</option>
                    <option value="ANNUAL">Tahunan (365 hari)</option>
                  </select>
                  <input required type="number" min={0} placeholder="Nominal (IDR)" value={manualForm.amount} onChange={e => setManualForm({ ...manualForm, amount: e.target.value })} className={fieldCls + ' !mt-0 !py-2 font-mono'} />
                  <select value={manualForm.settlementMethod} onChange={e => setManualForm({ ...manualForm, settlementMethod: e.target.value })} className={fieldCls + ' !mt-0 !py-2'}>
                    <option value="BANK_TRANSFER">Transfer Bank</option>
                    <option value="MANUAL">Manual / PO</option>
                  </select>
                  <input required placeholder="Nomor Referensi / Bukti Transfer" value={manualForm.manualReference} onChange={e => setManualForm({ ...manualForm, manualReference: e.target.value })} className={fieldCls + ' !mt-0 !py-2'} />
                  <input placeholder="Catatan (opsional)" value={manualForm.note} onChange={e => setManualForm({ ...manualForm, note: e.target.value })} className={fieldCls + ' !mt-0 !py-2 sm:col-span-2'} />
                  <button type="submit" className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl bg-emerald-700 px-4 py-2 font-semibold text-white hover:bg-emerald-800 sm:col-span-2 sm:w-fit cursor-pointer">
                    Settle & Aktifkan Langganan
                  </button>
                </form>
              </section>
            )}

            {/* Promo & Coupons CRUD */}
            <section className={cardCls}>
              <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-white">
                <Tag className="h-4 w-4 shrink-0 text-[#5B2ED6]" />
                Kode Promo & Kupon ({coupons.length})
              </h3>
              {canCap(role, 'billing.write') && (
                <form onSubmit={handleCreateCoupon} className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
                  <input required placeholder="KODEPROMO" value={couponForm.code} onChange={e => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} className={fieldCls + ' !mt-0 !py-2 font-mono uppercase'} />
                  <select value={couponForm.discountType} onChange={e => setCouponForm({ ...couponForm, discountType: e.target.value })} className={fieldCls + ' !mt-0 !py-2'}>
                    <option value="PERCENT">Persen (%)</option>
                    <option value="FIXED">Nominal (IDR)</option>
                  </select>
                  <input required type="number" min={1} value={couponForm.discountValue} onChange={e => setCouponForm({ ...couponForm, discountValue: e.target.value })} className={fieldCls + ' !mt-0 !py-2 font-mono'} />
                  <input type="number" min={0} placeholder="Maks pakai" value={couponForm.maxUses} onChange={e => setCouponForm({ ...couponForm, maxUses: e.target.value })} className={fieldCls + ' !mt-0 !py-2 font-mono'} />
                  <input type="date" aria-label="Berlaku sampai" value={couponForm.validUntil} onChange={e => setCouponForm({ ...couponForm, validUntil: e.target.value })} className={fieldCls + ' !mt-0 !py-2'} />
                  <button type="submit" className={primaryBtnCls + ' !min-h-[38px] !text-xs'}>Tambah Kupon</button>
                </form>
              )}
              <div className="mt-3 max-h-56 space-y-2 overflow-y-auto text-xs">
                {coupons.map(c => (
                  <div key={c.id} className="space-y-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0 break-words">
                        <span className="font-mono font-bold text-slate-900 dark:text-white">{c.code}</span>{' '}
                        <span className="text-slate-500 tabular-nums">
                          · {c.discountType === 'PERCENT' ? `${c.discountValue}%` : formatIDR(c.discountValue)} · {c.usedCount}/{c.maxUses || '∞'}
                          {c.validUntil ? ` · s/d ${String(c.validUntil).slice(0, 10)}` : ''}
                        </span>
                      </div>
                      {canCap(role, 'billing.write') && (
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              if (editingCouponId === c.id) {
                                setEditingCouponId(null);
                              } else {
                                setEditingCouponId(c.id);
                                setEditCouponForm({
                                  maxUses: String(c.maxUses ?? 0),
                                  validUntil: c.validUntil ? String(c.validUntil).slice(0, 10) : '',
                                });
                              }
                            }}
                            className="inline-flex items-center gap-0.5 rounded-lg border border-indigo-100 bg-white px-2 py-1 text-[11px] font-medium dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api(`/saas/platform/coupons/${c.id}`, 'PATCH', { isActive: !c.isActive });
                              notify(`Kupon ${c.code} ${c.isActive ? 'dinonaktifkan' : 'diaktifkan'}.`);
                              await loadAll(invPage);
                            }}
                            className={`rounded-lg px-2 py-1 text-[11px] font-semibold cursor-pointer ${
                              c.isActive
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {c.isActive ? 'Aktif' : 'Nonaktif'}
                          </button>
                        </div>
                      )}
                    </div>
                    {editingCouponId === c.id && (
                      <div className="grid grid-cols-2 gap-2 rounded-xl border border-indigo-100 bg-white p-2.5 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-950">
                        <label className="min-w-0 text-[11px] text-slate-500">
                          Maks. Pakai (0 = ∞)
                          <input
                            type="number"
                            min={0}
                            value={editCouponForm.maxUses}
                            onChange={e => setEditCouponForm({ ...editCouponForm, maxUses: e.target.value })}
                            className="mt-0.5 w-full min-w-0 rounded-lg border px-2 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </label>
                        <label className="min-w-0 text-[11px] text-slate-500">
                          Berlaku Sampai
                          <input
                            type="date"
                            value={editCouponForm.validUntil}
                            onChange={e => setEditCouponForm({ ...editCouponForm, validUntil: e.target.value })}
                            className="mt-0.5 w-full min-w-0 rounded-lg border px-2 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </label>
                        <div className="col-span-2 flex items-end gap-1.5 sm:col-span-1">
                          <button
                            type="button"
                            onClick={() => void handleSaveCouponEdit(c.id, c.code)}
                            className="flex-1 rounded-lg bg-[#5B2ED6] px-2 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Simpan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCouponId(null)}
                            className="rounded-lg border px-2 py-1.5 text-[11px] dark:border-slate-700 cursor-pointer"
                          >
                            Batal
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Grant & List Tenant Add-ons */}
          <section className={cardCls}>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Grant & Daftar Add-on Tenant ({addons.length})
            </h3>
            {canCap(role, 'billing.write') && (
              <form onSubmit={handleGrantAddon} className="mt-3 grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-5">
                <select value={grantForm.tenantId || tenants[0]?.id || ''} onChange={e => setGrantForm({ ...grantForm, tenantId: e.target.value })} className={fieldCls + ' !mt-0 !py-2'}>
                  {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <select value={grantForm.kind} onChange={e => setGrantForm({ ...grantForm, kind: e.target.value })} className={fieldCls + ' !mt-0 !py-2'}>
                  {['STUDENTS', 'SCHOOLS', 'USERS', 'AI_REQUESTS'].map(k => <option key={k}>{k}</option>)}
                </select>
                <input required type="number" min={1} value={grantForm.quantity} onChange={e => setGrantForm({ ...grantForm, quantity: e.target.value })} className={fieldCls + ' !mt-0 !py-2 font-mono'} placeholder="Jumlah" />
                <input required type="date" value={grantForm.expiresAt} onChange={e => setGrantForm({ ...grantForm, expiresAt: e.target.value })} className={fieldCls + ' !mt-0 !py-2'} />
                <input required placeholder="Ref PO / Kompensasi" value={grantForm.reference} onChange={e => setGrantForm({ ...grantForm, reference: e.target.value })} className={fieldCls + ' !mt-0 !py-2 col-span-2 sm:col-span-4'} />
                <button type="submit" className={primaryBtnCls + ' col-span-2 !min-h-[38px] !text-xs sm:col-span-1'}>
                  Berikan Add-on
                </button>
              </form>
            )}
            <div className="mt-3 max-h-52 space-y-1.5 overflow-y-auto text-xs">
              {addons.length === 0 ? (
                <p className="py-3 text-slate-500">Belum ada add-on aktif untuk tenant.</p>
              ) : (
                addons.map(a => (
                  <div key={a.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-900/70">
                    <div className="min-w-0 truncate">
                      <strong className="text-slate-900 dark:text-white">{a.tenantName || a.tenantId}</strong> · {a.kind} +{a.quantity}{' '}
                      <span className="text-slate-500">
                        ({a.revokedAt ? 'Dicabut' : `s/d ${a.expiresAt.slice(0, 10)}`})
                      </span>
                    </div>
                    {!a.revokedAt && canCap(role, 'billing.write') && (
                      confirmRevokeId === a.id ? (
                        <span className="inline-flex shrink-0 gap-1">
                          <button type="button" onClick={() => void handleRevokeAddon(a.id)} className="rounded-lg bg-rose-700 px-2 py-0.5 text-[11px] font-semibold text-white cursor-pointer">Ya</button>
                          <button type="button" onClick={() => setConfirmRevokeId(null)} className="rounded-lg border px-2 py-0.5 text-[11px] cursor-pointer">Batal</button>
                        </span>
                      ) : (
                        <button type="button" onClick={() => setConfirmRevokeId(a.id)} className="shrink-0 rounded-lg border border-rose-200 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 cursor-pointer">
                          Cabut
                        </button>
                      )
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}

      {/* Receipt Preview Modal (iframe-safe inline HTML preview + download) */}
      {receiptModal && (
        <div role="dialog" aria-modal="true" aria-label={`Struk ${receiptModal.invoiceNumber}`} className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col space-y-3 overflow-y-auto rounded-3xl border border-indigo-100 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-[#141C2B]">
            <div className="flex items-start justify-between gap-2 border-b border-indigo-50 pb-3 dark:border-slate-800">
              <div className="min-w-0">
                <h3 className="break-words text-base font-bold text-slate-900 dark:text-white">
                  Struk / Invoice {receiptModal.invoiceNumber}
                </h3>
                <p className="text-xs text-slate-500">{receiptModal.issuer}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setReceiptModal(null);
                  setReceiptHtml('');
                }}
                className="shrink-0 rounded-xl border border-indigo-100 px-3 py-1.5 text-xs font-semibold hover:bg-indigo-50 dark:border-slate-700 cursor-pointer"
              >
                Tutup
              </button>
            </div>
            <div className="space-y-1 text-xs tabular-nums">
              <div>Tenant: <strong>{receiptModal.tenantName}</strong> ({receiptModal.tenantSlug})</div>
              <div>Paket: <strong>{receiptModal.plan}</strong> · Siklus: {receiptModal.billingCycle} ({receiptModal.durationDays} hari)</div>
              <div>Subtotal: {formatIDR(receiptModal.subtotal)}</div>
              {receiptModal.discountAmount > 0 && <div>Diskon ({receiptModal.couponCode}): -{formatIDR(receiptModal.discountAmount)}</div>}
              {receiptModal.creditAmount > 0 && <div>Kredit Prorata: -{formatIDR(receiptModal.creditAmount)}</div>}
              <div>Termasuk PPN (11%): {formatIDR(receiptModal.taxAmount)}</div>
              <div className="pt-1 text-sm font-bold text-slate-900 dark:text-white">Total: {formatIDR(receiptModal.total)}</div>
              <div>Status: <strong>{receiptModal.status}</strong> · Metode: {receiptModal.settlementMethod} {receiptModal.manualReference ? `· Ref: ${receiptModal.manualReference}` : ''}</div>
            </div>
            {receiptHtml && (
              <div className="overflow-hidden rounded-2xl border border-indigo-100 bg-white dark:border-slate-700">
                <iframe
                  title={`Pratinjau Cetak ${receiptModal.invoiceNumber}`}
                  srcDoc={receiptHtml}
                  sandbox=""
                  className="h-80 w-full bg-white"
                />
              </div>
            )}
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={loadingReceiptHtml}
                onClick={() => void handleLoadReceiptHtml(false)}
                className={secondaryBtnCls + ' !min-h-[38px] !text-xs'}
              >
                <Printer className="h-3.5 w-3.5" /> {receiptHtml ? 'Muat Ulang Pratinjau' : 'Pratinjau Cetak HTML'}
              </button>
              <button
                type="button"
                disabled={loadingReceiptHtml}
                onClick={() => void handleLoadReceiptHtml(true)}
                className={primaryBtnCls + ' !min-h-[38px] !text-xs'}
              >
                <Download className="h-3.5 w-3.5" /> Unduh Struk HTML
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

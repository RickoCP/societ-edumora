import React, { useEffect, useState } from 'react';
import { Receipt, Tag, CheckCircle2, RefreshCw } from 'lucide-react';
import { canCap, createPlatformApi, formatIDR } from './types.ts';

interface PlatformBillingTabProps {
  token: string;
  role: string;
  tenants: any[];
  onRefreshOverview: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

const ALL_MODULES = Array.from({ length: 50 }, (_, i) => 'M' + String(i + 1).padStart(2, '0'));

export default function PlatformBillingTab({
  token,
  role,
  tenants,
  onRefreshOverview,
  notify,
}: PlatformBillingTabProps) {
  const api = createPlatformApi(token);
  const [plans, setPlans] = useState<any[]>([]);
  const [addons, setAddons] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [invSearch, setInvSearch] = useState('');
  const [invStatus, setInvStatus] = useState('ALL');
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

  // Coupon form
  const [couponForm, setCouponForm] = useState({
    code: '',
    discountType: 'PERCENT',
    discountValue: '15',
    maxUses: '50',
    validUntil: '',
  });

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

  // Printable receipt modal
  const [receiptModal, setReceiptModal] = useState<any>(null);

  const loadAll = async () => {
    try {
      const [p, a, c, inv, mods, settings] = await Promise.all([
        api('/saas/plans'),
        canCap(role, 'billing.read') ? api('/saas/platform/addons') : Promise.resolve([]),
        canCap(role, 'billing.read') ? api('/saas/platform/coupons') : Promise.resolve([]),
        canCap(role, 'billing.read')
          ? api(`/saas/platform/invoices?limit=50&status=${invStatus}&q=${encodeURIComponent(invSearch)}`)
          : Promise.resolve({ items: [] }),
        api('/modules').catch(() => []),
        api('/saas/platform/settings').catch(() => null),
      ]);
      setPlans(p || []);
      setAddons(a || []);
      setCoupons(c || []);
      setInvoices(inv?.items || []);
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
    void loadAll();
  }, [invStatus]);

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
      await loadAll();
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
      await api('/saas/platform/addon-prices', 'PATCH', payload);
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
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memberi add-on.', 'error');
    }
  };

  const handleRevokeAddon = async (id: string) => {
    try {
      await api(`/saas/platform/addons/${id}/revoke`, 'POST');
      setConfirmRevokeId(null);
      notify('Add-on berhasil dicabut.');
      await loadAll();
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
      setCouponForm({ ...couponForm, code: '' });
      notify('Kode promo berhasil dibuat.');
      await loadAll();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal membuat kode promo.', 'error');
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
      await loadAll();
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
      await loadAll();
      await onRefreshOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyelesaikan invoice.', 'error');
    }
  };

  const handleReconcile = async (id: string) => {
    try {
      await api(`/saas/platform/invoices/${id}/reconcile`, 'POST');
      notify('Rekonsiliasi Midtrans selesai.');
      await loadAll();
      await onRefreshOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal merekonsiliasi invoice.', 'error');
    }
  };

  const handleOpenReceipt = async (id: string) => {
    try {
      const data = await api(`/saas/platform/invoices/${id}/receipt`);
      setReceiptModal(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memuat struk.', 'error');
    }
  };

  const modLabel = (code: string) => moduleCatalog.find(m => m.code === code)?.name || code;

  return (
    <div className="space-y-5 text-sm">
      {/* Plan Editor with Visual 50-Module Matrix */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold">Editor Paket & Matriks 50 Modul</h2>
          <div className="flex flex-wrap gap-1.5">
            {plans.map(p => (
              <button
                key={p.code}
                type="button"
                onClick={() => setSelectedPlanCode(p.code)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  selectedPlanCode === p.code
                    ? 'bg-indigo-900 text-white'
                    : 'border border-slate-300 dark:border-slate-700'
                }`}
              >
                {p.code}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSavePlan} className="mt-3 space-y-3">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-6 text-xs">
            <label>Harga Bulanan (IDR)
              <input type="number" min={0} value={planForm.price} onChange={e => setPlanForm({ ...planForm, price: e.target.value })} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
            </label>
            <label>Harga Tahunan (IDR)
              <input type="number" min={0} placeholder="Opsional" value={planForm.annualPrice} onChange={e => setPlanForm({ ...planForm, annualPrice: e.target.value })} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
            </label>
            <label>Maks. Sekolah
              <input type="number" min={1} value={planForm.maxSchools} onChange={e => setPlanForm({ ...planForm, maxSchools: e.target.value })} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
            </label>
            <label>Maks. Siswa
              <input type="number" min={1} value={planForm.maxStudents} onChange={e => setPlanForm({ ...planForm, maxStudents: e.target.value })} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
            </label>
            <label>Maks. User
              <input type="number" min={1} value={planForm.maxUsers} onChange={e => setPlanForm({ ...planForm, maxUsers: e.target.value })} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
            </label>
            <label>Kuota AI/bln
              <input type="number" min={0} value={planForm.aiMonthly} onChange={e => setPlanForm({ ...planForm, aiMonthly: e.target.value })} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
            </label>
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold">Modul Aktif ({planForm.modules.length}/50)</span>
              <span className="flex gap-2">
                <button type="button" onClick={() => setPlanForm({ ...planForm, modules: [...ALL_MODULES] })} className="rounded border px-2 py-0.5 dark:border-slate-700">Pilih Semua</button>
                <button type="button" onClick={() => setPlanForm({ ...planForm, modules: [] })} className="rounded border px-2 py-0.5 dark:border-slate-700">Kosongkan</button>
              </span>
            </div>
            <div className="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2.5 sm:grid-cols-4 md:grid-cols-5 dark:border-slate-800">
              {ALL_MODULES.map(code => {
                const checked = planForm.modules.includes(code);
                return (
                  <label
                    key={code}
                    className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] ${
                      checked
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-900 dark:border-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
                        : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <input type="checkbox" checked={checked} onChange={() => toggleModule(code)} disabled={!canCap(role, 'plans.write')} />
                    <span className="truncate" title={modLabel(code)}><strong>{code}</strong> {modLabel(code) !== code ? modLabel(code) : ''}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {canCap(role, 'plans.write') && (
            <button type="submit" className="rounded-lg bg-indigo-900 px-4 py-2 text-xs font-semibold text-white">
              Simpan Paket {selectedPlanCode}
            </button>
          )}
        </form>
      </section>

      {/* Manual B2B Settlement & Coupons */}
      <div className="grid gap-4 lg:grid-cols-2">
        {canCap(role, 'billing.write') && (
          <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-1.5 text-base font-bold"><CheckCircle2 className="h-4 w-4 text-emerald-600" /> Catat Pembayaran B2B Manual</h2>
            <p className="text-xs text-slate-500">Buat invoice transfer bank/PO yang langsung lunas & mengaktifkan langganan tenant.</p>
            <form onSubmit={handleManualInvoice} className="mt-3 grid gap-2 sm:grid-cols-2 text-xs">
              <select required value={manualForm.tenantId || tenants[0]?.id || ''} onChange={e => setManualForm({ ...manualForm, tenantId: e.target.value })} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <select value={manualForm.plan} onChange={e => setManualForm({ ...manualForm, plan: e.target.value })} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                {['BASIC', 'PRO', 'FOUNDATION', 'ENTERPRISE'].map(p => <option key={p}>{p}</option>)}
              </select>
              <select value={manualForm.billingCycle} onChange={e => setManualForm({ ...manualForm, billingCycle: e.target.value })} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                <option value="MONTHLY">Bulanan (30 hari)</option>
                <option value="ANNUAL">Tahunan (365 hari)</option>
              </select>
              <input required type="number" min={0} placeholder="Nominal (IDR)" value={manualForm.amount} onChange={e => setManualForm({ ...manualForm, amount: e.target.value })} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
              <select value={manualForm.settlementMethod} onChange={e => setManualForm({ ...manualForm, settlementMethod: e.target.value })} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                <option value="BANK_TRANSFER">Transfer Bank</option>
                <option value="MANUAL">Manual / PO</option>
              </select>
              <input required placeholder="Nomor Referensi / Bukti Transfer" value={manualForm.manualReference} onChange={e => setManualForm({ ...manualForm, manualReference: e.target.value })} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
              <input placeholder="Catatan (opsional)" value={manualForm.note} onChange={e => setManualForm({ ...manualForm, note: e.target.value })} className="rounded-lg border px-2.5 py-1.5 sm:col-span-2 dark:border-slate-700 dark:bg-slate-950" />
              <button type="submit" className="w-fit rounded-lg bg-emerald-700 px-3.5 py-1.5 font-semibold text-white sm:col-span-2">Settle & Aktifkan Langganan</button>
            </form>
          </section>
        )}

        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-1.5 text-base font-bold"><Tag className="h-4 w-4 text-indigo-600" /> Kode Promo & Kupon ({coupons.length})</h2>
          {canCap(role, 'billing.write') && (
            <form onSubmit={handleCreateCoupon} className="mt-2 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
              <input required placeholder="KODEPROMO" value={couponForm.code} onChange={e => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} className="rounded-lg border px-2 py-1.5 uppercase dark:border-slate-700 dark:bg-slate-950" />
              <select value={couponForm.discountType} onChange={e => setCouponForm({ ...couponForm, discountType: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                <option value="PERCENT">Persen (%)</option>
                <option value="FIXED">Nominal (IDR)</option>
              </select>
              <input required type="number" min={1} value={couponForm.discountValue} onChange={e => setCouponForm({ ...couponForm, discountValue: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
              <input type="number" min={0} placeholder="Maks pakai" value={couponForm.maxUses} onChange={e => setCouponForm({ ...couponForm, maxUses: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
              <input type="date" value={couponForm.validUntil} onChange={e => setCouponForm({ ...couponForm, validUntil: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
              <button type="submit" className="rounded-lg bg-indigo-900 px-3 py-1.5 font-semibold text-white">Tambah Kupon</button>
            </form>
          )}
          <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto text-xs">
            {coupons.map(c => (
              <div key={c.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-950">
                <div>
                  <span className="font-mono font-bold">{c.code}</span>{' '}
                  <span className="text-slate-500">
                    ({c.discountType === 'PERCENT' ? `${c.discountValue}%` : formatIDR(c.discountValue)} · {c.usedCount}/{c.maxUses || '∞'})
                  </span>
                </div>
                {canCap(role, 'billing.write') && (
                  <button
                    type="button"
                    onClick={async () => {
                      await api(`/saas/platform/coupons/${c.id}`, 'PATCH', { isActive: !c.isActive });
                      notify(`Kupon ${c.code} ${c.isActive ? 'dinonaktifkan' : 'diaktifkan'}.`);
                      await loadAll();
                    }}
                    className={`rounded px-2 py-0.5 text-[11px] font-semibold ${c.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}
                  >
                    {c.isActive ? 'Aktif' : 'Nonaktif'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Add-on Pricing Overrides & Tenant Add-on Grants */}
      <div className="grid gap-4 lg:grid-cols-2">
        {canCap(role, 'plans.write') && (
          <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold">Override Harga Add-on Runtime</h2>
            <p className="text-xs text-slate-500">Mengganti harga bawaan env/demo untuk pesanan add-on 30 hari.</p>
            <form onSubmit={handleSaveAddonPrices} className="mt-3 grid grid-cols-2 gap-2 text-xs">
              {(['AI_REQUESTS', 'STUDENTS', 'SCHOOLS', 'USERS'] as const).map(k => (
                <label key={k}>{k} (IDR)
                  <input type="number" min={1} placeholder="Default env" value={addonPrices[k] || ''} onChange={e => setAddonPrices({ ...addonPrices, [k]: e.target.value })} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
                </label>
              ))}
              <button type="submit" className="col-span-2 w-fit rounded-lg bg-indigo-900 px-3.5 py-1.5 font-semibold text-white">Simpan Harga Add-on</button>
            </form>
          </section>
        )}

        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">Grant & Daftar Add-on Tenant ({addons.length})</h2>
          {canCap(role, 'billing.write') && (
            <form onSubmit={handleGrantAddon} className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <select value={grantForm.tenantId || tenants[0]?.id || ''} onChange={e => setGrantForm({ ...grantForm, tenantId: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <select value={grantForm.kind} onChange={e => setGrantForm({ ...grantForm, kind: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                {['STUDENTS', 'SCHOOLS', 'USERS', 'AI_REQUESTS'].map(k => <option key={k}>{k}</option>)}
              </select>
              <input required type="number" min={1} value={grantForm.quantity} onChange={e => setGrantForm({ ...grantForm, quantity: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" placeholder="Jumlah" />
              <input required type="date" value={grantForm.expiresAt} onChange={e => setGrantForm({ ...grantForm, expiresAt: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
              <input required placeholder="Ref PO / Kompensasi" value={grantForm.reference} onChange={e => setGrantForm({ ...grantForm, reference: e.target.value })} className="col-span-2 rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
              <button type="submit" className="col-span-2 w-fit rounded-lg bg-indigo-900 px-3.5 py-1.5 font-semibold text-white">Berikan Add-on</button>
            </form>
          )}
          <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto text-xs">
            {addons.map(a => (
              <div key={a.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-950">
                <div className="min-w-0 truncate">
                  <strong>{a.tenantName || a.tenantId}</strong> · {a.kind} +{a.quantity} <span className="text-slate-500">({a.revokedAt ? 'Dicabut' : `s/d ${a.expiresAt.slice(0, 10)}`})</span>
                </div>
                {!a.revokedAt && canCap(role, 'billing.write') && (
                  confirmRevokeId === a.id ? (
                    <span className="inline-flex shrink-0 gap-1">
                      <button type="button" onClick={() => void handleRevokeAddon(a.id)} className="rounded bg-rose-700 px-2 py-0.5 text-[11px] text-white">Ya</button>
                      <button type="button" onClick={() => setConfirmRevokeId(null)} className="rounded border px-2 py-0.5 text-[11px]">Batal</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmRevokeId(a.id)} className="shrink-0 rounded border border-rose-300 px-2 py-0.5 text-[11px] text-rose-700">Cabut</button>
                  )
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Global Invoice Ledger */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-1.5 text-base font-bold"><Receipt className="h-4 w-4 text-indigo-600" /> Buku Besar Tagihan SaaS ({invoices.length})</h2>
          <div className="flex flex-wrap gap-2 text-xs">
            <input value={invSearch} onChange={e => setInvSearch(e.target.value)} placeholder="Cari tenant / nomor / ref..." className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
            <select value={invStatus} onChange={e => setInvStatus(e.target.value)} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
              {['ALL', 'PENDING', 'REVIEW', 'PAID', 'REFUNDED', 'CANCELLED', 'EXPIRED'].map(s => <option key={s}>{s}</option>)}
            </select>
            <button type="button" onClick={() => void loadAll()} className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 dark:border-slate-700">
              <RefreshCw className="h-3.5 w-3.5" /> Muat
            </button>
          </div>
        </div>
        <div className="mt-3 space-y-2 text-xs">
          {invoices.length === 0 ? <p className="py-4 text-center text-slate-500">Tidak ada invoice sesuai filter.</p> : invoices.map(inv => (
            <div key={inv.id} className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold">{inv.tenantName}</span> · <span className="font-mono text-[11px] text-slate-500">{inv.invoiceNumber || inv.id}</span>
                  <div className="text-slate-600 dark:text-slate-400">
                    {inv.plan} ({inv.billingCycle || 'MONTHLY'}) · <strong>{formatIDR(inv.amount)}</strong> · {inv.settlementMethod || 'MIDTRANS'}
                    {inv.manualReference ? ` · Ref: ${inv.manualReference}` : ''}
                    {inv.couponCode ? ` · Kupon: ${inv.couponCode}` : ''}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    inv.status === 'PAID' ? 'bg-emerald-100 text-emerald-800' : inv.status === 'REVIEW' ? 'bg-amber-100 text-amber-900' : 'bg-slate-200 text-slate-700'
                  }`}>{inv.status}</span>
                  <button type="button" onClick={() => void handleOpenReceipt(inv.id)} className="rounded border px-2 py-1 text-[11px] dark:border-slate-700">Struk</button>
                  {canCap(role, 'billing.write') && ['PENDING', 'REVIEW'].includes(inv.status) && (
                    <>
                      <button type="button" onClick={() => void handleReconcile(inv.id)} className="rounded border px-2 py-1 text-[11px] dark:border-slate-700">Rekonsiliasi</button>
                      <button type="button" onClick={() => { setResolvingId(resolvingId === inv.id ? null : inv.id); setResolveForm({ status: 'PAID', note: '', manualReference: '' }); }} className="rounded bg-indigo-900 px-2 py-1 text-[11px] text-white">Selesaikan</button>
                    </>
                  )}
                </div>
              </div>
              {resolvingId === inv.id && (
                <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                  <select value={resolveForm.status} onChange={e => setResolveForm({ ...resolveForm, status: e.target.value })} className="rounded border px-2 py-1 dark:border-slate-700 dark:bg-slate-900">
                    <option value="PAID">PAID (Aktifkan)</option>
                    <option value="CANCELLED">CANCELLED</option>
                    <option value="REFUNDED">REFUNDED</option>
                  </select>
                  <input placeholder="Catatan resolusi (wajib)" value={resolveForm.note} onChange={e => setResolveForm({ ...resolveForm, note: e.target.value })} className="flex-1 rounded border px-2 py-1 dark:border-slate-700 dark:bg-slate-900" />
                  <input placeholder="Ref manual (opsional)" value={resolveForm.manualReference} onChange={e => setResolveForm({ ...resolveForm, manualReference: e.target.value })} className="rounded border px-2 py-1 dark:border-slate-700 dark:bg-slate-900" />
                  <button type="button" onClick={() => void handleResolveInvoice(inv.id)} className="rounded bg-emerald-700 px-2.5 py-1 font-semibold text-white">Simpan</button>
                  <button type="button" onClick={() => setResolvingId(null)} className="rounded border px-2.5 py-1">Batal</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Receipt Preview Modal */}
      {receiptModal && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg space-y-3 rounded-2xl bg-white p-5 shadow-2xl dark:bg-slate-900">
            <div className="flex items-start justify-between border-b pb-2 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold">Struk / Invoice {receiptModal.invoiceNumber}</h3>
                <p className="text-xs text-slate-500">{receiptModal.issuer}</p>
              </div>
              <button type="button" onClick={() => setReceiptModal(null)} className="rounded border px-2 py-1 text-xs">Tutup</button>
            </div>
            <div className="space-y-1 text-xs">
              <div>Tenant: <strong>{receiptModal.tenantName}</strong> ({receiptModal.tenantSlug})</div>
              <div>Paket: <strong>{receiptModal.plan}</strong> · Siklus: {receiptModal.billingCycle} ({receiptModal.durationDays} hari)</div>
              <div>Subtotal: {formatIDR(receiptModal.subtotal)}</div>
              {receiptModal.discountAmount > 0 && <div>Diskon ({receiptModal.couponCode}): -{formatIDR(receiptModal.discountAmount)}</div>}
              {receiptModal.creditAmount > 0 && <div>Kredit Prorata: -{formatIDR(receiptModal.creditAmount)}</div>}
              <div>Termasuk PPN (11%): {formatIDR(receiptModal.taxAmount)}</div>
              <div className="pt-1 text-sm font-bold">Total: {formatIDR(receiptModal.total)}</div>
              <div>Status: <strong>{receiptModal.status}</strong> · Metode: {receiptModal.settlementMethod} {receiptModal.manualReference ? `· Ref: ${receiptModal.manualReference}` : ''}</div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  try {
                    const res = await fetch(`/api/v1/saas/platform/invoices/${receiptModal.invoiceId}/receipt?format=html`, {
                      headers: { Authorization: 'Bearer ' + token },
                    });
                    if (!res.ok) throw new Error('Gagal memuat versi cetak.');
                    const html = await res.text();
                    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
                    const url = URL.createObjectURL(blob);
                    window.open(url, '_blank', 'noopener,noreferrer');
                    setTimeout(() => URL.revokeObjectURL(url), 60_000);
                  } catch (e) {
                    notify(e instanceof Error ? e.message : 'Gagal membuka versi cetak.', 'error');
                  }
                }}
                className="rounded-lg border px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
              >
                Buka Versi Cetak
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

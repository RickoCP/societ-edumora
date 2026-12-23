import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Calculator,
  ChevronRight,
  CreditCard,
  Crown,
  Database,
  Download,
  FileText,
  Headphones,
  KeyRound,
  Layers,
  LifeBuoy,
  Lock,
  Mail,
  Plug,
  Receipt,
  Shield,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import IntegrationManagementPanel, { type IntegrationsSnapshot } from '../IntegrationManagementPanel.tsx';
import {
  cardCls,
  fieldCls,
  formatShortDate,
  money,
  primaryBtnCls,
  secondaryBtnCls,
} from './YayasanVisuals.tsx';

/* ============================================================================
   SCREEN 5: PAKET & BILLING
   ============================================================================ */
export function YayasanBillingSection({
  data,
  plans,
  entitlements,
  quote,
  setQuote,
  couponCode,
  setCouponCode,
  catalog,
  selectedAddon,
  setSelectedAddon,
  addonQty,
  setAddonQty,
  addons,
  aiUsage,
  invoices,
  busy,
  onBack,
  api,
  run,
}: {
  data: any;
  plans: any[];
  entitlements: any;
  quote: any;
  setQuote: (q: any) => void;
  couponCode: string;
  setCouponCode: (v: string) => void;
  catalog: any[];
  selectedAddon: string;
  setSelectedAddon: (v: string) => void;
  addonQty: number;
  setAddonQty: (v: number) => void;
  addons: any[];
  aiUsage: any;
  invoices: any[];
  busy: boolean;
  onBack: () => void;
  api: (path: string, method?: string, body?: unknown) => Promise<any>;
  run: (fn: () => Promise<unknown>, successMessage?: string) => Promise<void>;
}) {
  const periodEndLabel = formatShortDate(data?.subscription?.periodEnd);
  const quotaBars = useMemo(() => {
    const u = data?.usage || {};
    const p = data?.plan || {};
    const items = [
      { label: 'Siswa', used: Number(u.students || 0), max: Number(p.maxStudents || 0), tone: 'bg-emerald-500' },
      { label: 'Sekolah', used: Number(u.schools || 0), max: Number(p.maxSchools || 0), tone: 'bg-indigo-600' },
      { label: 'Pengguna', used: Number(u.users || 0), max: Number(p.maxUsers || 0), tone: 'bg-sky-500' },
      { label: 'Layanan AI', used: Number(u.aiRequests || 0), max: Number(p.aiMonthly || 0), tone: 'bg-violet-500' },
    ];
    return items.map(it => {
      const pct = it.max > 0 ? Math.min(100, Math.round((it.used / it.max) * 100)) : 0;
      return { ...it, pct };
    });
  }, [data]);

  const scrollToEl = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="space-y-0.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-base sm:text-lg font-extrabold text-[#1E164B] hover:text-[#5B2ED6] dark:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 sm:hidden" />
          <span>Paket &amp; Billing</span>
        </button>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Kelola langganan yayasan, pemakaian kuota, add-on, dan riwayat pembayaran.
        </p>
      </div>

      {/* Active Plan Card + Quota Utilization Bars matching Screen 5 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={cardCls + ' flex flex-col justify-between space-y-4'}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-amber-500 text-white shadow-xs">
                <Crown className="h-6 w-6" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white">
                    Paket {data?.plan?.name}
                  </h2>
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                    {data?.active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {periodEndLabel ? `Berlaku sampai ${periodEndLabel}` : 'Mode Demo Aktif'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => scrollToEl('yayasan-plans-grid')}
              className={secondaryBtnCls + ' shrink-0 text-xs min-h-[36px] px-3 py-1.5'}
            >
              Kelola Paket
            </button>
          </div>

          {/* 2x2 Quick Billing Shortcut Tiles matching Screen 5 */}
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Riwayat Pembayaran', icon: Receipt, target: 'yayasan-invoice-ledger' },
              { label: 'Add-on Kuota', icon: Layers, target: 'yayasan-addons-card' },
              { label: 'Upgrade Paket', icon: Crown, target: 'yayasan-plans-grid' },
              { label: 'Matriks Modul', icon: Calculator, target: 'yayasan-entitlements' },
            ].map(({ label, icon: Icon, target }) => (
              <button
                key={label}
                type="button"
                onClick={() => scrollToEl(target)}
                className="flex min-h-[44px] items-center gap-2 rounded-xl border border-indigo-100/90 bg-[#FAF9FE] px-3 py-2 text-left text-xs font-bold text-[#1E164B] transition hover:border-indigo-300 hover:bg-indigo-50/70 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-200 cursor-pointer"
              >
                <Icon className="h-4 w-4 shrink-0 text-[#5B2ED6] dark:text-indigo-400" />
                <span className="truncate">{label}</span>
              </button>
            ))}
          </div>
        </section>

        <section className={cardCls + ' space-y-3'}>
          <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
            Pemakaian Kuota Yayasan
          </h2>
          <div className="space-y-3">
            {quotaBars.map(bar => (
              <div key={bar.label} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{bar.label}</span>
                  <span className="font-mono font-bold tabular-nums text-[#1E164B] dark:text-white">
                    {bar.used.toLocaleString('id-ID')} / {bar.max > 0 ? bar.max.toLocaleString('id-ID') : '∞'}{' '}
                    {bar.max > 0 && <span className="text-slate-400">({bar.pct}%)</span>}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-indigo-100/80 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full ${bar.tone} transition-all`}
                    style={{ width: `${Math.max(bar.used > 0 ? 4 : 0, bar.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Entitlements Matrix (Exact E2E selector preserved!) */}
      {entitlements && (
        <details id="yayasan-entitlements" className={cardCls}>
          <summary className="cursor-pointer text-sm font-extrabold text-[#1E164B] dark:text-white">
            Matriks akses {entitlements.plan} ·{' '}
            {entitlements.modules.filter((x: any) => x.allowed).length}/50 modul
          </summary>
          <div className="mt-3 grid gap-1.5 text-xs sm:grid-cols-2 lg:grid-cols-3">
            {entitlements.modules.map((x: any) => (
              <div
                key={x.id}
                className={`rounded-xl border px-3 py-2 ${
                  x.allowed
                    ? 'border-emerald-200 bg-emerald-50/50 text-slate-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-slate-100'
                    : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500'
                }`}
              >
                {x.allowed ? '✓' : '—'} <span className="font-mono font-semibold">{x.id}</span> {x.name}
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
            Hak akses per tindakan dan peran tetap berlaku.
          </p>
        </details>
      )}

      {/* Active Quote Box */}
      {quote && (
        <section className="space-y-2.5 rounded-2xl border-2 border-[#5B2ED6] bg-white p-4 sm:p-5 shadow-md dark:border-indigo-500 dark:bg-[#141C2B]">
          <h2 className="text-base font-extrabold text-[#1E164B] dark:text-white">
            Estimasi tagihan {quote.plan} · {quote.billingCycle}
          </h2>
          <div className="space-y-1 text-sm tabular-nums">
            <p>Harga paket: {money(quote.baseAmount)}</p>
            <p>Kredit sisa periode: {money(quote.creditAmount)}</p>
            {quote.discountAmount > 0 && (
              <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                Diskon promo ({quote.couponCode}): -{money(quote.discountAmount)}
              </p>
            )}
            <p className="pt-1 font-mono text-base font-extrabold text-[#4E23C4] dark:text-indigo-300">
              Estimasi dibayar: {money(quote.amount)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              className="min-w-0 flex-1 rounded-xl border border-indigo-200 bg-[#FAF9FE] px-3 py-2 text-xs uppercase sm:w-48 sm:flex-none dark:border-slate-700 dark:bg-slate-800"
              placeholder="Kode promo (opsional)"
              value={couponCode}
              onChange={e => setCouponCode(e.target.value.toUpperCase())}
            />
            <button
              type="button"
              disabled={busy}
              className={secondaryBtnCls + ' text-xs'}
              onClick={() =>
                run(async () => {
                  setQuote(
                    await api('/billing/quote', 'POST', {
                      plan: quote.plan,
                      billingCycle: quote.billingCycle,
                      couponCode: couponCode.trim() || undefined,
                    })
                  );
                })
              }
            >
              Terapkan kupon
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Nilai dihitung kembali saat tagihan dibuat; periksa nominal sebelum pembayaran.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              className={primaryBtnCls}
              onClick={() =>
                run(async () => {
                  await api('/invoices', 'POST', {
                    plan: quote.plan,
                    billingCycle: quote.billingCycle,
                    couponCode: quote.couponCode || undefined,
                  });
                  setQuote(null);
                  setCouponCode('');
                }, 'Tagihan langganan berhasil dibuat.')
              }
            >
              Buat tagihan
            </button>
            <button type="button" className={secondaryBtnCls} onClick={() => setQuote(null)}>
              Batal
            </button>
          </div>
        </section>
      )}

      {/* Plans Grid (Exact Tagihan bulanan / Tagihan tahunan buttons preserved!) */}
      <section id="yayasan-plans-grid" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {plans.map(p => {
          const isCurrent = data?.plan?.code === p.code;
          return (
            <div
              key={p.code}
              className={`${cardCls} flex flex-col justify-between space-y-3 ${
                isCurrent ? 'ring-2 ring-[#5B2ED6]/70 dark:ring-indigo-500' : ''
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-extrabold text-[#1E164B] dark:text-white">{p.name}</h2>
                  {isCurrent && (
                    <span className="text-[11px] font-bold text-[#5B2ED6] dark:text-indigo-300">
                      Paket aktif
                    </span>
                  )}
                </div>
                <p className="font-mono text-lg font-extrabold tabular-nums text-[#4E23C4] dark:text-indigo-300">
                  {p.price ? money(p.price) : 'Custom'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {p.maxSchools} unit · {p.maxStudents.toLocaleString('id-ID')} siswa · {p.aiMonthly} AI/bln
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={busy || !p.price}
                  className={primaryBtnCls + ' w-full text-xs'}
                  onClick={() =>
                    run(async () => setQuote(await api('/billing/quote', 'POST', { plan: p.code })))
                  }
                >
                  Tagihan bulanan
                </button>
                <button
                  type="button"
                  disabled={busy || !p.price}
                  className={secondaryBtnCls + ' w-full text-xs'}
                  onClick={() =>
                    run(async () =>
                      setQuote(
                        await api('/billing/quote', 'POST', {
                          plan: p.code,
                          billingCycle: 'ANNUAL',
                        })
                      )
                    )
                  }
                >
                  Tagihan tahunan
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Add-ons & Invoice Ledger */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section id="yayasan-addons-card" className={cardCls + ' space-y-3'}>
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#5B2ED6] dark:text-indigo-400" />
            <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
              Add-on kuota &amp; AI
            </h2>
          </div>
          {catalog.length > 0 ? (
            <form
              className="grid gap-2.5 rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] p-3.5 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900/70"
              onSubmit={e => {
                e.preventDefault();
                void run(
                  () => api('/addon-orders', 'POST', { kind: selectedAddon, quantity: addonQty }),
                  'Tagihan add-on dibuat.'
                );
              }}
            >
              <label className="text-xs font-semibold">
                Pilih add-on
                <select
                  className={fieldCls}
                  required
                  value={selectedAddon}
                  onChange={e => setSelectedAddon(e.target.value)}
                >
                  <option value="">Pilih</option>
                  {catalog.map(x => (
                    <option key={x.kind} value={x.kind}>
                      {x.kind} · {money(x.unitPrice)}/30 hari
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold">
                Jumlah
                <input
                  className={fieldCls}
                  type="number"
                  required
                  min={1}
                  max={10000}
                  value={addonQty}
                  onChange={e => setAddonQty(Number(e.target.value))}
                />
              </label>
              <p className="self-center text-xs font-bold tabular-nums text-[#1E164B] dark:text-white">
                Total estimasi:{' '}
                {money((catalog.find(x => x.kind === selectedAddon)?.unitPrice || 0) * addonQty)}
              </p>
              <button disabled={busy || !selectedAddon || addonQty < 1} className={primaryBtnCls + ' text-xs'}>
                Buat tagihan add-on
              </button>
            </form>
          ) : (
            <p className="text-xs text-slate-500">Pembelian add-on belum diaktifkan operator.</p>
          )}
          {addons.map(a => (
            <div
              key={a.id}
              className="flex flex-wrap items-center justify-between gap-2 border-t border-indigo-50 pt-2.5 text-xs dark:border-slate-800"
            >
              <span>
                <strong>{a.kind}</strong> +{a.quantity} ·{' '}
                {a.revokedAt ? 'Dicabut' : Date.parse(a.expiresAt) <= Date.now() ? 'Kedaluwarsa' : 'Aktif'} ·{' '}
                {new Date(a.expiresAt).toLocaleDateString('id-ID')}
              </span>
            </div>
          ))}
          {aiUsage && (
            <div className="space-y-1 border-t border-indigo-100/80 pt-3 text-xs dark:border-slate-800">
              <div className="flex items-center gap-1.5 font-bold text-[#1E164B] dark:text-white">
                <Sparkles className="h-3.5 w-3.5 text-[#5B2ED6]" />
                <h3>Penggunaan AI · {aiUsage.month}</h3>
              </div>
              <p className="tabular-nums">
                {aiUsage.requests} permintaan · {aiUsage.measuredTokens.toLocaleString('id-ID')} token terukur
              </p>
              <p className="text-slate-500 tabular-nums">
                {aiUsage.budgetedTokens.toLocaleString('id-ID')} / {aiUsage.tokenBudget.toLocaleString('id-ID')} token anggaran
              </p>
            </div>
          )}
        </section>

        <section id="yayasan-invoice-ledger" className={cardCls + ' space-y-2.5'}>
          <div className="flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-[#5B2ED6] dark:text-indigo-400" />
            <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
              Riwayat Pembayaran ({invoices.length})
            </h2>
          </div>
          {invoices.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">Belum ada tagihan SaaS tercatat.</p>
          ) : (
            <div className="divide-y divide-indigo-50 dark:divide-slate-800">
              {invoices.map((i: any) => (
                <div key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs sm:text-sm">
                  <div className="min-w-0 tabular-nums">
                    <p className="font-bold text-[#1E164B] dark:text-white">
                      {i.addonKind ? `Add-on ${i.addonKind} × ${i.addonQuantity}` : i.plan} · {money(i.amount)}
                    </p>
                    <p className="text-xs text-slate-500">
                      {i.addonKind ? '30 hari' : i.billingCycle || 'MONTHLY'} ·{' '}
                      <span className="font-mono font-bold">{i.status}</span>
                    </p>
                  </div>
                  {i.status === 'PENDING' && (
                    <div className="flex items-center gap-2">
                      {i.paymentUrl && (
                        <a href={i.paymentUrl} target="_blank" rel="noreferrer" className="text-xs font-bold text-[#5B2ED6] underline">
                          Bayar
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        className={secondaryBtnCls + ' text-xs min-h-[34px] py-1'}
                        onClick={() => run(() => api('/invoices/' + i.id + '/reconcile', 'POST'))}
                      >
                        Periksa status
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

/* ============================================================================
   SCREEN 6: INTEGRASI
   ============================================================================ */
export function YayasanIntegrationsSection({
  token,
  role,
  owner,
  integrations,
  setIntegrations,
  setup,
  schoolConnectorSchoolId,
  setSchoolConnectorSchoolId,
  schoolConnectors,
  syncingConnectorId,
  onLoadSchoolConnectors,
  onSyncConnector,
  onBack,
}: {
  token: string;
  role: string;
  owner: boolean;
  integrations: IntegrationsSnapshot | null;
  setIntegrations: (s: IntegrationsSnapshot) => void;
  setup: any;
  schoolConnectorSchoolId: string;
  setSchoolConnectorSchoolId: (v: string) => void;
  schoolConnectors: any[];
  syncingConnectorId: string | null;
  onLoadSchoolConnectors: (schoolId: string) => void;
  onSyncConnector: (schoolId: string, conn: any) => void;
  onBack: () => void;
}) {
  const [filter, setFilter] = useState<'active' | 'available'>('active');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const summaryItems = useMemo(() => {
    const raw: any = integrations || {};
    const providers = Array.isArray(raw.providers) ? raw.providers : [];
    const mapped = providers.map((p: any) => {
      const connected = p.status === 'READY' || p.status === 'ACTIVE' || p.configured === true;
      return {
        id: p.id || p.key || p.name,
        title: p.label || p.name || p.key,
        desc: p.description || p.category || 'Layanan integrasi terhubung dengan Edumora',
        connected,
      };
    });
    if (mapped.length > 0) return mapped;
    return [
      { id: 'dapodik', title: 'Dapodik', desc: 'Sinkronisasi data siswa & sekolah', connected: schoolConnectors.length > 0 },
      { id: 'sso', title: 'SSO (Single Sign-On)', desc: 'Login terpusat untuk semua sekolah', connected: Boolean(raw.sso?.configured) },
      { id: 'midtrans', title: 'Midtrans', desc: 'Pembayaran SPP, kantin, dan langganan', connected: Boolean(raw.midtrans?.configured) },
      { id: 's3', title: 'Penyimpanan S3', desc: 'Media, dokumen, dan backup aman', connected: Boolean(raw.storage?.configured) },
      { id: 'clamav', title: 'ClamAV', desc: 'Pemindaian keamanan file unggahan', connected: Boolean(raw.clamav?.configured) },
    ];
  }, [integrations, schoolConnectors]);

  const activeItems = summaryItems.filter((i: any) => i.connected);
  const availItems = summaryItems.filter((i: any) => !i.connected);
  const shownItems = filter === 'active' ? (activeItems.length ? activeItems : summaryItems) : availItems;

  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-base sm:text-lg font-extrabold text-[#1E164B] hover:text-[#5B2ED6] dark:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 sm:hidden" />
          <span>Integrasi</span>
        </button>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Hubungkan Edumora dengan layanan eksternal untuk mendukung operasional yayasan.
        </p>
      </div>

      {/* Segmented Active / Available Filter matching Screen 6 */}
      <section className={cardCls + ' space-y-3'}>
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-[#F4F2FC] p-1 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setFilter('active')}
            className={`min-h-[38px] rounded-xl text-xs font-bold transition cursor-pointer ${
              filter === 'active'
                ? 'bg-[#5B2ED6] text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Aktif ({activeItems.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('available')}
            className={`min-h-[38px] rounded-xl text-xs font-bold transition cursor-pointer ${
              filter === 'available'
                ? 'bg-[#5B2ED6] text-white shadow-2xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Tersedia ({availItems.length})
          </button>
        </div>

        {shownItems.length === 0 ? (
          <p className="py-4 text-center text-xs text-slate-500">
            Semua layanan integrasi utama sudah aktif atau tersedia di panel konfigurasi di bawah.
          </p>
        ) : (
          <div className="space-y-2">
            {shownItems.map((item: any) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setShowAdvanced(true)}
                className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] px-3 py-2.5 text-left hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/70 cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#5B2ED6] shadow-2xs dark:bg-indigo-950/70 dark:text-indigo-300">
                    <Plug className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#1E164B] dark:text-white">{item.title}</p>
                    <p className="truncate text-xs text-slate-500">{item.desc}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`rounded-lg px-2 py-0.5 text-[11px] font-bold ${
                      item.connected
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {item.connected ? 'Terhubung' : 'Tersedia'}
                  </span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </div>
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowAdvanced(prev => !prev)}
          className={secondaryBtnCls + ' w-full text-xs'}
        >
          {showAdvanced ? 'Sembunyikan Pengaturan Lanjutan' : 'Buka Panel Konfigurasi Integrasi Lengkap'}
        </button>
      </section>

      {showAdvanced && integrations && (
        <IntegrationManagementPanel
          token={token}
          role={role}
          snapshot={integrations}
          onSnapshotChange={setIntegrations}
        />
      )}

      {/* Per-school Dapodik Connector Card */}
      {owner && setup?.schools?.length > 0 && (
        <section className={cardCls + ' space-y-3'}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#5B2ED6] dark:text-indigo-400" />
              <h2 className="text-sm font-extrabold text-[#1E164B] dark:text-white">
                Konektor Dapodik &amp; Integrasi Sekolah
              </h2>
            </div>
            <select
              value={schoolConnectorSchoolId}
              onChange={e => {
                setSchoolConnectorSchoolId(e.target.value);
                onLoadSchoolConnectors(e.target.value);
              }}
              className="rounded-xl border border-indigo-100 bg-[#FAF9FE] px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {setup.schools.map((s: any) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          {schoolConnectors.length === 0 ? (
            <p className="text-xs text-slate-500">Belum ada konektor sekolah terdaftar.</p>
          ) : (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {schoolConnectors.map(conn => (
                <div
                  key={conn.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] p-3 text-xs dark:border-slate-800 dark:bg-slate-900/70"
                >
                  <div className="min-w-0">
                    <div className="truncate font-bold text-[#1E164B] dark:text-white">
                      {conn.providerName || conn.type}
                    </div>
                    <div className="truncate font-mono text-[11px] text-slate-500">
                      {conn.status} · {conn.lastSyncAt ? new Date(conn.lastSyncAt).toLocaleString('id-ID') : 'Belum sinkron'}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={syncingConnectorId === conn.id}
                    onClick={() => onSyncConnector(schoolConnectorSchoolId, conn)}
                    className={secondaryBtnCls + ' shrink-0 text-xs min-h-[34px] py-1'}
                  >
                    {syncingConnectorId === conn.id ? 'Sinkron…' : 'Sinkronkan'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

/* ============================================================================
   SCREEN 7: KEAMANAN & PRIVASI
   ============================================================================ */
export function YayasanSecuritySection({
  token,
  owner,
  mfaEnabled,
  setMfaEnabled,
  securitySecret,
  setSecuritySecret,
  recoveryCodes,
  setRecoveryCodes,
  identityStatus,
  setIdentityStatus,
  privacy,
  revokeDraft,
  setRevokeDraft,
  busy,
  onExportJson,
  onGoUsers,
  onBack,
  api,
  run,
}: {
  token: string;
  owner: boolean;
  mfaEnabled: boolean;
  setMfaEnabled: (v: boolean) => void;
  securitySecret: string;
  setSecuritySecret: (v: string) => void;
  recoveryCodes: string[];
  setRecoveryCodes: (v: string[]) => void;
  identityStatus: string;
  setIdentityStatus: (v: string) => void;
  privacy: any[];
  revokeDraft: { id: string; decision: string } | null;
  setRevokeDraft: (v: { id: string; decision: string } | null) => void;
  busy: boolean;
  onExportJson: () => void;
  onGoUsers: () => void;
  onBack: () => void;
  api: (path: string, method?: string, body?: unknown) => Promise<any>;
  run: (fn: () => Promise<unknown>, successMessage?: string) => Promise<void>;
}) {
  const formObj = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget));
  };

  // Real posture derived strictly from active security controls
  const securitySegments = mfaEnabled ? 5 : 4;
  const securityLabel = mfaEnabled ? 'Sangat Tinggi' : 'Tinggi';

  const scrollToEl = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-base sm:text-lg font-extrabold text-[#1E164B] hover:text-[#5B2ED6] dark:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 sm:hidden" />
          <span>Keamanan &amp; Privasi</span>
        </button>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Jaga keamanan data yayasan, autentikasi MFA, dan kepatuhan privasi UU PDP.
        </p>
      </div>

      {/* Security Level Card + Menu List matching Screen 7 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={cardCls + ' space-y-3.5'}>
          <div className="flex items-center gap-3.5">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6D3BE8] to-[#4E23C4] text-white shadow-sm">
              <ShieldCheck className="h-7 w-7" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-500">Tingkat Keamanan</p>
              <p className="text-xl font-extrabold text-[#1E164B] dark:text-white">{securityLabel}</p>
              <div className="mt-1.5 grid grid-cols-5 gap-1">
                {[1, 2, 3, 4, 5].map(idx => (
                  <div
                    key={idx}
                    className={`h-2 rounded-full ${
                      idx <= securitySegments ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {[
              {
                title: 'Kebijakan Akses (RBAC)',
                desc: 'Atur hak akses per peran di yayasan & sekolah',
                icon: Lock,
                tone: 'bg-indigo-50 text-[#5B2ED6] dark:bg-indigo-950/70 dark:text-indigo-300',
                onClick: onGoUsers,
              },
              {
                title: 'Keamanan Akun (2FA / MFA)',
                desc: mfaEnabled ? 'MFA aktif melindungi akun Anda' : 'Aktifkan autentikator 6 digit untuk proteksi ekstra',
                icon: KeyRound,
                tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/70 dark:text-sky-300',
                onClick: () => scrollToEl('yayasan-mfa-card'),
              },
              {
                title: 'Perlindungan Data (UU PDP)',
                desc: 'Ajukan akses, perbaikan, atau pencabutan persetujuan data',
                icon: Shield,
                tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/70 dark:text-emerald-300',
                onClick: () => scrollToEl('yayasan-privacy-card'),
              },
              ...(owner
                ? [
                    {
                      title: 'Backup & Ekspor Data',
                      desc: 'Unduh arsip JSON seluruh data yayasan',
                      icon: Database,
                      tone: 'bg-violet-50 text-violet-600 dark:bg-violet-950/70 dark:text-violet-300',
                      onClick: onExportJson,
                    },
                  ]
                : []),
            ].map(({ title, desc, icon: Icon, tone, onClick }) => (
              <button
                key={title}
                type="button"
                onClick={onClick}
                className="flex min-h-[58px] w-full items-center justify-between gap-2.5 rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] px-3 py-2.5 text-left transition hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900/70 cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-bold text-[#1E164B] dark:text-white">{title}</p>
                    <p className="truncate text-[11px] text-slate-500">{desc}</p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            ))}
          </div>
        </section>

        {/* Live MFA Setup / Disable Card */}
        <section id="yayasan-mfa-card" className={cardCls + ' space-y-3'}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#5B2ED6] dark:text-indigo-400" />
              <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
                Keamanan akun · MFA
              </h2>
            </div>
            <span className={`font-mono text-xs font-bold ${mfaEnabled ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500'}`}>
              MFA: {mfaEnabled ? 'AKTIF' : 'NONAKTIF'}
            </span>
          </div>
          {!mfaEnabled ? (
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={async e => {
                const f = formObj(e);
                try {
                  const r = await fetch('/api/v1/auth/mfa/setup', {
                    method: 'POST',
                    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
                    body: JSON.stringify(f),
                  });
                  const j = await r.json();
                  if (!r.ok) throw Error(j.error?.message);
                  setSecuritySecret(j.data.secret);
                } catch (err) {
                  setIdentityStatus(err instanceof Error ? err.message : String(err));
                }
              }}
            >
              <div className="min-w-[180px] flex-1">
                <input name="password" required type="password" placeholder="Password saat ini" className={fieldCls} />
              </div>
              <button className={primaryBtnCls + ' text-xs'}>Siapkan MFA</button>
            </form>
          ) : (
            <form
              className="flex flex-wrap items-end gap-2 rounded-2xl border border-rose-200 bg-rose-50/40 p-3 dark:border-rose-900 dark:bg-rose-950/20"
              onSubmit={async e => {
                const f = formObj(e);
                try {
                  const r = await fetch('/api/v1/auth/mfa/disable', {
                    method: 'POST',
                    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
                    body: JSON.stringify(f),
                  });
                  const j = await r.json();
                  if (!r.ok) throw Error(j.error?.message || 'Gagal menonaktifkan MFA');
                  setMfaEnabled(false);
                  setRecoveryCodes([]);
                  setIdentityStatus('MFA berhasil dinonaktifkan.');
                } catch (err) {
                  setIdentityStatus(err instanceof Error ? err.message : String(err));
                }
              }}
            >
              <div className="min-w-[150px] flex-1">
                <input name="password" required type="password" placeholder="Password saat ini" className={fieldCls} />
              </div>
              <div className="min-w-[120px] flex-1">
                <input name="code" required placeholder="Kode OTP / Recovery" className={fieldCls} />
              </div>
              <button className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-rose-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-800 cursor-pointer">
                Nonaktifkan MFA
              </button>
            </form>
          )}
          {securitySecret && (
            <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900 dark:bg-amber-950/40">
              <p className="text-xs break-all text-slate-800 dark:text-amber-100">
                Masukkan kunci Edumora pada autentikator:{' '}
                <code className="font-mono font-semibold">{securitySecret}</code>
              </p>
              <form
                className="flex flex-wrap gap-2"
                onSubmit={async e => {
                  const f = formObj(e);
                  try {
                    const r = await fetch('/api/v1/auth/mfa/enable', {
                      method: 'POST',
                      headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
                      body: JSON.stringify(f),
                    });
                    const j = await r.json();
                    if (!r.ok) throw Error(j.error?.message);
                    setRecoveryCodes(j.data.recoveryCodes);
                    setSecuritySecret('');
                    setMfaEnabled(true);
                  } catch (err) {
                    setIdentityStatus(err instanceof Error ? err.message : String(err));
                  }
                }}
              >
                <input name="code" required placeholder="6 digit" className={fieldCls + ' max-w-xs'} />
                <button className={primaryBtnCls + ' text-xs'}>Aktifkan MFA</button>
              </form>
            </div>
          )}
          {recoveryCodes.length > 0 && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 font-mono text-xs break-all text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
              Simpan kode pemulihan: {recoveryCodes.join(' · ')}
            </p>
          )}
          {identityStatus && (
            <p role="status" className="text-xs font-semibold text-[#5B2ED6] dark:text-indigo-300">
              {identityStatus}
            </p>
          )}
        </section>
      </div>

      {/* Live Privacy Section (Exact E2E section + heading "Hak data pribadi" + textarea preserved!) */}
      <section id="yayasan-privacy-card" className={cardCls + ' space-y-3'}>
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-[#5B2ED6] dark:text-indigo-400" />
          <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
            Hak data pribadi
          </h2>
        </div>
        <form
          className="space-y-2.5"
          onSubmit={e => {
            const f = formObj(e);
            const el = e.currentTarget;
            void run(async () => {
              await api('/privacy', 'POST', f);
              el.reset();
            }, 'Permintaan privasi tercatat.');
          }}
        >
          <select name="kind" className={fieldCls}>
            <option value="ACCESS">Akses data</option>
            <option value="RECTIFY">Perbaikan data</option>
            <option value="DELETE">Penghapusan data</option>
            <option value="WITHDRAW_CONSENT">Penarikan persetujuan</option>
          </select>
          <textarea
            required
            name="description"
            className={fieldCls}
            rows={3}
            placeholder="Jelaskan kebutuhan Anda (hindari data sensitif yang tidak perlu)"
          />
          <button className={primaryBtnCls} disabled={busy}>
            Ajukan permintaan
          </button>
        </form>
        {privacy.map(r => (
          <div key={r.id} className="space-y-2 border-t border-indigo-50 pt-3 dark:border-slate-800">
            <p className="text-xs sm:text-sm font-bold text-[#1E164B] dark:text-white">
              {r.kind} · <span className="font-mono text-xs">{r.status}</span>
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 break-words">{r.description}</p>
            {r.decision && <p className="text-xs italic text-slate-500">{r.decision}</p>}
            {r.canExport && (
              <button
                type="button"
                className={secondaryBtnCls + ' text-xs'}
                onClick={() =>
                  run(async () => {
                    const exportData = await api('/privacy/' + r.id + '/export');
                    const url = URL.createObjectURL(
                      new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
                    );
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = 'edumora-personal-data.json';
                    link.click();
                    URL.revokeObjectURL(url);
                  })
                }
              >
                <Download className="h-3.5 w-3.5" /> Unduh data akun
              </button>
            )}
            {owner && ['OPEN', 'IN_REVIEW'].includes(r.status) && (
              <form
                className="space-y-2 pt-1"
                onSubmit={e => {
                  const f = formObj(e);
                  void run(() => api('/privacy/' + r.id, 'PATCH', f));
                }}
              >
                <select name="status" className={fieldCls}>
                  <option value="IN_REVIEW">Dalam peninjauan</option>
                  {r.kind !== 'DELETE' && <option value="RESOLVED">Selesai</option>}
                  <option value="DECLINED">Ditolak</option>
                </select>
                <textarea name="decision" required minLength={5} placeholder="Catatan penanganan atau alasan" className={fieldCls} />
                <button className={primaryBtnCls + ' text-xs'}>Simpan keputusan</button>
              </form>
            )}
            {owner && r.kind === 'DELETE' && r.status === 'IN_REVIEW' && (
              <div className="pt-1">
                {revokeDraft && revokeDraft.id === r.id ? (
                  <div className="space-y-2 rounded-2xl border border-rose-200 bg-rose-50/60 p-3 dark:border-rose-900 dark:bg-rose-950/40">
                    <p className="text-xs font-medium text-rose-800 dark:text-rose-200">
                      Cabut akses anggota pada tenant ini (rekam akademik sekolah tetap dijaga sesuai retensi hukum).
                    </p>
                    <input
                      className={fieldCls}
                      minLength={10}
                      placeholder="Alasan pencabutan akses (min. 10 karakter)"
                      value={revokeDraft.decision}
                      onChange={e => setRevokeDraft({ id: r.id, decision: e.target.value })}
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy || revokeDraft.decision.trim().length < 10}
                        className="rounded-xl bg-rose-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                        onClick={() => {
                          const dec = revokeDraft.decision.trim();
                          setRevokeDraft(null);
                          void run(() =>
                            api('/privacy/' + r.id + '/revoke-access', 'POST', {
                              confirmation: 'REVOKE_TENANT_ACCESS',
                              decision: dec,
                            })
                          );
                        }}
                      >
                        Konfirmasi cabut akses
                      </button>
                      <button type="button" className={secondaryBtnCls + ' text-xs'} onClick={() => setRevokeDraft(null)}>
                        Kembali
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    disabled={busy}
                    type="button"
                    className="rounded-xl border border-rose-300 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-300"
                    onClick={() => setRevokeDraft({ id: r.id, decision: '' })}
                  >
                    Cabut akses tenant
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
      </section>
    </div>
  );
}

/* ============================================================================
   SCREEN 8: DUKUNGAN YAYASAN
   ============================================================================ */
export function YayasanSupportSection({
  tickets,
  replyTicketId,
  setReplyTicketId,
  replyDraft,
  setReplyDraft,
  busy,
  onOpenAI,
  onNavigate,
  onBack,
  api,
  run,
}: {
  tickets: any[];
  replyTicketId: string | null;
  setReplyTicketId: (id: string | null) => void;
  replyDraft: string;
  setReplyDraft: (v: string) => void;
  busy: boolean;
  onOpenAI?: (prompt: string) => void;
  onNavigate: (sec: string) => void;
  onBack: () => void;
  api: (path: string, method?: string, body?: unknown) => Promise<any>;
  run: (fn: () => Promise<unknown>, successMessage?: string) => Promise<void>;
}) {
  const [openGuideKey, setOpenGuideKey] = useState<string | null>(null);
  const [showComposer, setShowComposer] = useState(true);

  const formObj = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget));
  };

  const guides = [
    {
      key: 'onboarding',
      title: 'Panduan Onboarding Sekolah',
      body: 'Buka tab Sekolah & onboarding, tambahkan unit sekolah beserta NPSN, siapkan tahun ajaran & rombel, lalu undang Kepala Sekolah dan Operator.',
      cta: 'Buka Sekolah & Onboarding',
      target: 'schools',
    },
    {
      key: 'billing',
      title: 'Pengaturan Paket & Kuota',
      body: 'Pantau batas kuota siswa, pengguna, dan AI pada tab Paket & billing. Anda dapat membuat estimasi tagihan bulanan/tahunan, menerapkan kode promo, atau menambah add-on kuota.',
      cta: 'Buka Paket & Billing',
      target: 'billing',
    },
    {
      key: 'integrations',
      title: 'Integrasi Dapodik & SSO',
      body: 'Hubungkan Dapodik per sekolah untuk sinkronisasi data akademik, serta aktifkan SSO Google/SAML atau Midtrans pada tab Integrasi.',
      cta: 'Buka Integrasi',
      target: 'integrations',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-base sm:text-lg font-extrabold text-[#1E164B] hover:text-[#5B2ED6] dark:text-white cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4 sm:hidden" />
          <span>Dukungan Yayasan</span>
        </button>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Bantuan, panduan operasional, dan layanan purna jual untuk administrator yayasan.
        </p>
      </div>

      {/* 3 Quick Action Cards + Materi Populer matching Screen 8 */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-2.5">
          {[
            {
              title: 'Pusat Bantuan',
              desc: 'Panduan lengkap aktivasi & tanya jawab cepat',
              icon: BookOpen,
              onClick: () => setOpenGuideKey(prev => (prev ? null : 'onboarding')),
            },
            {
              title: 'Ajukan Tiket',
              desc: 'Laporkan kendala teknis atau permintaan layanan',
              icon: Mail,
              onClick: () => {
                setShowComposer(true);
                document.getElementById('yayasan-ticket-form')?.scrollIntoView({ behavior: 'smooth' });
              },
            },
            {
              title: 'Hubungi Tim Edumora / AI',
              desc: 'Konsultasi cepat & panduan operasional yayasan',
              icon: Headphones,
              onClick: () =>
                onOpenAI
                  ? onOpenAI('Saya administrator yayasan, bantu panduan operasional dan kendala Edumora.')
                  : setShowComposer(true),
            },
          ].map(({ title, desc, icon: Icon, onClick }) => (
            <button
              key={title}
              type="button"
              onClick={onClick}
              className="flex min-h-[64px] w-full items-center justify-between gap-3 rounded-2xl border border-indigo-100/90 bg-white px-4 py-3 text-left shadow-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#141C2B] cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#5B2ED6] dark:bg-indigo-950/70 dark:text-indigo-300">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#1E164B] dark:text-white">{title}</p>
                  <p className="truncate text-xs text-slate-500">{desc}</p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
            </button>
          ))}
        </div>

        <section className={cardCls + ' space-y-2.5'}>
          <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
            Materi Populer
          </h2>
          <div className="space-y-2">
            {guides.map(g => {
              const isOpen = openGuideKey === g.key;
              return (
                <div
                  key={g.key}
                  className="overflow-hidden rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] dark:border-slate-800 dark:bg-slate-900/70"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenGuideKey(isOpen ? null : g.key)}
                    className="flex min-h-[48px] w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs sm:text-sm font-bold text-[#1E164B] dark:text-white cursor-pointer"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-[#5B2ED6]" />
                      <span className="truncate">{g.title}</span>
                    </span>
                    <ChevronRight className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-90 text-[#5B2ED6]' : ''}`} />
                  </button>
                  {isOpen && (
                    <div className="space-y-2 border-t border-indigo-100/80 bg-white px-3.5 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#141C2B] dark:text-slate-300">
                      <p>{g.body}</p>
                      <button
                        type="button"
                        onClick={() => onNavigate(g.target)}
                        className="font-bold text-[#5B2ED6] hover:underline dark:text-indigo-400 cursor-pointer"
                      >
                        {g.cta} →
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Live Support Ticket Composer & 2-Way Thread List */}
      <section id="yayasan-ticket-form" className={cardCls + ' space-y-3.5'}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <LifeBuoy className="h-4 w-4 text-[#5B2ED6] dark:text-indigo-400" />
            <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
              Tiket Dukungan Anda ({tickets.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowComposer(prev => !prev)}
            className="text-xs font-bold text-[#5B2ED6] cursor-pointer"
          >
            {showComposer ? 'Sembunyikan Form' : '+ Buat Tiket Baru'}
          </button>
        </div>

        {showComposer && (
          <form
            className="space-y-2.5 rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] p-3.5 dark:border-slate-800 dark:bg-slate-900/70"
            onSubmit={e => {
              const f = formObj(e);
              const el = e.currentTarget;
              void run(async () => {
                await api('/support', 'POST', f);
                el.reset();
              }, 'Tiket dukungan berhasil dikirim.');
            }}
          >
            <input className={fieldCls + ' mt-0'} placeholder="Subjek kendala / pertanyaan" name="subject" required />
            <textarea className={fieldCls} placeholder="Jelaskan detail kendala Anda..." name="message" rows={3} required />
            <button className={primaryBtnCls} disabled={busy}>
              Kirim tiket
            </button>
          </form>
        )}

        {tickets.length === 0 ? (
          <p className="py-3 text-center text-xs text-slate-500">Belum ada tiket dukungan.</p>
        ) : (
          <div className="space-y-2.5">
            {tickets.map((t: any) => (
              <div
                key={t.id}
                className="space-y-2 rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] p-3.5 dark:border-slate-800 dark:bg-slate-900/70"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 break-words">
                    <p className="text-sm font-bold text-[#1E164B] dark:text-white">
                      {t.subject} · <span className="font-mono text-xs text-[#5B2ED6] dark:text-indigo-300">{t.status}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{t.message}</p>
                  </div>
                  <button
                    type="button"
                    className={secondaryBtnCls + ' text-xs min-h-[36px] py-1'}
                    onClick={() => setReplyTicketId(replyTicketId === t.id ? null : t.id)}
                  >
                    {replyTicketId === t.id ? 'Tutup' : `Balasan (${t.replies?.length || 0})`}
                  </button>
                </div>
                {replyTicketId === t.id && (
                  <div className="space-y-2 rounded-xl border border-indigo-100/80 bg-white p-3 text-xs dark:border-slate-800 dark:bg-[#141C2B]">
                    {(t.replies || []).length === 0 ? (
                      <p className="text-slate-500">Belum ada balasan pada tiket ini.</p>
                    ) : (
                      (t.replies || []).map((r: any) => (
                        <div key={r.id} className="rounded-xl border border-indigo-50 bg-[#FAF9FE] p-2.5 dark:border-slate-800 dark:bg-slate-900">
                          <span className="font-bold text-[#1E164B] dark:text-white">{r.authorName}</span>{' '}
                          <span className="text-[10px] text-slate-500">({r.authorRole})</span>
                          <p className="mt-0.5 break-words">{r.message}</p>
                        </div>
                      ))
                    )}
                    <div className="flex gap-2 pt-1">
                      <input
                        className="min-w-0 flex-1 rounded-xl border border-indigo-100 bg-[#FAF9FE] px-3 py-2 text-xs focus:border-[#5B2ED6] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-900"
                        placeholder="Tulis balasan untuk tiket ini..."
                        value={replyDraft}
                        onChange={e => setReplyDraft(e.target.value)}
                      />
                      <button
                        type="button"
                        disabled={busy || !replyDraft.trim()}
                        className={primaryBtnCls + ' text-xs min-h-[38px] px-3.5'}
                        onClick={() =>
                          run(async () => {
                            await api('/support/' + t.id + '/replies', 'POST', { message: replyDraft.trim() });
                            setReplyDraft('');
                          }, 'Balasan terkirim.')
                        }
                      >
                        Kirim
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Package,
  RefreshCw,
  Server,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { canCap, createPlatformApi, formatIDR } from './types.ts';
import {
  cardCls,
  EdumoraMark,
  fieldCls,
  primaryBtnCls,
  secondaryBtnCls,
} from '../yayasan/YayasanVisuals.tsx';

interface AddonCatalogItem {
  kind: string;
  unitPrice: number;
  days?: number;
}

interface PlatformSettingsTabProps {
  token: string;
  role: string;
  systemHealth?: {
    schemaVersion?: number;
    profile?: string;
    uptimeSec?: number;
    rssMb?: number;
    maintenanceMode?: boolean;
  } | null;
  readiness?: any;
  addonCatalog?: AddonCatalogItem[];
  onBack: () => void;
  onRefreshOverview: () => Promise<void>;
  notify: (msg: string, type?: 'success' | 'error') => void;
}

type SettingsSubTab = 'umum' | 'keamanan' | 'notifikasi' | 'addon';

export default function PlatformSettingsTab({
  token,
  role,
  systemHealth,
  readiness,
  addonCatalog = [],
  onBack,
  onRefreshOverview,
  notify,
}: PlatformSettingsTabProps) {
  const api = createPlatformApi(token);
  const [subTab, setSubTab] = useState<SettingsSubTab>('umum');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('');
  const [confirmMaintToggle, setConfirmMaintToggle] = useState(false);

  const [requireMfaForAdmins, setRequireMfaForAdmins] = useState(false);
  const [sessionTtlHours, setSessionTtlHours] = useState('12');
  const [opsAlertWebhookUrl, setOpsAlertWebhookUrl] = useState('');

  const [addonPrices, setAddonPrices] = useState<Record<string, string>>({
    AI_REQUESTS: '',
    STUDENTS: '',
    SCHOOLS: '',
    USERS: '',
  });
  const [effectiveCatalog, setEffectiveCatalog] = useState<AddonCatalogItem[]>(addonCatalog);

  useEffect(() => {
    if (addonCatalog.length > 0) setEffectiveCatalog(addonCatalog);
  }, [addonCatalog]);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const st = await api('/saas/platform/settings');
      if (st) {
        setMaintenanceMode(Boolean(st.maintenanceMode));
        setMaintenanceMessage(st.maintenanceMessage || '');
        setRequireMfaForAdmins(Boolean(st.requireMfaForAdmins));
        setSessionTtlHours(String(st.sessionTtlHours || 12));
        setOpsAlertWebhookUrl(st.opsAlertWebhookUrl || '');
        if (st.addonPrices) {
          setAddonPrices({
            AI_REQUESTS: st.addonPrices.AI_REQUESTS?.toString() || '',
            STUDENTS: st.addonPrices.STUDENTS?.toString() || '',
            SCHOOLS: st.addonPrices.SCHOOLS?.toString() || '',
            USERS: st.addonPrices.USERS?.toString() || '',
          });
        }
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memuat pengaturan platform.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSettings();
  }, []);

  const saveGeneralMaintenance = async (nextMode: boolean) => {
    setSaving(true);
    try {
      await api('/saas/platform/settings', 'PATCH', {
        maintenanceMode: nextMode,
        maintenanceMessage: maintenanceMessage.trim(),
      });
      setMaintenanceMode(nextMode);
      setConfirmMaintToggle(false);
      notify(
        nextMode
          ? 'Mode pemeliharaan platform diaktifkan.'
          : 'Pengaturan pemeliharaan platform berhasil disimpan.'
      );
      await onRefreshOverview();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal menyimpan pengaturan pemeliharaan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveSecurityPolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/saas/platform/settings', 'PATCH', {
        requireMfaForAdmins,
        sessionTtlHours: Math.min(168, Math.max(1, Number(sessionTtlHours) || 12)),
      });
      notify('Kebijakan keamanan global berhasil disimpan.');
      await onRefreshOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan kebijakan keamanan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api('/saas/platform/settings', 'PATCH', {
        opsAlertWebhookUrl: opsAlertWebhookUrl.trim(),
      });
      notify('Konfigurasi webhook notifikasi operasional tersimpan.');
      await onRefreshOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan URL webhook (wajib HTTPS).', 'error');
    } finally {
      setSaving(false);
    }
  };

  const saveAddonPrices = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: Record<string, number> = {};
    for (const [k, v] of Object.entries(addonPrices)) {
      if (v.trim()) payload[k] = Number(v);
    }
    setSaving(true);
    try {
      const res = await api('/saas/platform/addon-prices', 'PATCH', payload);
      if (Array.isArray(res?.catalog)) setEffectiveCatalog(res.catalog);
      notify('Override harga add-on runtime berhasil diperbarui.');
      await onRefreshOverview();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memperbarui harga add-on.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const subTabs: Array<{ id: SettingsSubTab; label: string }> = [
    { id: 'umum', label: 'Umum' },
    { id: 'keamanan', label: 'Keamanan' },
    { id: 'notifikasi', label: 'Notifikasi' },
    { id: 'addon', label: 'Add-on' },
  ];

  const effectiveFor = (kind: string) => effectiveCatalog.find(item => item.kind === kind);

  return (
    <div className="min-w-0 space-y-4">
      {/* Sub-page Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-2.5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Kembali ke Beranda"
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-white text-slate-700 transition hover:bg-indigo-50 dark:border-slate-800 dark:bg-[#141C2B] dark:text-slate-200 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="min-w-0">
            <h2 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
              Pengaturan Platform
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Konfigurasi global, keamanan sesi, notifikasi operasional, dan harga add-on SaaS.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadSettings()}
          className={secondaryBtnCls + ' !min-h-[38px] !px-3 !text-xs'}
          aria-label="Muat ulang pengaturan"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Muat Ulang</span>
        </button>
      </div>

      {/* 4-segment sub-tabs matching mockup Screen 8 */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-indigo-100/90 bg-white p-1 dark:border-slate-800 dark:bg-[#141C2B]">
        {subTabs.map(t => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`min-h-[38px] rounded-xl px-2 py-1.5 text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
              subTab === t.id
                ? 'bg-[#5B2ED6] text-white shadow-xs'
                : 'text-slate-600 hover:bg-indigo-50/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className={cardCls + ' py-8 text-center text-sm text-slate-500'}>
          Memuat pengaturan platform…
        </div>
      ) : (
        <>
          {subTab === 'umum' && (
            <div className="grid gap-4 lg:grid-cols-2">
              {/* Identitas & Runtime Platform */}
              <section className={cardCls + ' space-y-4'}>
                <div className="flex items-center gap-3">
                  <EdumoraMark className="h-11 w-11 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">Edumora SaaS</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Platform manajemen pendidikan terintegrasi multi-tenant.
                    </p>
                  </div>
                </div>

                <dl className="divide-y divide-indigo-50 text-xs dark:divide-slate-800/80">
                  <div className="flex items-center justify-between gap-2 py-2.5">
                    <dt className="text-slate-500 dark:text-slate-400">Versi Skema Database</dt>
                    <dd className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      v{systemHealth?.schemaVersion || readiness?.schemaVersion || 14}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-2.5">
                    <dt className="text-slate-500 dark:text-slate-400">Profil Runtime</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100">
                      {systemHealth?.profile || 'standard'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-2.5">
                    <dt className="text-slate-500 dark:text-slate-400">Mode Lingkungan</dt>
                    <dd className="font-semibold text-slate-900 dark:text-slate-100">
                      {readiness?.demoMode ? 'Demo Interaktif' : 'Produksi'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-2.5">
                    <dt className="text-slate-500 dark:text-slate-400">Dedicated Cell</dt>
                    <dd className="font-mono text-slate-800 dark:text-slate-200">
                      {readiness?.dedicatedTenant || 'Multi-Tenant Bersama'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2 py-2.5">
                    <dt className="text-slate-500 dark:text-slate-400">Uptime & Memori</dt>
                    <dd className="font-mono tabular-nums text-slate-800 dark:text-slate-200">
                      {Math.floor((systemHealth?.uptimeSec || 0) / 60)}m · {systemHealth?.rssMb || 0} MB
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Pemeliharaan Global */}
              <section className={cardCls + ' space-y-4'}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                      <Server className="h-4 w-4 text-[#5B2ED6]" />
                      Mode Pemeliharaan
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Saat aktif, seluruh mutasi non-platform ditahan sementara (HTTP 503).
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-bold ${
                      maintenanceMode
                        ? 'text-rose-700 dark:text-rose-400'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  >
                    {maintenanceMode ? 'Maintenance Aktif' : 'Normal'}
                  </span>
                </div>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Pesan Pemeliharaan untuk Tenant
                  <textarea
                    rows={3}
                    value={maintenanceMessage}
                    onChange={e => setMaintenanceMessage(e.target.value)}
                    placeholder="Contoh: Pemeliharaan terjadwal peningkatan basis data pukul 23.00–23.30 WIB."
                    className={fieldCls}
                    disabled={!canCap(role, 'ops.write')}
                  />
                </label>

                {canCap(role, 'ops.write') && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void saveGeneralMaintenance(maintenanceMode)}
                      className={primaryBtnCls + ' flex-1 sm:flex-none'}
                    >
                      Simpan Perubahan
                    </button>
                    {!confirmMaintToggle ? (
                      <button
                        type="button"
                        onClick={() => setConfirmMaintToggle(true)}
                        className={
                          maintenanceMode
                            ? secondaryBtnCls + ' border-emerald-300 text-emerald-700 dark:border-emerald-800 dark:text-emerald-300'
                            : secondaryBtnCls + ' border-rose-300 text-rose-700 dark:border-rose-800 dark:text-rose-300'
                        }
                      >
                        {maintenanceMode ? 'Matikan Maintenance' : 'Aktifkan Maintenance'}
                      </button>
                    ) : (
                      <div className="flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs dark:bg-rose-950/50">
                        <span className="font-medium text-rose-800 dark:text-rose-200">
                          {maintenanceMode ? 'Nonaktifkan?' : 'Aktifkan sekarang?'}
                        </span>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => void saveGeneralMaintenance(!maintenanceMode)}
                          className="rounded-lg bg-rose-700 px-2.5 py-1 font-semibold text-white cursor-pointer"
                        >
                          Ya
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmMaintToggle(false)}
                          className="rounded-lg border border-slate-300 px-2 py-1 dark:border-slate-700 cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>
          )}

          {subTab === 'keamanan' && (
            <section className={cardCls + ' max-w-2xl space-y-4'}>
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <ShieldCheck className="h-4 w-4 text-[#5B2ED6]" />
                  Kebijakan Keamanan & Sesi Global
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Berlaku untuk seluruh admin yayasan, operator sekolah, dan tim internal platform.
                </p>
              </div>
              <form onSubmit={saveSecurityPolicy} className="space-y-4">
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                  <input
                    type="checkbox"
                    checked={requireMfaForAdmins}
                    onChange={e => setRequireMfaForAdmins(e.target.checked)}
                    disabled={!canCap(role, 'security.write')}
                    className="mt-0.5 h-4 w-4 accent-[#5B2ED6]"
                  />
                  <div className="text-xs">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      Wajibkan MFA (Autentikasi Dua Faktor) untuk Administrator
                    </div>
                    <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                      Mendorong seluruh akun Admin Yayasan dan staf platform mengaktifkan TOTP sebelum mengakses modul sensitif.
                    </p>
                  </div>
                </label>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Masa Berlaku Sesi Login (Jam, 1–168)
                  <input
                    type="number"
                    min={1}
                    max={168}
                    value={sessionTtlHours}
                    onChange={e => setSessionTtlHours(e.target.value)}
                    disabled={!canCap(role, 'security.write')}
                    className={fieldCls + ' max-w-[180px] font-mono tabular-nums'}
                  />
                </label>

                {canCap(role, 'security.write') && (
                  <button type="submit" disabled={saving} className={primaryBtnCls + ' w-full sm:w-auto'}>
                    Simpan Perubahan
                  </button>
                )}
              </form>
            </section>
          )}

          {subTab === 'notifikasi' && (
            <div className="grid gap-4 lg:grid-cols-2">
              <section className={cardCls + ' space-y-4'}>
                <div>
                  <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                    <Bell className="h-4 w-4 text-[#5B2ED6]" />
                    Webhook Peringatan Operasional
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Kirim alert kegagalan antrean, insiden armada, atau status sistem ke endpoint HTTPS (Slack / Discord / PagerDuty).
                  </p>
                </div>
                <form onSubmit={saveWebhook} className="space-y-4">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    URL Webhook HTTPS
                    <input
                      type="url"
                      value={opsAlertWebhookUrl}
                      onChange={e => setOpsAlertWebhookUrl(e.target.value)}
                      placeholder="https://hooks.example.com/services/..."
                      disabled={!canCap(role, 'ops.write')}
                      className={fieldCls + ' font-mono text-xs'}
                    />
                  </label>
                  {canCap(role, 'ops.write') && (
                    <button type="submit" disabled={saving} className={primaryBtnCls + ' w-full sm:w-auto'}>
                      Simpan Webhook
                    </button>
                  )}
                </form>
              </section>

              <section className={cardCls + ' space-y-3'}>
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Kesiapan Kanal Pengiriman
                </h3>
                <div className="divide-y divide-indigo-50 text-xs dark:divide-slate-800/80">
                  {(readiness?.checks || []).map((c: any) => (
                    <div key={c.id} className="flex items-center justify-between gap-2 py-2.5">
                      <span className="text-slate-700 dark:text-slate-300">{c.label}</span>
                      <span
                        className={`shrink-0 font-semibold ${
                          c.ok
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {c.ok ? 'Siap' : c.severity}
                      </span>
                    </div>
                  ))}
                  {(!readiness?.checks || readiness.checks.length === 0) && (
                    <p className="py-3 text-slate-500">Data kesiapan sistem belum tersedia.</p>
                  )}
                </div>
              </section>
            </div>
          )}

          {subTab === 'addon' && (
            <section className={cardCls + ' max-w-2xl space-y-4'}>
              <div>
                <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                  <Package className="h-4 w-4 text-[#5B2ED6]" />
                  Override Harga Add-on Runtime (30 Hari)
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Kosongkan kolom untuk kembali menggunakan harga bawaan sistem. Harga efektif aktif ditampilkan di bawah masing-masing jenis.
                </p>
              </div>
              <form onSubmit={saveAddonPrices} className="grid gap-3.5 sm:grid-cols-2">
                {(['AI_REQUESTS', 'STUDENTS', 'SCHOOLS', 'USERS'] as const).map(kind => {
                  const eff = effectiveFor(kind);
                  const hasOverride = Boolean(addonPrices[kind]?.trim());
                  const labels: Record<string, string> = {
                    AI_REQUESTS: 'Kuota AI Tambahan',
                    STUDENTS: 'Kuota Siswa Tambahan',
                    SCHOOLS: 'Kuota Sekolah Tambahan',
                    USERS: 'Kuota Pengguna Tambahan',
                  };
                  return (
                    <label key={kind} className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <div className="flex items-center justify-between gap-2">
                        <span>{labels[kind]}</span>
                        <span className="text-[11px] font-medium text-slate-500">
                          {hasOverride ? 'Override' : 'Default'}
                        </span>
                      </div>
                      <input
                        type="number"
                        min={1}
                        placeholder="Default sistem"
                        value={addonPrices[kind] || ''}
                        onChange={e => setAddonPrices({ ...addonPrices, [kind]: e.target.value })}
                        disabled={!canCap(role, 'plans.write')}
                        className={fieldCls + ' font-mono tabular-nums'}
                      />
                      {eff && (
                        <span className="mt-1 block text-[11px] font-normal text-slate-500">
                          Efektif:{' '}
                          <strong className="font-mono text-slate-800 tabular-nums dark:text-slate-200">
                            {formatIDR(eff.unitPrice)}
                          </strong>{' '}
                          / {eff.days || 30} hari
                        </span>
                      )}
                    </label>
                  );
                })}
                {canCap(role, 'plans.write') && (
                  <div className="sm:col-span-2 pt-1">
                    <button type="submit" disabled={saving} className={primaryBtnCls + ' w-full sm:w-auto'}>
                      <Sliders className="h-4 w-4" /> Simpan Harga Add-on
                    </button>
                  </div>
                )}
              </form>
            </section>
          )}
        </>
      )}
    </div>
  );
}

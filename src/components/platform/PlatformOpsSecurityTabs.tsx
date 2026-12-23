import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Bell,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  Database,
  Download,
  FileSearch,
  Flag,
  HardDrive,
  Headphones,
  KeyRound,
  Lock,
  Mail,
  Megaphone,
  MessageSquare,
  RefreshCw,
  Search,
  Server,
  Shield,
  ShieldCheck,
  Sliders,
  Sparkles,
  Ticket,
  UserCheck,
  Users,
} from 'lucide-react';
import { canCap, createPlatformApi, formatBytes, type PlatformTabId } from './types.ts';
import {
  cardCls,
  fieldCls,
  FoundationAiMascot,
  primaryBtnCls,
  secondaryBtnCls,
} from '../yayasan/YayasanVisuals.tsx';

interface TabProps {
  token: string;
  role: string;
  tenants?: Array<{ id: string; name: string }>;
  overview?: any;
  readiness?: any;
  onBack?: () => void;
  onNavigate?: (tab: PlatformTabId) => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
  onRefreshOverview?: () => Promise<void>;
}

const TICKET_LIMIT = 15;

/* ============================================================================
   SCREEN 4: OPERASIONAL PLATFORM
   ============================================================================ */
export function PlatformOperationsTab({
  token,
  role,
  tenants = [],
  overview,
  readiness,
  onBack,
  onNavigate,
  notify,
  onRefreshOverview,
}: TabProps) {
  const api = createPlatformApi(token);
  const [subTab, setSubTab] = useState<'monitor' | 'antrean' | 'proses' | 'log'>('monitor');
  const [queues, setQueues] = useState<any>(null);
  const [aiData, setAiData] = useState<any>(null);
  const [storage, setStorage] = useState<any>(null);
  const [flags, setFlags] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>(null);
  const [confirmMaint, setConfirmMaint] = useState(false);
  const [confirmDeleteAnnId, setConfirmDeleteAnnId] = useState<string | null>(null);
  const [overrideTenantByFlag, setOverrideTenantByFlag] = useState<Record<string, string>>({});

  const [newFlag, setNewFlag] = useState({ key: '', label: '', description: '' });
  const [newAnn, setNewAnn] = useState({ title: '', message: '', severity: 'INFO', targetRoles: 'ALL' });
  const [maintMessage, setMaintMessage] = useState('');

  const load = async () => {
    try {
      const [q, ai, st, fl, an, s] = await Promise.all([
        api('/saas/platform/queues'),
        api('/saas/platform/ai-usage'),
        api('/saas/platform/storage'),
        api('/saas/platform/feature-flags'),
        api('/saas/platform/announcements'),
        api('/saas/platform/settings'),
      ]);
      setQueues(q);
      setAiData(ai);
      setStorage(st);
      setFlags(fl || []);
      setAnnouncements(an || []);
      setSettings(s);
      setMaintMessage(s?.maintenanceMessage || '');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memuat operasional platform.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const queueAction = async (kind: 'email' | 'notification', id: string, action: 'retry' | 'dismiss') => {
    try {
      await api(`/saas/platform/queues/${kind}/${id}/${action}`, 'POST');
      notify(`Job ${kind} berhasil di-${action}.`);
      await load();
      await onRefreshOverview?.();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memproses antrean.', 'error');
    }
  };

  const toggleAiThrottle = async (tenantId: string, throttled: boolean) => {
    try {
      await api(`/saas/platform/tenants/${tenantId}`, 'PATCH', { aiThrottled: !throttled });
      notify(!throttled ? 'AI tenant dibatasi sementara.' : 'Pembatasan AI dicabut.');
      await load();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal mengubah throttle AI.', 'error');
    }
  };

  const toggleMaintenance = async (next: boolean) => {
    try {
      await api('/saas/platform/settings', 'PATCH', { maintenanceMode: next, maintenanceMessage: maintMessage });
      setConfirmMaint(false);
      notify(next ? 'Maintenance Mode DIAKTIFKAN.' : 'Maintenance Mode DINONAKTIFKAN.');
      await load();
      await onRefreshOverview?.();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal mengubah Maintenance Mode.', 'error');
    }
  };

  const ops = overview?.operations || {};
  const isMaintenance = Boolean(settings?.maintenanceMode ?? overview?.systemHealth?.maintenanceMode);

  const monitorCounters = [
    {
      label: 'Antrean Notifikasi',
      value: Number(ops.queuedNotifications ?? queues?.broadcastOutbox?.length ?? 0),
      icon: <Bell className="h-4 w-4 text-[#5B2ED6]" />,
      bg: 'bg-violet-50 dark:bg-violet-950/50',
      onClick: () => setSubTab('antrean'),
    },
    {
      label: 'Antrean Email',
      value: Number(ops.queuedEmail ?? queues?.emailJobs?.length ?? 0),
      icon: <Mail className="h-4 w-4 text-sky-600" />,
      bg: 'bg-sky-50 dark:bg-sky-950/50',
      onClick: () => setSubTab('antrean'),
    },
    {
      label: 'Checkout Tertunda',
      value: Number(ops.uncertainCheckout ?? queues?.uncertainCheckouts?.length ?? 0),
      icon: <CreditCard className="h-4 w-4 text-indigo-600" />,
      bg: 'bg-indigo-50 dark:bg-indigo-950/50',
      onClick: () => (onNavigate ? onNavigate('billing') : setSubTab('antrean')),
    },
    {
      label: 'Review Pembayaran',
      value: Number(ops.paymentReview ?? 0) + Number(queues?.reviewCanteenPayments?.length || 0) + Number(queues?.reviewMovePayments?.length || 0),
      icon: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
      bg: 'bg-emerald-50 dark:bg-emerald-950/50',
      onClick: () => setSubTab('antrean'),
    },
    {
      label: 'Tiket Terbuka',
      value: Number(ops.openTickets ?? 0),
      icon: <MessageSquare className="h-4 w-4 text-amber-600" />,
      bg: 'bg-amber-50 dark:bg-amber-950/50',
      onClick: () => (onNavigate ? onNavigate('support') : undefined),
    },
    {
      label: 'Insiden Aktif',
      value: Number(readiness?.moveFleet?.activeIncidents ?? 0),
      icon: <AlertTriangle className="h-4 w-4 text-rose-600" />,
      bg: 'bg-rose-50 dark:bg-rose-950/50',
      onClick: () => setSubTab('log'),
    },
  ];

  const serviceHealthRows = [
    {
      name: 'API & Aplikasi',
      detail: `${readiness?.httpSummary?.totalRequests || 0} request · ${readiness?.httpSummary?.errors5xx || 0} error 5xx`,
      ok: (readiness?.httpSummary?.errors5xx || 0) === 0 && !isMaintenance,
      status: isMaintenance ? 'Maintenance' : 'Normal',
      icon: <Server className="h-4 w-4 text-sky-600" />,
      onClick: () => setSubTab('log'),
    },
    {
      name: 'Database',
      detail: `Skema v${readiness?.schemaVersion || overview?.systemHealth?.schemaVersion || 14} · ${overview?.systemHealth?.profile || 'standard'}`,
      ok: true,
      status: 'Normal',
      icon: <Database className="h-4 w-4 text-indigo-600" />,
      onClick: () => setSubTab('log'),
    },
    {
      name: 'Penyimpanan (S3)',
      detail: storage ? `${formatBytes(storage.totals?.activeBytes || 0)} aktif (${storage.totals?.activeCount || 0} berkas)` : 'Memuat penyimpanan…',
      ok: true,
      status: 'Normal',
      icon: <HardDrive className="h-4 w-4 text-blue-600" />,
      onClick: () => setSubTab('log'),
    },
    {
      name: 'Layanan AI',
      detail: aiData ? `${aiData.totals?.totalRequests || 0} req · ${aiData.totals?.throttledTenants || 0} dibatasi` : 'Memuat AI…',
      ok: true,
      status: 'Normal',
      icon: <Sparkles className="h-4 w-4 text-[#5B2ED6]" />,
      onClick: () => setSubTab('log'),
    },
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
              Operasional Platform
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Monitoring layanan, antrean, feature flag, pengumuman, dan kesehatan sistem.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          aria-label="Muat ulang operasional"
          className={secondaryBtnCls + ' !min-h-[38px] !px-3 !text-xs'}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Muat Ulang</span>
        </button>
      </div>

      {/* 4-segment Sub-tabs matching Screen 4 */}
      <div className="grid grid-cols-4 gap-1 rounded-2xl border border-indigo-100/90 bg-white p-1 dark:border-slate-800 dark:bg-[#141C2B]">
        {(
          [
            { id: 'monitor', label: 'Monitor' },
            { id: 'antrean', label: 'Antrean' },
            { id: 'proses', label: 'Proses' },
            { id: 'log', label: 'Log' },
          ] as const
        ).map(t => (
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

      {/* ================= MONITOR SUB-TAB (Screen 4) ================= */}
      {subTab === 'monitor' && (
        <div className="space-y-4">
          {/* Status Banner + Maintenance Toggle */}
          <section
            className={`rounded-2xl border p-4 shadow-xs ${
              isMaintenance
                ? 'border-rose-200 bg-rose-50/80 dark:border-rose-900 dark:bg-rose-950/40'
                : 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-900 dark:bg-emerald-950/30'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ${
                    isMaintenance ? 'bg-rose-600' : 'bg-emerald-600'
                  }`}
                >
                  {isMaintenance ? <AlertTriangle className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {isMaintenance ? 'Maintenance Mode Aktif' : 'Sistem Berjalan Normal'}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {isMaintenance
                      ? 'Seluruh mutasi non-platform sedang ditahan (HTTP 503).'
                      : 'Semua layanan inti aktif dan stabil.'}
                  </p>
                </div>
              </div>

              {settings && canCap(role, 'ops.write') && (
                !confirmMaint ? (
                  <button
                    type="button"
                    onClick={() => setConfirmMaint(true)}
                    className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold text-white cursor-pointer ${
                      settings.maintenanceMode ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-rose-700 hover:bg-rose-800'
                    }`}
                  >
                    {settings.maintenanceMode ? 'Matikan Maintenance' : 'Aktifkan Maintenance'}
                  </button>
                ) : (
                  <span className="inline-flex flex-wrap items-center gap-1.5 rounded-xl bg-white/90 px-3 py-1.5 text-xs shadow-xs dark:bg-slate-900">
                    <span className="font-medium text-slate-700 dark:text-slate-200">Konfirmasi ubah mode?</span>
                    <button
                      type="button"
                      onClick={() => void toggleMaintenance(!settings.maintenanceMode)}
                      className="rounded-lg bg-rose-700 px-2.5 py-1 font-semibold text-white cursor-pointer"
                    >
                      Ya
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmMaint(false)}
                      className="rounded-lg border border-slate-300 px-2 py-1 dark:border-slate-700 cursor-pointer"
                    >
                      Batal
                    </button>
                  </span>
                )
              )}
            </div>

            {settings && canCap(role, 'ops.write') && (
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <input
                  value={maintMessage}
                  onChange={e => setMaintMessage(e.target.value)}
                  placeholder="Pesan pemeliharaan untuk tenant..."
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => void toggleMaintenance(Boolean(settings.maintenanceMode))}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 cursor-pointer"
                >
                  Simpan Pesan
                </button>
              </div>
            )}
          </section>

          {/* 2x3 Ops Counter Grid matching Screen 4 */}
          <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {monitorCounters.map(item => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className="flex items-center gap-3 rounded-2xl border border-indigo-100/90 bg-white p-3.5 text-left shadow-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#141C2B] cursor-pointer"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.bg}`}>
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <div className="text-lg font-bold text-slate-900 tabular-nums dark:text-white">
                    {item.value}
                  </div>
                  <div className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {item.label}
                  </div>
                </div>
              </button>
            ))}
          </section>

          {/* Kesehatan Layanan Card matching Screen 4 */}
          <section className={cardCls}>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Kesehatan Layanan</h3>
            <div className="mt-2.5 divide-y divide-indigo-50 dark:divide-slate-800/80">
              {serviceHealthRows.map(row => (
                <button
                  key={row.name}
                  type="button"
                  onClick={row.onClick}
                  className="flex w-full items-center justify-between gap-3 py-3 text-left transition hover:opacity-85 first:pt-1 last:pb-1 cursor-pointer"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50/70 dark:bg-slate-800">
                      {row.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                        {row.name}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {row.detail}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span
                      className={`text-xs font-bold ${
                        row.ok
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-rose-700 dark:text-rose-400'
                      }`}
                    >
                      {row.status}
                    </span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* ================= ANTREAN SUB-TAB (Queue & DLQ Inspector) ================= */}
      {subTab === 'antrean' && (
        <section className={cardCls}>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Inspektor Antrean & DLQ</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ulangi pengiriman gagal atau bersihkan antrean yang tidak relevan.
              </p>
            </div>
            <button type="button" onClick={() => void load()} className={secondaryBtnCls + ' !min-h-[36px] !px-3 !text-xs'}>
              <RefreshCw className="h-3.5 w-3.5" /> Muat
            </button>
          </div>
          {!queues ? (
            <p className="py-6 text-center text-xs text-slate-500">Memuat antrean…</p>
          ) : (
            <div className="mt-4 grid gap-3 text-xs lg:grid-cols-2">
              <div className="min-w-0 rounded-xl border border-indigo-100/80 p-3.5 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white">Email Jobs ({queues.emailJobs.length})</h4>
                <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto">
                  {queues.emailJobs.length === 0 ? (
                    <p className="text-slate-500">Antrean kosong.</p>
                  ) : (
                    queues.emailJobs.map((j: any) => (
                      <div key={j.id} className="flex min-w-0 items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-900/70">
                        <div className="min-w-0 flex-1 truncate">
                          <strong>{j.template}</strong> → {j.recipient} · {j.status} (#{j.attempts})
                        </div>
                        {canCap(role, 'ops.write') && ['FAILED', 'QUEUED'].includes(j.status) && (
                          <div className="flex shrink-0 gap-1">
                            <button type="button" onClick={() => void queueAction('email', j.id, 'retry')} className="rounded-lg border border-indigo-200 px-2 py-0.5 font-semibold text-[#5B2ED6] dark:border-slate-700 dark:text-violet-300 cursor-pointer">Retry</button>
                            <button type="button" onClick={() => void queueAction('email', j.id, 'dismiss')} className="rounded-lg border border-rose-200 px-2 py-0.5 font-semibold text-rose-700 dark:border-rose-900 dark:text-rose-300 cursor-pointer">Dismiss</button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="min-w-0 rounded-xl border border-indigo-100/80 p-3.5 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white">Gateway Notifikasi ({queues.broadcastOutbox.length})</h4>
                <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto">
                  {queues.broadcastOutbox.length === 0 ? (
                    <p className="text-slate-500">Antrean kosong.</p>
                  ) : (
                    queues.broadcastOutbox.map((b: any) => (
                      <div key={b.id} className="flex min-w-0 items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-900/70">
                        <div className="min-w-0 flex-1 truncate">
                          <strong>{b.channel}</strong> · {b.tenantName} · {b.status}
                        </div>
                        {canCap(role, 'ops.write') && ['FAILED', 'QUEUED'].includes(b.status) && (
                          <div className="flex shrink-0 gap-1">
                            <button type="button" onClick={() => void queueAction('notification', b.id, 'retry')} className="rounded-lg border border-indigo-200 px-2 py-0.5 font-semibold text-[#5B2ED6] dark:border-slate-700 dark:text-violet-300 cursor-pointer">Retry</button>
                            <button type="button" onClick={() => void queueAction('notification', b.id, 'dismiss')} className="rounded-lg border border-rose-200 px-2 py-0.5 font-semibold text-rose-700 dark:border-rose-900 dark:text-rose-300 cursor-pointer">Dismiss</button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="min-w-0 rounded-xl border border-indigo-100/80 p-3.5 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white">Checkout Menggantung ({queues.uncertainCheckouts.length})</h4>
                {queues.uncertainCheckouts.length === 0 ? (
                  <p className="mt-2 text-slate-500">Tidak ada checkout menggantung.</p>
                ) : (
                  <div className="mt-2 space-y-1.5">
                    {queues.uncertainCheckouts.map((c: any) => (
                      <div key={c.id} className="break-words rounded-lg bg-amber-50 p-2 dark:bg-amber-950/30">
                        {c.tenantName} · {c.plan} · <span className="font-mono">{c.id}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="min-w-0 rounded-xl border border-indigo-100/80 p-3.5 dark:border-slate-800">
                <h4 className="font-bold text-slate-900 dark:text-white">
                  Review Pembayaran Kantin & Move ({queues.reviewCanteenPayments.length + queues.reviewMovePayments.length})
                </h4>
                {queues.reviewCanteenPayments.length + queues.reviewMovePayments.length === 0 ? (
                  <p className="mt-2 text-slate-500">Tidak ada pembayaran menunggu review.</p>
                ) : (
                  <div className="mt-2 space-y-1.5">
                    {queues.reviewCanteenPayments.map((p: any) => (
                      <div key={p.id} className="break-words rounded-lg bg-amber-50 p-2 dark:bg-amber-950/30">
                        Kantin: {p.tenantName} · Rp {Number(p.amount).toLocaleString('id-ID')}
                      </div>
                    ))}
                    {queues.reviewMovePayments.map((p: any) => (
                      <div key={p.id} className="break-words rounded-lg bg-amber-50 p-2 dark:bg-amber-950/30">
                        Move: {p.tenantName} · {p.period} · Rp {Number(p.amount).toLocaleString('id-ID')}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ================= PROSES SUB-TAB (Announcements & Feature Flags) ================= */}
      {subTab === 'proses' && (
        <div className="space-y-4">
          {/* Global Announcements */}
          <section className={cardCls}>
            <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-white">
              <Megaphone className="h-4 w-4 shrink-0 text-[#5B2ED6]" />
              Pengumuman Global Tenant ({announcements.length})
            </h3>
            {canCap(role, 'ops.write') && (
              <form
                onSubmit={async e => {
                  e.preventDefault();
                  try {
                    await api('/saas/platform/announcements', 'POST', {
                      title: newAnn.title.trim(),
                      message: newAnn.message.trim(),
                      severity: newAnn.severity,
                      targetRoles: newAnn.targetRoles.split(',').map(s => s.trim()).filter(Boolean),
                      isActive: true,
                    });
                    setNewAnn({ title: '', message: '', severity: 'INFO', targetRoles: 'ALL' });
                    notify('Pengumuman global diterbitkan.');
                    await load();
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Gagal menerbitkan pengumuman.', 'error');
                  }
                }}
                className="mt-3 grid gap-2.5 text-xs sm:grid-cols-4"
              >
                <input required placeholder="Judul banner pengumuman" value={newAnn.title} onChange={e => setNewAnn({ ...newAnn, title: e.target.value })} className={fieldCls + ' !mt-0 !py-2 sm:col-span-2'} />
                <select value={newAnn.severity} onChange={e => setNewAnn({ ...newAnn, severity: e.target.value })} className={fieldCls + ' !mt-0 !py-2'}>
                  <option value="INFO">INFO</option>
                  <option value="WARNING">WARNING</option>
                  <option value="MAINTENANCE">MAINTENANCE</option>
                </select>
                <input placeholder="Target (ALL / YAYASAN_ADMIN)" value={newAnn.targetRoles} onChange={e => setNewAnn({ ...newAnn, targetRoles: e.target.value })} className={fieldCls + ' !mt-0 !py-2'} />
                <input required placeholder="Isi pesan pengumuman..." value={newAnn.message} onChange={e => setNewAnn({ ...newAnn, message: e.target.value })} className={fieldCls + ' !mt-0 !py-2 sm:col-span-3'} />
                <button type="submit" className={primaryBtnCls + ' !min-h-[38px] !text-xs'}>Terbitkan</button>
              </form>
            )}

            <div className="mt-3 space-y-2 text-xs">
              {announcements.length === 0 ? (
                <p className="text-slate-500">Belum ada pengumuman global.</p>
              ) : (
                announcements.map(ann => (
                  <div key={ann.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
                    <div className="min-w-0 break-words">
                      <strong className="text-slate-900 dark:text-white">[{ann.severity}] {ann.title}</strong> — {ann.message}
                    </div>
                    {canCap(role, 'ops.write') && (
                      <div className="flex shrink-0 gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await api(`/saas/platform/announcements/${ann.id}`, 'PATCH', { isActive: !ann.isActive });
                            await load();
                          }}
                          className="rounded-lg border border-indigo-100 bg-white px-2.5 py-1 font-medium dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                        >
                          {ann.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                        </button>
                        {confirmDeleteAnnId === ann.id ? (
                          <span className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await api(`/saas/platform/announcements/${ann.id}`, 'DELETE');
                                setConfirmDeleteAnnId(null);
                                notify('Pengumuman dihapus.');
                                await load();
                              }}
                              className="rounded-lg bg-rose-700 px-2.5 py-1 font-semibold text-white cursor-pointer"
                            >
                              Ya
                            </button>
                            <button type="button" onClick={() => setConfirmDeleteAnnId(null)} className="rounded-lg border px-2 py-1 cursor-pointer">Batal</button>
                          </span>
                        ) : (
                          <button type="button" onClick={() => setConfirmDeleteAnnId(ann.id)} className="rounded-lg border border-rose-200 px-2.5 py-1 font-semibold text-rose-700 dark:border-rose-900 dark:text-rose-300 cursor-pointer">
                            Hapus
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>

          {/* Feature Flags Registry */}
          <section className={cardCls}>
            <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-white">
              <Flag className="h-4 w-4 shrink-0 text-[#5B2ED6]" />
              Feature Flags Registry ({flags.length})
            </h3>
            {canCap(role, 'ops.write') && (
              <form
                onSubmit={async e => {
                  e.preventDefault();
                  try {
                    await api('/saas/platform/feature-flags', 'POST', { ...newFlag, enabled: false });
                    setNewFlag({ key: '', label: '', description: '' });
                    notify('Feature flag berhasil ditambahkan.');
                    await load();
                  } catch (err) {
                    notify(err instanceof Error ? err.message : 'Gagal membuat feature flag.', 'error');
                  }
                }}
                className="mt-3 grid gap-2 text-xs sm:grid-cols-4"
              >
                <input required placeholder="key_fitur_baru" value={newFlag.key} onChange={e => setNewFlag({ ...newFlag, key: e.target.value })} className={fieldCls + ' !mt-0 !py-2 font-mono'} />
                <input required placeholder="Label fitur" value={newFlag.label} onChange={e => setNewFlag({ ...newFlag, label: e.target.value })} className={fieldCls + ' !mt-0 !py-2'} />
                <input placeholder="Deskripsi singkat" value={newFlag.description} onChange={e => setNewFlag({ ...newFlag, description: e.target.value })} className={fieldCls + ' !mt-0 !py-2'} />
                <button type="submit" className={primaryBtnCls + ' !min-h-[38px] !text-xs'}>Tambah Flag</button>
              </form>
            )}
            <div className="mt-3 grid gap-2.5 text-xs sm:grid-cols-2">
              {flags.map(f => {
                const overrides = Object.entries(f.tenantOverrides || {}) as Array<[string, boolean]>;
                const selectedTid = overrideTenantByFlag[f.key] || tenants[0]?.id || '';
                const tenantLabel = (tid: string) => tenants.find(t => t.id === tid)?.name || tid;
                return (
                  <div key={f.key} className="min-w-0 space-y-2 rounded-xl border border-indigo-100/80 p-3 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 break-words">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {f.label} <span className="font-mono text-[10px] font-normal text-slate-500">({f.key})</span>
                        </div>
                        <div className="text-[11px] text-slate-500">{f.description}</div>
                      </div>
                      {canCap(role, 'ops.write') && (
                        <button
                          type="button"
                          onClick={async () => {
                            await api(`/saas/platform/feature-flags/${f.key}`, 'PATCH', { enabled: !f.enabled });
                            notify(`${f.label} ${!f.enabled ? 'diaktifkan' : 'dinonaktifkan'}.`);
                            await load();
                          }}
                          className={`shrink-0 rounded-xl px-3 py-1 text-[11px] font-bold cursor-pointer ${
                            f.enabled
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {f.enabled ? 'ON' : 'OFF'}
                        </button>
                      )}
                    </div>
                    {overrides.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {overrides.map(([tid, enabled]) => (
                          <span key={tid} className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200">
                            {tenantLabel(tid)}: <strong>{enabled ? 'ON' : 'OFF'}</strong>
                            {canCap(role, 'ops.write') && (
                              <button
                                type="button"
                                aria-label={`Hapus override ${tenantLabel(tid)}`}
                                onClick={async () => {
                                  await api(`/saas/platform/feature-flags/${f.key}`, 'PATCH', { tenantOverride: { tenantId: tid, enabled: null } });
                                  notify('Override tenant dihapus.');
                                  await load();
                                }}
                                className="ml-0.5 hover:text-rose-700 cursor-pointer"
                              >
                                ×
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                    {canCap(role, 'ops.write') && tenants.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <select
                          value={selectedTid}
                          onChange={e => setOverrideTenantByFlag(prev => ({ ...prev, [f.key]: e.target.value }))}
                          className="min-w-0 flex-1 rounded-lg border border-indigo-100 px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                        >
                          {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                        </select>
                        <button
                          type="button"
                          onClick={async () => {
                            await api(`/saas/platform/feature-flags/${f.key}`, 'PATCH', { tenantOverride: { tenantId: selectedTid, enabled: true } });
                            notify('Override ON disimpan.');
                            await load();
                          }}
                          className="shrink-0 rounded-lg border border-emerald-300 px-2 py-1 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800 dark:text-emerald-300 cursor-pointer"
                        >
                          Set ON
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api(`/saas/platform/feature-flags/${f.key}`, 'PATCH', { tenantOverride: { tenantId: selectedTid, enabled: false } });
                            notify('Override OFF disimpan.');
                            await load();
                          }}
                          className="shrink-0 rounded-lg border border-rose-200 px-2 py-1 text-[10px] font-semibold text-rose-700 dark:border-rose-900 dark:text-rose-300 cursor-pointer"
                        >
                          Set OFF
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* ================= LOG SUB-TAB (AI Rollup, Storage Rollup, Readiness) ================= */}
      {subTab === 'log' && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <section className={cardCls}>
              <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-white">
                <Sparkles className="h-4 w-4 shrink-0 text-[#5B2ED6]" />
                Tata Kelola AI Global ({aiData?.month || '-'})
              </h3>
              {aiData && (
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  Total: <strong>{aiData.totals.totalRequests}</strong> req ·{' '}
                  <strong>{aiData.totals.totalTokens.toLocaleString('id-ID')}</strong> token · Dibatasi:{' '}
                  <strong>{aiData.totals.throttledTenants}</strong>
                </p>
              )}
              <div className="mt-3 max-h-60 space-y-1.5 overflow-y-auto text-xs">
                {(aiData?.byTenant || []).map((t: any) => (
                  <div key={t.tenantId} className="flex min-w-0 items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                    <div className="min-w-0 flex-1 truncate tabular-nums">
                      <strong className="text-slate-900 dark:text-white">{t.tenantName}</strong> · {t.requests}/{t.limit} req ({t.utilizationPct}%)
                    </div>
                    {canCap(role, 'tenants.write') && (
                      <button
                        type="button"
                        onClick={() => void toggleAiThrottle(t.tenantId, t.throttled)}
                        className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                          t.throttled
                            ? 'bg-amber-600 text-white'
                            : 'border border-amber-400 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {t.throttled ? 'Buka' : 'Throttle'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            <section className={cardCls}>
              <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-white">
                <HardDrive className="h-4 w-4 shrink-0 text-[#5B2ED6]" />
                Penyimpanan Media Global
              </h3>
              {storage && (
                <p className="mt-1 text-xs text-slate-500 tabular-nums">
                  Aktif: <strong>{formatBytes(storage.totals.activeBytes)}</strong> ({storage.totals.activeCount}) · Terhapus:{' '}
                  <strong>{formatBytes(storage.totals.deletedBytes)}</strong> ({storage.totals.deletedCount})
                </p>
              )}
              <div className="mt-3 max-h-60 space-y-1.5 overflow-y-auto text-xs">
                {(storage?.byTenant || []).map((t: any) => (
                  <div key={t.tenantId} className="flex min-w-0 items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                    <span className="min-w-0 flex-1 truncate font-semibold text-slate-900 dark:text-white">{t.tenantName}</span>
                    <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                      {formatBytes(t.activeBytes)} ({t.activeCount} file)
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {readiness && (
            <section className={cardCls}>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Daftar Kesiapan Sistem & Worker Heartbeat
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Worker terakhir:{' '}
                {readiness.workerLastTickAt
                  ? `${readiness.workerLastTickAt.slice(0, 19).replace('T', ' ')} (${readiness.workerLastStatus})`
                  : 'Belum tercatat'}
              </p>
              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                {(readiness.checks || []).map((c: any) => (
                  <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-900/70">
                    <span className="truncate">{c.label}</span>
                    <span className={`shrink-0 font-bold ${c.ok ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                      {c.ok ? 'OK' : c.severity}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   SCREEN 6: KEAMANAN & AUDIT
   ============================================================================ */
type SecuritySectionId = 'mfa' | 'rbac' | 'audit' | 'accounts' | 'privacy' | 'global';

export function PlatformSecurityAuditTab({ token, role, tenants = [], onBack, notify }: TabProps) {
  const api = createPlatformApi(token);
  const [activeSection, setActiveSection] = useState<SecuritySectionId>('mfa');
  const [users, setUsers] = useState<any[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [sessions, setSessions] = useState<any[]>([]);
  const [team, setTeam] = useState<any>({ members: [], availableRoles: [] });
  const [audits, setAudits] = useState<any[]>([]);
  const [auditQuery, setAuditQuery] = useState('');
  const [auditAction, setAuditAction] = useState('');
  const [auditTenantId, setAuditTenantId] = useState('');
  const [auditResource, setAuditResource] = useState('');
  const [auditFrom, setAuditFrom] = useState('');
  const [auditTo, setAuditTo] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const [auditTotalPages, setAuditTotalPages] = useState(1);
  const [privacy, setPrivacy] = useState<any[]>([]);
  const [policy, setPolicy] = useState({ requireMfaForAdmins: false, sessionTtlHours: '12', opsAlertWebhookUrl: '' });
  const [teamForm, setTeamForm] = useState({ name: '', email: '', password: '', role: 'PLATFORM_SUPPORT' });
  const [confirmDeactivateUserId, setConfirmDeactivateUserId] = useState<string | null>(null);
  const [confirmRevokeSessionHash, setConfirmRevokeSessionHash] = useState<string | null>(null);

  // MFA self-service state
  const [mfaStatus, setMfaStatus] = useState<{ enabled: boolean; recoveryRemaining: number } | null>(null);
  const [mfaPassword, setMfaPassword] = useState('');
  const [mfaSecret, setMfaSecret] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [recovery, setRecovery] = useState<string[]>([]);
  const [showDisableMfa, setShowDisableMfa] = useState(false);
  const [disableMfaForm, setDisableMfaForm] = useState({ password: '', code: '' });

  const auditParams = (pageOverride = auditPage) => {
    const sp = new URLSearchParams({ limit: '50', page: String(pageOverride) });
    if (auditQuery.trim()) sp.set('q', auditQuery.trim());
    if (auditAction.trim()) sp.set('action', auditAction.trim());
    if (auditTenantId) sp.set('tenantId', auditTenantId);
    if (auditResource.trim()) sp.set('resource', auditResource.trim());
    if (auditFrom) sp.set('from', auditFrom);
    if (auditTo) sp.set('to', auditTo);
    return sp.toString();
  };

  const load = async (pageOverride = auditPage) => {
    try {
      const [u, s, t, a, p, st, mfa] = await Promise.all([
        canCap(role, 'security.read') ? api(`/saas/platform/users?limit=30&q=${encodeURIComponent(userSearch)}`) : Promise.resolve({ items: [] }),
        canCap(role, 'security.read') ? api('/saas/platform/sessions') : Promise.resolve([]),
        canCap(role, 'security.read') ? api('/saas/platform/team') : Promise.resolve({ members: [], availableRoles: [] }),
        canCap(role, 'security.read') ? api(`/saas/platform/audit-logs?${auditParams(pageOverride)}`) : Promise.resolve({ items: [], totalPages: 1 }),
        canCap(role, 'security.read') ? api('/saas/platform/privacy') : Promise.resolve([]),
        api('/saas/platform/settings').catch(() => null),
        api('/auth/mfa/status').catch(() => null),
      ]);
      setUsers(u?.items || []);
      setSessions(s || []);
      setTeam(t || { members: [], availableRoles: [] });
      setAudits(a?.items || []);
      setAuditTotalPages(a?.totalPages || 1);
      setPrivacy(p || []);
      if (mfa) {
        setMfaStatus({ enabled: Boolean(mfa.enabled), recoveryRemaining: Number(mfa.recoveryRemaining || 0) });
      }
      if (st) {
        setPolicy({
          requireMfaForAdmins: Boolean(st.requireMfaForAdmins),
          sessionTtlHours: String(st.sessionTtlHours || 12),
          opsAlertWebhookUrl: st.opsAlertWebhookUrl || '',
        });
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memuat data keamanan.', 'error');
    }
  };

  useEffect(() => {
    void load(1);
  }, []);

  const exportAuditCsv = async () => {
    try {
      const res = await fetch(`/api/v1/saas/platform/audit-logs?format=csv&${auditParams(1)}`, {
        headers: { Authorization: 'Bearer ' + token },
      });
      if (!res.ok) throw new Error('Gagal mengekspor CSV.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'edumora-platform-audit.csv';
      a.click();
      URL.revokeObjectURL(url);
      notify('Log audit CSV berhasil diunduh.');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal ekspor CSV.', 'error');
    }
  };

  // Real computed security posture (5 segments)
  const securityScore = useMemo(() => {
    let score = 2; // Baseline RBAC + audit trail active
    if (mfaStatus?.enabled) score += 1;
    if (policy.requireMfaForAdmins) score += 1;
    if (Number(policy.sessionTtlHours || 24) <= 24) score += 1;
    return Math.min(5, score);
  }, [mfaStatus, policy]);

  const securityLabel = securityScore >= 4 ? 'Tinggi' : securityScore === 3 ? 'Sedang' : 'Perlu Penguatan';

  const menuCards: Array<{
    id: SecuritySectionId;
    title: string;
    desc: string;
    rightMeta?: string;
    icon: React.ReactNode;
    iconBg: string;
  }> = [
    {
      id: 'mfa',
      title: 'Autentikasi Dua Faktor (MFA)',
      desc: 'Kelola TOTP dan kode pemulihan akun platform Anda',
      rightMeta: mfaStatus?.enabled ? 'Aktif' : 'Nonaktif',
      icon: <KeyRound className="h-4 w-4 text-[#5B2ED6]" />,
      iconBg: 'bg-violet-50 dark:bg-violet-950/50',
    },
    {
      id: 'rbac',
      title: 'Kebijakan Akses (RBAC)',
      desc: `Atur peran & hak akses tim platform (${team.members.length} staf)`,
      icon: <UserCheck className="h-4 w-4 text-indigo-600" />,
      iconBg: 'bg-indigo-50 dark:bg-indigo-950/50',
    },
    {
      id: 'audit',
      title: 'Audit Aktivitas',
      desc: `Riwayat login & perubahan lintas tenant (${audits.length} log)`,
      icon: <FileSearch className="h-4 w-4 text-rose-600" />,
      iconBg: 'bg-rose-50 dark:bg-rose-950/50',
    },
    {
      id: 'accounts',
      title: 'Keamanan Akun & Sesi',
      desc: `${users.length} pengguna · ${sessions.length} sesi aktif`,
      icon: <Lock className="h-4 w-4 text-emerald-600" />,
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      id: 'privacy',
      title: 'Perlindungan Data (UU PDP)',
      desc: `Pengawasan permintaan privasi (${privacy.length} tiket)`,
      icon: <ShieldCheck className="h-4 w-4 text-sky-600" />,
      iconBg: 'bg-sky-50 dark:bg-sky-950/50',
    },
    {
      id: 'global',
      title: 'Pengaturan Keamanan Global',
      desc: `Masa sesi ${policy.sessionTtlHours} jam · alert webhook`,
      icon: <Sliders className="h-4 w-4 text-amber-600" />,
      iconBg: 'bg-amber-50 dark:bg-amber-950/50',
    },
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
              Keamanan & Audit
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Jaga keamanan platform, akses pengguna, kepatuhan UU PDP, dan riwayat aktivitas.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load(auditPage)}
          aria-label="Muat ulang keamanan"
          className={secondaryBtnCls + ' !min-h-[38px] !px-3 !text-xs'}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Muat Ulang</span>
        </button>
      </div>

      {/* Tingkat Keamanan Hero Card matching Screen 6 */}
      <section className={cardCls}>
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6D3BE8] to-[#5224CC] text-white shadow-sm">
            <Shield className="h-7 w-7" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Tingkat Keamanan</div>
            <div className="text-xl font-bold text-slate-900 dark:text-white">{securityLabel}</div>
            <div className="mt-2 grid max-w-xs grid-cols-5 gap-1.5" aria-label={`Skor keamanan ${securityScore} dari 5`}>
              {[1, 2, 3, 4, 5].map(step => (
                <div
                  key={step}
                  className={`h-2 rounded-full ${
                    step <= securityScore
                      ? 'bg-emerald-500'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 6-Item Security Navigation Cards matching Screen 6 */}
      <section className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {menuCards.map(item => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                active
                  ? 'border-[#5B2ED6] bg-indigo-50/70 shadow-xs dark:border-violet-500 dark:bg-indigo-950/40'
                  : 'border-indigo-100/90 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-[#141C2B]'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}>
                  {item.icon}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </div>
                  <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {item.desc}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                {item.rightMeta && (
                  <span
                    className={`text-[11px] font-bold ${
                      item.rightMeta === 'Aktif'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {item.rightMeta}
                  </span>
                )}
                <ChevronRight className="h-4 w-4 text-slate-400" />
              </div>
            </button>
          );
        })}
      </section>

      {/* ================= ACTIVE SECURITY WORKSPACE ================= */}
      {activeSection === 'mfa' && (
        <section className={cardCls + ' max-w-2xl'}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-white">
              <KeyRound className="h-4 w-4 shrink-0 text-[#5B2ED6]" />
              MFA Akun Platform Anda
            </h3>
            {mfaStatus && (
              <span
                className={`text-xs font-bold ${
                  mfaStatus.enabled
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {mfaStatus.enabled ? `MFA Aktif (${mfaStatus.recoveryRemaining} kode pemulihan)` : 'MFA Nonaktif'}
              </span>
            )}
          </div>
          {!mfaStatus?.enabled ? (
            <div className="mt-3 space-y-3 text-xs">
              <div className="flex flex-wrap gap-2">
                <input
                  type="password"
                  placeholder="Konfirmasi kata sandi akun Anda"
                  value={mfaPassword}
                  onChange={e => setMfaPassword(e.target.value)}
                  className={fieldCls + ' !mt-0 !py-2 min-w-0 flex-1'}
                />
                <button
                  type="button"
                  onClick={async () => {
                    if (!mfaPassword) {
                      notify('Masukkan kata sandi akun Anda untuk menyiapkan MFA.', 'error');
                      return;
                    }
                    try {
                      const r = await api('/auth/mfa/setup', 'POST', { password: mfaPassword });
                      setMfaSecret(r.secret);
                      setMfaPassword('');
                      notify('Secret MFA dibuat. Masukkan kode 6 digit dari aplikasi autentikator.');
                    } catch (e) {
                      notify(e instanceof Error ? e.message : 'Gagal setup MFA.', 'error');
                    }
                  }}
                  className={primaryBtnCls + ' !min-h-[38px] !text-xs'}
                >
                  Siapkan MFA
                </button>
              </div>
              {mfaSecret && (
                <div className="space-y-2 rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 dark:border-indigo-900 dark:bg-indigo-950/30">
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">Secret TOTP (masukkan ke Google Authenticator / Authy):</p>
                  <p className="break-all rounded-lg bg-white p-2 font-mono dark:bg-slate-950">{mfaSecret}</p>
                  <div className="flex flex-wrap gap-2">
                    <input
                      placeholder="Kode 6 digit"
                      value={mfaCode}
                      onChange={e => setMfaCode(e.target.value)}
                      className={fieldCls + ' !mt-0 !py-1.5 min-w-0 flex-1 font-mono'}
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const r = await api('/auth/mfa/enable', 'POST', { code: mfaCode.trim() });
                          setRecovery(r.recoveryCodes || []);
                          setMfaSecret('');
                          setMfaCode('');
                          notify('MFA berhasil diaktifkan.');
                          await load(auditPage);
                        } catch (e) {
                          notify(e instanceof Error ? e.message : 'Kode tidak valid.', 'error');
                        }
                      }}
                      className={primaryBtnCls + ' !min-h-[36px] !text-xs'}
                    >
                      Aktifkan
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="mt-3 space-y-2.5 text-xs">
              <p className="text-slate-600 dark:text-slate-400">Autentikasi dua faktor aktif pada akun platform Anda.</p>
              {!showDisableMfa ? (
                <button
                  type="button"
                  onClick={() => setShowDisableMfa(true)}
                  className="rounded-xl border border-rose-200 px-3.5 py-2 font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 cursor-pointer"
                >
                  Nonaktifkan MFA
                </button>
              ) : (
                <div className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-2 dark:bg-slate-900">
                  <input
                    type="password"
                    placeholder="Kata sandi akun"
                    value={disableMfaForm.password}
                    onChange={e => setDisableMfaForm({ ...disableMfaForm, password: e.target.value })}
                    className={fieldCls + ' !mt-0 !py-1.5'}
                  />
                  <input
                    placeholder="Kode TOTP / pemulihan"
                    value={disableMfaForm.code}
                    onChange={e => setDisableMfaForm({ ...disableMfaForm, code: e.target.value })}
                    className={fieldCls + ' !mt-0 !py-1.5 font-mono'}
                  />
                  <div className="flex gap-2 sm:col-span-2">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await api('/auth/mfa/disable', 'POST', {
                            password: disableMfaForm.password,
                            code: disableMfaForm.code.trim(),
                          });
                          setShowDisableMfa(false);
                          setDisableMfaForm({ password: '', code: '' });
                          notify('MFA berhasil dinonaktifkan.');
                          await load(auditPage);
                        } catch (e) {
                          notify(e instanceof Error ? e.message : 'Gagal menonaktifkan MFA.', 'error');
                        }
                      }}
                      className="rounded-xl bg-rose-700 px-3 py-1.5 font-semibold text-white cursor-pointer"
                    >
                      Konfirmasi Nonaktifkan
                    </button>
                    <button type="button" onClick={() => setShowDisableMfa(false)} className="rounded-xl border px-3 py-1.5 dark:border-slate-700 cursor-pointer">
                      Batal
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
          {recovery.length > 0 && (
            <div className="mt-3 rounded-xl bg-amber-50 p-3 text-xs dark:bg-amber-950/30">
              <p className="font-bold">Simpan kode pemulihan:</p>
              <p className="mt-1 break-words font-mono">{recovery.join('  ')}</p>
            </div>
          )}
        </section>
      )}

      {activeSection === 'rbac' && canCap(role, 'security.read') && (
        <section className={cardCls}>
          <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-white">
            <Users className="h-4 w-4 shrink-0 text-[#5B2ED6]" />
            Tim Internal Platform ({team.members.length})
          </h3>
          {canCap(role, 'team.write') && (
            <form
              onSubmit={async e => {
                e.preventDefault();
                try {
                  await api('/saas/platform/team', 'POST', { ...teamForm, password: teamForm.password || undefined });
                  setTeamForm({ name: '', email: '', password: '', role: 'PLATFORM_SUPPORT' });
                  notify('Anggota tim platform berhasil ditambahkan/diperbarui.');
                  await load(auditPage);
                } catch (err) {
                  notify(err instanceof Error ? err.message : 'Gagal menambah anggota tim.', 'error');
                }
              }}
              className="mt-3 grid gap-2 text-xs sm:grid-cols-5"
            >
              <input required placeholder="Nama" value={teamForm.name} onChange={e => setTeamForm({ ...teamForm, name: e.target.value })} className={fieldCls + ' !mt-0 !py-2'} />
              <input required type="email" placeholder="Email" value={teamForm.email} onChange={e => setTeamForm({ ...teamForm, email: e.target.value })} className={fieldCls + ' !mt-0 !py-2'} />
              <input type="password" placeholder="Password (min 12)" value={teamForm.password} onChange={e => setTeamForm({ ...teamForm, password: e.target.value })} className={fieldCls + ' !mt-0 !py-2'} />
              <select value={teamForm.role} onChange={e => setTeamForm({ ...teamForm, role: e.target.value })} className={fieldCls + ' !mt-0 !py-2'}>
                {team.availableRoles.map((r: any) => <option key={r.role} value={r.role}>{r.label}</option>)}
              </select>
              <button type="submit" className={primaryBtnCls + ' !min-h-[38px] !text-xs'}>Simpan Staf</button>
            </form>
          )}
          <div className="mt-3 space-y-2 text-xs">
            {team.members.map((m: any) => (
              <div key={m.membershipId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
                <div className="min-w-0 break-words">
                  <strong className="text-slate-900 dark:text-white">{m.name}</strong> ({m.email}) ·{' '}
                  <span className="font-mono text-[11px] text-[#5B2ED6] dark:text-violet-300">{m.role}</span> · MFA: {m.mfaEnabled ? 'Aktif' : 'Belum'}
                </div>
                {canCap(role, 'team.write') && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label={`Ubah peran ${m.name}`}
                      value={m.role}
                      onChange={async e => {
                        try {
                          await api(`/saas/platform/team/${m.membershipId}`, 'PATCH', { role: e.target.value });
                          notify(`Peran ${m.name} diperbarui.`);
                          await load(auditPage);
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Gagal mengubah peran.', 'error');
                        }
                      }}
                      className="rounded-lg border border-indigo-100 bg-white px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                    >
                      {team.availableRoles.map((r: any) => <option key={r.role} value={r.role}>{r.label}</option>)}
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await api(`/saas/platform/team/${m.membershipId}`, 'PATCH', { status: m.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE' });
                          await load(auditPage);
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Gagal mengubah status.', 'error');
                        }
                      }}
                      className="rounded-lg border border-indigo-100 bg-white px-2.5 py-1 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                    >
                      {m.status === 'ACTIVE' ? 'Cabut' : 'Aktifkan'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {activeSection === 'audit' && canCap(role, 'security.read') && (
        <section className={cardCls}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Penjelajah Audit Log Global ({audits.length})
            </h3>
            <button type="button" onClick={() => void exportAuditCsv()} className={primaryBtnCls + ' !min-h-[36px] !px-3 !text-xs'}>
              <Download className="h-3.5 w-3.5" /> Ekspor CSV
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-6">
            <select value={auditTenantId} onChange={e => setAuditTenantId(e.target.value)} className={fieldCls + ' !mt-0 !py-1.5'}>
              <option value="">Semua Tenant</option>
              <option value="platform">Platform</option>
              {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <input value={auditQuery} onChange={e => setAuditQuery(e.target.value)} placeholder="Cari kata kunci..." className={fieldCls + ' !mt-0 !py-1.5'} />
            <input value={auditAction} onChange={e => setAuditAction(e.target.value)} placeholder="Aksi (cth: TENANT)" className={fieldCls + ' !mt-0 !py-1.5'} />
            <input value={auditResource} onChange={e => setAuditResource(e.target.value)} placeholder="Resource..." className={fieldCls + ' !mt-0 !py-1.5'} />
            <input type="date" value={auditFrom} onChange={e => setAuditFrom(e.target.value)} aria-label="Dari tanggal" className={fieldCls + ' !mt-0 !py-1.5'} />
            <div className="flex min-w-0 gap-1.5">
              <input type="date" value={auditTo} onChange={e => setAuditTo(e.target.value)} aria-label="Sampai tanggal" className={fieldCls + ' !mt-0 !py-1.5 flex-1'} />
              <button
                type="button"
                onClick={() => {
                  setAuditPage(1);
                  void load(1);
                }}
                className="shrink-0 rounded-xl bg-[#5B2ED6] px-3 py-1.5 font-semibold text-white cursor-pointer"
              >
                Filter
              </button>
            </div>
          </div>
          <div className="mt-3 max-h-80 space-y-1.5 overflow-y-auto text-xs">
            {audits.length === 0 ? (
              <p className="py-6 text-center text-slate-500">Tidak ada log audit sesuai filter.</p>
            ) : (
              audits.map(l => (
                <div key={l.id} className="break-words rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-900/70">
                  <span className="font-mono text-[10px] text-slate-500 tabular-nums">{l.createdAt.slice(0, 19).replace('T', ' ')}</span> ·{' '}
                  <strong className="text-slate-900 dark:text-white">{l.action}</strong> · {l.tenantName} · {l.userName} ·{' '}
                  <span className="text-slate-500">{l.resource}:{l.resourceId}</span>
                </div>
              ))
            )}
          </div>
          {auditTotalPages > 1 && (
            <div className="mt-3 flex items-center justify-end gap-2 text-xs">
              <button type="button" disabled={auditPage <= 1} onClick={() => { const p = auditPage - 1; setAuditPage(p); void load(p); }} className="rounded-lg border px-2.5 py-1 disabled:opacity-40 dark:border-slate-700 cursor-pointer">Sebelumnya</button>
              <span className="font-mono text-[11px] tabular-nums">Hal {auditPage} / {auditTotalPages}</span>
              <button type="button" disabled={auditPage >= auditTotalPages} onClick={() => { const p = auditPage + 1; setAuditPage(p); void load(p); }} className="rounded-lg border px-2.5 py-1 disabled:opacity-40 dark:border-slate-700 cursor-pointer">Berikutnya</button>
            </div>
          )}
        </section>
      )}

      {activeSection === 'accounts' && canCap(role, 'security.read') && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className={cardCls}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Direktori Pengguna Global ({users.length})
              </h3>
              <div className="flex w-full gap-1.5 text-xs sm:w-auto">
                <input value={userSearch} onChange={e => setUserSearch(e.target.value)} placeholder="Cari email/nama..." className={fieldCls + ' !mt-0 !py-1.5 flex-1'} />
                <button type="button" onClick={() => void load(auditPage)} className={secondaryBtnCls + ' !min-h-[34px] !px-3 !text-xs'}>Cari</button>
              </div>
            </div>
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto text-xs">
              {users.map(u => (
                <div key={u.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                  <div className="min-w-0 flex-1 truncate">
                    <strong className="text-slate-900 dark:text-white">{u.name}</strong> ({u.email}) · {u.activeSessionCount} sesi · {u.isActive ? 'Aktif' : 'Nonaktif'}
                  </div>
                  {canCap(role, 'security.write') && (
                    <div className="flex shrink-0 gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/saas/platform/users/${u.id}/revoke-sessions`, 'POST');
                          notify('Semua sesi user dicabut.');
                          await load(auditPage);
                        }}
                        className="rounded-lg border border-indigo-100 bg-white px-2 py-1 font-medium dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                      >
                        Kick Sesi
                      </button>
                      {u.isActive ? (
                        confirmDeactivateUserId === u.id ? (
                          <span className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await api(`/saas/platform/users/${u.id}`, 'PATCH', { isActive: false });
                                  setConfirmDeactivateUserId(null);
                                  notify('Pengguna dinonaktifkan.');
                                  await load(auditPage);
                                } catch (err) {
                                  setConfirmDeactivateUserId(null);
                                  notify(err instanceof Error ? err.message : 'Gagal mengubah status user.', 'error');
                                }
                              }}
                              className="rounded-lg bg-rose-700 px-2 py-1 font-semibold text-white cursor-pointer"
                            >
                              Ya
                            </button>
                            <button type="button" onClick={() => setConfirmDeactivateUserId(null)} className="rounded-lg border px-2 py-1 cursor-pointer">Batal</button>
                          </span>
                        ) : (
                          <button type="button" onClick={() => setConfirmDeactivateUserId(u.id)} className="rounded-lg border border-rose-200 px-2 py-1 font-semibold text-rose-700 dark:border-rose-900 dark:text-rose-300 cursor-pointer">Nonaktifkan</button>
                        )
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await api(`/saas/platform/users/${u.id}`, 'PATCH', { isActive: true });
                              notify('Pengguna diaktifkan.');
                              await load(auditPage);
                            } catch (err) {
                              notify(err instanceof Error ? err.message : 'Gagal mengubah status user.', 'error');
                            }
                          }}
                          className="rounded-lg border border-emerald-300 px-2 py-1 font-semibold text-emerald-700 dark:border-emerald-800 dark:text-emerald-300 cursor-pointer"
                        >
                          Aktifkan
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className={cardCls}>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Sesi Aktif ({sessions.length})</h3>
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto text-xs">
              {sessions.map(s => (
                <div key={s.tokenHash} className="flex min-w-0 items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                  <div className="min-w-0 flex-1 truncate">
                    <strong className="text-slate-900 dark:text-white">{s.userName}</strong> · {s.tenantName} ({s.role}) {s.impersonatedBy ? '· [IMPERSONASI]' : ''}
                  </div>
                  {canCap(role, 'security.write') && (
                    confirmRevokeSessionHash === s.tokenHash ? (
                      <span className="inline-flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            await api(`/saas/platform/sessions/${s.tokenHash}`, 'DELETE');
                            setConfirmRevokeSessionHash(null);
                            notify('Sesi dicabut.');
                            await load(auditPage);
                          }}
                          className="rounded-lg bg-rose-700 px-2 py-1 font-semibold text-white cursor-pointer"
                        >
                          Ya
                        </button>
                        <button type="button" onClick={() => setConfirmRevokeSessionHash(null)} className="rounded-lg border px-2 py-1 cursor-pointer">Batal</button>
                      </span>
                    ) : (
                      <button type="button" onClick={() => setConfirmRevokeSessionHash(s.tokenHash)} className="shrink-0 rounded-lg border border-rose-200 px-2.5 py-1 font-semibold text-rose-700 dark:border-rose-900 dark:text-rose-300 cursor-pointer">Cabut</button>
                    )
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeSection === 'privacy' && canCap(role, 'security.read') && (
        <section className={cardCls}>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Pengawasan Permintaan Privasi UU PDP ({privacy.length})
          </h3>
          <div className="mt-3 space-y-2 text-xs">
            {privacy.length === 0 ? (
              <p className="py-4 text-slate-500">Belum ada permintaan privasi UU PDP.</p>
            ) : (
              privacy.map(r => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
                  <div className="min-w-0 break-words">
                    <strong className="text-slate-900 dark:text-white">{r.tenantName}</strong> · {r.kind} oleh {r.requesterName} — {r.description} ({r.status})
                  </div>
                  {canCap(role, 'security.write') && ['OPEN', 'IN_REVIEW'].includes(r.status) && (
                    <div className="flex shrink-0 gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/saas/platform/privacy/${r.id}`, 'PATCH', { status: 'IN_REVIEW', decision: 'Sedang ditinjau tim kepatuhan platform' });
                          await load(auditPage);
                        }}
                        className="rounded-lg border border-indigo-100 bg-white px-2.5 py-1 font-medium dark:border-slate-700 dark:bg-slate-900 cursor-pointer"
                      >
                        Tinjau
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/saas/platform/privacy/${r.id}`, 'PATCH', { status: 'RESOLVED', decision: 'Diselesaikan oleh tim kepatuhan platform' });
                          await load(auditPage);
                        }}
                        className="rounded-lg bg-emerald-700 px-2.5 py-1 font-semibold text-white cursor-pointer"
                      >
                        Selesai
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {activeSection === 'global' && canCap(role, 'security.write') && (
        <section className={cardCls + ' max-w-2xl'}>
          <h3 className="flex items-center gap-1.5 text-base font-bold text-slate-900 dark:text-white">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            Kebijakan Keamanan Global
          </h3>
          <form
            onSubmit={async e => {
              e.preventDefault();
              try {
                await api('/saas/platform/settings', 'PATCH', {
                  requireMfaForAdmins: policy.requireMfaForAdmins,
                  sessionTtlHours: Number(policy.sessionTtlHours) || 12,
                  opsAlertWebhookUrl: policy.opsAlertWebhookUrl.trim(),
                });
                notify('Kebijakan keamanan global tersimpan.');
              } catch (err) {
                notify(err instanceof Error ? err.message : 'Gagal menyimpan kebijakan.', 'error');
              }
            }}
            className="mt-3 space-y-3 text-xs"
          >
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 p-3 dark:bg-slate-900/70">
              <input
                type="checkbox"
                checked={policy.requireMfaForAdmins}
                onChange={e => setPolicy({ ...policy, requireMfaForAdmins: e.target.checked })}
                className="h-4 w-4 accent-[#5B2ED6]"
              />
              <span className="font-medium text-slate-800 dark:text-slate-200">
                Rekomendasikan / Wajibkan MFA untuk Admin Yayasan & Tim Platform
              </span>
            </label>
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              Masa Berlaku Sesi (Jam, 1–168)
              <input
                type="number"
                min={1}
                max={168}
                value={policy.sessionTtlHours}
                onChange={e => setPolicy({ ...policy, sessionTtlHours: e.target.value })}
                className={fieldCls + ' max-w-[160px] font-mono'}
              />
            </label>
            <label className="block font-semibold text-slate-700 dark:text-slate-300">
              Ops Alert Webhook HTTPS (opsional)
              <input
                value={policy.opsAlertWebhookUrl}
                onChange={e => setPolicy({ ...policy, opsAlertWebhookUrl: e.target.value })}
                placeholder="https://..."
                className={fieldCls + ' font-mono'}
              />
            </label>
            <button type="submit" className={primaryBtnCls + ' w-full sm:w-auto'}>
              Simpan Kebijakan
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

/* ============================================================================
   SCREEN 7: DUKUNGAN
   ============================================================================ */
const SUPPORT_GUIDES = [
  {
    id: 'onboarding',
    title: 'Panduan Onboarding Tenant & Sekolah',
    body: 'Buat tenant baru melalui menu Manajemen Tenant → Tambah Tenant, lalu pantau kesiapan sekolah (NPSN, rombel, siswa, dan admin aktif) melalui Detail 360°.',
  },
  {
    id: 'billing-b2b',
    title: 'Prosedur Settlement B2B & Kupon Promo',
    body: 'Untuk pembayaran transfer bank atau PO yayasan, buka Paket & Billing → Pembayaran untuk mencatat settlement manual yang langsung mengaktifkan paket beserta kode promo.',
  },
  {
    id: 'incident',
    title: 'Penanganan Insiden & Maintenance',
    body: 'Gunakan Operasional Platform → Monitor untuk mengaktifkan Maintenance Mode terencana, menerbitkan banner pengumuman global, dan me-retry antrean email/notifikasi.',
  },
];

export function PlatformSupportTab({ token, role, onBack, notify, onRefreshOverview }: TabProps) {
  const api = createPlatformApi(token);
  const [tickets, setTickets] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [ticketPage, setTicketPage] = useState(1);
  const [ticketTotal, setTicketTotal] = useState(0);
  const [ticketTotalPages, setTicketTotalPages] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [openGuideId, setOpenGuideId] = useState<string | null>(null);

  const load = async (
    pageOverride = ticketPage,
    statusOverride = statusFilter,
    priorityOverride = priorityFilter,
    searchOverride = search,
  ) => {
    try {
      const data = await api(
        `/saas/platform/tickets?page=${pageOverride}&limit=${TICKET_LIMIT}&status=${statusOverride}&priority=${priorityOverride}&q=${encodeURIComponent(searchOverride.trim())}`
      );
      setTickets(data?.items || []);
      setTicketTotal(Number(data?.total ?? (data?.items?.length || 0)));
      setTicketTotalPages(Math.max(1, Number(data?.totalPages || 1)));
      setTicketPage(Number(data?.page || pageOverride));
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memuat tiket dukungan.', 'error');
    }
  };

  useEffect(() => {
    void load(1);
  }, []);

  const sendReply = async (ticketId: string) => {
    if (!replyText.trim()) return;
    try {
      await api(`/saas/platform/support/${ticketId}/replies`, 'POST', {
        message: replyText.trim(),
        internal: isInternal,
      });
      setReplyText('');
      setIsInternal(false);
      notify(isInternal ? 'Catatan internal ditambahkan.' : 'Balasan terkirim ke tenant.');
      await load(ticketPage);
      await onRefreshOverview?.();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal mengirim balasan.', 'error');
    }
  };

  const applyQuickFilter = (nextStatus: string, nextPriority: string) => {
    setStatusFilter(nextStatus);
    setPriorityFilter(nextPriority);
    void load(1, nextStatus, nextPriority, search);
  };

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
              Dukungan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Bantuan, panduan operasional, dan meja tiket purna jual untuk seluruh tenant.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void load(ticketPage)}
          aria-label="Muat ulang tiket"
          className={secondaryBtnCls + ' !min-h-[38px] !px-3 !text-xs'}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Muat Ulang</span>
        </button>
      </div>

      {/* Mascot Banner + Integrated Search matching Screen 7 */}
      <section className="overflow-hidden rounded-3xl border border-indigo-200/80 bg-gradient-to-br from-[#EFEAFF] via-[#F7F5FF] to-[#E3DCFF] p-4 dark:border-indigo-900/60 dark:from-[#1B1638] dark:via-[#161B30] dark:to-[#1E1B4B]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              Meja Dukungan Tenant ({ticketTotal})
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              Cari tiket berdasarkan subjek, yayasan, atau status prioritas.
            </p>
          </div>
          <FoundationAiMascot className="h-14 w-14 shrink-0" />
        </div>
        <form
          onSubmit={e => {
            e.preventDefault();
            void load(1, statusFilter, priorityFilter, search);
          }}
          className="mt-3 flex gap-2"
        >
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari subjek / nama tenant..."
              className="w-full rounded-xl border border-indigo-100 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#5B2ED6] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <button type="submit" className={primaryBtnCls + ' !min-h-[36px] !px-4 !text-xs'}>
            Cari
          </button>
        </form>
      </section>

      {/* 3 Quick Action Filter Tiles matching Screen 7 */}
      <section className="grid grid-cols-3 gap-2.5">
        <button
          type="button"
          onClick={() => applyQuickFilter('ALL', 'ALL')}
          className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-center transition cursor-pointer ${
            statusFilter === 'ALL' && priorityFilter === 'ALL'
              ? 'border-[#5B2ED6] bg-indigo-50/70 dark:border-violet-500 dark:bg-indigo-950/40'
              : 'border-indigo-100/90 bg-white dark:border-slate-800 dark:bg-[#141C2B]'
          }`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100/80 text-[#5B2ED6] dark:bg-violet-950/60 dark:text-violet-300">
            <Ticket className="h-4 w-4" />
          </span>
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">Semua Tiket</span>
        </button>
        <button
          type="button"
          onClick={() => applyQuickFilter('OPEN', 'ALL')}
          className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-center transition cursor-pointer ${
            statusFilter === 'OPEN'
              ? 'border-[#5B2ED6] bg-indigo-50/70 dark:border-violet-500 dark:bg-indigo-950/40'
              : 'border-indigo-100/90 bg-white dark:border-slate-800 dark:bg-[#141C2B]'
          }`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100/80 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
            <Clock className="h-4 w-4" />
          </span>
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">Tiket Terbuka</span>
        </button>
        <button
          type="button"
          onClick={() => applyQuickFilter('ALL', 'URGENT')}
          className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-3 text-center transition cursor-pointer ${
            priorityFilter === 'URGENT'
              ? 'border-[#5B2ED6] bg-indigo-50/70 dark:border-violet-500 dark:bg-indigo-950/40'
              : 'border-indigo-100/90 bg-white dark:border-slate-800 dark:bg-[#141C2B]'
          }`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-100/80 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
            <Headphones className="h-4 w-4" />
          </span>
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">Urgent</span>
        </button>
      </section>

      {/* Ticket List Card */}
      <section className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Daftar Tiket Tenant ({ticketTotal})
          </h3>
          <div className="flex flex-wrap gap-2 text-xs">
            <select
              aria-label="Filter status tiket"
              value={statusFilter}
              onChange={e => {
                const next = e.target.value;
                setStatusFilter(next);
                void load(1, next, priorityFilter, search);
              }}
              className="rounded-xl border border-indigo-100 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
            >
              {['ALL', 'OPEN', 'IN_PROGRESS', 'WAITING_TENANT', 'RESOLVED', 'CLOSED'].map(s => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <select
              aria-label="Filter prioritas tiket"
              value={priorityFilter}
              onChange={e => {
                const next = e.target.value;
                setPriorityFilter(next);
                void load(1, statusFilter, next, search);
              }}
              className="rounded-xl border border-indigo-100 bg-white px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900"
            >
              {['ALL', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'].map(p => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 space-y-2.5 text-xs">
          {tickets.length === 0 ? (
            <p className="py-6 text-center text-slate-500">Tidak ada tiket sesuai filter.</p>
          ) : (
            tickets.map(t => (
              <div key={t.id} className="min-w-0 rounded-2xl border border-indigo-100/80 bg-[#FAF9FF]/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1 break-words">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">{t.subject}</span>
                      {t.slaBreached && (
                        <span className="text-[10px] font-bold text-rose-700 dark:text-rose-400">
                          · SLA LEWAT
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {t.tenantName} · {t.requesterName} ({t.requesterEmail}) · {t.priority} · {t.category}
                    </div>
                    <p className="mt-1.5 text-slate-700 dark:text-slate-300">{t.message}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-[11px] font-bold ${
                        t.status === 'RESOLVED' || t.status === 'CLOSED'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : t.status === 'OPEN'
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-[#5B2ED6] dark:text-violet-300'
                      }`}
                    >
                      {t.status}
                    </span>
                    {canCap(role, 'support.write') && (
                      <>
                        <select
                          aria-label="Ubah prioritas tiket"
                          value={t.priority || 'MEDIUM'}
                          onChange={async e => {
                            await api(`/saas/platform/support/${t.id}`, 'PATCH', { priority: e.target.value });
                            notify('Prioritas tiket diperbarui.');
                            await load(ticketPage);
                          }}
                          className="rounded-lg border border-indigo-100 bg-white px-1.5 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                        >
                          {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map(p => <option key={p}>{p}</option>)}
                        </select>
                        <select
                          aria-label="Ubah kategori tiket"
                          value={t.category || 'OTHER'}
                          onChange={async e => {
                            await api(`/saas/platform/support/${t.id}`, 'PATCH', { category: e.target.value });
                            notify('Kategori tiket diperbarui.');
                            await load(ticketPage);
                          }}
                          className="rounded-lg border border-indigo-100 bg-white px-1.5 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                        >
                          {['BILLING', 'TECHNICAL', 'INTEGRATION', 'ACCOUNT', 'OTHER'].map(c => <option key={c}>{c}</option>)}
                        </select>
                        <select
                          aria-label="Ubah status tiket"
                          value={t.status}
                          onChange={async e => {
                            await api(`/saas/platform/support/${t.id}`, 'PATCH', { status: e.target.value });
                            notify('Status tiket diperbarui.');
                            await load(ticketPage);
                            await onRefreshOverview?.();
                          }}
                          className="rounded-lg border border-indigo-100 bg-white px-1.5 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                        >
                          {['OPEN', 'IN_PROGRESS', 'WAITING_TENANT', 'RESOLVED', 'CLOSED'].map(s => <option key={s}>{s}</option>)}
                        </select>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setOpenId(openId === t.id ? null : t.id)}
                      className="rounded-lg border border-indigo-100 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#5B2ED6] hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-violet-300 cursor-pointer"
                    >
                      {openId === t.id ? 'Tutup' : `Thread (${t.replyCount})`}
                    </button>
                  </div>
                </div>

                {openId === t.id && (
                  <div className="mt-3 space-y-2 border-t border-indigo-100 pt-3 dark:border-slate-800">
                    {(t.replies || []).map((r: any) => (
                      <div
                        key={r.id}
                        className={`break-words rounded-xl p-2.5 ${
                          r.internal
                            ? 'border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30'
                            : 'bg-white dark:bg-slate-950'
                        }`}
                      >
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {r.authorName}{' '}
                          <span className="text-[10px] font-normal text-slate-500">
                            ({r.authorRole}) {r.internal ? '· Catatan Internal' : ''}
                          </span>
                        </div>
                        <p className="mt-0.5 text-slate-700 dark:text-slate-300">{r.message}</p>
                      </div>
                    ))}
                    {canCap(role, 'support.write') && (
                      <div className="space-y-2 pt-1">
                        <textarea
                          rows={2}
                          value={replyText}
                          onChange={e => setReplyText(e.target.value)}
                          placeholder="Tulis balasan ke tenant atau catatan internal..."
                          className={fieldCls + ' !mt-0 !py-2'}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                            <input type="checkbox" checked={isInternal} onChange={e => setIsInternal(e.target.checked)} className="accent-[#5B2ED6]" />
                            Catatan internal (tidak terlihat oleh tenant)
                          </label>
                          <button type="button" onClick={() => void sendReply(t.id)} className={primaryBtnCls + ' !min-h-[34px] !px-3.5 !text-xs'}>
                            Kirim Balasan
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Server-side ticket pagination */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-indigo-50 pt-3 text-xs dark:border-slate-800">
          <span className="text-slate-500">
            Menampilkan {tickets.length} dari {ticketTotal} tiket
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={ticketPage <= 1}
              onClick={() => void load(ticketPage - 1)}
              className="rounded-lg border border-indigo-100 px-2.5 py-1 font-medium disabled:opacity-40 dark:border-slate-700 cursor-pointer"
            >
              Sebelumnya
            </button>
            <span className="font-mono text-[11px] font-medium tabular-nums">Hal {ticketPage} / {ticketTotalPages}</span>
            <button
              type="button"
              disabled={ticketPage >= ticketTotalPages}
              onClick={() => void load(ticketPage + 1)}
              className="rounded-lg border border-indigo-100 px-2.5 py-1 font-medium disabled:opacity-40 dark:border-slate-700 cursor-pointer"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>

      {/* Materi Populer matching Screen 7 */}
      <section className={cardCls}>
        <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
          <BookOpen className="h-4 w-4 text-[#5B2ED6]" />
          Materi Populer & SOP Operasional
        </h3>
        <div className="mt-2.5 divide-y divide-indigo-50 dark:divide-slate-800/80">
          {SUPPORT_GUIDES.map(guide => {
            const expanded = openGuideId === guide.id;
            return (
              <div key={guide.id} className="py-2.5 first:pt-1 last:pb-1">
                <button
                  type="button"
                  onClick={() => setOpenGuideId(expanded ? null : guide.id)}
                  className="flex w-full items-center justify-between gap-2 text-left text-xs font-semibold text-slate-800 hover:text-[#5B2ED6] dark:text-slate-200 cursor-pointer"
                >
                  <span>{guide.title}</span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition ${expanded ? 'rotate-180' : ''}`} />
                </button>
                {expanded && (
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {guide.body}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

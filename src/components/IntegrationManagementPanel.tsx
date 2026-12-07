import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FlaskConical,
  HelpCircle,
  Plug,
  RefreshCw,
  ShieldAlert,
  Wrench,
  XCircle,
} from 'lucide-react';

export type IntegrationHealthStatus =
  | 'Connected'
  | 'Demo Mode'
  | 'Not Configured'
  | 'Degraded'
  | 'Error';

export interface IntegrationErrorEntry {
  at: string;
  code: string;
  message: string;
}

export interface IntegrationAdapterItem {
  id: string;
  name: string;
  category: string;
  status: IntegrationHealthStatus;
  adapterMode: string;
  state: 'CONFIGURED_SANDBOX' | 'CONFIGURED_UNVERIFIED' | 'DEMO_ONLY' | 'NOT_CONFIGURED';
  mode: string;
  requiredEnv: string[];
  optionalEnv?: string[];
  missingEnv: string[];
  notes: string;
  configGuide?: string[];
  lastConnectedAt: string | null;
  lastSyncAt: string | null;
  lastCheckedAt: string | null;
  lastLatencyMs: number | null;
  errorHistory?: IntegrationErrorEntry[];
}

export interface IntegrationsSnapshot {
  profile?: 'preview' | 'staging' | 'production';
  demoMode: boolean;
  storageMode: string;
  dedicatedTenant?: boolean;
  capabilities?: Record<string, string>;
  validation?: {
    ok: boolean;
    errors: Array<{ code: string; key: string; message: string; severity: string }>;
    warnings: Array<{ code: string; key: string; message: string; severity: string }>;
  };
  adapters: IntegrationAdapterItem[];
  auditLogs?: Array<{
    id: string;
    action: string;
    resourceId: string;
    userName: string;
    details: Record<string, unknown> | unknown;
    createdAt: string;
  }>;
}

const STATUS_STYLE: Record<
  IntegrationHealthStatus,
  { cls: string; icon: React.ComponentType<{ className?: string }> }
> = {
  Connected: {
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
    icon: CheckCircle2,
  },
  'Demo Mode': {
    cls: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
    icon: FlaskConical,
  },
  'Not Configured': {
    cls: 'border-stone-200 bg-stone-100 text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
    icon: HelpCircle,
  },
  Degraded: {
    cls: 'border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-200',
    icon: AlertTriangle,
  },
  Error: {
    cls: 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200',
    icon: XCircle,
  },
};

const PROFILE_LABEL: Record<string, { title: string; cls: string }> = {
  preview: {
    title: 'Preview / Demo',
    cls: 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
  },
  staging: {
    title: 'Staging / UAT',
    cls: 'border-sky-300 bg-sky-50 text-sky-900 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200',
  },
  production: {
    title: 'Production',
    cls: 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
  },
};

const CATEGORY_LABELS: Record<string, string> = {
  ALL: 'Semua',
  INFRASTRUCTURE: 'Infrastruktur',
  BILLING: 'Pembayaran',
  STORAGE: 'Penyimpanan',
  IDENTITY: 'Identitas & SSO',
  GOVERNMENT: 'Dapodik',
  AI: 'AI & Vector',
  NOTIFICATIONS: 'Notifikasi',
};

function fmtTime(iso: string | null | undefined): string {
  if (!iso) return 'Belum tercatat';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Belum tercatat';
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export default function IntegrationManagementPanel({
  token,
  role,
  snapshot,
  onSnapshotChange,
}: {
  token: string;
  role: string;
  snapshot: IntegrationsSnapshot;
  onSnapshotChange: (next: IntegrationsSnapshot) => void;
}) {
  const isSuperAdmin = role === 'PLATFORM_SUPER_ADMIN';
  const [category, setCategory] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [checkingAll, setCheckingAll] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);

  const adapters = snapshot.adapters || [];
  const profileKey = snapshot.profile || (snapshot.demoMode ? 'preview' : 'production');
  const profileMeta = PROFILE_LABEL[profileKey] || PROFILE_LABEL.preview;

  const counts = useMemo(() => {
    const out: Record<IntegrationHealthStatus, number> = {
      Connected: 0,
      'Demo Mode': 0,
      'Not Configured': 0,
      Degraded: 0,
      Error: 0,
    };
    for (const a of adapters) {
      if (a.status in out) out[a.status]++;
    }
    return out;
  }, [adapters]);

  const filtered = useMemo(
    () =>
      adapters.filter(a => {
        if (category !== 'ALL' && a.category !== category) return false;
        if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
        return true;
      }),
    [adapters, category, statusFilter]
  );

  const runSingleTest = async (id: string) => {
    setTestingId(id);
    setFeedback(null);
    try {
      const r = await fetch(`/api/v1/saas/integrations/${encodeURIComponent(id)}/test`, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error?.message || 'Uji koneksi gagal');
      if (j.data?.snapshot) onSnapshotChange(j.data.snapshot);
      const res = j.data?.result;
      setFeedback({
        kind: res?.status === 'Error' ? 'error' : 'info',
        text: `${id.toUpperCase()}: ${res?.status} (${res?.latencyMs ?? 0} ms) — ${res?.message || 'Selesai'}`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Gagal menjalankan uji koneksi.',
      });
    } finally {
      setTestingId(null);
    }
  };

  const runHealthCheckAll = async () => {
    setCheckingAll(true);
    setFeedback(null);
    try {
      const r = await fetch('/api/v1/saas/integrations/health-check', {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + token,
          'Content-Type': 'application/json',
        },
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error?.message || 'Health check gagal');
      if (j.data?.snapshot) onSnapshotChange(j.data.snapshot);
      const total = j.data?.results?.length ?? adapters.length;
      const errCount = (j.data?.results || []).filter((x: any) => x.status === 'Error').length;
      setFeedback({
        kind: errCount > 0 ? 'error' : 'info',
        text: `Health check selesai untuk ${total} integrasi (${errCount} error). Audit log tercatat.`,
      });
    } catch (err) {
      setFeedback({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Gagal menjalankan health check.',
      });
    } finally {
      setCheckingAll(false);
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border border-[#e8e3d8] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Plug className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
            <h2 className="font-serif text-lg font-bold text-stone-900 dark:text-white">
              Manajemen Integrasi & Infrastruktur SaaS
            </h2>
            <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${profileMeta.cls}`}>
              Profil: {profileMeta.title}
            </span>
          </div>
          <p className="text-xs text-stone-600 dark:text-slate-400">
            Pantau 14 integrasi inti, verifikasi koneksi layanan, dan lihat panduan aktivasi per
            environment. Kredensial rahasia tidak pernah dikirim ke browser.
          </p>
        </div>

        {isSuperAdmin && (
          <button
            type="button"
            disabled={checkingAll || testingId !== null}
            onClick={runHealthCheckAll}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-indigo-950 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-900 disabled:opacity-50 dark:bg-indigo-600 dark:hover:bg-indigo-500"
          >
            <Activity className={`h-3.5 w-3.5 ${checkingAll ? 'animate-pulse' : ''}`} />
            {checkingAll ? 'Memeriksa 14 integrasi…' : `Jalankan Health Check (${adapters.length})`}
          </button>
        )}
      </div>

      {/* Summary KPI strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {(['Connected', 'Demo Mode', 'Not Configured', 'Degraded', 'Error'] as const).map(st => {
          const style = STATUS_STYLE[st];
          const Icon = style.icon;
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(active ? 'ALL' : st)}
              className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${
                active
                  ? 'border-indigo-700 bg-indigo-50/70 ring-1 ring-indigo-600/30 dark:border-indigo-400 dark:bg-indigo-950/50'
                  : 'border-stone-200 bg-[#fbf8f1]/80 hover:border-stone-300 dark:border-slate-800 dark:bg-slate-900/60'
              }`}
            >
              <div>
                <div className="flex items-center gap-1 text-[11px] font-semibold text-stone-600 dark:text-slate-300">
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{st}</span>
                </div>
                <p className="mt-0.5 font-mono text-lg font-bold tabular-nums text-stone-900 dark:text-white">
                  {counts[st]}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Validation alerts (sanitized, zero secrets) */}
      {snapshot.validation && (snapshot.validation.errors.length > 0 || snapshot.validation.warnings.length > 0) && (
        <div className="space-y-2">
          {snapshot.validation.errors.map((err, idx) => (
            <div
              key={`${err.code}-${idx}`}
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <span className="font-mono font-semibold">{err.key}</span>: {err.message}
              </div>
            </div>
          ))}
          {snapshot.validation.warnings.map((w, idx) => (
            <div
              key={`${w.code}-${idx}`}
              className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <span className="font-mono font-semibold">{w.key}</span>: {w.message}
              </div>
            </div>
          ))}
        </div>
      )}

      {feedback && (
        <p
          role="status"
          className={`rounded-xl border px-3.5 py-2 text-xs font-medium ${
            feedback.kind === 'error'
              ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/50 dark:text-red-200'
              : 'border-indigo-200 bg-indigo-50 text-indigo-900 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200'
          }`}
        >
          {feedback.text}
        </p>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setCategory(key)}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              category === key
                ? 'border-indigo-950 bg-indigo-950 text-white dark:border-indigo-500 dark:bg-indigo-600'
                : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {label}
          </button>
        ))}
        {statusFilter !== 'ALL' && (
          <button
            type="button"
            onClick={() => setStatusFilter('ALL')}
            className="ml-auto text-xs font-semibold text-indigo-700 hover:underline dark:text-amber-300"
          >
            Reset filter status ({statusFilter})
          </button>
        )}
      </div>

      {/* 14 Integration Cards */}
      <div className="grid gap-3 md:grid-cols-2">
        {filtered.map(ad => {
          const style = STATUS_STYLE[ad.status] || STATUS_STYLE['Not Configured'];
          const StatusIcon = style.icon;
          const isOpen = expandedId === ad.id;
          const isTesting = testingId === ad.id;
          const reqEnv = ad.requiredEnv || [];
          const missEnv = ad.missingEnv || [];
          const configuredCount = Math.max(0, reqEnv.length - missEnv.length);
          const errorHistory = ad.errorHistory || [];

          return (
            <article
              key={ad.id}
              className="flex flex-col justify-between rounded-xl border border-stone-200 bg-[#fbf8f1]/70 p-4 dark:border-slate-800 dark:bg-slate-900/60"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900 dark:text-white">
                      {ad.name}
                    </h3>
                    <p className="font-mono text-[11px] text-stone-500 dark:text-slate-400">
                      {ad.mode} · {ad.category}
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${style.cls}`}
                  >
                    <StatusIcon className="h-3 w-3" />
                    {ad.status}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-stone-600 dark:text-slate-300">
                  {ad.notes}
                </p>

                {/* Telemetry row */}
                <div className="grid grid-cols-2 gap-2 rounded-lg border border-stone-200/80 bg-white/80 px-2.5 py-2 text-[11px] dark:border-slate-800 dark:bg-slate-950/50">
                  <div>
                    <span className="text-stone-400 dark:text-slate-500">Koneksi terakhir</span>
                    <p className="font-mono text-stone-700 dark:text-slate-200">
                      {fmtTime(ad.lastConnectedAt)}
                    </p>
                  </div>
                  <div>
                    <span className="text-stone-400 dark:text-slate-500">Sinkronisasi terakhir</span>
                    <p className="font-mono text-stone-700 dark:text-slate-200">
                      {fmtTime(ad.lastSyncAt)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Action Footer */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-2.5 dark:border-slate-800">
                <div className="flex items-center gap-2 font-mono text-[10px] text-stone-500 dark:text-slate-400">
                  <span>
                    Env: {configuredCount}/{reqEnv.length}
                  </span>
                  {ad.lastLatencyMs !== null && (
                    <span className="inline-flex items-center gap-0.5 tabular-nums">
                      · <Clock className="h-3 w-3" /> {ad.lastLatencyMs} ms
                    </span>
                  )}
                  {errorHistory.length > 0 && (
                    <span className="font-semibold text-red-700 dark:text-red-300">
                      · {errorHistory.length} err
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  {isSuperAdmin && (
                    <button
                      type="button"
                      disabled={isTesting || checkingAll}
                      onClick={() => runSingleTest(ad.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-800 transition hover:bg-stone-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      <RefreshCw className={`h-3 w-3 ${isTesting ? 'animate-spin' : ''}`} />
                      {isTesting ? 'Menguji…' : 'Test Connection'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : ad.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2 py-1 text-[11px] font-medium text-stone-600 hover:bg-stone-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Wrench className="h-3 w-3" />
                    Panduan
                    {isOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </button>
                </div>
              </div>

              {/* Expandable Config Guide & Error History */}
              {isOpen && (
                <div className="mt-3 space-y-2.5 border-t border-dashed border-stone-300 pt-3 text-xs dark:border-slate-700">
                  <div>
                    <p className="font-semibold text-stone-800 dark:text-slate-200">
                      Variabel Environment Wajib
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {reqEnv.map(envName => {
                        const isMissing = missEnv.some(m => m.startsWith(envName));
                        return (
                          <code
                            key={envName}
                            className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                              isMissing
                                ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200'
                            }`}
                          >
                            {isMissing ? '○ ' : '✓ '}
                            {envName}
                          </code>
                        );
                      })}
                    </div>
                  </div>

                  {ad.configGuide && ad.configGuide.length > 0 && (
                    <div>
                      <p className="font-semibold text-stone-800 dark:text-slate-200">
                        Panduan Konfigurasi
                      </p>
                      <ol className="mt-1 list-decimal space-y-1 pl-4 text-[11px] text-stone-600 dark:text-slate-300">
                        {ad.configGuide.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ol>
                    </div>
                  )}

                  <div>
                    <p className="font-semibold text-stone-800 dark:text-slate-200">
                      Riwayat Error ({errorHistory.length})
                    </p>
                    {errorHistory.length === 0 ? (
                      <p className="mt-0.5 text-[11px] text-stone-500 dark:text-slate-400">
                        Tidak ada catatan error pada sesi runtime ini.
                      </p>
                    ) : (
                      <ul className="mt-1 space-y-1">
                        {errorHistory.map((e, i) => (
                          <li
                            key={i}
                            className="rounded-lg border border-red-200 bg-red-50/70 px-2 py-1 text-[11px] text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
                          >
                            <span className="font-mono font-semibold">{e.code}</span> ·{' '}
                            {fmtTime(e.at)} — {e.message}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>

      {/* Capability Matrix + Integration Audit Log */}
      <div className="grid gap-3 pt-1 lg:grid-cols-2">
        {snapshot.capabilities && (
          <details className="rounded-xl border border-stone-200 bg-[#fbf8f1]/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/40">
            <summary className="cursor-pointer text-xs font-semibold text-stone-800 dark:text-slate-200">
              Matriks Adapter Aktif ({Object.keys(snapshot.capabilities).length} domain)
            </summary>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px]">
              {Object.entries(snapshot.capabilities).map(([k, v]) => (
                <div
                  key={k}
                  className="flex items-center justify-between rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <span className="font-medium text-stone-500 capitalize dark:text-slate-400">
                    {k}
                  </span>
                  <span className="font-mono font-semibold text-stone-900 dark:text-slate-100">
                    {v}
                  </span>
                </div>
              ))}
            </div>
          </details>
        )}

        <details
          open={(snapshot.auditLogs?.length || 0) > 0}
          className="rounded-xl border border-stone-200 bg-[#fbf8f1]/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/40"
        >
          <summary className="cursor-pointer text-xs font-semibold text-stone-800 dark:text-slate-200">
            Audit Log Integrasi ({snapshot.auditLogs?.length || 0})
          </summary>
          {!snapshot.auditLogs?.length ? (
            <p className="mt-2 text-[11px] text-stone-500 dark:text-slate-400">
              Belum ada aktivitas pengujian atau sinkronisasi integrasi pada sesi ini.
            </p>
          ) : (
            <div className="mt-2 max-h-44 space-y-1.5 overflow-y-auto pr-1">
              {snapshot.auditLogs.map(log => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div>
                    <span className="font-mono font-semibold text-indigo-900 dark:text-amber-300">
                      {log.action}
                    </span>{' '}
                    <span className="font-mono text-stone-600 dark:text-slate-300">
                      [{log.resourceId || 'all'}]
                    </span>{' '}
                    <span className="text-stone-500 dark:text-slate-400">· {log.userName}</span>
                  </div>
                  <span className="font-mono text-[10px] text-stone-400">
                    {fmtTime(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </details>
      </div>
    </section>
  );
}

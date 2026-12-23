import React, { useEffect, useState } from 'react';
import { RefreshCw, Download, ShieldCheck, Megaphone, Flag, HardDrive, Sparkles, MessageSquare, Users, KeyRound } from 'lucide-react';
import { canCap, createPlatformApi, formatBytes } from './types.ts';

interface TabProps {
  token: string;
  role: string;
  tenants?: Array<{ id: string; name: string }>;
  notify: (msg: string, type?: 'success' | 'error') => void;
  onRefreshOverview?: () => Promise<void>;
}

export function PlatformOperationsTab({ token, role, tenants = [], notify, onRefreshOverview }: TabProps) {
  const api = createPlatformApi(token);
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

  return (
    <div className="space-y-5 text-sm">
      {/* Maintenance Mode & Global Announcements */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-1.5 text-base font-bold"><Megaphone className="h-4 w-4 text-rose-600" /> Maintenance Mode & Pengumuman Global</h2>
            <p className="text-xs text-slate-500">Saat Maintenance Mode aktif, seluruh mutasi non-platform diblokir (HTTP 503).</p>
          </div>
          {settings && canCap(role, 'ops.write') && (
            !confirmMaint ? (
              <button type="button" onClick={() => setConfirmMaint(true)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold text-white ${settings.maintenanceMode ? 'bg-emerald-700' : 'bg-rose-700'}`}>
                {settings.maintenanceMode ? 'Matikan Maintenance' : 'Aktifkan Maintenance'}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-xs dark:bg-rose-950/50">
                <span>Konfirmasi ubah mode?</span>
                <button type="button" onClick={() => void toggleMaintenance(!settings.maintenanceMode)} className="rounded bg-rose-700 px-2 py-0.5 font-semibold text-white">Ya</button>
                <button type="button" onClick={() => setConfirmMaint(false)} className="rounded border px-2 py-0.5">Batal</button>
              </span>
            )
          )}
        </div>
        {settings && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
            <span className={`rounded-full px-2.5 py-0.5 font-bold ${settings.maintenanceMode ? 'bg-rose-100 text-rose-800' : 'bg-emerald-100 text-emerald-800'}`}>
              {settings.maintenanceMode ? 'MAINTENANCE AKTIF' : 'SISTEM NORMAL'}
            </span>
            <input value={maintMessage} onChange={e => setMaintMessage(e.target.value)} placeholder="Pesan pemeliharaan untuk tenant..." className="flex-1 min-w-[200px] rounded-lg border px-2.5 py-1 dark:border-slate-700 dark:bg-slate-950" />
          </div>
        )}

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
            className="mt-4 grid gap-2 sm:grid-cols-4 text-xs"
          >
            <input required placeholder="Judul banner pengumuman" value={newAnn.title} onChange={e => setNewAnn({ ...newAnn, title: e.target.value })} className="rounded-lg border px-2.5 py-1.5 sm:col-span-2 dark:border-slate-700 dark:bg-slate-950" />
            <select value={newAnn.severity} onChange={e => setNewAnn({ ...newAnn, severity: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950">
              <option value="INFO">INFO</option>
              <option value="WARNING">WARNING</option>
              <option value="MAINTENANCE">MAINTENANCE</option>
            </select>
            <input placeholder="Target (ALL / YAYASAN_ADMIN)" value={newAnn.targetRoles} onChange={e => setNewAnn({ ...newAnn, targetRoles: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
            <input required placeholder="Isi pesan pengumuman..." value={newAnn.message} onChange={e => setNewAnn({ ...newAnn, message: e.target.value })} className="rounded-lg border px-2.5 py-1.5 sm:col-span-3 dark:border-slate-700 dark:bg-slate-950" />
            <button type="submit" className="rounded-lg bg-indigo-900 px-3 py-1.5 font-semibold text-white">Terbitkan</button>
          </form>
        )}

        <div className="mt-3 space-y-1.5 text-xs">
          {announcements.map(ann => (
            <div key={ann.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
              <div><strong>[{ann.severity}] {ann.title}</strong> — {ann.message}</div>
              {canCap(role, 'ops.write') && (
                <div className="flex gap-1.5">
                  <button type="button" onClick={async () => { await api(`/saas/platform/announcements/${ann.id}`, 'PATCH', { isActive: !ann.isActive }); await load(); }} className="rounded border px-2 py-0.5">{ann.isActive ? 'Nonaktifkan' : 'Aktifkan'}</button>
                  {confirmDeleteAnnId === ann.id ? (
                    <span className="inline-flex gap-1">
                      <button type="button" onClick={async () => { await api(`/saas/platform/announcements/${ann.id}`, 'DELETE'); setConfirmDeleteAnnId(null); notify('Pengumuman dihapus.'); await load(); }} className="rounded bg-rose-700 px-2 py-0.5 text-white">Ya</button>
                      <button type="button" onClick={() => setConfirmDeleteAnnId(null)} className="rounded border px-2 py-0.5">Batal</button>
                    </span>
                  ) : (
                    <button type="button" onClick={() => setConfirmDeleteAnnId(ann.id)} className="rounded border border-rose-300 px-2 py-0.5 text-rose-700">Hapus</button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Queue & DLQ Inspector */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">Inspektor Antrean & DLQ</h2>
          <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs dark:border-slate-700"><RefreshCw className="h-3.5 w-3.5" /> Muat</button>
        </div>
        {!queues ? <p className="py-4 text-xs text-slate-500">Memuat antrean…</p> : (
          <div className="mt-3 grid gap-3 lg:grid-cols-2 text-xs">
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <h3 className="font-semibold">Email Jobs ({queues.emailJobs.length})</h3>
              <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
                {queues.emailJobs.length === 0 ? <p className="text-slate-500">Antrean kosong.</p> : queues.emailJobs.map((j: any) => (
                  <div key={j.id} className="flex items-center justify-between gap-2 rounded bg-slate-50 p-2 dark:bg-slate-950">
                    <div className="min-w-0 truncate"><strong>{j.template}</strong> → {j.recipient} · {j.status} (#{j.attempts})</div>
                    {canCap(role, 'ops.write') && ['FAILED', 'QUEUED'].includes(j.status) && (
                      <div className="flex shrink-0 gap-1">
                        <button type="button" onClick={() => void queueAction('email', j.id, 'retry')} className="rounded border px-1.5 py-0.5">Retry</button>
                        <button type="button" onClick={() => void queueAction('email', j.id, 'dismiss')} className="rounded border border-rose-300 px-1.5 py-0.5 text-rose-700">Dismiss</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <h3 className="font-semibold">Gateway Notifikasi ({queues.broadcastOutbox.length})</h3>
              <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
                {queues.broadcastOutbox.length === 0 ? <p className="text-slate-500">Antrean kosong.</p> : queues.broadcastOutbox.map((b: any) => (
                  <div key={b.id} className="flex items-center justify-between gap-2 rounded bg-slate-50 p-2 dark:bg-slate-950">
                    <div className="min-w-0 truncate"><strong>{b.channel}</strong> · {b.tenantName} · {b.status}</div>
                    {canCap(role, 'ops.write') && ['FAILED', 'QUEUED'].includes(b.status) && (
                      <div className="flex shrink-0 gap-1">
                        <button type="button" onClick={() => void queueAction('notification', b.id, 'retry')} className="rounded border px-1.5 py-0.5">Retry</button>
                        <button type="button" onClick={() => void queueAction('notification', b.id, 'dismiss')} className="rounded border border-rose-300 px-1.5 py-0.5 text-rose-700">Dismiss</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <h3 className="font-semibold">Checkout Menggantung ({queues.uncertainCheckouts.length})</h3>
              {queues.uncertainCheckouts.length === 0 ? <p className="mt-1 text-slate-500">Tidak ada.</p> : queues.uncertainCheckouts.map((c: any) => (
                <div key={c.id} className="mt-1 rounded bg-amber-50 p-1.5 dark:bg-amber-950/30">{c.tenantName} · {c.plan} · {c.id}</div>
              ))}
            </div>
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <h3 className="font-semibold">Review Pembayaran Kantin & Move ({queues.reviewCanteenPayments.length + queues.reviewMovePayments.length})</h3>
              {queues.reviewCanteenPayments.length + queues.reviewMovePayments.length === 0 ? <p className="mt-1 text-slate-500">Tidak ada.</p> : (
                <div className="mt-1 space-y-1">
                  {queues.reviewCanteenPayments.map((p: any) => <div key={p.id} className="rounded bg-amber-50 p-1.5 dark:bg-amber-950/30">Kantin: {p.tenantName} · Rp {Number(p.amount).toLocaleString('id-ID')}</div>)}
                  {queues.reviewMovePayments.map((p: any) => <div key={p.id} className="rounded bg-amber-50 p-1.5 dark:bg-amber-950/30">Move: {p.tenantName} · {p.period} · Rp {Number(p.amount).toLocaleString('id-ID')}</div>)}
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Feature Flags Registry */}
      <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="flex items-center gap-1.5 text-base font-bold"><Flag className="h-4 w-4 text-indigo-600" /> Feature Flags Registry</h2>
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
            className="mt-2 grid gap-2 sm:grid-cols-4 text-xs"
          >
            <input required placeholder="key_fitur_baru" value={newFlag.key} onChange={e => setNewFlag({ ...newFlag, key: e.target.value })} className="rounded-lg border px-2 py-1.5 font-mono dark:border-slate-700 dark:bg-slate-950" />
            <input required placeholder="Label fitur" value={newFlag.label} onChange={e => setNewFlag({ ...newFlag, label: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
            <input placeholder="Deskripsi singkat" value={newFlag.description} onChange={e => setNewFlag({ ...newFlag, description: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
            <button type="submit" className="rounded-lg bg-indigo-900 px-3 py-1.5 font-semibold text-white">Tambah Flag</button>
          </form>
        )}
        <div className="mt-3 grid gap-2 sm:grid-cols-2 text-xs">
          {flags.map(f => {
            const overrides = Object.entries(f.tenantOverrides || {}) as Array<[string, boolean]>;
            const selectedTid = overrideTenantByFlag[f.key] || tenants[0]?.id || '';
            const tenantLabel = (tid: string) => tenants.find(t => t.id === tid)?.name || tid;
            return (
              <div key={f.key} className="space-y-2 rounded-lg border border-slate-200 p-2.5 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{f.label} <span className="font-mono text-[10px] text-slate-500">({f.key})</span></div>
                    <div className="text-[11px] text-slate-500">{f.description}</div>
                  </div>
                  {canCap(role, 'ops.write') && (
                    <button type="button" onClick={async () => { await api(`/saas/platform/feature-flags/${f.key}`, 'PATCH', { enabled: !f.enabled }); notify(`${f.label} ${!f.enabled ? 'diaktifkan' : 'dinonaktifkan'}.`); await load(); }} className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${f.enabled ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                      {f.enabled ? 'ON' : 'OFF'}
                    </button>
                  )}
                </div>
                {overrides.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {overrides.map(([tid, enabled]) => (
                      <span key={tid} className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-medium text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200">
                        {tenantLabel(tid)}: <strong>{enabled ? 'ON' : 'OFF'}</strong>
                        {canCap(role, 'ops.write') && (
                          <button type="button" aria-label={`Hapus override ${tenantLabel(tid)}`} onClick={async () => { await api(`/saas/platform/feature-flags/${f.key}`, 'PATCH', { tenantOverride: { tenantId: tid, enabled: null } }); notify('Override tenant dihapus.'); await load(); }} className="ml-0.5 hover:text-rose-700">×</button>
                        )}
                      </span>
                    ))}
                  </div>
                )}
                {canCap(role, 'ops.write') && tenants.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1">
                    <select value={selectedTid} onChange={e => setOverrideTenantByFlag(prev => ({ ...prev, [f.key]: e.target.value }))} className="min-w-0 flex-1 rounded border px-1.5 py-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-950">
                      {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                    </select>
                    <button type="button" onClick={async () => { await api(`/saas/platform/feature-flags/${f.key}`, 'PATCH', { tenantOverride: { tenantId: selectedTid, enabled: true } }); notify('Override ON disimpan.'); await load(); }} className="rounded border border-emerald-400 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">Set ON</button>
                    <button type="button" onClick={async () => { await api(`/saas/platform/feature-flags/${f.key}`, 'PATCH', { tenantOverride: { tenantId: selectedTid, enabled: false } }); notify('Override OFF disimpan.'); await load(); }} className="rounded border border-rose-300 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">Set OFF</button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* AI Usage Governance & Media Storage */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-1.5 text-base font-bold"><Sparkles className="h-4 w-4 text-indigo-600" /> Tata Kelola AI Global ({aiData?.month || '-'})</h2>
          {aiData && <p className="text-xs text-slate-500">Total: <strong>{aiData.totals.totalRequests}</strong> req · <strong>{aiData.totals.totalTokens.toLocaleString('id-ID')}</strong> token · Dibatasi: <strong>{aiData.totals.throttledTenants}</strong></p>}
          <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto text-xs">
            {(aiData?.byTenant || []).map((t: any) => (
              <div key={t.tenantId} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                <div className="min-w-0 truncate"><strong>{t.tenantName}</strong> · {t.requests}/{t.limit} req ({t.utilizationPct}%)</div>
                {canCap(role, 'tenants.write') && (
                  <button type="button" onClick={() => void toggleAiThrottle(t.tenantId, t.throttled)} className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold ${t.throttled ? 'bg-amber-600 text-white' : 'border border-amber-400 text-amber-700'}`}>
                    {t.throttled ? 'Buka' : 'Throttle'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-1.5 text-base font-bold"><HardDrive className="h-4 w-4 text-indigo-600" /> Penyimpanan Media Global</h2>
          {storage && <p className="text-xs text-slate-500">Aktif: <strong>{formatBytes(storage.totals.activeBytes)}</strong> ({storage.totals.activeCount}) · Terhapus: <strong>{formatBytes(storage.totals.deletedBytes)}</strong> ({storage.totals.deletedCount})</p>}
          <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto text-xs">
            {(storage?.byTenant || []).map((t: any) => (
              <div key={t.tenantId} className="flex items-center justify-between rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                <span className="truncate font-semibold">{t.tenantName}</span>
                <span className="shrink-0 text-slate-500">{formatBytes(t.activeBytes)} ({t.activeCount} file)</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export function PlatformSecurityAuditTab({ token, role, tenants = [], notify }: TabProps) {
  const api = createPlatformApi(token);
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
  const [mfaSecret, setMfaSecret] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [recovery, setRecovery] = useState<string[]>([]);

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
      const [u, s, t, a, p, st] = await Promise.all([
        canCap(role, 'security.read') ? api(`/saas/platform/users?limit=30&q=${encodeURIComponent(userSearch)}`) : Promise.resolve({ items: [] }),
        canCap(role, 'security.read') ? api('/saas/platform/sessions') : Promise.resolve([]),
        canCap(role, 'security.read') ? api('/saas/platform/team') : Promise.resolve({ members: [], availableRoles: [] }),
        canCap(role, 'security.read') ? api(`/saas/platform/audit-logs?${auditParams(pageOverride)}`) : Promise.resolve({ items: [], totalPages: 1 }),
        canCap(role, 'security.read') ? api('/saas/platform/privacy') : Promise.resolve([]),
        api('/saas/platform/settings').catch(() => null),
      ]);
      setUsers(u?.items || []);
      setSessions(s || []);
      setTeam(t || { members: [], availableRoles: [] });
      setAudits(a?.items || []);
      setAuditTotalPages(a?.totalPages || 1);
      setPrivacy(p || []);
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

  return (
    <div className="space-y-5 text-sm">
      {/* MFA Self-Service & Global Security Policy */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-1.5 text-base font-bold"><KeyRound className="h-4 w-4 text-indigo-600" /> MFA Akun Platform Anda</h2>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <button type="button" onClick={async () => { try { const r = await api('/auth/mfa/setup', 'POST'); setMfaSecret(r.secret); notify('Secret MFA dibuat. Masukkan kode 6 digit.'); } catch (e) { notify(e instanceof Error ? e.message : 'Gagal setup MFA.', 'error'); } }} className="rounded-lg border px-3 py-1.5 font-semibold dark:border-slate-700">
              Siapkan MFA
            </button>
          </div>
          {mfaSecret && (
            <div className="mt-3 space-y-2 text-xs">
              <p className="break-all rounded bg-slate-100 p-2 font-mono dark:bg-slate-950">{mfaSecret}</p>
              <div className="flex gap-2">
                <input placeholder="Kode 6 digit" value={mfaCode} onChange={e => setMfaCode(e.target.value)} className="rounded-lg border px-2 py-1 dark:border-slate-700 dark:bg-slate-950" />
                <button type="button" onClick={async () => { try { const r = await api('/auth/mfa/confirm', 'POST', { code: mfaCode }); setRecovery(r.recoveryCodes || []); setMfaSecret(''); notify('MFA berhasil diaktifkan.'); } catch (e) { notify(e instanceof Error ? e.message : 'Kode tidak valid.', 'error'); } }} className="rounded-lg bg-indigo-900 px-3 py-1 text-white">Aktifkan</button>
              </div>
            </div>
          )}
          {recovery.length > 0 && (
            <div className="mt-2 rounded bg-amber-50 p-2 text-xs dark:bg-amber-950/30">
              <p className="font-bold">Simpan kode pemulihan:</p>
              <p className="font-mono break-words">{recovery.join('  ')}</p>
            </div>
          )}
        </section>

        {canCap(role, 'security.write') && (
          <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-1.5 text-base font-bold"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Kebijakan Keamanan Global</h2>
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
              className="mt-2 space-y-2 text-xs"
            >
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={policy.requireMfaForAdmins} onChange={e => setPolicy({ ...policy, requireMfaForAdmins: e.target.checked })} />
                Rekomendasikan / Wajibkan MFA untuk Admin Yayasan & Tim Platform
              </label>
              <label className="block">Masa Berlaku Sesi (Jam, 1–168)
                <input type="number" min={1} max={168} value={policy.sessionTtlHours} onChange={e => setPolicy({ ...policy, sessionTtlHours: e.target.value })} className="mt-0.5 w-28 rounded-lg border px-2 py-1 dark:border-slate-700 dark:bg-slate-950" />
              </label>
              <label className="block">Ops Alert Webhook HTTPS (opsional)
                <input value={policy.opsAlertWebhookUrl} onChange={e => setPolicy({ ...policy, opsAlertWebhookUrl: e.target.value })} placeholder="https://..." className="mt-0.5 w-full rounded-lg border px-2 py-1 dark:border-slate-700 dark:bg-slate-950" />
              </label>
              <button type="submit" className="rounded-lg bg-indigo-900 px-3 py-1.5 font-semibold text-white">Simpan Kebijakan</button>
            </form>
          </section>
        )}
      </div>

      {/* Internal Platform Team RBAC */}
      {canCap(role, 'security.read') && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-1.5 text-base font-bold"><Users className="h-4 w-4 text-indigo-600" /> Tim Internal Platform ({team.members.length})</h2>
          {canCap(role, 'team.write') && (
            <form
              onSubmit={async e => {
                e.preventDefault();
                try {
                  await api('/saas/platform/team', 'POST', { ...teamForm, password: teamForm.password || undefined });
                  setTeamForm({ name: '', email: '', password: '', role: 'PLATFORM_SUPPORT' });
                  notify('Anggota tim platform berhasil ditambahkan/diperbarui.');
                  await load();
                } catch (err) {
                  notify(err instanceof Error ? err.message : 'Gagal menambah anggota tim.', 'error');
                }
              }}
              className="mt-2 grid gap-2 sm:grid-cols-5 text-xs"
            >
              <input required placeholder="Nama" value={teamForm.name} onChange={e => setTeamForm({ ...teamForm, name: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
              <input required type="email" placeholder="Email" value={teamForm.email} onChange={e => setTeamForm({ ...teamForm, email: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
              <input type="password" placeholder="Password (min 12)" value={teamForm.password} onChange={e => setTeamForm({ ...teamForm, password: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
              <select value={teamForm.role} onChange={e => setTeamForm({ ...teamForm, role: e.target.value })} className="rounded-lg border px-2 py-1.5 dark:border-slate-700 dark:bg-slate-950">
                {team.availableRoles.map((r: any) => <option key={r.role} value={r.role}>{r.label}</option>)}
              </select>
              <button type="submit" className="rounded-lg bg-indigo-900 px-3 py-1.5 font-semibold text-white">Simpan Staf</button>
            </form>
          )}
          <div className="mt-3 space-y-1.5 text-xs">
            {team.members.map((m: any) => (
              <div key={m.membershipId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                <div><strong>{m.name}</strong> ({m.email}) · <span className="font-mono text-[11px]">{m.role}</span> · MFA: {m.mfaEnabled ? '✓' : '○'}</div>
                {canCap(role, 'team.write') && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      aria-label={`Ubah peran ${m.name}`}
                      value={m.role}
                      onChange={async e => {
                        try {
                          await api(`/saas/platform/team/${m.membershipId}`, 'PATCH', { role: e.target.value });
                          notify(`Peran ${m.name} diperbarui.`);
                          await load();
                        } catch (err) {
                          notify(err instanceof Error ? err.message : 'Gagal mengubah peran.', 'error');
                        }
                      }}
                      className="rounded border px-1.5 py-0.5 text-[11px] dark:border-slate-700 dark:bg-slate-900"
                    >
                      {team.availableRoles.map((r: any) => <option key={r.role} value={r.role}>{r.label}</option>)}
                    </select>
                    <button type="button" onClick={async () => { try { await api(`/saas/platform/team/${m.membershipId}`, 'PATCH', { status: m.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE' }); await load(); } catch (err) { notify(err instanceof Error ? err.message : 'Gagal mengubah status.', 'error'); } }} className="rounded border px-2 py-0.5">{m.status === 'ACTIVE' ? 'Cabut' : 'Aktifkan'}</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Global Users & Active Sessions */}
      {canCap(role, 'security.read') && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold">Direktori Pengguna Global ({users.length})</h2>
              <div className="flex gap-1.5 text-xs">
                <input value={userSearch} onChange={e => setUserSearch(e.target.value)} placeholder="Cari email/nama..." className="rounded-lg border px-2 py-1 dark:border-slate-700 dark:bg-slate-950" />
                <button type="button" onClick={() => void load()} className="rounded-lg border px-2 py-1 dark:border-slate-700">Cari</button>
              </div>
            </div>
            <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto text-xs">
              {users.map(u => (
                <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                  <div className="min-w-0 truncate">
                    <strong>{u.name}</strong> ({u.email}) · {u.activeSessionCount} sesi · {u.isActive ? 'Aktif' : 'Nonaktif'}
                  </div>
                  {canCap(role, 'security.write') && (
                    <div className="flex gap-1">
                      <button type="button" onClick={async () => { await api(`/saas/platform/users/${u.id}/revoke-sessions`, 'POST'); notify('Semua sesi user dicabut.'); await load(); }} className="rounded border px-1.5 py-0.5">Kick Sesi</button>
                      {u.isActive ? (
                        confirmDeactivateUserId === u.id ? (
                          <span className="inline-flex gap-1">
                            <button type="button" onClick={async () => { try { await api(`/saas/platform/users/${u.id}`, 'PATCH', { isActive: false }); setConfirmDeactivateUserId(null); notify('Pengguna dinonaktifkan.'); await load(); } catch (err) { setConfirmDeactivateUserId(null); notify(err instanceof Error ? err.message : 'Gagal mengubah status user.', 'error'); } }} className="rounded bg-rose-700 px-1.5 py-0.5 text-white">Ya</button>
                            <button type="button" onClick={() => setConfirmDeactivateUserId(null)} className="rounded border px-1.5 py-0.5">Batal</button>
                          </span>
                        ) : (
                          <button type="button" onClick={() => setConfirmDeactivateUserId(u.id)} className="rounded border border-rose-300 px-1.5 py-0.5 text-rose-700">Nonaktifkan</button>
                        )
                      ) : (
                        <button type="button" onClick={async () => { try { await api(`/saas/platform/users/${u.id}`, 'PATCH', { isActive: true }); notify('Pengguna diaktifkan.'); await load(); } catch (err) { notify(err instanceof Error ? err.message : 'Gagal mengubah status user.', 'error'); } }} className="rounded border border-emerald-400 px-1.5 py-0.5 text-emerald-700">Aktifkan</button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-bold">Sesi Aktif ({sessions.length})</h2>
            <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto text-xs">
              {sessions.map(s => (
                <div key={s.tokenHash} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                  <div className="min-w-0 truncate">
                    <strong>{s.userName}</strong> · {s.tenantName} ({s.role}) {s.impersonatedBy ? '· [IMPERSONASI]' : ''}
                  </div>
                  {canCap(role, 'security.write') && (
                    confirmRevokeSessionHash === s.tokenHash ? (
                      <span className="inline-flex shrink-0 gap-1">
                        <button type="button" onClick={async () => { await api(`/saas/platform/sessions/${s.tokenHash}`, 'DELETE'); setConfirmRevokeSessionHash(null); notify('Sesi dicabut.'); await load(); }} className="rounded bg-rose-700 px-2 py-0.5 text-white">Ya</button>
                        <button type="button" onClick={() => setConfirmRevokeSessionHash(null)} className="rounded border px-2 py-0.5">Batal</button>
                      </span>
                    ) : (
                      <button type="button" onClick={() => setConfirmRevokeSessionHash(s.tokenHash)} className="shrink-0 rounded border border-rose-300 px-2 py-0.5 text-rose-700">Cabut</button>
                    )
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Global Audit Log Explorer */}
      {canCap(role, 'security.read') && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold">Penjelajah Audit Log Global ({audits.length})</h2>
            <button type="button" onClick={() => void exportAuditCsv()} className="inline-flex items-center gap-1 rounded-lg bg-indigo-900 px-2.5 py-1 text-xs font-semibold text-white"><Download className="h-3.5 w-3.5" /> Ekspor CSV</button>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs sm:grid-cols-6">
            <select value={auditTenantId} onChange={e => setAuditTenantId(e.target.value)} className="rounded-lg border px-2 py-1 dark:border-slate-700 dark:bg-slate-950">
              <option value="">Semua Tenant</option>
              <option value="platform">Platform</option>
              {tenants.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <input value={auditQuery} onChange={e => setAuditQuery(e.target.value)} placeholder="Cari kata kunci..." className="rounded-lg border px-2 py-1 dark:border-slate-700 dark:bg-slate-950" />
            <input value={auditAction} onChange={e => setAuditAction(e.target.value)} placeholder="Aksi (cth: TENANT)" className="rounded-lg border px-2 py-1 dark:border-slate-700 dark:bg-slate-950" />
            <input value={auditResource} onChange={e => setAuditResource(e.target.value)} placeholder="Resource..." className="rounded-lg border px-2 py-1 dark:border-slate-700 dark:bg-slate-950" />
            <input type="date" value={auditFrom} onChange={e => setAuditFrom(e.target.value)} aria-label="Dari tanggal" className="rounded-lg border px-2 py-1 dark:border-slate-700 dark:bg-slate-950" />
            <div className="flex gap-1">
              <input type="date" value={auditTo} onChange={e => setAuditTo(e.target.value)} aria-label="Sampai tanggal" className="min-w-0 flex-1 rounded-lg border px-2 py-1 dark:border-slate-700 dark:bg-slate-950" />
              <button type="button" onClick={() => { setAuditPage(1); void load(1); }} className="rounded-lg border px-2.5 py-1 font-semibold dark:border-slate-700">Filter</button>
            </div>
          </div>
          <div className="mt-2 max-h-72 space-y-1 overflow-y-auto text-xs">
            {audits.length === 0 ? <p className="py-4 text-center text-slate-500">Tidak ada log audit sesuai filter.</p> : audits.map(l => (
              <div key={l.id} className="rounded bg-slate-50 px-2.5 py-1.5 dark:bg-slate-950">
                <span className="font-mono text-[10px] text-slate-500">{l.createdAt.slice(0, 19).replace('T', ' ')}</span> · <strong>{l.action}</strong> · {l.tenantName} · {l.userName} · <span className="text-slate-500">{l.resource}:{l.resourceId}</span>
              </div>
            ))}
          </div>
          {auditTotalPages > 1 && (
            <div className="mt-2 flex items-center justify-end gap-2 text-xs">
              <button type="button" disabled={auditPage <= 1} onClick={() => { const p = auditPage - 1; setAuditPage(p); void load(p); }} className="rounded border px-2 py-0.5 disabled:opacity-40 dark:border-slate-700">Sebelumnya</button>
              <span>Hal {auditPage} / {auditTotalPages}</span>
              <button type="button" disabled={auditPage >= auditTotalPages} onClick={() => { const p = auditPage + 1; setAuditPage(p); void load(p); }} className="rounded border px-2 py-0.5 disabled:opacity-40 dark:border-slate-700">Berikutnya</button>
            </div>
          )}
        </section>
      )}

      {/* UU PDP Privacy Oversight */}
      {canCap(role, 'security.read') && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-bold">Pengawasan Permintaan Privasi UU PDP ({privacy.length})</h2>
          <div className="mt-2 space-y-1.5 text-xs">
            {privacy.length === 0 ? <p className="text-slate-500">Belum ada permintaan privasi.</p> : privacy.map(r => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-950">
                <div><strong>{r.tenantName}</strong> · {r.kind} oleh {r.requesterName} — {r.description} ({r.status})</div>
                {canCap(role, 'security.write') && ['OPEN', 'IN_REVIEW'].includes(r.status) && (
                  <div className="flex gap-1">
                    <button type="button" onClick={async () => { await api(`/saas/platform/privacy/${r.id}`, 'PATCH', { status: 'IN_REVIEW', decision: 'Sedang ditinjau tim kepatuhan platform' }); await load(); }} className="rounded border px-2 py-0.5">Tinjau</button>
                    <button type="button" onClick={async () => { await api(`/saas/platform/privacy/${r.id}`, 'PATCH', { status: 'RESOLVED', decision: 'Diselesaikan oleh tim kepatuhan platform' }); await load(); }} className="rounded bg-emerald-700 px-2 py-0.5 text-white">Selesai</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export function PlatformSupportTab({ token, role, notify, onRefreshOverview }: TabProps) {
  const api = createPlatformApi(token);
  const [tickets, setTickets] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const load = async () => {
    try {
      const data = await api(`/saas/platform/tickets?limit=50&status=${statusFilter}&priority=${priorityFilter}&q=${encodeURIComponent(search)}`);
      setTickets(data?.items || []);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memuat tiket dukungan.', 'error');
    }
  };

  useEffect(() => {
    void load();
  }, [statusFilter, priorityFilter]);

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
      await load();
      await onRefreshOverview?.();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal mengirim balasan.', 'error');
    }
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 text-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-base font-bold"><MessageSquare className="h-4 w-4 text-indigo-600" /> Meja Dukungan Tenant ({tickets.length})</h2>
        <div className="flex flex-wrap gap-2 text-xs">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari subjek / tenant..." className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
            {['ALL', 'OPEN', 'IN_PROGRESS', 'WAITING_TENANT', 'RESOLVED', 'CLOSED'].map(s => <option key={s}>{s}</option>)}
          </select>
          <select value={priorityFilter} onChange={e => setPriorityFilter(e.target.value)} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950">
            {['ALL', 'URGENT', 'HIGH', 'MEDIUM', 'LOW'].map(p => <option key={p}>{p}</option>)}
          </select>
          <button type="button" onClick={() => void load()} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700">Muat</button>
        </div>
      </div>

      <div className="mt-3 space-y-2.5 text-xs">
        {tickets.length === 0 ? <p className="py-6 text-center text-slate-500">Tidak ada tiket sesuai filter.</p> : tickets.map(t => (
          <div key={t.id} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-bold">{t.subject} {t.slaBreached && <span className="ml-1 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] text-rose-800">SLA LEWAT</span>}</div>
                <div className="text-[11px] text-slate-500">{t.tenantName} · {t.requesterName} ({t.requesterEmail}) · {t.priority} · {t.category}</div>
                <p className="mt-1 text-slate-700 dark:text-slate-300">{t.message}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold dark:bg-slate-800">{t.status}</span>
                {canCap(role, 'support.write') && (
                  <>
                    <select
                      aria-label="Ubah prioritas tiket"
                      value={t.priority || 'MEDIUM'}
                      onChange={async e => {
                        await api(`/saas/platform/support/${t.id}`, 'PATCH', { priority: e.target.value });
                        notify('Prioritas tiket diperbarui.');
                        await load();
                      }}
                      className="rounded border px-1.5 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-950"
                    >
                      {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map(p => <option key={p}>{p}</option>)}
                    </select>
                    <select
                      aria-label="Ubah kategori tiket"
                      value={t.category || 'OTHER'}
                      onChange={async e => {
                        await api(`/saas/platform/support/${t.id}`, 'PATCH', { category: e.target.value });
                        notify('Kategori tiket diperbarui.');
                        await load();
                      }}
                      className="rounded border px-1.5 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-950"
                    >
                      {['BILLING', 'TECHNICAL', 'INTEGRATION', 'ACCOUNT', 'OTHER'].map(c => <option key={c}>{c}</option>)}
                    </select>
                    <select
                      aria-label="Ubah status tiket"
                      value={t.status}
                      onChange={async e => {
                        await api(`/saas/platform/support/${t.id}`, 'PATCH', { status: e.target.value });
                        notify('Status tiket diperbarui.');
                        await load();
                        await onRefreshOverview?.();
                      }}
                      className="rounded border px-1.5 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-950"
                    >
                      {['OPEN', 'IN_PROGRESS', 'WAITING_TENANT', 'RESOLVED', 'CLOSED'].map(s => <option key={s}>{s}</option>)}
                    </select>
                  </>
                )}
                <button type="button" onClick={() => setOpenId(openId === t.id ? null : t.id)} className="rounded border px-2 py-1 text-[11px] dark:border-slate-700">
                  {openId === t.id ? 'Tutup' : `Thread (${t.replyCount})`}
                </button>
              </div>
            </div>

            {openId === t.id && (
              <div className="mt-3 space-y-2 border-t border-slate-200 pt-2.5 dark:border-slate-800">
                {(t.replies || []).map((r: any) => (
                  <div key={r.id} className={`rounded-lg p-2 ${r.internal ? 'border border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30' : 'bg-slate-50 dark:bg-slate-950'}`}>
                    <div className="font-semibold">
                      {r.authorName} <span className="text-[10px] text-slate-500">({r.authorRole}) {r.internal ? '· Catatan Internal' : ''}</span>
                    </div>
                    <p className="mt-0.5">{r.message}</p>
                  </div>
                ))}
                {canCap(role, 'support.write') && (
                  <div className="space-y-1.5 pt-1">
                    <textarea rows={2} value={replyText} onChange={e => setReplyText(e.target.value)} placeholder="Tulis balasan ke tenant atau catatan internal..." className="w-full rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-950" />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-1.5 text-[11px]">
                        <input type="checkbox" checked={isInternal} onChange={e => setIsInternal(e.target.checked)} />
                        Catatan internal (tidak terlihat oleh tenant)
                      </label>
                      <button type="button" onClick={() => void sendReply(t.id)} className="rounded-lg bg-indigo-900 px-3 py-1 font-semibold text-white">Kirim Balasan</button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

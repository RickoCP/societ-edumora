import React, { useEffect, useState } from 'react';
import { X, ShieldAlert, KeyRound, PackageCheck, RefreshCw, Eye } from 'lucide-react';
import { canCap, createPlatformApi, formatBytes, formatIDR } from './types.ts';

interface TenantDetailDrawerProps {
  tenantId: string;
  token: string;
  role: string;
  onClose: () => void;
  onChanged: () => void;
  notify: (msg: string, type?: 'success' | 'error') => void;
  onImpersonate?: (payload: {
    token: string;
    tenantId: string;
    tenantName: string;
    schoolId: string | null;
    schoolName: string | null;
    role: string;
    reason: string;
  }) => Promise<void> | void;
}

export default function TenantDetailDrawer({
  tenantId,
  token,
  role,
  onClose,
  onChanged,
  notify,
  onImpersonate,
}: TenantDetailDrawerProps) {
  const api = createPlatformApi(token);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editTier, setEditTier] = useState('BASIC');
  const [editNotes, setEditNotes] = useState('');
  const [editLimits, setEditLimits] = useState({ maxSchools: '', maxStudents: '', maxUsers: '', aiMonthly: '' });
  const [extendDays, setExtendDays] = useState('14');
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [confirmRevokeAddonId, setConfirmRevokeAddonId] = useState<string | null>(null);
  const [confirmDeleteSsoId, setConfirmDeleteSsoId] = useState<string | null>(null);

  const [impReason, setImpReason] = useState('');
  const [impTicket, setImpTicket] = useState('');
  const [portability, setPortability] = useState<any>(null);

  const [ssoForm, setSsoForm] = useState({
    providerName: '',
    issuer: '',
    clientId: '',
    authorizationUrl: '',
    tokenUrl: '',
    redirectUri: '',
    publicKeyPem: '',
    isEnabled: true,
  });

  const load = async () => {
    setLoading(true);
    try {
      const detail = await api(`/saas/platform/tenants/${tenantId}`);
      setData(detail);
      setEditTier(detail.tenant.tier || 'BASIC');
      setEditNotes(detail.tenant.notes || '');
      setEditLimits({
        maxSchools: detail.tenant.customLimits?.maxSchools?.toString() || '',
        maxStudents: detail.tenant.customLimits?.maxStudents?.toString() || '',
        maxUsers: detail.tenant.customLimits?.maxUsers?.toString() || '',
        aiMonthly: detail.tenant.customLimits?.aiMonthly?.toString() || '',
      });
      if (detail.ssoConfigs?.[0]) {
        const c = detail.ssoConfigs[0];
        setSsoForm({
          providerName: c.providerName || '',
          issuer: c.issuer || '',
          clientId: c.clientId || '',
          authorizationUrl: c.authorizationUrl || '',
          tokenUrl: c.tokenUrl || '',
          redirectUri: c.redirectUri || '',
          publicKeyPem: '',
          isEnabled: Boolean(c.isEnabled),
        });
      }
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memuat detail tenant.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, [tenantId]);

  const patchTenant = async (payload: Record<string, unknown>, msg: string) => {
    setSaving(true);
    try {
      await api(`/saas/platform/tenants/${tenantId}`, 'PATCH', payload);
      notify(msg);
      await load();
      onChanged();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal memperbarui tenant.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOverrides = async (e: React.FormEvent) => {
    e.preventDefault();
    const customLimits: Record<string, number> = {};
    if (editLimits.maxSchools.trim()) customLimits.maxSchools = Number(editLimits.maxSchools);
    if (editLimits.maxStudents.trim()) customLimits.maxStudents = Number(editLimits.maxStudents);
    if (editLimits.maxUsers.trim()) customLimits.maxUsers = Number(editLimits.maxUsers);
    if (editLimits.aiMonthly.trim()) customLimits.aiMonthly = Number(editLimits.aiMonthly);
    await patchTenant(
      {
        tier: editTier,
        notes: editNotes,
        customLimits: Object.keys(customLimits).length > 0 ? customLimits : null,
      },
      'Perubahan paket, catatan, dan batas khusus tenant tersimpan.'
    );
  };

  const handlePortabilityPreview = async () => {
    setSaving(true);
    try {
      const res = await api(`/saas/platform/tenants/${tenantId}/portability-preview`, 'POST');
      setPortability(res);
      notify('Pratinjau portabilitas data selesai dihitung.');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Gagal menghitung pratinjau portabilitas.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleImpersonate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onImpersonate) return;
    setSaving(true);
    try {
      const res = await api('/saas/platform/impersonate', 'POST', {
        tenantId,
        reason: impReason.trim(),
        ticketId: impTicket.trim() || undefined,
      });
      await onImpersonate(res);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal memulai sesi dukungan.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveSso = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api(`/saas/platform/sso/${tenantId}`, 'PUT', {
        ...ssoForm,
        tokenUrl: ssoForm.tokenUrl || undefined,
        publicKeyPem: ssoForm.publicKeyPem.trim() || undefined,
      });
      notify('Konfigurasi SSO khusus tenant berhasil disimpan.');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menyimpan SSO tenant.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSso = async (configId: string) => {
    setSaving(true);
    try {
      await api(`/saas/platform/sso/${tenantId}/${configId}`, 'DELETE');
      setConfirmDeleteSsoId(null);
      setSsoForm({
        providerName: '',
        issuer: '',
        clientId: '',
        authorizationUrl: '',
        tokenUrl: '',
        redirectUri: '',
        publicKeyPem: '',
        isEnabled: true,
      });
      notify('Konfigurasi SSO tenant berhasil dihapus.');
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal menghapus SSO tenant.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleRevokeAddon = async (addonId: string) => {
    try {
      await api(`/saas/platform/addons/${addonId}/revoke`, 'POST');
      setConfirmRevokeAddonId(null);
      notify('Add-on tenant berhasil dicabut.');
      await load();
      onChanged();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal mencabut add-on.', 'error');
    }
  };

  const pct = (used: number, max: number) => (max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]" role="dialog" aria-modal="true" aria-label="Detail Tenant 360">
      <div className="h-full w-full max-w-3xl overflow-y-auto bg-white p-5 shadow-2xl dark:bg-[#0f172a] dark:text-slate-100">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-700 dark:text-indigo-400">Tenant 360°</p>
            <h2 className="text-lg font-bold">{data?.tenant?.name || 'Memuat tenant...'}</h2>
            {data?.tenant && (
              <p className="text-xs text-slate-500">
                Slug: <span className="font-mono">{data.tenant.slug}</span> · Status: <strong>{data.tenant.status}</strong> · Paket: <strong>{data.tenant.tier}</strong>
              </p>
            )}
          </div>
          <button type="button" onClick={onClose} className="rounded-lg border p-1.5 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800" aria-label="Tutup detail tenant">
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Memuat data tenant…</p>
        ) : !data ? (
          <p className="py-8 text-center text-sm text-rose-600">Data tenant tidak tersedia.</p>
        ) : (
          <div className="mt-4 space-y-5 text-sm">
            {/* Usage Bars */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Sekolah', used: data.usage.schools, max: data.effectiveLimits.maxSchools },
                { label: 'Siswa Aktif', used: data.usage.students, max: data.effectiveLimits.maxStudents },
                { label: 'Pengguna', used: data.usage.users, max: data.effectiveLimits.maxUsers },
                { label: 'AI Bulan Ini', used: data.usage.aiUsedThisMonth, max: data.effectiveLimits.aiMonthly },
              ].map(m => (
                <div key={m.label} className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
                  <div className="text-[11px] text-slate-500">{m.label}</div>
                  <div className="mt-0.5 text-sm font-bold">{m.used} / {m.max}</div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className={`h-full rounded-full ${pct(m.used, m.max) >= 90 ? 'bg-rose-600' : 'bg-indigo-600'}`} style={{ width: `${pct(m.used, m.max)}%` }} />
                  </div>
                </div>
              ))}
            </section>
            <p className="text-xs text-slate-500">
              Penyimpanan Media: <strong>{formatBytes(data.usage.storageBytes)}</strong> ({data.usage.mediaCount} berkas) · Akhir Periode Langganan:{' '}
              <strong>{data.subscription?.periodEnd ? new Date(data.subscription.periodEnd).toLocaleDateString('id-ID') : '-'}</strong>
            </p>

            {/* Quick actions & Overrides */}
            {canCap(role, 'tenants.write') && (
              <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h3 className="font-bold">Kontrol Langganan & Batas Khusus</h3>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <input type="number" min={1} max={365} value={extendDays} onChange={e => setExtendDays(e.target.value)} className="w-20 rounded-lg border px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" aria-label="Jumlah hari perpanjangan" />
                  <button type="button" disabled={saving} onClick={() => void patchTenant({ extendTrialDays: Number(extendDays) || 14 }, `Periode diperpanjang +${extendDays} hari.`)} className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white">
                    Perpanjang +{extendDays} Hari
                  </button>
                  <button type="button" disabled={saving} onClick={() => void patchTenant({ aiThrottled: !data.tenant.aiThrottled }, data.tenant.aiThrottled ? 'Pembatasan AI dicabut.' : 'AI tenant dibatasi sementara.')} className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${data.tenant.aiThrottled ? 'bg-amber-600 text-white' : 'border border-amber-500 text-amber-700 dark:text-amber-300'}`}>
                    {data.tenant.aiThrottled ? 'Cabut Throttle AI' : 'Throttle AI'}
                  </button>
                  {data.tenant.archivedAt ? (
                    <button type="button" disabled={saving} onClick={() => void patchTenant({ restore: true }, 'Tenant berhasil dipulihkan.')} className="rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white">
                      Pulihkan Arsip
                    </button>
                  ) : !confirmArchive ? (
                    <button type="button" onClick={() => setConfirmArchive(true)} className="rounded-lg border border-rose-400 px-3 py-1.5 text-xs font-semibold text-rose-700">
                      Arsipkan Tenant
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2 py-1 text-xs dark:bg-rose-950/50">
                      <span className="text-rose-700 dark:text-rose-300">Yakin arsipkan?</span>
                      <button type="button" onClick={() => { setConfirmArchive(false); void patchTenant({ archive: true }, 'Tenant diarsipkan (retensi 90 hari).'); }} className="rounded bg-rose-700 px-2 py-0.5 font-semibold text-white">Ya</button>
                      <button type="button" onClick={() => setConfirmArchive(false)} className="rounded border px-2 py-0.5">Batal</button>
                    </span>
                  )}
                </div>

                <form onSubmit={handleSaveOverrides} className="mt-4 space-y-2.5">
                  <div className="grid gap-2 sm:grid-cols-5">
                    <label className="text-[11px] sm:col-span-1">Paket
                      <select value={editTier} onChange={e => setEditTier(e.target.value)} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900">
                        {['BASIC', 'PRO', 'FOUNDATION', 'ENTERPRISE'].map(p => <option key={p}>{p}</option>)}
                      </select>
                    </label>
                    <label className="text-[11px]">Batas Sekolah
                      <input type="number" placeholder="Default" value={editLimits.maxSchools} onChange={e => setEditLimits({ ...editLimits, maxSchools: e.target.value })} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" />
                    </label>
                    <label className="text-[11px]">Batas Siswa
                      <input type="number" placeholder="Default" value={editLimits.maxStudents} onChange={e => setEditLimits({ ...editLimits, maxStudents: e.target.value })} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" />
                    </label>
                    <label className="text-[11px]">Batas User
                      <input type="number" placeholder="Default" value={editLimits.maxUsers} onChange={e => setEditLimits({ ...editLimits, maxUsers: e.target.value })} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" />
                    </label>
                    <label className="text-[11px]">Batas AI/bln
                      <input type="number" placeholder="Default" value={editLimits.aiMonthly} onChange={e => setEditLimits({ ...editLimits, aiMonthly: e.target.value })} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" />
                    </label>
                  </div>
                  <label className="block text-[11px]">Catatan Internal Tim Platform
                    <textarea rows={2} value={editNotes} onChange={e => setEditNotes(e.target.value)} className="mt-0.5 w-full rounded-lg border px-2 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900" placeholder="Catatan SLA, kontrak B2B, PIC yayasan..." />
                  </label>
                  <button type="submit" disabled={saving} className="rounded-lg bg-indigo-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800">
                    Simpan Pengaturan Tenant
                  </button>
                </form>
              </section>
            )}

            {/* Audited Break-Glass Impersonation */}
            {canCap(role, 'impersonate') && onImpersonate && (
              <section className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 dark:border-amber-800 dark:bg-amber-950/30">
                <h3 className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-300">
                  <Eye className="h-4 w-4" /> Masuk Mode Dukungan (Impersonasi Baca-Saja)
                </h3>
                <p className="mt-0.5 text-xs text-amber-800 dark:text-amber-200/80">
                  Sesi terbatas 30 menit, bersifat <strong>read-only</strong>, dan tercatat di log audit platform maupun tenant.
                </p>
                <form onSubmit={handleImpersonate} className="mt-3 grid gap-2 sm:grid-cols-3">
                  <input required minLength={8} value={impReason} onChange={e => setImpReason(e.target.value)} placeholder="Alasan wajib (min 8 karakter)" className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs sm:col-span-2 dark:border-amber-700 dark:bg-slate-900" />
                  <input value={impTicket} onChange={e => setImpTicket(e.target.value)} placeholder="ID Tiket (opsional)" className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs dark:border-amber-700 dark:bg-slate-900" />
                  <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white sm:col-span-3 sm:w-fit">
                    <ShieldAlert className="h-3.5 w-3.5" /> Mulai Sesi Dukungan Ter-audit
                  </button>
                </form>
              </section>
            )}

            {/* Portability Dry-Run */}
            {canCap(role, 'ops.write') && (
              <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-1.5 font-bold"><PackageCheck className="h-4 w-4 text-indigo-600" /> Pratinjau Portabilitas Dedicated Cell</h3>
                    <p className="text-xs text-slate-500">Hitung jumlah baris dan berkas media tenant tanpa menulis ke disk.</p>
                  </div>
                  <button type="button" disabled={saving} onClick={() => void handlePortabilityPreview()} className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold dark:border-slate-700">
                    <RefreshCw className="h-3.5 w-3.5" /> Hitung Dry-Run
                  </button>
                </div>
                {portability && (
                  <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-900">
                    <p>Total Baris: <strong>{portability.totalRows}</strong> · Tabel Berisi Data: <strong>{portability.tablesWithData}</strong> · Media: <strong>{portability.mediaCount}</strong> ({formatBytes(portability.totalMediaBytes)}) · Siap Migrasi: <strong>{portability.readyForDedicatedCell ? 'Ya' : 'Tidak'}</strong></p>
                  </div>
                )}
              </section>
            )}

            {/* Schools & Onboarding */}
            <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <h3 className="font-bold">Sekolah & Kesiapan Onboarding ({data.schools.length})</h3>
              <div className="mt-2 space-y-2">
                {data.schools.map((s: any) => (
                  <div key={s.id} className="rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-900">
                    <div className="font-semibold">{s.name} ({s.level} · NPSN: {s.npsn})</div>
                    <div className="text-slate-500">{s.studentsCount} siswa · {s.classroomsCount} rombel</div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {s.onboarding.map((st: any) => (
                        <span key={st.id} className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${st.done ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                          {st.done ? '✓' : '○'} {st.label}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Admins & Domains */}
            <section className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h3 className="font-bold">Admin Tenant ({(data.admins || []).length})</h3>
                <div className="mt-2 space-y-1.5 text-xs">
                  {(data.admins || []).length === 0 ? <p className="text-slate-500">Belum ada admin aktif.</p> : (data.admins || []).map((adm: any) => (
                    <div key={adm.membershipId} className="rounded-lg bg-slate-50 p-2 dark:bg-slate-900">
                      <div className="font-semibold">{adm.name} <span className="font-mono text-[10px] text-slate-500">({adm.role})</span></div>
                      <div className="text-[11px] text-slate-500">{adm.email} · {adm.activeSessions} sesi aktif</div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h3 className="font-bold">Domain Kustom ({(data.domains || []).length})</h3>
                <div className="mt-2 space-y-1.5 text-xs">
                  {(data.domains || []).length === 0 ? <p className="text-slate-500">Belum ada domain kustom.</p> : (data.domains || []).map((dom: any) => (
                    <div key={dom.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2 dark:bg-slate-900">
                      <span className="font-mono">{dom.domain}</span>
                      <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold dark:bg-slate-800">{dom.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Add-ons & Invoices */}
            <section className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h3 className="font-bold">Add-on Tenant ({data.addons.length})</h3>
                <div className="mt-2 space-y-1.5 text-xs">
                  {data.addons.length === 0 ? <p className="text-slate-500">Belum ada add-on.</p> : data.addons.map((a: any) => (
                    <div key={a.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-900">
                      <div>
                        <div className="font-semibold">{a.kind} +{a.quantity}</div>
                        <div className="text-[11px] text-slate-500">{a.revokedAt ? 'Dicabut' : `s/d ${a.expiresAt.slice(0, 10)}`}</div>
                      </div>
                      {!a.revokedAt && canCap(role, 'billing.write') && (
                        confirmRevokeAddonId === a.id ? (
                          <span className="inline-flex gap-1">
                            <button type="button" onClick={() => void handleRevokeAddon(a.id)} className="rounded bg-rose-700 px-2 py-0.5 text-[11px] text-white">Ya</button>
                            <button type="button" onClick={() => setConfirmRevokeAddonId(null)} className="rounded border px-2 py-0.5 text-[11px]">Batal</button>
                          </span>
                        ) : (
                          <button type="button" onClick={() => setConfirmRevokeAddonId(a.id)} className="rounded border border-rose-300 px-2 py-0.5 text-[11px] text-rose-700">Cabut</button>
                        )
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h3 className="font-bold">Tagihan Terakhir ({data.invoices.length})</h3>
                <div className="mt-2 space-y-1.5 text-xs">
                  {data.invoices.length === 0 ? <p className="text-slate-500">Belum ada tagihan.</p> : data.invoices.slice(0, 5).map((inv: any) => (
                    <div key={inv.id} className="flex items-center justify-between rounded-lg bg-slate-50 p-2 dark:bg-slate-900">
                      <div>
                        <div className="font-semibold">{inv.plan} · {formatIDR(inv.amount)}</div>
                        <div className="text-[11px] text-slate-500">{inv.createdAt.slice(0, 10)}</div>
                      </div>
                      <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold dark:bg-slate-800">{inv.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Tickets & Privacy Requests */}
            <section className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h3 className="font-bold">Tiket Dukungan ({(data.tickets || []).length})</h3>
                <div className="mt-2 space-y-1.5 text-xs">
                  {(data.tickets || []).length === 0 ? <p className="text-slate-500">Tidak ada tiket.</p> : (data.tickets || []).slice(0, 5).map((tk: any) => (
                    <div key={tk.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-900">
                      <span className="truncate font-medium">{tk.subject}</span>
                      <span className="shrink-0 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold dark:bg-slate-800">{tk.status}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h3 className="font-bold">Permintaan Privasi UU PDP ({(data.privacyRequests || []).length})</h3>
                <div className="mt-2 space-y-1.5 text-xs">
                  {(data.privacyRequests || []).length === 0 ? <p className="text-slate-500">Tidak ada permintaan.</p> : (data.privacyRequests || []).slice(0, 5).map((pr: any) => (
                    <div key={pr.id} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-900">
                      <span className="truncate">{pr.kind}: {pr.description}</span>
                      <span className="shrink-0 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold dark:bg-slate-800">{pr.status}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Per-Tenant Multi-IdP SSO */}
            {canCap(role, 'security.write') && (
              <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                <h3 className="flex items-center gap-1.5 font-bold"><KeyRound className="h-4 w-4 text-indigo-600" /> Konfigurasi Multi-IdP SSO Khusus Tenant</h3>
                <p className="text-xs text-slate-500">Opsional untuk paket ENTERPRISE. Kosongkan PEM jika hanya memperbarui URL/nama.</p>
                {(data.ssoConfigs || []).length > 0 && (
                  <div className="mt-2 space-y-1.5 text-xs">
                    {data.ssoConfigs.map((cfg: any) => (
                      <div key={cfg.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 dark:bg-slate-900">
                        <div>
                          <strong>{cfg.providerName}</strong> · <span className="font-mono text-[11px]">{cfg.issuer}</span> ({cfg.isEnabled ? 'Aktif' : 'Nonaktif'})
                        </div>
                        {confirmDeleteSsoId === cfg.id ? (
                          <span className="inline-flex gap-1">
                            <button type="button" onClick={() => void handleDeleteSso(cfg.id)} className="rounded bg-rose-700 px-2 py-0.5 text-[11px] text-white">Ya</button>
                            <button type="button" onClick={() => setConfirmDeleteSsoId(null)} className="rounded border px-2 py-0.5 text-[11px]">Batal</button>
                          </span>
                        ) : (
                          <button type="button" onClick={() => setConfirmDeleteSsoId(cfg.id)} className="rounded border border-rose-300 px-2 py-0.5 text-[11px] text-rose-700">Hapus SSO</button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <form onSubmit={handleSaveSso} className="mt-3 grid gap-2 sm:grid-cols-2 text-xs">
                  <input required placeholder="Nama Penyedia (cth: Google Workspace)" value={ssoForm.providerName} onChange={e => setSsoForm({ ...ssoForm, providerName: e.target.value })} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
                  <input required placeholder="Client ID" value={ssoForm.clientId} onChange={e => setSsoForm({ ...ssoForm, clientId: e.target.value })} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
                  <input required placeholder="Issuer URL (https://...)" value={ssoForm.issuer} onChange={e => setSsoForm({ ...ssoForm, issuer: e.target.value })} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
                  <input required placeholder="Authorization URL (https://...)" value={ssoForm.authorizationUrl} onChange={e => setSsoForm({ ...ssoForm, authorizationUrl: e.target.value })} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
                  <input placeholder="Token URL (https://...)" value={ssoForm.tokenUrl} onChange={e => setSsoForm({ ...ssoForm, tokenUrl: e.target.value })} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
                  <input required placeholder="Redirect URI (https://...)" value={ssoForm.redirectUri} onChange={e => setSsoForm({ ...ssoForm, redirectUri: e.target.value })} className="rounded-lg border px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-900" />
                  <textarea rows={3} placeholder="RSA Public Key PEM (min 2048-bit)" value={ssoForm.publicKeyPem} onChange={e => setSsoForm({ ...ssoForm, publicKeyPem: e.target.value })} className="rounded-lg border px-2.5 py-1.5 font-mono sm:col-span-2 dark:border-slate-700 dark:bg-slate-900" />
                  <label className="flex items-center gap-2 sm:col-span-2">
                    <input type="checkbox" checked={ssoForm.isEnabled} onChange={e => setSsoForm({ ...ssoForm, isEnabled: e.target.checked })} /> Aktifkan SSO tenant ini
                  </label>
                  <button type="submit" disabled={saving} className="w-fit rounded-lg bg-indigo-900 px-3.5 py-1.5 font-semibold text-white">Simpan Konfigurasi SSO</button>
                </form>
              </section>
            )}

            {/* Recent Audit Logs */}
            <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <h3 className="font-bold">Aktivitas Audit Terakhir ({(data.recentAuditLogs || []).length})</h3>
              <div className="mt-2 max-h-48 space-y-1 overflow-y-auto text-xs">
                {(data.recentAuditLogs || []).length === 0 ? <p className="text-slate-500">Belum ada log audit.</p> : (data.recentAuditLogs || []).map((l: any) => (
                  <div key={l.id} className="rounded bg-slate-50 px-2.5 py-1.5 dark:bg-slate-900">
                    <span className="font-mono text-[10px] text-slate-500">{l.createdAt.slice(0, 19).replace('T', ' ')}</span> · <strong>{l.action}</strong> · {l.userName} ({l.resource}:{l.resourceId})
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

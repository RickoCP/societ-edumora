import React, { useEffect, useState } from 'react';
import { X, ShieldAlert, KeyRound, PackageCheck, RefreshCw, Eye } from 'lucide-react';
import { canCap, createPlatformApi, formatBytes, formatIDR } from './types.ts';
import {
  fieldCls,
  formatShortDate,
  primaryBtnCls,
  SchoolCardThumb,
  secondaryBtnCls,
} from '../yayasan/YayasanVisuals.tsx';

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
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Detail Tenant 360"
      onClick={e => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="h-full w-full max-w-3xl overflow-y-auto bg-[#F4F3FB] p-4 shadow-2xl sm:p-6 dark:bg-[#0B1120] dark:text-slate-100">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
          <div className="flex min-w-0 items-center gap-3">
            <SchoolCardThumb level="SD" className="h-12 w-14 shrink-0 rounded-xl" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-[#5B2ED6] dark:text-violet-400">Tenant 360°</p>
              <h2 className="truncate text-lg font-bold text-slate-900 dark:text-white">
                {data?.tenant?.name || 'Memuat tenant...'}
              </h2>
              {data?.tenant && (
                <p className="truncate text-xs text-slate-500">
                  <span className="font-mono">{data.tenant.slug}</span> · {data.tenant.status} · Paket {data.tenant.tier}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-white text-slate-600 hover:bg-indigo-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
            aria-label="Tutup detail tenant"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="mt-4 rounded-2xl border border-indigo-100 bg-white py-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-[#141C2B]">
            Memuat data tenant…
          </div>
        ) : !data ? (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-white py-10 text-center text-sm text-rose-600 dark:border-rose-900 dark:bg-[#141C2B]">
            Data tenant tidak tersedia.
          </div>
        ) : (
          <div className="mt-4 space-y-4 text-sm">
            {/* Usage Bars */}
            <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Sekolah', used: data.usage.schools, max: data.effectiveLimits.maxSchools },
                { label: 'Siswa Aktif', used: data.usage.students, max: data.effectiveLimits.maxStudents },
                { label: 'Pengguna', used: data.usage.users, max: data.effectiveLimits.maxUsers },
                { label: 'AI Bulan Ini', used: data.usage.aiUsedThisMonth, max: data.effectiveLimits.aiMonthly },
              ].map(m => (
                <div key={m.label} className="rounded-2xl border border-indigo-100/90 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
                  <div className="text-[11px] font-medium text-slate-500">{m.label}</div>
                  <div className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums dark:text-white">
                    {m.used} / {m.max}
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-indigo-50 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full ${pct(m.used, m.max) >= 90 ? 'bg-rose-600' : 'bg-[#5B2ED6]'}`}
                      style={{ width: `${pct(m.used, m.max)}%` }}
                    />
                  </div>
                </div>
              ))}
            </section>

            <p className="px-1 text-xs text-slate-600 tabular-nums dark:text-slate-400">
              Penyimpanan Media: <strong>{formatBytes(data.usage.storageBytes)}</strong> ({data.usage.mediaCount} berkas) · Akhir Periode:{' '}
              <strong>{data.subscription?.periodEnd ? formatShortDate(data.subscription.periodEnd) : '-'}</strong>
            </p>

            {/* Quick actions & Overrides */}
            {canCap(role, 'tenants.write') && (
              <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Kontrol Langganan & Batas Khusus</h3>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={extendDays}
                    onChange={e => setExtendDays(e.target.value)}
                    className="w-20 rounded-xl border border-indigo-100 px-2.5 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-900"
                    aria-label="Jumlah hari perpanjangan"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void patchTenant({ extendTrialDays: Number(extendDays) || 14 }, `Periode diperpanjang +${extendDays} hari.`)}
                    className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    Perpanjang +{extendDays} Hari
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void patchTenant({ aiThrottled: !data.tenant.aiThrottled }, data.tenant.aiThrottled ? 'Pembatasan AI dicabut.' : 'AI tenant dibatasi sementara.')}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                      data.tenant.aiThrottled
                        ? 'bg-amber-600 text-white'
                        : 'border border-amber-400 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {data.tenant.aiThrottled ? 'Cabut Throttle AI' : 'Throttle AI'}
                  </button>
                  {data.tenant.archivedAt ? (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void patchTenant({ restore: true }, 'Tenant berhasil dipulihkan.')}
                      className="rounded-xl bg-[#5B2ED6] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      Pulihkan Arsip
                    </button>
                  ) : !confirmArchive ? (
                    <button
                      type="button"
                      onClick={() => setConfirmArchive(true)}
                      className="rounded-xl border border-rose-300 px-3.5 py-2 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:text-rose-300 cursor-pointer"
                    >
                      Arsipkan Tenant
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-2.5 py-1.5 text-xs dark:bg-rose-950/50">
                      <span className="text-rose-700 dark:text-rose-300">Yakin arsipkan?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmArchive(false);
                          void patchTenant({ archive: true }, 'Tenant diarsipkan (retensi 90 hari).');
                        }}
                        className="rounded-lg bg-rose-700 px-2.5 py-0.5 font-semibold text-white cursor-pointer"
                      >
                        Ya
                      </button>
                      <button type="button" onClick={() => setConfirmArchive(false)} className="rounded-lg border px-2 py-0.5 cursor-pointer">Batal</button>
                    </span>
                  )}
                </div>

                <form onSubmit={handleSaveOverrides} className="mt-4 space-y-3">
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300 sm:col-span-1">
                      Paket
                      <select value={editTier} onChange={e => setEditTier(e.target.value)} className={fieldCls + ' !mt-0.5 !py-1.5 !text-xs'}>
                        {['BASIC', 'PRO', 'FOUNDATION', 'ENTERPRISE'].map(p => <option key={p}>{p}</option>)}
                      </select>
                    </label>
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      Batas Sekolah
                      <input type="number" placeholder="Default" value={editLimits.maxSchools} onChange={e => setEditLimits({ ...editLimits, maxSchools: e.target.value })} className={fieldCls + ' !mt-0.5 !py-1.5 !text-xs font-mono'} />
                    </label>
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      Batas Siswa
                      <input type="number" placeholder="Default" value={editLimits.maxStudents} onChange={e => setEditLimits({ ...editLimits, maxStudents: e.target.value })} className={fieldCls + ' !mt-0.5 !py-1.5 !text-xs font-mono'} />
                    </label>
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      Batas User
                      <input type="number" placeholder="Default" value={editLimits.maxUsers} onChange={e => setEditLimits({ ...editLimits, maxUsers: e.target.value })} className={fieldCls + ' !mt-0.5 !py-1.5 !text-xs font-mono'} />
                    </label>
                    <label className="text-[11px] font-medium text-slate-600 dark:text-slate-300">
                      Batas AI/bln
                      <input type="number" placeholder="Default" value={editLimits.aiMonthly} onChange={e => setEditLimits({ ...editLimits, aiMonthly: e.target.value })} className={fieldCls + ' !mt-0.5 !py-1.5 !text-xs font-mono'} />
                    </label>
                  </div>
                  <label className="block text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    Catatan Internal Tim Platform
                    <textarea rows={2} value={editNotes} onChange={e => setEditNotes(e.target.value)} className={fieldCls + ' !mt-0.5 !py-2 !text-xs'} placeholder="Catatan SLA, kontrak B2B, PIC yayasan..." />
                  </label>
                  <button type="submit" disabled={saving} className={primaryBtnCls + ' !min-h-[38px] !text-xs'}>
                    Simpan Pengaturan Tenant
                  </button>
                </form>
              </section>
            )}

            {/* Audited Break-Glass Impersonation */}
            {canCap(role, 'impersonate') && onImpersonate && (
              <section className="rounded-2xl border border-amber-300 bg-amber-50/80 p-4 dark:border-amber-800 dark:bg-amber-950/30">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-amber-900 dark:text-amber-300">
                  <Eye className="h-4 w-4" /> Masuk Mode Dukungan (Impersonasi Baca-Saja)
                </h3>
                <p className="mt-0.5 text-xs text-amber-800 dark:text-amber-200/80">
                  Sesi terbatas 30 menit, bersifat <strong>read-only</strong>, dan tercatat di log audit platform maupun tenant.
                </p>
                <form onSubmit={handleImpersonate} className="mt-3 grid gap-2 sm:grid-cols-3">
                  <input required minLength={8} value={impReason} onChange={e => setImpReason(e.target.value)} placeholder="Alasan wajib (min 8 karakter)" className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs sm:col-span-2 dark:border-amber-700 dark:bg-slate-900" />
                  <input value={impTicket} onChange={e => setImpTicket(e.target.value)} placeholder="ID Tiket (opsional)" className="rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs dark:border-amber-700 dark:bg-slate-900" />
                  <button type="submit" disabled={saving} className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 sm:col-span-3 sm:w-fit cursor-pointer">
                    <ShieldAlert className="h-3.5 w-3.5" /> Mulai Sesi Dukungan Ter-audit
                  </button>
                </form>
              </section>
            )}

            {/* Portability Dry-Run */}
            {canCap(role, 'ops.write') && (
              <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                      <PackageCheck className="h-4 w-4 text-[#5B2ED6]" /> Pratinjau Portabilitas Dedicated Cell
                    </h3>
                    <p className="text-xs text-slate-500">Hitung jumlah baris dan berkas media tenant tanpa menulis ke disk.</p>
                  </div>
                  <button type="button" disabled={saving} onClick={() => void handlePortabilityPreview()} className={secondaryBtnCls + ' !min-h-[36px] !text-xs'}>
                    <RefreshCw className="h-3.5 w-3.5" /> Hitung Dry-Run
                  </button>
                </div>
                {portability && (
                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs tabular-nums dark:bg-slate-900">
                    Total Baris: <strong>{portability.totalRows}</strong> · Tabel Berisi Data: <strong>{portability.tablesWithData}</strong> · Media: <strong>{portability.mediaCount}</strong> ({formatBytes(portability.totalMediaBytes)}) · Siap Migrasi: <strong>{portability.readyForDedicatedCell ? 'Ya' : 'Tidak'}</strong>
                  </div>
                )}
              </section>
            )}

            {/* Schools & Onboarding */}
            <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Sekolah & Kesiapan Onboarding ({data.schools.length})
              </h3>
              <div className="mt-2.5 space-y-2">
                {data.schools.map((s: any) => (
                  <div key={s.id} className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-900/70">
                    <div className="font-bold text-slate-900 dark:text-white">{s.name} ({s.level} · NPSN: {s.npsn})</div>
                    <div className="text-slate-500 tabular-nums">{s.studentsCount} siswa · {s.classroomsCount} rombel</div>
                    <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                      {s.onboarding.map((st: any) => (
                        <span
                          key={st.id}
                          className={st.done ? 'font-semibold text-emerald-700 dark:text-emerald-400' : 'text-slate-500'}
                        >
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
              <div className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Admin Tenant ({(data.admins || []).length})</h3>
                <div className="mt-2 space-y-1.5 text-xs">
                  {(data.admins || []).length === 0 ? (
                    <p className="text-slate-500">Belum ada admin aktif.</p>
                  ) : (
                    (data.admins || []).map((adm: any) => (
                      <div key={adm.membershipId} className="rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                        <div className="font-semibold text-slate-900 dark:text-white">
                          {adm.name} <span className="font-mono text-[10px] text-slate-500">({adm.role})</span>
                        </div>
                        <div className="text-[11px] text-slate-500">{adm.email} · {adm.activeSessions} sesi aktif</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Domain Kustom ({(data.domains || []).length})</h3>
                <div className="mt-2 space-y-1.5 text-xs">
                  {(data.domains || []).length === 0 ? (
                    <p className="text-slate-500">Belum ada domain kustom.</p>
                  ) : (
                    (data.domains || []).map((dom: any) => (
                      <div key={dom.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                        <span className="font-mono">{dom.domain}</span>
                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">{dom.status}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>

            {/* Add-ons & Invoices */}
            <section className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Add-on Tenant ({data.addons.length})</h3>
                <div className="mt-2 space-y-1.5 text-xs">
                  {data.addons.length === 0 ? (
                    <p className="text-slate-500">Belum ada add-on.</p>
                  ) : (
                    data.addons.map((a: any) => (
                      <div key={a.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                        <div>
                          <div className="font-semibold">{a.kind} +{a.quantity}</div>
                          <div className="text-[11px] text-slate-500">{a.revokedAt ? 'Dicabut' : `s/d ${a.expiresAt.slice(0, 10)}`}</div>
                        </div>
                        {!a.revokedAt && canCap(role, 'billing.write') && (
                          confirmRevokeAddonId === a.id ? (
                            <span className="inline-flex gap-1">
                              <button type="button" onClick={() => void handleRevokeAddon(a.id)} className="rounded-lg bg-rose-700 px-2 py-0.5 text-[11px] text-white cursor-pointer">Ya</button>
                              <button type="button" onClick={() => setConfirmRevokeAddonId(null)} className="rounded-lg border px-2 py-0.5 text-[11px] cursor-pointer">Batal</button>
                            </span>
                          ) : (
                            <button type="button" onClick={() => setConfirmRevokeAddonId(a.id)} className="rounded-lg border border-rose-200 px-2 py-0.5 text-[11px] font-semibold text-rose-700 cursor-pointer">Cabut</button>
                          )
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Tagihan Terakhir ({data.invoices.length})</h3>
                <div className="mt-2 space-y-1.5 text-xs">
                  {data.invoices.length === 0 ? (
                    <p className="text-slate-500">Belum ada tagihan.</p>
                  ) : (
                    data.invoices.slice(0, 5).map((inv: any) => (
                      <div key={inv.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                        <div>
                          <div className="font-semibold tabular-nums">{inv.plan} · {formatIDR(inv.amount)}</div>
                          <div className="text-[11px] text-slate-500">{inv.createdAt.slice(0, 10)}</div>
                        </div>
                        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">{inv.status}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>

            {/* Tickets & Privacy Requests */}
            <section className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Tiket Dukungan ({(data.tickets || []).length})</h3>
                <div className="mt-2 space-y-1.5 text-xs">
                  {(data.tickets || []).length === 0 ? (
                    <p className="text-slate-500">Tidak ada tiket.</p>
                  ) : (
                    (data.tickets || []).slice(0, 5).map((tk: any) => (
                      <div key={tk.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                        <span className="truncate font-medium">{tk.subject}</span>
                        <span className="shrink-0 text-[10px] font-bold text-slate-600 dark:text-slate-300">{tk.status}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Permintaan Privasi UU PDP ({(data.privacyRequests || []).length})</h3>
                <div className="mt-2 space-y-1.5 text-xs">
                  {(data.privacyRequests || []).length === 0 ? (
                    <p className="text-slate-500">Tidak ada permintaan.</p>
                  ) : (
                    (data.privacyRequests || []).slice(0, 5).map((pr: any) => (
                      <div key={pr.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                        <span className="truncate">{pr.kind}: {pr.description}</span>
                        <span className="shrink-0 text-[10px] font-bold text-slate-600 dark:text-slate-300">{pr.status}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>

            {/* Per-Tenant Multi-IdP SSO */}
            {canCap(role, 'security.write') && (
              <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                  <KeyRound className="h-4 w-4 text-[#5B2ED6]" /> Konfigurasi Multi-IdP SSO Khusus Tenant
                </h3>
                <p className="text-xs text-slate-500">Opsional untuk paket ENTERPRISE. Kosongkan PEM jika hanya memperbarui URL/nama.</p>
                {(data.ssoConfigs || []).length > 0 && (
                  <div className="mt-2.5 space-y-1.5 text-xs">
                    {data.ssoConfigs.map((cfg: any) => (
                      <div key={cfg.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900/70">
                        <div>
                          <strong>{cfg.providerName}</strong> · <span className="font-mono text-[11px]">{cfg.issuer}</span> ({cfg.isEnabled ? 'Aktif' : 'Nonaktif'})
                        </div>
                        {confirmDeleteSsoId === cfg.id ? (
                          <span className="inline-flex gap-1">
                            <button type="button" onClick={() => void handleDeleteSso(cfg.id)} className="rounded-lg bg-rose-700 px-2 py-0.5 text-[11px] text-white cursor-pointer">Ya</button>
                            <button type="button" onClick={() => setConfirmDeleteSsoId(null)} className="rounded-lg border px-2 py-0.5 text-[11px] cursor-pointer">Batal</button>
                          </span>
                        ) : (
                          <button type="button" onClick={() => setConfirmDeleteSsoId(cfg.id)} className="rounded-lg border border-rose-200 px-2 py-0.5 text-[11px] font-semibold text-rose-700 cursor-pointer">Hapus SSO</button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                <form onSubmit={handleSaveSso} className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                  <input required placeholder="Nama Penyedia (cth: Google Workspace)" value={ssoForm.providerName} onChange={e => setSsoForm({ ...ssoForm, providerName: e.target.value })} className={fieldCls + ' !mt-0 !py-2 !text-xs'} />
                  <input required placeholder="Client ID" value={ssoForm.clientId} onChange={e => setSsoForm({ ...ssoForm, clientId: e.target.value })} className={fieldCls + ' !mt-0 !py-2 !text-xs'} />
                  <input required placeholder="Issuer URL (https://...)" value={ssoForm.issuer} onChange={e => setSsoForm({ ...ssoForm, issuer: e.target.value })} className={fieldCls + ' !mt-0 !py-2 !text-xs'} />
                  <input required placeholder="Authorization URL (https://...)" value={ssoForm.authorizationUrl} onChange={e => setSsoForm({ ...ssoForm, authorizationUrl: e.target.value })} className={fieldCls + ' !mt-0 !py-2 !text-xs'} />
                  <input placeholder="Token URL (https://...)" value={ssoForm.tokenUrl} onChange={e => setSsoForm({ ...ssoForm, tokenUrl: e.target.value })} className={fieldCls + ' !mt-0 !py-2 !text-xs'} />
                  <input required placeholder="Redirect URI (https://...)" value={ssoForm.redirectUri} onChange={e => setSsoForm({ ...ssoForm, redirectUri: e.target.value })} className={fieldCls + ' !mt-0 !py-2 !text-xs'} />
                  <textarea rows={3} placeholder="RSA Public Key PEM (min 2048-bit)" value={ssoForm.publicKeyPem} onChange={e => setSsoForm({ ...ssoForm, publicKeyPem: e.target.value })} className={fieldCls + ' !mt-0 !py-2 font-mono !text-xs sm:col-span-2'} />
                  <label className="flex cursor-pointer items-center gap-2 sm:col-span-2">
                    <input type="checkbox" checked={ssoForm.isEnabled} onChange={e => setSsoForm({ ...ssoForm, isEnabled: e.target.checked })} className="accent-[#5B2ED6]" /> Aktifkan SSO tenant ini
                  </label>
                  <button type="submit" disabled={saving} className={primaryBtnCls + ' !min-h-[38px] !text-xs w-fit'}>
                    Simpan Konfigurasi SSO
                  </button>
                </form>
              </section>
            )}

            {/* Recent Audit Logs */}
            <section className="rounded-2xl border border-indigo-100/90 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Aktivitas Audit Terakhir ({(data.recentAuditLogs || []).length})
              </h3>
              <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto text-xs">
                {(data.recentAuditLogs || []).length === 0 ? (
                  <p className="text-slate-500">Belum ada log audit.</p>
                ) : (
                  (data.recentAuditLogs || []).map((l: any) => (
                    <div key={l.id} className="rounded-xl bg-slate-50 px-3 py-2 dark:bg-slate-900/70">
                      <span className="font-mono text-[10px] text-slate-500 tabular-nums">{l.createdAt.slice(0, 19).replace('T', ' ')}</span> · <strong>{l.action}</strong> · {l.userName} ({l.resource}:{l.resourceId})
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

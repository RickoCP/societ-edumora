import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Globe,
  GraduationCap,
  Layers,
  Palette,
  Pencil,
  Plug,
  Plus,
  Settings,
  Users,
  X,
} from 'lucide-react';
import {
  AVATAR_TONES,
  LEVEL_FULL_ID,
  OnboardingClipboardArt,
  ROLE_LABEL_ID,
  SchoolCardThumb,
  SchoolDetailBannerArt,
  cardCls,
  fieldCls,
  initialsOf,
  primaryBtnCls,
  secondaryBtnCls,
} from './YayasanVisuals.tsx';

export interface SchoolRowItem {
  id: string;
  name: string;
  level: string;
  npsn: string;
  address?: string;
  steps: Array<{ id: string; label: string; done: boolean }>;
  doneCount: number;
  totalCount: number;
  status: 'ACTIVE' | 'PROCESS' | 'INACTIVE';
  studentCount: number;
  userCount: number;
  classroomCount: number;
}

interface Props {
  data: any;
  setup: any;
  schoolRows: SchoolRowItem[];
  domains: any[];
  busy: boolean;
  token: string;
  selectedSchoolId: string | null;
  onSelectSchool: (id: string | null) => void;
  showAddSchool: boolean;
  setShowAddSchool: React.Dispatch<React.SetStateAction<boolean>>;
  showBrandingForm: boolean;
  setShowBrandingForm: React.Dispatch<React.SetStateAction<boolean>>;
  showDomainForm: boolean;
  setShowDomainForm: React.Dispatch<React.SetStateAction<boolean>>;
  schoolConnectors: any[];
  syncingConnectorId: string | null;
  onLoadSchoolConnectors: (schoolId: string) => void;
  onSyncConnector: (schoolId: string, conn: any) => void;
  onOpenSchool?: (schoolId: string) => void;
  onOpenSettings: () => void;
  onBackToOverview: () => void;
  api: (path: string, method?: string, body?: unknown) => Promise<any>;
  run: (fn: () => Promise<unknown>, successMessage?: string) => Promise<void>;
  notify: (msg: string) => void;
}

export default function YayasanSchoolViews({
  data,
  setup,
  schoolRows,
  domains,
  busy,
  selectedSchoolId,
  onSelectSchool,
  showAddSchool,
  setShowAddSchool,
  schoolConnectors,
  syncingConnectorId,
  onLoadSchoolConnectors,
  onSyncConnector,
  onOpenSchool,
  onOpenSettings,
  onBackToOverview,
  api,
  run,
  notify,
}: Props) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'PROCESS' | 'INACTIVE'>('ALL');
  const [showGuide, setShowGuide] = useState(false);
  const [detailTab, setDetailTab] = useState<'summary' | 'settings' | 'integrations' | 'access'>('summary');

  const formObj = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget));
  };

  const counts = useMemo(() => {
    const active = schoolRows.filter(s => s.status === 'ACTIVE').length;
    const process = schoolRows.filter(s => s.status === 'PROCESS').length;
    const inactive = schoolRows.filter(s => s.status === 'INACTIVE').length;
    return { all: schoolRows.length, active, process, inactive };
  }, [schoolRows]);

  const visibleSchools = useMemo(() => {
    if (statusFilter === 'ALL') return schoolRows;
    return schoolRows.filter(s => s.status === statusFilter);
  }, [schoolRows, statusFilter]);

  const selectedSchool = useMemo(
    () => schoolRows.find(s => s.id === selectedSchoolId) || null,
    [schoolRows, selectedSchoolId]
  );

  const tenantDisplayName = data?.settings?.displayName || data?.tenant?.name || 'Yayasan';

  // =========================================================================
  // SCREEN 3: DETAIL SEKOLAH (Drill-down View)
  // =========================================================================
  if (selectedSchool) {
    const schoolDomains = domains.filter(d => d.schoolId === selectedSchool.id);
    const primaryDomain = schoolDomains[0]?.domain || `${selectedSchool.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}.edumora.id`;
    const schoolUsers = (setup?.users || []).filter((m: any) => m.schoolId === selectedSchool.id);
    const schoolYears = (setup?.years || []).filter((y: any) => y.schoolId === selectedSchool.id);
    const activeModulesCount = data?.plan?.modules?.length || 12;

    return (
      <div className="space-y-4">
        {/* Top Back Bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onSelectSchool(null);
              setDetailTab('summary');
            }}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-1.5 text-base font-extrabold text-[#1E164B] hover:text-[#5B2ED6] dark:text-white cursor-pointer"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>Detail Sekolah</span>
          </button>
          {onOpenSchool && (
            <button
              type="button"
              onClick={() => onOpenSchool(selectedSchool.id)}
              className={secondaryBtnCls + ' text-xs min-h-[36px] px-3 py-1.5'}
            >
              <span>Buka Sekolah</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#5B2ED6]" />
            </button>
          )}
        </div>

        {/* Panoramic Campus Banner + School Title Card */}
        <section className="overflow-hidden rounded-3xl border border-indigo-100/90 bg-white shadow-xs dark:border-slate-800 dark:bg-[#141C2B]">
          <div className="relative">
            <SchoolDetailBannerArt level={selectedSchool.level} />
            <span
              className={`absolute bottom-3 right-3 rounded-lg px-2.5 py-1 text-xs font-bold shadow-xs ${
                selectedSchool.status === 'ACTIVE'
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-amber-100 text-amber-900'
              }`}
            >
              {selectedSchool.status === 'ACTIVE' ? 'Aktif' : 'Proses Onboarding'}
            </span>
          </div>
          <div className="space-y-3 p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-lg font-extrabold text-[#1E164B] dark:text-white break-words">
                  {selectedSchool.name}
                </h2>
                <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                  NPSN {selectedSchool.npsn || '-'} · {selectedSchool.level || 'Unit Sekolah'}
                </p>
              </div>
              {onOpenSchool && (
                <button
                  type="button"
                  onClick={() => onOpenSchool(selectedSchool.id)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3 py-1.5 text-xs font-bold text-[#4E23C4] hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200 cursor-pointer"
                >
                  <span>Kelola Sekolah</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* 4-Segment Sub-Tabs matching Screen 3 */}
            <div className="grid grid-cols-4 gap-1 rounded-2xl bg-[#F4F2FC] p-1 dark:bg-slate-900">
              {(
                [
                  ['summary', 'Ringkasan'],
                  ['settings', 'Pengaturan'],
                  ['integrations', 'Integrasi'],
                  ['access', 'Akses'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setDetailTab(id);
                    if (id === 'integrations') onLoadSchoolConnectors(selectedSchool.id);
                  }}
                  className={`min-h-[36px] rounded-xl px-2 py-1.5 text-xs font-bold transition cursor-pointer ${
                    detailTab === id
                      ? 'bg-[#5B2ED6] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-[#4E23C4] dark:text-slate-300'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Sub-tab: RINGKASAN */}
        {detailTab === 'summary' && (
          <div className="space-y-4">
            <section className={cardCls + ' space-y-3'}>
              <h3 className="text-sm font-extrabold text-[#1E164B] dark:text-white">Ringkasan Sekolah</h3>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { label: 'Siswa', val: selectedSchool.studentCount, icon: Users, tone: 'bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300' },
                  { label: 'Pengguna', val: selectedSchool.userCount, icon: GraduationCap, tone: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300' },
                  { label: 'Kelas', val: selectedSchool.classroomCount, icon: Building2, tone: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-300' },
                  { label: 'Layanan Aktif', val: activeModulesCount, icon: Layers, tone: 'bg-indigo-50 text-[#5B2ED6] dark:bg-indigo-950/60 dark:text-indigo-300' },
                ].map(({ label, val, icon: Icon, tone }) => (
                  <div
                    key={label}
                    className="flex items-center gap-2.5 rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] p-3 dark:border-slate-800 dark:bg-slate-900/70"
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-mono text-lg font-extrabold leading-tight tabular-nums text-[#1E164B] dark:text-white">
                        {val.toLocaleString('id-ID')}
                      </p>
                      <p className="truncate text-[11px] font-semibold text-slate-500">{label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className={cardCls + ' space-y-3'}>
              <h3 className="text-sm font-extrabold text-[#1E164B] dark:text-white">Informasi Sekolah</h3>
              <div className="divide-y divide-indigo-50 text-xs sm:text-sm dark:divide-slate-800">
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-slate-500">Jenjang</span>
                  <span className="font-semibold text-[#1E164B] dark:text-white text-right">
                    {LEVEL_FULL_ID[selectedSchool.level] || selectedSchool.level || '-'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-slate-500">NPSN</span>
                  <span className="font-mono font-semibold text-[#1E164B] dark:text-white">
                    {selectedSchool.npsn || '-'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-slate-500">Domain</span>
                  <span className="inline-flex min-w-0 items-center gap-1.5 font-mono text-xs font-semibold text-[#1E164B] dark:text-white">
                    <span className="truncate">{primaryDomain}</span>
                    <button
                      type="button"
                      aria-label="Salin domain"
                      onClick={() => {
                        navigator.clipboard?.writeText(primaryDomain).catch(() => {});
                        notify('Domain disalin ke clipboard.');
                      }}
                      className="rounded-lg p-1 text-slate-400 hover:bg-indigo-50 hover:text-[#5B2ED6] cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-slate-500">Tahun Ajaran Aktif</span>
                  <span className="font-semibold text-[#1E164B] dark:text-white">
                    {schoolYears[0] ? `${schoolYears[0].name} (${schoolYears[0].semester})` : 'Belum diatur'}
                  </span>
                </div>
              </div>
            </section>

            {/* Onboarding Steps for This School */}
            {selectedSchool.steps.length > 0 && (
              <section className={cardCls + ' space-y-3'}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#1E164B] dark:text-white">
                    Kesiapan onboarding ({selectedSchool.doneCount}/{selectedSchool.totalCount})
                  </h3>
                  <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                    {Math.round((selectedSchool.doneCount / selectedSchool.totalCount) * 100)}%
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#5B2ED6] to-emerald-500 transition-all"
                    style={{ width: `${Math.round((selectedSchool.doneCount / selectedSchool.totalCount) * 100)}%` }}
                  />
                </div>
                <ul className="grid gap-1.5 text-xs sm:grid-cols-2">
                  {selectedSchool.steps.map(x => (
                    <li
                      key={x.id}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2 ${
                        x.done
                          ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-300'
                      }`}
                    >
                      <span className="font-bold">{x.done ? '✓' : '○'}</span>
                      <span className="truncate">{x.label}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        {/* Sub-tab: PENGATURAN (Domain & Tahun Ajaran untuk sekolah ini) */}
        {detailTab === 'settings' && (
          <div className="grid gap-4 lg:grid-cols-2">
            <section className={cardCls + ' space-y-3'}>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1E164B] dark:text-white">
                <Globe className="h-4 w-4 text-[#5B2ED6]" /> Domain Sekolah Ini ({schoolDomains.length})
              </h3>
              <form
                className="flex flex-wrap gap-2"
                onSubmit={e => {
                  const f = formObj(e);
                  const el = e.currentTarget;
                  void run(async () => {
                    await api('/domains', 'POST', { schoolId: selectedSchool.id, domain: f.domain });
                    el.reset();
                  }, 'Domain sekolah berhasil diklaim.');
                }}
              >
                <input
                  name="domain"
                  required
                  placeholder="cth. sd.yayasannusantara.sch.id"
                  className={fieldCls + ' mt-0 flex-1'}
                />
                <button className={primaryBtnCls + ' text-xs'} disabled={busy}>
                  Klaim
                </button>
              </form>
              {schoolDomains.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada domain kustom untuk sekolah ini.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {schoolDomains.map(d => (
                    <div key={d.id} className="space-y-1.5 rounded-xl border border-indigo-100 bg-[#FAF9FE] p-3 dark:border-slate-800 dark:bg-slate-900">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold">{d.domain}</span>
                        <span className={d.status === 'VERIFIED' ? 'font-bold text-emerald-700' : 'font-bold text-amber-700'}>
                          {d.status === 'VERIFIED' ? 'Terverifikasi' : 'Menunggu DNS'}
                        </span>
                      </div>
                      <p className="font-mono text-[11px] break-all text-slate-500">
                        TXT _edumora.{d.domain}: {d.challenge}
                      </p>
                      <button
                        type="button"
                        className={secondaryBtnCls + ' text-xs min-h-[34px] py-1'}
                        onClick={() => run(() => api('/domains/' + d.id + '/verify', 'POST'), 'Pemeriksaan DNS selesai.')}
                      >
                        Verifikasi DNS
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className={cardCls + ' space-y-3'}>
              <h3 className="text-sm font-extrabold text-[#1E164B] dark:text-white">
                Tambah Tahun Ajaran ({schoolYears.length} aktif)
              </h3>
              <form
                className="space-y-2.5"
                onSubmit={e => {
                  const f = formObj(e);
                  const el = e.currentTarget;
                  void run(async () => {
                    await api('/setup/year', 'POST', { ...f, schoolId: selectedSchool.id });
                    el.reset();
                  }, 'Tahun ajaran berhasil disimpan.');
                }}
              >
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold">
                    Tahun ajaran
                    <input className={fieldCls} name="name" placeholder="2026/2027" required />
                  </label>
                  <label className="text-xs font-semibold">
                    Semester
                    <select className={fieldCls} name="semester">
                      <option>GANJIL</option>
                      <option>GENAP</option>
                    </select>
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold">
                    Tanggal mulai
                    <input className={fieldCls} type="date" name="startDate" required />
                  </label>
                  <label className="text-xs font-semibold">
                    Tanggal selesai
                    <input className={fieldCls} type="date" name="endDate" required />
                  </label>
                </div>
                <button className={primaryBtnCls + ' text-xs'} disabled={busy}>
                  Simpan tahun ajaran
                </button>
              </form>
            </section>
          </div>
        )}

        {/* Sub-tab: INTEGRASI SEKOLAH */}
        {detailTab === 'integrations' && (
          <section className={cardCls + ' space-y-3'}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-[#1E164B] dark:text-white">
                <Plug className="h-4 w-4 text-[#5B2ED6]" /> Konektor Dapodik &amp; Integrasi {selectedSchool.name}
              </h3>
            </div>
            {schoolConnectors.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">
                Belum ada konektor eksternal terdaftar untuk sekolah ini.
              </p>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {schoolConnectors.map(conn => (
                  <div
                    key={conn.id}
                    className="flex items-center justify-between gap-2.5 rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] p-3 text-xs dark:border-slate-800 dark:bg-slate-900/70"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#1E164B] dark:text-white">
                        {conn.providerName || conn.type}
                      </p>
                      <p className="truncate font-mono text-[11px] text-slate-500">
                        {conn.status} · {conn.lastSyncAt ? new Date(conn.lastSyncAt).toLocaleString('id-ID') : 'Belum sinkron'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={syncingConnectorId === conn.id}
                      onClick={() => onSyncConnector(selectedSchool.id, conn)}
                      className={secondaryBtnCls + ' shrink-0 text-xs min-h-[36px] py-1'}
                    >
                      {syncingConnectorId === conn.id ? 'Sinkron…' : 'Sinkronkan'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Sub-tab: AKSES PENGGUNA SEKOLAH */}
        {detailTab === 'access' && (
          <section className={cardCls + ' space-y-3'}>
            <h3 className="text-sm font-extrabold text-[#1E164B] dark:text-white">
              Pengguna di {selectedSchool.name} ({schoolUsers.length})
            </h3>
            {schoolUsers.length === 0 ? (
              <p className="py-4 text-center text-xs text-slate-500">Belum ada akun tertaut pada sekolah ini.</p>
            ) : (
              <div className="space-y-2">
                {schoolUsers.map((m: any, idx: number) => {
                  const nextStatus = m.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE';
                  return (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2.5 rounded-2xl border border-indigo-100/80 bg-[#FAF9FE] p-3 dark:border-slate-800 dark:bg-slate-900/70"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ${AVATAR_TONES[idx % AVATAR_TONES.length]}`}>
                          {initialsOf(m.user?.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#1E164B] dark:text-white">
                            {m.user?.name || 'Pengguna'}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {ROLE_LABEL_ID[m.role] || m.role} · {m.user?.email || '-'}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => run(() => api(`/memberships/${m.id}/status`, 'PATCH', { status: nextStatus }))}
                        className={`shrink-0 rounded-xl border px-2.5 py-1.5 text-[11px] font-bold cursor-pointer ${
                          m.status === 'ACTIVE'
                            ? 'border-rose-200 bg-white text-rose-700 dark:border-rose-900 dark:bg-slate-900 dark:text-rose-300'
                            : 'border-emerald-200 bg-white text-emerald-700 dark:border-emerald-900 dark:bg-slate-900 dark:text-emerald-300'
                        }`}
                      >
                        {m.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    );
  }

  // =========================================================================
  // SCREEN 2: SEKOLAH & ONBOARDING DIRECTORY
  // =========================================================================
  return (
    <div className="space-y-4">
      {/* Header + 2-Button Action Row (+ Tambah Sekolah | Panduan) */}
      <section className={cardCls + ' space-y-3.5'}>
        <div className="space-y-1">
          <button
            type="button"
            onClick={onBackToOverview}
            className="inline-flex items-center gap-1.5 text-base sm:text-lg font-extrabold text-[#1E164B] hover:text-[#5B2ED6] dark:text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4 sm:hidden" />
            <span>Sekolah &amp; Onboarding</span>
          </button>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Kelola daftar sekolah di bawah yayasan, proses onboarding, branding, dan status aktivasi.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
          <button
            type="button"
            onClick={() => setShowAddSchool(prev => !prev)}
            className={primaryBtnCls + ' text-xs'}
          >
            {showAddSchool ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            <span>{showAddSchool ? 'Tutup Form' : 'Tambah Sekolah'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowGuide(prev => !prev)}
            className={secondaryBtnCls + ' text-xs'}
          >
            <BookOpen className="h-4 w-4 text-[#5B2ED6] dark:text-indigo-400" />
            <span>{showGuide ? 'Tutup Panduan' : 'Panduan'}</span>
          </button>
        </div>

        {/* Collapsible Add School Form */}
        {showAddSchool && (
          <form
            className="grid gap-2.5 rounded-2xl border border-indigo-200/80 bg-[#FAF9FE] p-3.5 sm:grid-cols-4 dark:border-indigo-900/60 dark:bg-slate-900/80"
            onSubmit={e => {
              const f = formObj(e);
              const el = e.currentTarget;
              void run(async () => {
                await api('/schools', 'POST', f);
                el.reset();
                setShowAddSchool(false);
              }, 'Unit sekolah baru berhasil ditambahkan.');
            }}
          >
            <label className="min-w-0 text-xs font-semibold text-slate-700 dark:text-slate-300 sm:col-span-2">
              Nama sekolah
              <input name="name" placeholder="cth. SD Nusantara Bandung" className={fieldCls} required />
            </label>
            <label className="min-w-0 text-xs font-semibold text-slate-700 dark:text-slate-300">
              NPSN
              <input name="npsn" placeholder="8 digit NPSN" className={fieldCls} required />
            </label>
            <label className="min-w-0 text-xs font-semibold text-slate-700 dark:text-slate-300">
              Jenjang
              <select name="level" className={fieldCls}>
                {['TK', 'SD', 'SMP', 'SMA', 'SMK', 'PESANTREN'].map(l => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
            <div className="flex gap-2 sm:col-span-4">
              <button className={primaryBtnCls + ' text-xs'} disabled={busy}>
                Simpan
              </button>
              <button
                type="button"
                onClick={() => setShowAddSchool(false)}
                className={secondaryBtnCls + ' text-xs'}
              >
                Batal
              </button>
            </div>
          </form>
        )}

        {/* Filter Segmented Bar matching Screen 2 */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {(
            [
              ['ALL', `Semua (${counts.all})`],
              ['ACTIVE', `Aktif (${counts.active})`],
              ['PROCESS', `Proses (${counts.process})`],
              ['INACTIVE', `Nonaktif (${counts.inactive})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setStatusFilter(id)}
              className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                statusFilter === id
                  ? 'bg-[#5B2ED6] text-white shadow-2xs'
                  : 'border border-indigo-100 bg-[#FAF9FE] text-slate-600 hover:bg-indigo-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* School List Cards -> Click to Drill Into Detail Sekolah (Screen 3) */}
        {visibleSchools.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            Tidak ada sekolah pada kategori ini.
          </p>
        ) : (
          <div className="space-y-2.5">
            {visibleSchools.map(s => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  onSelectSchool(s.id);
                  onLoadSchoolConnectors(s.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex w-full items-center justify-between gap-3 rounded-2xl border border-indigo-100/90 bg-[#FAF9FE] p-2.5 text-left transition hover:border-indigo-300 hover:bg-indigo-50/40 active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-indigo-700 cursor-pointer"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <SchoolCardThumb level={s.level} className="h-14 w-16 shrink-0 rounded-xl" />
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="truncate text-sm font-extrabold text-[#1E164B] dark:text-white">
                        {s.name}
                      </p>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          s.status === 'ACTIVE'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                        }`}
                      >
                        {s.status === 'ACTIVE' ? 'Aktif' : 'Proses'}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-500">
                      NPSN {s.npsn || '-'} · {s.level || 'Unit'}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-400 tabular-nums">
                      <span>{s.studentCount} siswa</span>
                      <span>·</span>
                      <span>{s.userCount} pengguna</span>
                      {s.totalCount > 0 && (
                        <>
                          <span>·</span>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            {s.doneCount}/{s.totalCount} siap
                          </span>
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Onboarding Sekolah / Kesiapan onboarding Callout Card (Preserves exact E2E heading!) */}
      <section className="rounded-3xl border border-indigo-100 bg-gradient-to-r from-[#F4F0FF] to-[#EEF2FF] p-4 dark:border-slate-800 dark:from-indigo-950/40 dark:to-slate-900">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <OnboardingClipboardArt className="h-14 w-14 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
                Kesiapan onboarding
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                Panduan lengkap aktivasi sekolah baru dan ceklis kesiapan operasional di yayasan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide(prev => !prev)}
            className="shrink-0 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#5B2ED6] shadow-2xs hover:bg-indigo-50 dark:bg-slate-800 dark:text-indigo-300 cursor-pointer"
          >
            {showGuide ? 'Tutup' : 'Lihat Panduan >'}
          </button>
        </div>

        {showGuide && (
          <div className="mt-3 space-y-2.5 border-t border-indigo-200/70 pt-3 dark:border-slate-700">
            {schoolRows.map(s => (
              <div key={s.id} className="rounded-2xl bg-white p-3 dark:bg-[#141C2B]">
                <p className="text-xs font-bold text-[#1E164B] dark:text-white">
                  {s.name} · {s.doneCount}/{s.totalCount} langkah selesai
                </p>
                <ul className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                  {s.steps.map(x => (
                    <li
                      key={x.id}
                      className={`rounded-lg border px-2 py-1 ${
                        x.done
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                          : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {x.done ? '✓' : '○'} {x.label}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Clean Shortcut to Dedicated Foundation Settings */}
      <button
        type="button"
        onClick={onOpenSettings}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-indigo-100/90 bg-white px-4 py-3 text-left shadow-2xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#141C2B] cursor-pointer"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#5B2ED6] dark:bg-indigo-950/80 dark:text-indigo-300">
            <Settings className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-[#1E164B] dark:text-white">
              Pengaturan Yayasan
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              Kelola branding bersama, domain kustom ({domains.length}), dan arsip data yayasan.
            </p>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
      </button>
    </div>
  );
}

/* ============================================================================
   DEDICATED SCREEN: PENGATURAN YAYASAN (SEPARATE FROM SEKOLAH & ONBOARDING)
   ============================================================================ */
export function YayasanSettingsSection({
  data,
  setup,
  domains,
  schoolCount,
  busy,
  showBrandingForm,
  setShowBrandingForm,
  showDomainForm,
  setShowDomainForm,
  onExportJson,
  onBack,
  api,
  run,
}: {
  data: any;
  setup: any;
  domains: any[];
  schoolCount: number;
  busy: boolean;
  showBrandingForm: boolean;
  setShowBrandingForm: React.Dispatch<React.SetStateAction<boolean>>;
  showDomainForm: boolean;
  setShowDomainForm: React.Dispatch<React.SetStateAction<boolean>>;
  onExportJson: () => void;
  onBack: () => void;
  api: (path: string, method?: string, body?: unknown) => Promise<any>;
  run: (fn: () => Promise<unknown>, successMessage?: string) => Promise<void>;
}) {
  const [expandedDomainId, setExpandedDomainId] = useState<string | null>(null);
  const [confirmDeleteDomainId, setConfirmDeleteDomainId] = useState<string | null>(null);
  const tenantDisplayName = data?.settings?.displayName || data?.tenant?.name || 'Yayasan';

  const formObj = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget));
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
          <span>Pengaturan Yayasan</span>
        </button>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Kelola identitas visual yayasan, domain kustom sekolah, dan portabilitas data.
        </p>
      </div>

      {/* Foundation Profile Identity Summary */}
      <section className={cardCls + ' flex flex-wrap items-center justify-between gap-3'}>
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-xs"
            style={{ backgroundColor: data?.settings?.primaryColor || '#5B2ED6' }}
          >
            {data?.settings?.logoUrl ? (
              <img
                src={data.settings.logoUrl}
                alt="Logo yayasan"
                referrerPolicy="no-referrer"
                className="h-9 w-9 rounded-xl bg-white/90 object-contain p-0.5"
              />
            ) : (
              <Building2 className="h-6 w-6" />
            )}
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-extrabold text-[#1E164B] dark:text-white">
              {tenantDisplayName}
            </p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
              {schoolCount} Unit Sekolah · Paket {data?.plan?.name || 'SaaS'} · {domains.length} Domain
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={onExportJson}
          className={secondaryBtnCls + ' text-xs min-h-[38px]'}
        >
          <Download className="h-3.5 w-3.5 text-[#5B2ED6]" />
          <span>Unduh Arsip JSON</span>
        </button>
      </section>

      {/* Branding Yayasan & Domain Kustom Sekolah */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className={cardCls + ' space-y-3'}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#5B2ED6] dark:bg-indigo-950 dark:text-indigo-300">
                <Palette className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
                  Branding &amp; Identitas Visual
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Nama tampilan, warna utama, dan logo resmi untuk seluruh sekolah.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowBrandingForm(prev => !prev)}
              className={secondaryBtnCls + ' shrink-0 text-xs min-h-[36px] px-3 py-1.5'}
            >
              <Pencil className="h-3.5 w-3.5 text-[#5B2ED6]" />
              <span>{showBrandingForm ? 'Tutup' : 'Ubah'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl border border-indigo-100/80 bg-[#FAF9FE] p-2.5 dark:border-slate-800 dark:bg-slate-900/70">
              <span className="text-[11px] text-slate-500">Nama Tampilan</span>
              <p className="mt-0.5 truncate font-bold text-[#1E164B] dark:text-white">{tenantDisplayName}</p>
            </div>
            <div className="rounded-xl border border-indigo-100/80 bg-[#FAF9FE] p-2.5 dark:border-slate-800 dark:bg-slate-900/70">
              <span className="text-[11px] text-slate-500">Warna Utama</span>
              <p className="mt-0.5 flex items-center gap-1.5 font-mono font-bold text-[#1E164B] dark:text-white">
                <span
                  className="inline-block h-3.5 w-3.5 rounded-md border border-black/10"
                  style={{ backgroundColor: data?.settings?.primaryColor || '#312e81' }}
                />
                <span>{data?.settings?.primaryColor || '#312e81'}</span>
              </p>
            </div>
          </div>

          {showBrandingForm && (
            <form
              className="space-y-2.5 rounded-2xl border border-indigo-100 bg-[#FAF9FE] p-3.5 dark:border-slate-800 dark:bg-slate-900/80"
              onSubmit={e => {
                const f = formObj(e);
                void run(async () => {
                  await api('/settings', 'PATCH', f);
                  setShowBrandingForm(false);
                }, 'Branding yayasan berhasil diperbarui.');
              }}
            >
              <label className="block text-xs font-semibold">
                Nama tampilan
                <input
                  name="displayName"
                  className={fieldCls}
                  defaultValue={data?.settings?.displayName || data?.tenant?.name}
                  required
                />
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block text-xs font-semibold">
                  Warna utama
                  <input
                    name="primaryColor"
                    className={fieldCls + ' h-11 p-1'}
                    type="color"
                    defaultValue={data?.settings?.primaryColor || '#312e81'}
                  />
                </label>
                <label className="block text-xs font-semibold">
                  Logo HTTPS
                  <input
                    name="logoUrl"
                    placeholder="https://..."
                    className={fieldCls}
                    type="url"
                    defaultValue={data?.settings?.logoUrl || ''}
                  />
                </label>
              </div>
              <button className={primaryBtnCls + ' text-xs'} disabled={busy}>
                Simpan branding
              </button>
            </form>
          )}
        </section>

        {setup && (
          <section className={cardCls + ' space-y-3'}>
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-start gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-[#5B2ED6] dark:bg-indigo-950 dark:text-indigo-300">
                  <Globe className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#1E164B] dark:text-white">
                    Domain Kustom Sekolah
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Kelola domain resmi &amp; verifikasi DNS setiap unit sekolah.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDomainForm(prev => !prev)}
                className={secondaryBtnCls + ' shrink-0 text-xs min-h-[36px] px-2.5 py-1.5'}
              >
                {showDomainForm ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                <span>{showDomainForm ? 'Tutup' : 'Klaim'}</span>
              </button>
            </div>

            {showDomainForm && (
              <form
                className="grid gap-2 rounded-2xl border border-indigo-100 bg-[#FAF9FE] p-3 sm:grid-cols-2 dark:border-slate-800 dark:bg-slate-900/80"
                onSubmit={e => {
                  const f = formObj(e);
                  const el = e.currentTarget;
                  void run(async () => {
                    await api('/domains', 'POST', f);
                    el.reset();
                    setShowDomainForm(false);
                  }, 'Domain berhasil diklaim.');
                }}
              >
                <select name="schoolId" className={fieldCls + ' mt-0'}>
                  {setup.schools.map((s: any) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <input name="domain" required placeholder="sd.yayasannusantara.sch.id" className={fieldCls + ' mt-0'} />
                <button className={primaryBtnCls + ' text-xs sm:col-span-2'} disabled={busy}>
                  Klaim domain
                </button>
              </form>
            )}

            {domains.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-indigo-200/80 py-4 text-center text-xs text-slate-500 dark:border-slate-700">
                Belum ada domain kustom terdaftar.
              </p>
            ) : (
              <div className="space-y-2">
                {domains.map(d => {
                  const verified = d.status === 'VERIFIED';
                  const open = expandedDomainId === d.id;
                  return (
                    <div
                      key={d.id}
                      className="overflow-hidden rounded-2xl border border-indigo-100/90 bg-[#FAF9FE] dark:border-slate-800 dark:bg-slate-900/60"
                    >
                      <button
                        type="button"
                        aria-expanded={open}
                        onClick={() => setExpandedDomainId(open ? null : d.id)}
                        className="flex min-h-[54px] w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-indigo-50/50 dark:hover:bg-slate-800/60 cursor-pointer"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {verified ? (
                            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Clock className="h-5 w-5 shrink-0 text-amber-500" />
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs sm:text-sm font-bold text-[#1E164B] dark:text-white">
                              {d.domain}
                            </p>
                            <p className={`text-[11px] font-medium ${verified ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-300'}`}>
                              {verified ? 'Terverifikasi' : 'Menunggu verifikasi DNS'}
                            </p>
                          </div>
                        </div>
                        <ChevronDown className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180 text-[#5B2ED6]' : ''}`} />
                      </button>
                      {open && (
                        <div className="space-y-2 border-t border-indigo-100/80 bg-white p-3 text-xs dark:border-slate-800 dark:bg-[#141C2B]">
                          <p className="rounded-lg bg-slate-50 p-2 font-mono text-[11px] break-all dark:bg-slate-900">
                            TXT _edumora.{d.domain}: {d.challenge}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              className={secondaryBtnCls + ' text-xs min-h-[34px] py-1'}
                              onClick={() => run(() => api('/domains/' + d.id + '/verify', 'POST'), 'Pemeriksaan DNS selesai.')}
                            >
                              Verifikasi DNS
                            </button>
                            {confirmDeleteDomainId === d.id ? (
                              <span className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => {
                                    setConfirmDeleteDomainId(null);
                                    void run(() => api('/domains/' + d.id, 'DELETE'), 'Domain dihapus.');
                                  }}
                                  className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                                >
                                  Ya, hapus
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteDomainId(null)}
                                  className="rounded-xl border px-3 py-1.5 text-xs cursor-pointer dark:border-slate-700"
                                >
                                  Batal
                                </button>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteDomainId(d.id)}
                                className="rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 cursor-pointer"
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}


import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  CreditCard,
  Globe,
  KeyRound,
  Layers,
  LifeBuoy,
  LogOut,
  Plug,
  RefreshCw,
  Shield,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react';
import EnterpriseLogin from './EnterpriseLogin.tsx';
import IntegrationManagementPanel, { type IntegrationsSnapshot } from './IntegrationManagementPanel.tsx';

type Plan = {
  code: string;
  name: string;
  price: number;
  maxSchools: number;
  maxStudents: number;
  maxUsers: number;
  aiMonthly: number;
  modules: string[];
};

type IntegrationAdapter = {
  id: string;
  name: string;
  category: string;
  state: 'CONFIGURED_SANDBOX' | 'CONFIGURED_UNVERIFIED' | 'DEMO_ONLY' | 'NOT_CONFIGURED';
  mode: string;
  notes: string;
  requiredEnv: string[];
  missingEnv: string[];
};

const money = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n);

const field =
  'mt-1 w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-600/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
const primaryBtn =
  'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-indigo-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-900 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-600 dark:hover:bg-indigo-500';
const secondaryBtn =
  'inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-sm font-medium text-stone-800 transition hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800';
const card =
  'rounded-2xl border border-[#e8e3d8] bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]';

const DEMO_ACCOUNTS = [
  { email: 'superadmin@edumora.com', label: 'Demo platform', role: 'Super Admin SaaS' },
  { email: 'ketua@yayasannusantara.org', label: 'Demo yayasan', role: 'Admin Yayasan' },
  { email: 'kepala.sd@yayasannusantara.org', label: 'Demo sekolah', role: 'Kepala SD Nusantara' },
  { email: 'staf.tu@yayasannusantara.org', label: 'Staf TU', role: 'School Admin' },
  { email: 'guru.budi@yayasannusantara.org', label: 'Wali Kelas', role: 'Guru 5A' },
  { email: 'ortu.sarah@gmail.com', label: 'Orang Tua', role: 'Wali Siswa' },
  { email: 'satpam.move@yayasannusantara.org', label: 'Petugas Move', role: 'Gerbang & Antrean' },
  { email: 'supir.slamet@yayasannusantara.org', label: 'Pengemudi Shuttle', role: 'Armada 01' },
  { email: 'pendamping.rini@yayasannusantara.org', label: 'Pendamping Bus', role: 'Manifest Shuttle' },
  { email: 'kenji@siswa.yayasannusantara.org', label: 'Siswa SD', role: 'Portal Siswa' },
  { email: 'kepala@mandiriharapan.sch.id', label: 'Tenant B Mandiri', role: 'Isolasi Tenant' },
];

const ADAPTER_STATUS_STYLE: Record<
  IntegrationAdapter['state'],
  { label: string; cls: string }
> = {
  CONFIGURED_SANDBOX: {
    label: 'Sandbox',
    cls: 'border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-200',
  },
  CONFIGURED_UNVERIFIED: {
    label: 'Terkonfigurasi · Belum Diverifikasi',
    cls: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
  },
  DEMO_ONLY: {
    label: 'Demo Sintetis',
    cls: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
  },
  NOT_CONFIGURED: {
    label: 'Belum Dikonfigurasi',
    cls: 'border-stone-200 bg-stone-100 text-stone-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
};

export function TenantLogin({
  onLogin,
  onSso,
  demo,
}: {
  onSso: (session: any) => Promise<void>;
  onLogin: (email: string, password: string, mfaCode?: string) => Promise<void>;
  demo: boolean;
}) {
  const [identityMode, setIdentityMode] = useState('');
  const [identityMessage, setIdentityMessage] = useState('');
  const [register, setRegister] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [plans, setPlans] = useState<Plan[]>([]);

  useEffect(() => {
    fetch('/api/v1/saas/plans')
      .then(r => r.json())
      .then(x => setPlans(x.data || []))
      .catch(() => {});
  }, []);

  return (
    <main className="min-h-screen bg-[#fbf8f1] px-4 py-8 text-stone-900 dark:bg-[#0b111b] dark:text-slate-100 sm:px-8 sm:py-12">
      <div className="mx-auto grid max-w-6xl items-start gap-8 lg:grid-cols-[1.15fr_440px]">
        <section className="space-y-6 pt-2">
          <div className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.18em] text-indigo-900 uppercase dark:text-amber-300">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-950 font-serif text-xs font-bold text-amber-300">
              ED
            </span>
            EDUMORA · EDUCATION OS
          </div>
          <div className="space-y-3">
            <h1 className="font-serif text-3xl font-bold tracking-tight text-stone-900 dark:text-white sm:text-4xl">
              Satu platform terpadu untuk yayasan, sekolah, guru, siswa, dan orang tua.
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-stone-600 dark:text-slate-400 sm:text-base">
              Kelola operasional 50 modul akademik, keuangan, perpustakaan, kantin, dan portal
              pembelajaran dalam workspace multi-tenant yang terisolasi.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {plans.map(p => (
              <article
                key={p.code}
                className="rounded-2xl border border-[#e8e3d8] bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-semibold text-stone-900 dark:text-white">{p.name}</h2>
                  <span className="font-mono text-[11px] text-stone-500 dark:text-slate-400">
                    {p.code}
                  </span>
                </div>
                <div className="mt-2 font-mono text-lg font-bold tabular-nums text-indigo-950 dark:text-amber-300">
                  {p.price ? `${money(p.price)}/bulan` : 'Hubungi kami'}
                </div>
                <p className="mt-1.5 text-xs text-stone-600 dark:text-slate-400">
                  {p.maxSchools} sekolah · {p.maxStudents.toLocaleString('id-ID')} siswa
                </p>
                <p className="text-xs text-stone-500 dark:text-slate-400">
                  {p.modules.length} modul · {p.aiMonthly.toLocaleString('id-ID')} permintaan AI/bulan
                </p>
              </article>
            ))}
          </div>

          <EnterpriseLogin onComplete={onSso} />

          <section className={card + ' space-y-3'}>
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
              <h2 className="text-sm font-semibold text-stone-900 dark:text-white">Bantuan akun</h2>
            </div>
            <select
              aria-label="Tindakan pemulihan akun"
              className={field}
              value={identityMode}
              onChange={e => {
                setIdentityMode(e.target.value);
                setIdentityMessage('');
              }}
            >
              <option value="">Pilih tindakan pemulihan atau undangan</option>
              <option value="request-verification">Kirim kode verifikasi</option>
              <option value="verify-email">Verifikasi email</option>
              <option value="request-reset">Lupa password</option>
              <option value="reset-password">Atur ulang password</option>
              <option value="accept-invite">Terima undangan</option>
            </select>
            {identityMode && (
              <form
                className="space-y-2.5"
                onSubmit={async e => {
                  e.preventDefault();
                  setIdentityMessage('');
                  try {
                    const f = Object.fromEntries(new FormData(e.currentTarget));
                    const r = await fetch('/api/v1/auth/' + identityMode, {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(f),
                    });
                    const j = await r.json();
                    if (!r.ok) throw Error(j.error?.message || 'Gagal');
                    setIdentityMessage(
                      j.data?.demoToken
                        ? 'Kode demo: ' + j.data.demoToken
                        : 'Permintaan berhasil. Periksa email bila memerlukan kode.'
                    );
                  } catch (err) {
                    setIdentityMessage(err instanceof Error ? err.message : String(err));
                  }
                }}
              >
                {identityMode.startsWith('request') ? (
                  <input required type="email" name="email" placeholder="Email akun" className={field} />
                ) : (
                  <input required name="token" placeholder="Kode dari email" className={field} />
                )}
                {identityMode === 'accept-invite' && (
                  <>
                    <input required name="name" placeholder="Nama lengkap" className={field} />
                    <input
                      name="mfaCode"
                      placeholder="MFA akun lama (jika aktif)"
                      className={field}
                    />
                  </>
                )}
                {['accept-invite', 'reset-password'].includes(identityMode) && (
                  <input
                    required
                    minLength={12}
                    type="password"
                    name="password"
                    placeholder="Kata sandi baru (min. 12 karakter)"
                    className={field}
                  />
                )}
                <button className={primaryBtn}>Proses</button>
              </form>
            )}
            {identityMessage && (
              <p
                role="status"
                className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs break-all text-stone-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200"
              >
                {identityMessage}
              </p>
            )}
          </section>
        </section>

        <div className="space-y-4">
          <form
            className="space-y-3.5 rounded-2xl border border-[#e8e3d8] bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#141c28]"
            onSubmit={async e => {
              e.preventDefault();
              const fd = new FormData(e.currentTarget);
              const value = (k: string) => String(fd.get(k) || '');
              setBusy(true);
              setError('');
              try {
                if (register) {
                  const r = await fetch('/api/v1/saas/register', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      tenantName: value('tenantName'),
                      slug: value('slug'),
                      name: value('name'),
                      email: value('email'),
                      password: value('password'),
                      school: {
                        name: value('school'),
                        npsn: value('npsn'),
                        level: value('level'),
                      },
                    }),
                  });
                  const data = await r.json();
                  if (!r.ok) throw new Error(data.error?.message || 'Registrasi gagal');
                }
                await onLogin(value('email'), value('password'), value('mfaCode'));
              } catch (err) {
                setError(err instanceof Error ? err.message : 'Tidak dapat terhubung');
              } finally {
                setBusy(false);
              }
            }}
          >
            <div>
              <h2 className="font-serif text-xl font-bold text-stone-900 dark:text-white">
                {register ? 'Daftar trial 14 hari' : 'Masuk ke workspace'}
              </h2>
              <p className="mt-1 text-xs text-stone-500 dark:text-slate-400">
                {register
                  ? 'Buat workspace sekolah baru dengan data awal terisolasi.'
                  : 'Gunakan email institusi yang terdaftar pada tenant Anda.'}
              </p>
            </div>

            {register && (
              <div className="space-y-3">
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300">
                  Yayasan / institusi
                  <input className={field} name="tenantName" required minLength={3} />
                </label>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300">
                  Slug workspace
                  <input
                    className={field}
                    name="slug"
                    required
                    pattern="[a-z0-9][a-z0-9-]{2,49}"
                    placeholder="yayasan-harapan"
                  />
                </label>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300">
                  Nama pengelola
                  <input className={field} name="name" required />
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block text-xs font-medium text-stone-700 dark:text-slate-300">
                    Nama sekolah
                    <input className={field} name="school" required />
                  </label>
                  <label className="block text-xs font-medium text-stone-700 dark:text-slate-300">
                    NPSN
                    <input className={field} name="npsn" required />
                  </label>
                </div>
                <label className="block text-xs font-medium text-stone-700 dark:text-slate-300">
                  Jenjang
                  <select className={field} name="level">
                    {['TK', 'SD', 'SMP', 'SMA', 'SMK', 'PESANTREN'].map(l => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </label>
              </div>
            )}

            <label className="block text-xs font-medium text-stone-700 dark:text-slate-300">
              Email
              <input
                className={field}
                type="email"
                name="email"
                autoComplete="username"
                required
              />
            </label>
            <label className="block text-xs font-medium text-stone-700 dark:text-slate-300">
              Kata sandi
              <input
                className={field}
                type="password"
                name="password"
                autoComplete={register ? 'new-password' : 'current-password'}
                required
                minLength={register ? 12 : 1}
              />
            </label>
            {!register && (
              <label className="block text-xs font-medium text-stone-700 dark:text-slate-300">
                Kode MFA (jika aktif)
                <input name="mfaCode" className={field} autoComplete="one-time-code" />
              </label>
            )}

            {error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
              >
                {error}
              </p>
            )}

            <button className={primaryBtn + ' w-full'} disabled={busy}>
              {busy ? 'Memproses…' : register ? 'Buat workspace' : 'Masuk'}
            </button>

            <button
              type="button"
              className="w-full py-1 text-center text-xs font-semibold text-indigo-800 hover:underline dark:text-amber-300"
              onClick={() => {
                setRegister(!register);
                setError('');
              }}
            >
              {register ? 'Sudah punya akun? Masuk' : 'Belum punya akun? Daftar trial'}
            </button>

            {demo && (
              <div className="space-y-2.5 border-t border-stone-200 pt-3.5 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                    Mode Demo Terisolasi (Data Sintetis)
                  </span>
                  <span className="font-mono text-[10px] text-stone-400">8 Peran</span>
                </div>
                <p className="text-[11px] leading-relaxed text-stone-500 dark:text-slate-400">
                  Mode demo aktif. Jangan masukkan data pribadi nyata. Pilih peran untuk mencoba
                  alur workspace secara langsung:
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {DEMO_ACCOUNTS.map(acc => (
                    <button
                      key={acc.email}
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        setError('');
                        try {
                          await onLogin(acc.email, 'password123');
                        } catch (err) {
                          setError(err instanceof Error ? err.message : 'Gagal masuk');
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="flex flex-col items-start rounded-xl border border-stone-200 bg-[#fbf8f1] px-2.5 py-2 text-left transition hover:border-indigo-400 hover:bg-indigo-50/60 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-indigo-500"
                    >
                      <span className="text-xs font-semibold text-stone-900 dark:text-slate-100">
                        {acc.label}
                      </span>
                      <span className="text-[10px] text-stone-500 dark:text-slate-400">
                        {acc.role}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </main>
  );
}

export default function SaaSPanel({
  token,
  role,
  onClose,
  onLogout,
}: {
  token: string;
  role: string;
  onClose: () => void;
  onLogout: () => void;
}) {
  const admin = role === 'PLATFORM_SUPER_ADMIN';
  const owner = role === 'YAYASAN_ADMIN';
  const [section,setSection]=useState('overview');
  const canSeeIntegrations = [
    'PLATFORM_SUPER_ADMIN',
    'YAYASAN_ADMIN',
    'SCHOOL_PRINCIPAL',
    'SCHOOL_ADMIN',
  ].includes(role);
  const tabs=admin?[['overview','Beranda'],['tenants','Tenant'],['billing','Paket & billing'],['integrations','Integrasi'],['security','Keamanan'],['support','Dukungan']]:owner?[['overview','Beranda'],['schools','Sekolah & onboarding'],['users','Pengguna'],['billing','Paket & billing'],['integrations','Integrasi'],['security','Keamanan & privasi'],['support','Dukungan']]:canSeeIntegrations?[['overview','Akun'],['integrations','Integrasi'],['security','Keamanan & privasi'],['support','Dukungan']]:[['overview','Akun'],['security','Keamanan & privasi'],['support','Dukungan']];
  const show=(name:string)=>section===name;

  const [quote, setQuote] = useState<any>(null);
  const [catalog, setCatalog] = useState<any[]>([]);
  const [selectedAddon, setSelectedAddon] = useState('');
  const [addonQty, setAddonQty] = useState(1);
  const [onboarding, setOnboarding] = useState<any[]>([]);
  const [entitlements, setEntitlements] = useState<any>(null);
  const [addons, setAddons] = useState<any[]>([]);
  const [aiUsage, setAiUsage] = useState<any>(null);
  const [privacy, setPrivacy] = useState<any[]>([]);
  const [domains, setDomains] = useState<any[]>([]);
  const [confirmDeleteDomainId, setConfirmDeleteDomainId] = useState<string | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationsSnapshot | null>(null);
  const [mfaEnabled, setMfaEnabled] = useState<boolean>(false);
  const [schoolConnectorSchoolId, setSchoolConnectorSchoolId] = useState<string>('');
  const [schoolConnectors, setSchoolConnectors] = useState<any[]>([]);
  const [syncingConnectorId, setSyncingConnectorId] = useState<string | null>(null);
  const [securitySecret, setSecuritySecret] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [identityStatus, setIdentityStatus] = useState('');
  const [setup, setSetup] = useState<any>(null);
  const [csv, setCsv] = useState('');
  const [importMessage, setImportMessage] = useState('');
  const [data, setData] = useState<any>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmCancelTenant, setConfirmCancelTenant] = useState<string | null>(null);
  const [revokeDraft, setRevokeDraft] = useState<{ id: string; decision: string } | null>(null);

  const api = async (path: string, method = 'GET', body?: unknown) => {
    const r = await fetch('/api/v1/saas' + path, {
      method,
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json',
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const json = await r.json();
    if (!r.ok) throw new Error(json.error?.message || 'Permintaan gagal');
    return json.data;
  };

  const loadSchoolConnectors = async (targetSchoolId: string) => {
    if (!targetSchoolId || !canSeeIntegrations) {
      setSchoolConnectors([]);
      return;
    }
    try {
      const r = await fetch(`/api/v1/schools/${encodeURIComponent(targetSchoolId)}/integrations`, {
        headers: { Authorization: 'Bearer ' + token },
      });
      if (r.ok) {
        const j = await r.json();
        setSchoolConnectors(Array.isArray(j.data) ? j.data : []);
      }
    } catch {
      // ignore
    }
  };

  const refresh = async () => {
    const [mainData, planList] = await Promise.all([
      api(admin ? '/platform/overview' : '/me'),
      api('/plans'),
    ]);
    setData(mainData);
    setPlans(planList);
    fetch('/api/v1/auth/mfa/status', { headers: { Authorization: 'Bearer ' + token } })
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        if (j?.data) setMfaEnabled(!!j.data.enabled);
      })
      .catch(() => {});
    if (canSeeIntegrations) {
      api('/integrations/status')
        .then(setIntegrations)
        .catch(() => {});
    }
    if (owner) {
      const results = await Promise.allSettled([
        api('/invoices'),
        api('/setup'),
        api('/addon-catalog'),
        api('/onboarding'),
        api('/entitlements'),
        api('/domains'),
        api('/addons'),
        api('/ai-usage'),
      ]);
      if (results[0].status === 'fulfilled') setInvoices(results[0].value);
      if (results[1].status === 'fulfilled') {
        setSetup(results[1].value);
        const firstSchool = results[1].value?.schools?.[0]?.id;
        if (firstSchool) {
          setSchoolConnectorSchoolId(prev => prev || firstSchool);
          void loadSchoolConnectors(schoolConnectorSchoolId || firstSchool);
        }
      }
      if (results[2].status === 'fulfilled') setCatalog(results[2].value);
      if (results[3].status === 'fulfilled') setOnboarding(results[3].value);
      if (results[4].status === 'fulfilled') setEntitlements(results[4].value);
      if (results[5].status === 'fulfilled') setDomains(results[5].value);
      if (results[6].status === 'fulfilled') setAddons(results[6].value);
      if (results[7].status === 'fulfilled') setAiUsage(results[7].value);
    }
    if (!admin) {
      const [tkt, prv] = await Promise.allSettled([api('/support'), api('/privacy')]);
      if (tkt.status === 'fulfilled') setTickets(tkt.value);
      if (prv.status === 'fulfilled') setPrivacy(prv.value);
    }
    if (admin) {
      api('/platform/addons')
        .then(setAddons)
        .catch(() => {});
    }
  };

  useEffect(() => {
    refresh().catch(e => setError(e.message));
  }, [token, role]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Permintaan gagal');
    } finally {
      setBusy(false);
    }
  };

  const form = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    return Object.fromEntries(new FormData(e.currentTarget));
  };

  return (
    <main className="min-h-screen bg-[#fbf8f1] px-4 py-6 text-stone-900 dark:bg-[#0b111b] dark:text-slate-100 sm:px-8 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-5">
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e8e3d8] bg-white px-5 py-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div>
            <p className="text-[11px] font-bold tracking-[0.18em] text-indigo-800 uppercase dark:text-amber-300">
              EDUMORA SAAS
            </p>
            <h1 className="mt-0.5 font-serif text-2xl font-bold text-stone-900 dark:text-white">
              {admin ? 'Platform Control Center' : owner?'Workspace & Langganan':'Pengaturan akun'}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              className={secondaryBtn}
              disabled={busy}
              onClick={() => run(async () => {})}
            >
              <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} />
              Segarkan
            </button>
            <button type="button" className={primaryBtn} onClick={onClose}>
              Buka sekolah
            </button>
            <button type="button" className={secondaryBtn} onClick={onLogout}>
              <LogOut className="h-4 w-4" />
              Keluar
            </button>
          </div>
        </header>

        <nav aria-label="Navigasi SaaS" className="sticky top-0 z-20 flex gap-1.5 overflow-x-auto rounded-xl border bg-white dark:bg-slate-900 px-2 py-2">
          {tabs.map(([id,label])=><button key={id} type="button" aria-current={section===id?'page':undefined} onClick={()=>{setSection(id);window.scrollTo({top:0});}} className={`touch-target shrink-0 rounded-lg px-3 text-sm font-semibold ${section===id?'bg-indigo-950 text-white dark:bg-indigo-600':'text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800'}`}>{label}</button>)}
        </nav>
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
          >
            {error}
          </p>
        )}

        {admin && show('overview') && data?.operations && (
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {Object.entries(data.operations).map(([k, v]) => (
              <div key={k} className={card + ' p-4'}>
                <span className="font-mono text-xs text-stone-500 dark:text-slate-400">{k}</span>
                <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-stone-900 dark:text-white">
                  {String(v)}
                </p>
              </div>
            ))}
          </section>
        )}

        {!data || (admin && !data.stats) ? (
          <div className={card + ' flex items-center gap-3 py-8 text-sm text-stone-500'}>
            <RefreshCw className="h-4 w-4 animate-spin text-indigo-700" />
            Memuat…
          </div>
        ) : admin ? (
          <>
            <section hidden={!show('overview')} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[
                ['Tenant aktif', data.stats.active],
                ['Trial', data.stats.trial],
                ['Pembayaran diterima', money(data.stats.collected)],
              ].map(([label, value]) => (
                <div key={String(label)} className={card}>
                  <p className="text-xs font-medium text-stone-500 dark:text-slate-400">{label}</p>
                  <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-stone-900 dark:text-white">
                    {value}
                  </div>
                </div>
              ))}
            </section>

            <section hidden={!show('tenants')} className={card + ' space-y-3'}>
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
                <h2 className="font-semibold">Tenant</h2>
              </div>
              <div className="divide-y divide-stone-200 dark:divide-slate-800">
                {data.tenants.map((t: any) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-medium text-stone-900 dark:text-white">{t.name}</p>
                      <p className="font-mono text-xs text-stone-500 dark:text-slate-400">
                        {t.tier} · {t.status}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {['ACTIVE', 'SUSPENDED', 'CANCELLED']
                        .filter(s => s !== t.status)
                        .map(s =>
                          s === 'CANCELLED' && confirmCancelTenant === t.id ? (
                            <span key={s} className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                className="rounded-lg bg-red-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                                disabled={busy}
                                onClick={() => {
                                  setConfirmCancelTenant(null);
                                  run(() =>
                                    api('/platform/tenants/' + t.id + '/status', 'PATCH', {
                                      status: 'CANCELLED',
                                    })
                                  );
                                }}
                              >
                                Konfirmasi batal
                              </button>
                              <button
                                type="button"
                                className="rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs"
                                onClick={() => setConfirmCancelTenant(null)}
                              >
                                Kembali
                              </button>
                            </span>
                          ) : (
                            <button
                              key={s}
                              type="button"
                              className="rounded-lg border border-stone-300 px-2.5 py-1.5 font-mono text-xs font-medium hover:bg-stone-50 dark:border-slate-700 dark:hover:bg-slate-800"
                              disabled={busy}
                              onClick={() => {
                                if (s === 'CANCELLED') {
                                  setConfirmCancelTenant(t.id);
                                } else {
                                  run(() =>
                                    api('/platform/tenants/' + t.id + '/status', 'PATCH', {
                                      status: s,
                                    })
                                  );
                                }
                              }}
                            >
                              {s}
                            </button>
                          )
                        )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section hidden={!show('tenants')} className={card}>
              <h2 className="mb-3 font-semibold">Provisioning pelanggan</h2>
              <form
                className="grid gap-3 sm:grid-cols-2"
                onSubmit={e => {
                  const f = form(e);
                  run(() =>
                    api('/platform/provision', 'POST', {
                      tenantName: f.tenantName,
                      slug: f.slug,
                      name: f.name,
                      email: f.email,
                      password: f.password,
                      school: { name: f.school, npsn: f.npsn, level: f.level },
                    })
                  );
                }}
              >
                {[
                  ['tenantName', 'Nama tenant'],
                  ['slug', 'Slug'],
                  ['name', 'Nama admin'],
                  ['email', 'Email'],
                  ['password', 'Sandi awal (12+ karakter)'],
                  ['school', 'Nama sekolah'],
                  ['npsn', 'NPSN'],
                ].map(([key, label]) => (
                  <label key={key} className="text-xs font-medium text-stone-700 dark:text-slate-300">
                    {label}
                    <input
                      className={field}
                      name={key}
                      required
                      type={
                        key === 'password' ? 'password' : key === 'email' ? 'email' : 'text'
                      }
                    />
                  </label>
                ))}
                <label className="text-xs font-medium text-stone-700 dark:text-slate-300">
                  Jenjang
                  <select className={field} name="level">
                    {['TK', 'SD', 'SMP', 'SMA', 'SMK', 'PESANTREN'].map(l => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                </label>
                <div className="sm:col-span-2">
                  <button className={primaryBtn} disabled={busy}>
                    Buat tenant trial
                  </button>
                </div>
              </form>
            </section>
          </>
        ) : (
          <>
            <section hidden={!show('overview')} className={card}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-serif text-lg font-bold text-stone-900 dark:text-white">
                    {data.tenant?.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-500 dark:text-slate-400">
                    {data.plan.name} · {data.active ? 'Aktif' : 'Tidak aktif'} ·{' '}
                    {data.subscription?.periodEnd?.slice(0, 10) || 'Demo'}
                  </p>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Object.entries(data.usage).map(([k, v]) => (
                  <div
                    key={k}
                    className="rounded-xl border border-stone-200 bg-[#fbf8f1] p-3.5 dark:border-slate-700 dark:bg-slate-800/70"
                  >
                    <p className="text-xs text-stone-500 dark:text-slate-400">{k}</p>
                    <p className="mt-1 font-mono text-xl font-bold tabular-nums text-stone-900 dark:text-white">
                      {String(v)}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            {owner && (
              <section hidden={!show('schools')} className="grid gap-4 md:grid-cols-2">
                <form
                  className={card + ' space-y-3'}
                  onSubmit={e => {
                    const f = form(e);
                    run(() => api('/schools', 'POST', f));
                  }}
                >
                  <h2 className="font-semibold">Tambah sekolah</h2>
                  <label className="block text-xs font-medium">
                    Nama
                    <input name="name" className={field} required />
                  </label>
                  <label className="block text-xs font-medium">
                    NPSN
                    <input name="npsn" className={field} required />
                  </label>
                  <label className="block text-xs font-medium">
                    Jenjang
                    <select name="level" className={field}>
                      {['TK', 'SD', 'SMP', 'SMA', 'SMK', 'PESANTREN'].map(l => (
                        <option key={l}>{l}</option>
                      ))}
                    </select>
                  </label>
                  <button className={primaryBtn} disabled={busy}>
                    Simpan
                  </button>
                </form>

                <form
                  className={card + ' space-y-3'}
                  onSubmit={e => {
                    const f = form(e);
                    run(() => api('/settings', 'PATCH', f));
                  }}
                >
                  <h2 className="font-semibold">Branding</h2>
                  <label className="block text-xs font-medium">
                    Nama tampilan
                    <input
                      name="displayName"
                      className={field}
                      defaultValue={data.settings?.displayName || data.tenant?.name}
                      required
                    />
                  </label>
                  <label className="block text-xs font-medium">
                    Warna utama
                    <input
                      name="primaryColor"
                      className={field + ' h-11 p-1'}
                      type="color"
                      defaultValue={data.settings?.primaryColor || '#312e81'}
                    />
                  </label>
                  <label className="block text-xs font-medium">
                    Logo HTTPS
                    <input
                      name="logoUrl"
                      className={field}
                      type="url"
                      defaultValue={data.settings?.logoUrl || ''}
                    />
                  </label>
                  <button className={primaryBtn} disabled={busy}>
                    Simpan branding
                  </button>
                </form>
              </section>
            )}
          </>
        )}

        {show('overview')&&!admin&&!owner&&<section className={card}><h2 className="font-semibold">Akun Anda</h2><p className="text-sm text-stone-500">Kelola autentikasi, privasi, dan bantuan melalui menu di atas.</p></section>}
        {canSeeIntegrations && show('integrations') && !integrations&&<p className="text-sm">Status integrasi belum tersedia. Gunakan Segarkan untuk mencoba lagi.</p>}
        {canSeeIntegrations && show('integrations') && integrations && (
          <div className="space-y-4">
            <IntegrationManagementPanel
              token={token}
              role={role}
              snapshot={integrations}
              onSnapshotChange={setIntegrations}
            />
            {owner && setup?.schools?.length > 0 && (
              <section className={card + ' space-y-3'}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Plug className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
                    <h2 className="font-semibold text-sm">Konektor Dapodik &amp; Integrasi Sekolah</h2>
                  </div>
                  <select
                    value={schoolConnectorSchoolId}
                    onChange={e => {
                      setSchoolConnectorSchoolId(e.target.value);
                      void loadSchoolConnectors(e.target.value);
                    }}
                    className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  >
                    {setup.schools.map((s: any) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                {schoolConnectors.length === 0 ? (
                  <p className="text-xs text-stone-500">Belum ada konektor sekolah terdaftar.</p>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {schoolConnectors.map(conn => (
                      <div key={conn.id} className="rounded-xl border border-stone-200 p-3 dark:border-slate-800 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-semibold text-stone-900 dark:text-white">{conn.providerName || conn.type}</div>
                          <div className="text-[11px] text-stone-500 font-mono">Status: {conn.status} · Sinkron: {conn.lastSyncAt ? new Date(conn.lastSyncAt).toLocaleString('id-ID') : 'Belum pernah'}</div>
                        </div>
                        <button
                          type="button"
                          disabled={syncingConnectorId === conn.id}
                          onClick={async () => {
                            setSyncingConnectorId(conn.id);
                            setError('');
                            try {
                              const r = await fetch(`/api/v1/schools/${encodeURIComponent(schoolConnectorSchoolId)}/integrations/${encodeURIComponent(conn.id)}/sync`, {
                                method: 'POST',
                                headers: { Authorization: 'Bearer ' + token },
                              });
                              const j = await r.json().catch(() => ({}));
                              if (!r.ok) throw new Error(j.error?.message || 'Sinkronisasi gagal');
                              setIdentityStatus(`Sinkronisasi ${conn.providerName || conn.type} berhasil.`);
                              await loadSchoolConnectors(schoolConnectorSchoolId);
                            } catch (err) {
                              setError(err instanceof Error ? err.message : 'Sinkronisasi gagal');
                            } finally {
                              setSyncingConnectorId(null);
                            }
                          }}
                          className={secondaryBtn + ' text-xs'}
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
        )}

        {owner && onboarding.length > 0 && (
          <section hidden={!show('schools')} className={card + ' space-y-3'}>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              <h2 className="font-semibold">Kesiapan onboarding</h2>
            </div>
            {onboarding.map(s => (
              <article key={s.schoolId} className="border-t border-stone-200 pt-3 dark:border-slate-800">
                <p className="text-sm font-semibold">
                  {s.name} · {s.steps.filter((x: any) => x.done).length}/{s.steps.length}
                </p>
                <ul className="mt-2 flex flex-wrap gap-2 text-xs">
                  {s.steps.map((x: any) => (
                    <li
                      key={x.id}
                      className={`rounded-lg border px-2.5 py-1 ${
                        x.done
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                          : 'border-stone-200 bg-stone-50 text-stone-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {x.done ? '✓' : '○'} {x.label}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </section>
        )}

        {owner && show('billing') && entitlements && (
          <details className={card}>
            <summary className="cursor-pointer font-semibold text-stone-900 dark:text-white">
              Matriks akses {entitlements.plan} ·{' '}
              {entitlements.modules.filter((x: any) => x.allowed).length}/50 modul
            </summary>
            <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
              {entitlements.modules.map((x: any) => (
                <div
                  key={x.id}
                  className={`rounded-lg border px-3 py-2 ${
                    x.allowed
                      ? 'border-emerald-200 bg-emerald-50/50 text-stone-900 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-slate-100'
                      : 'border-stone-200 bg-stone-50 text-stone-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-500'
                  }`}
                >
                  {x.allowed ? '✓' : '—'} <span className="font-mono font-semibold">{x.id}</span>{' '}
                  {x.name}
                </div>
              ))}
            </div>
            <p className="mt-2.5 text-xs text-stone-500 dark:text-slate-400">
              Hak akses per tindakan dan peran tetap berlaku.
            </p>
          </details>
        )}

        <section hidden={!show('security')} className={card + ' space-y-3'}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
              <h2 className="font-semibold">Keamanan akun · MFA</h2>
            </div>
            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold border ${
              mfaEnabled
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                : 'bg-stone-100 text-stone-600 border-stone-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700'
            }`}>
              MFA: {mfaEnabled ? 'AKTIF' : 'NONAKTIF'}
            </span>
          </div>
          {!mfaEnabled ? (
            <form
              className="flex flex-wrap items-end gap-2.5"
              onSubmit={async e => {
                const f = form(e);
                try {
                  const r = await fetch('/api/v1/auth/mfa/setup', {
                    method: 'POST',
                    headers: {
                      Authorization: 'Bearer ' + token,
                      'Content-Type': 'application/json',
                    },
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
              <div className="min-w-[220px] flex-1">
                <input
                  name="password"
                  required
                  type="password"
                  placeholder="Password saat ini"
                  className={field}
                />
              </div>
              <button className={primaryBtn}>Siapkan MFA</button>
            </form>
          ) : (
            <form
              className="flex flex-wrap items-end gap-2.5 rounded-xl border border-rose-200 bg-rose-50/40 p-3 dark:border-rose-900 dark:bg-rose-950/20"
              onSubmit={async e => {
                const f = form(e);
                try {
                  const r = await fetch('/api/v1/auth/mfa/disable', {
                    method: 'POST',
                    headers: {
                      Authorization: 'Bearer ' + token,
                      'Content-Type': 'application/json',
                    },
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
              <div className="min-w-[180px] flex-1">
                <input name="password" required type="password" placeholder="Password saat ini" className={field} />
              </div>
              <div className="min-w-[140px]">
                <input name="code" required placeholder="Kode OTP / Recovery" className={field} />
              </div>
              <button className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-rose-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-800 cursor-pointer">
                Nonaktifkan MFA
              </button>
            </form>
          )}
          {securitySecret && (
            <div className="space-y-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 dark:border-amber-900 dark:bg-amber-950/40">
              <p className="text-xs break-all text-stone-800 dark:text-amber-100">
                Masukkan kunci Edumora pada aplikasi autentikator:{' '}
                <code className="font-mono font-semibold">{securitySecret}</code>
              </p>
              <form
                className="flex flex-wrap gap-2"
                onSubmit={async e => {
                  const f = form(e);
                  try {
                    const r = await fetch('/api/v1/auth/mfa/enable', {
                      method: 'POST',
                      headers: {
                        Authorization: 'Bearer ' + token,
                        'Content-Type': 'application/json',
                      },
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
                <input name="code" required placeholder="6 digit" className={field + ' max-w-xs'} />
                <button className={primaryBtn}>Aktifkan MFA</button>
              </form>
            </div>
          )}
          {recoveryCodes.length > 0 && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 font-mono text-xs break-all text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
              Simpan kode pemulihan ini di tempat aman, lalu masuk kembali:{' '}
              {recoveryCodes.join(' · ')}
            </p>
          )}
          {identityStatus && (
            <p role="status" className="text-xs font-medium text-indigo-800 dark:text-amber-300">
              {identityStatus}
            </p>
          )}
        </section>

        {owner && setup && (
          <form hidden={!show('users')}
            className={card + ' space-y-3'}
            onSubmit={e => {
              const f = form(e);
              run(async () => {
                const r = await api('/invitations', 'POST', f);
                setIdentityStatus(
                  r.demoToken
                    ? 'Kode undangan demo: ' + r.demoToken
                    : 'Undangan masuk antrean email.'
                );
              });
            }}
          >
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
              <h2 className="font-semibold">Undang pengguna melalui email</h2>
            </div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              <input type="email" name="email" required className={field} placeholder="Email" />
              <select name="schoolId" className={field}>
                {setup.schools.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <select name="role" className={field}>
                {[
                  'SCHOOL_PRINCIPAL',
                  'SCHOOL_ADMIN',
                  'HOMEROOM_TEACHER',
                  'TEACHER',
                  'PARENT_GUARDIAN',
                  'STUDENT',
                  'LIBRARIAN',
                  'CANTEEN_OPERATOR',
                  'FINANCE_OFFICER','PICKUP_OFFICER','SHUTTLE_DRIVER','SHUTTLE_ASSISTANT',
                ].map(r => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            <button className={primaryBtn} disabled={busy}>
              Kirim undangan
            </button>
            {identityStatus && (
              <p role="status" className="text-xs font-medium text-indigo-800 dark:text-amber-300">
                {identityStatus}
              </p>
            )}
          </form>
        )}

        {!admin && (
          <section hidden={!show('security')} className={card + ' space-y-3'}>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
              <h2 className="font-semibold">Hak data pribadi</h2>
            </div>
            <form
              className="space-y-2.5"
              onSubmit={e => {
                const f = form(e);
                run(() => api('/privacy', 'POST', f));
              }}
            >
              <select name="kind" className={field}>
                <option value="ACCESS">Akses data</option>
                <option value="RECTIFY">Perbaikan data</option>
                <option value="DELETE">Penghapusan data</option>
                <option value="WITHDRAW_CONSENT">Penarikan persetujuan</option>
              </select>
              <textarea
                required
                name="description"
                className={field}
                rows={3}
                placeholder="Jelaskan kebutuhan Anda (hindari data sensitif yang tidak perlu)"
              />
              <button className={primaryBtn} disabled={busy}>
                Ajukan permintaan
              </button>
            </form>
            {privacy.map(r => (
              <div
                key={r.id}
                className="space-y-2 border-t border-stone-200 pt-3 dark:border-slate-800"
              >
                <p className="text-sm font-semibold">
                  {r.kind} · {r.status}
                </p>
                <p className="text-xs text-stone-600 dark:text-slate-300">{r.description}</p>
                {r.decision && <p className="text-xs italic">{r.decision}</p>}
                {r.canExport && (
                  <button
                    type="button"
                    className={secondaryBtn}
                    onClick={() =>
                      run(async () => {
                        const exportData = await api('/privacy/' + r.id + '/export');
                        const url = URL.createObjectURL(
                          new Blob([JSON.stringify(exportData, null, 2)], {
                            type: 'application/json',
                          })
                        );
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = 'edumora-personal-data.json';
                        link.click();
                        URL.revokeObjectURL(url);
                      })
                    }
                  >
                    Unduh data akun
                  </button>
                )}
                {owner && ['OPEN', 'IN_REVIEW'].includes(r.status) && (
                  <form
                    className="space-y-2 pt-1"
                    onSubmit={e => {
                      const f = form(e);
                      run(() => api('/privacy/' + r.id, 'PATCH', f));
                    }}
                  >
                    <select name="status" className={field}>
                      <option value="IN_REVIEW">Dalam peninjauan</option>
                      {r.kind !== 'DELETE' && <option value="RESOLVED">Selesai</option>}
                      <option value="DECLINED">Ditolak</option>
                    </select>
                    <textarea
                      name="decision"
                      required
                      minLength={5}
                      placeholder="Catatan penanganan atau alasan"
                      className={field}
                    />
                    <button className={primaryBtn}>Simpan keputusan</button>
                  </form>
                )}
                {owner && r.kind === 'DELETE' && r.status === 'IN_REVIEW' && (
                  <div className="pt-1">
                    {revokeDraft && revokeDraft.id === r.id ? (
                      <div className="space-y-2 rounded-xl border border-red-200 bg-red-50/60 p-3 dark:border-red-900 dark:bg-red-950/40">
                        <p className="text-xs font-medium text-red-800 dark:text-red-200">
                          Cabut akses anggota pada tenant ini (rekam akademik sekolah tetap dijaga
                          sesuai retensi hukum).
                        </p>
                        <input
                          className={field}
                          minLength={10}
                          placeholder="Alasan pencabutan akses (min. 10 karakter)"
                          value={revokeDraft.decision}
                          onChange={e =>
                            setRevokeDraft({ id: r.id, decision: e.target.value })
                          }
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busy || revokeDraft.decision.trim().length < 10}
                            className="rounded-xl bg-red-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                            onClick={() => {
                              const dec = revokeDraft.decision.trim();
                              setRevokeDraft(null);
                              run(() =>
                                api('/privacy/' + r.id + '/revoke-access', 'POST', {
                                  confirmation: 'REVOKE_TENANT_ACCESS',
                                  decision: dec,
                                })
                              );
                            }}
                          >
                            Konfirmasi cabut akses
                          </button>
                          <button
                            type="button"
                            className={secondaryBtn}
                            onClick={() => setRevokeDraft(null)}
                          >
                            Kembali
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        disabled={busy}
                        type="button"
                        className="rounded-xl border border-red-300 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300"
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
        )}

        {owner && setup && (
          <section hidden={!show('schools')} className={card + ' space-y-3'}>
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
              <h2 className="font-semibold">Domain kustom sekolah</h2>
            </div>
            <form
              className="grid gap-2.5 sm:grid-cols-[1fr_1fr_auto]"
              onSubmit={e => {
                const f = form(e);
                run(() => api('/domains', 'POST', f));
              }}
            >
              <select name="schoolId" className={field}>
                {setup.schools.map((s: any) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                name="domain"
                required
                placeholder="sekolah.example.org"
                className={field}
              />
              <button className={primaryBtn} disabled={busy}>
                Klaim domain
              </button>
            </form>
            {domains.map(d => (
              <div
                key={d.id}
                className="space-y-1.5 border-t border-stone-200 pt-3 dark:border-slate-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold">
                    {d.domain} · <span className="font-mono text-xs">{d.status}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      className={secondaryBtn}
                      onClick={() => run(() => api('/domains/' + d.id + '/verify', 'POST'))}
                    >
                      Verifikasi DNS
                    </button>
                    {confirmDeleteDomainId === d.id ? (
                      <span className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            setConfirmDeleteDomainId(null);
                            void run(() => api('/domains/' + d.id, 'DELETE'));
                          }}
                          className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white cursor-pointer"
                        >
                          Ya, hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDomainId(null)}
                          className="rounded-lg border px-3 py-2 text-xs cursor-pointer"
                        >
                          Batal
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteDomainId(d.id)}
                        className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300 cursor-pointer"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
                <p className="font-mono text-xs break-all text-stone-600 dark:text-slate-300">
                  TXT _edumora.{d.domain}: {d.challenge}
                </p>
                <p className="text-xs text-stone-500">
                  Routing dan sertifikat TLS memerlukan konfigurasi deployment.
                </p>
              </div>
            ))}
          </section>
        )}

        {owner && setup && (
          <section hidden={!show('users')} className={card + ' space-y-4'}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
                <h2 className="text-base font-semibold">Setup akademik &amp; pengguna</h2>
              </div>
              <button
                type="button"
                disabled={busy}
                className="text-xs font-semibold text-indigo-800 underline dark:text-amber-300"
                onClick={() =>
                  run(async () => {
                    const r = await fetch('/api/v1/saas/export', {
                      headers: { Authorization: 'Bearer ' + token },
                    });
                    if (!r.ok) throw new Error('Ekspor gagal');
                    const url = URL.createObjectURL(await r.blob());
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'edumora-tenant-export.json';
                    a.click();
                    URL.revokeObjectURL(url);
                  })
                }
              >
                Ekspor data tenant (JSON)
              </button>
            </div>
            {Array.isArray(setup.users) && setup.users.length > 0 && (
              <div className="overflow-x-auto rounded-xl border border-stone-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-stone-50 dark:bg-slate-900 text-stone-500 uppercase text-[10px] font-mono border-b border-stone-200 dark:border-slate-800">
                    <tr>
                      <th className="px-3 py-2.5">Pengguna</th>
                      <th className="px-3 py-2.5">Peran</th>
                      <th className="px-3 py-2.5">Sekolah</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 dark:divide-slate-800">
                    {setup.users.map((m: any) => {
                      const schoolName = setup.schools?.find((s: any) => s.id === m.schoolId)?.name || 'Tingkat Yayasan';
                      const nextStatus = m.status === 'ACTIVE' ? 'REVOKED' : 'ACTIVE';
                      return (
                        <tr key={m.id}>
                          <td className="px-3 py-2.5">
                            <div className="font-semibold text-stone-900 dark:text-white">{m.user?.name || 'Pengguna'}</div>
                            <div className="text-[11px] text-stone-500 font-mono">{m.user?.email || '-'}</div>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-[11px]">{m.role}</td>
                          <td className="px-3 py-2.5 text-stone-600 dark:text-slate-300">{schoolName}</td>
                          <td className="px-3 py-2.5">
                            <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold border ${
                              m.status === 'ACTIVE'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300'
                                : 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300'
                            }`}>
                              {m.status}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 text-right">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => run(() => api(`/memberships/${m.id}/status`, 'PATCH', { status: nextStatus }))}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer disabled:opacity-50 ${
                                m.status === 'ACTIVE'
                                  ? 'border-rose-200 text-rose-700 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-300'
                                  : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900 dark:text-emerald-300'
                              }`}
                            >
                              {m.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <form
                className="space-y-2.5 rounded-xl border border-stone-200 p-4 dark:border-slate-800"
                onSubmit={e => {
                  const f = form(e);
                  run(() => api('/setup/year', 'POST', f));
                }}
              >
                <h3 className="text-sm font-semibold">Tahun ajaran</h3>
                <label className="block text-xs">
                  Sekolah
                  <select className={field} name="schoolId" required>
                    {setup.schools.map((s: any) => (
                      <option value={s.id} key={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs">
                  Tahun ajaran
                  <input className={field} name="name" placeholder="2026/2027" required />
                </label>
                <select className={field} name="semester">
                  <option>GANJIL</option>
                  <option>GENAP</option>
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-xs">
                    Tanggal mulai
                    <input className={field} type="date" name="startDate" required />
                  </label>
                  <label className="block text-xs">
                    Tanggal selesai
                    <input className={field} type="date" name="endDate" required />
                  </label>
                </div>
                <button className={primaryBtn} disabled={busy}>
                  Simpan tahun ajaran
                </button>
              </form>

              <form
                className="space-y-2.5 rounded-xl border border-stone-200 p-4 dark:border-slate-800"
                onSubmit={e => {
                  const f = form(e);
                  run(() =>
                    api('/setup/classroom', 'POST', { ...f, gradeLevel: Number(f.gradeLevel) })
                  );
                }}
              >
                <h3 className="text-sm font-semibold">Rombongan belajar</h3>
                <label className="block text-xs">
                  Tahun ajaran
                  <select name="academicYearId" className={field} required>
                    {setup.years.map((y: any) => (
                      <option key={y.id} value={y.id}>
                        {setup.schools.find((s: any) => s.id === y.schoolId)?.name} · {y.name}{' '}
                        {y.semester}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs">
                  Nama kelas
                  <input className={field} name="name" placeholder="5A" required />
                </label>
                <label className="block text-xs">
                  Tingkat
                  <input className={field} type="number" name="gradeLevel" min={1} max={13} required />
                </label>
                <button className={primaryBtn} disabled={busy || !setup.years.length}>
                  Buat kelas
                </button>
                <p className="text-xs text-stone-500">{setup.classrooms.length} kelas tersedia</p>
              </form>

              <form
                className="space-y-2.5 rounded-xl border border-stone-200 p-4 dark:border-slate-800"
                onSubmit={e => {
                  const f = form(e);
                  run(() => api('/users', 'POST', f));
                }}
              >
                <h3 className="text-sm font-semibold">Tambah pengguna</h3>
                <label className="block text-xs">
                  Sekolah
                  <select name="schoolId" className={field} required>
                    {setup.schools.map((s: any) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs">
                  Nama
                  <input className={field} name="name" required />
                </label>
                <label className="block text-xs">
                  Email
                  <input className={field} type="email" name="email" required />
                </label>
                <label className="block text-xs">
                  Sandi awal
                  <input className={field} type="password" minLength={12} name="password" required />
                </label>
                <label className="block text-xs">
                  Role
                  <select className={field} name="role">
                    {[
                      'SCHOOL_PRINCIPAL',
                      'SCHOOL_ADMIN',
                      'HOMEROOM_TEACHER',
                      'TEACHER',
                      'PARENT_GUARDIAN',
                      'STUDENT',
                  'LIBRARIAN',
                  'CANTEEN_OPERATOR',
                  'FINANCE_OFFICER','PICKUP_OFFICER','SHUTTLE_DRIVER','SHUTTLE_ASSISTANT',
                    ].map(r => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </label>
                <button className={primaryBtn} disabled={busy}>
                  Buat akun
                </button>
                <p className="text-xs text-stone-500">
                  Akun siswa/orang tua perlu relasi siswa yang diverifikasi sebelum portal dapat
                  digunakan.
                </p>
              </form>

              <form
                className="space-y-2.5 rounded-xl border border-stone-200 p-4 dark:border-slate-800"
                onSubmit={e => {
                  const native = e.nativeEvent as SubmitEvent;
                  const f = form(e);
                  const preview = (native.submitter as HTMLButtonElement)?.value !== 'import';
                  run(async () => {
                    const rows = csv
                      .trim()
                      .split(/\r?\n/)
                      .filter(Boolean)
                      .map(line => {
                        const [nis, nisn, fullName, gender] = line.split(';').map(v => v.trim());
                        return { nis, nisn, fullName, gender };
                      });
                    const response = await api('/setup/import-students', 'POST', {
                      classroomId: f.classroomId,
                      preview,
                      rows,
                    });
                    setImportMessage(
                      preview
                        ? 'Valid: ' + response.count + ' baris. Pilih impor untuk menyimpan.'
                        : 'Tersimpan: ' + response.count + ' siswa.'
                    );
                    if (!preview) setCsv('');
                  });
                }}
              >
                <h3 className="text-sm font-semibold">Impor siswa massal</h3>
                <label className="block text-xs">
                  Kelas
                  <select className={field} name="classroomId" required>
                    {setup.classrooms.map((c: any) => (
                      <option value={c.id} key={c.id}>
                        {setup.schools.find((x: any) => x.id === c.schoolId)?.name} · {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block text-xs">
                  Data teks, satu siswa per baris (NIS; NISN; Nama; L/P)
                  <textarea
                    className={field}
                    value={csv}
                    onChange={e => {
                      setCsv(e.target.value);
                      setImportMessage('');
                    }}
                    rows={5}
                    required
                    placeholder="1001;00123456;Nama Siswa;L"
                  />
                </label>
                <div className="flex gap-2">
                  <button
                    value="preview"
                    disabled={busy || !setup.classrooms.length}
                    className={secondaryBtn}
                  >
                    Validasi
                  </button>
                  <button
                    value="import"
                    disabled={busy || !setup.classrooms.length}
                    className={primaryBtn}
                  >
                    Impor
                  </button>
                </div>
                {importMessage && (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {importMessage}
                  </p>
                )}
              </form>
            </div>
          </section>
        )}

        {(admin || owner) && (
          <section hidden={!show('billing')} className={card + ' space-y-3'}>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
              <h2 className="font-semibold">Add-on kuota</h2>
            </div>
            {admin && (
              <form
                className="grid gap-2.5 sm:grid-cols-2"
                onSubmit={e => {
                  const f = form(e);
                  run(() =>
                    api('/platform/addons', 'POST', {
                      tenantId: f.tenantId,
                      kind: f.kind,
                      quantity: Number(f.quantity),
                      reference: f.reference,
                      expiresAt: new Date(String(f.expiresAt)).toISOString(),
                    })
                  );
                }}
              >
                <select className={field} name="tenantId" required>
                  <option value="">Pilih tenant</option>
                  {data?.tenants?.map((t: any) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <select className={field} name="kind">
                  {['AI_REQUESTS', 'STUDENTS', 'SCHOOLS', 'USERS'].map(k => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
                <input
                  className={field}
                  name="quantity"
                  type="number"
                  min={1}
                  max={10000}
                  required
                  placeholder="Tambahan kuota"
                />
                <input
                  className={field}
                  name="reference"
                  required
                  placeholder="Referensi kontrak/pembayaran"
                />
                <label className="text-xs font-medium">
                  Kedaluwarsa
                  <input className={field} type="datetime-local" name="expiresAt" required />
                </label>
                <div className="flex items-end">
                  <button className={primaryBtn} disabled={busy}>
                    Berikan add-on
                  </button>
                </div>
                <p className="text-xs text-stone-500 sm:col-span-2">
                  Manual setelah verifikasi kontrak atau pembayaran. Tidak membuat transaksi.
                </p>
              </form>
            )}
            {owner && catalog.length > 0 && (
              <form
                className="grid gap-2.5 rounded-xl border border-stone-200 p-3.5 sm:grid-cols-2 dark:border-slate-800"
                onSubmit={e => {
                  e.preventDefault();
                  run(() =>
                    api('/addon-orders', 'POST', { kind: selectedAddon, quantity: addonQty })
                  );
                }}
              >
                <label className="text-xs font-medium">
                  Pilih add-on
                  <select
                    className={field}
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
                <label className="text-xs font-medium">
                  Jumlah
                  <input
                    className={field}
                    type="number"
                    required
                    min={1}
                    max={10000}
                    value={addonQty}
                    onChange={e => setAddonQty(Number(e.target.value))}
                  />
                </label>
                <p className="text-sm font-semibold tabular-nums">
                  Total estimasi:{' '}
                  {money((catalog.find(x => x.kind === selectedAddon)?.unitPrice || 0) * addonQty)}
                </p>
                <button
                  disabled={busy || !selectedAddon || addonQty < 1}
                  className={primaryBtn}
                >
                  Buat tagihan add-on
                </button>
              </form>
            )}
            {owner && !catalog.length && (
              <p className="text-xs text-stone-500">
                Pembelian add-on belum diaktifkan operator.
              </p>
            )}
            {addons.map(a => (
              <div
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-2.5 text-sm dark:border-slate-800"
              >
                <span>
                  {a.kind} +{a.quantity} ·{' '}
                  {a.revokedAt
                    ? 'Dicabut'
                    : Date.parse(a.expiresAt) <= Date.now()
                      ? 'Kedaluwarsa'
                      : 'Aktif'}{' '}
                  · {new Date(a.expiresAt).toLocaleDateString('id-ID')}
                </span>
                {admin && !a.revokedAt && (
                  <button
                    type="button"
                    disabled={busy}
                    className={secondaryBtn}
                    onClick={() => run(() => api('/platform/addons/' + a.id + '/revoke', 'POST', {}))}
                  >
                    Cabut
                  </button>
                )}
              </div>
            ))}
            {owner && aiUsage && (
              <div className="space-y-1 border-t border-stone-200 pt-3 text-xs dark:border-slate-800">
                <div className="flex items-center gap-1.5 font-semibold text-stone-900 dark:text-white">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  <h3>Penggunaan AI · {aiUsage.month}</h3>
                </div>
                <p>
                  {aiUsage.requests} permintaan ·{' '}
                  {aiUsage.measuredTokens.toLocaleString('id-ID')} token terukur
                </p>
                <p className="text-stone-500">
                  {aiUsage.budgetedTokens.toLocaleString('id-ID')} /{' '}
                  {aiUsage.tokenBudget.toLocaleString('id-ID')} token anggaran ·{' '}
                  {aiUsage.unknownUsage} penggunaan belum diketahui
                </p>
                {aiUsage.pricedRequests > 0 && (
                  <p className="text-stone-500">
                    Estimasi biaya USD {(aiUsage.estimatedCostMicros / 1e6).toFixed(4)} (bukan
                    invoice penyedia)
                  </p>
                )}
              </div>
            )}
          </section>
        )}

        {(admin || owner) && (
          <section hidden={!show('billing')} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map(p => (
              <form
                key={p.code}
                className={card + ' flex flex-col justify-between space-y-3'}
                onSubmit={e => {
                  const f = form(e);
                  run(() =>
                    api('/platform/plans/' + p.code, 'PATCH', {
                      price: Number(f.price),
                      maxSchools: Number(f.maxSchools),
                      maxStudents: Number(f.maxStudents),
                      maxUsers: Number(f.maxUsers),
                      aiMonthly: Number(f.aiMonthly),
                      modules: String(f.modules)
                        .split(',')
                        .map(x => x.trim())
                        .filter(Boolean),
                    })
                  );
                }}
              >
                <div className="space-y-2">
                  <h2 className="font-semibold text-stone-900 dark:text-white">{p.name}</h2>
                  {admin ? (
                    <>
                      {['price', 'maxSchools', 'maxStudents', 'maxUsers', 'aiMonthly'].map(k => (
                        <label key={k} className="block text-xs">
                          {k}
                          <input
                            type="number"
                            min={0}
                            name={k}
                            defaultValue={(p as any)[k]}
                            className={field}
                          />
                        </label>
                      ))}
                      <label className="block text-xs">
                        Modul
                        <input name="modules" defaultValue={p.modules.join(',')} className={field} />
                      </label>
                    </>
                  ) : (
                    <>
                      <p className="font-mono text-lg font-bold tabular-nums text-indigo-950 dark:text-amber-300">
                        {p.price ? money(p.price) : 'Custom'}
                      </p>
                      <p className="text-xs text-stone-500 dark:text-slate-400">
                        {p.maxSchools} unit · {p.maxStudents.toLocaleString('id-ID')} siswa ·{' '}
                        {p.aiMonthly} AI
                      </p>
                    </>
                  )}
                </div>
                {admin ? (
                  <button className={primaryBtn + ' w-full'} disabled={busy}>
                    Simpan paket
                  </button>
                ) : (
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      disabled={busy || !p.price}
                      className={primaryBtn + ' w-full'}
                      onClick={() =>
                        run(async () =>
                          setQuote(await api('/billing/quote', 'POST', { plan: p.code }))
                        )
                      }
                    >
                      Tagihan bulanan
                    </button>
                    <button
                      type="button"
                      disabled={busy || !p.price}
                      className={secondaryBtn + ' w-full'}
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
                )}
              </form>
            ))}
          </section>
        )}

        {owner && show('billing') && quote && (
          <section className="space-y-2.5 rounded-2xl border-2 border-indigo-700 bg-white p-5 shadow-sm dark:border-indigo-500 dark:bg-[#141c28]">
            <h2 className="font-semibold">
              Estimasi tagihan {quote.plan} · {quote.billingCycle}
            </h2>
            <p className="text-sm tabular-nums">Harga paket: {money(quote.baseAmount)}</p>
            <p className="text-sm tabular-nums">Kredit sisa periode: {money(quote.creditAmount)}</p>
            <p className="font-mono text-base font-bold tabular-nums">
              Estimasi dibayar: {money(quote.amount)}
            </p>
            <p className="text-xs text-stone-500">
              Nilai dihitung kembali saat tagihan dibuat; periksa nominal sebelum pembayaran.
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={busy}
                className={primaryBtn}
                onClick={() =>
                  run(async () => {
                    await api('/invoices', 'POST', {
                      plan: quote.plan,
                      billingCycle: quote.billingCycle,
                    });
                    setQuote(null);
                  })
                }
              >
                Buat tagihan
              </button>
              <button type="button" className={secondaryBtn} onClick={() => setQuote(null)}>
                Batal
              </button>
            </div>
          </section>
        )}

        {(admin || owner) && (
          <section hidden={!show('billing')} className={card + ' space-y-2'}>
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
              <h2 className="font-semibold">Billing SaaS</h2>
            </div>
            {(admin ? data?.invoices || [] : invoices).length === 0 ? (
              <p className="py-3 text-xs text-stone-500">Belum ada tagihan SaaS tercatat.</p>
            ) : (
              (admin ? data?.invoices || [] : invoices).map((i: any) => (
                <div
                  key={i.id}
                  className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 py-3 text-sm dark:border-slate-800"
                >
                  <span className="tabular-nums">
                    {i.addonKind ? 'Add-on ' + i.addonKind + ' × ' + i.addonQuantity : i.plan} ·{' '}
                    {i.addonKind ? '30 hari' : i.billingCycle || 'MONTHLY'} · {money(i.amount)} ·{' '}
                    <span className="font-mono text-xs font-semibold">{i.status}</span>
                    {i.checkoutState === 'UNKNOWN' ? ' · Perlu rekonsiliasi' : ''}
                  </span>
                  {owner && i.status === 'PENDING' && (
                    <span className="flex items-center gap-2">
                      {i.paymentUrl && (
                        <a
                          href={i.paymentUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-indigo-700 underline dark:text-amber-300"
                        >
                          Bayar
                        </a>
                      )}
                      <button
                        type="button"
                        disabled={busy}
                        className={secondaryBtn}
                        onClick={() => run(() => api('/invoices/' + i.id + '/reconcile', 'POST'))}
                      >
                        Periksa status
                      </button>
                    </span>
                  )}
                </div>
              ))
            )}
          </section>
        )}

        <section hidden={!show('support')} className={card + ' space-y-3'}>
          <div className="flex items-center gap-2">
            <LifeBuoy className="h-4 w-4 text-indigo-700 dark:text-amber-300" />
            <h2 className="font-semibold">Customer support</h2>
          </div>
          {!admin && (
            <form
              className="space-y-2.5"
              onSubmit={e => {
                const f = form(e);
                run(() => api('/support', 'POST', f));
              }}
            >
              <input className={field} placeholder="Subjek" name="subject" required />
              <textarea className={field} placeholder="Pesan" name="message" rows={3} required />
              <button className={primaryBtn} disabled={busy}>
                Kirim tiket
              </button>
            </form>
          )}
          {(admin ? data?.tickets || [] : tickets).length === 0 ? (
            <p className="text-xs text-stone-500">Belum ada tiket dukungan.</p>
          ) : (
            (admin ? data?.tickets || [] : tickets).map((t: any) => (
              <div
                key={t.id}
                className="flex flex-wrap items-start justify-between gap-2 border-t border-stone-200 py-2.5 dark:border-slate-800"
              >
                <div>
                  <p className="text-sm font-medium">
                    {t.subject} · <span className="font-mono text-xs">{t.status}</span>
                  </p>
                  <p className="text-xs text-stone-600 dark:text-slate-300">{t.message}</p>
                </div>
                {admin && t.status === 'OPEN' && (
                  <button
                    type="button"
                    className={secondaryBtn}
                    disabled={busy}
                    onClick={() => run(() => api('/platform/support/' + t.id, 'PATCH'))}
                  >
                    Selesaikan
                  </button>
                )}
              </div>
            ))
          )}
        </section>
      </div>
    </main>
  );
}

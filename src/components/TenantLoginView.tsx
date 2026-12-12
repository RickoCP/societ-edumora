import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Building2,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  HelpCircle,
  Info,
  KeyRound,
  Lock,
  Mail,
  MessageSquare,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import EnterpriseLogin from './EnterpriseLogin.tsx';

export type SaaSPlanSummary = {
  code: string;
  name: string;
  price: number;
  maxSchools: number;
  maxStudents: number;
  maxUsers: number;
  aiMonthly: number;
  modules: string[];
};

const REMEMBER_EMAIL_KEY = 'edumora:remembered-email';

const formatIDR = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n);

const DEMO_GROUPS: Array<{
  title: string;
  accounts: Array<{ email: string; label: string; role: string; badge: string }>;
}> = [
  {
    title: 'Pimpinan & Administrasi',
    accounts: [
      { email: 'superadmin@edumora.com', label: 'Demo Platform', role: 'Super Admin SaaS', badge: 'Platform' },
      { email: 'ketua@yayasannusantara.org', label: 'Demo Yayasan', role: 'Admin Yayasan Nusantara', badge: 'Yayasan' },
      { email: 'kepala.sd@yayasannusantara.org', label: 'Kepala Sekolah', role: 'Kepala SD Nusantara', badge: 'Sekolah' },
      { email: 'staf.tu@yayasannusantara.org', label: 'Staf Tata Usaha', role: 'Admin Operasional Sekolah', badge: 'TU' },
    ],
  },
  {
    title: 'Akademik, Guru, Wali & Siswa',
    accounts: [
      { email: 'guru.budi@yayasannusantara.org', label: 'Wali Kelas 5A', role: 'Budi Pratama · Guru', badge: 'Guru' },
      { email: 'ortu.sarah@gmail.com', label: 'Orang Tua / Wali', role: 'Sarah Marlina · Wali Kenji', badge: 'Wali' },
      { email: 'kenji@siswa.yayasannusantara.org', label: 'Siswa SD', role: 'Kenji Pratama · Kelas 5A', badge: 'Siswa' },
    ],
  },
  {
    title: 'Edumora Move (Penjemputan & Shuttle)',
    accounts: [
      { email: 'satpam.move@yayasannusantara.org', label: 'Petugas Keamanan Move', role: 'Gerbang & Antrean Pintar', badge: 'Gerbang' },
      { email: 'supir.slamet@yayasannusantara.org', label: 'Pengemudi Shuttle', role: 'Armada Shuttle 01', badge: 'Supir' },
      { email: 'pendamping.rini@yayasannusantara.org', label: 'Pendamping Bus', role: 'Manifest & Keselamatan', badge: 'Bus' },
    ],
  },
  {
    title: 'Pengujian Multi-Tenant',
    accounts: [
      { email: 'kepala@mandiriharapan.sch.id', label: 'Tenant B Mandiri', role: 'Kepala Sekolah · Isolasi Tenant', badge: 'Tenant B' },
    ],
  },
];

const CAPABILITIES = [
  { icon: GraduationCap, label: 'Belajar\nOnline' },
  { icon: CalendarCheck2, label: 'Presensi\nDigital' },
  { icon: FileText, label: 'Penilaian\n& Rapor' },
  { icon: MessageSquare, label: 'Komunikasi\nSekolah' },
];

const PLAN_HIGHLIGHTS: Record<string, { tagline: string; recommended?: boolean }> = {
  BASIC: { tagline: 'Ideal untuk sekolah tunggal yang mulai mendigitalkan akademik & presensi.' },
  PROFESSIONAL: {
    tagline: 'Paling diminati untuk operasional sekolah lengkap dengan LMS, CBT, dan Edumora AI.',
    recommended: true,
  },
  FOUNDATION: { tagline: 'Dirancang untuk yayasan multi-sekolah dengan konsolidasi data terpadu.' },
  ENTERPRISE: { tagline: 'Skala besar dengan SSO Enterprise, SLA khusus, dan integrasi perangkat fisik.' },
};

function EdumoraCapLogo({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="edumoraLoginHex" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7C5CFA" />
          <stop offset="55%" stopColor="#5B21B6" />
          <stop offset="100%" stopColor="#4318A8" />
        </linearGradient>
      </defs>
      <path
        d="M24 3.5 L41.5 13.5 L41.5 34.5 L24 44.5 L6.5 34.5 L6.5 13.5 Z"
        fill="url(#edumoraLoginHex)"
      />
      <path
        d="M24 14 L36.5 20.2 L24 26.4 L11.5 20.2 Z"
        fill="#FFFFFF"
      />
      <path
        d="M16 23.8 V30.3 C16 32.3 19.6 34 24 34 C28.4 34 32 32.3 32 30.3 V23.8 L24 27.8 Z"
        fill="#EDE9FE"
      />
      <path
        d="M35.5 20.6 V28.5"
        stroke="#FFFFFF"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="35.5" cy="29.6" r="1.8" fill="#DDD6FE" />
    </svg>
  );
}

function LoginHeroSchoolArt({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 220"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="lhWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E9E4FF" />
        </linearGradient>
        <linearGradient id="lhRoof" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9A80FF" />
          <stop offset="100%" stopColor="#6D4AFF" />
        </linearGradient>
        <linearGradient id="lhGlass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C4E2FF" />
          <stop offset="100%" stopColor="#7AB8FF" />
        </linearGradient>
        <linearGradient id="lhTree" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9CE86B" />
          <stop offset="65%" stopColor="#4BBF58" />
          <stop offset="100%" stopColor="#2A8C4A" />
        </linearGradient>
        <linearGradient id="lhSkin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE1C7" />
          <stop offset="100%" stopColor="#F5BA92" />
        </linearGradient>
        <linearGradient id="lhBlazer" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E6CFAF" />
          <stop offset="100%" stopColor="#C5A37B" />
        </linearGradient>
        <linearGradient id="lhTablet" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6D4AFF" />
          <stop offset="100%" stopColor="#4523A8" />
        </linearGradient>
        <linearGradient id="lhGround" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.45" />
          <stop offset="50%" stopColor="#DDD6FE" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.4" />
        </linearGradient>
      </defs>

      {/* Soft platform glow */}
      <ellipse cx="185" cy="186" rx="158" ry="20" fill="url(#lhGround)" />

      {/* Flagpole & Indonesian Flag */}
      <rect x="179" y="14" width="2.8" height="42" rx="1.4" fill="#94A3B8" />
      <circle cx="180.4" cy="13.5" r="2.5" fill="#FBBF24" />
      <path d="M181.8 16 Q196 13 210 17 L210 25.5 Q196 21.5 181.8 24.5 Z" fill="#EF4444" />
      <path d="M181.8 24.5 Q196 21.5 210 25.5 L210 34 Q196 30 181.8 33 Z" fill="#FFFFFF" />

      {/* School Building Wings */}
      <rect x="74" y="76" width="212" height="100" rx="8" fill="url(#lhWall)" stroke="#D8D0FA" strokeWidth="1.5" />
      <path d="M62 80 L94 56 L266 56 L298 80 Z" fill="url(#lhRoof)" />
      {/* Center Gable & Clock */}
      <rect x="138" y="64" width="84" height="112" rx="6" fill="#FFFFFF" stroke="#DDD6FE" strokeWidth="1.5" />
      <path d="M128 68 L180 34 L232 68 Z" fill="url(#lhRoof)" />
      <path d="M139 68 L180 42 L221 68 Z" fill="#EDE9FE" />
      <circle cx="180" cy="63" r="12" fill="#FFFFFF" stroke="#8B5CF6" strokeWidth="2.4" />
      <path d="M180 56 V63 L185 65.5" stroke="#5B21B6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

      {/* School Windows */}
      {[88, 108, 232, 252].map(x => (
        <g key={`win-${x}`}>
          <rect x={x} y="88" width="15" height="22" rx="3" fill="url(#lhGlass)" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x={x} y="120" width="15" height="22" rx="3" fill="url(#lhGlass)" stroke="#FFFFFF" strokeWidth="1.5" />
        </g>
      ))}
      <rect x="150" y="88" width="16" height="20" rx="3" fill="url(#lhGlass)" stroke="#EDE9FE" strokeWidth="1.4" />
      <rect x="194" y="88" width="16" height="20" rx="3" fill="url(#lhGlass)" stroke="#EDE9FE" strokeWidth="1.4" />
      <rect x="166" y="132" width="28" height="44" rx="5" fill="#7C5CFA" />
      <rect x="171" y="138" width="7" height="26" rx="2" fill="#C4B5FD" />
      <rect x="182" y="138" width="7" height="26" rx="2" fill="#C4B5FD" />

      {/* Left Lush Tree */}
      <rect x="48" y="142" width="10" height="38" rx="4" fill="#925634" />
      <circle cx="40" cy="126" r="22" fill="url(#lhTree)" />
      <circle cx="62" cy="124" r="22" fill="url(#lhTree)" />
      <circle cx="52" cy="108" r="21" fill="#7AE05E" />
      <ellipse cx="47" cy="101" rx="8" ry="5" fill="#C3F99E" fillOpacity="0.65" />

      {/* Right Lush Tree */}
      <rect x="304" y="134" width="11" height="46" rx="4" fill="#925634" />
      <circle cx="296" cy="116" r="25" fill="url(#lhTree)" />
      <circle cx="322" cy="118" r="24" fill="url(#lhTree)" />
      <circle cx="310" cy="96" r="23" fill="#7AE05E" />
      <ellipse cx="304" cy="88" rx="9" ry="6" fill="#C3F99E" fillOpacity="0.65" />

      {/* Boy Student (Left Foreground) */}
      <g transform="translate(88, 108)">
        {/* Raised Arm */}
        <path d="M12 68 Q-4 58 -2 38" stroke="#FFE1C7" strokeWidth="11" strokeLinecap="round" />
        <circle cx="-2" cy="34" r="7" fill="#F8C8A4" />
        {/* Backpack straps & shirt */}
        <path d="M8 92 Q12 62 34 62 Q56 62 60 92 Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.2" />
        <path d="M14 66 L19 92" stroke="#312E81" strokeWidth="5" strokeLinecap="round" />
        <path d="M54 66 L49 92" stroke="#312E81" strokeWidth="5" strokeLinecap="round" />
        <path d="M31 64 L37 64 L35.5 84 L34 87 L32.5 84 Z" fill="#5B21B6" />
        {/* Neck & Head */}
        <rect x="28" y="50" width="12" height="14" rx="5" fill="#F0B58B" />
        <ellipse cx="34" cy="36" rx="20" ry="21" fill="url(#lhSkin)" />
        {/* Hair */}
        <path d="M14 33 Q14 11 36 11 Q54 11 54 32 Q46 21 34 22 Q22 22 14 33 Z" fill="#272038" />
        {/* Face */}
        <circle cx="27" cy="36" r="2.7" fill="#1E1B4B" />
        <circle cx="41" cy="36" r="2.7" fill="#1E1B4B" />
        <circle cx="28" cy="35" r="0.9" fill="#FFFFFF" />
        <circle cx="42" cy="35" r="0.9" fill="#FFFFFF" />
        <ellipse cx="22" cy="41" rx="3.4" ry="2" fill="#FDA4AF" fillOpacity="0.6" />
        <ellipse cx="46" cy="41" rx="3.4" ry="2" fill="#FDA4AF" fillOpacity="0.6" />
        <path d="M28 44 Q34 50 40 44" stroke="#B4534B" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </g>

      {/* Teacher (Center Foreground) */}
      <g transform="translate(154, 72)">
        {/* Hair back */}
        <path d="M16 42 Q12 82 28 90 L76 90 Q90 80 86 42 Z" fill="#231D36" />
        {/* Raised hand */}
        <path d="M22 104 Q2 88 8 60" stroke="url(#lhBlazer)" strokeWidth="14" strokeLinecap="round" />
        <circle cx="9" cy="54" r="8.5" fill="url(#lhSkin)" />
        {/* Shoulders / Blazer */}
        <path d="M12 132 Q16 86 52 86 Q88 86 92 132 Z" fill="url(#lhBlazer)" />
        <path d="M36 86 L52 118 L68 86 Z" fill="#FFFFFF" />
        {/* Neck & Head */}
        <rect x="44" y="70" width="16" height="18" rx="6" fill="#F0B58B" />
        <ellipse cx="52" cy="48" rx="25" ry="27" fill="url(#lhSkin)" />
        {/* Hair Bangs */}
        <path d="M26 44 Q28 16 54 16 Q79 16 78 46 Q68 29 52 30 Q36 30 26 44 Z" fill="#231D36" />
        {/* Face */}
        <circle cx="43" cy="47" r="3.2" fill="#1E1B4B" />
        <circle cx="61" cy="47" r="3.2" fill="#1E1B4B" />
        <circle cx="44" cy="45.8" r="1.1" fill="#FFFFFF" />
        <circle cx="62" cy="45.8" r="1.1" fill="#FFFFFF" />
        <ellipse cx="36" cy="54" rx="4.5" ry="2.6" fill="#FDA4AF" fillOpacity="0.6" />
        <ellipse cx="68" cy="54" rx="4.5" ry="2.6" fill="#FDA4AF" fillOpacity="0.6" />
        <path d="M44 58 Q52 65 60 58" stroke="#C2414B" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        {/* Purple Tablet */}
        <rect x="22" y="102" width="46" height="32" rx="6" fill="url(#lhTablet)" stroke="#C4B5FD" strokeWidth="1.5" />
        <circle cx="45" cy="118" r="4" fill="#A78BFA" fillOpacity="0.55" />
      </g>

      {/* Hijab Girl Student (Right Foreground) */}
      <g transform="translate(244, 108)">
        {/* Backpack behind */}
        <rect x="44" y="64" width="18" height="34" rx="8" fill="#1E1B4B" />
        {/* Hijab outer */}
        <path d="M6 68 Q6 14 34 14 Q62 14 62 68 L64 94 L4 94 Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.4" />
        {/* Face inside hijab */}
        <ellipse cx="32" cy="44" rx="17" ry="18" fill="url(#lhSkin)" />
        <circle cx="26" cy="43" r="2.6" fill="#1E1B4B" />
        <circle cx="38" cy="43" r="2.6" fill="#1E1B4B" />
        <circle cx="27" cy="42" r="0.9" fill="#FFFFFF" />
        <circle cx="39" cy="42" r="0.9" fill="#FFFFFF" />
        <ellipse cx="21" cy="48" rx="3.2" ry="1.9" fill="#FDA4AF" fillOpacity="0.6" />
        <ellipse cx="43" cy="48" rx="3.2" ry="1.9" fill="#FDA4AF" fillOpacity="0.6" />
        <path d="M27 51 Q32 56 37 51" stroke="#C2414B" strokeWidth="2.1" strokeLinecap="round" fill="none" />
        {/* Purple Notebook */}
        <rect x="14" y="72" width="32" height="24" rx="5" fill="#8B5CF6" stroke="#DDD6FE" strokeWidth="1.5" />
        <rect x="20" y="77" width="16" height="3.5" rx="1.5" fill="#EDE9FE" />
      </g>
    </svg>
  );
}

const inputBaseCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-[#5B21B6] focus:bg-white focus:outline-none focus:ring-3 focus:ring-[#6D28D9]/15 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-violet-400';

export function TenantLogin({
  onLogin,
  onSso,
  demo,
}: {
  onSso: (session: any) => Promise<void>;
  onLogin: (email: string, password: string, mfaCode?: string) => Promise<void>;
  demo: boolean;
}) {
  const [view, setView] = useState<'login' | 'pricing'>('login');
  const [email, setEmail] = useState<string>(() => {
    try {
      return localStorage.getItem(REMEMBER_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState<boolean>(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBER_EMAIL_KEY));
    } catch {
      return true;
    }
  });
  const [showPassword, setShowPassword] = useState(false);

  // MFA is hidden until required by backend or explicitly toggled by user
  const [showMfa, setShowMfa] = useState(false);
  const [mfaRequiredNotice, setMfaRequiredNotice] = useState(false);
  const [mfaCode, setMfaCode] = useState('');
  const mfaInputRef = useRef<HTMLInputElement>(null);

  const [busy, setBusy] = useState(false);
  const [busyDemoEmail, setBusyDemoEmail] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Dedicated overlays/sheets so main login stays crisp & zero duplicate inputs
  const [demoSheetOpen, setDemoSheetOpen] = useState(false);
  const [trialModalOpen, setTrialModalOpen] = useState(false);
  const [trialPlanCode, setTrialPlanCode] = useState<string>('PROFESSIONAL');
  const [recoveryModalOpen, setRecoveryModalOpen] = useState(false);
  const [recoveryTab, setRecoveryTab] = useState<'reset' | 'invite' | 'verify'>('reset');
  const [recoveryAction, setRecoveryAction] = useState<
    'request-reset' | 'reset-password' | 'accept-invite' | 'request-verification' | 'verify-email'
  >('request-reset');
  const [inviteNeedsMfa, setInviteNeedsMfa] = useState(false);
  const [recoveryMessage, setRecoveryMessage] = useState('');
  const [recoveryError, setRecoveryError] = useState('');
  const [recoveryBusy, setRecoveryBusy] = useState(false);

  const [ssoOpen, setSsoOpen] = useState(false);
  const [ssoEnabled, setSsoEnabled] = useState(false);
  const [hasSsoCallback, setHasSsoCallback] = useState(false);
  const [ssoNotice, setSsoNotice] = useState('');

  const [infoModal, setInfoModal] = useState<'help' | 'privacy' | 'terms' | null>(null);
  const [plans, setPlans] = useState<SaaSPlanSummary[]>([]);

  useEffect(() => {
    fetch('/api/v1/saas/plans')
      .then(r => r.json())
      .then(x => setPlans(Array.isArray(x.data) ? x.data : []))
      .catch(() => {});

    fetch('/api/v1/auth/sso/config')
      .then(r => r.json())
      .then(j => setSsoEnabled(j.data?.browserEnabled === true))
      .catch(() => {});

    const query = new URLSearchParams(window.location.search);
    if (query.has('code') || query.has('error')) {
      setHasSsoCallback(true);
      setSsoOpen(true);
    }
  }, []);

  useEffect(() => {
    if (showMfa && mfaRequiredNotice) {
      mfaInputRef.current?.focus();
    }
  }, [showMfa, mfaRequiredNotice]);

  // Close overlays with Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (infoModal) setInfoModal(null);
      else if (demoSheetOpen) setDemoSheetOpen(false);
      else if (trialModalOpen) setTrialModalOpen(false);
      else if (recoveryModalOpen) setRecoveryModalOpen(false);
      else if (ssoOpen && !hasSsoCallback) setSsoOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [infoModal, demoSheetOpen, trialModalOpen, recoveryModalOpen, ssoOpen, hasSsoCallback]);

  const handleLoginSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (rememberMe && email.trim()) {
        try {
          localStorage.setItem(REMEMBER_EMAIL_KEY, email.trim());
        } catch {
          // ignore storage errors
        }
      } else {
        try {
          localStorage.removeItem(REMEMBER_EMAIL_KEY);
        } catch {
          // ignore
        }
      }
      await onLogin(email.trim(), password, showMfa && mfaCode.trim() ? mfaCode.trim() : undefined);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Tidak dapat terhubung ke server.';
      if (/mfa|autentikator|pemulihan/i.test(msg)) {
        setShowMfa(true);
        setMfaRequiredNotice(true);
        setError('Akun ini dilindungi MFA. Masukkan kode autentikator 6 digit atau kode pemulihan Anda.');
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async (demoEmail: string) => {
    setBusyDemoEmail(demoEmail);
    setError('');
    try {
      await onLogin(demoEmail, 'password123');
      setDemoSheetOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk ke akun demo.');
      setDemoSheetOpen(false);
    } finally {
      setBusyDemoEmail(null);
    }
  };

  const openRecovery = (tab: 'reset' | 'invite' | 'verify') => {
    setRecoveryTab(tab);
    setRecoveryAction(
      tab === 'reset' ? 'request-reset' : tab === 'invite' ? 'accept-invite' : 'request-verification'
    );
    setRecoveryMessage('');
    setRecoveryError('');
    setInviteNeedsMfa(false);
    setRecoveryModalOpen(true);
  };

  const handleTrialSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const val = (k: string) => String(fd.get(k) || '').trim();
    setBusy(true);
    setError('');
    try {
      const r = await fetch('/api/v1/saas/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantName: val('tenantName'),
          slug: val('slug'),
          name: val('name'),
          email: val('trialEmail'),
          password: val('trialPassword'),
          school: {
            name: val('school'),
            npsn: val('npsn'),
            level: val('level'),
          },
        }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error?.message || 'Registrasi workspace gagal.');
      setTrialModalOpen(false);
      await onLogin(val('trialEmail'), val('trialPassword'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registrasi gagal.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecoverySubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setRecoveryBusy(true);
    setRecoveryMessage('');
    setRecoveryError('');
    try {
      const fd = Object.fromEntries(new FormData(e.currentTarget));
      const r = await fetch('/api/v1/auth/' + recoveryAction, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fd),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error?.message || 'Permintaan tidak dapat diproses.');
      setRecoveryMessage(
        j.data?.demoToken
          ? `Permintaan berhasil. Kode demo: ${j.data.demoToken}`
          : 'Permintaan berhasil diproses. Silakan periksa kotak masuk email Anda.'
      );
    } catch (err) {
      setRecoveryError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
    } finally {
      setRecoveryBusy(false);
    }
  };

  // =========================================================================
  // VIEW 2: DEDICATED "HARGA & BERLANGGANAN" PAGE
  // =========================================================================
  if (view === 'pricing') {
    return (
      <main className="min-h-screen bg-gradient-to-b from-[#EFEAFF] via-[#F7F5FF] to-white px-4 py-6 text-slate-900 dark:from-[#120F26] dark:via-[#0D111D] dark:to-[#0A0E17] dark:text-slate-100 sm:px-8 sm:py-10">
        <div className="mx-auto max-w-6xl space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <EdumoraCapLogo className="h-9 w-9 shrink-0" />
              <div>
                <div className="text-base font-extrabold tracking-tight text-[#2E1065] dark:text-white">
                  Edumora
                </div>
                <div className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Harga &amp; Berlangganan
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {demo && (
                <button
                  type="button"
                  onClick={() => setDemoSheetOpen(true)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#5B21B6] transition hover:bg-violet-50 dark:border-violet-800/70 dark:bg-slate-900 dark:text-violet-300 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Coba Demo
                </button>
              )}
              <button
                type="button"
                onClick={() => setView('login')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#5B21B6] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#4C1D95] cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Kembali ke Login
              </button>
            </div>
          </header>

          <section className="max-w-2xl space-y-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#1E1047] dark:text-white sm:text-3xl">
              Paket Berlangganan Edumora untuk Sekolah &amp; Yayasan
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Mulai dengan uji coba gratis 14 hari tanpa kartu kredit. Semua paket dilengkapi
              isolasi data multi-tenant, keamanan berlapis, dan dukungan onboarding sekolah.
            </p>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map(plan => {
              const meta = PLAN_HIGHLIGHTS[plan.code] || {
                tagline: 'Solusi operasional sekolah modern terintegrasi.',
              };
              const isRec = Boolean(meta.recommended);
              return (
                <article
                  key={plan.code}
                  className={`flex flex-col justify-between rounded-2xl border p-5 transition ${
                    isRec
                      ? 'border-[#6D28D9] bg-white shadow-[0_18px_40px_-20px_rgba(91,33,182,0.38)] ring-1 ring-[#6D28D9]/20 dark:border-violet-500 dark:bg-[#16192C]'
                      : 'border-violet-100 bg-white shadow-xs dark:border-slate-800 dark:bg-[#131826]'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                        {plan.name}
                      </h2>
                      {isRec && (
                        <span className="rounded-full bg-[#EDE9FE] px-2.5 py-0.5 text-[10.5px] font-bold text-[#5B21B6] dark:bg-violet-950 dark:text-violet-300">
                          Populer
                        </span>
                      )}
                    </div>

                    <div className="pt-1">
                      <div className="text-2xl font-extrabold tracking-tight tabular-nums text-[#3B0764] dark:text-violet-300">
                        {plan.price ? formatIDR(plan.price) : 'Kustom'}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {plan.price ? 'per bulan · tagihan fleksibel' : 'hubungi tim kemitraan'}
                      </div>
                    </div>

                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {meta.tagline}
                    </p>

                    <ul className="space-y-2 border-t border-slate-100 pt-3 text-xs text-slate-700 dark:border-slate-800 dark:text-slate-300">
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#6D28D9] dark:text-violet-400" />
                        <span>Hingga {plan.maxSchools.toLocaleString('id-ID')} sekolah</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#6D28D9] dark:text-violet-400" />
                        <span>Hingga {plan.maxStudents.toLocaleString('id-ID')} siswa aktif</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#6D28D9] dark:text-violet-400" />
                        <span>{plan.modules.length} kapabilitas sekolah terintegrasi</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#6D28D9] dark:text-violet-400" />
                        <span>{plan.aiMonthly.toLocaleString('id-ID')} kuota Edumora AI/bulan</span>
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setTrialPlanCode(plan.code);
                      setError('');
                      setTrialModalOpen(true);
                    }}
                    className={`mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition cursor-pointer ${
                      isRec
                        ? 'bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white hover:opacity-95'
                        : 'border border-violet-200 bg-[#F7F5FF] text-[#4C1D95] hover:bg-[#EDE9FE] dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-200 dark:hover:bg-violet-950'
                    }`}
                  >
                    <span>{plan.price ? 'Mulai Trial 14 Hari' : 'Daftar Trial Enterprise'}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </article>
              );
            })}
          </section>
        </div>

        {/* Modals remain available in Pricing view */}
        {renderModals()}
      </main>
    );
  }

  function renderModals() {
    return (
      <>
        {/* 1. BOTTOM SHEET: COBA DEMO EDUMORA */}
        {demo && demoSheetOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-[2px] sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Coba Demo Edumora"
            onClick={() => setDemoSheetOpen(false)}
          >
            <div
              className="flex max-h-[86vh] w-full max-w-lg flex-col rounded-t-[28px] border border-violet-100 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#131826] sm:rounded-3xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="shrink-0 px-5 pt-3 pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="mx-auto mb-3 h-1.5 w-11 rounded-full bg-slate-200 dark:bg-slate-700 sm:hidden" />
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Coba Demo Edumora
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Pilih peran untuk masuk instan ke lingkungan demo terisolasi dengan data sintetis.
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Tutup daftar demo"
                    onClick={() => setDemoSheetOpen(false)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 pb-[max(20px,env(safe-area-inset-bottom))]">
                {DEMO_GROUPS.map(group => (
                  <div key={group.title} className="space-y-2">
                    <h3 className="text-[11px] font-bold tracking-wider text-[#5B21B6] uppercase dark:text-violet-300">
                      {group.title}
                    </h3>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {group.accounts.map(acc => {
                        const isLoadingThis = busyDemoEmail === acc.email;
                        return (
                          <button
                            key={acc.email}
                            type="button"
                            disabled={Boolean(busyDemoEmail)}
                            onClick={() => void handleDemoLogin(acc.email)}
                            className="flex min-h-[54px] items-center justify-between gap-2 rounded-2xl border border-violet-100/90 bg-[#FAF9FF] px-3.5 py-2.5 text-left transition hover:border-[#6D28D9]/50 hover:bg-[#F3EFFE] disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900/75 dark:hover:border-violet-500/60 dark:hover:bg-slate-800/80 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                {acc.label}
                              </div>
                              <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                                {isLoadingThis ? 'Membuka sesi...' : acc.role}
                              </div>
                            </div>
                            <ChevronRight className="h-4 w-4 shrink-0 text-[#6D28D9] dark:text-violet-400" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 2. MODAL: DAFTAR TRIAL 14 HARI */}
        {trialModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-[2px] sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Daftar Trial 14 Hari"
            onClick={() => setTrialModalOpen(false)}
          >
            <div
              className="flex max-h-[90vh] w-full max-w-md flex-col rounded-t-[28px] border border-violet-100 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#131826] sm:rounded-3xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Daftar Trial 14 Hari
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Buat workspace sekolah baru terisolasi ({trialPlanCode}).
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup pendaftaran trial"
                  onClick={() => setTrialModalOpen(false)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form
                onSubmit={handleTrialSubmit}
                className="flex-1 space-y-3 overflow-y-auto px-5 py-4 pb-[max(20px,env(safe-area-inset-bottom))]"
              >
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Yayasan / Institusi
                  <input
                    className={inputBaseCls + ' mt-1'}
                    name="tenantName"
                    required
                    minLength={3}
                    placeholder="Yayasan Pendidikan Harapan"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Slug Workspace
                  <input
                    className={inputBaseCls + ' mt-1'}
                    name="slug"
                    required
                    pattern="[a-z0-9][a-z0-9-]{2,49}"
                    placeholder="yayasan-harapan"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nama Sekolah
                    <input
                      className={inputBaseCls + ' mt-1'}
                      name="school"
                      required
                      placeholder="SD Harapan"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    NPSN
                    <input
                      className={inputBaseCls + ' mt-1'}
                      name="npsn"
                      required
                      placeholder="20109988"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Jenjang
                    <select className={inputBaseCls + ' mt-1'} name="level">
                      {['TK', 'SD', 'SMP', 'SMA', 'SMK', 'PESANTREN'].map(l => (
                        <option key={l}>{l}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nama Pengelola
                    <input
                      className={inputBaseCls + ' mt-1'}
                      name="name"
                      required
                      placeholder="Ahmad Fauzi"
                    />
                  </label>
                </div>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email Pengelola
                  <input
                    className={inputBaseCls + ' mt-1'}
                    type="email"
                    name="trialEmail"
                    required
                    placeholder="admin@sekolah.sch.id"
                  />
                </label>

                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Kata Sandi (min. 12 karakter)
                  <input
                    className={inputBaseCls + ' mt-1'}
                    type="password"
                    name="trialPassword"
                    required
                    minLength={12}
                    autoComplete="new-password"
                    placeholder="Minimal 12 karakter"
                  />
                </label>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  <span>{busy ? 'Membuat workspace...' : 'Buat Workspace Trial'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        )}

        {/* 3. MODAL: PEMULIHAN AKUN & AKTIVASI UNDANGAN */}
        {recoveryModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-[2px] sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Pemulihan Akun dan Aktivasi Undangan"
            onClick={() => setRecoveryModalOpen(false)}
          >
            <div
              className="flex max-h-[90vh] w-full max-w-md flex-col rounded-t-[28px] border border-violet-100 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#131826] sm:rounded-3xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {recoveryTab === 'invite'
                      ? 'Aktivasi Akun Undangan'
                      : recoveryTab === 'verify'
                        ? 'Verifikasi Email Akun'
                        : 'Pemulihan Kata Sandi'}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Kelola pemulihan akses, verifikasi email, atau terima undangan sekolah.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup bantuan akun"
                  onClick={() => setRecoveryModalOpen(false)}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="px-5 pt-3">
                <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                  {([
                    ['reset', 'Lupa Sandi', 'request-reset'],
                    ['invite', 'Undangan', 'accept-invite'],
                    ['verify', 'Verifikasi', 'request-verification'],
                  ] as const).map(([tabKey, tabLabel, defaultAct]) => (
                    <button
                      key={tabKey}
                      type="button"
                      onClick={() => {
                        setRecoveryTab(tabKey);
                        setRecoveryAction(defaultAct);
                        setRecoveryMessage('');
                        setRecoveryError('');
                      }}
                      className={`min-h-[36px] rounded-lg px-2 text-xs font-bold transition cursor-pointer ${
                        recoveryTab === tabKey
                          ? 'bg-white text-[#5B21B6] shadow-xs dark:bg-slate-800 dark:text-violet-300'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                      }`}
                    >
                      {tabLabel}
                    </button>
                  ))}
                </div>
              </div>

              <form
                onSubmit={handleRecoverySubmit}
                className="space-y-3 overflow-y-auto px-5 py-4 pb-[max(20px,env(safe-area-inset-bottom))]"
              >
                {recoveryTab === 'reset' && (
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setRecoveryAction('request-reset')}
                      className={`flex-1 rounded-xl border py-2 font-semibold cursor-pointer ${
                        recoveryAction === 'request-reset'
                          ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#5B21B6] dark:bg-violet-950/60 dark:text-violet-200'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      1. Kirim Kode Reset
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecoveryAction('reset-password')}
                      className={`flex-1 rounded-xl border py-2 font-semibold cursor-pointer ${
                        recoveryAction === 'reset-password'
                          ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#5B21B6] dark:bg-violet-950/60 dark:text-violet-200'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      2. Atur Sandi Baru
                    </button>
                  </div>
                )}

                {recoveryTab === 'verify' && (
                  <div className="flex gap-2 text-xs">
                    <button
                      type="button"
                      onClick={() => setRecoveryAction('request-verification')}
                      className={`flex-1 rounded-xl border py-2 font-semibold cursor-pointer ${
                        recoveryAction === 'request-verification'
                          ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#5B21B6] dark:bg-violet-950/60 dark:text-violet-200'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      1. Kirim Verifikasi
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecoveryAction('verify-email')}
                      className={`flex-1 rounded-xl border py-2 font-semibold cursor-pointer ${
                        recoveryAction === 'verify-email'
                          ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#5B21B6] dark:bg-violet-950/60 dark:text-violet-200'
                          : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                      }`}
                    >
                      2. Masukkan Kode
                    </button>
                  </div>
                )}

                {recoveryAction.startsWith('request') ? (
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Email Akun
                    <input
                      required
                      type="email"
                      name="email"
                      placeholder="nama@sekolah.sch.id"
                      className={inputBaseCls + ' mt-1'}
                    />
                  </label>
                ) : (
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {recoveryAction === 'accept-invite' ? 'Kode Undangan Sekolah' : 'Kode Verifikasi dari Email'}
                    <input
                      required
                      name="token"
                      placeholder="Tempel kode dari email"
                      className={inputBaseCls + ' mt-1'}
                    />
                  </label>
                )}

                {recoveryAction === 'accept-invite' && (
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nama Lengkap
                    <input
                      required
                      name="name"
                      placeholder="Nama sesuai data sekolah"
                      className={inputBaseCls + ' mt-1'}
                    />
                  </label>
                )}

                {['accept-invite', 'reset-password'].includes(recoveryAction) && (
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Kata Sandi Baru (min. 12 karakter)
                    <input
                      required
                      minLength={12}
                      type="password"
                      name="password"
                      autoComplete="new-password"
                      placeholder="Minimal 12 karakter"
                      className={inputBaseCls + ' mt-1'}
                    />
                  </label>
                )}

                {recoveryAction === 'accept-invite' && (
                  <div>
                    {!inviteNeedsMfa ? (
                      <button
                        type="button"
                        onClick={() => setInviteNeedsMfa(true)}
                        className="text-xs font-semibold text-[#5B21B6] hover:underline dark:text-violet-300 cursor-pointer"
                      >
                        Akun lama sudah mengaktifkan MFA?
                      </button>
                    ) : (
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                        Kode MFA Akun Lama
                        <input
                          name="mfaCode"
                          autoComplete="one-time-code"
                          placeholder="Masukkan 6 digit kode MFA"
                          className={inputBaseCls + ' mt-1'}
                        />
                      </label>
                    )}
                  </div>
                )}

                {recoveryError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
                  >
                    {recoveryError}
                  </p>
                )}

                {recoveryMessage && (
                  <p
                    role="status"
                    className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium break-all text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200"
                  >
                    {recoveryMessage}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={recoveryBusy}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-4 py-2.5 text-sm font-bold text-white transition hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {recoveryBusy ? 'Memproses...' : 'Lanjutkan'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* 4. MODAL: ENTERPRISE SSO / AKUN GOOGLE SEKOLAH */}
        {ssoOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-[2px] sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Autentikasi SSO Sekolah"
            onClick={() => {
              if (!hasSsoCallback) setSsoOpen(false);
            }}
          >
            <div
              className="w-full max-w-md rounded-t-[28px] border border-violet-100 bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-[#131826] sm:rounded-3xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-[#5B21B6] dark:text-violet-400" />
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    SSO Sekolah &amp; Google Workspace
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Tutup dialog SSO"
                  onClick={() => setSsoOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {ssoEnabled || hasSsoCallback ? (
                <EnterpriseLogin onComplete={onSso} />
              ) : (
                <div className="space-y-3">
                  <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    Autentikasi Single Sign-On (Google Workspace / OIDC Sekolah) mendukung login
                    terpadu multi-tenant setelah penyedia identitas dikonfigurasi oleh Admin Yayasan
                    pada menu <strong>Workspace &amp; Langganan → Integrasi</strong>.
                  </p>
                  {ssoNotice && (
                    <p className="rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs text-violet-900 dark:border-violet-800 dark:bg-violet-950/50 dark:text-violet-200">
                      {ssoNotice}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setSsoOpen(false)}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center rounded-xl bg-[#5B21B6] px-4 text-xs font-bold text-white cursor-pointer"
                    >
                      Masuk dengan Email Sekolah
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSsoOpen(false);
                        openRecovery('invite');
                      }}
                      className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-slate-200 px-3.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      Aktivasi Undangan
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 5. MODAL: PUSAT BANTUAN / PRIVASI / SYARAT */}
        {infoModal && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-[2px] sm:items-center sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={
              infoModal === 'help'
                ? 'Pusat Bantuan'
                : infoModal === 'privacy'
                  ? 'Kebijakan Privasi'
                  : 'Syarat Penggunaan'
            }
            onClick={() => setInfoModal(null)}
          >
            <div
              className="w-full max-w-md rounded-t-[28px] border border-violet-100 bg-white p-5 pb-[max(20px,env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-[#131826] sm:rounded-3xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  {infoModal === 'help'
                    ? 'Pusat Bantuan Edumora'
                    : infoModal === 'privacy'
                      ? 'Kebijakan Privasi'
                      : 'Syarat Penggunaan'}
                </h2>
                <button
                  type="button"
                  aria-label="Tutup informasi"
                  onClick={() => setInfoModal(null)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {infoModal === 'help' && (
                  <>
                    <p>
                      Butuh aktivasi akun siswa, wali murid, atau guru? Hubungi operator tata usaha
                      sekolah Anda atau gunakan tombol <strong>Aktivasi Undangan</strong> bila Anda
                      sudah menerima kode undangan dari sekolah.
                    </p>
                    <p>
                      Jika lupa kata sandi, klik <strong>Lupa kata sandi?</strong> di formulir
                      masuk untuk menerima kode pemulihan ke email terdaftar.
                    </p>
                  </>
                )}
                {infoModal === 'privacy' && (
                  <>
                    <p>
                      Edumora melindungi data identitas anak, presensi, akademik, dan lokasi
                      transportasi sekolah dengan isolasi multi-tenant yang ketat serta enkripsi
                      sesi berbasis peran (RBAC).
                    </p>
                    <p>
                      Akses informasi siswa dibatasi hanya kepada wali sah, sekolah terdaftar, dan
                      petugas berwenang sesuai kebijakan perlindungan data pendidikan.
                    </p>
                  </>
                )}
                {infoModal === 'terms' && (
                  <>
                    <p>
                      Penggunaan workspace Edumora tunduk pada perjanjian layanan institusi sekolah
                      atau yayasan Anda, termasuk kewajiban menjaga kerahasiaan kredensial akun dan
                      kode autentikator MFA.
                    </p>
                    <p>
                      Seluruh aktivitas kritis seperti serah terima penjemputan, penilaian, dan
                      perubahan data tercatat pada jejak audit institusi.
                    </p>
                  </>
                )}
              </div>

              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-[#5B21B6] px-4 text-xs font-bold text-white cursor-pointer"
                >
                  Mengerti
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // =========================================================================
  // VIEW 1: PRIMARY MOBILE-FIRST & RESPONSIVE LOGIN PAGE
  // =========================================================================
  return (
    <main className="relative min-h-screen overflow-x-clip bg-gradient-to-b from-[#EDE9FE] via-[#F7F5FF] to-white text-slate-900 dark:from-[#14102B] dark:via-[#0D111D] dark:to-[#090D16] dark:text-slate-100">
      {/* Subtle decorative ambient wash matching Edumora purple identity */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-[#8B5CF6]/20 blur-3xl dark:bg-[#6D28D9]/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-48 -left-24 h-64 w-64 rounded-full bg-[#C4B5FD]/30 blur-3xl dark:bg-indigo-900/25"
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-between px-3.5 pt-3.5 pb-6 sm:px-6 sm:pt-6 lg:px-8 lg:py-8">
        {/* Top Bar: Brand + Harga & Berlangganan link */}
        <header className="flex w-full min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <EdumoraCapLogo className="h-9 w-9 sm:h-10 sm:w-10 shrink-0" />
            <div className="min-w-0 leading-tight">
              <div className="truncate font-sans text-[16px] font-extrabold tracking-tight text-[#2E1065] dark:text-white sm:text-lg">
                Edumora
              </div>
              <div className="truncate text-[10.5px] font-medium text-slate-600 dark:text-slate-400 sm:text-[11px]">
                LMS Sekolah Terpadu
              </div>
            </div>
          </div>

          <nav aria-label="Navigasi masuk" className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setView('pricing')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-violet-200/90 bg-white/90 px-2.5 py-1.5 text-[11px] font-bold text-[#4C1D95] backdrop-blur-xs transition hover:bg-white dark:border-violet-800/70 dark:bg-slate-900/80 dark:text-violet-200 dark:hover:bg-slate-800 sm:min-h-[40px] sm:px-3 sm:text-xs cursor-pointer"
            >
              <Building2 className="h-3.5 w-3.5 shrink-0" />
              <span>Harga &amp; Paket</span>
            </button>
          </nav>
        </header>

        {/* Main Content: Mobile compact hero + immediate form; Desktop balanced 2-column split */}
        <div className="my-auto grid w-full min-w-0 grid-cols-1 items-center gap-3.5 pt-3 pb-4 lg:grid-cols-[1.08fr_440px] lg:gap-10 lg:py-6">
          {/* LEFT / TOP HERO ZONE */}
          <section className="min-w-0 w-full space-y-3 lg:space-y-5">
            <div className="grid w-full min-w-0 grid-cols-[1.15fr_0.85fr] items-center gap-2 lg:block lg:space-y-4">
              <div className="min-w-0 space-y-1.5 lg:space-y-3">
                <h1 className="font-sans text-[20px] leading-[1.18] font-extrabold tracking-tight text-[#1E1047] dark:text-white sm:text-3xl lg:text-[40px]">
                  Platform Digital Sekolah Modern
                </h1>
                <p className="text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm lg:max-w-lg lg:text-base">
                  Kelola pembelajaran, presensi, penilaian, transportasi, dan komunikasi sekolah
                  dalam satu aplikasi.
                </p>
              </div>

              {/* 3D School, Teacher & Student Hero Illustration */}
              <div className="min-w-0 flex justify-end lg:justify-start lg:pt-1">
                <LoginHeroSchoolArt className="h-auto w-full max-w-[155px] sm:max-w-[235px] lg:max-w-[430px] drop-shadow-[0_14px_24px_rgba(91,33,182,0.14)]" />
              </div>
            </div>

            {/* Desktop Capability Strip */}
            <div className="hidden lg:grid lg:max-w-lg lg:grid-cols-4 lg:gap-2.5">
              {CAPABILITIES.map(item => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex flex-col items-center rounded-2xl border border-violet-100/90 bg-white/85 px-3 py-3 text-center shadow-xs dark:border-slate-800 dark:bg-slate-900/75"
                  >
                    <Icon className="mb-1.5 h-5 w-5 text-[#5B21B6] dark:text-violet-400" />
                    <span className="whitespace-pre-line text-[11px] leading-tight font-bold text-slate-800 dark:text-slate-200">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* RIGHT / ABOVE-THE-FOLD LOGIN CARD */}
          <section className="min-w-0 w-full space-y-3">
            <div className="w-full min-w-0 rounded-[26px] border border-violet-100/90 bg-white p-4 shadow-[0_22px_50px_-24px_rgba(91,33,182,0.28)] dark:border-slate-800 dark:bg-[#131826] sm:p-6">
              <div className="text-center">
                <h2 className="font-sans text-[19px] font-extrabold tracking-tight text-[#1E1047] dark:text-white sm:text-2xl">
                  Masuk ke Edumora
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400 sm:text-[13px]">
                  Gunakan akun sekolah Anda untuk mengakses semua layanan.
                </p>
              </div>

              <form onSubmit={handleLoginSubmit} className="mt-4 space-y-3.5">
                {/* Email / Username */}
                <div>
                  <label
                    htmlFor="login-email"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    <User className="h-3.5 w-3.5 text-[#5B21B6] dark:text-violet-400" />
                    <span>Email atau Nama Pengguna</span>
                  </label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="username"
                    required
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="Masukkan email atau nama pengguna"
                    className={inputBaseCls}
                  />
                </div>

                {/* Single Password Field with Show/Hide Toggle */}
                <div>
                  <label
                    htmlFor="login-password"
                    className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                  >
                    <Lock className="h-3.5 w-3.5 text-[#5B21B6] dark:text-violet-400" />
                    <span>Kata Sandi</span>
                  </label>
                  <div className="relative">
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi"
                      className={inputBaseCls + ' pr-11'}
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                      onClick={() => setShowPassword(v => !v)}
                      className="absolute top-1/2 right-1.5 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Remember Me + Forgot Password */}
                <div className="flex items-center justify-between gap-2 text-xs">
                  <label className="inline-flex min-h-[36px] items-center gap-2 font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-[#5B21B6]"
                    />
                    <span>Ingat saya</span>
                  </label>

                  <button
                    type="button"
                    onClick={() => openRecovery('reset')}
                    className="min-h-[36px] px-1 font-bold text-[#5B21B6] transition hover:underline dark:text-violet-300 cursor-pointer"
                  >
                    Lupa kata sandi?
                  </button>
                </div>

                {/* Conditional MFA Input — ONLY displayed when required or explicitly enabled */}
                {showMfa && (
                  <div className="rounded-2xl border border-violet-200 bg-[#F7F5FF] p-3 dark:border-violet-800/70 dark:bg-violet-950/35">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="login-mfa"
                        className="flex items-center gap-1.5 text-xs font-bold text-[#4C1D95] dark:text-violet-200"
                      >
                        <Shield className="h-3.5 w-3.5" />
                        <span>Verifikasi MFA</span>
                      </label>
                      {!mfaRequiredNotice && (
                        <button
                          type="button"
                          onClick={() => {
                            setShowMfa(false);
                            setMfaCode('');
                          }}
                          className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-slate-400 cursor-pointer"
                        >
                          Sembunyikan
                        </button>
                      )}
                    </div>
                    <input
                      ref={mfaInputRef}
                      id="login-mfa"
                      name="mfaCode"
                      autoComplete="one-time-code"
                      value={mfaCode}
                      onChange={e => setMfaCode(e.target.value)}
                      placeholder="Masukkan kode 6 digit atau kode pemulihan"
                      className={inputBaseCls + ' mt-2'}
                    />
                  </div>
                )}

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200"
                  >
                    {error}
                  </p>
                )}

                {/* Primary Submit Button — Exact accessible name "Masuk" for E2E contract */}
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#5B21B6] via-[#6D28D9] to-[#7C3AED] px-5 py-3 text-sm font-bold text-white shadow-[0_12px_24px_-12px_rgba(91,33,182,0.75)] transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
                >
                  <span>{busy ? 'Memproses...' : 'Masuk'}</span>
                  {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
                </button>
              </form>

              {/* Divider + SSO Button */}
              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  atau masuk dengan
                </span>
                <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              </div>

              <button
                type="button"
                onClick={() => {
                  setSsoNotice('');
                  setSsoOpen(true);
                }}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-800 transition hover:border-violet-300 hover:bg-[#FAF9FF] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 shrink-0" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c6.9 0 9.1-4.8 9.1-7.3 0-.5-.1-.9-.1-1.3H12z"
                  />
                  <path
                    fill="#34A853"
                    d="M3.6 7.4l3.2 2.4C7.7 7.6 9.7 6 12 6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 4.9z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.5 3.1 4.7 5.4 8.8 5.4z"
                  />
                  <path
                    fill="#4285F4"
                    d="M21.1 14.2c0-.5-.1-.9-.1-1.3H12v3.9h5.5c-.3 1.3-1.1 2.4-2.1 3.1l3 2.4c1.8-1.6 2.7-4.1 2.7-8.1z"
                  />
                </svg>
                <span>Akun Google Sekolah / SSO</span>
              </button>

              {/* Mobile / Tablet 4-Item Capability Strip inside Card */}
              <div className="mt-4 grid grid-cols-4 divide-x divide-violet-200/60 rounded-2xl bg-[#F5F3FF] py-3 dark:divide-violet-900/50 dark:bg-violet-950/35 lg:hidden">
                {CAPABILITIES.map(item => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className="flex flex-col items-center justify-center px-1 text-center"
                    >
                      <Icon className="mb-1 h-4.5 w-4.5 text-[#5B21B6] dark:text-violet-300" />
                      <span className="whitespace-pre-line text-[10.5px] leading-tight font-bold text-slate-800 dark:text-slate-200">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {/* Subtle Trial + Invitation + Optional MFA Links */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setTrialModalOpen(true);
                  }}
                  className="font-bold text-[#5B21B6] hover:underline dark:text-violet-300 cursor-pointer"
                >
                  Daftar Trial 14 Hari
                </button>
                <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => openRecovery('invite')}
                  className="font-semibold text-slate-600 hover:text-[#5B21B6] hover:underline dark:text-slate-300 dark:hover:text-violet-300 cursor-pointer"
                >
                  Aktivasi Undangan
                </button>
                {!showMfa && (
                  <>
                    <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setShowMfa(true)}
                      className="font-medium text-slate-500 hover:text-[#5B21B6] hover:underline dark:text-slate-400 cursor-pointer"
                    >
                      Kode MFA
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* COBA DEMO EDUMORA — Bottom Sheet Trigger (Only when demo mode active) */}
            {demo ? (
              <button
                type="button"
                onClick={() => setDemoSheetOpen(true)}
                className="flex min-h-[56px] w-full min-w-0 items-center justify-between gap-3 rounded-2xl border border-violet-200/90 bg-[#F5F3FF] px-3.5 py-3 text-left transition hover:border-[#6D28D9]/50 hover:bg-[#EDE9FE] dark:border-violet-800/70 dark:bg-violet-950/40 dark:hover:bg-violet-950/65 cursor-pointer"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#5B21B6] shadow-xs dark:bg-violet-900/70 dark:text-violet-200">
                    <Sparkles className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-sans text-xs font-extrabold text-[#2E1065] dark:text-white sm:text-[13px]">
                      Coba Demo Edumora
                    </div>
                    <div className="truncate text-[11px] text-slate-600 dark:text-slate-300">
                      11 peran siap uji · Yayasan, Guru, Wali, Move
                    </div>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#5B21B6] dark:text-violet-300" />
              </button>
            ) : (
              <div className="flex items-center gap-3 rounded-2xl border border-violet-100 bg-[#F5F3FF]/90 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/70">
                <Info className="h-5 w-5 shrink-0 text-[#5B21B6] dark:text-violet-400" />
                <div className="text-xs leading-snug text-slate-600 dark:text-slate-300">
                  <div className="font-bold text-slate-900 dark:text-white">Belum memiliki akun?</div>
                  <div>Hubungi operator sekolah atau gunakan kode undangan untuk aktivasi akun Anda.</div>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Clean Footer */}
        <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-violet-100/80 pt-3.5 text-xs font-semibold text-[#4C1D95] dark:border-slate-800/80 dark:text-violet-300">
          <button
            type="button"
            onClick={() => setInfoModal('help')}
            className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>Pusat Bantuan</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
          <button
            type="button"
            onClick={() => setInfoModal('privacy')}
            className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Kebijakan Privasi</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">|</span>
          <button
            type="button"
            onClick={() => setInfoModal('terms')}
            className="inline-flex items-center gap-1.5 hover:underline cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>Syarat Penggunaan</span>
          </button>
        </footer>
      </div>

      {renderModals()}
    </main>
  );
}

export default TenantLogin;

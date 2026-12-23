import React from 'react';

export const money = (n: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(n);

export const formatShortDate = (iso?: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
};

export const ROLE_LABEL_ID: Record<string, string> = {
  YAYASAN_ADMIN: 'Admin Yayasan',
  SCHOOL_PRINCIPAL: 'Kepala Sekolah',
  SCHOOL_ADMIN: 'Operator Sekolah',
  HOMEROOM_TEACHER: 'Wali Kelas',
  TEACHER: 'Guru',
  PARENT_GUARDIAN: 'Orang Tua / Wali',
  STUDENT: 'Siswa',
  LIBRARIAN: 'Pustakawan',
  CANTEEN_OPERATOR: 'Operator Kantin',
  FINANCE_OFFICER: 'Staf Keuangan',
  PICKUP_OFFICER: 'Petugas Jemput',
  SHUTTLE_DRIVER: 'Pengemudi Antar-Jemput',
  SHUTTLE_ASSISTANT: 'Pendamping Antar-Jemput',
};

export const LEVEL_FULL_ID: Record<string, string> = {
  TK: 'Taman Kanak-Kanak (TK)',
  SD: 'Sekolah Dasar (SD)',
  SMP: 'Sekolah Menengah Pertama (SMP)',
  SMA: 'Sekolah Menengah Atas (SMA)',
  SMK: 'Sekolah Menengah Kejuruan (SMK)',
  PESANTREN: 'Pondok Pesantren',
};

export const initialsOf = (name?: string) => {
  const parts = String(name || 'U')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const AVATAR_TONES = [
  'bg-violet-100 text-violet-700 dark:bg-violet-950/80 dark:text-violet-300',
  'bg-sky-100 text-sky-700 dark:bg-sky-950/80 dark:text-sky-300',
  'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300',
  'bg-rose-100 text-rose-700 dark:bg-rose-950/80 dark:text-rose-300',
  'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300',
];

export const fieldCls =
  'mt-1 w-full min-w-0 rounded-xl border border-indigo-100 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#5B2ED6] focus:outline-none focus:ring-2 focus:ring-[#5B2ED6]/20 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-100';

export const primaryBtnCls =
  'inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5224CC] to-[#7240F0] px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer whitespace-nowrap';

export const secondaryBtnCls =
  'inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-indigo-100 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-indigo-50/70 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap';

export const cardCls =
  'min-w-0 rounded-2xl border border-indigo-100/90 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141C2B]';

export function EdumoraMark({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="eduHexY" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#6D3BE8" />
          <stop offset="1" stopColor="#4519B8" />
        </linearGradient>
      </defs>
      <path d="M20 2.5L35 11.2V28.8L20 37.5L5 28.8V11.2L20 2.5Z" fill="url(#eduHexY)" />
      <path d="M20 12L30 17L20 22L10 17L20 12Z" fill="#FFFFFF" />
      <path
        d="M13.5 19.8V24.6C13.5 26 16.4 27.6 20 27.6C23.6 27.6 26.5 26 26.5 24.6V19.8L20 23.1L13.5 19.8Z"
        fill="#E9D5FF"
      />
      <path d="M29.2 17.6V24.2" stroke="#FDE047" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function FoundationHeroIllustration({ className = 'w-28 h-24 sm:w-36 sm:h-28' }: { className?: string }) {
  return (
    <svg viewBox="0 0 184 126" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="fndWallY" x1="30" y1="54" x2="154" y2="118" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFBEB" />
          <stop offset="1" stopColor="#FDE68A" />
        </linearGradient>
        <linearGradient id="fndRoofY" x1="22" y1="24" x2="162" y2="54" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FB923C" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      {/* Flag */}
      <line x1="92" y1="12" x2="92" y2="34" stroke="#E9D5FF" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M92 13H109L105 19L109 25H92V13Z" fill="#F97316" />
      {/* Building body */}
      <rect x="28" y="58" width="128" height="58" rx="8" fill="url(#fndWallY)" />
      <path d="M20 60L38 42H146L164 60H20Z" fill="url(#fndRoofY)" />
      {/* Center facade */}
      <rect x="64" y="42" width="56" height="74" rx="6" fill="#FFFFFF" />
      <path d="M58 44L92 26L126 44H58Z" fill="#EA580C" />
      <circle cx="92" cy="54" r="7" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.6" />
      <path d="M92 50V54L94.5 55.5" stroke="#92400E" strokeWidth="1.4" strokeLinecap="round" />
      {/* Arched doorway */}
      <path d="M80 116V90C80 83.5 85.4 78 92 78C98.6 78 104 83.5 104 90V116H80Z" fill="#5B2ED6" />
      <line x1="92" y1="78" x2="92" y2="116" stroke="#A78BFA" strokeWidth="1.8" />
      {/* Windows */}
      {[37, 50, 124, 137].map(x => (
        <React.Fragment key={x}>
          <rect x={x} y="68" width="9" height="14" rx="2.5" fill="#6366F1" fillOpacity="0.65" />
          <rect x={x} y="89" width="9" height="14" rx="2.5" fill="#6366F1" fillOpacity="0.5" />
        </React.Fragment>
      ))}
      <rect x="74" y="65" width="9" height="9" rx="2" fill="#A5B4FC" />
      <rect x="101" y="65" width="9" height="9" rx="2" fill="#A5B4FC" />
      {/* Bushes */}
      <circle cx="24" cy="105" r="14" fill="#22C55E" />
      <circle cx="36" cy="110" r="10" fill="#4ADE80" />
      <circle cx="160" cy="104" r="15" fill="#22C55E" />
      <circle cx="148" cy="110" r="10" fill="#4ADE80" />
    </svg>
  );
}

export function SchoolCardThumb({ level = 'SD', className = 'w-16 h-12' }: { level?: string; className?: string }) {
  const roof =
    level === 'SMA' || level === 'SMK'
      ? '#4F46E5'
      : level === 'SMP'
        ? '#0284C7'
        : level === 'TK'
          ? '#EC4899'
          : '#EA580C';
  return (
    <svg viewBox="0 0 96 68" fill="none" className={className} aria-hidden="true">
      <rect width="96" height="68" rx="14" fill="#EFF6FF" />
      <ellipse cx="48" cy="60" rx="44" ry="10" fill="#86EFAC" />
      <rect x="18" y="30" width="60" height="28" rx="4" fill="#FFFBEB" stroke="#FDE68A" />
      <path d="M13 32L24 20H72L83 32H13Z" fill={roof} />
      <rect x="38" y="22" width="20" height="36" rx="3" fill="#FFFFFF" />
      <path d="M35 23L48 13L61 23H35Z" fill={roof} />
      <rect x="44" y="42" width="8" height="16" rx="2" fill="#5B2ED6" />
      <rect x="23" y="38" width="6" height="8" rx="1.5" fill="#93C5FD" />
      <rect x="67" y="38" width="6" height="8" rx="1.5" fill="#93C5FD" />
      <circle cx="14" cy="51" r="7" fill="#22C55E" />
      <circle cx="82" cy="51" r="7" fill="#22C55E" />
    </svg>
  );
}

export function SchoolDetailBannerArt({ level = 'SD' }: { level?: string }) {
  const roof =
    level === 'SMA' || level === 'SMK'
      ? '#4338CA'
      : level === 'SMP'
        ? '#0369A1'
        : '#EA580C';
  return (
    <svg viewBox="0 0 360 118" fill="none" className="h-32 w-full object-cover sm:h-40" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="skyDet" x1="0" y1="0" x2="0" y2="118" gradientUnits="userSpaceOnUse">
          <stop stopColor="#DBEAFE" />
          <stop offset="1" stopColor="#EFF6FF" />
        </linearGradient>
      </defs>
      <rect width="360" height="118" fill="url(#skyDet)" />
      {/* Soft clouds */}
      <ellipse cx="64" cy="26" rx="26" ry="9" fill="#FFFFFF" fillOpacity="0.85" />
      <ellipse cx="294" cy="24" rx="30" ry="10" fill="#FFFFFF" fillOpacity="0.85" />
      {/* Lawn */}
      <path d="M0 92Q180 76 360 92V118H0V92Z" fill="#22C55E" />
      <path d="M0 100Q180 90 360 100V118H0V100Z" fill="#16A34A" />
      {/* School Campus */}
      <rect x="74" y="48" width="212" height="54" rx="6" fill="#FFFBEB" stroke="#FDE68A" strokeWidth="1.5" />
      <path d="M64 50L86 32H274L296 50H64Z" fill={roof} />
      <rect x="144" y="34" width="72" height="68" rx="5" fill="#FFFFFF" stroke="#E2E8F0" />
      <path d="M136 36L180 14L224 36H136Z" fill={roof} />
      <circle cx="180" cy="48" r="8" fill="#FEF3C7" stroke="#D97706" strokeWidth="1.5" />
      <path d="M167 102V78C167 71 172.8 66 180 66C187.2 66 193 71 193 78V102H167Z" fill="#4F46E5" />
      {[86, 102, 118, 232, 248, 264].map(x => (
        <React.Fragment key={x}>
          <rect x={x} y="58" width="10" height="13" rx="2" fill="#93C5FD" />
          <rect x={x} y="77" width="10" height="13" rx="2" fill="#60A5FA" />
        </React.Fragment>
      ))}
      {/* Trees */}
      <circle cx="38" cy="84" r="22" fill="#16A34A" />
      <circle cx="54" cy="90" r="15" fill="#4ADE80" />
      <circle cx="322" cy="82" r="24" fill="#16A34A" />
      <circle cx="304" cy="90" r="15" fill="#4ADE80" />
    </svg>
  );
}

export function OnboardingClipboardArt({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg viewBox="0 0 72 72" fill="none" className={className} aria-hidden="true">
      <rect x="14" y="12" width="44" height="52" rx="10" fill="#EDE9FE" stroke="#C4B5FD" strokeWidth="2" />
      <rect x="25" y="7" width="22" height="10" rx="5" fill="#6D28D9" />
      <circle cx="24" cy="28" r="3" fill="#22C55E" />
      <rect x="31" y="26" width="18" height="4" rx="2" fill="#A78BFA" />
      <circle cx="24" cy="39" r="3" fill="#22C55E" />
      <rect x="31" y="37" width="15" height="4" rx="2" fill="#A78BFA" />
      <circle cx="24" cy="50" r="3" fill="#6D28D9" />
      <rect x="31" y="48" width="18" height="4" rx="2" fill="#C4B5FD" />
    </svg>
  );
}

export function FoundationAiMascot({ className = 'w-12 h-12 sm:w-14 sm:h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="25" fill="#FFFFFF" fillOpacity="0.16" />
      <line x1="32" y1="8" x2="32" y2="16" stroke="#E9D5FF" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="32" cy="8" r="3" fill="#67E8F9" />
      <rect x="14" y="15" width="36" height="27" rx="13" fill="#FFFFFF" />
      <rect x="19" y="20" width="26" height="17" rx="8.5" fill="#1E1B4B" />
      <circle cx="26.5" cy="28.5" r="2.8" fill="#38BDF8" />
      <circle cx="37.5" cy="28.5" r="2.8" fill="#38BDF8" />
      <path d="M29 33C30.6 34.5 33.4 34.5 35 33" stroke="#A5F3FC" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="10" y="23" width="4" height="10" rx="2" fill="#C4B5FD" />
      <rect x="50" y="23" width="4" height="10" rx="2" fill="#C4B5FD" />
      <rect x="21" y="44" width="22" height="12" rx="6" fill="#EDE9FE" />
    </svg>
  );
}

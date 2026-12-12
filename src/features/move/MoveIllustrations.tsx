import React from 'react';

export const MoveShuttleBusArt: React.FC<{ className?: string }> = ({ className = 'w-20 h-16' }) => (
  <svg viewBox="0 0 120 96" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="mvBusBody" x1="18" y1="14" x2="102" y2="82" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="55%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#EAB308" />
      </linearGradient>
      <linearGradient id="mvBusFront" x1="22" y1="20" x2="96" y2="76" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
      <linearGradient id="mvGlass" x1="30" y1="26" x2="88" y2="54" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1E293B" />
        <stop offset="100%" stopColor="#334155" />
      </linearGradient>
    </defs>
    {/* Ground shadow */}
    <ellipse cx="60" cy="86" rx="42" ry="6" fill="#1E1B4B" fillOpacity="0.32" />
    {/* Rear wheels */}
    <rect x="24" y="68" width="14" height="16" rx="5" fill="#1E293B" />
    <rect x="82" y="68" width="14" height="16" rx="5" fill="#1E293B" />
    <circle cx="31" cy="76" r="3" fill="#94A3B8" />
    <circle cx="89" cy="76" r="3" fill="#94A3B8" />
    {/* Side mirrors */}
    <rect x="13" y="36" width="8" height="14" rx="3" fill="#F59E0B" />
    <rect x="99" y="36" width="8" height="14" rx="3" fill="#F59E0B" />
    {/* Bus body */}
    <rect x="20" y="16" width="80" height="60" rx="14" fill="url(#mvBusBody)" stroke="#FEF9C3" strokeWidth="1.5" />
    {/* Roof AC / top sign */}
    <rect x="42" y="11" width="36" height="8" rx="4" fill="#FEF08A" />
    <rect x="49" y="13.5" width="22" height="3" rx="1.5" fill="#7C3AED" />
    {/* Windshield */}
    <rect x="28" y="25" width="64" height="26" rx="7" fill="url(#mvGlass)" />
    {/* Windshield reflection */}
    <path d="M35 28L47 28L38 48L31 48L35 28Z" fill="#FFFFFF" fillOpacity="0.18" />
    <path d="M52 28L58 28L49 48L44 48L52 28Z" fill="#FFFFFF" fillOpacity="0.12" />
    {/* Center divider */}
    <line x1="60" y1="26" x2="60" y2="50" stroke="#475569" strokeWidth="1.5" />
    {/* Accent stripe */}
    <rect x="20" y="54" width="80" height="4" fill="#EA580C" fillOpacity="0.85" />
    {/* Headlights */}
    <circle cx="31" cy="65" r="5" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
    <circle cx="89" cy="65" r="5" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.5" />
    {/* Grille */}
    <rect x="44" y="61" width="32" height="8" rx="3" fill="#334155" />
    <line x1="48" y1="63.5" x2="72" y2="63.5" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="48" y1="66.5" x2="72" y2="66.5" stroke="#94A3B8" strokeWidth="1.2" strokeLinecap="round" />
    {/* Bumper */}
    <rect x="18" y="71" width="84" height="6" rx="3" fill="url(#mvBusFront)" />
  </svg>
);

export const MoveCampusSchoolArt: React.FC<{ className?: string }> = ({ className = 'w-28 h-20' }) => (
  <svg viewBox="0 0 156 108" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="mvRoof" x1="20" y1="24" x2="136" y2="52" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#DDD6FE" />
        <stop offset="100%" stopColor="#A78BFA" />
      </linearGradient>
      <linearGradient id="mvWall" x1="26" y1="44" x2="130" y2="96" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#EDE9FE" />
      </linearGradient>
    </defs>
    {/* Soft ground */}
    <ellipse cx="78" cy="98" rx="68" ry="7" fill="#312E81" fillOpacity="0.28" />
    {/* Trees */}
    <circle cx="18" cy="70" r="13" fill="#4ADE80" />
    <circle cx="24" cy="77" r="10" fill="#22C55E" />
    <rect x="17" y="80" width="4" height="16" rx="2" fill="#92400E" />
    <circle cx="138" cy="70" r="13" fill="#4ADE80" />
    <circle cx="132" cy="77" r="10" fill="#22C55E" />
    <rect x="135" y="80" width="4" height="16" rx="2" fill="#92400E" />
    {/* Flagpole & Indonesian flag */}
    <rect x="77" y="8" width="2.2" height="22" rx="1" fill="#E2E8F0" />
    <path d="M79.2 9.5H95C96 9.5 96.5 10.5 95.8 11.2L93.5 14H79.2V9.5Z" fill="#EF4444" />
    <path d="M79.2 14H93.5L95.8 16.8C96.5 17.5 96 18.5 95 18.5H79.2V14Z" fill="#FFFFFF" />
    {/* Side wings */}
    <rect x="26" y="52" width="104" height="44" rx="6" fill="url(#mvWall)" />
    <path d="M22 54L34 40H122L134 54H22Z" fill="url(#mvRoof)" />
    {/* Center tower */}
    <rect x="54" y="38" width="48" height="58" rx="4" fill="#FFFFFF" />
    <path d="M48 40L78 21L108 40H48Z" fill="#C4B5FD" />
    <path d="M53 40L78 25L103 40H53Z" fill="#EDE9FE" />
    {/* Clock */}
    <circle cx="78" cy="36" r="6.5" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="1.8" />
    <path d="M78 32.5V36L80.5 37.5" stroke="#5B21B6" strokeWidth="1.5" strokeLinecap="round" />
    {/* Windows */}
    <rect x="33" y="60" width="14" height="12" rx="2.5" fill="#93C5FD" />
    <rect x="33" y="76" width="14" height="12" rx="2.5" fill="#93C5FD" />
    <rect x="109" y="60" width="14" height="12" rx="2.5" fill="#93C5FD" />
    <rect x="109" y="76" width="14" height="12" rx="2.5" fill="#93C5FD" />
    <rect x="61" y="48" width="12" height="11" rx="2" fill="#A5B4FC" />
    <rect x="83" y="48" width="12" height="11" rx="2" fill="#A5B4FC" />
    {/* Entrance arch */}
    <path d="M68 96V73C68 67.5 72.5 63 78 63C83.5 63 88 67.5 88 73V96H68Z" fill="#6D28D9" />
    <line x1="78" y1="64" x2="78" y2="96" stroke="#C4B5FD" strokeWidth="1.2" />
    {/* Steps */}
    <rect x="62" y="93" width="32" height="4" rx="2" fill="#DDD6FE" />
  </svg>
);

export const MoveMiniBusIcon: React.FC<{ className?: string }> = ({ className = 'w-12 h-10' }) => (
  <svg viewBox="0 0 64 48" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <rect x="4" y="8" width="56" height="30" rx="8" fill="#FACC15" stroke="#EAB308" strokeWidth="1.5" />
    <rect x="10" y="13" width="14" height="11" rx="2.5" fill="#1E293B" />
    <rect x="27" y="13" width="14" height="11" rx="2.5" fill="#1E293B" />
    <rect x="44" y="13" width="12" height="11" rx="2.5" fill="#1E293B" />
    <rect x="4" y="27" width="56" height="3" fill="#EA580C" />
    <circle cx="17" cy="38" r="5.5" fill="#1E293B" />
    <circle cx="17" cy="38" r="2.2" fill="#CBD5E1" />
    <circle cx="47" cy="38" r="5.5" fill="#1E293B" />
    <circle cx="47" cy="38" r="2.2" fill="#CBD5E1" />
    <circle cx="57" cy="33" r="2" fill="#FEF9C3" />
  </svg>
);

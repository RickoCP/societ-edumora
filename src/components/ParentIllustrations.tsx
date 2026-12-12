import React from 'react';

export function EdumoraHexLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="edHexGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6D4AFF" />
          <stop offset="100%" stopColor="#3B258F" />
        </linearGradient>
      </defs>
      <path
        d="M20 3 L34 11 L34 27 L20 35 L6 27 L6 11 Z"
        fill="url(#edHexGrad)"
        stroke="#4C2EC2"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M20 8.5 L29.5 14 L29.5 24 L20 29.5 L10.5 24 L10.5 14 Z"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="19" r="3.4" fill="#FFFFFF" />
      <path d="M20 29.5 L20 35" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function SchoolCampusBannerArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 132" className={className} preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="scSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7DC2FF" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#C7D2FE" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="scRoof" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FF7B54" />
          <stop offset="55%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#C2410C" />
        </linearGradient>
        <linearGradient id="scWall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFBF5" />
          <stop offset="100%" stopColor="#F3E8D8" />
        </linearGradient>
        <linearGradient id="scTreeTop" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#84E15A" />
          <stop offset="60%" stopColor="#3BB54A" />
          <stop offset="100%" stopColor="#1D8348" />
        </linearGradient>
        <linearGradient id="scGlass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
        <linearGradient id="scLawn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>

      {/* Soft sky glow & clouds */}
      <ellipse cx="145" cy="40" rx="115" ry="52" fill="url(#scSky)" />
      <g fill="#FFFFFF" fillOpacity="0.72">
        <ellipse cx="78" cy="24" rx="22" ry="9" />
        <ellipse cx="94" cy="22" rx="14" ry="8" />
        <ellipse cx="165" cy="20" rx="24" ry="8.5" />
        <ellipse cx="182" cy="23" rx="15" ry="7" />
        <ellipse cx="235" cy="18" rx="20" ry="8" />
      </g>

      {/* Rolling green lawn */}
      <path d="M8 118 Q130 96 260 112 L260 132 L8 132 Z" fill="url(#scLawn)" fillOpacity="0.88" />
      <path d="M98 110 L146 110 L158 132 L86 132 Z" fill="#CBD5E1" fillOpacity="0.82" />

      {/* Flagpole & waving Indonesian flag */}
      <rect x="115" y="18" width="2.4" height="60" rx="1" fill="#F8FAFC" />
      <circle cx="116.2" cy="17.5" r="2.2" fill="#FBBF24" />
      <path d="M117.4 20 Q128 17 141 21 L141 29 Q128 25 117.4 28 Z" fill="#EF4444" />
      <path d="M117.4 28 Q128 25 141 29 L141 37 Q128 33 117.4 36 Z" fill="#FFFFFF" />

      {/* Left Wing Building */}
      <rect x="48" y="66" width="54" height="44" rx="2" fill="url(#scWall)" stroke="#E2D5C3" strokeWidth="1" />
      <path d="M42 68 L75 51 L104 68 Z" fill="url(#scRoof)" />
      {[56, 70, 84].map((x) => (
        <g key={`lw-${x}`}>
          <rect x={x} y="74" width="10" height="12" rx="1.5" fill="url(#scGlass)" stroke="#94A3B8" strokeWidth="0.7" />
          <rect x={x} y="91" width="10" height="12" rx="1.5" fill="url(#scGlass)" stroke="#94A3B8" strokeWidth="0.7" />
        </g>
      ))}

      {/* Right Wing Building */}
      <rect x="148" y="66" width="60" height="44" rx="2" fill="url(#scWall)" stroke="#E2D5C3" strokeWidth="1" />
      <path d="M144 68 L178 51 L214 68 Z" fill="url(#scRoof)" />
      {[156, 171, 186].map((x) => (
        <g key={`rw-${x}`}>
          <rect x={x} y="74" width="11" height="12" rx="1.5" fill="url(#scGlass)" stroke="#94A3B8" strokeWidth="0.7" />
          <rect x={x} y="91" width="11" height="12" rx="1.5" fill="url(#scGlass)" stroke="#94A3B8" strokeWidth="0.7" />
        </g>
      ))}

      {/* Center Main Hall & Portico */}
      <rect x="96" y="57" width="58" height="54" rx="2.5" fill="#FFFDF9" stroke="#DDD0BE" strokeWidth="1" />
      <path d="M90 59 L125 40 L160 59 Z" fill="url(#scRoof)" />
      <path d="M98 59 L125 45 L152 59 Z" fill="#FDE68A" fillOpacity="0.65" />
      <circle cx="125" cy="54" r="4" fill="#FFFFFF" stroke="#EA580C" strokeWidth="1.2" />
      {/* Upper balcony windows */}
      <rect x="104" y="65" width="11" height="11" rx="1.5" fill="url(#scGlass)" stroke="#94A3B8" strokeWidth="0.7" />
      <rect x="119.5" y="65" width="11" height="11" rx="1.5" fill="url(#scGlass)" stroke="#94A3B8" strokeWidth="0.7" />
      <rect x="135" y="65" width="11" height="11" rx="1.5" fill="url(#scGlass)" stroke="#94A3B8" strokeWidth="0.7" />
      {/* Pillars & Entrance */}
      <rect x="102" y="82" width="46" height="29" fill="#F1E7D8" />
      <rect x="116" y="87" width="18" height="24" rx="2" fill="#4F46E5" />
      <rect x="118.5" y="90" width="5.5" height="18" rx="1" fill="#818CF8" />
      <rect x="126" y="90" width="5.5" height="18" rx="1" fill="#818CF8" />
      <rect x="104" y="82" width="4" height="29" fill="#FFFFFF" />
      <rect x="142" y="82" width="4" height="29" fill="#FFFFFF" />

      {/* Left Lush Tree */}
      <rect x="44" y="92" width="7" height="24" rx="2" fill="#78350F" />
      <circle cx="38" cy="83" r="16" fill="url(#scTreeTop)" />
      <circle cx="53" cy="80" r="17" fill="url(#scTreeTop)" />
      <circle cx="47" cy="69" r="15" fill="#65D957" />
      <circle cx="43" cy="66" r="7" fill="#A3F077" fillOpacity="0.65" />

      {/* Right Lush Tree */}
      <rect x="218" y="86" width="8" height="30" rx="2.5" fill="#78350F" />
      <circle cx="212" cy="72" r="20" fill="url(#scTreeTop)" />
      <circle cx="232" cy="74" r="21" fill="url(#scTreeTop)" />
      <circle cx="223" cy="57" r="19" fill="#65D957" />
      <circle cx="218" cy="53" r="9" fill="#A3F077" fillOpacity="0.6" />

      {/* Foreground hedges */}
      <ellipse cx="32" cy="116" rx="18" ry="8" fill="#16A34A" />
      <ellipse cx="64" cy="115" rx="14" ry="7" fill="#22C55E" />
      <ellipse cx="186" cy="114" rx="16" ry="7" fill="#22C55E" />
      <ellipse cx="242" cy="117" rx="22" ry="9" fill="#15803D" />
    </svg>
  );
}

export function StudentCharacterAvatar({
  name,
  gender,
  className = 'w-14 h-14',
}: {
  name: string;
  gender?: string;
  className?: string;
}) {
  const isGirl = gender === 'P';
  return (
    <svg viewBox="0 0 80 80" className={`${className} rounded-full shrink-0 shadow-xs`} role="img" aria-label={`Avatar ${name}`}>
      <defs>
        <radialGradient id="stuBg" cx="35%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </radialGradient>
        <linearGradient id="stuSkin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE1C6" />
          <stop offset="100%" stopColor="#F5BD94" />
        </linearGradient>
        <linearGradient id="stuHair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4A2E1B" />
          <stop offset="100%" stopColor="#26160B" />
        </linearGradient>
        <linearGradient id="stuShirt" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="39" fill="url(#stuBg)" stroke="#FFFFFF" strokeWidth="2" />
      {/* Uniform Shoulders */}
      <path d="M14 78 Q18 57 40 57 Q62 57 66 78 Z" fill="url(#stuShirt)" />
      {/* School Tie */}
      <path d="M36 58 L44 58 L42.5 74 L40 77 L37.5 74 Z" fill="#4F46E5" />
      <path d="M31 58 L40 64 L49 58" fill="none" stroke="#CBD5E1" strokeWidth="1.5" />
      {/* Neck */}
      <rect x="35" y="49" width="10" height="10" rx="4" fill="#F0B58B" />
      {/* Girl long hair back */}
      {isGirl && <ellipse cx="40" cy="39" rx="22" ry="23" fill="url(#stuHair)" />}
      {/* Ears */}
      <circle cx="21" cy="37" r="4.5" fill="url(#stuSkin)" />
      <circle cx="59" cy="37" r="4.5" fill="url(#stuSkin)" />
      {/* Face */}
      <ellipse cx="40" cy="37" rx="18" ry="19" fill="url(#stuSkin)" />
      {/* Rosy cheeks */}
      <ellipse cx="29" cy="41" rx="3.4" ry="2" fill="#FDA4AF" fillOpacity="0.55" />
      <ellipse cx="51" cy="41" rx="3.4" ry="2" fill="#FDA4AF" fillOpacity="0.55" />
      {/* Eyes */}
      <circle cx="33" cy="36" r="2.7" fill="#1E293B" />
      <circle cx="47" cy="36" r="2.7" fill="#1E293B" />
      <circle cx="34" cy="35" r="0.9" fill="#FFFFFF" />
      <circle cx="48" cy="35" r="0.9" fill="#FFFFFF" />
      {/* Brows */}
      <path d="M29 31 Q33 29 36.5 31" fill="none" stroke="#3B2314" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M43.5 31 Q47 29 51 31" fill="none" stroke="#3B2314" strokeWidth="1.5" strokeLinecap="round" />
      {/* Warm Smile */}
      <path d="M35 45 Q40 49.5 45 45" fill="none" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
      {/* Hair Top */}
      {isGirl ? (
        <path d="M21 34 Q22 15 40 15 Q58 15 59 34 Q51 24 40 25 Q29 24 21 34 Z" fill="url(#stuHair)" />
      ) : (
        <path d="M20 35 Q19 16 37 14 Q48 12 57 20 Q62 27 59 35 Q54 25 45 25 Q35 24 28 28 Q23 30 20 35 Z" fill="url(#stuHair)" />
      )}
    </svg>
  );
}

/* ---------- 4 Glossy KPI Mini Icons ---------- */

export function KpiAttendanceIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="kpiGreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
      </defs>
      <rect x="4" y="6" width="24" height="22" rx="6" fill="url(#kpiGreen)" />
      <rect x="9" y="3" width="3.5" height="6" rx="1.75" fill="#047857" />
      <rect x="19.5" y="3" width="3.5" height="6" rx="1.75" fill="#047857" />
      <path d="M11 17.5 L14.5 21 L21.5 13.5" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function KpiBarsIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="kpiIndigo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
      <rect x="5" y="17" width="5.5" height="10" rx="2.5" fill="#A5B4FC" />
      <rect x="13.2" y="12" width="5.5" height="15" rx="2.5" fill="#818CF8" />
      <rect x="21.5" y="6" width="5.5" height="21" rx="2.5" fill="url(#kpiIndigo)" />
    </svg>
  );
}

export function KpiTrophyIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="kpiGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <path d="M9 7 H23 V14 C23 18.5 19.8 21.5 16 21.5 C12.2 21.5 9 18.5 9 14 Z" fill="url(#kpiGold)" />
      <path d="M9 9 H5.5 C5.5 14 7.5 16 10 16" fill="none" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M23 9 H26.5 C26.5 14 24.5 16 22 16" fill="none" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="14" y="21" width="4" height="4" fill="#D97706" />
      <rect x="10.5" y="24.5" width="11" height="3.5" rx="1.75" fill="#B45309" />
    </svg>
  );
}

export function KpiStarIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="kpiStar" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="55%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <path
        d="M16 4 L19.6 11.4 L27.8 12.6 L21.9 18.4 L23.3 26.6 L16 22.7 L8.7 26.6 L10.1 18.4 L4.2 12.6 L12.4 11.4 Z"
        fill="url(#kpiStar)"
        stroke="#F59E0B"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* ---------- 8 Glossy 3D Quick-Access Icons ---------- */

export function Icon3DCalendar({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="iCalBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5F3FF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
        <linearGradient id="iCalTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#5B21B6" />
        </linearGradient>
      </defs>
      <rect x="7" y="10" width="34" height="31" rx="8" fill="url(#iCalBody)" stroke="#C4B5FD" strokeWidth="1" />
      <path d="M7 18 C7 13.5 10.5 10 15 10 H33 C37.5 10 41 13.5 41 18 V20 H7 Z" fill="url(#iCalTop)" />
      <rect x="14" y="6" width="4" height="8" rx="2" fill="#4F46E5" />
      <rect x="30" y="6" width="4" height="8" rx="2" fill="#4F46E5" />
      <g fill="#7C3AED" fillOpacity="0.72">
        <rect x="13" y="24" width="5" height="4.5" rx="1.2" />
        <rect x="21.5" y="24" width="5" height="4.5" rx="1.2" />
        <rect x="30" y="24" width="5" height="4.5" rx="1.2" />
        <rect x="13" y="31.5" width="5" height="4.5" rx="1.2" />
        <rect x="21.5" y="31.5" width="5" height="4.5" rx="1.2" fill="#4F46E5" />
        <rect x="30" y="31.5" width="5" height="4.5" rx="1.2" />
      </g>
    </svg>
  );
}

export function Icon3DBook({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="iBookCover" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
        <linearGradient id="iBookPage" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
      </defs>
      <path d="M5 17 C5 15 7 14 9 14 H21 C23 14 24 15.5 24 17.5 C24 15.5 25 14 27 14 H39 C41 14 43 15 43 17 V35 C43 37 41 38 39 38 H26.5 C25 38 24 39 24 39 C24 39 23 38 21.5 38 H9 C7 38 5 37 5 35 Z" fill="url(#iBookCover)" />
      <path d="M8 15 C14 13 20 14 24 18 V35 C20 32 14 31.5 8 33 Z" fill="url(#iBookPage)" />
      <path d="M40 15 C34 13 28 14 24 18 V35 C28 32 34 31.5 40 33 Z" fill="#EEF2FF" />
      <path d="M24 18 V35" stroke="#818CF8" strokeWidth="1.5" />
    </svg>
  );
}

export function Icon3DClipboard({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="iClipBoard" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
      <rect x="9" y="8" width="30" height="35" rx="7" fill="url(#iClipBoard)" />
      <rect x="13" y="12" width="22" height="27" rx="4" fill="#FFFFFF" />
      <rect x="18" y="5" width="12" height="7" rx="3.5" fill="#3730A3" />
      <path d="M16.5 19.5 L18.5 21.5 L21.5 18" fill="none" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="24" y="19" width="8" height="2.4" rx="1.2" fill="#94A3B8" />
      <path d="M16.5 26 L18.5 28 L21.5 24.5" fill="none" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="24" y="25.5" width="8" height="2.4" rx="1.2" fill="#94A3B8" />
      <path d="M16.5 32.5 L18.5 34.5 L21.5 31" fill="none" stroke="#10B981" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="24" y="32" width="6.5" height="2.4" rx="1.2" fill="#CBD5E1" />
    </svg>
  );
}

export function Icon3DWallet({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="iWallet" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="55%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
      </defs>
      <rect x="8" y="11" width="31" height="10" rx="5" fill="#FDE047" />
      <rect x="6" y="14" width="35" height="25" rx="7" fill="url(#iWallet)" />
      <rect x="29" y="22" width="13" height="9" rx="4.5" fill="#FED7AA" stroke="#EA580C" strokeWidth="1" />
      <circle cx="34.5" cy="26.5" r="2.2" fill="#C2410C" />
    </svg>
  );
}

export function Icon3DCloche({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="iCloche" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="60%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <circle cx="24" cy="12.5" r="3.5" fill="#F59E0B" />
      <path d="M9 32 C9 21 15.5 15 24 15 C32.5 15 39 21 39 32 Z" fill="url(#iCloche)" />
      <path d="M16 22 C18 19 21 18 24 18" fill="none" stroke="#FEF9C3" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="6" y="32" width="36" height="4.5" rx="2.25" fill="#B45309" />
    </svg>
  );
}

export function Icon3DChat({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="iChatBlue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id="iChatPink" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E879F9" />
          <stop offset="100%" stopColor="#9333EA" />
        </linearGradient>
      </defs>
      <path d="M21 20 H37 C40.5 20 43 22.5 43 26 V32 C43 35.5 40.5 38 37 38 H34 L38 42 L29 38 H21 C17.5 38 15 35.5 15 32 V26 C15 22.5 17.5 20 21 20 Z" fill="url(#iChatPink)" />
      <path d="M12 10 H29 C33 10 36 13 36 17 V23 C36 27 33 30 29 30 H18 L11 35 L13 30 H12 C8 30 5 27 5 23 V17 C5 13 8 10 12 10 Z" fill="url(#iChatBlue)" />
      <circle cx="14.5" cy="20" r="2" fill="#FFFFFF" />
      <circle cx="20.5" cy="20" r="2" fill="#FFFFFF" />
      <circle cx="26.5" cy="20" r="2" fill="#FFFFFF" />
    </svg>
  );
}

export function Icon3DHeart({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="iHeart" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="55%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#BE123C" />
        </linearGradient>
      </defs>
      <path
        d="M24 41 C24 41 7 30.5 7 18.5 C7 12.8 11.4 8.5 16.8 8.5 C20 8.5 22.6 10.1 24 12.5 C25.4 10.1 28 8.5 31.2 8.5 C36.6 8.5 41 12.8 41 18.5 C41 30.5 24 41 24 41 Z"
        fill="url(#iHeart)"
      />
      <path d="M13 24 H18 L20.5 18.5 L24 29 L27 21.5 L29.5 24 H35" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Icon3DFolders({ className = 'w-10 h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="iFoldBack" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id="iFoldFront" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <path d="M16 10 H26 L29 14 H39 C41 14 42 15.5 42 17.5 V32 C42 34 40.5 35.5 38.5 35.5 H16 Z" fill="url(#iFoldBack)" />
      <path d="M7 15 C7 13.5 8.5 12 10 12 H19 L22 16 H34 C36 16 37 17.5 37 19.5 V35 C37 37 35.5 38.5 33.5 38.5 H10.5 C8.5 38.5 7 37 7 35 Z" fill="url(#iFoldFront)" />
      <rect x="11" y="21" width="21" height="2.4" rx="1.2" fill="#FEF9C3" fillOpacity="0.7" />
    </svg>
  );
}

/* ---------- Twin Feature Card 3D Art ---------- */

export function Receipt3DArt({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 88 88" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="recPaper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
        <linearGradient id="recGreen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>
      <ellipse cx="46" cy="76" rx="24" ry="5.5" fill="#6366F1" fillOpacity="0.18" />
      <g transform="rotate(8 44 44)">
        <path
          d="M24 14 H62 C65 14 67 16 67 19 V66 L61 62 L55 66 L49 62 L43 66 L37 62 L31 66 L25 62 L19 66 V19 C19 16 21 14 24 14 Z"
          fill="url(#recPaper)"
          stroke="#C7D2FE"
          strokeWidth="1.2"
        />
        <rect x="27" y="24" width="24" height="4" rx="2" fill="#A5B4FC" />
        <rect x="27" y="33" width="32" height="3.5" rx="1.75" fill="#C7D2FE" />
        <rect x="27" y="41" width="28" height="3.5" rx="1.75" fill="#C7D2FE" />
        <rect x="27" y="49" width="20" height="3.5" rx="1.75" fill="#C7D2FE" />
      </g>
      <circle cx="62" cy="59" r="14" fill="url(#recGreen)" stroke="#FFFFFF" strokeWidth="2.5" />
      <path d="M56 59.5 L60.2 63.7 L68.5 55" fill="none" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Lunchbox3DArt({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg viewBox="0 0 88 88" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="lbBox" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#7E22CE" />
        </linearGradient>
        <linearGradient id="lbCup" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F9A8D4" />
          <stop offset="100%" stopColor="#EC4899" />
        </linearGradient>
      </defs>
      <ellipse cx="44" cy="76" rx="28" ry="6" fill="#EA580C" fillOpacity="0.18" />
      {/* Drink cup with straw */}
      <path d="M56 26 L70 26 L67 56 H59 Z" fill="url(#lbCup)" />
      <ellipse cx="63" cy="26" rx="7.5" ry="2.8" fill="#FCE7F3" stroke="#F472B6" strokeWidth="1" />
      <path d="M63 26 L66 13 L73 11" fill="none" stroke="#FB7185" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      {/* Sandwich triangle */}
      <path d="M18 46 L36 24 L52 44 Z" fill="#FDE68A" stroke="#D97706" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M22 46 L37 30 L50 45 Z" fill="#22C55E" />
      <path d="M25 46 L38 34 L48 45 Z" fill="#EF4444" />
      <path d="M27 46 L39 36 L47 45 Z" fill="#FBBF24" />
      {/* Purple Lunchbox Base */}
      <path d="M13 44 L44 54 L76 44 L73 66 C72.5 69 70 71 67 72 L44 77 L21 72 C18 71 15.5 69 15 66 Z" fill="url(#lbBox)" />
      <path d="M13 44 L44 54 L76 44 L44 37 Z" fill="#A855F7" fillOpacity="0.35" />
      <rect x="38" y="59" width="12" height="5" rx="2.5" fill="#F3E8FF" />
    </svg>
  );
}

export function ReportBookBannerArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 112" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="rbCover" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#3B37B8" />
        </linearGradient>
        <linearGradient id="rbPageL" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#E6EAFF" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
        <linearGradient id="rbPageR" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EEF2FF" />
        </linearGradient>
        <linearGradient id="rbLeaf1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A3E635" />
          <stop offset="100%" stopColor="#22C55E" />
        </linearGradient>
        <linearGradient id="rbLeaf2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>

      {/* Soft green leaves behind left and right edges */}
      <path d="M44 88 C22 76 14 55 20 38 C36 46 47 64 50 86 Z" fill="url(#rbLeaf1)" />
      <path d="M42 94 C18 92 6 80 10 68 C25 71 38 80 46 92 Z" fill="url(#rbLeaf2)" />
      <path d="M138 92 C158 84 170 68 171 52 C155 58 143 72 136 90 Z" fill="url(#rbLeaf1)" />
      <path d="M136 96 C156 95 171 86 174 74 C158 76 145 83 135 94 Z" fill="url(#rbLeaf2)" />

      {/* Ground shadow */}
      <ellipse cx="94" cy="100" rx="56" ry="8" fill="#312E81" fillOpacity="0.22" />

      {/* Hardcover base */}
      <path
        d="M36 27 L91 34 L152 24 L144 96 L88 94 L30 92 Z"
        fill="url(#rbCover)"
        stroke="#4338CA"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* Page stack thickness */}
      <path d="M35 88 L88 90 L141 91 L144 85 L88 84 L38 83 Z" fill="#C7D2FE" />

      {/* Left open page */}
      <path
        d="M44 21 C59 16 77 18 91 27 L88 86 C73 79 55 78 38 84 Z"
        fill="url(#rbPageL)"
        stroke="#C7D2FE"
        strokeWidth="1"
      />
      {/* Right open page */}
      <path
        d="M91 27 C107 15 128 11 146 14 L139 84 C121 81 103 82 88 86 Z"
        fill="url(#rbPageR)"
        stroke="#C7D2FE"
        strokeWidth="1"
      />

      {/* Center spine crease */}
      <path d="M91 27 L88 86" stroke="#A5B4FC" strokeWidth="1.6" />

      {/* Left page text lines */}
      <g stroke="#CBD5E1" strokeWidth="3.5" strokeLinecap="round">
        <line x1="51" y1="36" x2="77" y2="39" />
        <line x1="49" y1="47" x2="79" y2="50" />
        <line x1="48" y1="58" x2="78" y2="61" />
        <line x1="46" y1="69" x2="72" y2="71" />
      </g>

      {/* Right page A+ grade & summary lines */}
      <text
        x="119"
        y="46"
        textAnchor="middle"
        fill="#F97316"
        fontSize="24"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
        transform="rotate(-5 119 46)"
      >
        A+
      </text>
      <g stroke="#CBD5E1" strokeWidth="3.2" strokeLinecap="round">
        <line x1="100" y1="60" x2="132" y2="57" />
        <line x1="99" y1="71" x2="128" y2="68" />
      </g>
    </svg>
  );
}

export function ERaporDocMedalArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 116 96" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="erDocBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="50%" stopColor="#A5B4FC" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
        <linearGradient id="erDocSpine" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#3730A3" />
        </linearGradient>
        <linearGradient id="erGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="erLeaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A3E635" />
          <stop offset="100%" stopColor="#22C55E" />
        </linearGradient>
      </defs>

      {/* Soft ambient aura */}
      <ellipse cx="58" cy="52" rx="48" ry="38" fill="#EEF2FF" />

      {/* Botanical leaves */}
      <path d="M27 84 C10 74 4 56 8 42 C20 48 28 64 31 82 Z" fill="url(#erLeaf)" />
      <path d="M24 88 C8 86 2 76 5 66 C16 69 24 76 28 86 Z" fill="#4ADE80" />
      <path d="M88 80 C102 68 108 50 104 34 C92 42 84 60 83 78 Z" fill="url(#erLeaf)" />
      <path d="M90 85 C106 82 112 72 110 61 C99 65 92 74 88 84 Z" fill="#22C55E" />

      {/* Ground shadow */}
      <ellipse cx="56" cy="87" rx="34" ry="5.5" fill="#4338CA" fillOpacity="0.16" />

      {/* Tilted E-Rapor booklet */}
      <g transform="rotate(-10 56 48)">
        <rect x="26" y="14" width="56" height="68" rx="8" fill="url(#erDocSpine)" />
        <rect x="31" y="12" width="54" height="68" rx="8" fill="url(#erDocBg)" stroke="#FFFFFF" strokeWidth="1.5" />
        <text
          x="58"
          y="32"
          textAnchor="middle"
          fill="#2563EB"
          fontSize="10"
          fontWeight="800"
          letterSpacing="0.5"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          E-RAPOR
        </text>
        <rect x="39" y="40" width="24" height="4.5" rx="2.2" fill="#FFFFFF" fillOpacity="0.92" />
        <rect x="39" y="49" width="32" height="4.5" rx="2.2" fill="#FFFFFF" fillOpacity="0.82" />
        <rect x="39" y="58" width="22" height="4.5" rx="2.2" fill="#FFFFFF" fillOpacity="0.72" />
      </g>

      {/* Gold Award Ribbon & Star Seal */}
      <path d="M71 67 L66 86 L74 81 L78 88 L81 69 Z" fill="#F59E0B" />
      <path d="M81 67 L86 86 L78 81 L74 88 L71 69 Z" fill="#FBBF24" />
      <circle cx="77" cy="59" r="15" fill="url(#erGold)" stroke="#FFFFFF" strokeWidth="2.2" />
      <circle cx="77" cy="59" r="11" fill="none" stroke="#FEF9C3" strokeWidth="1.2" />
      <path
        d="M77 51.5 L79.3 56.1 L84.4 56.9 L80.7 60.5 L81.6 65.5 L77 63.1 L72.4 65.5 L73.3 60.5 L69.6 56.9 L74.7 56.1 Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function FinanceSppBannerArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 184 114" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="fsCalTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9D8DFC" />
          <stop offset="100%" stopColor="#5B4EE6" />
        </linearGradient>
        <linearGradient id="fsBill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DBEAFE" />
        </linearGradient>
        <linearGradient id="fsGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="fsLeaf1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A3E635" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
        <linearGradient id="fsCheck" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>

      {/* Botanical leaves left & right */}
      <path d="M35 96 C15 86 6 68 11 54 C25 60 35 76 39 94 Z" fill="url(#fsLeaf1)" />
      <path d="M34 102 C14 102 4 92 7 82 C20 84 31 91 37 100 Z" fill="#4ADE80" />
      <path d="M148 98 C168 86 178 64 174 44 C159 54 148 74 144 96 Z" fill="url(#fsLeaf1)" />
      <path d="M148 104 C169 102 180 90 179 76 C165 80 154 90 146 102 Z" fill="#22C55E" />

      {/* Ground shadow */}
      <ellipse cx="96" cy="104" rx="64" ry="7.5" fill="#312E81" fillOpacity="0.22" />

      {/* Tilted 3D Calendar (Left) */}
      <g transform="rotate(-7 64 60)">
        <rect x="28" y="24" width="68" height="72" rx="13" fill="#4F46E5" fillOpacity="0.32" transform="translate(3 4)" />
        <rect x="28" y="22" width="68" height="72" rx="13" fill="#F8FAFC" stroke="#FFFFFF" strokeWidth="1.5" />
        <path d="M28 35 C28 27.8 33.8 22 41 22 H83 C90.2 22 96 27.8 96 35 V42 H28 Z" fill="url(#fsCalTop)" />
        {/* Rings */}
        <rect x="42" y="15" width="7" height="15" rx="3.5" fill="#E0E7FF" stroke="#6366F1" strokeWidth="1" />
        <rect x="58.5" y="15" width="7" height="15" rx="3.5" fill="#E0E7FF" stroke="#6366F1" strokeWidth="1" />
        <rect x="75" y="15" width="7" height="15" rx="3.5" fill="#E0E7FF" stroke="#6366F1" strokeWidth="1" />
        {/* Calendar cells */}
        <g fill="#CBD5E1">
          <rect x="38" y="50" width="9" height="8" rx="2" />
          <rect x="51" y="50" width="9" height="8" rx="2" />
          <rect x="64" y="50" width="9" height="8" rx="2" />
          <rect x="77" y="50" width="9" height="8" rx="2" />
          <rect x="38" y="62" width="9" height="8" rx="2" />
          <rect x="51" y="62" width="9" height="8" rx="2" />
          <rect x="64" y="62" width="9" height="8" rx="2" />
          <rect x="38" y="74" width="9" height="8" rx="2" />
          <rect x="51" y="74" width="9" height="8" rx="2" />
        </g>
      </g>

      {/* Tilted 3D SPP Receipt / Bill (Right) */}
      <g transform="rotate(10 132 54)">
        <rect x="102" y="14" width="56" height="76" rx="10" fill="#4338CA" fillOpacity="0.25" transform="translate(3 4)" />
        <rect x="102" y="12" width="56" height="76" rx="10" fill="url(#fsBill)" stroke="#FFFFFF" strokeWidth="1.5" />
        <text
          x="130"
          y="33"
          textAnchor="middle"
          fill="#3730A3"
          fontSize="14.5"
          fontWeight="800"
          letterSpacing="0.4"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          SPP
        </text>
        <rect x="112" y="42" width="34" height="4.5" rx="2.2" fill="#93C5FD" />
        <rect x="112" y="52" width="28" height="4.5" rx="2.2" fill="#A5B4FC" />
        <rect x="112" y="62" width="24" height="4.5" rx="2.2" fill="#C7D2FE" />
      </g>

      {/* Stacked Gold Coins (Center-Right Foreground) */}
      <g>
        {[88, 81, 74, 67, 60].map((y, idx) => (
          <g key={`coin-${idx}`}>
            <ellipse cx="108" cy={y + 4} rx="14" ry="5.2" fill="#D97706" />
            <ellipse cx="108" cy={y} rx="14" ry="5.2" fill="url(#fsGold)" stroke="#FEF08A" strokeWidth="0.9" />
          </g>
        ))}
        {/* Front low coin stack */}
        {[94, 87].map((y, idx) => (
          <g key={`coin2-${idx}`}>
            <ellipse cx="129" cy={y + 4} rx="14" ry="5.2" fill="#D97706" />
            <ellipse cx="129" cy={y} rx="14" ry="5.2" fill="url(#fsGold)" stroke="#FEF08A" strokeWidth="0.9" />
          </g>
        ))}
      </g>

      {/* Glossy Green Check Badge on Calendar */}
      <circle cx="80" cy="84" r="12.5" fill="url(#fsCheck)" stroke="#FFFFFF" strokeWidth="2.2" />
      <path d="M74.5 84 L78.2 87.8 L85.5 80" fill="none" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EventsAnnouncementsBannerArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 184 114" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="eaCalTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9D8DFC" />
          <stop offset="100%" stopColor="#5B4EE6" />
        </linearGradient>
        <linearGradient id="eaMegaCone" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
        <linearGradient id="eaMegaPurple" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#7C6BF5" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
        <linearGradient id="eaLeaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A3E635" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
        <linearGradient id="eaSpark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Botanical leaves */}
      <path d="M36 96 C15 86 6 68 12 52 C26 58 36 74 40 94 Z" fill="url(#eaLeaf)" />
      <path d="M35 103 C14 103 4 93 7 82 C21 84 32 92 38 101 Z" fill="#4ADE80" />
      <path d="M148 98 C166 86 177 68 174 48 C159 56 149 74 144 96 Z" fill="url(#eaLeaf)" />
      <path d="M148 105 C169 103 180 92 178 78 C164 82 153 91 146 103 Z" fill="#22C55E" />

      {/* Ground shadow */}
      <ellipse cx="94" cy="105" rx="64" ry="7" fill="#312E81" fillOpacity="0.22" />

      {/* Tilted 3D Calendar */}
      <g transform="rotate(-7 64 58)">
        <rect x="24" y="22" width="78" height="74" rx="14" fill="#4338CA" fillOpacity="0.28" transform="translate(3 4)" />
        <rect x="24" y="20" width="78" height="74" rx="14" fill="#F8FAFC" stroke="#FFFFFF" strokeWidth="1.5" />
        <path d="M24 33 C24 25.8 29.8 20 37 20 H89 C96.2 20 102 25.8 102 33 V40 H24 Z" fill="url(#eaCalTop)" />
        {/* Rings */}
        <rect x="38" y="13" width="7.5" height="15" rx="3.7" fill="#E0E7FF" stroke="#6366F1" strokeWidth="1" />
        <rect x="59" y="13" width="7.5" height="15" rx="3.7" fill="#E0E7FF" stroke="#6366F1" strokeWidth="1" />
        <rect x="80" y="13" width="7.5" height="15" rx="3.7" fill="#E0E7FF" stroke="#6366F1" strokeWidth="1" />
        {/* Calendar cells */}
        <g fill="#CBD5E1">
          <rect x="34" y="48" width="11" height="9" rx="2.4" />
          <rect x="49" y="48" width="11" height="9" rx="2.4" />
          <rect x="64" y="48" width="11" height="9" rx="2.4" />
          <rect x="79" y="48" width="11" height="9" rx="2.4" />
          <rect x="34" y="61" width="11" height="9" rx="2.4" />
          <rect x="49" y="61" width="11" height="9" rx="2.4" />
          <rect x="64" y="61" width="11" height="9" rx="2.4" />
          <rect x="79" y="61" width="11" height="9" rx="2.4" />
          <rect x="34" y="74" width="11" height="9" rx="2.4" />
          <rect x="49" y="74" width="11" height="9" rx="2.4" />
          <rect x="64" y="74" width="11" height="9" rx="2.4" />
        </g>
      </g>

      {/* 3D Megaphone (Right Foreground) */}
      <g transform="rotate(-10 124 64)">
        {/* Handle */}
        <rect x="92" y="72" width="12" height="24" rx="5.5" fill="url(#eaMegaPurple)" transform="rotate(-14 98 84)" />
        {/* Back tail */}
        <rect x="82" y="53" width="22" height="23" rx="8" fill="url(#eaMegaPurple)" />
        {/* Main cone */}
        <path d="M100 52 L144 30 C148 28 153 31 153 36 V88 C153 93 148 96 144 94 L100 76 Z" fill="url(#eaMegaCone)" stroke="#FFFFFF" strokeWidth="1.5" />
        {/* Mouth rim */}
        <ellipse cx="147" cy="62" rx="11" ry="29" fill="#C7D2FE" stroke="#FFFFFF" strokeWidth="2" />
        <ellipse cx="146" cy="62" rx="7" ry="21" fill="url(#eaMegaPurple)" />
        {/* Inner cone speaker */}
        <ellipse cx="143" cy="62" rx="4.5" ry="8" fill="#A5B4FC" />
      </g>

      {/* Golden sound wave capsules */}
      <rect x="160" y="34" width="14" height="5.5" rx="2.8" fill="url(#eaSpark)" transform="rotate(-24 167 36)" />
      <rect x="164" y="50" width="16" height="5.5" rx="2.8" fill="url(#eaSpark)" transform="rotate(-4 172 52)" />
      <rect x="161" y="66" width="13" height="5.5" rx="2.8" fill="url(#eaSpark)" transform="rotate(18 167 68)" />
    </svg>
  );
}

export type AnnouncementThumbKind = 'penting' | 'akademik' | 'keuangan' | 'umum';

export function AnnouncementThumbArt({ kind, className = '' }: { kind: AnnouncementThumbKind; className?: string }) {
  if (kind === 'akademik') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="atLapBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#7C6BF5" />
            <stop offset="100%" stopColor="#4338CA" />
          </linearGradient>
          <linearGradient id="atLapScreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#EEF2FF" />
          </linearGradient>
          <linearGradient id="atCursor" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        {/* Laptop lid */}
        <rect x="11" y="13" width="42" height="29" rx="5.5" fill="url(#atLapBody)" />
        <rect x="14.5" y="16.5" width="35" height="22" rx="3" fill="url(#atLapScreen)" />
        <text
          x="32"
          y="31"
          textAnchor="middle"
          fill="#4F46E5"
          fontSize="11.5"
          fontWeight="800"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          CBT
        </text>
        {/* Laptop base */}
        <path d="M7 44 H57 L53 49.5 C52.4 50.4 51.4 51 50.2 51 H13.8 C12.6 51 11.6 50.4 11 49.5 Z" fill="#6366F1" />
        <rect x="26" y="45.5" width="12" height="2.2" rx="1.1" fill="#C7D2FE" />
        {/* Golden pointer arrow */}
        <path d="M43 32 L54 38.5 L49.5 40.5 L52 45.5 L48.5 47.2 L46 42.2 L42.5 45 Z" fill="url(#atCursor)" stroke="#FFFFFF" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    );
  }

  if (kind === 'keuangan') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="atWalCoin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id="atWalMain" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9A8CFA" />
            <stop offset="100%" stopColor="#5B4EE6" />
          </linearGradient>
        </defs>
        {/* Gold Rp coin peeking out */}
        <circle cx="39" cy="22" r="11.5" fill="url(#atWalCoin)" stroke="#FFFFFF" strokeWidth="1.4" />
        <text
          x="39"
          y="25.5"
          textAnchor="middle"
          fill="#92400E"
          fontSize="9.5"
          fontWeight="800"
          fontFamily="system-ui, -apple-system, sans-serif"
        >
          Rp
        </text>
        {/* Wallet body */}
        <rect x="11" y="21" width="40" height="31" rx="8.5" fill="url(#atWalMain)" />
        <path d="M11 28 C11 23.5 14.5 21 19 21 H42 C46.5 21 51 23.5 51 28 V30 H11 Z" fill="#A594FD" fillOpacity="0.45" />
        {/* Clasp */}
        <rect x="37" y="32" width="16" height="10" rx="5" fill="#7C6BF5" stroke="#DDD6FE" strokeWidth="1.2" />
        <circle cx="42.5" cy="37" r="2.6" fill="#FFFFFF" />
      </svg>
    );
  }

  if (kind === 'umum') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <defs>
          <linearGradient id="atMega" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#8B7CF6" />
            <stop offset="100%" stopColor="#4F46E5" />
          </linearGradient>
        </defs>
        <rect x="18" y="36" width="7" height="14" rx="3" fill="#4338CA" transform="rotate(-12 21 43)" />
        <path d="M14 27 L44 16 C46.5 15 49 16.8 49 19.5 V42.5 C49 45.2 46.5 47 44 46 L14 37 Z" fill="url(#atMega)" />
        <ellipse cx="47" cy="31" rx="5" ry="14" fill="#DDD6FE" />
        <rect x="53" y="23" width="6" height="3" rx="1.5" fill="#FACC15" transform="rotate(-20 56 24)" />
        <rect x="54" y="30" width="7" height="3" rx="1.5" fill="#FACC15" />
        <rect x="53" y="37" width="6" height="3" rx="1.5" fill="#FACC15" transform="rotate(20 56 38)" />
      </svg>
    );
  }

  // Default: 'penting' -> Clipboard + Graduation Cap
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="atClipBoard" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#8B7CF6" />
          <stop offset="100%" stopColor="#5B4EE6" />
        </linearGradient>
        <linearGradient id="atClipTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      {/* Clipboard frame */}
      <rect x="13" y="13" width="32" height="40" rx="6.5" fill="url(#atClipBoard)" />
      <rect x="16.5" y="17.5" width="25" height="32" rx="3.5" fill="#FFFFFF" />
      <rect x="23" y="9.5" width="12" height="7" rx="3.5" fill="url(#atClipTop)" />
      {/* Checklist lines */}
      <path d="M20 25 L22 27 L25 23.5" fill="none" stroke="#6366F1" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="27.5" y="24.5" width="10.5" height="2.6" rx="1.3" fill="#C7D2FE" />
      <path d="M20 33 L22 35 L25 31.5" fill="none" stroke="#6366F1" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="27.5" y="32.5" width="10.5" height="2.6" rx="1.3" fill="#C7D2FE" />
      <path d="M20 41 L22 43 L25 39.5" fill="none" stroke="#6366F1" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="27.5" y="40.5" width="8.5" height="2.6" rx="1.3" fill="#C7D2FE" />
      {/* Mini 3D Graduation Cap overlay bottom-right */}
      <g transform="translate(29 33)">
        <path d="M13 3 L26 9.5 L13 16 L0 9.5 Z" fill="#6366F1" stroke="#FFFFFF" strokeWidth="1.2" strokeLinejoin="round" />
        <path d="M5 12.2 V17.5 C5 19.2 8.6 20.8 13 20.8 C17.4 20.8 21 19.2 21 17.5 V12.2 L13 16 Z" fill="#4338CA" />
        <path d="M24 10.5 V17.5" stroke="#FACC15" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="24" cy="18.2" r="2" fill="#FACC15" />
      </g>
    </svg>
  );
}

export function TeacherAvatarArt({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="taBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#D6D3FE" />
        </linearGradient>
        <linearGradient id="taHair" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2E294E" />
          <stop offset="100%" stopColor="#1B1834" />
        </linearGradient>
        <linearGradient id="taVest" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#312E81" />
        </linearGradient>
      </defs>
      <circle cx="40" cy="40" r="39" fill="url(#taBg)" />
      <path d="M14 78 C16 61 26 56 40 56 C54 56 64 61 66 78 Z" fill="url(#taVest)" />
      <path d="M31 56 L40 70 L49 56 Z" fill="#FFFFFF" />
      <path d="M38.5 60 L41.5 60 L42.5 72 L40 75 L37.5 72 Z" fill="#6366F1" />
      <rect x="35" y="48" width="10" height="10" rx="4" fill="#F2B89B" />
      <circle cx="23.5" cy="39" r="4" fill="#F4C2A6" />
      <circle cx="56.5" cy="39" r="4" fill="#F4C2A6" />
      <ellipse cx="40" cy="37" rx="16" ry="17.5" fill="#FBD1B7" />
      <path
        d="M23 36 C22 23 30 16 41 16 C52 16 58 23 57 36 C55 28 50 25 45 25 C38 25 31 24 27 29 C25 31 24 34 23 36 Z"
        fill="url(#taHair)"
      />
      <g stroke="#1E1B4B" strokeWidth="1.8" fill="#FFFFFF" fillOpacity="0.35">
        <rect x="27" y="33.5" width="11" height="7.5" rx="3" />
        <rect x="42" y="33.5" width="11" height="7.5" rx="3" />
        <path d="M38 37 H42" fill="none" />
      </g>
      <circle cx="32.5" cy="37.2" r="1.7" fill="#1E1B4B" />
      <circle cx="47.5" cy="37.2" r="1.7" fill="#1E1B4B" />
      <ellipse cx="29" cy="43" rx="2.5" ry="1.4" fill="#F87171" fillOpacity="0.28" />
      <ellipse cx="51" cy="43" rx="2.5" ry="1.4" fill="#F87171" fillOpacity="0.28" />
      <path d="M35.5 45.2 Q40 49 44.5 45.2" fill="none" stroke="#9A3412" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function TeacherDeskBannerArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 230 130" className={className} preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
      <defs>
        <linearGradient id="tdLaptopBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient id="tdScreen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </linearGradient>
        <linearGradient id="tdBook1" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="100%" stopColor="#60A5FA" />
        </linearGradient>
        <linearGradient id="tdBook2" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="tdLeaf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="100%" stopColor="#22C55E" />
        </linearGradient>
      </defs>
      <circle cx="88" cy="30" r="14" fill="#FFFFFF" fillOpacity="0.16" />
      <circle cx="195" cy="24" r="10" fill="#FFFFFF" fillOpacity="0.14" />
      <g transform="translate(22 14)">
        <path d="M22 44 C10 34 6 20 12 10 C20 16 24 28 24 44 Z" fill="url(#tdLeaf)" />
        <path d="M26 44 C26 24 32 10 40 4 C44 16 38 32 28 44 Z" fill="#4ADE80" />
        <path d="M28 44 C38 32 48 24 52 16 C50 28 42 40 30 44 Z" fill="#16A34A" />
        <path d="M12 44 H42 L38 66 C37.5 68 36 69 34 69 H20 C18 69 16.5 68 16 66 Z" fill="#A5B4FC" />
        <rect x="10" y="42" width="34" height="6" rx="3" fill="#C7D2FE" />
      </g>
      <g transform="translate(10 80)">
        <rect x="6" y="0" width="76" height="15" rx="5" fill="url(#tdBook2)" />
        <rect x="14" y="3" width="60" height="9" rx="3" fill="#FEF9C3" fillOpacity="0.7" />
        <rect x="0" y="14" width="84" height="16" rx="5" fill="url(#tdBook1)" />
        <rect x="10" y="18" width="66" height="8" rx="3" fill="#EFF6FF" fillOpacity="0.8" />
        <rect x="4" y="29" width="82" height="15" rx="5" fill="#7C3AED" />
        <rect x="14" y="33" width="64" height="7" rx="3" fill="#EDE9FE" fillOpacity="0.85" />
      </g>
      <g transform="translate(96 24)">
        <rect x="10" y="0" width="110" height="76" rx="11" fill="url(#tdLaptopBody)" />
        <rect x="17" y="7" width="96" height="62" rx="7" fill="url(#tdScreen)" />
        <g transform="translate(36 18)">
          <path d="M29 4 L58 17 L29 30 L0 17 Z" fill="#6366F1" />
          <path d="M12 22.5 V34 C12 38 19.6 41.5 29 41.5 C38.4 41.5 46 38 46 34 V22.5 L29 30 Z" fill="#818CF8" />
          <path d="M53 19.5 V35" stroke="#4F46E5" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="53" cy="36.5" r="2.6" fill="#FACC15" />
        </g>
        <path d="M0 78 H128 L120 92 C119 94 117 95 114 95 H14 C11 95 9 94 8 92 Z" fill="#6366F1" />
        <rect x="46" y="81" width="36" height="4" rx="2" fill="#C7D2FE" />
      </g>
    </svg>
  );
}

export function AttendanceBannerArt({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 130" className={className} preserveAspectRatio="xMaxYMax meet" aria-hidden="true">
      <defs>
        <linearGradient id="attBoard" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="100%" stopColor="#818CF8" />
        </linearGradient>
        <linearGradient id="attClip" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
        <linearGradient id="attCheck" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="attCalTop" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="attClockRing" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A5B4FC" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
      </defs>

      {/* Soft floating sparkle */}
      <circle cx="212" cy="24" r="7" fill="#FDE68A" fillOpacity="0.85" />
      <circle cx="64" cy="26" r="5" fill="#FFFFFF" fillOpacity="0.25" />

      {/* Mini 3D Calendar (left) */}
      <g transform="translate(18 44) rotate(-8 28 32)">
        <rect x="0" y="6" width="58" height="58" rx="11" fill="#FFFFFF" />
        <path d="M0 17 C0 10.9 4.9 6 11 6 H47 C53.1 6 58 10.9 58 17 V23 H0 Z" fill="url(#attCalTop)" />
        <rect x="13" y="0" width="7" height="12" rx="3.5" fill="#E0E7FF" />
        <rect x="38" y="0" width="7" height="12" rx="3.5" fill="#E0E7FF" />
        {[0, 1, 2].map(row =>
          [0, 1, 2].map(col => (
            <rect
              key={`c-${row}-${col}`}
              x={10 + col * 14}
              y={30 + row * 10}
              width="9"
              height="6.5"
              rx="2"
              fill={row === 1 && col === 1 ? '#6366F1' : '#C7D2FE'}
            />
          ))
        )}
      </g>

      {/* Main Clipboard with Green Checkmarks (center) */}
      <g transform="translate(80 6) rotate(7 54 62)">
        <rect x="4" y="10" width="102" height="114" rx="16" fill="url(#attBoard)" />
        <rect x="12" y="18" width="86" height="98" rx="10" fill="#FFFFFF" />
        <rect x="34" y="2" width="42" height="16" rx="7" fill="url(#attClip)" />
        <circle cx="55" cy="10" r="3" fill="#E0E7FF" />

        {[0, 1, 2].map(i => (
          <g key={`chk-${i}`} transform={`translate(22 ${34 + i * 24})`}>
            <rect x="0" y="0" width="16" height="16" rx="4.5" fill="url(#attCheck)" />
            <path
              d="M4.2 8.2 L7 11 L12 5.4"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="22" y="3" width="44" height="5" rx="2.5" fill="#C7D2FE" />
            <rect x="22" y="11" width="28" height="3.5" rx="1.75" fill="#E0E7FF" />
          </g>
        ))}
      </g>

      {/* 3D Round Clock (bottom right) */}
      <g transform="translate(154 52)">
        <circle cx="34" cy="34" r="32" fill="url(#attClockRing)" />
        <circle cx="34" cy="34" r="24" fill="#EEF2FF" />
        <circle cx="34" cy="14" r="2" fill="#818CF8" />
        <circle cx="54" cy="34" r="2" fill="#818CF8" />
        <circle cx="34" cy="54" r="2" fill="#818CF8" />
        <circle cx="14" cy="34" r="2" fill="#818CF8" />
        <path d="M34 34 L34 20" stroke="#4338CA" strokeWidth="3.2" strokeLinecap="round" />
        <path d="M34 34 L45 39" stroke="#6366F1" strokeWidth="3" strokeLinecap="round" />
        <circle cx="34" cy="34" r="3.5" fill="#4338CA" />
      </g>
    </svg>
  );
}

export function LmsBannerArt({ className = 'w-44 h-28' }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 140" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="lmsBookTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="lmsBookBot" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id="lmsLaptopFrame" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient id="lmsScreen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
        <linearGradient id="lmsLeaf" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#86EFAC" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>

      {/* Soft ambient bubbles */}
      <circle cx="38" cy="30" r="18" fill="#FFFFFF" opacity="0.1" />
      <circle cx="195" cy="26" r="24" fill="#C4B5FD" opacity="0.18" />

      {/* Stacked Books (left) */}
      <g transform="translate(8 68)">
        <rect x="6" y="4" width="66" height="24" rx="7" fill="url(#lmsBookTop)" />
        <rect x="14" y="9" width="54" height="14" rx="4" fill="#FEF9C3" opacity="0.85" />
        <rect x="0" y="28" width="74" height="28" rx="8" fill="url(#lmsBookBot)" />
        <rect x="10" y="34" width="58" height="16" rx="4" fill="#EDE9FE" opacity="0.8" />
      </g>

      {/* Main Laptop with Graduation Cap & Play Button (center) */}
      <g transform="translate(66 16)">
        <rect x="10" y="4" width="106" height="84" rx="13" fill="url(#lmsLaptopFrame)" />
        <rect x="18" y="12" width="90" height="68" rx="8" fill="url(#lmsScreen)" />

        {/* Graduation Cap inside screen */}
        <path d="M63 22 L88 32 L63 42 L38 32 Z" fill="#6366F1" />
        <path d="M47 36 L47 47 C47 51 79 51 79 47 L79 36 L63 43 Z" fill="#818CF8" />
        <path d="M84 34 L84 48" stroke="#6366F1" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="84" cy="49" r="2.5" fill="#4F46E5" />

        {/* Video lines + play button inside screen */}
        <rect x="26" y="54" width="32" height="4.5" rx="2.2" fill="#A5B4FC" />
        <rect x="26" y="62" width="24" height="4" rx="2" fill="#C7D2FE" />
        <rect x="26" y="69" width="28" height="3.5" rx="1.75" fill="#E0E7FF" />
        <rect x="66" y="54" width="32" height="20" rx="6" fill="#6366F1" />
        <polygon points="79,59 79,69 88,64" fill="#FFFFFF" />

        {/* Laptop Base */}
        <path d="M0 90 L126 90 L120 104 C118 107 115 109 111 109 L15 109 C11 109 8 107 6 104 Z" fill="#4338CA" />
        <rect x="44" y="94" width="38" height="5" rx="2.5" fill="#818CF8" opacity="0.65" />
      </g>

      {/* Potted Plant (right) */}
      <g transform="translate(182 36)">
        <path d="M22 48 C10 34 8 18 14 10 C22 14 26 28 24 48 Z" fill="url(#lmsLeaf)" />
        <path d="M24 48 C22 28 28 10 38 6 C42 18 36 34 27 48 Z" fill="#22C55E" />
        <path d="M27 48 C36 36 46 28 50 32 C48 44 38 50 28 50 Z" fill="#4ADE80" />
        <path d="M8 48 L42 48 L36 86 C35 89 33 90 30 90 L20 90 C17 90 15 89 14 86 Z" fill="#FACC15" />
        <rect x="5" y="44" width="40" height="9" rx="4.5" fill="#FDE047" />
      </g>
    </svg>
  );
}

export function EdumoraAiBotArt({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="botBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
        <linearGradient id="botVisor" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
      </defs>
      {/* Antenna */}
      <line x1="40" y1="16" x2="40" y2="9" stroke="#818CF8" strokeWidth="3" strokeLinecap="round" />
      <circle cx="40" cy="7.5" r="4" fill="#6366F1" />
      {/* Ears */}
      <rect x="11" y="25" width="7" height="14" rx="3.5" fill="#818CF8" />
      <rect x="62" y="25" width="7" height="14" rx="3.5" fill="#818CF8" />
      {/* Head */}
      <rect x="16" y="15" width="48" height="34" rx="15" fill="url(#botBody)" stroke="#C7D2FE" strokeWidth="2" />
      {/* Visor */}
      <rect x="23" y="22" width="34" height="18" rx="9" fill="url(#botVisor)" />
      {/* Glowing eyes */}
      <circle cx="33" cy="31" r="3.4" fill="#67E8F9" />
      <circle cx="47" cy="31" r="3.4" fill="#67E8F9" />
      <path d="M36 36 Q40 39 44 36" fill="none" stroke="#A5B4FC" strokeWidth="1.8" strokeLinecap="round" />
      {/* Torso */}
      <rect x="24" y="51" width="32" height="22" rx="11" fill="url(#botBody)" stroke="#C7D2FE" strokeWidth="2" />
      <circle cx="40" cy="61" r="4.5" fill="#6366F1" />
      {/* Arms */}
      <path d="M23 56 C15 58 14 66 19 68" fill="none" stroke="#818CF8" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M57 56 C65 53 68 46 64 43" fill="none" stroke="#818CF8" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  );
}

export function CbtBannerArt({ className = 'w-40 h-28' }: { className?: string }) {
  return (
    <svg viewBox="0 0 210 136" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cbtCapTop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A5B4FC" />
          <stop offset="100%" stopColor="#5B52EA" />
        </linearGradient>
        <linearGradient id="cbtFrame" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
        <linearGradient id="cbtCheck" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4ADE80" />
          <stop offset="100%" stopColor="#16A34A" />
        </linearGradient>
      </defs>

      {/* Ambient glow circles */}
      <circle cx="152" cy="40" r="32" fill="#FFFFFF" opacity="0.12" />
      <circle cx="44" cy="96" r="22" fill="#C4B5FD" opacity="0.16" />

      {/* Laptop screen & checklist */}
      <g transform="translate(28 42)">
        <rect x="14" y="2" width="128" height="72" rx="12" fill="url(#cbtFrame)" transform="skewX(-8)" />
        <rect x="22" y="10" width="112" height="56" rx="8" fill="#FFFFFF" transform="skewX(-8)" />

        {/* Checklist rows */}
        <g transform="translate(30 22) skewX(-8)">
          <rect x="0" y="0" width="16" height="16" rx="4.5" fill="#EDE9FE" stroke="#7C3AED" strokeWidth="1.8" />
          <path d="M4 8.2 L6.8 11 L12 5.2" fill="none" stroke="#5B52EA" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="24" y="3" width="58" height="4.5" rx="2.2" fill="#C7D2FE" />
          <rect x="24" y="10.5" width="38" height="3.5" rx="1.75" fill="#E0E7FF" />
        </g>

        <g transform="translate(30 44) skewX(-8)">
          <rect x="0" y="0" width="16" height="16" rx="4.5" fill="url(#cbtCheck)" />
          <path d="M4 8.2 L6.8 11 L12 5.2" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="24" y="3" width="54" height="4.5" rx="2.2" fill="#C7D2FE" />
          <rect x="24" y="10.5" width="42" height="3.5" rx="1.75" fill="#E0E7FF" />
        </g>

        {/* Laptop Base */}
        <path d="M0 78 L142 78 L134 89 C132 91 129 92 125 92 L12 92 C8 92 5 91 3 89 Z" fill="#4F46E5" />
        <rect x="46" y="81" width="42" height="4.5" rx="2.25" fill="#A5B4FC" opacity="0.7" />
      </g>

      {/* Floating Graduation Cap (top right) */}
      <g transform="translate(96 4) rotate(8 42 26)">
        <path d="M42 6 L84 22 L42 38 L0 22 Z" fill="url(#cbtCapTop)" />
        <path d="M16 28 L16 42 C16 48 68 48 68 42 L68 28 L42 39 Z" fill="#4F46E5" />
        <path d="M74 26 L74 44" stroke="#C7D2FE" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="74" cy="46" r="3" fill="#E0E7FF" />
      </g>
    </svg>
  );
}

export function TimetableBannerArt({ className = 'w-44 h-28' }: { className?: string }) {
  return (
    <svg viewBox="0 0 220 128" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ttCalPaper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E9E7FF" />
        </linearGradient>
        <linearGradient id="ttCalRing" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id="ttClockRim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#5B21B6" />
        </linearGradient>
        <linearGradient id="ttBookGold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="ttBookBlue" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#93C5FD" />
          <stop offset="100%" stopColor="#6366F1" />
        </linearGradient>
      </defs>

      {/* Soft glows */}
      <circle cx="170" cy="36" r="28" fill="#FFFFFF" opacity="0.14" />
      <circle cx="52" cy="88" r="24" fill="#DDD6FE" opacity="0.16" />

      {/* Sprouting leaves behind books */}
      <g transform="translate(26 42)">
        <path d="M18 36 C10 22 4 14 2 6 C14 8 22 18 22 34 Z" fill="#86EFAC" />
        <path d="M22 36 C26 20 34 10 42 4 C38 18 32 28 24 36 Z" fill="#4ADE80" />
        <path d="M20 34 C18 20 18 10 20 0 C25 10 26 22 22 34 Z" fill="#22C55E" />
      </g>

      {/* Stacked books on bottom left */}
      <g transform="translate(8 78)">
        <rect x="6" y="0" width="70" height="17" rx="8.5" fill="url(#ttBookGold)" />
        <rect x="14" y="4" width="54" height="8" rx="4" fill="#FEF9C3" opacity="0.7" />
        <rect x="0" y="16" width="76" height="18" rx="9" fill="url(#ttBookBlue)" />
        <rect x="10" y="21" width="58" height="7" rx="3.5" fill="#E0E7FF" opacity="0.75" />
      </g>

      {/* Tilted spiral calendar */}
      <g transform="translate(66 14) skewX(-9)">
        <rect x="2" y="10" width="114" height="92" rx="14" fill="#5B52EA" opacity="0.28" transform="translate(5 6)" />
        <rect x="0" y="10" width="114" height="92" rx="14" fill="url(#ttCalPaper)" stroke="#DDD6FE" strokeWidth="1.5" />

        {/* Spiral rings */}
        <path d="M24 16 V6 C24 2 32 2 32 6 V16" fill="none" stroke="url(#ttCalRing)" strokeWidth="5" strokeLinecap="round" />
        <path d="M54 16 V6 C54 2 62 2 62 6 V16" fill="none" stroke="url(#ttCalRing)" strokeWidth="5" strokeLinecap="round" />
        <path d="M84 16 V6 C84 2 92 2 92 6 V16" fill="none" stroke="url(#ttCalRing)" strokeWidth="5" strokeLinecap="round" />

        {/* Calendar grid cells */}
        {/* Row 1 */}
        <rect x="14" y="28" width="18" height="16" rx="4.5" fill="#C7D2FE" />
        <rect x="38" y="28" width="18" height="16" rx="4.5" fill="#DDD6FE" />
        <rect x="62" y="28" width="18" height="16" rx="4.5" fill="#DDD6FE" />
        <rect x="86" y="28" width="16" height="16" rx="4.5" fill="#E0E7FF" />

        {/* Row 2 - Purple checked */}
        <rect x="14" y="50" width="18" height="16" rx="4.5" fill="#6366F1" />
        <path d="M18.5 58.2 L21.8 61.3 L27.5 54.8" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="38" y="50" width="18" height="16" rx="4.5" fill="#DDD6FE" />
        <rect x="62" y="50" width="18" height="16" rx="4.5" fill="#DDD6FE" />
        <rect x="86" y="50" width="16" height="16" rx="4.5" fill="#E0E7FF" />

        {/* Row 3 - Green checked */}
        <rect x="14" y="72" width="18" height="16" rx="4.5" fill="#22C55E" />
        <path d="M18.5 80.2 L21.8 83.3 L27.5 76.8" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="38" y="72" width="18" height="16" rx="4.5" fill="#DDD6FE" />
        <rect x="62" y="72" width="18" height="16" rx="4.5" fill="#DDD6FE" />
      </g>

      {/* Circular clock overlapping bottom-right */}
      <g transform="translate(138 56)">
        <circle cx="32" cy="34" r="30" fill="#4338CA" opacity="0.28" />
        <circle cx="30" cy="30" r="29" fill="url(#ttClockRim)" />
        <circle cx="30" cy="30" r="23" fill="#F5F3FF" />
        {/* Clock ticks */}
        <line x1="30" y1="11" x2="30" y2="15" stroke="#6366F1" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="30" y1="45" x2="30" y2="49" stroke="#6366F1" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="11" y1="30" x2="15" y2="30" stroke="#6366F1" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="45" y1="30" x2="49" y2="30" stroke="#6366F1" strokeWidth="2.2" strokeLinecap="round" />
        {/* Hands */}
        <line x1="30" y1="30" x2="30" y2="18" stroke="#4F46E5" strokeWidth="3.2" strokeLinecap="round" />
        <line x1="30" y1="30" x2="41" y2="35" stroke="#7C3AED" strokeWidth="3" strokeLinecap="round" />
        <circle cx="30" cy="30" r="3.4" fill="#4338CA" />
      </g>
    </svg>
  );
}






import React from 'react';

/**
 * High-fidelity Gold Engraving Line Illustrations
 * Handcrafted vector artwork styled after classic intaglio/woodcut copperplate engravings
 * Using aged gold stroke (#B48228 / #D8A644) over deep navy backgrounds and light cards.
 */

// 1. Dashboard School Campus Architecture Engraving
export const SchoolBuildingHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg
    viewBox="0 0 640 260"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    preserveAspectRatio="xMidYMid meet"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="goldStrokeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
      <radialGradient id="goldGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#B48228" stopOpacity="0.25" />
        <stop offset="100%" stopColor="#B48228" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* Subtle warm halo */}
    <ellipse cx="380" cy="140" rx="200" ry="90" fill="url(#goldGlow)" />

    <g stroke="url(#goldStrokeGrad)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" opacity="0.95">
      {/* Ground horizon / courtyard stone lines */}
      <line x1="10" y1="230" x2="630" y2="230" strokeWidth="1.5" />
      <line x1="40" y1="234" x2="610" y2="234" strokeWidth="0.8" strokeDasharray="3 3" />
      <line x1="80" y1="238" x2="580" y2="238" strokeWidth="0.5" />

      {/* Central Classical School Pavilion (Joglo / Neoclassical Cupola) */}
      {/* Pediment & Roof */}
      <path d="M410 80 L520 80 L550 120 L380 120 Z" fill="#19183F" fillOpacity="0.8" strokeWidth="1.5" />
      {/* Roof ridges */}
      <line x1="465" y1="80" x2="465" y2="120" />
      <line x1="435" y1="90" x2="415" y2="120" />
      <line x1="495" y1="90" x2="515" y2="120" />
      
      {/* Entablature Header */}
      <rect x="385" y="120" width="160" height="14" fill="#19183F" strokeWidth="1.2" />
      <text x="465" y="130" textAnchor="middle" fill="#DFBF73" fontSize="7" fontFamily="'Source Sans 3', serif" letterSpacing="2" stroke="none" fontWeight="bold">
        SD NUSANTARA UTAMA
      </text>

      {/* Columns & Portico */}
      <line x1="395" y1="134" x2="395" y2="210" strokeWidth="2" />
      <line x1="402" y1="134" x2="402" y2="210" strokeWidth="1" />
      <line x1="440" y1="134" x2="440" y2="210" strokeWidth="2" />
      <line x1="447" y1="134" x2="447" y2="210" strokeWidth="1" />
      <line x1="485" y1="134" x2="485" y2="210" strokeWidth="2" />
      <line x1="492" y1="134" x2="492" y2="210" strokeWidth="1" />
      <line x1="535" y1="134" x2="535" y2="210" strokeWidth="2" />
      <line x1="542" y1="134" x2="542" y2="210" strokeWidth="1" />

      {/* Central Double Door with Arch */}
      <path d="M455 210 V165 Q465 155 475 165 V210" fill="#19183F" strokeWidth="1.2" />
      <line x1="465" y1="158" x2="465" y2="210" />

      {/* Portico steps */}
      <line x1="380" y1="210" x2="550" y2="210" strokeWidth="1.5" />
      <line x1="375" y1="216" x2="555" y2="216" strokeWidth="1.2" />
      <line x1="370" y1="222" x2="560" y2="222" strokeWidth="1" />

      {/* Left Wing Classrooms */}
      <path d="M220 128 L385 128 L385 210 L220 210 Z" fill="#19183F" fillOpacity="0.7" />
      <path d="M210 128 L230 110 L385 110 L385 128 Z" fill="#19183F" />
      {/* Windows on left wing */}
      <rect x="235" y="145" width="28" height="38" strokeWidth="1" />
      <line x1="249" y1="145" x2="249" y2="183" />
      <line x1="235" y1="164" x2="263" y2="164" />

      <rect x="280" y="145" width="28" height="38" strokeWidth="1" />
      <line x1="294" y1="145" x2="294" y2="183" />
      <line x1="280" y1="164" x2="308" y2="164" />

      <rect x="325" y="145" width="28" height="38" strokeWidth="1" />
      <line x1="339" y1="145" x2="339" y2="183" />
      <line x1="325" y1="164" x2="353" y2="164" />

      {/* Far Left Wing */}
      <path d="M120 142 L220 142 L220 210 L120 210 Z" fill="#19183F" fillOpacity="0.7" />
      <path d="M110 142 L130 128 L220 128 L220 142 Z" fill="#19183F" />
      <rect x="135" y="155" width="24" height="32" strokeWidth="1" />
      <line x1="147" y1="155" x2="147" y2="187" />
      <line x1="135" y1="171" x2="159" y2="171" />
      <rect x="175" y="155" width="24" height="32" strokeWidth="1" />
      <line x1="187" y1="155" x2="187" y2="187" />
      <line x1="175" y1="171" x2="199" y2="171" />

      {/* Right Wing */}
      <path d="M545 128 L620 128 L620 210 L545 210 Z" fill="#19183F" fillOpacity="0.7" />
      <rect x="560" y="145" width="26" height="38" strokeWidth="1" />
      <line x1="573" y1="145" x2="573" y2="183" />
      <line x1="560" y1="164" x2="586" y2="164" />

      {/* Indonesian National Flagpole (Tiang Bendera) */}
      <line x1="550" y1="220" x2="550" y2="35" strokeWidth="2" />
      <circle cx="550" cy="34" r="3" fill="#DFBF73" />
      {/* Waving Flag */}
      <path d="M550 38 Q565 30 575 42 Q585 52 595 44 L595 65 Q585 73 575 63 Q565 52 550 60 Z" fill="#B48228" fillOpacity="0.4" strokeWidth="1.2" />
      <line x1="550" y1="49" x2="595" y2="54" strokeDasharray="2 2" strokeWidth="0.8" />

      {/* Majestic Banyan / Shade Trees on Left (Engraved foliage stippling) */}
      <path d="M90 220 Q95 180 85 140 Q110 135 120 110 Q140 85 170 95 Q200 70 230 90 Q250 110 240 135 Q260 160 250 185 Q255 210 240 220" fill="none" strokeWidth="1.2" />
      <path d="M140 180 Q130 150 110 140 Q135 120 150 135" strokeWidth="0.8" />
      <path d="M170 160 Q180 130 195 125 Q210 140 205 160" strokeWidth="0.8" />
      {/* Foliage hatch marks */}
      <path d="M125 105 Q140 95 155 108 M160 85 Q175 75 190 90 M215 80 Q230 75 235 95" strokeWidth="1" />
      <path d="M100 130 Q115 120 120 135 M180 110 Q195 100 205 118" strokeWidth="0.8" />
      {/* Foreground decorative laurels */}
      <path d="M30 225 Q50 205 70 215 Q65 190 85 185" strokeWidth="1" />
      <path d="M25 215 Q40 200 45 220" strokeWidth="0.8" />
      <path d="M55 200 Q70 190 75 208" strokeWidth="0.8" />
    </g>
  </svg>
);

// 2. Class Schedule Agenda Engraving (Calendar, Ruler, Book Stack & Laurel)
export const CalendarLedgerHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg
    viewBox="0 0 520 220"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    preserveAspectRatio="xMidYMid meet"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="goldGradCal" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="60%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#8F6218" />
      </linearGradient>
    </defs>

    <g stroke="url(#goldGradCal)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      {/* Surface horizon */}
      <line x1="20" y1="195" x2="500" y2="195" strokeWidth="1.2" />
      <line x1="40" y1="199" x2="480" y2="199" strokeWidth="0.6" strokeDasharray="3 3" />

      {/* Desk Standing Spiral Calendar */}
      {/* Spiral wire rings */}
      <path d="M120 40 Q125 30 130 40 M145 40 Q150 30 155 40 M170 40 Q175 30 180 40 M195 40 Q200 30 205 40 M220 40 Q225 30 230 40 M245 40 Q250 30 255 40" strokeWidth="1.8" />
      
      {/* Calendar Front Facing Page */}
      <polygon points="110,48 265,48 245,175 90,175" fill="#19183F" fillOpacity="0.8" strokeWidth="1.5" />
      {/* Calendar Backing Stand */}
      <polygon points="265,48 290,175 245,175" fill="#19183F" fillOpacity="0.5" strokeWidth="1.2" />

      {/* Calendar Month Header */}
      <line x1="106" y1="72" x2="260" y2="72" strokeWidth="1" />
      <line x1="104" y1="76" x2="258" y2="76" strokeWidth="0.6" />
      <rect x="135" y="55" width="95" height="12" fill="#B48228" fillOpacity="0.2" stroke="none" />
      <text x="182" y="64" textAnchor="middle" fill="#DFBF73" fontSize="8" fontFamily="'Source Sans 3', sans-serif" fontWeight="bold" letterSpacing="1" stroke="none">
        NOVEMBER
      </text>

      {/* Calendar Grid cells */}
      {/* Vertical lines */}
      <line x1="126" y1="82" x2="114" y2="165" strokeWidth="0.8" />
      <line x1="150" y1="82" x2="138" y2="165" strokeWidth="0.8" />
      <line x1="174" y1="82" x2="162" y2="165" strokeWidth="0.8" />
      <line x1="198" y1="82" x2="186" y2="165" strokeWidth="0.8" />
      <line x1="222" y1="82" x2="210" y2="165" strokeWidth="0.8" />
      <line x1="244" y1="82" x2="232" y2="165" strokeWidth="0.8" />
      {/* Horizontal lines */}
      <line x1="102" y1="100" x2="252" y2="100" strokeWidth="0.8" />
      <line x1="99" y1="120" x2="248" y2="120" strokeWidth="0.8" />
      <line x1="96" y1="140" x2="244" y2="140" strokeWidth="0.8" />
      <line x1="93" y1="160" x2="238" y2="160" strokeWidth="0.8" />

      {/* Active Day highlight */}
      <rect x="150" y="103" width="20" height="14" fill="#B48228" fillOpacity="0.4" stroke="#DFBF73" strokeWidth="1" />

      {/* Classical Wooden Drafting Ruler (Penggaris Ukur) */}
      <polygon points="40,185 240,185 230,170 30,170" fill="#19183F" strokeWidth="1.2" />
      {/* Ruler inch/cm ticks */}
      {Array.from({ length: 19 }).map((_, i) => (
        <line
          key={i}
          x1={45 + i * 10}
          y1={170}
          x2={45 + i * 10}
          y2={i % 5 === 0 ? 179 : 175}
          strokeWidth={i % 5 === 0 ? 1.2 : 0.7}
        />
      ))}

      {/* Stack of Heavy Academic Hardcover Books on Right */}
      {/* Book 1 (Bottom) */}
      <path d="M295 185 L445 185 Q455 185 465 180 L465 155 Q455 160 445 160 L295 160 Z" fill="#19183F" fillOpacity="0.8" strokeWidth="1.4" />
      {/* Spine bands & ribs */}
      <line x1="305" y1="160" x2="305" y2="185" strokeWidth="1.5" />
      <line x1="315" y1="160" x2="315" y2="185" strokeWidth="1.5" />
      <line x1="435" y1="160" x2="435" y2="185" strokeWidth="1" strokeDasharray="1 2" />

      {/* Book 2 (Middle) */}
      <path d="M305 158 L450 158 Q460 158 468 153 L468 130 Q460 135 450 135 L305 135 Z" fill="#19183F" fillOpacity="0.85" strokeWidth="1.4" />
      <line x1="315" y1="135" x2="315" y2="158" strokeWidth="1.5" />
      <line x1="325" y1="135" x2="325" y2="158" strokeWidth="1.5" />

      {/* Book 3 (Top Book - angled slightly) */}
      <path d="M312 133 L448 133 Q458 133 464 128 L464 105 Q458 110 448 110 L312 110 Z" fill="#19183F" strokeWidth="1.4" />
      <line x1="322" y1="110" x2="322" y2="133" strokeWidth="1.5" />
      <line x1="332" y1="110" x2="332" y2="133" strokeWidth="1.5" />
      {/* Gold embossed seal on top cover */}
      <circle cx="385" cy="98" r="8" fill="none" strokeWidth="1" strokeDasharray="2 1" />
      <circle cx="385" cy="98" r="5" strokeWidth="0.8" />

      {/* Golden Laurel Branch Sprig rising on right */}
      <path d="M440 180 Q470 120 480 60" strokeWidth="1.4" />
      {/* Laurel leaves */}
      <path d="M455 145 Q475 138 480 150 Q465 155 455 145 Z" fill="#B48228" fillOpacity="0.3" strokeWidth="1" />
      <path d="M465 125 Q485 115 490 130 Q475 135 465 125 Z" fill="#B48228" fillOpacity="0.3" strokeWidth="1" />
      <path d="M472 100 Q495 90 498 105 Q482 110 472 100 Z" fill="#B48228" fillOpacity="0.3" strokeWidth="1" />
      <path d="M476 75 Q495 65 495 80 Q482 85 476 75 Z" fill="#B48228" fillOpacity="0.3" strokeWidth="1" />
      <path d="M480 60 Q485 45 490 55 Z" fill="#B48228" fillOpacity="0.5" strokeWidth="1" />

      {/* Left Laurel leaf cluster */}
      <path d="M448 160 Q430 150 435 140 Q450 148 448 160 Z" fill="#B48228" fillOpacity="0.3" strokeWidth="1" />
      <path d="M458 135 Q440 125 445 115 Q460 123 458 135 Z" fill="#B48228" fillOpacity="0.3" strokeWidth="1" />
      <path d="M466 110 Q450 98 454 88 Q468 98 466 110 Z" fill="#B48228" fillOpacity="0.3" strokeWidth="1" />
    </g>
  </svg>
);

// 3. Digital Attendance Register Ledger & Fountain Pen Engraving
export const AttendanceRegisterHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg
    viewBox="0 0 540 220"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    preserveAspectRatio="xMidYMid meet"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="goldGradReg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>

    <g stroke="url(#goldGradReg)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      {/* Laurel Garland on Left */}
      <path d="M45 180 Q25 120 40 60" strokeWidth="1.2" />
      <path d="M35 150 Q15 140 20 125 Q35 135 35 150 Z" fill="#B48228" fillOpacity="0.3" />
      <path d="M30 120 Q10 110 15 95 Q30 105 30 120 Z" fill="#B48228" fillOpacity="0.3" />
      <path d="M33 90 Q15 80 20 65 Q35 75 33 90 Z" fill="#B48228" fillOpacity="0.3" />
      <path d="M42 165 Q58 155 55 140 Q40 150 42 165 Z" fill="#B48228" fillOpacity="0.3" />
      <path d="M38 135 Q55 125 50 110 Q35 120 38 135 Z" fill="#B48228" fillOpacity="0.3" />
      <path d="M38 105 Q52 95 48 80 Q35 90 38 105 Z" fill="#B48228" fillOpacity="0.3" />

      {/* Massive Open Ledger Register Book */}
      {/* Outer book binding curves */}
      <path d="M70 195 Q230 205 255 185 Q280 205 440 195" strokeWidth="2" />
      <path d="M70 190 Q230 200 255 180 Q280 200 440 190" strokeWidth="1.4" />
      
      {/* Book Cover edges */}
      <path d="M65 60 L70 195 M445 60 L440 195" strokeWidth="1.6" />

      {/* Center Spine Crease */}
      <line x1="255" y1="50" x2="255" y2="185" strokeWidth="2.5" />
      <line x1="252" y1="52" x2="252" y2="183" strokeWidth="1" strokeDasharray="3 3" />
      <line x1="258" y1="52" x2="258" y2="183" strokeWidth="1" strokeDasharray="3 3" />

      {/* Left Page (Slight perspective curve) */}
      <path d="M255 50 Q160 40 70 55 L70 185 Q160 170 255 180 Z" fill="#19183F" fillOpacity="0.85" strokeWidth="1.5" />
      {/* Left Page Header */}
      <rect x="85" y="65" width="155" height="18" fill="#B48228" fillOpacity="0.2" strokeWidth="1" />
      <text x="162" y="77" textAnchor="middle" fill="#DFBF73" fontSize="9" fontFamily="'Source Sans 3', serif" fontWeight="bold" letterSpacing="2" stroke="none">
        DAFTAR PRESENSI
      </text>

      {/* Left Page Ledger Lines and Checkmarks */}
      {Array.from({ length: 6 }).map((_, i) => (
        <g key={i}>
          <line x1="85" y1={95 + i * 14} x2="242" y2={93 + i * 14} strokeWidth="0.8" />
          <circle cx="98" cy={91 + i * 14} r="3" strokeWidth="0.8" />
          <path d={`M115 ${91 + i * 14} L120 ${94 + i * 14} L130 ${88 + i * 14}`} strokeWidth="1.2" />
          <line x1="145" y1={91 + i * 14} x2="235" y2={90 + i * 14} strokeWidth="0.6" strokeDasharray="2 3" />
        </g>
      ))}

      {/* Right Page */}
      <path d="M255 50 Q350 40 440 55 L440 185 Q350 170 255 180 Z" fill="#19183F" fillOpacity="0.85" strokeWidth="1.5" />
      {/* Right Page Ledger Grid */}
      <line x1="268" y1="70" x2="425" y2="70" strokeWidth="1" />
      {Array.from({ length: 6 }).map((_, i) => (
        <g key={i}>
          <line x1="268" y1={95 + i * 14} x2="425" y2={95 + i * 14} strokeWidth="0.8" />
          <circle cx="280" cy={91 + i * 14} r="3" strokeWidth="0.8" />
          <path d={`M295 ${91 + i * 14} L300 ${94 + i * 14} L310 ${88 + i * 14}`} strokeWidth="1.2" />
          <line x1="325" y1={91 + i * 14} x2="415" y2={91 + i * 14} strokeWidth="0.6" strokeDasharray="2 3" />
        </g>
      ))}

      {/* Classic Gold Nib Fountain Pen Resting on Right Edge */}
      <g transform="rotate(-30 400 130)">
        {/* Pen Barrel */}
        <rect x="375" y="70" width="16" height="95" rx="3" fill="#19183F" strokeWidth="1.5" />
        {/* Gold Trim Ring bands */}
        <rect x="374" y="90" width="18" height="4" fill="#DFBF73" stroke="none" />
        <rect x="374" y="140" width="18" height="3" fill="#DFBF73" stroke="none" />
        {/* Pen Grip Section */}
        <polygon points="377,165 389,165 387,185 379,185" fill="#B48228" strokeWidth="1" />
        {/* Fountain Pen Gold Nib */}
        <polygon points="379,185 387,185 385,208 383,215 381,208" fill="#DFBF73" strokeWidth="1.2" />
        {/* Nib Breather Hole & Slit */}
        <circle cx="383" cy="196" r="1.5" fill="#19183F" stroke="none" />
        <line x1="383" y1="196" x2="383" y2="215" stroke="#19183F" strokeWidth="0.8" />
      </g>

      {/* Laurel Garland on Right */}
      <path d="M465 180 Q485 120 470 60" strokeWidth="1.2" />
      <path d="M475 150 Q495 140 490 125 Q475 135 475 150 Z" fill="#B48228" fillOpacity="0.3" />
      <path d="M480 120 Q500 110 495 95 Q480 105 480 120 Z" fill="#B48228" fillOpacity="0.3" />
      <path d="M477 90 Q495 80 490 65 Q475 75 477 90 Z" fill="#B48228" fillOpacity="0.3" />
    </g>
  </svg>
);

// 4. Quick Access Editorial Cards Gold Engraving Icons

// Books Stack with Leaf Sprig (LMS M09)
export const BooksStackEngraving: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <g stroke="#B48228" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {/* Bottom Book */}
      <path d="M15 62 L75 62 Q85 62 92 57 L92 42 Q85 47 75 47 L15 47 Z" fill="#DFBF73" fillOpacity="0.15" />
      <line x1="25" y1="47" x2="25" y2="62" strokeWidth="1.5" />
      <line x1="32" y1="47" x2="32" y2="62" strokeWidth="1" />
      <line x1="72" y1="47" x2="72" y2="62" strokeDasharray="1 2" strokeWidth="0.8" />

      {/* Top Book */}
      <path d="M22 45 L82 45 Q90 45 96 40 L96 26 Q90 31 82 31 L22 31 Z" fill="#B48228" fillOpacity="0.25" strokeWidth="1.6" />
      <line x1="32" y1="31" x2="32" y2="45" strokeWidth="1.5" />
      <line x1="40" y1="31" x2="40" y2="45" strokeWidth="1" />
      {/* Book Cover design */}
      <polygon points="22,31 82,31 75,18 15,18" fill="#19183F" fillOpacity="0.85" strokeWidth="1.2" />

      {/* Leaf sprig rising on left */}
      <path d="M18 55 Q8 35 12 15" strokeWidth="1.4" />
      <path d="M14 40 Q4 35 6 25 Q16 30 14 40 Z" fill="#DFBF73" fillOpacity="0.4" />
      <path d="M12 25 Q2 20 5 10 Q14 18 12 25 Z" fill="#DFBF73" fillOpacity="0.4" />
      <path d="M15 32 Q26 24 24 15 Q14 20 15 32 Z" fill="#DFBF73" fillOpacity="0.4" />
    </g>
  </svg>
);

// Exam Clipboard & Pencil (CBT M10)
export const ExamPaperEngraving: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <g stroke="#B48228" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Clipboard board */}
      <rect x="24" y="10" width="52" height="64" rx="4" fill="#19183F" fillOpacity="0.85" />
      {/* Metal clip */}
      <path d="M38 10 V6 Q38 4 42 4 H58 Q62 4 62 6 V10 Z" fill="#DFBF73" fillOpacity="0.3" strokeWidth="1.5" />
      <circle cx="50" cy="8" r="2" fill="#B48228" />

      {/* Exam text & checks */}
      <text x="50" y="24" textAnchor="middle" fill="#B48228" fontSize="6.5" fontFamily="'Source Sans 3', sans-serif" fontWeight="bold" letterSpacing="1" stroke="none">
        UJIAN
      </text>
      <line x1="32" y1="28" x2="68" y2="28" strokeWidth="0.8" />

      {/* Question 1 with check */}
      <rect x="32" y="34" width="7" height="7" strokeWidth="1" />
      <path d="M34 38 L36 40 L41 33" strokeWidth="1.3" />
      <line x1="44" y1="38" x2="66" y2="38" strokeWidth="0.8" />

      {/* Question 2 */}
      <rect x="32" y="46" width="7" height="7" strokeWidth="1" />
      <path d="M34 50 L36 52 L41 45" strokeWidth="1.3" />
      <line x1="44" y1="50" x2="66" y2="50" strokeWidth="0.8" />

      {/* Question 3 */}
      <rect x="32" y="58" width="7" height="7" strokeWidth="1" />
      <line x1="44" y1="62" x2="64" y2="62" strokeWidth="0.8" />

      {/* Angled Pencil on Right */}
      <g transform="rotate(25 75 45)">
        <rect x="70" y="15" width="8" height="50" rx="1" fill="#DFBF73" fillOpacity="0.3" strokeWidth="1.2" />
        <polygon points="70,65 78,65 74,75" fill="#19183F" strokeWidth="1" />
        <polygon points="73,72 75,72 74,75" fill="#B48228" stroke="none" />
      </g>
    </g>
  </svg>
);

// Student Admission ID Card Lanyard (PPDB M15)
export const StudentCardEngraving: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <g stroke="#B48228" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* ID Badge Card */}
      <rect x="22" y="16" width="56" height="54" rx="4" fill="#19183F" fillOpacity="0.85" />
      
      {/* Clip slot */}
      <rect x="42" y="10" width="16" height="6" rx="2" fill="#DFBF73" fillOpacity="0.4" strokeWidth="1.2" />
      <rect x="46" y="20" width="8" height="3" rx="1" fill="#DFBF73" />

      {/* Photo box */}
      <rect x="28" y="28" width="18" height="22" rx="2" strokeWidth="1" />
      <circle cx="37" cy="35" r="4" strokeWidth="1" />
      <path d="M31 46 Q37 42 43 46" strokeWidth="1" />

      {/* Details Lines */}
      <line x1="52" y1="32" x2="72" y2="32" strokeWidth="1.2" />
      <line x1="52" y1="40" x2="70" y2="40" strokeWidth="0.8" />
      <line x1="52" y1="48" x2="65" y2="48" strokeWidth="0.8" />

      {/* Verified Stamp Badge with Checkmark */}
      <circle cx="70" cy="58" r="9" fill="#B48228" stroke="#DFBF73" strokeWidth="1.2" />
      <path d="M66 58 L69 61 L75 55" stroke="#FFFFFF" strokeWidth="1.8" />

      {/* Decorative Laurel branch on left */}
      <path d="M16 68 Q10 45 15 25" strokeWidth="1.2" />
      <path d="M14 55 Q6 50 8 40 Q17 45 14 55 Z" fill="#DFBF73" fillOpacity="0.3" />
      <path d="M13 38 Q5 32 7 22 Q16 28 13 38 Z" fill="#DFBF73" fillOpacity="0.3" />
    </g>
  </svg>
);

// Vintage Screen CMS Website (Website M24)
export const LaptopWebsiteEngraving: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <g stroke="#B48228" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Laptop Screen Bezel */}
      <rect x="18" y="15" width="64" height="42" rx="3" fill="#19183F" fillOpacity="0.85" />
      {/* Camera pip */}
      <circle cx="50" cy="18" r="1" fill="#DFBF73" stroke="none" />

      {/* Browser Window inside */}
      <rect x="22" y="22" width="56" height="31" fill="#DFBF73" fillOpacity="0.1" strokeWidth="0.8" />
      {/* Browser header */}
      <line x1="22" y1="28" x2="78" y2="28" strokeWidth="0.8" />
      <circle cx="26" cy="25" r="1.2" fill="#B48228" stroke="none" />
      <circle cx="30" cy="25" r="1.2" fill="#B48228" stroke="none" />
      <circle cx="34" cy="25" r="1.2" fill="#B48228" stroke="none" />

      {/* Web hero banner inside screen */}
      <rect x="25" y="31" width="22" height="18" fill="#B48228" fillOpacity="0.3" strokeWidth="0.6" />
      <circle cx="36" cy="38" r="3" strokeWidth="0.6" />
      <line x1="51" y1="33" x2="74" y2="33" strokeWidth="1.2" />
      <line x1="51" y1="39" x2="72" y2="39" strokeWidth="0.8" />
      <line x1="51" y1="44" x2="66" y2="44" strokeWidth="0.8" />

      {/* Laptop Base Keyboard Deck */}
      <path d="M12 57 L88 57 L82 65 L18 65 Z" fill="#19183F" strokeWidth="1.3" />
      <line x1="38" y1="62" x2="62" y2="62" strokeWidth="1.2" />

      {/* Leaf Branch on left */}
      <path d="M10 55 Q4 35 10 18" strokeWidth="1.2" />
      <path d="M8 45 Q0 40 4 30 Q12 35 8 45 Z" fill="#DFBF73" fillOpacity="0.3" />
      <path d="M9 30 Q1 22 5 14 Q14 20 9 30 Z" fill="#DFBF73" fillOpacity="0.3" />
    </g>
  </svg>
);

// 5. Subject Specific Icons for Timetable Schedule Timeline
// Compass / Drafting tool for Mathematics
export const CompassMathIcon: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <g stroke="#B48228" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Top hinge handle */}
      <circle cx="30" cy="14" r="4" fill="#DFBF73" fillOpacity="0.3" />
      <line x1="30" y1="6" x2="30" y2="10" strokeWidth="2" />
      
      {/* Left leg */}
      <line x1="28" y1="17" x2="16" y2="48" strokeWidth="1.8" />
      <polygon points="16,48 14,52 18,50" fill="#B48228" />

      {/* Right leg */}
      <line x1="32" y1="17" x2="44" y2="48" strokeWidth="1.8" />
      <polygon points="44,48 46,52 42,50" fill="#B48228" />

      {/* Crossbar divider arc */}
      <path d="M21 34 Q30 38 39 34" strokeWidth="1.2" strokeDasharray="2 2" />
      <circle cx="30" cy="36" r="2" fill="#B48228" />
    </g>
  </svg>
);

// Botanical Laurel Sprig for Science (IPA)
export const LeafScienceIcon: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <g stroke="#B48228" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      {/* Stem */}
      <path d="M15 50 Q30 35 45 12" strokeWidth="1.8" />
      {/* Leaf pairs */}
      <path d="M24 40 Q15 32 20 22 Q32 28 24 40 Z" fill="#DFBF73" fillOpacity="0.3" />
      <line x1="22" y1="36" x2="20" y2="26" strokeWidth="0.8" />

      <path d="M32 30 Q45 28 42 16 Q30 20 32 30 Z" fill="#DFBF73" fillOpacity="0.3" />
      <line x1="33" y1="28" x2="40" y2="20" strokeWidth="0.8" />

      <path d="M37 20 Q30 10 38 4 Q48 10 37 20 Z" fill="#DFBF73" fillOpacity="0.3" />
      <line x1="38" y1="18" x2="38" y2="8" strokeWidth="0.8" />
    </g>
  </svg>
);

// Open Book for Indonesian Language / Arts / General
export const BookSubjectIcon: React.FC<{ className?: string }> = ({ className = 'w-10 h-10' }) => (
  <svg viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
    <g stroke="#B48228" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M30 45 Q20 40 10 42 L10 18 Q20 16 30 20 Q40 16 50 18 L50 42 Q40 40 30 45 Z" fill="#DFBF73" fillOpacity="0.2" strokeWidth="1.6" />
      <line x1="30" y1="20" x2="30" y2="45" strokeWidth="1.8" />
      {/* Page lines */}
      <line x1="16" y1="25" x2="26" y2="27" strokeWidth="0.8" />
      <line x1="16" y1="31" x2="26" y2="33" strokeWidth="0.8" />
      <line x1="34" y1="27" x2="44" y2="25" strokeWidth="0.8" />
      <line x1="34" y1="33" x2="44" y2="31" strokeWidth="0.8" />
    </g>
  </svg>
);

// 6. Students Master Ledger (SIS M05)
export const StudentsLedgerHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradSIS" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradSIS)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Grand Master Registry Folio */}
      <polygon points="120,40 280,40 250,185 80,185" fill="#19183F" fillOpacity="0.85" strokeWidth="1.5" />
      <polygon points="280,40 410,50 380,185 250,185" fill="#19183F" fillOpacity="0.85" strokeWidth="1.5" />
      <line x1="250" y1="40" x2="250" y2="185" strokeWidth="2.5" />
      {/* Embossed Heading */}
      <rect x="135" y="55" width="100" height="14" fill="#B48228" fillOpacity="0.25" strokeWidth="1" />
      <text x="185" y="65" textAnchor="middle" fill="#DFBF73" fontSize="8" fontFamily="'Source Sans 3', serif" letterSpacing="1.5" fontWeight="bold" stroke="none">BUKU INDUK SISWA</text>
      {/* Student Registry Rows */}
      {Array.from({ length: 5 }).map((_, i) => (
        <g key={i}>
          <line x1="105" y1={85 + i * 18} x2="235" y2={85 + i * 18} strokeWidth="0.8" />
          <circle cx="118" cy={85 + i * 18} r="3" strokeWidth="0.8" />
          <line x1="130" y1={85 + i * 18} x2="225" y2={85 + i * 18} strokeDasharray="3 3" strokeWidth="0.6" />
          <line x1="265" y1={85 + i * 18} x2="390" y2={85 + i * 18} strokeWidth="0.8" />
          <rect x="270" y={80 + i * 18} width="22" height="10" rx="2" strokeWidth="0.7" fill="#B48228" fillOpacity="0.2" />
        </g>
      ))}
      {/* Student Profile Emblem on Right */}
      <circle cx="430" cy="115" r="38" strokeWidth="1.8" />
      <circle cx="430" cy="115" r="32" strokeWidth="0.8" strokeDasharray="3 2" />
      <circle cx="430" cy="102" r="12" strokeWidth="1.4" />
      <path d="M410 135 Q430 122 450 135" strokeWidth="1.4" />
      {/* Laurel Sprig */}
      <path d="M440 180 Q475 140 480 80" strokeWidth="1.2" />
      <path d="M465 145 Q485 135 480 120 Q465 130 465 145 Z" fill="#B48228" fillOpacity="0.3" />
      <path d="M472 115 Q492 105 488 90 Q472 100 472 115 Z" fill="#B48228" fillOpacity="0.3" />
    </g>
  </svg>
);

// 7. Grading & Digital Report Card (Rapor M08)
export const GradingReportHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradRep" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradRep)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="40" y1="195" x2="480" y2="195" strokeWidth="1.5" />
      {/* Official Certificate Scroll / Rapor Book */}
      <rect x="110" y="35" width="260" height="150" rx="4" fill="#19183F" fillOpacity="0.85" strokeWidth="1.8" />
      <rect x="118" y="43" width="244" height="134" rx="2" strokeWidth="0.8" strokeDasharray="4 2" />
      {/* Official Heading */}
      <text x="240" y="65" textAnchor="middle" fill="#DFBF73" fontSize="9" fontFamily="'Source Sans 3', serif" letterSpacing="2" fontWeight="bold" stroke="none">RAPOR DIGITAL KURIKULUM MERDEKA</text>
      <line x1="140" y1="72" x2="340" y2="72" strokeWidth="1" />
      {/* Grade Lines */}
      {Array.from({ length: 4 }).map((_, i) => (
        <g key={i}>
          <line x1="135" y1={92 + i * 16} x2="300" y2={92 + i * 16} strokeWidth="0.7" />
          <rect x="310" y={85 + i * 16} width="28" height="13" rx="2" fill="#B48228" fillOpacity="0.25" strokeWidth="0.9" />
          <text x="324" y={94 + i * 16} textAnchor="middle" fill="#DFBF73" fontSize="7" fontWeight="bold" stroke="none">A</text>
        </g>
      ))}
      {/* Official Wax Seal Stamp & Ribbon */}
      <circle cx="340" cy="155" r="16" fill="#19183F" strokeWidth="1.8" />
      <circle cx="340" cy="155" r="12" fill="#B48228" fillOpacity="0.3" strokeWidth="1" strokeDasharray="2 2" />
      <path d="M334 167 L330 185 L338 178 L346 185 L342 167" fill="#B48228" fillOpacity="0.5" strokeWidth="1" />
      {/* Fountain Pen & Laurel */}
      <g transform="rotate(-35 440 120)">
        <rect x="420" y="70" width="14" height="85" rx="3" fill="#19183F" strokeWidth="1.4" />
        <polygon points="421,155 433,155 427,175" fill="#DFBF73" strokeWidth="1.2" />
      </g>
      <path d="M440 180 Q475 130 460 70" strokeWidth="1.2" />
      <path d="M450 140 Q470 130 465 115 Q450 125 450 140 Z" fill="#B48228" fillOpacity="0.3" />
    </g>
  </svg>
);

// 8. Finance & SPP Treasury (Keuangan M11)
export const FinanceTreasuryHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradFin" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradFin)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Classical Open Financial Ledger */}
      <polygon points="100,50 240,50 220,185 70,185" fill="#19183F" fillOpacity="0.85" strokeWidth="1.5" />
      <polygon points="240,50 370,55 340,185 220,185" fill="#19183F" fillOpacity="0.85" strokeWidth="1.5" />
      <line x1="220" y1="50" x2="220" y2="185" strokeWidth="2.5" />
      {/* Ledger Header */}
      <text x="160" y="70" textAnchor="middle" fill="#DFBF73" fontSize="8" fontFamily="'Source Sans 3', serif" letterSpacing="1" fontWeight="bold" stroke="none">BUKU BESAR KAS &amp; SPP</text>
      <line x1="90" y1="78" x2="215" y2="78" strokeWidth="0.8" />
      {Array.from({ length: 4 }).map((_, i) => (
        <g key={i}>
          <line x1="90" y1={98 + i * 18} x2="215" y2={98 + i * 18} strokeWidth="0.6" strokeDasharray="3 3" />
          <line x1="235" y1={98 + i * 18} x2="350" y2={98 + i * 18} strokeWidth="0.6" strokeDasharray="3 3" />
        </g>
      ))}
      {/* Stack of Gold Currency Coins */}
      <g transform="translate(380, 110)">
        {Array.from({ length: 5 }).map((_, i) => (
          <g key={i} transform={`translate(0, ${-i * 12})`}>
            <ellipse cx="40" cy="50" rx="30" ry="10" fill="#19183F" strokeWidth="1.5" />
            <path d="M10 50 V56 Q40 66 70 56 V50" fill="#19183F" strokeWidth="1.5" />
            <ellipse cx="40" cy="50" rx="24" ry="7" strokeWidth="0.8" strokeDasharray="2 2" />
          </g>
        ))}
        {/* Indonesian Rupiah Emblem on Top Coin */}
        <text x="40" y="-3" textAnchor="middle" fill="#DFBF73" fontSize="10" fontFamily="'Source Sans 3', sans-serif" fontWeight="bold" stroke="none">Rp</text>
      </g>
      {/* Laurel Sprig */}
      <path d="M450 185 Q485 130 470 65" strokeWidth="1.2" />
      <path d="M460 145 Q480 135 475 120 Q460 130 460 145 Z" fill="#B48228" fillOpacity="0.3" />
    </g>
  </svg>
);

// 9. LMS Course & Knowledge (LMS M09)
export const LMSCourseHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradLMS" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradLMS)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Stack of Reference Books */}
      <path d="M110 185 L260 185 Q270 185 278 180 L278 150 Q270 155 260 155 L110 155 Z" fill="#19183F" strokeWidth="1.6" />
      <line x1="125" y1="155" x2="125" y2="185" strokeWidth="1.8" />
      <path d="M120 152 L265 152 Q275 152 282 147 L282 120 Q275 125 265 125 L120 125 Z" fill="#19183F" strokeWidth="1.6" />
      <line x1="135" y1="125" x2="135" y2="152" strokeWidth="1.8" />
      {/* Top Open Book */}
      <polygon points="130,120 200,90 270,120 200,105" fill="#19183F" strokeWidth="1.4" />
      {/* Classical Terrestrial Academic Globe */}
      <circle cx="360" cy="115" r="42" fill="#19183F" strokeWidth="1.8" />
      <ellipse cx="360" cy="115" rx="42" ry="16" strokeWidth="0.9" strokeDasharray="3 3" />
      <ellipse cx="360" cy="115" rx="18" ry="42" strokeWidth="0.9" />
      <line x1="360" y1="65" x2="360" y2="165" strokeWidth="1.5" />
      {/* Globe Stand */}
      <path d="M360 157 V185 M340 185 H380" strokeWidth="2" />
      {/* Quill in Inkpot */}
      <circle cx="440" cy="175" r="10" fill="#19183F" strokeWidth="1.2" />
      <line x1="440" y1="175" x2="465" y2="80" strokeWidth="1.5" />
      <path d="M465 80 Q485 95 460 115" fill="#B48228" fillOpacity="0.3" strokeWidth="1" />
    </g>
  </svg>
);

// 10. CBT Online Exam Simulator (CBT M10)
export const CBTExamHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradCBT" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradCBT)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Exam Computer Terminal */}
      <rect x="130" y="45" width="200" height="125" rx="6" fill="#19183F" strokeWidth="1.8" />
      <rect x="142" y="55" width="176" height="95" rx="3" fill="#B48228" fillOpacity="0.1" strokeWidth="0.8" />
      {/* Screen Question Layout */}
      <rect x="155" y="68" width="80" height="8" rx="2" fill="#B48228" fillOpacity="0.4" stroke="none" />
      <line x1="155" y1="88" x2="295" y2="88" strokeWidth="0.8" />
      <line x1="155" y1="100" x2="275" y2="100" strokeWidth="0.8" />
      {/* Radio Option Buttons on Screen */}
      <circle cx="162" cy="115" r="4" strokeWidth="1" />
      <circle cx="162" cy="115" r="2" fill="#DFBF73" />
      <circle cx="162" cy="128" r="4" strokeWidth="1" />
      {/* Terminal Stand */}
      <path d="M210 170 L215 185 H245 L250 170" fill="#19183F" strokeWidth="1.5" />
      {/* Server Token Lock & Timer */}
      <g transform="translate(370, 75)">
        <circle cx="45" cy="45" r="35" fill="#19183F" strokeWidth="1.8" />
        <circle cx="45" cy="45" r="30" strokeWidth="0.8" strokeDasharray="3 2" />
        {/* Clock Hands */}
        <line x1="45" y1="45" x2="45" y2="25" strokeWidth="1.8" />
        <line x1="45" y1="45" x2="62" y2="45" strokeWidth="1.5" />
        {/* Keyhole / Token badge */}
        <rect x="25" y="90" width="40" height="18" rx="4" fill="#B48228" fillOpacity="0.3" strokeWidth="1" />
        <text x="45" y="102" textAnchor="middle" fill="#DFBF73" fontSize="8" fontFamily="'Source Sans 3', monospace" fontWeight="bold" stroke="none">TOKEN</text>
      </g>
    </g>
  </svg>
);

// 11. PPDB Admission Gateway (PPDB M15)
export const PPDBAdmissionHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradPPDB" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradPPDB)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Classical Campus Gate Columns */}
      <line x1="160" y1="40" x2="160" y2="195" strokeWidth="2.5" />
      <line x1="170" y1="40" x2="170" y2="195" strokeWidth="1.2" />
      <line x1="330" y1="40" x2="330" y2="195" strokeWidth="1.2" />
      <line x1="340" y1="40" x2="340" y2="195" strokeWidth="2.5" />
      {/* Grand Archway Pediment */}
      <path d="M140 40 H360 V55 H140 Z" fill="#19183F" strokeWidth="1.5" />
      <text x="250" y="50" textAnchor="middle" fill="#DFBF73" fontSize="8" fontFamily="'Source Sans 3', serif" letterSpacing="2" fontWeight="bold" stroke="none">GERBANG ADMISI SISWA BARU</text>
      {/* Open Ornamental Gate Grilles */}
      <path d="M170 80 Q210 90 240 140 V195 H170 Z" fill="#19183F" fillOpacity="0.4" strokeWidth="1.2" />
      <path d="M330 80 Q290 90 260 140 V195 H330 Z" fill="#19183F" fillOpacity="0.4" strokeWidth="1.2" />
      {/* Admission Certificate Scroll */}
      <rect x="370" y="80" width="75" height="100" rx="3" fill="#19183F" strokeWidth="1.4" />
      <circle cx="407" cy="110" r="12" strokeWidth="1" />
      <line x1="385" y1="135" x2="430" y2="135" strokeWidth="0.8" />
      <line x1="385" y1="145" x2="425" y2="145" strokeWidth="0.8" />
      <circle cx="430" cy="165" r="8" fill="#B48228" strokeWidth="1" />
      <path d="M427 165 L429 167 L434 162" stroke="#FFFFFF" strokeWidth="1.5" />
    </g>
  </svg>
);

// 12. School Website Builder & CMS (Website M24)
export const WebsiteCMSHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradWeb" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradWeb)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Desktop Publishing Monitor */}
      <rect x="120" y="40" width="230" height="135" rx="5" fill="#19183F" strokeWidth="1.8" />
      <rect x="130" y="50" width="210" height="105" rx="2" fill="#B48228" fillOpacity="0.1" strokeWidth="0.8" />
      {/* Browser Bar */}
      <line x1="130" y1="65" x2="340" y2="65" strokeWidth="0.8" />
      <circle cx="140" cy="58" r="2.5" fill="#DFBF73" stroke="none" />
      <circle cx="148" cy="58" r="2.5" fill="#DFBF73" stroke="none" />
      <circle cx="156" cy="58" r="2.5" fill="#DFBF73" stroke="none" />
      {/* Website Article Preview inside Monitor */}
      <rect x="140" y="75" width="85" height="50" fill="#B48228" fillOpacity="0.25" strokeWidth="0.8" />
      <line x1="235" y1="80" x2="325" y2="80" strokeWidth="1.4" />
      <line x1="235" y1="92" x2="320" y2="92" strokeWidth="0.8" />
      <line x1="235" y1="102" x2="305" y2="102" strokeWidth="0.8" />
      {/* Stand */}
      <path d="M215 175 L220 190 H250 L255 175" fill="#19183F" strokeWidth="1.5" />
      {/* Global World Wide Web Sphere on Right */}
      <circle cx="410" cy="115" r="38" fill="#19183F" strokeWidth="1.6" />
      <ellipse cx="410" cy="115" rx="38" ry="14" strokeWidth="0.8" strokeDasharray="3 2" />
      <ellipse cx="410" cy="115" rx="16" ry="38" strokeWidth="0.8" />
    </g>
  </svg>
);

// 13. 50 Modules Architecture & Master Scope (Modules M01-M50)
export const ModulesArchitectureHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradMod" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradMod)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Blueprint Grid Structure */}
      <rect x="110" y="45" width="220" height="135" rx="4" fill="#19183F" fillOpacity="0.85" strokeWidth="1.8" />
      {/* 50 Modules Matrix Grid Lines */}
      {Array.from({ length: 5 }).map((_, i) => (
        <line key={i} x1="110" y1={72 + i * 24} x2="330" y2={72 + i * 24} strokeWidth="0.7" strokeDasharray="3 3" />
      ))}
      {Array.from({ length: 7 }).map((_, i) => (
        <line key={i} x1={140 + i * 27} y1="45" x2={140 + i * 27} y2="180" strokeWidth="0.7" strokeDasharray="3 3" />
      ))}
      {/* Corner Drafting Compass & Ruler */}
      <polygon points="350,185 460,185 450,170 340,170" fill="#19183F" strokeWidth="1.2" />
      {/* Master Scope Seal */}
      <circle cx="400" cy="100" r="34" fill="#19183F" strokeWidth="1.8" />
      <circle cx="400" cy="100" r="28" strokeWidth="0.8" strokeDasharray="3 2" />
      <text x="400" y="98" textAnchor="middle" fill="#DFBF73" fontSize="12" fontFamily="'DM Serif Text', serif" fontWeight="bold" stroke="none">50</text>
      <text x="400" y="112" textAnchor="middle" fill="#DFBF73" fontSize="6.5" fontFamily="'Source Sans 3', sans-serif" letterSpacing="1" fontWeight="bold" stroke="none">MODUL</text>
    </g>
  </svg>
);

// 14. Audit Security & Penetration Testing (Audit UU PDP)
export const SecurityShieldHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradSec" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradSec)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Classical Fortress Shield */}
      <path d="M230 45 L330 45 Q330 120 230 165 Q130 120 130 45 Z" fill="#19183F" fillOpacity="0.85" strokeWidth="2" />
      <path d="M230 55 L315 55 Q315 115 230 152 Q145 115 145 55 Z" strokeWidth="0.9" strokeDasharray="3 2" />
      {/* Security Checkmark & Key */}
      <circle cx="230" cy="95" r="22" strokeWidth="1.5" fill="#B48228" fillOpacity="0.2" />
      <path d="M220 95 L227 102 L242 87" strokeWidth="2.5" />
      <text x="230" y="132" textAnchor="middle" fill="#DFBF73" fontSize="8" fontFamily="'Source Sans 3', sans-serif" letterSpacing="1.5" fontWeight="bold" stroke="none">UU PDP 27/2022</text>
      {/* Scales of Justice & Security Keys on Right */}
      <g transform="translate(370, 70)">
        <line x1="45" y1="20" x2="45" y2="110" strokeWidth="2" />
        <line x1="15" y1="35" x2="75" y2="35" strokeWidth="1.8" />
        <path d="M15 35 L5 70 H25 Z" fill="#19183F" strokeWidth="1" />
        <path d="M75 35 L65 70 H85 Z" fill="#19183F" strokeWidth="1" />
        <line x1="25" y1="110" x2="65" y2="110" strokeWidth="2" />
      </g>
    </g>
  </svg>
);

// 15. Canteen POS & Digital Smart Card Wallet (Kantin & Dompet M12/M13)
export const CanteenWalletHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradCant" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradCant)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Smart Card RFID/NFC */}
      <rect x="90" y="60" width="160" height="100" rx="8" fill="#19183F" fillOpacity="0.85" strokeWidth="1.8" />
      <rect x="110" y="80" width="30" height="24" rx="3" fill="#B48228" fillOpacity="0.25" strokeWidth="1" />
      <path d="M125 80 V104 M110 92 H140" strokeWidth="0.8" />
      {/* RFID Waves */}
      <path d="M210 75 A15 15 0 0 1 210 95" strokeWidth="1.2" />
      <path d="M218 70 A25 25 0 0 1 218 100" strokeWidth="1.2" />
      <text x="110" y="140" fill="#DFBF73" fontSize="9" fontFamily="'Source Sans 3', monospace" letterSpacing="1.5" stroke="none">EDUMORA CARD</text>
      {/* Canteen POS Terminal Register on Right */}
      <rect x="290" y="70" width="140" height="105" rx="6" fill="#19183F" strokeWidth="1.8" />
      <rect x="305" y="82" width="110" height="40" rx="3" fill="#B48228" fillOpacity="0.15" strokeWidth="1" />
      <text x="360" y="106" textAnchor="middle" fill="#DFBF73" fontSize="11" fontFamily="'DM Serif Text', serif" stroke="none">POS KANTIN</text>
      {/* Keypad */}
      <circle cx="325" cy="140" r="4" fill="#DFBF73" stroke="none" />
      <circle cx="345" cy="140" r="4" fill="#DFBF73" stroke="none" />
      <circle cx="365" cy="140" r="4" fill="#DFBF73" stroke="none" />
      <circle cx="385" cy="140" r="4" fill="#DFBF73" stroke="none" />
      <circle cx="405" cy="140" r="4" fill="#DFBF73" stroke="none" />
      {/* Receipt output */}
      <path d="M340 70 V50 H380 V70" strokeWidth="1" />
      <line x1="348" y1="58" x2="372" y2="58" strokeWidth="0.8" />
    </g>
  </svg>
);

// 16. HR & Staff Payroll Ledger (SDM & Payroll M16)
export const HRPayrollHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradHR" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradHR)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Payroll Slip Sheet */}
      <rect x="130" y="45" width="170" height="135" rx="4" fill="#19183F" fillOpacity="0.85" strokeWidth="1.8" />
      <line x1="150" y1="70" x2="280" y2="70" strokeWidth="1.4" />
      <line x1="150" y1="88" x2="270" y2="88" strokeWidth="0.8" strokeDasharray="4 2" />
      <line x1="150" y1="106" x2="270" y2="106" strokeWidth="0.8" strokeDasharray="4 2" />
      <line x1="150" y1="124" x2="270" y2="124" strokeWidth="0.8" strokeDasharray="4 2" />
      <line x1="150" y1="145" x2="280" y2="145" strokeWidth="1.5" />
      <text x="215" y="63" textAnchor="middle" fill="#DFBF73" fontSize="8" fontFamily="'Source Sans 3', sans-serif" letterSpacing="1" fontWeight="bold" stroke="none">SLIP GAJI NETTO</text>
      {/* Quill Pen & Staff Profile Medallion */}
      <circle cx="380" cy="100" r="38" fill="#19183F" strokeWidth="1.8" />
      <circle cx="380" cy="90" r="14" strokeWidth="1.2" />
      <path d="M356 126 C356 114 366 108 380 108 C394 108 404 114 404 126" strokeWidth="1.2" />
      {/* Inkpot & Feather Quill */}
      <path d="M430 185 L445 160 L455 185 Z" fill="#19183F" strokeWidth="1.2" />
      <path d="M445 160 C465 110 475 70 480 40 C460 55 450 90 445 160 Z" fill="#DFBF73" fillOpacity="0.3" strokeWidth="1.2" />
    </g>
  </svg>
);

// 17. Library Catalog & Asset Register (Pustaka & Aset M17/M18)
export const LibraryAssetsHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradLib" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradLib)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Bookcase / Library Shelves */}
      <rect x="90" y="50" width="200" height="135" rx="3" fill="#19183F" fillOpacity="0.8" strokeWidth="1.8" />
      <line x1="90" y1="115" x2="290" y2="115" strokeWidth="1.5" />
      {/* Row 1 Books */}
      <rect x="105" y="60" width="16" height="55" fill="#B48228" fillOpacity="0.25" strokeWidth="1" />
      <rect x="123" y="65" width="18" height="50" strokeWidth="1" />
      <rect x="143" y="58" width="14" height="57" strokeWidth="1" />
      <rect x="159" y="63" width="20" height="52" fill="#B48228" fillOpacity="0.25" strokeWidth="1" />
      <path d="M182 70 L200 65 L215 115 L197 115 Z" strokeWidth="1" />
      {/* Row 2 Books */}
      <rect x="105" y="125" width="22" height="60" strokeWidth="1" />
      <rect x="129" y="130" width="16" height="55" fill="#B48228" fillOpacity="0.25" strokeWidth="1" />
      <rect x="147" y="125" width="20" height="60" strokeWidth="1" />
      <rect x="169" y="128" width="18" height="57" strokeWidth="1" />
      <rect x="189" y="125" width="24" height="60" fill="#B48228" fillOpacity="0.25" strokeWidth="1" />
      {/* Open Illuminated Book on Right */}
      <path d="M340 160 C370 145 400 155 420 165 C440 155 470 145 500 160 V95 C470 80 440 90 420 100 C400 90 370 80 340 95 Z" fill="#19183F" strokeWidth="1.6" />
      <line x1="420" y1="100" x2="420" y2="165" strokeWidth="1.8" />
      {/* QR/Barcode ISBN on Asset */}
      <rect x="370" y="170" width="100" height="25" rx="3" fill="#19183F" strokeWidth="1" />
      <line x1="380" y1="175" x2="380" y2="190" strokeWidth="2" />
      <line x1="386" y1="175" x2="386" y2="190" strokeWidth="1" />
      <line x1="392" y1="175" x2="392" y2="190" strokeWidth="2" />
      <line x1="398" y1="175" x2="398" y2="190" strokeWidth="1" />
      <line x1="404" y1="175" x2="404" y2="190" strokeWidth="3" />
      <line x1="412" y1="175" x2="412" y2="190" strokeWidth="1" />
      <text x="440" y="186" fill="#DFBF73" fontSize="8" fontFamily="'Source Sans 3', monospace" stroke="none">ASET 2026</text>
    </g>
  </svg>
);

// 18. Counseling, Clinic & Student Safety (BK & UKS M20/M21)
export const CounselingSafetyHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradSafe" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradSafe)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Listening Tree & Heart Shield */}
      <path d="M170 50 C210 20 260 50 260 90 C260 135 170 170 170 170 C170 170 80 135 80 90 C80 50 130 20 170 50 Z" fill="#19183F" fillOpacity="0.85" strokeWidth="1.8" />
      {/* Medical Cross in Center */}
      <path d="M162 75 H178 V90 H193 V106 H178 V121 H162 V106 H147 V90 H162 Z" fill="#B48228" fillOpacity="0.35" strokeWidth="1.2" />
      {/* Counseling Confidentiality Ribbon */}
      <rect x="310" y="65" width="165" height="105" rx="5" fill="#19183F" strokeWidth="1.8" />
      <path d="M340 100 A20 20 0 0 1 380 100" strokeWidth="1.5" />
      <circle cx="360" cy="120" r="10" strokeWidth="1.2" />
      <line x1="330" y1="140" x2="455" y2="140" strokeWidth="1" strokeDasharray="3 2" />
      <text x="392" y="90" textAnchor="middle" fill="#DFBF73" fontSize="8.5" fontFamily="'Source Sans 3', sans-serif" letterSpacing="1.5" fontWeight="bold" stroke="none">KERAHASIAAN UU PDP</text>
      <text x="392" y="155" textAnchor="middle" fill="#DFBF73" fontSize="7.5" fontFamily="'Source Sans 3', sans-serif" stroke="none">Konseling &amp; Penanganan Terpadu</text>
    </g>
  </svg>
);

// 19. Facilities & RAPBS Budget (Fasilitas & Anggaran M22/M23)
export const FacilitiesBudgetHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradFac" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradFac)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Neoclassical Campus Hall Facility */}
      <polygon points="120,80 260,80 190,45" fill="#19183F" strokeWidth="1.6" />
      <rect x="130" y="80" width="120" height="95" fill="#19183F" fillOpacity="0.8" strokeWidth="1.6" />
      <line x1="145" y1="80" x2="145" y2="175" strokeWidth="2" />
      <line x1="175" y1="80" x2="175" y2="175" strokeWidth="2" />
      <line x1="205" y1="80" x2="205" y2="175" strokeWidth="2" />
      <line x1="235" y1="80" x2="235" y2="175" strokeWidth="2" />
      <path d="M180 140 H200 V175 H180 Z" fill="#B48228" fillOpacity="0.25" strokeWidth="1.2" />
      {/* Budget Allocation Ledger on Right */}
      <rect x="310" y="55" width="160" height="120" rx="4" fill="#19183F" strokeWidth="1.8" />
      <line x1="325" y1="80" x2="455" y2="80" strokeWidth="1.4" />
      <text x="390" y="73" textAnchor="middle" fill="#DFBF73" fontSize="8" fontFamily="'Source Sans 3', sans-serif" letterSpacing="1" fontWeight="bold" stroke="none">RENCANA RAPBS 2026</text>
      {/* Bar charts for budget */}
      <rect x="335" y="125" width="16" height="40" fill="#B48228" fillOpacity="0.3" strokeWidth="1" />
      <rect x="365" y="105" width="16" height="60" fill="#B48228" fillOpacity="0.5" strokeWidth="1" />
      <rect x="395" y="95" width="16" height="70" fill="#B48228" strokeWidth="1" />
      <rect x="425" y="115" width="16" height="50" fill="#DFBF73" strokeWidth="1" />
    </g>
  </svg>
);

// 20. Student & Parent Merdeka Portal (Portals Siswa, Wali & AI Advisor)
export const StudentParentPortalHeroEngraving: React.FC<{ className?: string }> = ({ className = 'w-full h-full' }) => (
  <svg viewBox="0 0 520 220" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <defs>
      <linearGradient id="goldGradPort" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#DFBF73" />
        <stop offset="50%" stopColor="#B48228" />
        <stop offset="100%" stopColor="#EAD397" />
      </linearGradient>
    </defs>
    <g stroke="url(#goldGradPort)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="30" y1="195" x2="490" y2="195" strokeWidth="1.5" />
      {/* Classical Open Book with AI Spark */}
      <path d="M120 160 C150 145 180 155 200 165 C220 155 250 145 280 160 V95 C250 80 220 90 200 100 C180 90 150 80 120 95 Z" fill="#19183F" fillOpacity="0.85" strokeWidth="1.8" />
      <line x1="200" y1="100" x2="200" y2="165" strokeWidth="1.8" />
      {/* Graduation Cap */}
      <polygon points="200,45 250,65 200,85 150,65" fill="#19183F" strokeWidth="1.5" />
      <path d="M165 72 V92 C165 102 200 110 200 110 C200 110 235 102 235 92 V72" fill="#B48228" fillOpacity="0.25" strokeWidth="1.2" />
      {/* AI Pedagogical Sparkle Medallion */}
      <circle cx="380" cy="105" r="38" fill="#19183F" strokeWidth="1.8" />
      <polygon points="380,80 386,98 404,105 386,112 380,130 374,112 356,105 374,98" fill="#DFBF73" stroke="none" />
      <circle cx="345" cy="85" r="3" fill="#B48228" stroke="none" />
      <circle cx="415" cy="130" r="2.5" fill="#B48228" stroke="none" />
      <text x="380" y="165" textAnchor="middle" fill="#DFBF73" fontSize="8" fontFamily="'Source Sans 3', sans-serif" letterSpacing="1" fontWeight="bold" stroke="none">PEDAGOGIK AI MERDEKA</text>
    </g>
  </svg>
);



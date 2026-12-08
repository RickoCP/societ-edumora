import React, { useState } from 'react';
import {
  BookOpen,
  Sparkles,
  Send,
  Search,
  Check,
  FileText,
  Utensils,
} from 'lucide-react';

/* =========================================================================
   CHEERFUL VECTOR ILLUSTRATIONS & ICONS (MATCHING EDUMORA VISUAL SPEC)
   ========================================================================= */

// 1. Math 3D Geometric shapes
export function MathShapesIllustration({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Cube / Prism / Cone in playful pastel colors */}
      <polygon points="12,38 28,30 44,38 28,46" fill="#FBBF24" />
      <polygon points="12,38 28,46 28,58 12,50" fill="#F59E0B" />
      <polygon points="28,46 44,38 44,50 28,58" fill="#D97706" />
      {/* Cone */}
      <path d="M48,16 L38,44 L58,44 Z" fill="#10B981" />
      <ellipse cx="48" cy="44" rx="10" ry="3" fill="#059669" />
      {/* Sphere */}
      <circle cx="24" cy="22" r="12" fill="#3B82F6" />
      <ellipse cx="21" cy="18" rx="4" ry="2" fill="#93C5FD" opacity="0.8" />
    </svg>
  );
}

// 2. Science Microscope & Leaf
export function ScienceIllustration({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="32" cy="56" rx="20" ry="4" fill="#CBD5E1" />
      <rect x="22" y="48" width="20" height="6" rx="3" fill="#334155" />
      <path d="M38,48 C38,36 32,32 32,24" stroke="#3B82F6" strokeWidth="5" strokeLinecap="round" />
      <circle cx="32" cy="22" r="7" fill="#60A5FA" />
      <rect x="20" y="16" width="20" height="6" rx="2" transform="rotate(-30 30 19)" fill="#2563EB" />
      <path d="M40,34 C44,30 54,30 52,42 C44,44 40,38 40,34 Z" fill="#10B981" />
      <path d="M40,42 L48,34" stroke="#047857" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

// 3. Books stack
export function BooksStackIllustration({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Book 1 (bottom) */}
      <rect x="10" y="44" width="44" height="10" rx="3" fill="#3B82F6" />
      <rect x="14" y="46" width="38" height="6" fill="#EFF6FF" />
      {/* Book 2 (middle) */}
      <rect x="12" y="32" width="42" height="10" rx="3" fill="#F59E0B" />
      <rect x="16" y="34" width="36" height="6" fill="#FFFBEB" />
      {/* Book 3 (top) */}
      <rect x="14" y="20" width="38" height="10" rx="3" fill="#10B981" />
      <rect x="18" y="22" width="32" height="6" fill="#ECFDF5" />
    </svg>
  );
}

// 4. Break / Juice & Apple
export function BreakFoodIllustration({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      {/* Juice box */}
      <rect x="12" y="24" width="22" height="32" rx="4" fill="#FBBF24" />
      <polygon points="12,24 22,16 34,24" fill="#F59E0B" />
      {/* Straw */}
      <path d="M22,16 L22,8 L26,6" stroke="#EF4444" strokeWidth="3" strokeLinecap="round" />
      <circle cx="23" cy="40" r="4" fill="#FEF3C7" />
      {/* Apple */}
      <circle cx="44" cy="42" r="13" fill="#EF4444" />
      <path d="M44,29 C44,26 47,24 49,23" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M47,25 C52,24 53,28 50,30 Z" fill="#10B981" />
    </svg>
  );
}

// 5. Globe
export function GlobeIllustration({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="32" cy="56" rx="14" ry="4" fill="#CBD5E1" />
      <path d="M32,54 L32,48" stroke="#64748B" strokeWidth="4" />
      <path d="M20,48 C20,32 44,32 44,48" stroke="#64748B" strokeWidth="3" fill="none" />
      <circle cx="32" cy="28" r="18" fill="#38BDF8" />
      <path d="M24,20 C28,18 36,20 38,26 C36,32 30,34 26,30 Z" fill="#4ADE80" />
      <path d="M34,36 C38,38 42,34 44,38 C40,42 34,42 34,36 Z" fill="#4ADE80" />
      <path d="M18,30 C20,28 22,32 20,34 Z" fill="#4ADE80" />
    </svg>
  );
}

// 6. Art Palette
export function ArtPaletteIllustration({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M12,32 C12,18 26,12 38,14 C50,16 54,26 50,38 C46,48 38,52 30,50 C24,48 24,42 18,42 C14,42 12,36 12,32 Z" fill="#FDE68A" stroke="#D97706" strokeWidth="2" />
      <circle cx="36" cy="40" r="4" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
      <circle cx="24" cy="22" r="3.5" fill="#EF4444" />
      <circle cx="34" cy="20" r="3.5" fill="#3B82F6" />
      <circle cx="44" cy="24" r="3.5" fill="#10B981" />
      <circle cx="46" cy="32" r="3.5" fill="#F59E0B" />
      {/* Brush */}
      <rect x="14" y="44" width="28" height="4" rx="2" transform="rotate(-40 28 46)" fill="#78350F" />
      <path d="M42,28 C45,26 48,27 49,30 C47,32 44,31 42,28 Z" fill="#475569" />
    </svg>
  );
}

// 7. Sport Sneaker
export function SportSneakerIllustration({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M10,46 C10,36 18,30 24,28 L34,34 L48,36 C54,36 56,42 54,48 L10,48 Z" fill="#F97316" />
      <path d="M10,48 L54,48 C54,52 50,54 44,54 L14,54 C10,54 10,50 10,48 Z" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
      <path d="M22,34 L28,34" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M26,38 L32,38" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M30,42 L36,42" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M18,32 C24,34 32,42 36,44" stroke="#FED7AA" strokeWidth="2" fill="none" />
    </svg>
  );
}

/* =========================================================================
   CANTEEN FOOD VECTOR ILLUSTRATIONS (MATCHING EXACT 8 ITEMS IN MOCKUP)
   ========================================================================= */

export function FoodIllustration({ type, className = "w-20 h-20" }: { type: string; className?: string }) {
  switch (type) {
    case 'nasi_ayam':
      return (
        <svg className={className} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Plate */}
          <ellipse cx="40" cy="56" rx="34" ry="14" fill="#3B82F6" />
          <ellipse cx="40" cy="53" rx="30" ry="11" fill="#FFFFFF" />
          {/* Rice dome */}
          <ellipse cx="30" cy="46" rx="16" ry="10" fill="#F8FAFC" />
          <path d="M14,46 C14,34 46,34 46,46 Z" fill="#FFFFFF" />
          <circle cx="30" cy="38" r="2" fill="#10B981" />
          {/* Crispy Chicken */}
          <path d="M42,42 C44,32 58,34 60,42 C62,48 50,52 42,48 Z" fill="#F59E0B" />
          <path d="M44,40 C47,34 56,36 58,41 C52,43 47,42 44,40 Z" fill="#D97706" />
          <circle cx="50" cy="44" r="1.5" fill="#B45309" />
          {/* Cucumber slices */}
          <ellipse cx="20" cy="50" rx="4" ry="6" transform="rotate(30 20 50)" fill="#4ADE80" />
          <ellipse cx="25" cy="52" rx="4" ry="6" transform="rotate(30 25 52)" fill="#22C55E" />
        </svg>
      );
    case 'roti_keju':
      return (
        <svg className={className} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="40" cy="58" rx="28" ry="10" fill="#E2E8F0" />
          {/* Toast / Bread */}
          <rect x="20" y="32" width="40" height="24" rx="6" fill="#FDE68A" />
          <polygon points="20,32 40,22 60,32" fill="#FCD34D" />
          {/* Cheese melt drizzle */}
          <path d="M24,36 Q32,46 36,36 Q42,48 46,36 Q52,46 56,36" stroke="#F59E0B" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M26,42 Q32,49 40,44 Q48,50 54,42" stroke="#D97706" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'susu':
      return (
        <svg className={className} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Milk carton with cute cow spots */}
          <rect x="22" y="30" width="26" height="34" rx="4" fill="#67E8F9" />
          <polygon points="22,30 35,20 48,30" fill="#38BDF8" />
          <polygon points="28,20 35,14 42,20" fill="#0284C7" />
          <rect x="26" y="40" width="18" height="16" rx="3" fill="#FFFFFF" />
          {/* Cow cute face */}
          <ellipse cx="35" cy="48" rx="6" ry="4" fill="#FBCFE8" />
          <circle cx="32" cy="44" r="1.5" fill="#1E293B" />
          <circle cx="38" cy="44" r="1.5" fill="#1E293B" />
          {/* Glass of milk */}
          <path d="M52,38 L54,58 C54,61 64,61 64,58 L66,38 Z" fill="#E0F2FE" />
          <path d="M53,44 L54,56 C54,58 64,58 64,56 L65,44 Z" fill="#FFFFFF" />
        </svg>
      );
    case 'teh_manis':
      return (
        <svg className={className} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="40" cy="62" rx="20" ry="6" fill="#CBD5E1" />
          {/* Tall Glass */}
          <path d="M26,22 L30,58 C30,62 50,62 50,58 L54,22 Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" opacity="0.6" />
          {/* Iced Tea inside */}
          <path d="M28,28 L31,56 C31,60 49,60 49,56 L52,28 Z" fill="#EA580C" />
          {/* Ice cubes */}
          <rect x="33" y="32" width="7" height="7" rx="1.5" fill="#FED7AA" opacity="0.8" />
          <rect x="40" y="38" width="7" height="7" rx="1.5" fill="#FED7AA" opacity="0.8" />
          <rect x="34" y="44" width="7" height="7" rx="1.5" fill="#FED7AA" opacity="0.8" />
          {/* Straw */}
          <line x1="42" y1="12" x2="36" y2="52" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'mie_goreng':
      return (
        <svg className={className} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="40" cy="56" rx="32" ry="12" fill="#E2E8F0" />
          <ellipse cx="40" cy="53" rx="28" ry="10" fill="#FFFFFF" />
          {/* Noodles heap */}
          <path d="M20,48 Q28,34 40,46 Q52,36 60,48 Z" fill="#FBBF24" />
          <path d="M22,46 Q34,36 46,44 Q56,38 58,46" stroke="#D97706" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M26,48 Q38,40 50,46" stroke="#D97706" strokeWidth="3" strokeLinecap="round" fill="none" />
          {/* Fried Egg (Telur mata sapi) */}
          <ellipse cx="48" cy="42" rx="10" ry="7" fill="#FFFFFF" />
          <circle cx="48" cy="42" r="4.5" fill="#F59E0B" />
          {/* Veggie & Chili */}
          <path d="M24,42 Q28,38 32,40" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />
          <circle cx="38" cy="38" r="2" fill="#EF4444" />
        </svg>
      );
    case 'bakso':
      return (
        <svg className={className} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          {/* Bowl */}
          <ellipse cx="40" cy="60" rx="26" ry="8" fill="#CBD5E1" />
          <path d="M18,36 C18,56 62,56 62,36 Z" fill="#67E8F9" />
          <ellipse cx="40" cy="36" rx="22" ry="8" fill="#CFFAFE" />
          {/* Broth */}
          <ellipse cx="40" cy="37" rx="20" ry="7" fill="#FDE68A" />
          {/* Meatballs */}
          <circle cx="32" cy="36" r="6" fill="#78716C" />
          <circle cx="44" cy="34" r="7" fill="#57534E" />
          <circle cx="38" cy="41" r="5.5" fill="#78716C" />
          {/* Celery greens */}
          <circle cx="48" cy="39" r="1.5" fill="#10B981" />
          <circle cx="30" cy="42" r="1.5" fill="#10B981" />
        </svg>
      );
    case 'pisang_goreng':
      return (
        <svg className={className} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="40" cy="58" rx="28" ry="10" fill="#E2E8F0" />
          <ellipse cx="40" cy="56" rx="25" ry="8" fill="#FFFFFF" />
          {/* Fried banana fritters */}
          <ellipse cx="32" cy="46" rx="14" ry="7" transform="rotate(-15 32 46)" fill="#F59E0B" />
          <ellipse cx="46" cy="46" rx="14" ry="7" transform="rotate(15 46 46)" fill="#FBBF24" />
          <ellipse cx="38" cy="40" rx="12" ry="6" fill="#FCD34D" />
          {/* Crispy crumbs */}
          <circle cx="28" cy="42" r="1" fill="#B45309" />
          <circle cx="48" cy="40" r="1" fill="#B45309" />
          <circle cx="40" cy="36" r="1" fill="#B45309" />
        </svg>
      );
    case 'puding_cokelat':
      return (
        <svg className={className} viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
          <ellipse cx="40" cy="62" rx="26" ry="8" fill="#E2E8F0" />
          <ellipse cx="40" cy="60" rx="22" ry="6" fill="#FFFFFF" />
          {/* Pudding shape */}
          <path d="M26,54 L32,32 L48,32 L54,54 Z" fill="#78350F" />
          <ellipse cx="40" cy="32" rx="8" ry="3" fill="#92400E" />
          {/* Vanilla sauce drizzle */}
          <path d="M34,34 Q38,44 40,36 Q42,46 46,35" stroke="#FEF3C7" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          {/* Cherry on top */}
          <circle cx="40" cy="28" r="4.5" fill="#EF4444" />
          <path d="M40,24 Q44,18 46,16" stroke="#047857" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );
    default:
      return <Utensils className={className} />;
  }
}

/* =========================================================================
   LIBRARY BOOK COVERS (MATCHING 8 BOOKS IN MOCKUP)
   ========================================================================= */

export function BookCoverIllustration({ bookId, className = "w-16 h-20" }: { bookId: string; className?: string }) {
  switch (bookId) {
    case 'kebun':
      return (
        <div className={`${className} rounded-lg overflow-hidden bg-gradient-to-b from-emerald-400 to-green-600 p-1.5 flex flex-col justify-between text-white relative shadow-sm border border-emerald-300`}>
          <div className="text-[9px] font-bold leading-tight font-serif">Petualangan di Kebun</div>
          <div className="self-center">
            <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none">
              <circle cx="20" cy="18" r="7" fill="#FDE047" />
              <path d="M12,32 C12,24 28,24 28,32 Z" fill="#F97316" />
              <circle cx="28" cy="28" r="3" fill="#EF4444" />
            </svg>
          </div>
          <div className="text-[7px] text-emerald-100 truncate">Rina Kusuma</div>
        </div>
      );
    case 'langit':
      return (
        <div className={`${className} rounded-lg overflow-hidden bg-gradient-to-b from-indigo-900 to-blue-700 p-1.5 flex flex-col justify-between text-white relative shadow-sm border border-indigo-400`}>
          <div className="text-[9px] font-bold leading-tight font-serif text-yellow-300">Langit Malam</div>
          <div className="self-center">
            <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none">
              <circle cx="26" cy="14" r="6" fill="#FDE047" />
              <circle cx="14" cy="12" r="1.5" fill="#FFFFFF" />
              <circle cx="20" cy="22" r="1" fill="#FFFFFF" />
              <path d="M14,32 L22,24 L26,27" stroke="#60A5FA" strokeWidth="2.5" strokeLinecap="round" />
            </svg>
          </div>
          <div className="text-[7px] text-blue-200 truncate">Budi Santoso</div>
        </div>
      );
    case 'nusantara':
      return (
        <div className={`${className} rounded-lg overflow-hidden bg-gradient-to-b from-amber-500 to-orange-700 p-1.5 flex flex-col justify-between text-white relative shadow-sm border border-amber-300`}>
          <div className="text-[9px] font-bold leading-tight font-serif">Cerita Nusantara</div>
          <div className="self-center">
            <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none">
              <polygon points="20,10 8,24 32,24" fill="#FEF08A" />
              <rect x="12" y="24" width="16" height="10" fill="#78350F" />
              <circle cx="20" cy="28" r="2" fill="#FEF08A" />
            </svg>
          </div>
          <div className="text-[7px] text-amber-100 truncate">Sari Wijaya</div>
        </div>
      );
    case 'hewan':
      return (
        <div className={`${className} rounded-lg overflow-hidden bg-gradient-to-b from-sky-400 to-blue-600 p-1.5 flex flex-col justify-between text-white relative shadow-sm border border-sky-300`}>
          <div className="text-[9px] font-bold leading-tight font-serif">Hewan di Sekitar Kita</div>
          <div className="self-center">
            <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none">
              {/* Cute elephant / cat face */}
              <circle cx="20" cy="22" r="9" fill="#E2E8F0" />
              <circle cx="16" cy="20" r="1.5" fill="#1E293B" />
              <circle cx="24" cy="20" r="1.5" fill="#1E293B" />
              <ellipse cx="20" cy="24" rx="2" ry="1.5" fill="#CBD5E1" />
              <polygon points="12,14 16,20 12,22" fill="#F1F5F9" />
              <polygon points="28,14 24,20 28,22" fill="#F1F5F9" />
            </svg>
          </div>
          <div className="text-[7px] text-sky-100 truncate">Andi Pratama</div>
        </div>
      );
    case 'tumbuhan':
      return (
        <div className={`${className} rounded-lg overflow-hidden bg-gradient-to-b from-lime-500 to-green-700 p-1.5 flex flex-col justify-between text-white relative shadow-sm border border-lime-300`}>
          <div className="text-[9px] font-bold leading-tight font-serif">Tumbuhan Berguna</div>
          <div className="self-center">
            <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none">
              <circle cx="20" cy="20" r="5" fill="#F59E0B" />
              <circle cx="20" cy="12" r="3" fill="#FDE047" />
              <circle cx="20" cy="28" r="3" fill="#FDE047" />
              <circle cx="12" cy="20" r="3" fill="#FDE047" />
              <circle cx="28" cy="20" r="3" fill="#FDE047" />
            </svg>
          </div>
          <div className="text-[7px] text-lime-100 truncate">Lestari Anggraini</div>
        </div>
      );
    case 'pahlawan':
      return (
        <div className={`${className} rounded-lg overflow-hidden bg-gradient-to-b from-rose-500 to-red-700 p-1.5 flex flex-col justify-between text-white relative shadow-sm border border-rose-300`}>
          <div className="text-[9px] font-bold leading-tight font-serif">Pahlawan Indonesia</div>
          <div className="self-center">
            <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none">
              {/* Flag merah putih */}
              <rect x="10" y="14" width="20" height="7" fill="#EF4444" />
              <rect x="10" y="21" width="20" height="7" fill="#FFFFFF" />
              <line x1="10" y1="12" x2="10" y2="34" stroke="#475569" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </div>
          <div className="text-[7px] text-rose-100 truncate">Dedi Rahman</div>
        </div>
      );
    case 'matematika':
      return (
        <div className={`${className} rounded-lg overflow-hidden bg-gradient-to-b from-yellow-400 to-amber-600 p-1.5 flex flex-col justify-between text-stone-900 relative shadow-sm border border-yellow-300`}>
          <div className="text-[9px] font-bold leading-tight font-serif">Matematika Seru</div>
          <div className="self-center">
            <div className="text-xl font-black text-rose-600 tracking-tighter">1 2 3</div>
          </div>
          <div className="text-[7px] text-stone-700 truncate font-semibold">Nadia Fitri</div>
        </div>
      );
    case 'bumi':
      return (
        <div className={`${className} rounded-lg overflow-hidden bg-gradient-to-b from-teal-400 to-emerald-700 p-1.5 flex flex-col justify-between text-white relative shadow-sm border border-teal-300`}>
          <div className="text-[9px] font-bold leading-tight font-serif">Menjaga Bumi Kita</div>
          <div className="self-center">
            <svg viewBox="0 0 40 40" className="w-9 h-9" fill="none">
              <circle cx="20" cy="20" r="10" fill="#38BDF8" />
              <path d="M15,16 Q18,14 20,18 Q19,23 15,22 Z" fill="#22C55E" />
              <path d="M22,22 Q26,20 27,24 Q23,26 22,22 Z" fill="#22C55E" />
            </svg>
          </div>
          <div className="text-[7px] text-teal-100 truncate">Hadi Saputra</div>
        </div>
      );
    default:
      return <BookOpen className={className} />;
  }
}

/* =========================================================================
   STUDENT TEMAN BELAJAR VIEW (SIMULASI LATIHAN DEMO - M21/M22/M29)
   ========================================================================= */

interface StudentTemanBelajarProps {
  studentName?: string;
  studentMeta?: string;
  onNavigateTab?: (tabId: any) => void;
  notify?: (msg: string, type?: "success" | "error") => void;
}

const TOPIC_SEEDS: Array<{
  id: string;
  name: string;
  desc: string;
  icon: string;
  starter: string;
}> = [
  { id: "bot", name: "Teman Belajar", desc: "Diskusi umum & rangkuman materi", icon: "🤖", starter: "Halo! Pilih topik atau tanyakan materi pelajaran yang ingin kamu pelajari hari ini." },
  { id: "math", name: "Matematika", desc: "Latihan pecahan, luas, dan logika", icon: "📐", starter: "Yuk belajar Matematika! Tanyakan soal pecahan, perkalian, atau bangun datar." },
  { id: "indo", name: "Bahasa Indonesia", desc: "Kata baku, paragraf, dan teks eksplanasi", icon: "📖", starter: "Mari berlatih Bahasa Indonesia! Kamu bisa bertanya tentang ide pokok, kata baku, atau ringkasan." },
  { id: "ipa", name: "IPA", desc: "Fotosintesis, ekosistem, dan energi", icon: "🌱", starter: "Halo peneliti muda! Tanyakan tentang fotosintesis, tumbuhan, atau tata surya." },
  { id: "ips", name: "IPS", desc: "Peta Indonesia & keragaman budaya", icon: "🌍", starter: "Ayo jelajahi IPS! Tanyakan tentang kenampakan alam, sejarah, atau peta nusantara." },
];

export function StudentTemanBelajarView({
  studentName,
  studentMeta,
  onNavigateTab,
}: StudentTemanBelajarProps) {
  const displayName = studentName?.trim() || "Siswa";
  const [activeTopicId, setActiveTopicId] = useState("bot");
  const [inputText, setInputText] = useState("");
  const [searchTopic, setSearchTopic] = useState("");

  const [threads, setThreads] = useState<Record<string, Array<{ sender: "bot" | "student"; text: string; time: string }>>>(() =>
    Object.fromEntries(
      TOPIC_SEEDS.map(t => [
        t.id,
        [{ sender: "bot" as const, text: t.starter, time: "09:00" }],
      ])
    )
  );

  const activeTopic = TOPIC_SEEDS.find(t => t.id === activeTopicId) || TOPIC_SEEDS[0];
  const messages = threads[activeTopic.id] || [];
  const filteredTopics = TOPIC_SEEDS.filter(
    t =>
      !searchTopic.trim() ||
      t.name.toLowerCase().includes(searchTopic.trim().toLowerCase()) ||
      t.desc.toLowerCase().includes(searchTopic.trim().toLowerCase())
  );

  const handleSendMessage = () => {
    const userText = inputText.trim();
    if (!userText) return;
    const now = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    const topicId = activeTopic.id;

    let botResponse = `Pertanyaan bagus, ${displayName}! Untuk topik ${activeTopic.name} tentang "${userText}", coba pecah masalahnya menjadi langkah-langkah kecil dan cek kembali catatan materi di tab LMS.`;
    const lower = userText.toLowerCase();
    if (lower.includes("pecahan")) {
      botResponse = "Pecahan terdiri dari pembilang (atas) dan penyebut (bawah). Untuk menjumlahkan pecahan, samakan penyebutnya terlebih dahulu lalu jumlahkan pembilangnya.";
    } else if (lower.includes("fotosintesis") || lower.includes("klorofil") || lower.includes("tumbuhan")) {
      botResponse = "Fotosintesis adalah proses tumbuhan membuat makanan menggunakan cahaya matahari, air, dan karbon dioksida dengan bantuan klorofil (zat hijau daun), menghasilkan glukosa dan oksigen.";
    } else if (lower.includes("kata baku") || lower.includes("eksplanasi")) {
      botResponse = "Teks eksplanasi menjelaskan proses terjadinya suatu fenomena secara runtut: pernyataan umum, deretan penjelas, lalu interpretasi/kesimpulan.";
    } else if (lower.includes("peta") || lower.includes("nusantara")) {
      botResponse = "Peta memuat judul, skala, legenda, dan arah mata angin. Skala membantu menghitung jarak sebenarnya di permukaan bumi.";
    }

    setInputText("");
    setThreads(prev => ({
      ...prev,
      [topicId]: [
        ...(prev[topicId] || []),
        { sender: "student", text: userText, time: now },
        { sender: "bot", text: botResponse, time: now },
      ],
    }));
  };

  return (
    <div className="space-y-4 mt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-serif font-bold text-[#19183F] dark:text-amber-100 tracking-tight">
            Teman Belajar · Simulasi Latihan Demo
          </h2>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Tutor latihan lokal (mode demo) untuk eksplorasi konsep pelajaran secara interaktif.
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-amber-50 text-amber-800 border border-amber-200 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-800">
          Mode Simulasi Demo
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <div className="lg:col-span-3 bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-3 shadow-sm space-y-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari topik belajar..."
              value={searchTopic}
              onChange={(e) => setSearchTopic(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 text-stone-800 dark:text-stone-100 focus:outline-hidden"
            />
          </div>

          <div className="space-y-1 text-xs">
            {filteredTopics.length === 0 ? (
              <p className="text-[11px] text-stone-500 p-2 italic">Topik tidak ditemukan.</p>
            ) : (
              filteredTopics.map((t) => {
                const isActive = activeTopic.id === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTopicId(t.id)}
                    className={`w-full p-2.5 rounded-xl text-left flex items-center gap-2 transition-colors cursor-pointer ${
                      isActive
                        ? "bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800"
                        : "hover:bg-stone-50 dark:hover:bg-slate-800/40"
                    }`}
                  >
                    <span className="text-xl shrink-0">{t.icon}</span>
                    <div className="min-w-0">
                      <div className="font-bold text-[#19183F] dark:text-stone-100 truncate">{t.name}</div>
                      <div className="text-[10px] text-stone-500 truncate">{t.desc}</div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-6 bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col h-[460px] overflow-hidden">
          <div className="p-3.5 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between bg-[#FBF8F1] dark:bg-[#161538]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-lg">
                {activeTopic.icon}
              </div>
              <div>
                <h3 className="font-bold text-xs sm:text-sm text-[#19183F] dark:text-white">
                  {activeTopic.name}
                </h3>
                <span className="text-[10px] text-emerald-600 font-semibold">Simulasi Latihan Aktif</span>
              </div>
            </div>
            <Sparkles className="w-4 h-4 text-[#B48228]" />
          </div>

          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#FDFBF7] dark:bg-[#12112E]">
            {messages.map((m, idx) => {
              const isBot = m.sender === "bot";
              return (
                <div key={idx} className={`flex items-start gap-2.5 ${isBot ? "" : "flex-row-reverse"}`}>
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 bg-stone-100 dark:bg-stone-800">
                    {isBot ? activeTopic.icon : "🎓"}
                  </div>
                  <div
                    className={`max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed shadow-xs ${
                      isBot
                        ? "bg-white dark:bg-[#1c1a48] text-stone-800 dark:text-stone-200 border border-stone-200/80 dark:border-stone-700/80 rounded-tl-xs"
                        : "bg-emerald-100 dark:bg-emerald-950/80 text-emerald-950 dark:text-emerald-100 border border-emerald-300 dark:border-emerald-800 rounded-tr-xs"
                    }`}
                  >
                    <p>{m.text}</p>
                    <div className={`text-[9px] mt-1 text-stone-400 flex items-center gap-1 ${isBot ? "justify-start" : "justify-end"}`}>
                      <span>{m.time}</span>
                      {!isBot && <Check className="w-2.5 h-2.5 text-emerald-600" />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 border-t border-stone-100 dark:border-stone-800 bg-white dark:bg-[#12112E] flex items-center gap-2">
            <input
              type="text"
              placeholder="Tulis pertanyaanmu tentang pelajaran..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 text-stone-800 dark:text-stone-100 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            />
            <button
              type="button"
              onClick={handleSendMessage}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-3 space-y-4">
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-2">Profil Peserta</h3>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 flex items-center justify-center text-lg shadow-xs">
                🎓
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-[#19183F] dark:text-white truncate">{displayName}</h4>
                {studentMeta && <div className="text-[11px] text-stone-500 font-mono truncate">{studentMeta}</div>}
              </div>
            </div>
          </div>

          {onNavigateTab && (
            <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
              <h3 className="text-xs font-bold text-[#19183F] dark:text-white mb-2.5">Akses Cepat Portal</h3>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateTab("lms")}
                  className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 hover:bg-emerald-50 text-center cursor-pointer border border-stone-200 dark:border-stone-700"
                >
                  <BookOpen className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
                  <span className="text-[10px] font-bold block text-stone-700 dark:text-stone-300">Materi LMS</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab("cbt")}
                  className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 hover:bg-amber-50 text-center cursor-pointer border border-stone-200 dark:border-stone-700"
                >
                  <FileText className="w-4 h-4 text-amber-600 mx-auto mb-1" />
                  <span className="text-[10px] font-bold block text-stone-700 dark:text-stone-300">Ujian CBT</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

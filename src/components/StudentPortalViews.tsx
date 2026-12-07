import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Award,
  Send,
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  Check,
  ChevronRight,
  ExternalLink,
  Laptop,
  HelpCircle,
  FileText,
  User,
  Flame,
  Star,
  Bookmark,
  Share2,
  X,
  CreditCard,
  Building,
  Bell,
  SlidersHorizontal,
  LayoutGrid,
  List,
  Paperclip,
  Image as ImageIcon,
  BookMarked,
  Layers,
  MapPin,
  Utensils,
  ChevronDown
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
   1. STUDENT TIMETABLE VIEW (JADWAL PELAJARAN - M06)
   ========================================================================= */

interface StudentTimetableProps {
  onNavigateTab?: (tabId: any) => void;
  notify?: (msg: string, type?: 'success' | 'error') => void;
}

export function StudentTimetableView({ onNavigateTab, notify }: StudentTimetableProps) {
  const [activeDay, setActiveDay] = useState<'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu'>('Senin');

  const days: Array<'Senin' | 'Selasa' | 'Rabu' | 'Kamis' | 'Jumat' | 'Sabtu'> = [
    'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'
  ];

  const scheduleData = [
    {
      no: 1,
      time: '07:30 – 08:10',
      subject: 'Matematika',
      topic: 'Pecahan senilai',
      teacher: 'Budi Pratama, S.Pd.',
      room: 'Ruang 5-A',
      icon: <MathShapesIllustration className="w-10 h-10 shrink-0" />,
      isBreak: false,
    },
    {
      no: 2,
      time: '08:10 – 08:50',
      subject: 'Ilmu Pengetahuan Alam',
      topic: 'Rantai makanan',
      teacher: 'Budi Pratama, S.Pd.',
      room: 'Ruang 5-A',
      icon: <ScienceIllustration className="w-10 h-10 shrink-0" />,
      isBreak: false,
    },
    {
      no: 3,
      time: '08:50 – 09:30',
      subject: 'Bahasa Indonesia',
      topic: 'Membaca teks narasi',
      teacher: 'Siti Lestari, S.Pd.',
      room: 'Ruang 5-A',
      icon: <BooksStackIllustration className="w-10 h-10 shrink-0" />,
      isBreak: false,
    },
    {
      no: 4,
      time: '09:30 – 09:50',
      subject: 'Istirahat',
      topic: 'Makan & istirahat di kantin',
      teacher: '—',
      room: 'Kantin Sekolah',
      icon: <BreakFoodIllustration className="w-10 h-10 shrink-0" />,
      isBreak: true,
    },
    {
      no: 5,
      time: '09:50 – 10:30',
      subject: 'Ilmu Pengetahuan Sosial',
      topic: 'Kegiatan ekonomi di lingkungan',
      teacher: 'Rudi Santoso, S.Pd.',
      room: 'Ruang 5-A',
      icon: <GlobeIllustration className="w-10 h-10 shrink-0" />,
      isBreak: false,
    },
    {
      no: 6,
      time: '10:30 – 11:10',
      subject: 'Seni Budaya',
      topic: 'Menggambar tema lingkungan',
      teacher: 'Dewi Anggraini, S.Sn.',
      room: 'Ruang 5-A',
      icon: <ArtPaletteIllustration className="w-10 h-10 shrink-0" />,
      isBreak: false,
    },
    {
      no: 7,
      time: '11:10 – 11:50',
      subject: 'Pendidikan Jasmani, Olahraga, dan Kesehatan',
      topic: 'Gerak dasar atletik (lari pendek)',
      teacher: 'Andi Saputra, S.Pd.',
      room: 'Lapangan',
      icon: <SportSneakerIllustration className="w-10 h-10 shrink-0" />,
      isBreak: false,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#19183F] dark:text-amber-100 tracking-tight">
            Jadwal Pelajaran
          </h1>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Agenda harian belajar siswa kelas 5-A SD Nusantara Jakarta
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-white dark:bg-[#12112E] text-xs font-semibold text-[#19183F] dark:text-stone-200 shadow-sm self-start sm:self-auto">
          <Building className="w-3.5 h-3.5 text-[#B48228]" />
          <span>Kelas 5-A</span>
          <ChevronDown className="w-3.5 h-3.5 text-stone-400" />
        </div>
      </div>

      {/* Day Selector Pills (Scrollable horizontally without page overflow) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {days.map((day) => {
          const isActive = activeDay === day;
          return (
            <button
              key={day}
              onClick={() => setActiveDay(day)}
              className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer shrink-0 ${
                isActive
                  ? 'bg-[#19183F] text-white shadow-md'
                  : 'bg-white dark:bg-[#1a1945] text-stone-700 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-slate-800 border border-stone-200/80 dark:border-stone-700/80'
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      {/* Main Grid: Schedule on Left, Companion Panels on Right (Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Agenda Table (8 cols on lg) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden">
            {/* Agenda Header */}
            <div className="p-4 border-b border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-2 bg-[#FBF8F1] dark:bg-[#161538]">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#B48228]" />
                <h2 className="text-sm sm:text-base font-bold text-[#19183F] dark:text-white">
                  Agenda Kelas — {activeDay}, 26 Agustus 2024
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-semibold">
                  Kelas 5-A
                </span>
                <span className="text-stone-500 dark:text-stone-400">
                  Wali Kelas: <strong className="text-stone-800 dark:text-stone-200">Budi Pratama, S.Pd.</strong>
                </span>
              </div>
            </div>

            {/* Timetable Rows */}
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {scheduleData.map((row) => (
                <div
                  key={row.no}
                  className={`p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                    row.isBreak
                      ? 'bg-sky-50/70 dark:bg-sky-950/30'
                      : 'hover:bg-stone-50/80 dark:hover:bg-slate-800/40'
                  }`}
                >
                  {/* Left: No, Time, & Subject Details */}
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-center text-xs font-bold text-stone-400 dark:text-stone-500 shrink-0">
                      {row.no}
                    </span>
                    <span className="text-xs font-bold text-stone-700 dark:text-stone-300 w-24 shrink-0 font-mono">
                      {row.time}
                    </span>
                    <div className="shrink-0">{row.icon}</div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-stone-100 truncate">
                        {row.subject}
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400 truncate">
                        {row.topic}
                      </div>
                    </div>
                  </div>

                  {/* Right: Teacher & Room */}
                  <div className="flex items-center gap-4 text-xs text-stone-600 dark:text-stone-300 shrink-0 pl-9 sm:pl-0">
                    <div className="w-36 truncate text-right sm:text-left text-stone-700 dark:text-stone-300">
                      {row.teacher}
                    </div>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-100 dark:bg-stone-800/80 text-stone-700 dark:text-stone-300 font-medium">
                      {row.isBreak ? (
                        <Utensils className="w-3 h-3 text-amber-600" />
                      ) : (
                        <MapPin className="w-3 h-3 text-[#B48228]" />
                      )}
                      <span>{row.room}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Summary Bar */}
            <div className="p-3.5 bg-[#FBF8F1] dark:bg-[#161538] border-t border-stone-100 dark:border-stone-800 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-600 dark:text-stone-300">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#B48228]" />
                <span>Total Pelajaran: <strong className="text-[#19183F] dark:text-stone-100">6 Mata Pelajaran</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#B48228]" />
                <span>Durasi Belajar Efektif: <strong className="text-[#19183F] dark:text-stone-100">300 menit (5 jam)</strong></span>
              </div>
              <div className="flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#B48228]" />
                <span>Kegiatan Khusus: <strong className="text-[#19183F] dark:text-stone-100">Istirahat 20 menit (09:30 – 09:50)</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Companion Panels (4 cols on lg) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Card 1: Tomorrow's Schedule */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-stone-100 dark:border-stone-800">
              <Calendar className="w-4 h-4 text-[#19183F] dark:text-amber-300" />
              <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-white">
                Besok (Selasa, 27 Agustus 2024)
              </h3>
            </div>
            <div className="space-y-2 text-xs">
              {[
                { time: '07:30 – 08:10', subject: 'Bahasa Inggris', color: 'bg-blue-500' },
                { time: '08:10 – 08:50', subject: 'Matematika', color: 'bg-amber-500' },
                { time: '08:50 – 09:30', subject: 'IPA', color: 'bg-emerald-500' },
                { time: '09:30 – 09:50', subject: 'Istirahat', color: 'bg-sky-500' },
                { time: '09:50 – 10:30', subject: 'PPKn', color: 'bg-orange-500' },
                { time: '10:30 – 11:10', subject: 'Bahasa Indonesia', color: 'bg-indigo-500' },
                { time: '11:10 – 11:50', subject: 'TIK (Informatika)', color: 'bg-cyan-500' },
              ].map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-1 border-b border-stone-50 dark:border-stone-800/60 last:border-0">
                  <span className="font-mono text-stone-500 dark:text-stone-400">{item.time}</span>
                  <div className="flex items-center gap-2 font-medium text-stone-800 dark:text-stone-200">
                    <span className={`w-2 h-2 rounded-full ${item.color}`} />
                    <span>{item.subject}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Tugas & Pengumpulan */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-amber-600" />
                <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-white">
                  Tugas & Pengumpulan
                </h3>
              </div>
              <button
                onClick={() => onNavigateTab && onNavigateTab('lms')}
                className="text-[11px] font-semibold text-blue-600 hover:underline inline-flex items-center cursor-pointer"
              >
                Lihat Semua &gt;
              </button>
            </div>
            <div className="space-y-2.5">
              <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-stone-800 dark:text-stone-200 truncate">
                    Matematika – Latihan Pecahan
                  </div>
                  <div className="text-[10px] text-stone-500">
                    Kumpul: Selasa, 27 Agu 2024, 20:00
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                  Belum
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-stone-800 dark:text-stone-200 truncate">
                    IPA – Laporan Rantai Makanan
                  </div>
                  <div className="text-[10px] text-stone-500">
                    Kumpul: Rabu, 28 Agu 2024, 20:00
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                  Belum
                </span>
              </div>
            </div>
          </div>

          {/* Card 3: Pengumuman Kelas */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-500" />
                <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-white">
                  Pengumuman Kelas
                </h3>
              </div>
              <span className="text-[11px] text-stone-400">Lihat Semua &gt;</span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200/50 dark:border-amber-900/40 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Kegiatan Jum'at Bersih</span>
              </div>
              <p className="text-[11px] text-stone-600 dark:text-stone-400 mt-1">
                Jum'at, 30 Agu 2024 — Bawa perlengkapan kebersihan dan botol minum sendiri.
              </p>
            </div>
          </div>

          {/* Card 4: Akses Cepat */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-white mb-3">
              Akses Cepat
            </h3>
            <div className="grid grid-cols-4 gap-2">
              <button
                onClick={() => onNavigateTab && onNavigateTab('lms')}
                className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 transition-colors text-center cursor-pointer border border-emerald-200/60"
              >
                <BookOpen className="w-5 h-5 text-emerald-600 mb-1" />
                <span className="text-[10px] font-bold text-emerald-900 dark:text-emerald-300">Materi</span>
              </button>
              <button
                onClick={() => onNavigateTab && onNavigateTab('lms')}
                className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 transition-colors text-center cursor-pointer border border-amber-200/60"
              >
                <FileText className="w-5 h-5 text-amber-600 mb-1" />
                <span className="text-[10px] font-bold text-amber-900 dark:text-amber-300">Tugas</span>
              </button>
              <button
                onClick={() => onNavigateTab && onNavigateTab('cbt')}
                className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 transition-colors text-center cursor-pointer border border-blue-200/60"
              >
                <Award className="w-5 h-5 text-blue-600 mb-1" />
                <span className="text-[10px] font-bold text-blue-900 dark:text-blue-300">Nilai</span>
              </button>
              <button
                onClick={() => notify && notify('Data kehadiran Anda tercatat Hadir 100%!', 'success')}
                className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 transition-colors text-center cursor-pointer border border-sky-200/60"
              >
                <CheckCircle2 className="w-5 h-5 text-sky-600 mb-1" />
                <span className="text-[10px] font-bold text-sky-900 dark:text-sky-300">Absensi</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   2. STUDENT LMS VIEW (LMS E-LEARNING - M09)
   ========================================================================= */

interface StudentLmsProps {
  onNavigateTab?: (tabId: any) => void;
  notify?: (msg: string, type?: 'success' | 'error') => void;
}

export function StudentLmsView({ onNavigateTab, notify }: StudentLmsProps) {
  const [selectedClass, setSelectedClass] = useState('Kelas IV');
  const [selectedSemester, setSelectedSemester] = useState('Semester 1');
  const [activeLessonModal, setActiveLessonModal] = useState<any | null>(null);

  const lessons = [
    {
      id: 1,
      no: 1,
      title: 'Mengenal Pecahan',
      detail: '5 materi • 35 menit',
      progress: 62,
      status: 'Lanjut',
      iconBg: 'bg-amber-100 dark:bg-amber-950/60',
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-7 h-7">
          <circle cx="16" cy="16" r="14" fill="#FDE68A" />
          <path d="M16,2 A14,14 0 0,1 30,16 L16,16 Z" fill="#F59E0B" />
          <path d="M16,16 L30,16 A14,14 0 0,1 16,30 Z" fill="#EF4444" />
          <path d="M16,16 L16,30 A14,14 0 0,1 2,16 Z" fill="#10B981" />
        </svg>
      )
    },
    {
      id: 2,
      no: 2,
      title: 'Membandingkan Pecahan',
      detail: '4 materi • 28 menit',
      progress: 50,
      status: 'Lanjut',
      iconBg: 'bg-orange-100 dark:bg-orange-950/60',
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-7 h-7">
          <rect x="4" y="6" width="6" height="20" rx="2" fill="#F97316" />
          <rect x="13" y="10" width="6" height="16" rx="2" fill="#FDBA74" />
          <rect x="22" y="14" width="6" height="12" rx="2" fill="#FED7AA" />
        </svg>
      )
    },
    {
      id: 3,
      no: 3,
      title: 'Menjumlahkan Pecahan',
      detail: '5 materi • 40 menit',
      progress: 20,
      status: 'Lanjut',
      iconBg: 'bg-blue-100 dark:bg-blue-950/60',
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-7 h-7">
          <circle cx="16" cy="16" r="13" fill="#BFDBFE" />
          <path d="M16,3 A13,13 0 0,1 29,16 L16,16 Z" fill="#2563EB" />
          <path d="M16,16 L29,16 A13,13 0 0,1 16,29 Z" fill="#3B82F6" />
        </svg>
      )
    },
    {
      id: 4,
      no: 4,
      title: 'Mengurangkan Pecahan',
      detail: '5 materi • 38 menit',
      progress: 0,
      status: 'Mulai',
      iconBg: 'bg-sky-100 dark:bg-sky-950/60',
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-7 h-7">
          <rect x="3" y="6" width="12" height="20" rx="3" fill="#0284C7" />
          <rect x="17" y="6" width="12" height="20" rx="3" fill="#10B981" />
          <line x1="6" y1="16" x2="12" y2="16" stroke="white" strokeWidth="2" strokeLinecap="round" />
          <line x1="20" y1="16" x2="26" y2="16" stroke="white" strokeWidth="2" strokeLinecap="round" />
          <line x1="23" y1="13" x2="23" y2="19" stroke="white" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    },
    {
      id: 5,
      no: 5,
      title: 'Pecahan Senilai',
      detail: '4 materi • 30 menit',
      progress: 0,
      status: 'Mulai',
      iconBg: 'bg-amber-100 dark:bg-amber-950/60',
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-7 h-7">
          <rect x="4" y="8" width="24" height="6" rx="2" fill="#FBBF24" />
          <rect x="4" y="18" width="12" height="6" rx="2" fill="#3B82F6" />
          <rect x="16" y="18" width="12" height="6" rx="2" fill="#3B82F6" />
        </svg>
      )
    },
    {
      id: 6,
      no: 6,
      title: 'Penerapan Pecahan dalam Kehidupan',
      detail: '4 materi • 32 menit',
      progress: 0,
      status: 'Mulai',
      iconBg: 'bg-rose-100 dark:bg-rose-950/60',
      iconSvg: (
        <svg viewBox="0 0 32 32" className="w-7 h-7">
          <circle cx="16" cy="16" r="13" fill="#FDE047" stroke="#EA580C" strokeWidth="1.5" />
          <path d="M16,3 L16,29" stroke="#EA580C" strokeWidth="1.5" />
          <path d="M3,16 L29,16" stroke="#EA580C" strokeWidth="1.5" />
          <circle cx="11" cy="10" r="1.5" fill="#DC2626" />
          <circle cx="21" cy="11" r="1.5" fill="#DC2626" />
          <circle cx="10" cy="21" r="1.5" fill="#DC2626" />
        </svg>
      )
    },
  ];

  const handleStartLesson = (lesson: any) => {
    setActiveLessonModal(lesson);
    if (notify) notify(`Membuka modul: ${lesson.title}`, 'success');
  };

  return (
    <div className="space-y-4">
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#19183F] dark:text-amber-100 tracking-tight">
          LMS E-Learning
        </h1>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          Modul ajar digital, materi interaktif, dan penugasan mandiri
        </p>
      </div>

      {/* Grid: Main Column (8) vs Companion Column (4) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-4">
          {/* Hero Banner: "Lanjut Belajar" (Exactly like mockup) */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4 w-full sm:w-auto">
              {/* Illustrated wooden circular fraction emblem */}
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex items-center justify-center shrink-0">
                <svg viewBox="0 0 64 64" className="w-12 h-12 sm:w-14 sm:h-14">
                  <circle cx="32" cy="32" r="26" fill="#FEF3C7" stroke="#D97706" strokeWidth="2" />
                  <path d="M32,6 A26,26 0 0,1 58,32 L32,32 Z" fill="#F97316" />
                  <path d="M32,32 L58,32 A26,26 0 0,1 32,58 Z" fill="#EA580C" />
                </svg>
              </div>

              <div className="min-w-0">
                <span className="inline-block px-2.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-bold mb-1">
                  Lanjut Belajar
                </span>
                <h2 className="text-base sm:text-lg font-bold text-[#19183F] dark:text-white truncate">
                  Mengenal Pecahan
                </h2>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  Materi 3 dari 5 • Pecahan senilai
                </p>

                {/* Progress bar and 5 step circles */}
                <div className="mt-2.5 flex items-center gap-3">
                  <div className="w-24 sm:w-32 bg-stone-100 dark:bg-stone-800 h-2 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full rounded-full" style={{ width: '62%' }} />
                  </div>
                  <span className="text-xs font-bold text-stone-700 dark:text-stone-300">62%</span>

                  {/* Step circles */}
                  <div className="hidden sm:flex items-center gap-1 ml-2">
                    <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">✓</div>
                    <div className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px]">✓</div>
                    <div className="w-5 h-5 rounded-full border-2 border-[#19183F] text-[#19183F] dark:text-white flex items-center justify-center text-[10px] font-bold">3</div>
                    <div className="w-5 h-5 rounded-full border border-stone-300 text-stone-400 flex items-center justify-center text-[10px]">4</div>
                    <div className="w-5 h-5 rounded-full border border-stone-300 text-stone-400 flex items-center justify-center text-[10px]">5</div>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={() => handleStartLesson(lessons[0])}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#19183F] hover:bg-[#25235c] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer shadow-md shrink-0"
            >
              <span>Lanjut Belajar</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Lesson Catalog Section */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="text-sm sm:text-base font-bold text-[#19183F] dark:text-white">
                Daftar Pelajaran ({lessons.length})
              </h2>
              <div className="flex items-center gap-2">
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="px-2.5 py-1 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-semibold"
                >
                  <option>Kelas IV</option>
                  <option>Kelas V</option>
                  <option>Kelas VI</option>
                </select>
                <select
                  value={selectedSemester}
                  onChange={(e) => setSelectedSemester(e.target.value)}
                  className="px-2.5 py-1 text-xs rounded-lg border border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800 text-stone-700 dark:text-stone-300 font-semibold"
                >
                  <option>Semester 1</option>
                  <option>Semester 2</option>
                </select>
              </div>
            </div>

            {/* List of 6 lessons */}
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {lessons.map((item) => (
                <div
                  key={item.id}
                  className="py-3 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-stone-50/60 dark:hover:bg-slate-800/40 rounded-xl px-2 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-bold text-stone-400 w-4">{item.no}.</span>
                    <div className={`w-10 h-10 rounded-xl ${item.iconBg} flex items-center justify-center shrink-0`}>
                      {item.iconSvg}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-stone-100 truncate">
                        {item.title}
                      </h3>
                      <div className="text-[11px] text-stone-500 dark:text-stone-400">
                        {item.detail}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0 pl-7 sm:pl-0">
                    <div className="w-24 sm:w-28 bg-stone-100 dark:bg-stone-800 h-2 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${item.progress > 0 ? 'bg-emerald-500' : 'bg-transparent'}`}
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-stone-600 dark:text-stone-400 w-8 text-right">
                      {item.progress}%
                    </span>
                    <button
                      onClick={() => handleStartLesson(item)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                        item.status === 'Lanjut'
                          ? 'bg-[#19183F] hover:bg-[#28265e] text-white'
                          : 'bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 text-stone-700 dark:text-stone-300'
                      }`}
                    >
                      <span>{item.status}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Companion Column (Right) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Card 1: Tugas Mendatang */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-amber-600" />
                <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-white">
                  Tugas Mendatang
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer">
                Lihat Semua &gt;
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-stone-800 dark:text-stone-200 truncate">
                    Latihan Pecahan (Set 2)
                  </div>
                  <div className="text-[10px] text-stone-500">
                    Matematika • Kelas IV • Rab, 15 Jan 23:59
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-bold shrink-0">
                  Perlu Dikerjakan
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-stone-800 dark:text-stone-200 truncate">
                    Rangkuman Siklus Air
                  </div>
                  <div className="text-[10px] text-stone-500">
                    IPA • Kelas IV • Kam, 16 Jan 23:59
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-bold shrink-0">
                  Perlu Dikerjakan
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-stone-800 dark:text-stone-200 truncate">
                    Membaca Cerita Pendek
                  </div>
                  <div className="text-[10px] text-stone-500">
                    Bahasa Indonesia • Kelas IV • Jum, 17 Jan 23:59
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-bold shrink-0">
                  Perlu Dikerjakan
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-bold text-stone-800 dark:text-stone-200 truncate">
                    Kuis: Wujud Zat
                  </div>
                  <div className="text-[10px] text-stone-500">
                    IPA • Kelas IV • Sen, 20 Jan 23:59
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                  Akan Datang
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Progres Belajar Semester 1 */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-white mb-3">
              Progres Belajar Semester 1
            </h3>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-stone-500">2 dari 6 pelajaran selesai</span>
                <span className="font-bold text-[#19183F] dark:text-amber-300">34%</span>
              </div>
              <div className="w-full bg-stone-100 dark:bg-stone-800 h-2.5 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full" style={{ width: '34%' }} />
              </div>
              <div className="mt-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="w-6 h-6 text-[#B48228]" />
                  <div>
                    <div className="text-xs font-bold text-amber-950 dark:text-amber-200">240 Poin Belajar</div>
                    <div className="text-[10px] text-stone-500">Peringkat 3 di Kelas 5-A</div>
                  </div>
                </div>
                <span className="text-xs font-bold text-emerald-600">Level 4</span>
              </div>
            </div>
          </div>

          {/* Card 3: Pengumuman */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-500" />
                <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-white">
                  Pengumuman
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer">
                Lihat Semua &gt;
              </span>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-800 dark:text-stone-200">Jadwal Ujian Tema 5</span>
                  <span className="text-[10px] text-stone-400">13 Jan</span>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1">
                  Ujian Online CBT: Senin, 27 Jan 2025, pukul 08.00 WIB.
                </p>
              </div>

              <div className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-stone-800 dark:text-stone-200">Materi Baru: Pecahan Senilai</span>
                  <span className="text-[10px] text-stone-400">12 Jan</span>
                </div>
                <p className="text-[11px] text-stone-500 dark:text-stone-400 mt-1">
                  Sudah tersedia di LMS. Silakan dipelajari sebelum kuis mandiri.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Lesson Modal */}
      {activeLessonModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#12112E] rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 dark:border-stone-700 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-[#19183F] dark:text-white text-base">
                  {activeLessonModal.title}
                </h3>
              </div>
              <button
                onClick={() => setActiveLessonModal(null)}
                className="p-1 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-stone-600 dark:text-stone-300">
              Selamat datang di materi interaktif <strong>{activeLessonModal.title}</strong>. Pelajari video penjelasan, baca rangkuman, dan selesaikan latihan mandiri di bawah ini!
            </p>
            <div className="p-4 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 text-xs text-sky-900 dark:text-sky-200">
              💡 <strong>Tips Belajar:</strong> Pecahan senilai adalah pecahan yang memiliki nilai sama meskipun pembilang dan penyebutnya berbeda angka (contoh: 1/2 = 2/4 = 4/8).
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveLessonModal(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-50 cursor-pointer"
              >
                Tutup
              </button>
              <button
                onClick={() => {
                  setActiveLessonModal(null);
                  if (notify) notify('Latihan selesai! +20 Poin Belajar ditambahkan ke profilmu.', 'success');
                }}
                className="px-4 py-2 rounded-xl bg-[#19183F] hover:bg-[#25235c] text-white text-xs font-semibold cursor-pointer"
              >
                Tandai Selesai & Dapatkan Poin
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   3. STUDENT CBT EXAM VIEW (UJIAN ONLINE CBT - M10)
   ========================================================================= */

interface StudentCbtProps {
  onNavigateTab?: (tabId: any) => void;
  notify?: (msg: string, type?: 'success' | 'error') => void;
}

export function StudentCbtView({ onNavigateTab, notify }: StudentCbtProps) {
  const [activeExamModal, setActiveExamModal] = useState<any | null>(null);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);

  const upcomingExams = [
    {
      no: 1,
      subject: 'Matematika',
      type: 'Ujian Harian 3',
      date: 'Senin, 16 November 2025',
      time: '08.00 – 08.40 WIB',
      duration: '40 menit',
      questions: '20 soal',
      status: 'Akan Datang',
      icon: (
        <div className="w-8 h-8 rounded-lg bg-blue-500 text-white flex items-center justify-center font-bold text-xs">
          +-×
        </div>
      )
    },
    {
      no: 2,
      subject: 'Bahasa Indonesia',
      type: 'Ujian Tengah Semester',
      date: 'Selasa, 17 November 2025',
      time: '09.00 – 09.50 WIB',
      duration: '50 menit',
      questions: '25 soal',
      status: 'Akan Datang',
      icon: (
        <div className="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-bold text-xs">
          📖
        </div>
      )
    },
    {
      no: 3,
      subject: 'IPA',
      type: 'Ujian Harian 3',
      date: 'Rabu, 18 November 2025',
      time: '08.00 – 08.40 WIB',
      duration: '40 menit',
      questions: '20 soal',
      status: 'Akan Datang',
      icon: (
        <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold text-xs">
          🔬
        </div>
      )
    },
    {
      no: 4,
      subject: 'IPS',
      type: 'Ujian Harian 3',
      date: 'Kamis, 19 November 2025',
      time: '09.00 – 09.40 WIB',
      duration: '40 menit',
      questions: '20 soal',
      status: 'Akan Datang',
      icon: (
        <div className="w-8 h-8 rounded-lg bg-sky-500 text-white flex items-center justify-center font-bold text-xs">
          🌍
        </div>
      )
    },
  ];

  const recentResults = [
    {
      no: 1,
      subject: 'Matematika',
      type: 'Ujian Harian 2',
      date: 'Senin, 2 November 2025',
      questions: 20,
      correct: 18,
      score: 90,
      status: 'Tuntas',
      icon: '📐'
    },
    {
      no: 2,
      subject: 'Bahasa Indonesia',
      type: 'Ujian Harian 2',
      date: 'Selasa, 3 November 2025',
      questions: 20,
      correct: 17,
      score: 85,
      status: 'Tuntas',
      icon: '📚'
    },
    {
      no: 3,
      subject: 'IPA',
      type: 'Ujian Harian 2',
      date: 'Rabu, 4 November 2025',
      questions: 20,
      correct: 16,
      score: 80,
      status: 'Tuntas',
      icon: '🧪'
    },
    {
      no: 4,
      subject: 'IPS',
      type: 'Ujian Harian 2',
      date: 'Kamis, 5 November 2025',
      questions: 20,
      correct: 19,
      score: 95,
      status: 'Tuntas',
      icon: '🌏'
    },
  ];

  const startExamSim = (exam: any) => {
    setActiveExamModal(exam);
    setSelectedAnswer(null);
  };

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#19183F] dark:text-amber-100 tracking-tight">
          Ujian Online CBT
        </h1>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          Computer Based Testing dengan token otomatis, anti-kecurangan, dan rekap instan
        </p>
      </div>

      {/* Card 1: Ujian Mendatang (4 Ujian) */}
      <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between bg-[#FBF8F1] dark:bg-[#161538]">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm sm:text-base font-bold text-[#19183F] dark:text-white">
              Ujian Mendatang ({upcomingExams.length} Ujian)
            </h2>
          </div>
          <button className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer">
            Lihat Semua Jadwal &gt;
          </button>
        </div>

        {/* Responsive Table / Cards */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-100 dark:border-stone-800 text-stone-500 dark:text-stone-400 bg-stone-50/50 dark:bg-stone-900/30 font-semibold">
                <th className="p-3 w-10 text-center">No</th>
                <th className="p-3">Mata Pelajaran</th>
                <th className="p-3">Jenis Ujian</th>
                <th className="p-3">Tanggal</th>
                <th className="p-3">Waktu</th>
                <th className="p-3">Durasi</th>
                <th className="p-3">Jumlah Soal</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {upcomingExams.map((item) => (
                <tr key={item.no} className="hover:bg-stone-50/80 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="p-3 text-center text-stone-400 font-bold">{item.no}</td>
                  <td className="p-3 font-bold text-[#19183F] dark:text-white">
                    <div className="flex items-center gap-2">
                      {item.icon}
                      <span>{item.subject}</span>
                    </div>
                  </td>
                  <td className="p-3 text-stone-600 dark:text-stone-300">{item.type}</td>
                  <td className="p-3 text-stone-600 dark:text-stone-300 font-medium">{item.date}</td>
                  <td className="p-3 text-stone-600 dark:text-stone-300 font-mono">{item.time}</td>
                  <td className="p-3 text-stone-600 dark:text-stone-300">{item.duration}</td>
                  <td className="p-3 text-stone-600 dark:text-stone-300">{item.questions}</td>
                  <td className="p-3 text-center">
                    <span className="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[11px] font-semibold">
                      {item.status}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <button
                      onClick={() => startExamSim(item)}
                      className="px-3 py-1 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Detail</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Card 2: Hasil Ujian Terbaru (4 Hasil) */}
      <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between bg-[#FBF8F1] dark:bg-[#161538]">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm sm:text-base font-bold text-[#19183F] dark:text-white">
              Hasil Ujian Terbaru ({recentResults.length} Hasil)
            </h2>
          </div>
          <button className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer">
            Lihat Riwayat Nilai &gt;
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-100 dark:border-stone-800 text-stone-500 dark:text-stone-400 bg-stone-50/50 dark:bg-stone-900/30 font-semibold">
                <th className="p-3 w-10 text-center">No</th>
                <th className="p-3">Mata Pelajaran</th>
                <th className="p-3">Jenis Ujian</th>
                <th className="p-3">Tanggal Pelaksanaan</th>
                <th className="p-3 text-center">Jumlah Soal</th>
                <th className="p-3 text-center">Jawaban Benar</th>
                <th className="p-3 text-center">Nilai</th>
                <th className="p-3 text-center">Keterangan</th>
                <th className="p-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {recentResults.map((item) => (
                <tr key={item.no} className="hover:bg-stone-50/80 dark:hover:bg-slate-800/40 transition-colors">
                  <td className="p-3 text-center text-stone-400 font-bold">{item.no}</td>
                  <td className="p-3 font-bold text-[#19183F] dark:text-white">
                    <span className="mr-2">{item.icon}</span>
                    {item.subject}
                  </td>
                  <td className="p-3 text-stone-600 dark:text-stone-300">{item.type}</td>
                  <td className="p-3 text-stone-600 dark:text-stone-300 font-medium">{item.date}</td>
                  <td className="p-3 text-center text-stone-600 dark:text-stone-300">{item.questions} soal</td>
                  <td className="p-3 text-center font-semibold text-emerald-600">{item.correct}</td>
                  <td className="p-3 text-center">
                    <span className="px-2.5 py-0.5 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-black text-sm">
                      {item.score}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-semibold inline-flex items-center gap-1">
                      <Check className="w-3 h-3" />
                      <span>{item.status}</span>
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <button
                      onClick={() => notify && notify(`Membuka ulasan nilai ${item.subject}: ${item.score}/100`, 'success')}
                      className="px-3 py-1 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-700 dark:text-stone-200 font-semibold cursor-pointer"
                    >
                      Lihat
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Card 3: Latihan Cepat */}
      <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 sm:p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#19183F] dark:text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>Latihan Cepat</span>
            </h2>
            <p className="text-xs text-stone-500">Latihan soal mandiri untuk persiapan ujian</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { subject: 'Matematika', icon: '📐', bg: 'bg-blue-50 dark:bg-blue-950/40 border-blue-200' },
            { subject: 'B. Indonesia', icon: '📚', bg: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200' },
            { subject: 'IPA', icon: '🧪', bg: 'bg-amber-50 dark:bg-amber-950/40 border-amber-200' },
            { subject: 'IPS', icon: '🌏', bg: 'bg-sky-50 dark:bg-sky-950/40 border-sky-200' },
          ].map((item, idx) => (
            <button
              key={idx}
              onClick={() => notify && notify(`Memulai kuis latihan kilat: ${item.subject}`, 'success')}
              className={`p-3.5 rounded-xl border ${item.bg} flex items-center justify-between text-left hover:scale-[1.02] transition-transform cursor-pointer`}
            >
              <div className="flex items-center gap-2.5">
                <span className="text-xl">{item.icon}</span>
                <span className="text-xs font-bold text-stone-800 dark:text-stone-200">
                  Latihan {item.subject}
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-400" />
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Exam Simulator Modal */}
      {activeExamModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#12112E] rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-stone-200 dark:border-stone-700 space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 dark:border-stone-800 pb-3">
              <div>
                <h3 className="font-bold text-[#19183F] dark:text-white text-base">
                  Simulasi CBT: {activeExamModal.subject}
                </h3>
                <p className="text-[11px] text-stone-500">Soal No. 1 dari 20 • Sisa Waktu: 38:42</p>
              </div>
              <button
                onClick={() => setActiveExamModal(null)}
                className="p-1 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-400 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 text-xs font-semibold text-stone-800 dark:text-stone-200">
              Berapakah bentuk paling sederhana dari pecahan 12/16?
            </div>

            <div className="space-y-2 text-xs">
              {['2/3', '3/4', '4/5', '1/2'].map((opt, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedAnswer(i)}
                  className={`w-full p-3 rounded-xl border text-left font-medium transition-all cursor-pointer flex items-center justify-between ${
                    selectedAnswer === i
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 font-bold'
                      : 'border-stone-200 dark:border-stone-700 bg-white dark:bg-stone-800/80 hover:bg-stone-50 text-stone-700 dark:text-stone-300'
                  }`}
                >
                  <span>{String.fromCharCode(65 + i)}. {opt}</span>
                  {selectedAnswer === i && <Check className="w-4 h-4 text-blue-600" />}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => setActiveExamModal(null)}
                className="px-4 py-2 rounded-xl border border-stone-200 dark:border-stone-700 text-xs font-semibold text-stone-600 dark:text-stone-300 hover:bg-stone-50 cursor-pointer"
              >
                Simpan & Keluar
              </button>
              <button
                onClick={() => {
                  setActiveExamModal(null);
                  if (notify) notify('Jawaban tersimpan! Skor simulasi: 100 (Tuntas)', 'success');
                }}
                className="px-4 py-2 rounded-xl bg-[#19183F] hover:bg-[#25235c] text-white text-xs font-semibold cursor-pointer"
              >
                Kirim Jawaban
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   4. STUDENT CANTEEN & WALLET VIEW (KANTIN & DOMPET - M12/M13)
   ========================================================================= */

interface StudentCanteenProps {
  onNavigateTab?: (tabId: any) => void;
  notify?: (msg: string, type?: 'success' | 'error') => void;
}

export function StudentCanteenView({ onNavigateTab, notify }: StudentCanteenProps) {
  const [balance, setBalance] = useState(25000);
  const [activeCategory, setActiveCategory] = useState<'Semua' | 'Makanan' | 'Minuman' | 'Camilan'>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileCartOpen, setIsMobileCartOpen] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({
    'nasi_ayam': 1,
    'roti_keju': 1,
    'susu': 1,
    'teh_manis': 1,
    'mie_goreng': 1,
    'bakso': 1,
    'pisang_goreng': 1,
    'puding_cokelat': 1,
  });

  // Cart state
  const [cart, setCart] = useState<Array<{ id: string; name: string; price: number; qty: number; type: string }>>([
    { id: 'nasi_ayam', name: 'Nasi Ayam', price: 12000, qty: 1, type: 'nasi_ayam' },
    { id: 'susu', name: 'Susu', price: 4000, qty: 2, type: 'susu' },
    { id: 'roti_keju', name: 'Roti Keju', price: 5000, qty: 1, type: 'roti_keju' },
  ]);

  const menuItems = [
    { id: 'nasi_ayam', name: 'Nasi Ayam', price: 12000, category: 'Makanan', type: 'nasi_ayam' },
    { id: 'roti_keju', name: 'Roti Keju', price: 5000, category: 'Camilan', type: 'roti_keju' },
    { id: 'susu', name: 'Susu', price: 4000, category: 'Minuman', type: 'susu' },
    { id: 'teh_manis', name: 'Teh Manis', price: 3000, category: 'Minuman', type: 'teh_manis' },
    { id: 'mie_goreng', name: 'Mie Goreng', price: 10000, category: 'Makanan', type: 'mie_goreng' },
    { id: 'bakso', name: 'Bakso', price: 8000, category: 'Makanan', type: 'bakso' },
    { id: 'pisang_goreng', name: 'Pisang Goreng', price: 4000, category: 'Camilan', type: 'pisang_goreng' },
    { id: 'puding_cokelat', name: 'Puding Cokelat', price: 6000, category: 'Camilan', type: 'puding_cokelat' },
  ];

  const updateItemQty = (id: string, delta: number) => {
    setQuantities(prev => ({
      ...prev,
      [id]: Math.max(1, (prev[id] || 1) + delta)
    }));
  };

  const addToCart = (item: any) => {
    const qtyToAdd = quantities[item.id] || 1;
    setCart(prev => {
      const existing = prev.find(p => p.id === item.id);
      if (existing) {
        return prev.map(p => p.id === item.id ? { ...p, qty: p.qty + qtyToAdd } : p);
      }
      return [...prev, { id: item.id, name: item.name, price: item.price, qty: qtyToAdd, type: item.type }];
    });
    if (notify) notify(`Menambahkan ${qtyToAdd}x ${item.name} ke keranjang`, 'success');
  };

  const updateCartItemQty = (id: string, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id) {
        const newQty = item.qty + delta;
        return newQty > 0 ? { ...item, qty: newQty } : null;
      }
      return item;
    }).filter(Boolean) as any);
  };

  const clearCart = () => {
    setCart([]);
    if (notify) notify('Keranjang belanja dikosongkan', 'success');
  };

  const totalCartPrice = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const totalCartItemsCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const handleCheckout = () => {
    if (cart.length === 0) {
      if (notify) notify('Keranjang Anda masih kosong!', 'error');
      return;
    }
    if (balance < totalCartPrice) {
      if (notify) notify(`Saldo tidak mencukupi (Kurang Rp${(totalCartPrice - balance).toLocaleString('id-ID')})`, 'error');
      return;
    }
    setBalance(prev => prev - totalCartPrice);
    setCart([]);
    setIsMobileCartOpen(false);
    if (notify) notify(`Pembayaran sukses sebesar Rp${totalCartPrice.toLocaleString('id-ID')} dengan Saldo Kartu Siswa!`, 'success');
  };

  const filteredItems = menuItems.filter(item => {
    if (activeCategory !== 'Semua' && item.category !== activeCategory) return false;
    if (searchQuery && !item.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Header Bar with Saldo Badge */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#19183F] dark:text-amber-100 tracking-tight">
            Kantin & Dompet
          </h1>
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Jajan higienis di kantin sekolah dengan sistem dompet non-tunai
          </p>
        </div>

        {/* Saldo Pill */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-900 dark:text-blue-200 font-bold text-xs sm:text-sm shadow-xs self-start sm:self-auto">
          <CreditCard className="w-4 h-4 text-blue-600" />
          <span>Saldo: Rp{balance.toLocaleString('id-ID')}</span>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <button className="px-4 py-2 rounded-xl bg-[#19183F] text-white text-xs font-semibold shrink-0 cursor-pointer shadow-sm">
          Menu Kantin
        </button>
        <button
          onClick={() => notify && notify('Membuka riwayat transaksi kartu', 'success')}
          className="px-4 py-2 rounded-xl bg-white dark:bg-[#12112E] hover:bg-stone-50 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 text-xs font-semibold shrink-0 cursor-pointer"
        >
          Riwayat Transaksi
        </button>
        <button
          onClick={() => {
            setBalance(b => b + 25000);
            if (notify) notify('Top-Up simulasi berhasil: +Rp25.000', 'success');
          }}
          className="px-4 py-2 rounded-xl bg-white dark:bg-[#12112E] hover:bg-stone-50 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 text-xs font-semibold shrink-0 cursor-pointer"
        >
          Top Up Saldo
        </button>
        <button
          onClick={() => notify && notify('Limit harian jajan: Rp30.000 / hari', 'success')}
          className="px-4 py-2 rounded-xl bg-white dark:bg-[#12112E] hover:bg-stone-50 text-stone-700 dark:text-stone-300 border border-stone-200 dark:border-stone-700 text-xs font-semibold shrink-0 cursor-pointer"
        >
          Pengaturan Dompet
        </button>
      </div>

      {/* Search and Category Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-[#12112E] p-3 rounded-2xl border border-stone-200 dark:border-stone-800">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {(['Semua', 'Makanan', 'Minuman', 'Camilan'] as const).map(cat => {
            const count = cat === 'Semua' ? 8 : cat === 'Makanan' ? 4 : 2;
            const isActive = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-48">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari menu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 text-stone-800 dark:text-stone-100 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Main Grid: Food Catalog (8 on lg) vs Cart Panel (4 on lg) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Food Items Catalog */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            {filteredItems.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-3 flex flex-col items-center justify-between text-center shadow-xs hover:shadow-md transition-shadow"
              >
                <div className="w-20 h-20 flex items-center justify-center my-1">
                  <FoodIllustration type={item.type} className="w-18 h-18" />
                </div>
                <div className="w-full mt-2">
                  <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-stone-100 truncate">
                    {item.name}
                  </h3>
                  <div className="text-xs font-black text-amber-600 dark:text-amber-400 mt-0.5">
                    Rp{item.price.toLocaleString('id-ID')}
                  </div>
                </div>

                {/* Stepper [- 1 +] and [Tambah] */}
                <div className="w-full mt-3 space-y-1.5">
                  <div className="flex items-center justify-center gap-2 border border-stone-200 dark:border-stone-700 rounded-lg py-1 px-2 bg-stone-50 dark:bg-stone-900">
                    <button
                      onClick={() => updateItemQty(item.id, -1)}
                      className="text-stone-500 hover:text-stone-800 p-0.5 cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold w-4 text-center">
                      {quantities[item.id] || 1}
                    </span>
                    <button
                      onClick={() => updateItemQty(item.id, 1)}
                      className="text-stone-500 hover:text-stone-800 p-0.5 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <button
                    onClick={() => addToCart(item)}
                    className="w-full py-1.5 rounded-lg bg-[#19183F] hover:bg-[#25235c] text-white text-[11px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <ShoppingCart className="w-3 h-3" />
                    <span>Tambah</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Panel: Keranjang (Desktop) */}
        <div className="hidden lg:block lg:col-span-4">
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-bold text-[#19183F] dark:text-white">
                  Keranjang ({totalCartItemsCount})
                </h3>
              </div>
              <button
                onClick={clearCart}
                className="text-[11px] text-stone-400 hover:text-red-500 cursor-pointer"
              >
                Kosongkan
              </button>
            </div>

            {/* Cart Items List */}
            {cart.length === 0 ? (
              <div className="text-center py-8 text-stone-400 text-xs">
                Keranjang masih kosong
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((c) => (
                  <div key={c.id} className="flex items-center justify-between text-xs gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-stone-50 dark:bg-stone-800 flex items-center justify-center shrink-0">
                        <FoodIllustration type={c.type} className="w-7 h-7" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-stone-800 dark:text-stone-200 truncate">{c.name}</div>
                        <div className="text-[10px] text-stone-500">Rp{c.price.toLocaleString('id-ID')}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1 border border-stone-200 dark:border-stone-700 rounded-md px-1.5 py-0.5">
                        <button onClick={() => updateCartItemQty(c.id, -1)} className="text-stone-400 cursor-pointer">
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <span className="text-[11px] font-bold w-3 text-center">{c.qty}</span>
                        <button onClick={() => updateCartItemQty(c.id, 1)} className="text-stone-400 cursor-pointer">
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>
                      <span className="font-bold text-stone-800 dark:text-stone-200 text-right w-16">
                        Rp{(c.price * c.qty).toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Total */}
            <div className="pt-3 border-t border-stone-100 dark:border-stone-800 space-y-3">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <span className="text-stone-500">Total ({totalCartItemsCount} item)</span>
                <span className="font-black text-[#19183F] dark:text-white text-base">
                  Rp{totalCartPrice.toLocaleString('id-ID')}
                </span>
              </div>

              <button
                onClick={handleCheckout}
                disabled={cart.length === 0}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all"
              >
                <CreditCard className="w-4 h-4" />
                <span>Bayar dengan Saldo (Rp{totalCartPrice.toLocaleString('id-ID')})</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Sticky Bottom Bar for Mobile View */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-16 left-3 right-3 z-40 bg-[#19183F] text-white p-3 rounded-2xl shadow-2xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-amber-300" />
            <div className="text-xs">
              <div className="font-bold">Total: Rp{totalCartPrice.toLocaleString('id-ID')}</div>
              <div className="text-[10px] text-stone-300">{totalCartItemsCount} item di keranjang</div>
            </div>
          </div>
          <button
            onClick={() => setIsMobileCartOpen(true)}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
          >
            Lihat Keranjang
          </button>
        </div>
      )}

      {/* Mobile Cart Bottom Sheet Modal */}
      {isMobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end justify-center">
          <div className="bg-white dark:bg-[#12112E] w-full max-w-md rounded-t-3xl p-5 shadow-2xl border-t border-stone-200 dark:border-stone-800 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-stone-100 dark:border-stone-800">
              <h3 className="font-bold text-[#19183F] dark:text-white text-base">
                Keranjang Belanja ({totalCartItemsCount})
              </h3>
              <button onClick={() => setIsMobileCartOpen(false)} className="p-1 text-stone-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {cart.map((c) => (
                <div key={c.id} className="flex items-center justify-between text-xs gap-2">
                  <div className="flex items-center gap-2">
                    <FoodIllustration type={c.type} className="w-8 h-8" />
                    <div>
                      <div className="font-bold text-stone-800 dark:text-stone-200">{c.name}</div>
                      <div className="text-[10px] text-stone-500">Rp{c.price.toLocaleString('id-ID')}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1 border border-stone-200 rounded-md px-1.5 py-0.5">
                      <button onClick={() => updateCartItemQty(c.id, -1)}><Minus className="w-2.5 h-2.5" /></button>
                      <span className="font-bold text-xs">{c.qty}</span>
                      <button onClick={() => updateCartItemQty(c.id, 1)}><Plus className="w-2.5 h-2.5" /></button>
                    </div>
                    <span className="font-bold">Rp{(c.price * c.qty).toLocaleString('id-ID')}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-stone-100 dark:border-stone-800 space-y-3">
              <div className="flex items-center justify-between font-bold text-sm">
                <span>Total Bayar:</span>
                <span className="text-blue-600 text-base">Rp{totalCartPrice.toLocaleString('id-ID')}</span>
              </div>
              <button
                onClick={handleCheckout}
                className="w-full py-3 rounded-xl bg-blue-600 text-white font-bold text-xs flex items-center justify-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                <span>Bayar dengan Saldo Kartu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Summary Cards (3 Columns like mockup) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        {/* Col 1: Riwayat Transaksi Terakhir */}
        <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-stone-100 dark:border-stone-800 mb-2.5">
            <h3 className="font-bold text-[#19183F] dark:text-white">Riwayat Transaksi Terakhir</h3>
            <span className="text-[11px] text-blue-600 cursor-pointer">Lihat Semua &gt;</span>
          </div>
          <div className="space-y-2">
            {[
              { time: 'Hari ini, 09:28', name: 'Pembelian Kantin (3 item)', amount: '-Rp25.000', isNeg: true },
              { time: 'Kemarin, 13:10', name: 'Top Up Saldo (VA)', amount: '+Rp50.000', isNeg: false },
              { time: '21 Jan, 10:05', name: 'Pembelian Kantin (2 item)', amount: '-Rp16.000', isNeg: true },
              { time: '20 Jan, 12:30', name: 'Pembelian Kantin (1 item)', amount: '-Rp5.000', isNeg: true },
            ].map((t, idx) => (
              <div key={idx} className="flex items-center justify-between py-1 border-b border-stone-50 dark:border-stone-800/40 last:border-0">
                <div>
                  <div className="font-semibold text-stone-800 dark:text-stone-200">{t.name}</div>
                  <div className="text-[10px] text-stone-400">{t.time}</div>
                </div>
                <span className={`font-bold ${t.isNeg ? 'text-red-500' : 'text-emerald-500'}`}>
                  {t.amount}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Col 2: Jadwal Pelajaran Hari Ini */}
        <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-stone-100 dark:border-stone-800 mb-2.5">
            <h3 className="font-bold text-[#19183F] dark:text-white">Jadwal Pelajaran Hari Ini</h3>
            <span className="text-[10px] text-stone-400">Selasa</span>
          </div>
          <div className="space-y-2">
            {[
              { time: '07:00 – 07:35', subject: 'Matematika', room: 'R. 3A' },
              { time: '07:35 – 08:10', subject: 'Bahasa Indonesia', room: 'R. 3A' },
              { time: '08:30 – 09:05', subject: 'IPA', room: 'Lab IPA' },
              { time: '09:05 – 09:40', subject: 'PPKn', room: 'R. 3A' },
              { time: '10:00 – 10:35', subject: 'PJOK', room: 'Lapangan' },
            ].map((j, idx) => (
              <div key={idx} className="flex items-center justify-between py-1 border-b border-stone-50 dark:border-stone-800/40 last:border-0">
                <span className="font-mono text-stone-400 text-[11px]">{j.time}</span>
                <span className="font-semibold text-stone-800 dark:text-stone-200">{j.subject}</span>
                <span className="px-1.5 py-0.5 rounded-md bg-stone-100 dark:bg-stone-800 text-[10px] text-stone-600 dark:text-stone-300">{j.room}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Col 3: Pengumuman & Info Kantin */}
        <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm text-xs space-y-3">
          <div>
            <div className="flex items-center justify-between pb-1 border-b border-stone-100 dark:border-stone-800 mb-2">
              <h3 className="font-bold text-[#19183F] dark:text-white">Pengumuman Sekolah</h3>
              <span className="text-[11px] text-blue-600 cursor-pointer">Lihat Semua &gt;</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-stone-800 dark:text-stone-200">Jadwal Ujian Tengah Semester</span>
                <span className="text-[10px] text-stone-400">24 Jan</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-semibold text-stone-800 dark:text-stone-200">Kegiatan Jumat Bersih</span>
                <span className="text-[10px] text-stone-400">22 Jan</span>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-stone-100 dark:border-stone-800">
            <h4 className="font-bold text-stone-700 dark:text-stone-300 mb-1.5">Info Kantin</h4>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/60 text-[11px] flex items-center justify-between text-emerald-900 dark:text-emerald-200">
              <span className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span>Buka: 06:30 – 14:00</span>
              </span>
              <span className="font-bold">8 menu tersedia</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   5. STUDENT LIBRARY VIEW (PUSTAKA & ASET - M17/M18)
   ========================================================================= */

interface StudentLibraryProps {
  onNavigateTab?: (tabId: any) => void;
  notify?: (msg: string, type?: 'success' | 'error') => void;
}

export function StudentLibraryView({ onNavigateTab, notify }: StudentLibraryProps) {
  const [activeCategory, setActiveCategory] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [myLoans, setMyLoans] = useState([
    { id: 'langit', title: 'Langit Malam', borrowedDate: '4 Nov 2024', dueDate: '18 Nov 2024' },
    { id: 'tumbuhan', title: 'Tumbuhan Berguna', borrowedDate: '6 Nov 2024', dueDate: '20 Nov 2024' },
  ]);

  const books = [
    {
      id: 'kebun',
      title: 'Petualangan di Kebun',
      author: 'Rina Kusuma',
      year: '2024',
      pages: '48 hlm',
      tags: ['Cerita', 'Lingkungan'],
      available: '6 dari 8',
      category: 'Cerita',
    },
    {
      id: 'langit',
      title: 'Langit Malam',
      author: 'Budi Santoso',
      year: '2023',
      pages: '64 hlm',
      tags: ['Sains', 'Astronomi'],
      available: '4 dari 5',
      category: 'Sains',
    },
    {
      id: 'nusantara',
      title: 'Cerita Nusantara',
      author: 'Sari Wijaya',
      year: '2022',
      pages: '56 hlm',
      tags: ['Cerita', 'Budaya'],
      available: '8 dari 10',
      category: 'Cerita',
    },
    {
      id: 'hewan',
      title: 'Hewan di Sekitar Kita',
      author: 'Andi Pratama',
      year: '2024',
      pages: '52 hlm',
      tags: ['Pengetahuan', 'Hewan'],
      available: '5 dari 6',
      category: 'Pengetahuan',
    },
    {
      id: 'tumbuhan',
      title: 'Tumbuhan Berguna',
      author: 'Lestari Anggraini',
      year: '2023',
      pages: '48 hlm',
      tags: ['Pengetahuan', 'IPA'],
      available: '7 dari 8',
      category: 'Pengetahuan',
    },
    {
      id: 'pahlawan',
      title: 'Pahlawan Indonesia',
      author: 'Dedi Rahman',
      year: '2022',
      pages: '72 hlm',
      tags: ['Sejarah', 'Nasional'],
      available: '3 dari 5',
      category: 'Sejarah',
    },
    {
      id: 'matematika',
      title: 'Matematika Seru',
      author: 'Nadia Fitri',
      year: '2024',
      pages: '60 hlm',
      tags: ['Pengetahuan', 'Matematika'],
      available: '9 dari 10',
      category: 'Pengetahuan',
    },
    {
      id: 'bumi',
      title: 'Menjaga Bumi Kita',
      author: 'Hadi Saputra',
      year: '2023',
      pages: '56 hlm',
      tags: ['Pengetahuan', 'Lingkungan'],
      available: '6 dari 8',
      category: 'Pengetahuan',
    },
  ];

  const handleBorrow = (book: any) => {
    if (myLoans.some(b => b.id === book.id)) {
      if (notify) notify(`Buku "${book.title}" sudah ada dalam daftar peminjaman aktif Anda!`, 'error');
      return;
    }
    const newLoan = {
      id: book.id,
      title: book.title,
      borrowedDate: 'Hari ini',
      dueDate: '24 Nov 2024',
    };
    setMyLoans(prev => [newLoan, ...prev]);
    if (notify) notify(`Berhasil meminjam buku "${book.title}". Jatuh tempo 24 Nov 2024.`, 'success');
  };

  const filteredBooks = books.filter(b => {
    if (activeCategory !== 'Semua' && b.category !== activeCategory) return false;
    if (searchQuery && !b.title.toLowerCase().includes(searchQuery.toLowerCase()) && !b.author.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#19183F] dark:text-amber-100 tracking-tight">
          Pustaka & Aset
        </h1>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          Katalog perpustakaan digital, peminjaman buku, dan aset inventaris sekolah
        </p>
      </div>

      {/* Search Bar + Filters */}
      <div className="bg-white dark:bg-[#12112E] p-3.5 rounded-2xl border border-stone-200 dark:border-stone-800 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-2">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari judul buku, penulis, atau topik..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 text-stone-800 dark:text-stone-100 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            />
          </div>
          <button
            onClick={() => notify && notify(`Mencari buku: ${searchQuery || 'semua'}`, 'success')}
            className="w-full sm:w-auto px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
          >
            Cari
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar text-xs">
          {[
            { label: 'Semua', count: 128 },
            { label: 'Cerita', count: 42 },
            { label: 'Pengetahuan', count: 28 },
            { label: 'Sains', count: 18 },
            { label: 'Sejarah', count: 12 },
            { label: 'Agama', count: 10 },
          ].map((cat) => {
            const isActive = activeCategory === cat.label;
            return (
              <button
                key={cat.label}
                onClick={() => setActiveCategory(cat.label)}
                className={`px-3 py-1.5 rounded-lg font-semibold shrink-0 cursor-pointer transition-colors ${
                  isActive
                    ? 'bg-amber-400 text-stone-900 font-bold'
                    : 'bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 hover:bg-stone-200'
                }`}
              >
                {cat.label} ({cat.count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Catalog (8 on lg) vs Companion Column (4 on lg) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Book Catalog Cards */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-stone-100 dark:border-stone-800">
              <h2 className="text-sm sm:text-base font-bold text-[#19183F] dark:text-white flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#B48228]" />
                <span>Katalog Buku ({filteredBooks.length} dari 128)</span>
              </h2>
              <div className="flex items-center gap-1 text-xs text-stone-400">
                <span>Tampilan:</span>
                <button className="p-1 rounded-md bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-200"><LayoutGrid className="w-3.5 h-3.5" /></button>
                <button className="p-1 rounded-md text-stone-400"><List className="w-3.5 h-3.5" /></button>
              </div>
            </div>

            {/* 2-Column Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {filteredBooks.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-2xl border border-stone-100 dark:border-stone-800 bg-stone-50/50 dark:bg-stone-900/30 flex items-start gap-3 hover:shadow-xs transition-shadow"
                >
                  <BookCoverIllustration bookId={b.id} className="w-16 h-22 shrink-0" />
                  <div className="min-w-0 flex-1 flex flex-col justify-between h-full">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-stone-100 truncate">
                          {b.title}
                        </h3>
                        <Bookmark className="w-3.5 h-3.5 text-stone-400 hover:text-amber-500 cursor-pointer shrink-0" />
                      </div>
                      <div className="text-[10px] text-stone-500 dark:text-stone-400 truncate mt-0.5">
                        {b.author} • {b.year} • {b.pages}
                      </div>
                      <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                        {b.tags.map((t, idx) => (
                          <span key={idx} className="px-1.5 py-0.5 rounded-md bg-stone-200/60 dark:bg-stone-800 text-[9px] font-semibold text-stone-600 dark:text-stone-300">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2 mt-1 border-t border-stone-200/60 dark:border-stone-800">
                      <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                        <Check className="w-2.5 h-2.5" />
                        <span>Tersedia: {b.available}</span>
                      </span>
                      <button
                        onClick={() => handleBorrow(b)}
                        className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer transition-colors"
                      >
                        Pinjam
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Companion Panels */}
        <div className="lg:col-span-4 space-y-4">
          {/* Card 1: Peminjaman Saya */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-amber-600" />
                <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-white">
                  Peminjaman Saya ({myLoans.length})
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-blue-600 cursor-pointer">Lihat Semua &gt;</span>
            </div>

            <div className="space-y-2.5 text-xs">
              {myLoans.map((loan) => (
                <div key={loan.id} className="p-2.5 rounded-xl bg-stone-50 dark:bg-stone-800/60 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <BookCoverIllustration bookId={loan.id} className="w-9 h-12 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-stone-800 dark:text-stone-200 truncate">{loan.title}</div>
                      <div className="text-[10px] text-stone-500">Dipinjam: {loan.borrowedDate}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                      Jatuh tempo
                    </span>
                    <div className="text-[10px] text-stone-600 dark:text-stone-300 font-semibold mt-0.5">{loan.dueDate}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Jadwal Jatuh Tempo */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-3 pb-2 border-b border-stone-100 dark:border-stone-800">
              <Calendar className="w-4 h-4 text-amber-600" />
              <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-white">
                Jadwal Jatuh Tempo (3 berikutnya)
              </h3>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-stone-50 dark:border-stone-800/40">
                <span className="font-semibold text-stone-800 dark:text-stone-200">Langit Malam</span>
                <span className="text-amber-600 font-bold">18 Nov 2024</span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-stone-50 dark:border-stone-800/40">
                <span className="font-semibold text-stone-800 dark:text-stone-200">Tumbuhan Berguna</span>
                <span className="text-amber-600 font-bold">20 Nov 2024</span>
              </div>
              <div className="flex items-center justify-between py-1">
                <span className="font-semibold text-stone-800 dark:text-stone-200">Pahlawan Indonesia</span>
                <span className="text-amber-600 font-bold">25 Nov 2024</span>
              </div>
            </div>
          </div>

          {/* Card 3: Ringkasan Pustaka (4 Stat Tiles) */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-white mb-3">
              Ringkasan Pustaka
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 text-center">
                <BookOpen className="w-4 h-4 text-blue-600 mx-auto mb-1" />
                <div className="text-sm font-black text-[#19183F] dark:text-blue-200">128</div>
                <div className="text-[10px] text-stone-500">Total Buku</div>
              </div>
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 text-center">
                <Layers className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
                <div className="text-sm font-black text-emerald-900 dark:text-emerald-200">8</div>
                <div className="text-[10px] text-stone-500">Dipinjam</div>
              </div>
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-100 text-center">
                <User className="w-4 h-4 text-amber-600 mx-auto mb-1" />
                <div className="text-sm font-black text-amber-900 dark:text-amber-200">342</div>
                <div className="text-[10px] text-stone-500">Anggota</div>
              </div>
              <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-100 text-center">
                <CheckCircle2 className="w-4 h-4 text-sky-600 mx-auto mb-1" />
                <div className="text-sm font-black text-sky-900 dark:text-sky-200">94%</div>
                <div className="text-[10px] text-stone-500">Ketersediaan</div>
              </div>
            </div>
          </div>

          {/* Card 4: Aksi Cepat */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm space-y-2">
            <h3 className="text-xs sm:text-sm font-bold text-[#19183F] dark:text-white mb-2">
              Aksi Cepat
            </h3>
            <button
              onClick={() => notify && notify('Membuka formulir pengajuan peminjaman baru', 'success')}
              className="w-full py-2 px-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 text-blue-900 dark:text-blue-200 text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-blue-600" />
              <span>Ajukan Peminjaman</span>
            </button>
            <button
              onClick={() => notify && notify('Pemindai barcode kamera dibuka', 'success')}
              className="w-full py-2 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-900 dark:text-emerald-200 text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              <span>Scan Kode Buku</span>
            </button>
            <button
              onClick={() => notify && notify('Menampilkan daftar sarana & aset sekolah', 'success')}
              className="w-full py-2 px-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-amber-900 dark:text-amber-200 text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Building className="w-3.5 h-3.5 text-amber-600" />
              <span>Lihat Aset Sekolah</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* =========================================================================
   6. STUDENT TEMAN BELAJAR VIEW (PORTAL & AI MERDEKA - M21/M22/M29)
   ========================================================================= */

interface StudentTemanBelajarProps {
  onNavigateTab?: (tabId: any) => void;
  notify?: (msg: string, type?: 'success' | 'error') => void;
}

export function StudentTemanBelajarView({ onNavigateTab, notify }: StudentTemanBelajarProps) {
  const [activeTopic, setActiveTopic] = useState('Teman Belajar');
  const [inputText, setInputText] = useState('');
  const [searchTopic, setSearchTopic] = useState('');

  // Chat messages matching reference mockup
  const [messages, setMessages] = useState<Array<{ sender: 'bot' | 'student'; text: string; time: string }>>([
    { sender: 'bot', text: 'Halo, Kenji! Ada yang ingin kamu pelajari hari ini?', time: '09:15' },
    { sender: 'student', text: 'Aku ingin tahu mengapa daun berwarna hijau.', time: '09:16' },
    { sender: 'bot', text: 'Daun berwarna hijau karena mengandung klorofil, yaitu zat hijau yang menyerap cahaya matahari.', time: '09:18' },
    { sender: 'student', text: 'Apa fungsi klorofil?', time: '09:19' },
    { sender: 'bot', text: 'Klorofil membantu tumbuhan membuat makanan melalui fotosintesis.', time: '09:21' },
    { sender: 'student', text: 'Bisa beri rangkuman singkatnya?', time: '09:24' },
    { sender: 'bot', text: 'Rangkuman: daun hijau karena klorofil. Klorofil menyerap cahaya matahari dan membantu fotosintesis untuk membuat makanan.', time: '09:24' },
  ]);

  const topics = [
    { id: 'bot', name: 'Teman Belajar', desc: 'Daun berwarna hijau...', time: '09:24', icon: '🤖' },
    { id: 'math', name: 'Matematika', desc: 'Ayo latihan pecahan.', time: '08:48', icon: '📐' },
    { id: 'indo', name: 'Bahasa Indonesia', desc: 'Kata baku: aktif.', time: 'Kemarin', icon: '📖' },
    { id: 'ipa', name: 'IPA', desc: 'Fotosintesis itu...', time: 'Kemarin', icon: '🌱' },
    { id: 'ips', name: 'IPS', desc: 'Peta Indonesia...', time: 'Sen, 20/01', icon: '🌍' },
    { id: 'btik', name: 'BTIK', desc: 'Tips membuat slide.', time: 'Sen, 20/01', icon: '💻' },
  ];

  const handleSendMessage = () => {
    if (!inputText.trim()) return;
    const userText = inputText.trim();
    const currentTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    
    // Append student message
    setMessages(prev => [...prev, { sender: 'student', text: userText, time: currentTime }]);
    setInputText('');

    // Generate friendly, cheerful educational answer
    setTimeout(() => {
      let botResponse = `Pertanyaan yang bagus sekali, Kenji! Tentang "${userText}": Mari kita pelajari bersama dengan riang gembira.`;
      const lower = userText.toLowerCase();
      if (lower.includes('pecahan')) {
        botResponse = 'Pecahan terdiri dari pembilang di atas dan penyebut di bawah. Misalnya 1/2 kue berarti 1 potong dari total 2 potong yang sama besar!';
      } else if (lower.includes('fotosintesis') || lower.includes('tumbuhan')) {
        botResponse = 'Fotosintesis membutuhkan cahaya matahari, air dari tanah, dan karbon dioksida dari udara, lalu menghasilkan oksigen segar dan makanan!';
      } else if (lower.includes('tugas') || lower.includes('pr')) {
        botResponse = 'Kamu punya PR Matematika Latihan Pecahan untuk dikumpulkan besok pukul 20.00 WIB. Mau aku bantu jelaskan rumus-rumusnya?';
      }

      setMessages(prev => [...prev, {
        sender: 'bot',
        text: botResponse,
        time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      }]);
    }, 600);
  };

  return (
    <div className="space-y-4">
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-serif font-bold text-[#19183F] dark:text-amber-100 tracking-tight">
          Teman Belajar
        </h1>
        <p className="text-xs text-stone-500 dark:text-stone-400">
          Asisten pintar AI Merdeka ramah anak untuk diskusi materi SD dan panduan belajar
        </p>
      </div>

      {/* 3-Column Layout: Left Topics (3), Center Chat (6), Right Profile/Stats (3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Topics List (3 cols on lg) */}
        <div className="lg:col-span-3 bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-3 shadow-sm space-y-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Cari percakapan..."
              value={searchTopic}
              onChange={(e) => setSearchTopic(e.target.value)}
              className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 text-stone-800 dark:text-stone-100 focus:outline-hidden"
            />
          </div>

          <div className="space-y-1 text-xs">
            {topics.map((t) => {
              const isActive = activeTopic === t.name;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTopic(t.name)}
                  className={`w-full p-2.5 rounded-xl text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800'
                      : 'hover:bg-stone-50 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xl shrink-0">{t.icon}</span>
                    <div className="min-w-0">
                      <div className="font-bold text-[#19183F] dark:text-stone-100 truncate">{t.name}</div>
                      <div className="text-[10px] text-stone-500 truncate">{t.desc}</div>
                    </div>
                  </div>
                  <span className="text-[9px] text-stone-400 shrink-0">{t.time}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Column: Live Chat Room (6 cols on lg) */}
        <div className="lg:col-span-6 bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 shadow-sm flex flex-col h-[580px] overflow-hidden">
          {/* Chat Header */}
          <div className="p-3.5 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between bg-[#FBF8F1] dark:bg-[#161538]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-950 flex items-center justify-center text-lg">
                🤖
              </div>
              <div>
                <h3 className="font-bold text-xs sm:text-sm text-[#19183F] dark:text-white">
                  Teman Belajar
                </h3>
                <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>Online</span>
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-stone-400">
              <Sparkles className="w-4 h-4 text-[#B48228]" />
            </div>
          </div>

          {/* Chat Messages Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-[#FDFBF7] dark:bg-[#12112E]">
            {messages.map((m, idx) => {
              const isBot = m.sender === 'bot';
              return (
                <div
                  key={idx}
                  className={`flex items-start gap-2.5 ${isBot ? '' : 'flex-row-reverse'}`}
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm shrink-0 bg-stone-100 dark:bg-stone-800">
                    {isBot ? '🤖' : '👦'}
                  </div>

                  <div className={`max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed shadow-xs ${
                    isBot
                      ? 'bg-white dark:bg-[#1c1a48] text-stone-800 dark:text-stone-200 border border-stone-200/80 dark:border-stone-700/80 rounded-tl-xs'
                      : 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-950 dark:text-emerald-100 border border-emerald-300 dark:border-emerald-800 rounded-tr-xs'
                  }`}>
                    <p>{m.text}</p>
                    <div className={`text-[9px] mt-1 text-stone-400 flex items-center gap-1 ${isBot ? 'justify-start' : 'justify-end'}`}>
                      <span>{m.time}</span>
                      {!isBot && <Check className="w-2.5 h-2.5 text-emerald-600" />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chat Input Bar */}
          <div className="p-3 border-t border-stone-100 dark:border-stone-800 bg-white dark:bg-[#12112E] flex items-center gap-2">
            <button
              onClick={() => notify && notify('Lampiran gambar / catatan tugas', 'success')}
              className="p-2 rounded-xl text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
            >
              <Paperclip className="w-4 h-4" />
            </button>
            <input
              type="text"
              placeholder="Tulis pertanyaanmu..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              className="flex-1 px-3 py-2 text-xs rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-900 text-stone-800 dark:text-stone-100 focus:outline-hidden focus:ring-1 focus:ring-blue-500"
            />
            <button
              onClick={handleSendMessage}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors shadow-sm"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim</span>
            </button>
          </div>
        </div>

        {/* Right Column: Profil Siswa & Stats (3 cols on lg) */}
        <div className="lg:col-span-3 space-y-4">
          {/* Profil Siswa Card */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-xs font-bold text-stone-400 uppercase tracking-wider">Profil Siswa</h3>
              <button className="text-stone-400 hover:text-stone-600 cursor-pointer text-xs">✎</button>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-amber-400 to-yellow-300 flex items-center justify-center text-xl shadow-xs">
                👦
              </div>
              <div>
                <h4 className="font-bold text-sm text-[#19183F] dark:text-white">Kenji Pratama</h4>
                <div className="text-[11px] text-stone-500">Kelas 5A | NIS 231045</div>
              </div>
            </div>
          </div>

          {/* Jadwal Hari Ini */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm text-xs">
            <div className="flex items-center gap-1.5 font-bold text-[#19183F] dark:text-white mb-2 pb-1.5 border-b border-stone-100 dark:border-stone-800">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span>Jadwal Hari Ini — Sel, 21 Jan 2025</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono text-stone-400">07.00 – 07.35</span>
                <span className="font-semibold text-stone-800 dark:text-stone-200">IPA — Fotosintesis</span>
                <span className="text-emerald-500 font-bold">✓</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono text-stone-400">07.40 – 08.15</span>
                <span className="font-semibold text-stone-800 dark:text-stone-200">Matematika — Pecahan</span>
                <span className="text-stone-300">○</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono text-stone-400">08.20 – 08.55</span>
                <span className="font-semibold text-stone-800 dark:text-stone-200">B. Indonesia — Eksplanasi</span>
                <span className="text-stone-300">○</span>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono text-stone-400">09.10 – 09.45</span>
                <span className="font-semibold text-stone-800 dark:text-stone-200">IPS — Kenampakan Alam</span>
                <span className="text-stone-300">○</span>
              </div>
            </div>
          </div>

          {/* Tugas & Ujian */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm text-xs">
            <div className="flex items-center justify-between font-bold text-[#19183F] dark:text-white mb-2 pb-1.5 border-b border-stone-100 dark:border-stone-800">
              <div className="flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-amber-600" />
                <span>Tugas & Ujian</span>
              </div>
              <span className="text-[10px] text-blue-600 cursor-pointer">Lihat semua &gt;</span>
            </div>
            <div className="space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span>PR IPA: Rangkuman fotosintesis</span>
                <span className="text-emerald-600 font-bold">Selesai</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Tugas Matematika: Latihan pecahan</span>
                <span className="text-amber-600 font-bold">Besok</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Kuis Bahasa Indonesia</span>
                <span className="text-stone-400">Jum, 24 Jan</span>
              </div>
            </div>
          </div>

          {/* Progress Belajar */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm text-xs space-y-2">
            <div className="flex items-center justify-between font-bold text-[#19183F] dark:text-white pb-1 border-b border-stone-100 dark:border-stone-800">
              <span>Progress Belajar (Jan 2025)</span>
              <span className="text-[10px] text-blue-600 cursor-pointer">Lihat detail &gt;</span>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-stone-600 dark:text-stone-300">IPA</span>
                <span className="font-bold text-emerald-600">92%</span>
              </div>
              <div className="w-full bg-stone-100 dark:bg-stone-800 h-2 rounded-full overflow-hidden">
                <div className="bg-emerald-500 h-full rounded-full" style={{ width: '92%' }} />
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-stone-600 dark:text-stone-300">Matematika</span>
                <span className="font-bold text-blue-600">86%</span>
              </div>
              <div className="w-full bg-stone-100 dark:bg-stone-800 h-2 rounded-full overflow-hidden">
                <div className="bg-blue-500 h-full rounded-full" style={{ width: '86%' }} />
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="text-stone-600 dark:text-stone-300">Bahasa Indonesia</span>
                <span className="font-bold text-amber-600">88%</span>
              </div>
              <div className="w-full bg-stone-100 dark:bg-stone-800 h-2 rounded-full overflow-hidden">
                <div className="bg-amber-500 h-full rounded-full" style={{ width: '88%' }} />
              </div>
            </div>
          </div>

          {/* Akses Cepat */}
          <div className="bg-white dark:bg-[#12112E] rounded-2xl border border-stone-200 dark:border-stone-800 p-4 shadow-sm">
            <h3 className="text-xs font-bold text-[#19183F] dark:text-white mb-2.5">Akses Cepat</h3>
            <div className="grid grid-cols-4 gap-1.5">
              <button
                onClick={() => onNavigateTab && onNavigateTab('lms')}
                className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/60 hover:bg-emerald-50 text-center cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
                <span className="text-[9px] font-bold block text-stone-700 dark:text-stone-300">Materi</span>
              </button>
              <button
                onClick={() => notify && notify('Membuka video edukasi interaktif', 'success')}
                className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/60 hover:bg-blue-50 text-center cursor-pointer"
              >
                <Laptop className="w-4 h-4 text-blue-600 mx-auto mb-1" />
                <span className="text-[9px] font-bold block text-stone-700 dark:text-stone-300">Video</span>
              </button>
              <button
                onClick={() => onNavigateTab && onNavigateTab('cbt')}
                className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/60 hover:bg-amber-50 text-center cursor-pointer"
              >
                <FileText className="w-4 h-4 text-amber-600 mx-auto mb-1" />
                <span className="text-[9px] font-bold block text-stone-700 dark:text-stone-300">Latihan</span>
              </button>
              <button
                onClick={() => notify && notify('Peringkat kelas: Juara 3 Umum', 'success')}
                className="p-2 rounded-xl bg-stone-50 dark:bg-stone-800/60 hover:bg-yellow-50 text-center cursor-pointer"
              >
                <Award className="w-4 h-4 text-yellow-600 mx-auto mb-1" />
                <span className="text-[9px] font-bold block text-stone-700 dark:text-stone-300">Peringkat</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

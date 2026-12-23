import React, { useEffect, useMemo, useState } from 'react';
import type { TabId } from '../app/navigation.ts';
import {
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  Briefcase,
  Building2,
  Bus,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  FileCheck2,
  Globe,
  GraduationCap,
  HeartHandshake,
  HeartPulse,
  LayoutGrid,
  Link2,
  List,
  Layers,
  Megaphone,
  PauseCircle,
  Plug,
  Puzzle,
  Search,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';

export interface RegistryModule {
  code: string;
  name: string;
  category: string;
  phase: number;
  status: string;
  description: string;
  dependencies: string[];
}

interface IntegrationAdapter {
  id: string;
  name: string;
  category: string;
  state: 'CONFIGURED_SANDBOX' | 'CONFIGURED_UNVERIFIED' | 'DEMO_ONLY' | 'NOT_CONFIGURED' | string;
  mode?: string;
  notes?: string;
}

export interface ModuleCatalogViewProps {
  token: string;
  schoolName?: string;
  modules: RegistryModule[];
  planModules: string[];
  canUseAI?: boolean;
  canAccessTab?: (tab: TabId) => boolean;
  onNavigateTab?: (tab: TabId) => void;
  onOpenWorkspaceSettings: () => void;
  onOpenAI?: (context: string) => void;
}

type CategoryGroup = 'ALL' | 'AKADEMIK' | 'KEUANGAN' | 'KESISWAAN' | 'TATA_KELOLA';

interface LocalizedMeta {
  title: string;
  desc: string;
  group: Exclude<CategoryGroup, 'ALL'>;
  groupLabel: string;
  priority: number;
  tab?: TabId;
  icon: typeof GraduationCap;
  iconTone: string;
}

const MODULE_META: Record<string, LocalizedMeta> = {
  M09: {
    title: 'Pembelajaran',
    desc: 'LMS, materi, tugas, dan kelas digital.',
    group: 'AKADEMIK',
    groupLabel: 'Akademik & Belajar',
    priority: 1,
    tab: 'lms',
    icon: GraduationCap,
    iconTone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
  M10: {
    title: 'Ujian',
    desc: 'CBT, bank soal, dan penilaian digital.',
    group: 'AKADEMIK',
    groupLabel: 'Akademik & Belajar',
    priority: 2,
    tab: 'cbt',
    icon: ClipboardCheck,
    iconTone: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
  },
  M08: {
    title: 'Nilai',
    desc: 'Pengolahan nilai, rapor, dan analisis.',
    group: 'AKADEMIK',
    groupLabel: 'Akademik & Belajar',
    priority: 3,
    tab: 'grading',
    icon: BarChart3,
    iconTone: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  },
  M05: {
    title: 'Siswa',
    desc: 'Data siswa, mutasi, dan buku induk.',
    group: 'KESISWAAN',
    groupLabel: 'Kesiswaan & Layanan',
    priority: 4,
    tab: 'students',
    icon: Users,
    iconTone: 'bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300',
  },
  M07: {
    title: 'Presensi',
    desc: 'Kehadiran siswa, guru, dan rekap harian.',
    group: 'AKADEMIK',
    groupLabel: 'Akademik & Belajar',
    priority: 5,
    tab: 'attendance',
    icon: CheckCircle2,
    iconTone: 'bg-teal-100 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300',
  },
  M11: {
    title: 'Tagihan',
    desc: 'SPP, invoice, pembayaran, dan laporan.',
    group: 'KEUANGAN',
    groupLabel: 'Keuangan & Operasional',
    priority: 6,
    tab: 'finance',
    icon: CreditCard,
    iconTone: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  },
  M13: {
    title: 'Kantin & Dompet',
    desc: 'Transaksi kantin dan dompet digital siswa.',
    group: 'KEUANGAN',
    groupLabel: 'Keuangan & Operasional',
    priority: 7,
    tab: 'canteen_wallet',
    icon: ShoppingCart,
    iconTone: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  },
  M17: {
    title: 'Pustaka & Aset',
    desc: 'Perpustakaan, peminjaman, dan aset sekolah.',
    group: 'KEUANGAN',
    groupLabel: 'Keuangan & Operasional',
    priority: 8,
    tab: 'library',
    icon: BookMarked,
    iconTone: 'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
  },
  M43: {
    title: 'Akreditasi',
    desc: 'Pemenuhan standar dan dokumen akreditasi.',
    group: 'TATA_KELOLA',
    groupLabel: 'Tata Kelola & AI',
    priority: 9,
    tab: 'accreditation',
    icon: Award,
    iconTone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
  M46: {
    title: 'Audit & Keamanan',
    desc: 'Log aktivitas, keamanan, dan kepatuhan data.',
    group: 'TATA_KELOLA',
    groupLabel: 'Tata Kelola & AI',
    priority: 10,
    tab: 'audit',
    icon: ShieldCheck,
    iconTone: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
  },
  M28: {
    title: 'Analitik & Laporan',
    desc: 'Analisis kinerja dan unduh laporan aktual.',
    group: 'TATA_KELOLA',
    groupLabel: 'Tata Kelola & AI',
    priority: 11,
    tab: 'analytics',
    icon: BarChart3,
    iconTone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  M24: {
    title: 'Website Sekolah',
    desc: 'Profil, berita, dan publikasi sekolah.',
    group: 'TATA_KELOLA',
    groupLabel: 'Tata Kelola & AI',
    priority: 12,
    tab: 'website',
    icon: Globe,
    iconTone: 'bg-pink-100 text-pink-700 dark:bg-pink-950/70 dark:text-pink-300',
  },
  M15: {
    title: 'PPDB',
    desc: 'Penerimaan peserta didik baru secara online.',
    group: 'KESISWAAN',
    groupLabel: 'Kesiswaan & Layanan',
    priority: 13,
    tab: 'ppdb',
    icon: UserPlus,
    iconTone: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300',
  },
  M50: {
    title: 'Integrasi',
    desc: 'Dapodik, Midtrans, SSO, dan layanan lain.',
    group: 'TATA_KELOLA',
    groupLabel: 'Tata Kelola & AI',
    priority: 14,
    icon: Puzzle,
    iconTone: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  M06: {
    title: 'Jadwal Pelajaran',
    desc: 'Jadwal anti-bentrok, mapel, dan jurnal ajar.',
    group: 'AKADEMIK',
    groupLabel: 'Akademik & Belajar',
    priority: 15,
    tab: 'timetables',
    icon: Calendar,
    iconTone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
  M26: {
    title: 'Jemputan & Armada',
    desc: 'Pelacakan shuttle GPS, peta, dan serah terima.',
    group: 'KESISWAAN',
    groupLabel: 'Kesiswaan & Layanan',
    priority: 16,
    tab: 'transport_move',
    icon: Bus,
    iconTone: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  },
  M29: {
    title: 'Edumora AI',
    desc: 'Asisten cerdas modul ajar, soal, dan analisis.',
    group: 'TATA_KELOLA',
    groupLabel: 'Tata Kelola & AI',
    priority: 17,
    tab: 'portals',
    icon: Sparkles,
    iconTone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
  M16: {
    title: 'SDM & Penggajian',
    desc: 'Kepegawaian, presensi staf, cuti, dan slip gaji.',
    group: 'KEUANGAN',
    groupLabel: 'Keuangan & Operasional',
    priority: 18,
    tab: 'hr_payroll',
    icon: Briefcase,
    iconTone: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  M20: {
    title: 'Pengumuman & Pesan',
    desc: 'Siaran informasi sekolah dan kotak masuk.',
    group: 'KESISWAAN',
    groupLabel: 'Kesiswaan & Layanan',
    priority: 19,
    tab: 'announcements',
    icon: Megaphone,
    iconTone: 'bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300',
  },
  M25: {
    title: 'Agenda & Ekstrakurikuler',
    desc: 'Kalender kegiatan sekolah dan klub siswa.',
    group: 'KESISWAAN',
    groupLabel: 'Kesiswaan & Layanan',
    priority: 20,
    tab: 'events',
    icon: Calendar,
    iconTone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  M19: {
    title: 'BK & Kesejahteraan',
    desc: 'Konseling rahasia, perilaku, dan TPPK.',
    group: 'KESISWAAN',
    groupLabel: 'Kesiswaan & Layanan',
    priority: 21,
    tab: 'counseling_safety',
    icon: HeartHandshake,
    iconTone: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
  },
  M27: {
    title: 'Kesehatan & UKS',
    desc: 'Rekam kunjungan UKS, alergi, dan izin medis.',
    group: 'KESISWAAN',
    groupLabel: 'Kesiswaan & Layanan',
    priority: 22,
    tab: 'counseling_safety',
    icon: HeartPulse,
    iconTone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  M42: {
    title: 'Fasilitas & Sarpras',
    desc: 'Peminjaman ruang, lab, dan pemeliharaan.',
    group: 'KEUANGAN',
    groupLabel: 'Keuangan & Operasional',
    priority: 23,
    tab: 'facilities',
    icon: Building2,
    iconTone: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
  },
  M44: {
    title: 'Anggaran RAPBS',
    desc: 'Perencanaan anggaran dan realisasi dana.',
    group: 'KEUANGAN',
    groupLabel: 'Keuangan & Operasional',
    priority: 24,
    tab: 'budget',
    icon: Wallet,
    iconTone: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  },
  M47: {
    title: 'Pusat Pengetahuan',
    desc: 'Basis SOP, regulasi, dan referensi sekolah.',
    group: 'TATA_KELOLA',
    groupLabel: 'Tata Kelola & AI',
    priority: 25,
    tab: 'knowledge',
    icon: BookOpen,
    iconTone: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  M45: {
    title: 'Tata Naskah & Dokumen',
    desc: 'Penomoran surat dinas dan persetujuan digital.',
    group: 'TATA_KELOLA',
    groupLabel: 'Tata Kelola & AI',
    priority: 26,
    tab: 'facilities',
    icon: FileCheck2,
    iconTone: 'bg-teal-100 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300',
  },
  M12: {
    title: 'Dompet Digital Siswa',
    desc: 'Saldo non-tunai dan batas belanja harian.',
    group: 'KEUANGAN',
    groupLabel: 'Keuangan & Operasional',
    priority: 27,
    tab: 'canteen_wallet',
    icon: Wallet,
    iconTone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
  M14: {
    title: 'Kartu Pintar Siswa',
    desc: 'Identitas QR/NFC untuk presensi dan kantin.',
    group: 'KESISWAAN',
    groupLabel: 'Kesiswaan & Layanan',
    priority: 28,
    tab: 'canteen_wallet',
    icon: CreditCard,
    iconTone: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300',
  },
  M18: {
    title: 'Inventaris & Aset',
    desc: 'Pencatatan perangkat, kondisi, dan stok aset.',
    group: 'KEUANGAN',
    groupLabel: 'Keuangan & Operasional',
    priority: 29,
    tab: 'library',
    icon: Layers,
    iconTone: 'bg-blue-100 text-blue-700 dark:bg-blue-950/70 dark:text-blue-300',
  },
  M21: {
    title: 'Portal Orang Tua',
    desc: 'Pantau kehadiran, nilai, tagihan, dan jemputan.',
    group: 'KESISWAAN',
    groupLabel: 'Kesiswaan & Layanan',
    priority: 30,
    icon: Users,
    iconTone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  M22: {
    title: 'Portal Siswa',
    desc: 'Jadwal, tugas belajar, ujian, dan prestasi.',
    group: 'AKADEMIK',
    groupLabel: 'Akademik & Belajar',
    priority: 31,
    icon: GraduationCap,
    iconTone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
  M23: {
    title: 'Portal Guru',
    desc: 'Presensi kelas, buku nilai, dan jurnal ajar.',
    group: 'AKADEMIK',
    groupLabel: 'Akademik & Belajar',
    priority: 32,
    icon: BookOpen,
    iconTone: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
  },
  M04: {
    title: 'Data Induk Sekolah',
    desc: 'Profil NPSN, jenjang, tahun ajaran, dan rombel.',
    group: 'TATA_KELOLA',
    groupLabel: 'Tata Kelola & AI',
    priority: 33,
    tab: 'overview',
    icon: Building2,
    iconTone: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
  M03: {
    title: 'Manajemen Akses & Peran',
    desc: 'Autentikasi SSO, MFA, dan hak akses peran.',
    group: 'TATA_KELOLA',
    groupLabel: 'Tata Kelola & AI',
    priority: 34,
    tab: 'audit',
    icon: ShieldCheck,
    iconTone: 'bg-purple-100 text-purple-700 dark:bg-purple-950/70 dark:text-purple-300',
  },
  M02: {
    title: 'Manajemen Yayasan',
    desc: 'Pengawasan konsolidasi multi-unit sekolah.',
    group: 'TATA_KELOLA',
    groupLabel: 'Tata Kelola & AI',
    priority: 35,
    icon: Building2,
    iconTone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
  M01: {
    title: 'Manajemen Platform & Paket',
    desc: 'Pengelolaan langganan, kuota, dan isolasi tenant.',
    group: 'TATA_KELOLA',
    groupLabel: 'Tata Kelola & AI',
    priority: 36,
    icon: Layers,
    iconTone: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  },
};

const SAAS_ADDONS = [
  {
    id: 'AI_REQUESTS',
    title: 'Kuota Edumora AI',
    desc: 'Tambahan kuota asisten AI untuk modul ajar, bank soal, dan analisis laporan.',
    tag: 'Berbasis Paket',
    icon: Sparkles,
    tone: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  },
  {
    id: 'STUDENTS',
    title: 'Kapasitas Siswa Tambahan',
    desc: 'Perluas batas jumlah peserta didik aktif sesuai pertumbuhan sekolah.',
    tag: 'Skalabilitas',
    icon: Users,
    tone: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
  },
  {
    id: 'SCHOOLS',
    title: 'Unit Sekolah Tambahan',
    desc: 'Tambahkan unit jenjang baru di bawah pengelolaan satu yayasan terpadu.',
    tag: 'Multi-Unit',
    icon: Building2,
    tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
  },
  {
    id: 'USERS',
    title: 'Kapasitas Pengguna & Staf',
    desc: 'Tambahan akun guru, operator, dan orang tua dengan kontrol peran aman.',
    tag: 'Akses Tim',
    icon: UserPlus,
    tone: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
  },
];

function fallbackLocalized(mod: RegistryModule): LocalizedMeta {
  const cleanTitle = mod.name.replace(/\s*\(M\d+\)/gi, '').trim();
  const group: Exclude<CategoryGroup, 'ALL'> =
    mod.phase === 2 || mod.phase === 3
      ? 'AKADEMIK'
      : mod.phase === 5
      ? 'KEUANGAN'
      : mod.phase === 4
      ? 'KESISWAAN'
      : 'TATA_KELOLA';
  const groupLabelMap: Record<Exclude<CategoryGroup, 'ALL'>, string> = {
    AKADEMIK: 'Akademik & Belajar',
    KEUANGAN: 'Keuangan & Operasional',
    KESISWAAN: 'Kesiswaan & Layanan',
    TATA_KELOLA: 'Tata Kelola & AI',
  };
  return {
    title: cleanTitle,
    desc: mod.description,
    group,
    groupLabel: groupLabelMap[group],
    priority: 50 + mod.phase,
    icon: Layers,
    iconTone: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
  };
}

function ModuleCatalogHeroIllustration() {
  return (
    <svg
      viewBox="0 0 210 110"
      fill="none"
      aria-hidden="true"
      className="h-22 w-40 shrink-0 sm:h-26 sm:w-48 select-none"
    >
      <defs>
        <linearGradient id="modLaptop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </linearGradient>
        <linearGradient id="modGear" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
      </defs>

      <circle cx="114" cy="54" r="44" fill="#FFFFFF" fillOpacity="0.14" />

      {/* Plant leaf on left */}
      <ellipse cx="26" cy="70" rx="11" ry="20" transform="rotate(-24 26 70)" fill="#4ADE80" />
      <ellipse cx="38" cy="74" rx="9" ry="17" transform="rotate(14 38 74)" fill="#22C55E" />
      <rect x="20" y="88" width="24" height="14" rx="5" fill="#E2E8F0" />

      {/* Laptop on right */}
      <rect x="92" y="20" width="90" height="62" rx="10" fill="#4338CA" fillOpacity="0.4" />
      <rect x="94" y="18" width="88" height="60" rx="10" fill="url(#modLaptop)" />
      <rect x="100" y="24" width="76" height="48" rx="6" fill="#A5B4FC" fillOpacity="0.45" />
      <path d="M84 82H186L190 90C191 91.6 189.8 94 187.8 94H82.2C80.2 94 79 91.6 80 90L84 82Z" fill="#C7D2FE" />

      {/* Modular 4-tile card */}
      <g transform="rotate(-6 78 52)">
        <rect x="44" y="14" width="76" height="74" rx="14" fill="#FFFFFF" />
        <rect x="53" y="24" width="26" height="24" rx="7" fill="#FBBF24" />
        <rect x="85" y="24" width="26" height="24" rx="7" fill="#8B5CF6" />
        <rect x="53" y="54" width="26" height="24" rx="7" fill="#6366F1" />
        <rect x="85" y="54" width="26" height="24" rx="7" fill="#22C55E" />
      </g>

      {/* Orange gear badge */}
      <circle cx="129" cy="75" r="18" fill="url(#modGear)" />
      <circle cx="129" cy="75" r="7" fill="#4F46E5" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map(deg => (
        <rect
          key={deg}
          x="126"
          y="53"
          width="6"
          height="7"
          rx="2"
          fill="#F97316"
          transform={`rotate(${deg} 129 75)`}
        />
      ))}
    </svg>
  );
}

function AiMascotMini() {
  return (
    <svg viewBox="0 0 84 78" fill="none" aria-hidden="true" className="h-14 w-16 shrink-0 select-none">
      <circle cx="42" cy="40" r="32" fill="#FFFFFF" fillOpacity="0.14" />
      <line x1="42" y1="8" x2="42" y2="16" stroke="#E0E7FF" strokeWidth="3" strokeLinecap="round" />
      <circle cx="42" cy="7" r="4" fill="#FDE047" />
      <rect x="14" y="28" width="8" height="18" rx="4" fill="#C4B5FD" />
      <rect x="62" y="28" width="8" height="18" rx="4" fill="#C4B5FD" />
      <rect x="20" y="16" width="44" height="39" rx="17" fill="#F8FAFC" />
      <rect x="26" y="24" width="32" height="21" rx="9" fill="#1E1B4B" />
      <path d="M32 34C33.5 31.5 36.5 31.5 38 34" stroke="#67E8F9" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M46 34C47.5 31.5 50.5 31.5 52 34" stroke="#67E8F9" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M38 40C40.2 42.2 43.8 42.2 46 40" stroke="#A5F3FC" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M28 60C28 56.5 31 54 35 54H49C53 54 56 56.5 56 60V70H28V60Z" fill="#EEF2FF" />
      <path d="M70 15L72 20L77 22L72 24L70 29L68 24L63 22L68 20L70 15Z" fill="#FDE047" />
    </svg>
  );
}

export default function ModuleCatalogView({
  token,
  schoolName,
  modules,
  planModules,
  canUseAI = true,
  canAccessTab,
  onNavigateTab,
  onOpenWorkspaceSettings,
  onOpenAI,
}: ModuleCatalogViewProps) {
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'inactive' | 'addon' | 'integration'>('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CategoryGroup>('ALL');
  const [showCategories, setShowCategories] = useState(false);
  const [sortBy, setSortBy] = useState<'priority' | 'name' | 'status'>('priority');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showAllExpanded, setShowAllExpanded] = useState(false);
  const [selectedMod, setSelectedMod] = useState<(RegistryModule & { meta: LocalizedMeta; isActive: boolean }) | null>(null);
  const [integrations, setIntegrations] = useState<IntegrationAdapter[]>([]);

  useEffect(() => {
    if (!token) return;
    const c = new AbortController();
    fetch('/api/v1/saas/integrations/status', {
      headers: { Authorization: 'Bearer ' + token },
      signal: c.signal,
    })
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        if (!c.signal.aborted && j?.data?.adapters && Array.isArray(j.data.adapters)) {
          setIntegrations(j.data.adapters);
        }
      })
      .catch(() => {});
    return () => c.abort();
  }, [token]);

  const enrichedModules = useMemo(() => {
    const activeSet = new Set(planModules);
    return modules.map(mod => {
      const meta = MODULE_META[mod.code] || fallbackLocalized(mod);
      const isActive = activeSet.has(mod.code);
      return { ...mod, meta, isActive };
    });
  }, [modules, planModules]);

  const counts = useMemo(() => {
    const total = enrichedModules.length;
    const active = enrichedModules.filter(m => m.isActive).length;
    const inactive = total - active;
    return {
      total,
      active,
      inactive,
      addons: SAAS_ADDONS.length,
      integrations: integrations.length,
    };
  }, [enrichedModules, integrations]);

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enrichedModules.filter(m => {
      if (filterTab === 'active' && !m.isActive) return false;
      if (filterTab === 'inactive' && m.isActive) return false;
      if (categoryFilter !== 'ALL' && m.meta.group !== categoryFilter) return false;
      if (!q) return true;
      return (
        m.meta.title.toLowerCase().includes(q) ||
        m.meta.desc.toLowerCase().includes(q) ||
        m.meta.groupLabel.toLowerCase().includes(q)
      );
    });

    list.sort((a, b) => {
      if (sortBy === 'name') return a.meta.title.localeCompare(b.meta.title, 'id');
      if (sortBy === 'status') {
        if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
        return a.meta.priority - b.meta.priority;
      }
      return a.meta.priority - b.meta.priority;
    });
    return list;
  }, [enrichedModules, filterTab, categoryFilter, search, sortBy]);

  const visibleModules = useMemo(() => {
    if (showAllExpanded || search.trim() || categoryFilter !== 'ALL' || filterTab !== 'all') {
      return filteredModules;
    }
    return filteredModules.slice(0, 14);
  }, [filteredModules, showAllExpanded, search, categoryFilter, filterTab]);

  const filteredIntegrations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return integrations;
    return integrations.filter(
      i =>
        i.name.toLowerCase().includes(q) ||
        i.category.toLowerCase().includes(q) ||
        (i.notes || '').toLowerCase().includes(q)
    );
  }, [integrations, search]);

  const filteredAddons = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return SAAS_ADDONS;
    return SAAS_ADDONS.filter(
      a => a.title.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q)
    );
  }, [search]);

  const handleOpenAi = () => {
    const prompt = `Berikan rekomendasi konfigurasi modul Edumora untuk ${schoolName || 'sekolah'}: saat ini ${counts.active} dari ${counts.total} modul aktif pada paket sekolah dan ${counts.inactive} modul belum aktif. Sarankan prioritas aktivasi modul dan integrasi untuk meningkatkan efisiensi operasional dan mutu pembelajaran.`;
    onOpenAI?.(prompt);
  };

  const integrationStateBadge = (state: string) => {
    if (state === 'CONFIGURED_SANDBOX' || state === 'CONFIGURED_LIVE') {
      return {
        label: 'Terhubung',
        cls: 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      };
    }
    if (state === 'DEMO_ONLY') {
      return {
        label: 'Mode Demo',
        cls: 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300',
      };
    }
    return {
      label: 'Belum Aktif',
      cls: 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    };
  };

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* 1. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B35D5] via-[#6C42E4] to-[#8762F3] p-5 text-white shadow-md">
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3.5">
            <span className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
              <LayoutGrid className="h-6 w-6 text-white" />
            </span>
            <div className="min-w-0">
              <div className="mb-1 flex items-center gap-2 sm:hidden">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                  <LayoutGrid className="h-4.5 w-4.5 text-white" />
                </span>
                <span className="truncate text-[11px] font-semibold text-white/90">
                  {schoolName || 'Sekolah'}
                </span>
              </div>
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                Katalog Modul
              </h1>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-white/90 sm:text-sm">
                Kelola, aktifkan, dan sesuaikan modul sesuai kebutuhan sekolah Anda.
              </p>
            </div>
          </div>
          <ModuleCatalogHeroIllustration />
        </div>
      </section>

      {/* 2. 5-TAB FILTER BAR */}
      <nav aria-label="Filter Katalog Modul" className="flex gap-2 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-5 sm:overflow-visible">
        {(
          [
            { id: 'all', label: 'Semua Modul', icon: LayoutGrid },
            { id: 'active', label: 'Modul Aktif', icon: CheckCircle2 },
            { id: 'inactive', label: 'Belum Aktif', icon: PauseCircle },
            { id: 'addon', label: 'Add-on', icon: Layers },
            { id: 'integration', label: 'Integrasi', icon: Link2 },
          ] as const
        ).map(tab => {
          const Icon = tab.icon;
          const active = filterTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition cursor-pointer sm:shrink sm:px-3 ${
                active
                  ? 'bg-gradient-to-r from-[#5B35D5] to-[#7448EE] text-white shadow-sm'
                  : 'border border-indigo-100/90 bg-white text-slate-800 hover:bg-indigo-50/70 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* 3. SEARCH, CATEGORY FILTER & SORT BAR */}
      <div className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="search"
              aria-label="Cari modul"
              placeholder="Cari modul, fitur, atau layanan…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="min-h-[44px] w-full rounded-2xl border border-indigo-100 bg-white pl-10 pr-4 text-xs font-medium text-slate-900 placeholder:text-slate-500 shadow-xs focus:border-violet-500 focus:outline-none dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-100"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCategories(v => !v)}
              aria-label="Filter kategori modul"
              aria-expanded={showCategories}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border px-3.5 py-2 text-xs font-bold shadow-xs transition cursor-pointer ${
                categoryFilter !== 'ALL' || showCategories
                  ? 'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-800 dark:bg-violet-950/60 dark:text-violet-300'
                  : 'border-indigo-100 bg-white text-slate-800 hover:bg-indigo-50/60 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-200'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Kategori</span>
            </button>
            <select
              aria-label="Urutkan modul"
              value={sortBy}
              onChange={e => setSortBy(e.target.value as 'priority' | 'name' | 'status')}
              className="min-h-[44px] flex-1 sm:flex-none rounded-2xl border border-indigo-100 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 shadow-xs dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-200 cursor-pointer"
            >
              <option value="priority">Urutkan: Prioritas</option>
              <option value="name">Urutkan: Nama A–Z</option>
              <option value="status">Urutkan: Status Aktif</option>
            </select>
          </div>
        </div>

        {showCategories && (
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-indigo-100 bg-white p-2.5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
            {(
              [
                ['ALL', 'Semua Kategori'],
                ['AKADEMIK', 'Akademik & Belajar'],
                ['KEUANGAN', 'Keuangan & Operasional'],
                ['KESISWAAN', 'Kesiswaan & Layanan'],
                ['TATA_KELOLA', 'Tata Kelola & AI'],
              ] as const
            ).map(([val, lbl]) => (
              <button
                key={val}
                type="button"
                onClick={() => setCategoryFilter(val)}
                className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  categoryFilter === val
                    ? 'bg-violet-700 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4. 5-CARD SUMMARY METRIC STRIP */}
      <section aria-label="Ringkasan Katalog Modul" className="flex gap-2 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-5 sm:gap-2.5 sm:overflow-visible">
        <button
          type="button"
          onClick={() => setFilterTab('all')}
          className="flex min-w-[116px] shrink-0 items-center gap-2 rounded-2xl border border-indigo-100 bg-[#F5F3FF] px-3 py-2.5 text-left shadow-xs dark:border-slate-800 dark:bg-[#141c28] cursor-pointer sm:min-w-0 sm:shrink sm:p-3"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300 sm:h-9 sm:w-9">
            <LayoutGrid className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-extrabold tabular-nums text-slate-900 sm:text-base dark:text-white">
              {counts.total}
            </p>
            <p className="whitespace-nowrap text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Total Modul
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterTab('active')}
          className="flex min-w-[104px] shrink-0 items-center gap-2 rounded-2xl border border-emerald-100 bg-[#EFFCF5] px-3 py-2.5 text-left shadow-xs dark:border-slate-800 dark:bg-[#141c28] cursor-pointer sm:min-w-0 sm:shrink sm:p-3"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 sm:h-9 sm:w-9">
            <CheckCircle2 className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-extrabold tabular-nums text-slate-900 sm:text-base dark:text-white">
              {counts.active}
            </p>
            <p className="whitespace-nowrap text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Aktif
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterTab('inactive')}
          className="flex min-w-[116px] shrink-0 items-center gap-2 rounded-2xl border border-amber-100 bg-[#FFF8EB] px-3 py-2.5 text-left shadow-xs dark:border-slate-800 dark:bg-[#141c28] cursor-pointer sm:min-w-0 sm:shrink sm:p-3"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300 sm:h-9 sm:w-9">
            <PauseCircle className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-extrabold tabular-nums text-slate-900 sm:text-base dark:text-white">
              {counts.inactive}
            </p>
            <p className="whitespace-nowrap text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Belum Aktif
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterTab('addon')}
          className="flex min-w-[104px] shrink-0 items-center gap-2 rounded-2xl border border-sky-100 bg-[#F2F8FF] px-3 py-2.5 text-left shadow-xs dark:border-slate-800 dark:bg-[#141c28] cursor-pointer sm:min-w-0 sm:shrink sm:p-3"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300 sm:h-9 sm:w-9">
            <Puzzle className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-extrabold tabular-nums text-slate-900 sm:text-base dark:text-white">
              {counts.addons}
            </p>
            <p className="whitespace-nowrap text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Add-on
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFilterTab('integration')}
          className="flex min-w-[112px] shrink-0 items-center gap-2 rounded-2xl border border-indigo-100 bg-[#F4F3FF] px-3 py-2.5 text-left shadow-xs dark:border-slate-800 dark:bg-[#141c28] cursor-pointer sm:min-w-0 sm:shrink sm:p-3"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 sm:h-9 sm:w-9">
            <Link2 className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-extrabold tabular-nums text-slate-900 sm:text-base dark:text-white">
              {counts.integrations}
            </p>
            <p className="whitespace-nowrap text-[11px] font-semibold text-slate-600 dark:text-slate-400">
              Integrasi
            </p>
          </div>
        </button>
      </section>

      {/* 5. SECTION HEADER + VIEW SWITCHER */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
          <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
            {filterTab === 'addon'
              ? 'Daftar Add-on Edumora'
              : filterTab === 'integration'
              ? 'Daftar Integrasi Layanan'
              : 'Daftar Modul Edumora'}
          </h2>
        </div>

        {filterTab !== 'addon' && filterTab !== 'integration' && (
          <div className="inline-flex rounded-xl border border-indigo-100 bg-white p-0.5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
            <button
              type="button"
              aria-label="Tampilan kisi"
              onClick={() => setViewMode('grid')}
              className={`flex h-8 w-9 items-center justify-center rounded-lg transition cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-violet-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Tampilan daftar"
              onClick={() => setViewMode('list')}
              className={`flex h-8 w-9 items-center justify-center rounded-lg transition cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-violet-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* 6A. ADD-ON VIEW */}
      {filterTab === 'addon' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredAddons.map(addon => {
            const Icon = addon.icon;
            return (
              <div
                key={addon.id}
                className="flex items-center justify-between gap-3 rounded-3xl border border-indigo-100/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${addon.tone}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-slate-900 dark:text-white">{addon.title}</p>
                    <p className="mt-0.5 text-xs leading-snug text-slate-600 dark:text-slate-400">
                      {addon.desc}
                    </p>
                    <span className="mt-2 inline-flex rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {addon.tag}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onOpenWorkspaceSettings}
                  className="shrink-0 min-h-[38px] rounded-xl bg-violet-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
                >
                  Kelola
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 6B. INTEGRATION VIEW */}
      {filterTab === 'integration' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filteredIntegrations.length === 0 ? (
            <p className="col-span-full rounded-3xl border border-dashed border-slate-200 bg-white py-8 text-center text-xs text-slate-600 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-400">
              Belum ada konektor integrasi yang cocok dengan pencarian Anda.
            </p>
          ) : (
            filteredIntegrations.map(item => {
              const badge = integrationStateBadge(item.state);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-3xl border border-indigo-100/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#141c28]"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                      <Plug className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                        {item.name}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                        {item.notes || item.category}
                      </p>
                      <span className={`mt-2 inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenWorkspaceSettings}
                    aria-label={`Kelola integrasi ${item.name}`}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 text-slate-600 hover:bg-indigo-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 6C. MAIN MODULES GRID / LIST */}
      {filterTab !== 'addon' && filterTab !== 'integration' && (
        <>
          {visibleModules.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-indigo-200 bg-white py-10 text-center text-xs text-slate-600 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-400">
              Tidak ada modul yang sesuai dengan filter atau pencarian Anda.
            </div>
          ) : (
            <div
              className={
                viewMode === 'grid'
                  ? 'grid grid-cols-1 gap-2.5 sm:grid-cols-2'
                  : 'space-y-2'
              }
            >
              {visibleModules.map(mod => {
                const Icon = mod.meta.icon;
                return (
                  <button
                    key={mod.code}
                    type="button"
                    onClick={() => setSelectedMod(mod)}
                    className="flex w-full items-center justify-between gap-3 rounded-3xl border border-indigo-100/80 bg-white p-3.5 text-left shadow-xs transition hover:border-violet-300 hover:bg-indigo-50/30 dark:border-slate-800 dark:bg-[#141c28] dark:hover:border-violet-800 cursor-pointer"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${mod.meta.iconTone}`}>
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                          {mod.meta.title}
                        </p>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-600 dark:text-slate-400">
                          {mod.meta.desc}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {mod.isActive ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                              <CheckCircle2 className="h-3 w-3" />
                              <span>Aktif</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                              <PauseCircle className="h-3 w-3" />
                              <span>Belum Aktif</span>
                            </span>
                          )}
                          {['M11', 'M12', 'M13', 'M25', 'M29', 'M47', 'M50'].includes(mod.code) && (
                            <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800">
                              Provider / Demo
                            </span>
                          )}
                          {['M04', 'M14', 'M19', 'M27', 'M30', 'M31', 'M32', 'M33', 'M34', 'M35', 'M36', 'M37', 'M38', 'M39', 'M40', 'M41', 'M42', 'M43', 'M44', 'M45', 'M48', 'M49'].includes(mod.code) && (
                            <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-300">
                              Operasional
                            </span>
                          )}
                          {viewMode === 'list' && (
                            <span className="text-[10px] font-medium text-slate-600 dark:text-slate-400">
                              {mod.meta.groupLabel}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <ChevronRight className="h-4.5 w-4.5 shrink-0 text-slate-500" />
                  </button>
                );
              })}
            </div>
          )}

          {filterTab === 'all' && !search.trim() && categoryFilter === 'ALL' && filteredModules.length > 14 && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setShowAllExpanded(v => !v)}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-indigo-200 bg-white px-5 py-2 text-xs font-extrabold text-violet-800 shadow-xs hover:bg-indigo-50 dark:border-slate-700 dark:bg-[#141c28] dark:text-violet-300 cursor-pointer"
              >
                <span>
                  {showAllExpanded
                    ? 'Tampilkan Modul Utama'
                    : `Lihat Seluruh ${filteredModules.length} Modul Edumora`}
                </span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* 7. EDUMORA AI BANNER */}
      {canUseAI && onOpenAI && (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B35D5] via-[#6C42E4] to-[#8762F3] p-4 sm:p-5 text-white shadow-md">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <AiMascotMini />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  <h2 className="text-base font-extrabold tracking-tight">Edumora AI</h2>
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-white/90">
                  Rekomendasi modul, konfigurasi, dan pengembangan sesuai kebutuhan sekolah.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleOpenAi}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#5B35D5] shadow-sm transition hover:bg-indigo-50 cursor-pointer"
            >
              <span>Coba Sekarang</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* BOTTOM SHEET / MODAL: DETAIL MODUL */}
      {selectedMod && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Detail Modul ${selectedMod.meta.title}`}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 sm:hidden dark:bg-slate-700" />
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${selectedMod.meta.iconTone}`}>
                  {React.createElement(selectedMod.meta.icon, { className: 'h-5 w-5' })}
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                    {selectedMod.meta.title}
                  </h3>
                  <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                    {selectedMod.meta.groupLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedMod(null)}
                aria-label="Tutup detail modul"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-900/70">
                <span className="font-semibold text-slate-600 dark:text-slate-400">Status Paket Sekolah</span>
                {selectedMod.isActive ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Aktif</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                    <PauseCircle className="h-3.5 w-3.5" />
                    <span>Belum Aktif</span>
                  </span>
                )}
              </div>

              <p className="leading-relaxed text-slate-700 dark:text-slate-300">
                {selectedMod.meta.desc}
              </p>

              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Akses fitur mengikuti paket langganan sekolah, peran pengguna, dan isolasi data multi-tenant.
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
              {selectedMod.isActive &&
                selectedMod.meta.tab &&
                (!canAccessTab || canAccessTab(selectedMod.meta.tab)) &&
                onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => {
                      const dest = selectedMod.meta.tab!;
                      setSelectedMod(null);
                      onNavigateTab(dest);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
                  >
                    <span>Buka Modul</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}
              {!selectedMod.isActive && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMod(null);
                    onOpenWorkspaceSettings();
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-violet-700 px-4 py-2 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
                >
                  <span>Kelola Paket &amp; Add-on</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedMod(null)}
                className="min-h-[40px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

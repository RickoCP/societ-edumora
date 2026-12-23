import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  DollarSign,
  Forward,
  HeartPulse,
  MapPin,
  Megaphone,
  QrCode,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import type { TabId } from '../app/navigation.ts';
import {
  Icon3DBook,
  Icon3DCalendar,
  Icon3DChat,
  Icon3DClipboard,
  Icon3DCloche,
  Icon3DFolders,
  Icon3DHeart,
  Icon3DWallet,
  KpiAttendanceIcon,
  KpiBarsIcon,
  KpiStarIcon,
  KpiTrophyIcon,
  Lunchbox3DArt,
  Receipt3DArt,
  SchoolCampusBannerArt,
  StudentCharacterAvatar,
} from './ParentIllustrations.tsx';

interface ParentHomeDashboardProps {
  parentData: any;
  planModules: string[];
  childId: string;
  onSelectChild: (id: string) => void;
  onNavigate?: (tab: TabId) => void;
  payingInvoiceId: string | null;
  onPayInvoice: (invoiceId: string) => void;
  customLimit: number;
  onChangeCustomLimit: (limit: number) => void;
  onUpdateDailyLimit: (walletId: string) => void;
  bookingId: string | null;
  onBookConference: (confId: string) => void;
  formatIDR: (val: number) => string;
}

const DAY_SHORT_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTH_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatShortDate(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getDate()} ${MONTH_SHORT_ID[d.getMonth()]}`;
}

function formatDecimalId(val?: number | null): string {
  if (val == null || Number.isNaN(val)) return '—';
  return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(val);
}

function formatCompactRp(val: number): string {
  if (val >= 1000) {
    return `Rp ${Math.round(val / 1000)}rb`;
  }
  return `Rp ${val}`;
}

export default function ParentHomeDashboard({
  parentData,
  planModules,
  childId,
  onSelectChild,
  onNavigate,
  payingInvoiceId,
  onPayInvoice,
  customLimit,
  onChangeCustomLimit,
  onUpdateDailyLimit,
  bookingId,
  onBookConference,
  formatIDR,
}: ParentHomeDashboardProps) {
  const [detailSheet, setDetailSheet] = useState<'schedule' | 'health' | 'admin' | 'billing' | null>(null);
  const [showChildDropdown, setShowChildDropdown] = useState(false);
  const [showLimitEditor, setShowLimitEditor] = useState(false);

  const tasksRef = useRef<HTMLDivElement>(null);
  const canteenRef = useRef<HTMLDivElement>(null);
  const calendarRef = useRef<HTMLDivElement>(null);

  const childrenList: any[] = parentData?.children || [];
  const activeChildObj = useMemo(() => {
    if (!childrenList.length) return null;
    if (childId) {
      const found = childrenList.find((x: any) => x.child.id === childId);
      if (found) return found;
    }
    return childrenList[0];
  }, [childrenList, childId]);

  // 7-day rolling calendar strip centered around today (2 days back + today + 4 days forward)
  const weekDays = useMemo(() => {
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - 2);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      return {
        iso,
        dayName: DAY_SHORT_ID[d.getDay()],
        dayNum: d.getDate(),
        isSunday: d.getDay() === 0,
        isToday: i === 2,
      };
    });
  }, []);

  const [selectedDayIso, setSelectedDayIso] = useState<string>(() => weekDays[2]?.iso || 'ALL');

  const scrollToRef = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (!activeChildObj) {
    return (
      <div className="space-y-4 max-w-5xl mx-auto">
        <div className="rounded-3xl bg-gradient-to-br from-[#858DF8] via-[#9D9BF9] to-[#DFDDFB] p-5 text-white shadow-sm">
          <h1 className="font-sans text-xl font-bold tracking-tight capitalize">Beranda orang tua</h1>
          <p className="text-xs text-white/90 mt-1">
            Pantau perkembangan anak, aktivitas sekolah, dan semua kebutuhan pendidikan dalam satu aplikasi.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
          Data anak yang terhubung belum terdaftar pada akun ini.
        </div>
      </div>
    );
  }

  const {
    child,
    classroom,
    school,
    invoices = [],
    wallet,
    card,
    attendanceSummary,
    reportCard,
    academicStats,
    schedule = [],
    assignments = [],
    healthProfile,
    clinicVisits = [],
    announcements = [],
    upcomingEvents = [],
  } = activeChildObj;

  const conferences: any[] = parentData?.upcomingConferences || [];
  const unpaidInvoices = invoices.filter((inv: any) => inv.status !== 'PAID');
  const paidInvoices = invoices.filter((inv: any) => inv.status === 'PAID');
  const totalUnpaidAmount = unpaidInvoices.reduce((sum: number, inv: any) => sum + Number(inv.amountDue || 0), 0);
  const featuredInvoice = unpaidInvoices[0] || paidInvoices[0] || null;
  const displayBillAmount = unpaidInvoices.length > 0 ? totalUnpaidAmount : featuredInvoice?.amountDue || 0;

  // Build 3 pastel-tinted recent activity rows mirroring mockup
  const recentActivities = [
    featuredInvoice && {
      id: `inv-${featuredInvoice.id}`,
      style: 'emerald' as const,
      title: featuredInvoice.title,
      amountText: formatIDR(featuredInvoice.amountDue),
      statusText: featuredInvoice.status === 'PAID' ? 'Lunas' : 'Menunggu',
      statusColor: featuredInvoice.status === 'PAID' ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400',
      badge: featuredInvoice.status === 'PAID' ? 'Hari ini' : formatShortDate(featuredInvoice.dueDate),
      onClick: () => setDetailSheet('billing'),
    },
    conferences[0] && {
      id: `conf-${conferences[0].id}`,
      style: 'indigo' as const,
      title: 'Jadwal Konsultasi Parenting',
      subtitle: `${conferences[0].location || 'Ruang BK'} · ${formatShortDate(conferences[0].scheduledTime)}, ${String(conferences[0].scheduledTime || '').slice(11, 16) || '14:00'}`,
      badge: conferences[0].status === 'CONFIRMED' ? 'Terjadwal' : 'Besok',
      onClick: () => scrollToRef(calendarRef),
    },
    announcements[0] && {
      id: `anc-${announcements[0].id}`,
      style: 'amber' as const,
      title: 'Pengumuman Sekolah',
      subtitle: announcements[0].title,
      badge: formatShortDate(announcements[0].publishedAt),
      onClick: () => onNavigate?.('announcements'),
    },
  ].filter(Boolean) as Array<{
    id: string;
    style: 'emerald' | 'indigo' | 'amber';
    title: string;
    subtitle?: string;
    amountText?: string;
    statusText?: string;
    statusColor?: string;
    badge: string;
    onClick: () => void;
  }>;

  // Combine conferences & school events for the interactive calendar section
  const agendaItems = [
    ...conferences.map((conf: any) => ({
      id: conf.id,
      kind: 'CONFERENCE' as const,
      dateIso: String(conf.scheduledTime || '').slice(0, 10),
      timeText: String(conf.scheduledTime || '').slice(11, 16) || '14:00',
      title: 'Konsultasi Parenting & Wali Kelas',
      subtitle: conf.teacherName ? `${conf.teacherName} · ${conf.topic || 'Evaluasi belajar'}` : conf.topic || 'Evaluasi perkembangan belajar',
      location: conf.location || 'Ruang Konsultasi BK',
      status: conf.status,
      raw: conf,
    })),
    ...upcomingEvents.map((ev: any) => ({
      id: ev.id,
      kind: 'EVENT' as const,
      dateIso: String(ev.startAt || '').slice(0, 10),
      timeText: String(ev.startAt || '').slice(11, 16) || '08:00',
      title: ev.title,
      subtitle: ev.description,
      location: ev.kind === 'EXTRACURRICULAR' ? 'Kegiatan Ekstrakurikuler' : 'Agenda Sekolah',
      status: ev.registrationStatus || 'TERBUKA',
      raw: ev,
    })),
  ];

  const datesWithAgenda = new Set(agendaItems.map((i) => i.dateIso));
  const dayMatches = selectedDayIso === 'ALL' ? agendaItems : agendaItems.filter((i) => i.dateIso === selectedDayIso);
  const visibleAgenda = dayMatches.length > 0 ? dayMatches : agendaItems.slice(0, 3);

  const quickActions = [
    ...(planModules.includes('M26')?[{ id: 'jemputan', label: 'Jemputan', icon: ({className}: {className?: string}) => (<span className={`inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm ${className||'w-9 h-9'}`} aria-hidden="true"><svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 6v6"/><path d="M16 6v6"/><path d="M2 12h20"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H6a2 2 0 0 0-2 2l-1.4 5c-.1.4-.2.8-.2 1.2 0 .4.1.8.2 1.2L3 18h3"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg></span>), onClick: () => onNavigate?.('transport_move') }]:[]),
    { id: 'jadwal', label: 'Jadwal', icon: Icon3DCalendar, onClick: () => setDetailSheet('schedule') },
    { id: 'nilai', label: 'Nilai & Rapor', icon: Icon3DBook, onClick: () => onNavigate?.('grading') },
    { id: 'tugas', label: 'Tugas', icon: Icon3DClipboard, onClick: () => scrollToRef(tasksRef) },
    { id: 'tagihan', label: 'Tagihan', icon: Icon3DWallet, onClick: () => onNavigate?.('finance') },
    { id: 'kantin', label: 'Kantin', icon: Icon3DCloche, onClick: () => { setShowLimitEditor(true); scrollToRef(canteenRef); } },
    { id: 'konsultasi', label: 'Konsultasi', icon: Icon3DChat, onClick: () => scrollToRef(calendarRef) },
    { id: 'kesehatan', label: 'Kesehatan', icon: Icon3DHeart, onClick: () => setDetailSheet('health') },
    { id: 'administrasi', label: 'Administrasi', icon: Icon3DFolders, onClick: () => setDetailSheet('admin') },
  ];

  return (
    <div className="space-y-4 max-w-5xl mx-auto">
      {/* 1. PASTEL PERIWINKLE HERO + STUDENT PROFILE + 4-COLUMN SINGLE-ROW KPI STRIP */}
      <section className="relative rounded-[26px] bg-gradient-to-b from-[#828AF9] via-[#A6A3FA] to-[#E6E5FC] dark:from-[#2C2778] dark:via-[#26245F] dark:to-[#161B2E] px-3.5 pt-4 pb-3.5 sm:px-5 sm:pt-5 sm:pb-4 shadow-[0_10px_28px_-14px_rgba(99,102,241,0.45)] overflow-hidden">
        {/* Lush School Campus Banner Art flush right */}
        <div className="pointer-events-none absolute top-0 right-0 w-[52%] sm:w-[44%] h-[116px] sm:h-[138px] overflow-hidden">
          <SchoolCampusBannerArt className="w-full h-full object-cover object-right" />
          <div className="absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-[#888FF9] dark:from-[#2C2778] to-transparent" />
        </div>

        {/* Hero Title & Subtitle */}
        <div className="relative z-10 pb-3.5">
          <div className="flex items-center gap-2 pr-[32%] sm:pr-[40%]">
            <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white/90 text-[#5B4CE6] flex items-center justify-center shadow-xs shrink-0">
              <Forward className="w-4 h-4 fill-current" />
            </span>
            <h1 className="font-sans text-[19px] sm:text-2xl font-extrabold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(49,46,129,0.28)] capitalize leading-tight">
              Beranda orang tua
            </h1>
          </div>
          <p className="text-[11px] sm:text-xs text-white/95 font-medium leading-snug mt-1.5 pr-[47%] sm:pr-[44%] drop-shadow-[0_1px_2px_rgba(49,46,129,0.3)]">
            Pantau perkembangan anak, aktivitas sekolah, dan semua kebutuhan pendidikan dalam satu aplikasi.
          </p>
        </div>

        {/* Compact White Student Identity Card */}
        <div className="relative z-10 rounded-2xl bg-white/96 dark:bg-slate-900/95 text-slate-900 dark:text-slate-100 px-3.5 py-3 shadow-[0_4px_14px_-4px_rgba(79,70,229,0.16)] border border-white/80 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <StudentCharacterAvatar name={child.fullName} gender={child.gender} className="w-13 h-13 sm:w-14 sm:h-14" />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <h2 className="font-sans text-[15px] sm:text-base font-extrabold text-slate-900 dark:text-white leading-tight truncate">
                    {child.fullName}
                  </h2>
                  <span className="inline-flex items-center rounded-full bg-[#E8FAF0] dark:bg-emerald-950/60 border border-[#BCEFD3] dark:border-emerald-800 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300 leading-none">
                    Siswa Aktif
                  </span>
                </div>
                <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-x-1.5 tabular-nums">
                  <span>NIS: {child.nis}</span>
                  <span className="text-slate-300 dark:text-slate-600">|</span>
                  <span>NISN: {child.nisn}</span>
                </div>
                <div className="text-[11.5px] sm:text-xs font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                  {classroom?.name || 'Kelas belum ditetapkan'}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (childrenList.length > 1) {
                  setShowChildDropdown((prev) => !prev);
                } else {
                  setDetailSheet('admin');
                }
              }}
              aria-label={childrenList.length > 1 ? 'Pilih anak' : 'Lihat profil siswa'}
              className="w-8 h-8 rounded-full bg-slate-100/90 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <ChevronDown className={`w-4 h-4 transition-transform ${showChildDropdown ? 'rotate-180' : ''}`} />
            </button>
          </div>

          {showChildDropdown && childrenList.length > 1 && (
            <div className="mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
              {childrenList.map((item: any) => (
                <button
                  key={item.child.id}
                  type="button"
                  onClick={() => {
                    onSelectChild(item.child.id);
                    setShowChildDropdown(false);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    item.child.id === activeChildObj.child.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50'
                  }`}
                >
                  {item.child.fullName}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 4-COLUMN SINGLE-ROW COMPACT KPI STRIP (Matches mockup 4-across even on mobile!) */}
        <div className="relative z-10 grid grid-cols-4 gap-1.5 sm:gap-3 mt-2.5">
          <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 px-1 py-2.5 sm:px-3 sm:py-3 text-center shadow-[0_3px_10px_-4px_rgba(79,70,229,0.14)] border border-white/80 dark:border-slate-800">
            <KpiAttendanceIcon className="w-6 h-6 sm:w-7 sm:h-7 mx-auto mb-1" />
            <div className="text-[9.5px] sm:text-xs font-medium text-slate-600 dark:text-slate-400 leading-tight tracking-tight whitespace-nowrap">
              Kehadiran
            </div>
            <div className="text-[15px] sm:text-lg font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums leading-tight mt-0.5">
              {planModules.includes('M07') && attendanceSummary?.totalDays ? `${attendanceSummary.rate}%` : '—'}
            </div>
          </div>

          <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 px-1 py-2.5 sm:px-3 sm:py-3 text-center shadow-[0_3px_10px_-4px_rgba(79,70,229,0.14)] border border-white/80 dark:border-slate-800">
            <KpiBarsIcon className="w-6 h-6 sm:w-7 sm:h-7 mx-auto mb-1" />
            <div className="text-[9.5px] sm:text-xs font-medium text-slate-600 dark:text-slate-400 leading-tight tracking-tight whitespace-nowrap">
              Rata-rata Rapor
            </div>
            <div className="text-[15px] sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
              {reportCard?.finalAverage != null ? formatDecimalId(reportCard.finalAverage) : '—'}
            </div>
          </div>

          <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 px-1 py-2.5 sm:px-3 sm:py-3 text-center shadow-[0_3px_10px_-4px_rgba(79,70,229,0.14)] border border-white/80 dark:border-slate-800">
            <KpiTrophyIcon className="w-6 h-6 sm:w-7 sm:h-7 mx-auto mb-1" />
            <div className="text-[9.5px] sm:text-xs font-medium text-slate-600 dark:text-slate-400 leading-tight tracking-tight whitespace-nowrap">
              Peringkat Kelas
            </div>
            <div className="text-[15px] sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
              {academicStats?.classRank ? `${academicStats.classRank} / ${academicStats.classSize}` : '—'}
            </div>
          </div>

          <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 px-1 py-2.5 sm:px-3 sm:py-3 text-center shadow-[0_3px_10px_-4px_rgba(79,70,229,0.14)] border border-white/80 dark:border-slate-800">
            <KpiStarIcon className="w-6 h-6 sm:w-7 sm:h-7 mx-auto mb-1" />
            <div className="text-[9.5px] sm:text-xs font-medium text-slate-600 dark:text-slate-400 leading-tight tracking-tight whitespace-nowrap">
              Poin Prestasi
            </div>
            <div className="text-[15px] sm:text-lg font-extrabold text-slate-900 dark:text-white tabular-nums leading-tight mt-0.5">
              {academicStats?.meritPoints ?? 0}
            </div>
          </div>
        </div>
      </section>

      {/* 2. QUICK ACCESS 4×2 GLOSSY 3D TILE GRID */}
      <section aria-label="Akses cepat fitur utama" className="space-y-2.5">
        <div className="grid grid-cols-4 lg:grid-cols-8 gap-2 sm:gap-3">
          {quickActions.map((item) => {
            const Icon3D = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="group rounded-2xl bg-white/95 dark:bg-slate-900 border border-white dark:border-slate-800 px-1 py-2.5 sm:p-3 flex flex-col items-center justify-center gap-1.5 min-h-[78px] shadow-[0_4px_14px_-4px_rgba(99,102,241,0.14)] hover:border-indigo-200 dark:hover:border-indigo-700 hover:-translate-y-0.5 transition-all cursor-pointer active:scale-[0.97]"
              >
                <Icon3D className="w-10 h-10 sm:w-11 sm:h-11 transition-transform group-hover:scale-105 drop-shadow-[0_4px_6px_rgba(79,70,229,0.16)]" />
                <span className="text-[10.5px] sm:text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight tracking-tight text-center whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
        {/* Subtle 2-dot indicator like mockup */}
        <div className="flex items-center justify-center gap-1.5" aria-hidden="true">
          <span className="w-4 h-1.5 rounded-full bg-[#5B52E5]" />
          <span className="w-1.5 h-1.5 rounded-full bg-[#C7C5F8] dark:bg-slate-700" />
        </div>
      </section>

      {/* 3. AKTIVITAS TERBARU (PASTEL TINTED PILL ROWS) */}
      <section className="rounded-[24px] bg-white dark:bg-slate-900 border border-white dark:border-slate-800 p-4 sm:p-5 shadow-[0_6px_20px_-8px_rgba(79,70,229,0.12)] space-y-2.5">
        <div className="flex items-center justify-between gap-2 pb-0.5">
          <h2 className="font-sans text-[15px] sm:text-base font-extrabold text-slate-900 dark:text-white">
            Aktivitas Terbaru
          </h2>
          <button
            type="button"
            onClick={() => onNavigate?.('announcements')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B52E5] dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentActivities.length > 0 ? (
          <div className="space-y-2">
            {recentActivities.map((act) => {
              const rowBg =
                act.style === 'emerald'
                  ? 'bg-gradient-to-r from-[#EBF9F1] to-[#F6FCF9] border-[#D5F3E3] dark:from-emerald-950/40 dark:to-slate-900 dark:border-emerald-900/50'
                  : act.style === 'indigo'
                  ? 'bg-gradient-to-r from-[#F0EFFF] to-[#F8F7FF] border-[#E3E1FD] dark:from-indigo-950/40 dark:to-slate-900 dark:border-indigo-900/50'
                  : 'bg-gradient-to-r from-[#F8F7FC] to-[#FCFCFE] border-[#ECEBF6] dark:from-slate-800/60 dark:to-slate-900 dark:border-slate-800';

              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={act.onClick}
                  className={`w-full rounded-2xl border px-3 py-2.5 flex items-center gap-3 text-left transition-all hover:brightness-[0.985] cursor-pointer ${rowBg}`}
                >
                  {act.style === 'emerald' ? (
                    <span className="w-9 h-9 rounded-full bg-emerald-100/90 dark:bg-emerald-900/60 flex items-center justify-center shrink-0">
                      <span className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-2xs">
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    </span>
                  ) : act.style === 'indigo' ? (
                    <span className="w-9 h-9 rounded-full bg-indigo-100/90 dark:bg-indigo-900/60 text-[#5B52E5] dark:text-indigo-300 flex items-center justify-center shrink-0">
                      <Calendar className="w-4 h-4" />
                    </span>
                  ) : (
                    <span className="w-9 h-9 rounded-full bg-amber-100/90 dark:bg-amber-900/50 text-orange-500 dark:text-amber-300 flex items-center justify-center shrink-0">
                      <Megaphone className="w-4 h-4" />
                    </span>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-[13.5px] font-bold text-slate-900 dark:text-slate-100 truncate">
                      {act.title}
                    </div>
                    {act.amountText ? (
                      <div className="text-[11.5px] text-slate-600 dark:text-slate-400 mt-0.5 flex items-center gap-1.5 tabular-nums truncate">
                        <span>{act.amountText}</span>
                        <span>•</span>
                        <span className={`font-semibold ${act.statusColor}`}>{act.statusText}</span>
                      </div>
                    ) : (
                      <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {act.subtitle}
                      </div>
                    )}
                  </div>

                  <span className="px-2.5 py-1 rounded-full bg-white/90 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-[10.5px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0 tabular-nums">
                    {act.badge}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-2">Belum ada aktivitas terbaru.</p>
        )}
      </section>

      {/* 4. TWIN GRADIENT CARDS SIDE-BY-SIDE (2-COL EVEN ON MOBILE: TAGIHAN PENDIDIKAN + SALDO KANTIN & LIMIT) */}
      <section className="grid grid-cols-2 gap-2.5 sm:gap-4 items-stretch">
        {/* Left Card: Tagihan Pendidikan (Pastel Violet Gradient + 3D Receipt) */}
        <div className="relative rounded-[22px] bg-gradient-to-br from-[#D7CCFF] via-[#E5DDFE] to-[#C8B9FC] dark:from-[#262052] dark:via-[#1F1C44] dark:to-[#181833] border border-[#C7BAFA] dark:border-indigo-900/70 p-3.5 sm:p-5 flex flex-col justify-between overflow-hidden shadow-[0_6px_18px_-8px_rgba(99,102,241,0.3)] min-h-[154px] sm:min-h-[178px]">
          <Receipt3DArt className="pointer-events-none absolute -right-1.5 -bottom-1.5 w-[74px] h-[74px] sm:w-[98px] sm:h-[98px] opacity-95" />

          <div className="relative z-10 space-y-1">
            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-indigo-100">
              Tagihan Pendidikan
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[17px] sm:text-2xl font-extrabold text-slate-950 dark:text-white tabular-nums tracking-tight leading-none">
                {formatIDR(displayBillAmount)}
              </span>
              <span
                className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9.5px] sm:text-[10.5px] font-bold leading-none ${
                  unpaidInvoices.length === 0
                    ? 'bg-white/90 text-emerald-700 dark:bg-emerald-950/80 dark:text-emerald-300'
                    : 'bg-white/90 text-amber-700 dark:bg-amber-950/80 dark:text-amber-300'
                }`}
              >
                {unpaidInvoices.length === 0 ? (
                  <>
                    <CheckCircle2 className="w-2.5 h-2.5" />
                    <span>Lunas</span>
                  </>
                ) : (
                  <span>{unpaidInvoices.length} Menunggu</span>
                )}
              </span>
            </div>
            <p className="text-[10.5px] sm:text-xs text-slate-700/90 dark:text-indigo-200/80 truncate pr-12 sm:pr-20">
              {featuredInvoice?.title || 'Semua tagihan lunas'}
            </p>
          </div>

          <div className="relative z-10 mt-3 flex items-center">
            <button
              type="button"
              onClick={() => setDetailSheet('billing')}
              className="inline-flex items-center gap-1 rounded-full bg-white/95 hover:bg-white dark:bg-slate-900 px-3 py-1.5 text-[11px] sm:text-xs font-bold text-[#4F46E5] dark:text-indigo-300 shadow-xs transition-colors cursor-pointer"
            >
              <span>{unpaidInvoices.length > 0 ? 'Bayar / Detail' : 'Lihat Detail'}</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Right Card: Saldo Kantin & Pengaturan Limit + Kartu Pintar (Pastel Peach Gradient + 3D Lunchbox) */}
        <div
          ref={canteenRef}
          className="relative rounded-[22px] bg-gradient-to-br from-[#FFE6CE] via-[#FFF0E0] to-[#FFD6B0] dark:from-[#342316] dark:via-[#271D15] dark:to-[#1E1712] border border-[#FCD9B6] dark:border-amber-900/70 p-3.5 sm:p-5 flex flex-col justify-between overflow-hidden shadow-[0_6px_18px_-8px_rgba(234,88,12,0.22)] min-h-[154px] sm:min-h-[178px]"
        >
          <Lunchbox3DArt className="pointer-events-none absolute -right-1.5 -bottom-1.5 w-[76px] h-[76px] sm:w-[100px] sm:h-[100px] opacity-95" />

          <div className="relative z-10 space-y-1">
            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-amber-100">
              Saldo Kantin
            </div>
            <div className="text-[17px] sm:text-2xl font-extrabold text-slate-950 dark:text-white tabular-nums tracking-tight leading-none">
              {formatIDR(wallet?.balance || 0)}
            </div>
            <p className="text-[10.5px] sm:text-xs text-amber-950/80 dark:text-amber-200/80 tabular-nums pr-12 sm:pr-20">
              Limit {formatCompactRp(wallet?.dailySpendingLimit || 25000)}/hr · {card?.status === 'BLOCKED' ? 'Kartu Blokir' : 'Kartu Aktif'}
            </p>
          </div>

          <div className="relative z-10 mt-3 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowLimitEditor((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-full bg-white/95 hover:bg-white dark:bg-slate-900 px-3 py-1.5 text-[11px] sm:text-xs font-bold text-slate-900 dark:text-amber-200 shadow-xs transition-colors cursor-pointer"
            >
              <span>Atur Limit</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Inline Unified Canteen Limit & Smart Card Drawer (spans full width right under twin cards when opened, or toggleable 1-tap) */}
        {showLimitEditor && (
          <div className="col-span-2 rounded-2xl bg-gradient-to-r from-[#FFF5EA] to-white dark:from-[#261D15] dark:to-slate-900 border border-amber-200/80 dark:border-amber-900/60 p-3.5 sm:p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                  Pengaturan Limit Harian Kantin &amp; Kartu Pintar
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowLimitEditor(false)}
                aria-label="Tutup pengaturan limit"
                className="p-1 rounded-lg text-slate-500 hover:bg-amber-100/70 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <select
                aria-label="Batas belanja harian kantin"
                value={customLimit}
                onChange={(e) => onChangeCustomLimit(Number(e.target.value))}
                className="flex-1 text-xs px-3 py-2 bg-white dark:bg-slate-800 border border-amber-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
              >
                <option value={15000}>Rp 15.000 / hari (Hemat)</option>
                <option value={25000}>Rp 25.000 / hari (Standar)</option>
                <option value={35000}>Rp 35.000 / hari (Lengkap)</option>
                <option value={50000}>Rp 50.000 / hari (Fleksibel)</option>
              </select>
              <button
                type="button"
                onClick={() => wallet && onUpdateDailyLimit(wallet.id)}
                disabled={!wallet}
                className="px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 dark:bg-amber-600 dark:hover:bg-amber-500 disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                Terapkan Limit
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-amber-200/50 dark:border-amber-900/40 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <QrCode className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                <span className="text-slate-700 dark:text-slate-300 font-medium truncate">
                  Kartu Pintar Siswa · <span className="font-mono text-[11px]">{card?.cardUid || card?.nfcUid || 'NFC-ACTIVE'}</span>
                </span>
              </div>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{card?.status === 'BLOCKED' ? 'Diblokir' : 'Aktif & Terlindungi'}</span>
              </span>
            </div>
          </div>
        )}
      </section>

      {/* 5. KALENDER KEGIATAN & KONSULTASI (Matches mockup 7-day purple highlight + accented schedule card) */}
      <section
        ref={calendarRef}
        className="rounded-[24px] bg-white dark:bg-slate-900 border border-white dark:border-slate-800 p-4 sm:p-5 shadow-[0_6px_20px_-8px_rgba(79,70,229,0.12)] space-y-3.5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-sans text-[15px] sm:text-base font-extrabold text-slate-900 dark:text-white">
            Kalender Kegiatan
          </h2>
          <button
            type="button"
            onClick={() => onNavigate?.('events')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B52E5] dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Lihat Kalender</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* 7-Day Horizontal Strip */}
        <div className="grid grid-cols-7 gap-1.5">
          {weekDays.map((d) => {
            const isSelected = selectedDayIso === d.iso;
            const hasDot = datesWithAgenda.has(d.iso) || d.isToday;
            return (
              <button
                key={d.iso}
                type="button"
                onClick={() => setSelectedDayIso(isSelected ? 'ALL' : d.iso)}
                className={`rounded-2xl py-2 px-1 flex flex-col items-center justify-center transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-gradient-to-b from-[#7E6CF8] to-[#5746E5] text-white shadow-[0_6px_14px_-4px_rgba(91,82,229,0.55)]'
                    : 'bg-[#F6F7FB] dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 hover:bg-indigo-50/80 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className={`text-[10.5px] font-medium ${
                    isSelected
                      ? 'text-indigo-100'
                      : d.isSunday
                      ? 'text-rose-500 dark:text-rose-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {d.dayName}
                </span>
                <span
                  className={`text-sm font-extrabold tabular-nums mt-0.5 leading-none ${
                    isSelected
                      ? 'text-white'
                      : d.isSunday
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                >
                  {d.dayNum}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-1 ${
                    hasDot
                      ? isSelected
                        ? 'bg-white'
                        : 'bg-[#5B52E5]'
                      : 'bg-transparent'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Accented Agenda & Consultation Rows */}
        {visibleAgenda.length > 0 ? (
          <div className="space-y-2">
            {visibleAgenda.map((item) => (
              <div
                key={`${item.kind}-${item.id}`}
                className="rounded-2xl bg-[#F6F5FE] dark:bg-slate-800/60 border border-indigo-100/80 dark:border-slate-700/80 border-l-4 border-l-[#6355F5] px-3 py-2.5 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-white tabular-nums shrink-0 w-11">
                    {item.timeText}
                  </div>
                  <Users className="w-4 h-4 text-[#6355F5] dark:text-indigo-400 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-white truncate">
                      {item.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </div>
                  </div>
                </div>

                {item.kind === 'CONFERENCE' ? (
                  <button
                    type="button"
                    onClick={() => onBookConference(item.id)}
                    disabled={bookingId === item.id}
                    className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#7B69F7] to-[#5B4CE6] hover:brightness-105 disabled:opacity-60 text-[11px] font-bold text-white shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {bookingId === item.id ? 'Proses...' : item.status === 'CONFIRMED' ? 'Terjadwal' : 'Konfirmasi'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigate?.('events')}
                    className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 text-[11px] font-bold text-[#5B4CE6] dark:text-indigo-300 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {item.status === 'REGISTERED' ? 'Terdaftar' : 'Detail'}
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500 text-center py-2">Belum ada jadwal kegiatan mendatang.</p>
        )}
      </section>

      {/* 6. TUGAS & PENGUMUMAN SEKOLAH (Compact 2-Col Below Fold) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Tugas & Pembelajaran */}
        <div
          ref={tasksRef}
          className="rounded-[24px] bg-white dark:bg-slate-900 border border-white dark:border-slate-800 p-4 sm:p-5 shadow-[0_6px_20px_-8px_rgba(79,70,229,0.12)] space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-sans text-[15px] sm:text-base font-extrabold text-slate-900 dark:text-white">
              Tugas &amp; Pembelajaran
            </h2>
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              {assignments.length} tugas
            </span>
          </div>

          {assignments.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {assignments.slice(0, 4).map((asg: any) => (
                <div key={asg.id} className="py-2.5 first:pt-1 last:pb-0 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {asg.title}
                    </div>
                    <div className="text-[11.5px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {asg.subjectName} · Tenggat {formatShortDate(asg.dueDate)}
                    </div>
                  </div>
                  <span
                    className={`text-xs font-bold tabular-nums whitespace-nowrap shrink-0 ${
                      asg.status === 'GRADED'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : asg.status === 'SUBMITTED'
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {asg.status === 'GRADED'
                      ? `Nilai ${asg.score}`
                      : asg.status === 'SUBMITTED'
                      ? 'Terkirim'
                      : 'Menunggu'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-2">Belum ada tugas kelas aktif saat ini.</p>
          )}
        </div>

        {/* Pengumuman Sekolah */}
        <div className="rounded-[24px] bg-white dark:bg-slate-900 border border-white dark:border-slate-800 p-4 sm:p-5 shadow-[0_6px_20px_-8px_rgba(79,70,229,0.12)] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-sans text-[15px] sm:text-base font-extrabold text-slate-900 dark:text-white">
              Pengumuman Sekolah
            </h2>
            <button
              type="button"
              onClick={() => onNavigate?.('announcements')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#5B52E5] dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {announcements.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {announcements.slice(0, 3).map((anc: any) => (
                <div key={anc.id} className="py-2.5 first:pt-1 last:pb-0 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-sans text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {anc.title}
                    </h3>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 tabular-nums">
                      {formatShortDate(anc.publishedAt)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {anc.content}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-2">Belum ada pengumuman sekolah terbaru.</p>
          )}
        </div>
      </section>

      {/* 7. QUICK ACCESS & DETAIL MODALS (JADWAL / KESEHATAN / ADMINISTRASI / TAGIHAN) */}
      {detailSheet && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            detailSheet === 'schedule'
              ? 'Jadwal Pelajaran Anak'
              : detailSheet === 'health'
              ? 'Kesehatan & UKS'
              : detailSheet === 'billing'
              ? 'Detail Tagihan & Pembayaran'
              : 'Administrasi & Data Siswa'
          }
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-xs p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg max-h-[85vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h2 className="font-sans text-base font-extrabold text-slate-900 dark:text-white">
                  {detailSheet === 'schedule'
                    ? 'Jadwal Pelajaran Anak'
                    : detailSheet === 'health'
                    ? 'Kesehatan & UKS'
                    : detailSheet === 'billing'
                    ? 'Tagihan & Pembayaran'
                    : 'Administrasi & Data Siswa'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {child.fullName} · {classroom?.name || 'Kelas belum ditetapkan'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailSheet(null)}
                aria-label="Tutup dialog"
                className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {detailSheet === 'schedule' && (
              <div className="space-y-2">
                {schedule.length > 0 ? (
                  schedule.map((slot: any) => (
                    <div
                      key={slot.id}
                      className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">{slot.subjectName}</div>
                        <div className="text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                          {slot.teacherName} · {slot.roomName}
                        </div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div className="font-bold text-[#5B52E5] dark:text-indigo-400">{slot.dayOfWeek}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 justify-end">
                          <Clock className="w-3 h-3" />
                          <span>
                            {slot.startTime}–{slot.endTime}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 py-4 text-center">Jadwal pelajaran belum tersedia.</p>
                )}
              </div>
            )}

            {detailSheet === 'billing' && (
              <div className="space-y-2.5">
                {invoices.length > 0 ? (
                  invoices.map((inv: any) => (
                    <div
                      key={inv.id}
                      className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">{inv.title}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                          {inv.invoiceNumber} · Jatuh tempo {formatShortDate(inv.dueDate)}
                        </div>
                        <div className="font-extrabold text-slate-900 dark:text-slate-100 mt-1 tabular-nums">
                          {formatIDR(inv.amountDue)}
                        </div>
                      </div>
                      {inv.status === 'PAID' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-1 rounded-full shrink-0">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Lunas</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onPayInvoice(inv.id)}
                          disabled={payingInvoiceId === inv.id}
                          className="px-3 py-1.5 rounded-xl bg-[#5B52E5] hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          <DollarSign className="w-3.5 h-3.5" />
                          <span>{payingInvoiceId === inv.id ? 'Proses...' : 'Bayar Online'}</span>
                        </button>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-slate-500 py-4 text-center">Tidak ada tagihan aktif.</p>
                )}
                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setDetailSheet(null);
                      onNavigate?.('finance');
                    }}
                    className="text-xs font-bold text-[#5B52E5] hover:underline cursor-pointer"
                  >
                    Buka halaman Keuangan lengkap →
                  </button>
                </div>
              </div>
            )}

            {detailSheet === 'health' && (
              <div className="space-y-3 text-xs">
                {healthProfile ? (
                  <div className="rounded-xl border border-rose-200/70 dark:border-rose-900/60 bg-rose-50/50 dark:bg-rose-950/30 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <HeartPulse className="w-4 h-4 text-rose-600" />
                        <span>Profil Medis Siswa</span>
                      </span>
                      <span className="font-bold text-rose-700 dark:text-rose-300">
                        Golongan Darah: {healthProfile.bloodType || '—'}
                      </span>
                    </div>
                    <div className="text-slate-700 dark:text-slate-300">
                      <strong>Alergi:</strong>{' '}
                      {healthProfile.allergies?.length ? healthProfile.allergies.join(', ') : 'Tidak ada alergi tercatat'}
                    </div>
                    {healthProfile.chronicConditions?.length > 0 && (
                      <div className="text-slate-700 dark:text-slate-300">
                        <strong>Kondisi Khusus:</strong> {healthProfile.chronicConditions.join(', ')}
                      </div>
                    )}
                    <div className="text-slate-500 dark:text-slate-400">
                      Kontak Darurat: {healthProfile.emergencyContactName} ({healthProfile.emergencyContactPhone})
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-500">Profil kesehatan UKS belum diisi oleh sekolah.</p>
                )}

                <div className="space-y-1.5">
                  <div className="font-bold text-slate-800 dark:text-slate-200">Riwayat Kunjungan UKS</div>
                  {clinicVisits.length > 0 ? (
                    clinicVisits.map((visit: any) => (
                      <div
                        key={visit.id}
                        className="rounded-xl border border-slate-200/80 dark:border-slate-800 p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900 dark:text-white">{visit.complaint}</span>
                          <span className="text-[11px] text-slate-500 tabular-nums">
                            {formatShortDate(visit.visitDate)}
                          </span>
                        </div>
                        <div className="text-slate-600 dark:text-slate-400">Tindakan: {visit.actionTaken}</div>
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-500">Belum ada catatan kunjungan UKS.</p>
                  )}
                </div>
              </div>
            )}

            {detailSheet === 'admin' && (
              <div className="space-y-3 text-xs">
                <div className="rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-3.5 divide-y divide-slate-200/70 dark:divide-slate-700/70">
                  <div className="py-2 first:pt-0 flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Nama Lengkap</span>
                    <span className="font-bold text-slate-900 dark:text-white">{child.fullName}</span>
                  </div>
                  <div className="py-2 flex justify-between gap-2 tabular-nums">
                    <span className="text-slate-500 dark:text-slate-400">NIS / NISN</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {child.nis} / {child.nisn}
                    </span>
                  </div>
                  <div className="py-2 flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Rombel / Kelas</span>
                    <span className="font-semibold text-slate-900 dark:text-white">{classroom?.name || '—'}</span>
                  </div>
                  <div className="py-2 flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Sekolah</span>
                    <span className="font-semibold text-slate-900 dark:text-white text-right">
                      {school?.name || '—'}
                    </span>
                  </div>
                  {school?.npsn && (
                    <div className="py-2 flex justify-between gap-2 tabular-nums">
                      <span className="text-slate-500 dark:text-slate-400">NPSN</span>
                      <span className="font-semibold text-slate-900 dark:text-white">{school.npsn}</span>
                    </div>
                  )}
                  <div className="py-2 last:pb-0 flex justify-between gap-2">
                    <span className="text-slate-500 dark:text-slate-400">Kartu Pintar Siswa</span>
                    <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                      {card?.cardUid || card?.nfcUid || 'Aktif'}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

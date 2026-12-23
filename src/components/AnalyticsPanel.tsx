import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { EarlyWarningSection } from './DomainModulesPanel.tsx';
import {
  BarChart3,
  Calendar,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Download,
  FileBarChart2,
  FileText,
  GraduationCap,
  Layers,
  PenLine,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Upload,
  Users,
  Wallet,
} from 'lucide-react';

const DataTools = lazy(() => import('./DataTools.tsx'));

const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

interface DailyPoint {
  date: string;
  recorded: number;
  present: number;
  rate: number | null;
}

interface WeeklyPoint {
  label: string;
  date: string;
  weekStart: string;
  weekEnd: string;
  recorded: number;
  present: number;
  rate: number | null;
}

interface GradeBand {
  count: number;
  pct: number;
}

interface GradeDistGroup {
  average: number | null;
  total: number;
  bands: {
    gte90: GradeBand;
    b80_89: GradeBand;
    b70_79: GradeBand;
    lt70: GradeBand;
  };
}

interface ClassroomSummary {
  id: string;
  name: string;
  gradeLevel: number;
  studentCount: number;
  attendanceRecorded: number;
  attendanceRate: number | null;
  gradedEntries: number;
  averageScore: number | null;
}

interface GradeRow {
  studentName: string;
  nis: string;
  classroomName: string;
  subjectName: string;
  assessmentTitle: string;
  score: number;
  maxScore: number;
  normalized: number;
  gradedAt: string;
}

interface PaymentRow {
  invoiceNumber: string;
  studentName: string;
  classroomName: string;
  title: string;
  dueDate: string;
  amountDue: number;
  amountPaid: number;
  status: string;
}

interface AnalyticsSnapshot {
  id: string;
  from: string;
  to: string;
  studentCount: number | null;
  teacherCount: number;
  classroomCount?: number;
  attendanceRate: number | null;
  attendanceRecorded: number | null;
  attendanceBreakdown?: {
    hadir: number;
    terlambat: number;
    sakit: number;
    izin: number;
    alfa: number;
  };
  dailyAttendance: DailyPoint[];
  weeklyAttendance?: WeeklyPoint[];
  feeCollectionRate: number | null;
  invoiced: number | null;
  paid: number | null;
  averageGpa: number | null;
  gradedEntries: number | null;
  classrooms?: ClassroomSummary[];
  gradeDistribution?: {
    all: GradeDistGroup;
    byClassroom: Record<string, GradeDistGroup>;
  };
  quickReports?: {
    gradesRows: GradeRow[];
    paymentRows: PaymentRow[];
    paymentSummary: {
      totalInvoices: number;
      paidCount: number;
      partialCount: number;
      unpaidCount: number;
      invoiced: number | null;
      paid: number | null;
      outstanding: number | null;
    };
    classRecapRows: ClassroomSummary[];
  };
  auditSummary?: {
    totalLogs: number;
    recentLogs: Array<{
      id: string;
      action: string;
      resource: string;
      userName: string;
      createdAt: string;
    }>;
  };
}

export interface AnalyticsPanelProps {
  token: string;
  schoolId: string;
  schoolName?: string;
  mode?: 'full' | 'embedded';
  canUseAI?: boolean;
  canAccessAudit?: boolean;
  canAccessExport?: boolean;
  onNavigate?: (tab: 'analytics' | 'audit' | 'portals') => void;
  onOpenAI?: (context: string) => void;
}

function formatShortDate(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const m = Number(parts[1]) - 1;
  return `${Number(parts[2])} ${months[m] || parts[1]}`;
}

function formatDisplayRange(from: string, to: string): string {
  const f = from.split('-');
  const t = to.split('-');
  if (f.length !== 3 || t.length !== 3) return `${from} – ${to}`;
  return `${f[2]}/${f[1]}/${f[0]} – ${t[2]}/${t[1]}/${t[0]}`;
}

function formatCurrency(val: number | null | undefined): string {
  if (val === null || val === undefined) return '—';
  return 'Rp' + Math.round(val).toLocaleString('id-ID');
}

function triggerCsvDownload(filename: string, rows: (string | number | null | undefined)[][]) {
  const escapeCell = (v: string | number | null | undefined) => {
    const s = v === null || v === undefined ? '' : String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = rows.map(r => r.map(escapeCell).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function AnalyticsHeroIllustration() {
  return (
    <svg
      viewBox="0 0 210 118"
      fill="none"
      aria-hidden="true"
      className="h-24 w-40 shrink-0 sm:h-28 sm:w-48 select-none"
    >
      <defs>
        <linearGradient id="anLaptopBody" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </linearGradient>
        <linearGradient id="anBar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7C5CFF" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient id="anPaper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E9E5FF" />
        </linearGradient>
      </defs>
      {/* Ambient glow */}
      <circle cx="96" cy="58" r="46" fill="#FFFFFF" fillOpacity="0.14" />
      <circle cx="164" cy="48" r="32" fill="#C4B5FD" fillOpacity="0.18" />

      {/* Potted plant on left */}
      <ellipse cx="26" cy="70" rx="10" ry="18" transform="rotate(-18 26 70)" fill="#4ADE80" />
      <ellipse cx="38" cy="68" rx="9" ry="17" transform="rotate(16 38 68)" fill="#22C55E" />
      <path d="M20 82H44L41 104C40.7 106.3 38.8 108 36.5 108H27.5C25.2 108 23.3 106.3 23 104L20 82Z" fill="#D97706" />
      <rect x="18" y="78" width="28" height="7" rx="3.5" fill="#F59E0B" />

      {/* Laptop screen */}
      <rect x="44" y="24" width="90" height="66" rx="10" fill="#4338CA" fillOpacity="0.4" />
      <rect x="46" y="22" width="88" height="64" rx="10" fill="url(#anLaptopBody)" />
      <rect x="52" y="29" width="76" height="50" rx="6" fill="#FFFFFF" />
      {/* Chart bars inside laptop */}
      <rect x="62" y="57" width="10" height="16" rx="4" fill="#818CF8" />
      <rect x="77" y="49" width="10" height="24" rx="4" fill="url(#anBar)" />
      <rect x="92" y="42" width="10" height="31" rx="4" fill="url(#anBar)" />
      <rect x="107" y="36" width="10" height="37" rx="4" fill="#4F46E5" />
      {/* Laptop base */}
      <path d="M36 90H142L147 98C148 99.6 146.8 102 144.8 102H33.2C31.2 102 30 99.6 31 98L36 90Z" fill="#A5B4FC" />
      <rect x="76" y="93" width="26" height="3" rx="1.5" fill="#6366F1" />

      {/* Checklist sheet on right */}
      <g transform="rotate(10 162 56)">
        <rect x="134" y="18" width="54" height="74" rx="10" fill="url(#anPaper)" />
        <path d="M144 33L147 36L152 30" stroke="#6D28D9" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="157" y="31" width="21" height="4.5" rx="2.2" fill="#A5B4FC" />
        <path d="M144 47L147 50L152 44" stroke="#6D28D9" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="157" y="45" width="21" height="4.5" rx="2.2" fill="#C4B5FD" />
        <path d="M144 61L147 64L152 58" stroke="#6D28D9" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="157" y="59" width="17" height="4.5" rx="2.2" fill="#A5B4FC" />
      </g>

      {/* Floating Pie Chart badge */}
      <circle cx="176" cy="82" r="20" fill="#FDE047" />
      <path d="M176 82L176 62A20 20 0 0 1 195 88Z" fill="#7C3AED" />
      <path d="M176 82L195 88A20 20 0 0 1 163 97Z" fill="#38BDF8" />
      <circle cx="176" cy="82" r="6" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  );
}

function AiMascotMini() {
  return (
    <svg viewBox="0 0 88 80" fill="none" aria-hidden="true" className="h-16 w-18 shrink-0 select-none">
      <circle cx="44" cy="40" r="34" fill="#FFFFFF" fillOpacity="0.14" />
      {/* Antenna */}
      <line x1="44" y1="8" x2="44" y2="17" stroke="#E0E7FF" strokeWidth="3" strokeLinecap="round" />
      <circle cx="44" cy="7" r="4" fill="#FDE047" />
      {/* Ear pads */}
      <rect x="14" y="29" width="8" height="18" rx="4" fill="#C4B5FD" />
      <rect x="66" y="29" width="8" height="18" rx="4" fill="#C4B5FD" />
      {/* Head */}
      <rect x="20" y="17" width="48" height="40" rx="18" fill="#F8FAFC" />
      {/* Visor */}
      <rect x="27" y="25" width="34" height="22" rx="10" fill="#1E1B4B" />
      {/* Smiling eyes */}
      <path d="M33 35C34.5 32.5 37.5 32.5 39 35" stroke="#67E8F9" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M49 35C50.5 32.5 53.5 32.5 55 35" stroke="#67E8F9" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M40 41C42.2 43.2 45.8 43.2 48 41" stroke="#A5F3FC" strokeWidth="2.2" strokeLinecap="round" />
      {/* Body */}
      <path d="M29 61C29 57.5 32 55 36 55H52C56 55 59 57.5 59 61V72H29V61Z" fill="#EEF2FF" />
      <circle cx="44" cy="64" r="4.5" fill="#6D28D9" />
      {/* Waving hand */}
      <circle cx="72" cy="54" r="6" fill="#F8FAFC" />
      {/* Sparkle */}
      <path d="M74 16L76 21L81 23L76 25L74 30L72 25L67 23L72 21L74 16Z" fill="#FDE047" />
    </svg>
  );
}

function AttendanceTrendChart({
  points,
  selectedIdx,
  onSelect,
}: {
  points: Array<{ label: string; fullDate: string; rate: number; recorded: number; present: number }>;
  selectedIdx: number;
  onSelect: (idx: number) => void;
}) {
  if (!points.length) {
    return (
      <div className="flex h-44 items-center justify-center rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 px-4 text-center text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900/50 dark:text-slate-300">
        Belum ada catatan presensi pada rentang tanggal terpilih.
      </div>
    );
  }

  const width = 320;
  const height = 166;
  const padL = 36;
  const padR = 16;
  const padT = 26;
  const padB = 26;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const rates = points.map(p => p.rate);
  const rawMin = Math.min(...rates);
  const yMin = rawMin >= 80 ? 75 : rawMin >= 60 ? 50 : 0;
  const yMax = 100;
  const ySpan = Math.max(10, yMax - yMin);
  const yTicks = [yMax, Math.round(yMin + ySpan * 0.66), Math.round(yMin + ySpan * 0.33), yMin];

  const coords = points.map((p, i) => {
    const x =
      points.length === 1
        ? padL + plotW / 2
        : padL + (i / (points.length - 1)) * plotW;
    const clamped = Math.min(yMax, Math.max(yMin, p.rate));
    const y = padT + (1 - (clamped - yMin) / ySpan) * plotH;
    return { x, y, ...p };
  });

  const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(' ');
  const areaPath =
    coords.length > 1
      ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
      : '';

  const activeIdx = Math.min(Math.max(0, selectedIdx), coords.length - 1);
  const active = coords[activeIdx];
  const labelStep = points.length <= 5 ? 1 : Math.ceil(points.length / 4);

  const badgeW = 54;
  const badgeX = Math.min(width - badgeW - 4, Math.max(padL, active.x - badgeW / 2));
  const badgeY = Math.max(2, active.y - 24);

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full overflow-visible"
        role="img"
        aria-label="Grafik tren kehadiran siswa"
      >
        <defs>
          <linearGradient id="attAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Horizontal gridlines */}
        {yTicks.map(tick => {
          const y = padT + (1 - (tick - yMin) / ySpan) * plotH;
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke="currentColor"
                className="text-slate-200 dark:text-slate-800"
                strokeWidth="1"
              />
              <text
                x={padL - 6}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-600 dark:fill-slate-400 text-[9.5px] font-medium tabular-nums"
              >
                {tick}%
              </text>
            </g>
          );
        })}

        {/* Area & Line */}
        {areaPath && <path d={areaPath} fill="url(#attAreaGrad)" />}
        {coords.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#7C3AED"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {/* Active highlight pill */}
        <g>
          <rect
            x={badgeX}
            y={badgeY}
            width={badgeW}
            height={18}
            rx="6"
            fill="#6D28D9"
          />
          <text
            x={badgeX + badgeW / 2}
            y={badgeY + 12.2}
            textAnchor="middle"
            className="fill-white text-[9.5px] font-bold tabular-nums"
          >
            {active.rate.toLocaleString('id-ID')}%
          </text>
        </g>

        {/* Data points */}
        {coords.map((c, idx) => {
          const isSel = idx === activeIdx;
          return (
            <g
              key={c.fullDate + idx}
              className="cursor-pointer"
              onClick={() => onSelect(idx)}
            >
              <circle cx={c.x} cy={c.y} r="10" fill="transparent" />
              <circle
                cx={c.x}
                cy={c.y}
                r={isSel ? 4.8 : 3.2}
                fill="#FFFFFF"
                stroke="#6D28D9"
                strokeWidth={isSel ? 2.6 : 2}
              />
            </g>
          );
        })}

        {/* X axis labels */}
        {coords.map((c, idx) => {
          const show = idx === 0 || idx === coords.length - 1 || idx % labelStep === 0;
          if (!show) return null;
          return (
            <text
              key={`lbl-${c.fullDate}-${idx}`}
              x={c.x}
              y={height - 6}
              textAnchor={idx === 0 ? 'start' : idx === coords.length - 1 ? 'end' : 'middle'}
              className="fill-slate-600 dark:fill-slate-400 text-[9px] font-medium"
            >
              {c.label}
            </text>
          );
        })}
      </svg>
      <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400">
        <span>
          Titik terpilih: <strong className="text-slate-800 dark:text-slate-200">{active.fullDate}</strong>
        </span>
        <span className="tabular-nums">
          {active.present}/{active.recorded} hadir
        </span>
      </div>
    </div>
  );
}

function GradeDistributionDonut({ dist }: { dist: GradeDistGroup }) {
  const radius = 44;
  const stroke = 13;
  const circumference = 2 * Math.PI * radius;

  const segments = [
    { key: 'gte90', label: '≥ 90', color: '#7C3AED', band: dist.bands.gte90 },
    { key: 'b80_89', label: '80 – 89', color: '#F59E0B', band: dist.bands.b80_89 },
    { key: 'b70_79', label: '70 – 79', color: '#38BDF8', band: dist.bands.b70_79 },
    { key: 'lt70', label: '< 70', color: '#22C55E', band: dist.bands.lt70 },
  ];

  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 116 116" className="h-full w-full -rotate-90" role="img" aria-label="Diagram distribusi nilai">
          <circle
            cx="58"
            cy="58"
            r={radius}
            fill="none"
            stroke="currentColor"
            className="text-slate-100 dark:text-slate-800"
            strokeWidth={stroke}
          />
          {dist.total > 0 &&
            segments.map(seg => {
              if (seg.band.count === 0) return null;
              const frac = seg.band.count / dist.total;
              const segLen = frac * circumference;
              const dashOffset = -offset;
              offset += segLen;
              return (
                <circle
                  key={seg.key}
                  cx="58"
                  cy="58"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={stroke}
                  strokeDasharray={`${segLen} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="butt"
                />
              );
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-lg font-extrabold tracking-tight tabular-nums text-slate-900 dark:text-white">
            {dist.average !== null ? dist.average.toLocaleString('id-ID') : '—'}
          </span>
          <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">Rata-rata</span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {segments.map(seg => (
          <div key={seg.key} className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: seg.color }}
                aria-hidden="true"
              />
              <span className="font-semibold text-slate-800 dark:text-slate-200">{seg.label}</span>
              <span className="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                ({seg.band.count})
              </span>
            </div>
            <span className="font-bold tabular-nums text-slate-900 dark:text-white">
              {seg.band.pct}%
            </span>
          </div>
        ))}
        {dist.total === 0 && (
          <p className="text-[11px] text-slate-600 dark:text-slate-400">
            Belum ada entri nilai pada filter kelas/tanggal ini.
          </p>
        )}
      </div>
    </div>
  );
}

export default function AnalyticsPanel({
  token,
  schoolId,
  schoolName,
  mode = 'full',
  canUseAI = true,
  canAccessAudit = true,
  canAccessExport = true,
  onNavigate,
  onOpenAI,
}: AnalyticsPanelProps) {
  const [from, setFrom] = useState(day(-29));
  const [to, setTo] = useState(day(0));
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'analytics' | 'reports' | 'export' | 'audit'>('analytics');
  const [trendGranularity, setTrendGranularity] = useState<'daily' | 'weekly'>('daily');
  const [selectedTrendIdx, setSelectedTrendIdx] = useState<number>(999);
  const [selectedClassroom, setSelectedClassroom] = useState<string>('ALL');
  const [showAllDates, setShowAllDates] = useState(false);
  const [activeReportTab, setActiveReportTab] = useState<'attendance' | 'grades' | 'payments' | 'recap'>('attendance');
  const [downloadNotice, setDownloadNotice] = useState('');

  const [data, setData] = useState<AnalyticsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const c = new AbortController();
    setData(null);
    setError('');
    setLoading(true);
    fetch(
      '/api/v1/schools/' +
        encodeURIComponent(schoolId) +
        '/analytics/snapshot?' +
        new URLSearchParams({ from, to }),
      { headers: { Authorization: 'Bearer ' + token }, signal: c.signal }
    )
      .then(async r => {
        const j = await r.json();
        if (!r.ok) throw Error(j.error?.message || 'Laporan gagal dimuat');
        return j.data as AnalyticsSnapshot;
      })
      .then(d => {
        if (!c.signal.aborted) {
          setData(d);
          setSelectedTrendIdx(999);
          setLoading(false);
        }
      })
      .catch(e => {
        if (!c.signal.aborted) {
          setError(e.message);
          setLoading(false);
        }
      });
    return () => c.abort();
  }, [token, schoolId, from, to]);

  const fmt = (n: number | null | undefined, suffix = '') =>
    n === null || n === undefined ? '—' : n.toLocaleString('id-ID') + suffix;

  const notifyDownload = (msg: string) => {
    setDownloadNotice(msg);
    window.setTimeout(() => setDownloadNotice(''), 3200);
  };

  const downloadAttendanceCsv = () => {
    if (!data) return;
    triggerCsvDownload('edumora-presensi-agregat.csv', [
      ['Tanggal', 'Presensi tercatat', 'Hadir/terlambat', 'Persentase (%)'],
      ...data.dailyAttendance.map(d => [d.date, d.recorded, d.present, d.rate ?? '']),
    ]);
    notifyDownload('CSV Presensi Agregat berhasil diunduh.');
  };

  const downloadGradesCsv = () => {
    const rows = data?.quickReports?.gradesRows || [];
    triggerCsvDownload('edumora-hasil-belajar.csv', [
      ['Nama Siswa', 'NIS', 'Kelas', 'Mata Pelajaran', 'Asesmen', 'Skor', 'Skor Maks', 'Nilai Normalisasi', 'Tanggal'],
      ...rows.map(r => [
        r.studentName,
        r.nis,
        r.classroomName,
        r.subjectName,
        r.assessmentTitle,
        r.score,
        r.maxScore,
        r.normalized,
        r.gradedAt,
      ]),
    ]);
    notifyDownload(`CSV Hasil Belajar (${rows.length} entri) berhasil diunduh.`);
  };

  const downloadPaymentsCsv = () => {
    const rows = data?.quickReports?.paymentRows || [];
    triggerCsvDownload('edumora-laporan-pembayaran.csv', [
      ['No Tagihan', 'Nama Siswa', 'Kelas', 'Judul', 'Jatuh Tempo', 'Tagihan (IDR)', 'Dibayar (IDR)', 'Status'],
      ...rows.map(r => [
        r.invoiceNumber,
        r.studentName,
        r.classroomName,
        r.title,
        r.dueDate,
        r.amountDue,
        r.amountPaid,
        r.status,
      ]),
    ]);
    notifyDownload(`CSV Laporan Pembayaran (${rows.length} tagihan) berhasil diunduh.`);
  };

  const downloadClassRecapCsv = () => {
    const rows = data?.quickReports?.classRecapRows || [];
    triggerCsvDownload('edumora-rekap-nilai-kelas.csv', [
      ['Kelas', 'Siswa Aktif', 'Catatan Presensi', 'Kehadiran (%)', 'Entri Nilai', 'Rata-rata Nilai'],
      ...rows.map(r => [
        r.name,
        r.studentCount,
        r.attendanceRecorded,
        r.attendanceRate ?? '',
        r.gradedEntries,
        r.averageScore ?? '',
      ]),
    ]);
    notifyDownload(`CSV Rekap Nilai per Kelas (${rows.length} rombel) berhasil diunduh.`);
  };

  const trendPoints = useMemo(() => {
    if (!data) return [];
    if (trendGranularity === 'weekly' && data.weeklyAttendance?.length) {
      return data.weeklyAttendance.map(w => ({
        label: w.label,
        fullDate: `${formatShortDate(w.weekStart)} – ${formatShortDate(w.weekEnd)}`,
        rate: Number(w.rate ?? 0),
        recorded: w.recorded,
        present: w.present,
      }));
    }
    return data.dailyAttendance.map(d => ({
      label: formatShortDate(d.date),
      fullDate: d.date,
      rate: Number(d.rate ?? 0),
      recorded: d.recorded,
      present: d.present,
    }));
  }, [data, trendGranularity]);

  const activeGradeDist: GradeDistGroup = useMemo(() => {
    const empty: GradeDistGroup = {
      average: data?.averageGpa ?? null,
      total: data?.gradedEntries ?? 0,
      bands: {
        gte90: { count: 0, pct: 0 },
        b80_89: { count: 0, pct: 0 },
        b70_79: { count: 0, pct: 0 },
        lt70: { count: 0, pct: 0 },
      },
    };
    if (!data?.gradeDistribution) return empty;
    if (selectedClassroom === 'ALL') return data.gradeDistribution.all;
    return data.gradeDistribution.byClassroom[selectedClassroom] || empty;
  }, [data, selectedClassroom]);

  const visibleDailyRows = useMemo(() => {
    if (!data) return [];
    const sortedDesc = [...data.dailyAttendance].sort((a, b) => a.date.localeCompare(b.date));
    return showAllDates ? sortedDesc : sortedDesc.slice(0, 5);
  }, [data, showAllDates]);

  const kpiCards = useMemo(() => {
    if (!data) return [];
    return [
      {
        label: 'Siswa Aktif',
        value: fmt(data.studentCount),
        icon: Users,
        iconBg: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
        cardTint: 'bg-[#F8F6FF] dark:bg-slate-900/70',
      },
      {
        label: 'Guru Aktif',
        value: fmt(data.teacherCount),
        icon: GraduationCap,
        iconBg: 'bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300',
        cardTint: 'bg-[#F4F9FF] dark:bg-slate-900/70',
      },
      {
        label: 'Rombel',
        value: fmt(data.classroomCount ?? data.classrooms?.length ?? null),
        icon: Layers,
        iconBg: 'bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300',
        cardTint: 'bg-[#FFF9F2] dark:bg-slate-900/70',
      },
      {
        label: 'Kehadiran Tercatat',
        value: fmt(data.attendanceRate, '%'),
        icon: Calendar,
        iconBg: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300',
        cardTint: 'bg-[#F3FCF7] dark:bg-slate-900/70',
      },
      {
        label: 'Rasio Pembayaran',
        value: fmt(data.feeCollectionRate, '%'),
        icon: Wallet,
        iconBg: 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300',
        cardTint: 'bg-[#FFF5F7] dark:bg-slate-900/70',
      },
      {
        label: 'Rata-rata Nilai',
        value: fmt(data.averageGpa),
        icon: Star,
        iconBg: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300',
        cardTint: 'bg-[#F5F6FF] dark:bg-slate-900/70',
      },
      {
        label: 'Catatan Presensi',
        value: fmt(data.attendanceRecorded),
        icon: ClipboardCheck,
        iconBg: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-950/70 dark:text-cyan-300',
        cardTint: 'bg-[#F2FAFC] dark:bg-slate-900/70',
      },
      {
        label: 'Entri Nilai',
        value: fmt(data.gradedEntries),
        icon: PenLine,
        iconBg: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/70 dark:text-yellow-300',
        cardTint: 'bg-[#FFFDF2] dark:bg-slate-900/70',
      },
    ];
  }, [data]);

  const applyRangePreset = (days: number) => {
    setTo(day(0));
    setFrom(day(-(days - 1)));
    setShowDatePicker(false);
  };

  const openAiAnalysis = () => {
    const summary = data
      ? `Analisis kinerja ${schoolName || 'sekolah'} (${from} s.d. ${to}): Siswa aktif ${data.studentCount ?? 0}, Guru aktif ${data.teacherCount}, Kehadiran tercatat ${data.attendanceRate ?? 0}%, Rasio pembayaran ${data.feeCollectionRate ?? 0}%, Rata-rata nilai ${data.averageGpa ?? 0}. Berikan temuan utama dan 3 rekomendasi peningkatan mutu.`
      : `Analisis kinerja dan rekomendasi peningkatan mutu ${schoolName || 'sekolah'}.`;
    if (onOpenAI) {
      onOpenAI(summary);
    } else if (onNavigate) {
      sessionStorage.setItem('edumora.ai.context', summary);
      onNavigate('portals');
    }
  };

  // Shared Date Range + Download Toolbar
  const renderFilterToolbar = () => (
    <div className="space-y-2.5">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={() => setShowDatePicker(v => !v)}
          aria-expanded={showDatePicker}
          className="inline-flex min-h-[44px] items-center justify-between gap-2 rounded-2xl border border-indigo-100 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-xs transition hover:border-indigo-300 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-100 cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <Calendar className="h-4 w-4 shrink-0 text-violet-700 dark:text-violet-400" />
            <span className="tabular-nums truncate">{formatDisplayRange(from, to)}</span>
          </span>
          <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${showDatePicker ? 'rotate-180' : ''}`} />
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {data && (
            <button
              type="button"
              onClick={downloadAttendanceCsv}
              className="inline-flex min-h-[44px] flex-1 sm:flex-none items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-white px-4 py-2 text-xs font-bold text-slate-900 shadow-xs transition hover:bg-indigo-50 dark:border-slate-700 dark:bg-[#141c28] dark:text-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-4 w-4 shrink-0 text-violet-700 dark:text-violet-400" />
              <span>Unduh CSV presensi agregat</span>
            </button>
          )}
          {mode === 'embedded' && onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('analytics')}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-2xl bg-violet-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-violet-800 cursor-pointer"
            >
              <span>Buka Laporan</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {showDatePicker && (
        <div className="rounded-2xl border border-indigo-100 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-[#141c28]">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tanggal Mulai
              <input
                type="date"
                value={from}
                onChange={e => {
                  if (e.target.value) setFrom(e.target.value);
                }}
                className="mt-1 block min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Tanggal Selesai
              <input
                type="date"
                value={to}
                onChange={e => {
                  if (e.target.value) setTo(e.target.value);
                }}
                className="mt-1 block min-h-[40px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {[
              { label: '7 Hari', days: 7 },
              { label: '30 Hari', days: 30 },
              { label: '90 Hari', days: 90 },
            ].map(p => (
              <button
                key={p.days}
                type="button"
                onClick={() => applyRangePreset(p.days)}
                className="min-h-[34px] rounded-xl border border-indigo-100 bg-indigo-50/70 px-3 py-1 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // Embedded compact card for Principal overview (preserves exact heading & button for E2E tests!)
  if (mode === 'embedded') {
    return (
      <section className="space-y-4 rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
              <BarChart3 className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
                Analitik sekolah · catatan aktual
              </h2>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                Dihitung langsung dari catatan presensi, tagihan, dan asesmen sekolah
              </p>
            </div>
          </div>
        </div>

        {renderFilterToolbar()}

        {downloadNotice && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
            {downloadNotice}
          </p>
        )}

        {error && (
          <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
            {error}
          </p>
        )}

        {loading && !error && (
          <div className="flex items-center gap-2 py-4 text-xs text-slate-600 dark:text-slate-400">
            <RefreshCw className="h-4 w-4 animate-spin text-violet-700" />
            Menghitung metrik aktual sekolah…
          </div>
        )}

        {data && (
          <>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {kpiCards.map(item => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className={`flex items-center gap-2.5 rounded-2xl border border-indigo-50 p-3 dark:border-slate-800 ${item.cardTint}`}
                  >
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-400">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-base font-extrabold tabular-nums text-slate-900 dark:text-white">
                        {item.value}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {data.dailyAttendance.length > 0 && (
              <div className="space-y-1.5 rounded-2xl border border-indigo-50 bg-[#FAFAFE] p-3 dark:border-slate-800 dark:bg-slate-900/50">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200">Kehadiran per Tanggal</span>
                  {data.dailyAttendance.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAllDates(v => !v)}
                      className="font-semibold text-violet-700 hover:underline dark:text-violet-400 cursor-pointer"
                    >
                      {showAllDates ? 'Ringkas' : `Lihat Semua (${data.dailyAttendance.length})`}
                    </button>
                  )}
                </div>
                <div className="space-y-1.5 pt-1 text-xs">
                  {visibleDailyRows.map(d => (
                    <div className="grid grid-cols-[88px_1fr_48px] items-center gap-2.5" key={d.date}>
                      <span className="font-mono text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        {d.date}
                      </span>
                      <div className="h-2 overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-violet-700 to-indigo-500"
                          style={{ width: `${Math.min(100, Math.max(0, Number(d.rate || 0)))}%` }}
                        />
                      </div>
                      <span className="text-right font-mono text-[11px] font-bold tabular-nums text-slate-900 dark:text-slate-100">
                        {fmt(d.rate, '%')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </section>
    );
  }

  // FULL DEDICATED PAGE: Analitik & Laporan
  const navTabs: Array<{
    id: 'analytics' | 'reports' | 'export' | 'audit';
    label: string;
    icon: typeof BarChart3;
    visible: boolean;
  }> = [
    { id: 'analytics', label: 'Analitik Sekolah', icon: BarChart3, visible: true },
    { id: 'reports', label: 'Laporan', icon: FileText, visible: true },
    { id: 'export', label: 'Pusat Ekspor', icon: Upload, visible: canAccessExport },
    { id: 'audit', label: 'Audit & Kepatuhan', icon: ShieldCheck, visible: canAccessAudit },
  ];

  const activeTabs = navTabs.filter(t => t.visible);

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      {/* 1. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5B35D5] via-[#6C42E4] to-[#8762F3] p-5 text-white shadow-md">
        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3.5">
            <span className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-xs">
              <BarChart3 className="h-6 w-6 text-white" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 sm:hidden mb-1">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/20">
                  <BarChart3 className="h-4.5 w-4.5 text-white" />
                </span>
                <span className="text-[11px] font-semibold text-white/90 truncate">
                  {schoolName || 'Sekolah'}
                </span>
              </div>
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
                Analitik &amp; Laporan
              </h1>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-white/90 sm:text-sm">
                Pantau kinerja sekolah dan unduh laporan secara lengkap, cepat, dan akurat.
              </p>
            </div>
          </div>
          <AnalyticsHeroIllustration />
        </div>
      </section>

      {/* 2. 4-TAB SEGMENTED NAVIGATION */}
      <nav
        aria-label="Navigasi Analitik dan Laporan"
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {activeTabs.map(tab => {
          const Icon = tab.icon;
          const active = activeSubTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveSubTab(tab.id)}
              className={`flex min-h-[44px] items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#5B35D5] to-[#7448EE] text-white shadow-sm'
                  : 'border border-indigo-100/90 bg-white text-slate-800 hover:bg-indigo-50/70 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {downloadNotice && (
        <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200">
          {downloadNotice}
        </p>
      )}

      {/* TAB 1: ANALITIK SEKOLAH */}
      {activeSubTab === 'analytics' && (
        <div className="space-y-4">
          {renderFilterToolbar()}

          {error && (
            <p role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-200">
              {error}
            </p>
          )}

          {loading && !error && (
            <div className="flex items-center justify-center gap-2 rounded-3xl border border-indigo-100 bg-white py-12 text-xs font-medium text-slate-600 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-300">
              <RefreshCw className="h-4 w-4 animate-spin text-violet-700" />
              Menghitung metrik aktual sekolah…
            </div>
          )}

          {data && (
            <>
              {/* 3. RINGKASAN KINERJA SEKOLAH */}
              <section className="rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
                <div className="mb-3.5 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
                    <h2 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base dark:text-white">
                      Ringkasan Kinerja Sekolah
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('reports')}
                    className="inline-flex items-center gap-0.5 text-xs font-bold text-violet-700 hover:underline dark:text-violet-400 cursor-pointer"
                  >
                    <span>Lihat Detail</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {kpiCards.map(item => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className={`flex items-center gap-2.5 rounded-2xl border border-indigo-50/90 p-3 dark:border-slate-800 ${item.cardTint}`}
                      >
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${item.iconBg}`}>
                          <Icon className="h-4.5 w-4.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-400">
                            {item.label}
                          </p>
                          <p className="mt-0.5 text-base font-extrabold tabular-nums text-slate-900 sm:text-lg dark:text-white">
                            {item.value}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <p className="mt-3 text-[11px] text-slate-600 dark:text-slate-400">
                  Persentase kehadiran dan rasio pembayaran dihitung dari catatan aktual pada rentang tanggal terpilih. Tanda — berarti belum ada data atau modul belum aktif.
                </p>
              </section>

              {/* 4. CHARTS GRID: TREN KEHADIRAN & DISTRIBUSI NILAI */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Tren Kehadiran */}
                <section className="rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Calendar className="h-4.5 w-4.5 shrink-0 text-violet-700 dark:text-violet-400" />
                      <h2 className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                        Tren Kehadiran
                      </h2>
                    </div>
                    <select
                      aria-label="Periode tren kehadiran"
                      value={trendGranularity}
                      onChange={e => {
                        setTrendGranularity(e.target.value as 'daily' | 'weekly');
                        setSelectedTrendIdx(999);
                      }}
                      className="min-h-[34px] rounded-xl border border-indigo-100 bg-indigo-50/50 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <option value="daily">Harian</option>
                      <option value="weekly">Mingguan</option>
                    </select>
                  </div>

                  <AttendanceTrendChart
                    points={trendPoints}
                    selectedIdx={selectedTrendIdx}
                    onSelect={setSelectedTrendIdx}
                  />

                  {data.attendanceBreakdown && (
                    <div className="mt-3 grid grid-cols-5 gap-1.5 border-t border-slate-100 pt-2.5 text-center text-[10px] dark:border-slate-800">
                      {[
                        ['Hadir', data.attendanceBreakdown.hadir, 'text-emerald-700 dark:text-emerald-400'],
                        ['Telat', data.attendanceBreakdown.terlambat, 'text-amber-700 dark:text-amber-400'],
                        ['Sakit', data.attendanceBreakdown.sakit, 'text-sky-700 dark:text-sky-400'],
                        ['Izin', data.attendanceBreakdown.izin, 'text-indigo-700 dark:text-indigo-400'],
                        ['Alfa', data.attendanceBreakdown.alfa, 'text-rose-700 dark:text-rose-400'],
                      ].map(([lbl, cnt, cls]) => (
                        <div key={String(lbl)} className="rounded-xl bg-slate-50 py-1.5 dark:bg-slate-900/70">
                          <div className={`font-extrabold tabular-nums text-xs ${cls}`}>{cnt}</div>
                          <div className="text-slate-600 dark:text-slate-400">{lbl}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Distribusi Nilai */}
                <section className="rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <BarChart3 className="h-4.5 w-4.5 shrink-0 text-violet-700 dark:text-violet-400" />
                      <h2 className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                        Distribusi Nilai
                      </h2>
                    </div>
                    <select
                      aria-label="Filter kelas distribusi nilai"
                      value={selectedClassroom}
                      onChange={e => setSelectedClassroom(e.target.value)}
                      className="min-h-[34px] max-w-[140px] rounded-xl border border-indigo-100 bg-indigo-50/50 px-2.5 py-1 text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                    >
                      <option value="ALL">Semua Kelas</option>
                      {(data.classrooms || []).map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <GradeDistributionDonut dist={activeGradeDist} />

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    <span>Total entri dinilai</span>
                    <strong className="tabular-nums text-slate-900 dark:text-white">
                      {activeGradeDist.total} entri
                    </strong>
                  </div>
                </section>
              </div>

              {/* 5. BOTTOM BENTO: KEHADIRAN PER TANGGAL & LAPORAN CEPAT */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Kehadiran per Tanggal */}
                <section className="flex flex-col justify-between rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
                  <div>
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
                        <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          Kehadiran per Tanggal
                        </h2>
                      </div>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 tabular-nums">
                        {data.dailyAttendance.length} hari
                      </span>
                    </div>

                    {data.dailyAttendance.length === 0 ? (
                      <p className="rounded-2xl border border-dashed border-slate-200 px-3 py-6 text-center text-xs text-slate-600 dark:border-slate-700 dark:text-slate-400">
                        Belum ada catatan presensi pada rentang tanggal yang dipilih.
                      </p>
                    ) : (
                      <div className="space-y-2.5 text-xs">
                        {visibleDailyRows.map(d => (
                          <div
                            className="grid grid-cols-[88px_1fr_48px] items-center gap-3"
                            key={d.date}
                          >
                            <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                              {d.date}
                            </span>
                            <div className="h-2.5 overflow-hidden rounded-full bg-indigo-100/90 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-[#5B35D5] to-[#8762F3]"
                                style={{ width: `${Math.min(100, Math.max(0, Number(d.rate || 0)))}%` }}
                              />
                            </div>
                            <span className="text-right font-mono text-xs font-bold tabular-nums text-slate-900 dark:text-white">
                              {fmt(d.rate, '%')}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {data.dailyAttendance.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAllDates(v => !v)}
                      className="mt-4 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-xs font-bold text-violet-800 transition hover:bg-indigo-100/80 dark:border-slate-700 dark:bg-slate-800 dark:text-violet-300 cursor-pointer"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      <span>
                        {showAllDates
                          ? 'Tampilkan Ringkas'
                          : `Lihat Semua (${data.dailyAttendance.length} Tanggal)`}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </section>

                {/* Laporan Cepat */}
                <section className="flex flex-col justify-between rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
                  <div>
                    <div className="mb-3 flex items-center gap-2">
                      <FileBarChart2 className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
                      <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        Laporan Cepat
                      </h2>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      {[
                        {
                          title: 'Kehadiran Siswa',
                          sub: `${data.dailyAttendance.length} hari · CSV`,
                          icon: Users,
                          tint: 'bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300',
                          action: () => {
                            setActiveReportTab('attendance');
                            setActiveSubTab('reports');
                          },
                        },
                        {
                          title: 'Hasil Belajar',
                          sub: `${data.gradedEntries ?? 0} entri · CSV`,
                          icon: GraduationCap,
                          tint: 'bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
                          action: () => {
                            setActiveReportTab('grades');
                            setActiveSubTab('reports');
                          },
                        },
                        {
                          title: 'Pembayaran',
                          sub: `${data.quickReports?.paymentSummary.totalInvoices ?? 0} tagihan`,
                          icon: Wallet,
                          tint: 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
                          action: () => {
                            setActiveReportTab('payments');
                            setActiveSubTab('reports');
                          },
                        },
                        {
                          title: 'Rekap Nilai',
                          sub: `${data.classrooms?.length ?? 0} rombel`,
                          icon: BarChart3,
                          tint: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300',
                          action: () => {
                            setActiveReportTab('recap');
                            setActiveSubTab('reports');
                          },
                        },
                      ].map(rep => {
                        const Icon = rep.icon;
                        return (
                          <button
                            key={rep.title}
                            type="button"
                            onClick={rep.action}
                            className="flex min-h-[60px] items-center justify-between gap-2 rounded-2xl border border-indigo-100/80 bg-[#FAFAFE] px-3 py-2.5 text-left transition hover:border-violet-300 hover:bg-violet-50/40 dark:border-slate-800 dark:bg-slate-900/60 dark:hover:border-violet-700 cursor-pointer"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${rep.tint}`}>
                                <Icon className="h-4 w-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                                  {rep.title}
                                </p>
                                <p className="truncate text-[10px] text-slate-600 dark:text-slate-400">
                                  {rep.sub}
                                </p>
                              </div>
                            </div>
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveSubTab('reports')}
                    className="mt-4 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-indigo-100 bg-indigo-50/60 px-3 py-2 text-xs font-bold text-violet-800 transition hover:bg-indigo-100/80 dark:border-slate-700 dark:bg-slate-800 dark:text-violet-300 cursor-pointer"
                  >
                    <span>Lihat Semua Laporan</span>
                  </button>
                </section>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: LAPORAN LENGKAP & UNDUH CEPAT */}
      {activeSubTab === 'reports' && (
        <section className="space-y-4 rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                Pusat Laporan Operasional
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Periode {formatDisplayRange(from, to)} · Semua laporan disusun dari catatan aktual sekolah
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-bold text-indigo-900 hover:bg-indigo-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Cetak / PDF</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { id: 'attendance', label: 'Kehadiran Siswa' },
              { id: 'grades', label: 'Hasil Belajar' },
              { id: 'payments', label: 'Pembayaran' },
              { id: 'recap', label: 'Rekap Nilai Kelas' },
            ].map(r => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveReportTab(r.id as typeof activeReportTab)}
                className={`min-h-[40px] rounded-xl px-3 py-2 text-xs font-bold transition cursor-pointer ${
                  activeReportTab === r.id
                    ? 'bg-violet-700 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          {!data ? (
            <p className="py-8 text-center text-xs text-slate-600">Memuat data laporan…</p>
          ) : activeReportTab === 'attendance' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {data.dailyAttendance.length} hari tercatat · Rata-rata {fmt(data.attendanceRate, '%')}
                </span>
                <button
                  type="button"
                  onClick={downloadAttendanceCsv}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh CSV Presensi</span>
                </button>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2.5 font-bold">Tanggal</th>
                      <th className="px-3 py-2.5 text-right font-bold">Tercatat</th>
                      <th className="px-3 py-2.5 text-right font-bold">Hadir/Telat</th>
                      <th className="px-3 py-2.5 text-right font-bold">Persentase</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.dailyAttendance.map(d => (
                      <tr key={d.date} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-3 py-2 font-mono text-slate-800 dark:text-slate-200">{d.date}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{d.recorded}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{d.present}</td>
                        <td className="px-3 py-2 text-right font-bold tabular-nums text-violet-700 dark:text-violet-400">
                          {fmt(d.rate, '%')}
                        </td>
                      </tr>
                    ))}
                    {data.dailyAttendance.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-3 py-6 text-center text-slate-500">
                          Belum ada data presensi pada periode ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeReportTab === 'grades' ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {data.quickReports?.gradesRows.length ?? 0} entri nilai · Rata-rata {fmt(data.averageGpa)}
                </span>
                <button
                  type="button"
                  onClick={downloadGradesCsv}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh CSV Hasil Belajar</span>
                </button>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2.5 font-bold">Siswa</th>
                      <th className="px-3 py-2.5 font-bold">Kelas</th>
                      <th className="px-3 py-2.5 font-bold">Mapel / Asesmen</th>
                      <th className="px-3 py-2.5 text-right font-bold">Nilai</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.quickReports?.gradesRows || []).map((g, i) => (
                      <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-3 py-2 font-semibold text-slate-900 dark:text-white">{g.studentName}</td>
                        <td className="px-3 py-2 text-slate-700 dark:text-slate-300">{g.classroomName}</td>
                        <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                          {g.subjectName} · {g.assessmentTitle}
                        </td>
                        <td className="px-3 py-2 text-right font-bold tabular-nums text-violet-700 dark:text-violet-400">
                          {g.normalized.toLocaleString('id-ID')}
                        </td>
                      </tr>
                    ))}
                    {(data.quickReports?.gradesRows || []).length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-3 py-6 text-center text-slate-500">
                          Belum ada entri nilai pada periode ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeReportTab === 'payments' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
                  <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">Diterima</p>
                  <p className="mt-0.5 text-sm font-extrabold tabular-nums text-emerald-900 dark:text-white">
                    {formatCurrency(data.quickReports?.paymentSummary.paid)}
                  </p>
                </div>
                <div className="rounded-2xl bg-indigo-50 p-3 dark:bg-indigo-950/40">
                  <p className="text-[11px] font-medium text-indigo-800 dark:text-indigo-300">Total Tagihan</p>
                  <p className="mt-0.5 text-sm font-extrabold tabular-nums text-indigo-900 dark:text-white">
                    {formatCurrency(data.quickReports?.paymentSummary.invoiced)}
                  </p>
                </div>
                <div className="rounded-2xl bg-rose-50 p-3 dark:bg-rose-950/40">
                  <p className="text-[11px] font-medium text-rose-800 dark:text-rose-300">Sisa Tagihan</p>
                  <p className="mt-0.5 text-sm font-extrabold tabular-nums text-rose-900 dark:text-white">
                    {formatCurrency(data.quickReports?.paymentSummary.outstanding)}
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={downloadPaymentsCsv}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh CSV Pembayaran</span>
                </button>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2.5 font-bold">Siswa</th>
                      <th className="px-3 py-2.5 font-bold">Tagihan</th>
                      <th className="px-3 py-2.5 text-right font-bold">Dibayar</th>
                      <th className="px-3 py-2.5 text-right font-bold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.quickReports?.paymentRows || []).map(p => (
                      <tr key={p.invoiceNumber} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-3 py-2 font-semibold text-slate-900 dark:text-white">
                          {p.studentName}
                          <span className="block text-[10px] font-normal text-slate-500">{p.classroomName}</span>
                        </td>
                        <td className="px-3 py-2 text-slate-700 dark:text-slate-300">
                          {p.title}
                          <span className="block text-[10px] text-slate-500">Jatuh tempo {p.dueDate}</span>
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">
                          {formatCurrency(p.amountPaid)}
                        </td>
                        <td className="px-3 py-2 text-right font-bold">
                          <span
                            className={
                              p.status === 'PAID'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : p.status === 'PARTIAL'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-rose-700 dark:text-rose-400'
                            }
                          >
                            {p.status === 'PAID' ? 'Lunas' : p.status === 'PARTIAL' ? 'Sebagian' : 'Belum Bayar'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {(data.quickReports?.paymentRows || []).length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-3 py-6 text-center text-slate-500">
                          Belum ada tagihan pada periode ini.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Rekap kinerja per rombongan belajar ({data.classrooms?.length ?? 0} kelas)
                </span>
                <button
                  type="button"
                  onClick={downloadClassRecapCsv}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh CSV Rekap Kelas</span>
                </button>
              </div>
              <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                    <tr>
                      <th className="px-3 py-2.5 font-bold">Kelas</th>
                      <th className="px-3 py-2.5 text-right font-bold">Siswa</th>
                      <th className="px-3 py-2.5 text-right font-bold">Kehadiran</th>
                      <th className="px-3 py-2.5 text-right font-bold">Rata Nilai</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.quickReports?.classRecapRows || []).map(c => (
                      <tr key={c.id} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-3 py-2 font-bold text-slate-900 dark:text-white">{c.name}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{c.studentCount}</td>
                        <td className="px-3 py-2 text-right tabular-nums">{fmt(c.attendanceRate, '%')}</td>
                        <td className="px-3 py-2 text-right font-bold tabular-nums text-violet-700 dark:text-violet-400">
                          {fmt(c.averageScore)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: PUSAT EKSPOR & TINDAKAN MASSAL */}
      {activeSubTab === 'export' && (
        <section className="space-y-3">
          <div className="rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mb-3 flex items-center gap-2">
              <Upload className="h-4.5 w-4.5 text-violet-700 dark:text-violet-400" />
              <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                Pusat Ekspor &amp; Tindakan Massal
              </h2>
            </div>
            <p className="mb-3 text-xs text-slate-600 dark:text-slate-400">
              Ekspor seluruh data modul sekolah ke CSV/Excel, cetak PDF, atau lakukan impor &amp; tindakan massal tervalidasi audit.
            </p>
            <Suspense fallback={<p className="py-4 text-xs text-slate-600">Memuat alat ekspor…</p>}>
              <DataTools token={token} schoolId={schoolId} />
            </Suspense>
          </div>
        </section>
      )}

      {/* TAB 4: AUDIT & KEPATUHAN */}
      {activeSubTab === 'audit' && (
        <section className="space-y-4 rounded-3xl border border-indigo-100/80 bg-white p-4 sm:p-5 shadow-xs dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                  Audit &amp; Kepatuhan UU PDP
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Jejak aktivitas sensitif dan perlindungan data pribadi terisolasi per sekolah
                </p>
              </div>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('audit')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-violet-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-violet-800 cursor-pointer"
              >
                <span>Buka Log Audit Lengkap</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div className="rounded-2xl border border-indigo-50 bg-[#F8F6FF] p-3.5 dark:border-slate-800 dark:bg-slate-900/60">
              <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                Total Catatan Jejak Audit Sekolah
              </p>
              <p className="mt-1 text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {fmt(data?.auditSummary?.totalLogs ?? 0)}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3.5 dark:border-slate-800 dark:bg-emerald-950/30">
              <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                Isolasi Data Multi-Tenant
              </p>
              <p className="mt-1 text-xs font-bold text-emerald-950 dark:text-emerald-100">
                Aktif · Akses laporan &amp; ekspor dibatasi sesuai peran pengguna
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Aktivitas Audit Terbaru
            </h3>
            {(data?.auditSummary?.recentLogs || []).length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-200 py-6 text-center text-xs text-slate-600 dark:border-slate-700">
                Belum ada catatan audit terbaru pada unit sekolah ini.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                {(data?.auditSummary?.recentLogs || []).map(log => (
                  <div key={log.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900 dark:text-white">
                        {log.action} · {log.resource}
                      </p>
                      <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                        {log.userName}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-slate-600 dark:text-slate-400">
                      {log.createdAt.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* M48: SISTEM PERINGATAN DINI SISWA */}
      {mode === 'full' && <EarlyWarningSection token={token} schoolId={schoolId} />}

      {/* 6. EDUMORA AI BANNER */}
      {canUseAI && (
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
                  Analisis kinerja, temuan penting, dan rekomendasi peningkatan mutu sekolah.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={openAiAnalysis}
              className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#5B35D5] shadow-sm transition hover:bg-indigo-50 cursor-pointer"
            >
              <span>Coba Sekarang</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

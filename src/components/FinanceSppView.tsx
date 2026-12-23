import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  FileText,
  Info,
  List,
  Plus,
  Receipt,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { downloadCsv } from './AcademicWorkspace.tsx';
import { FinanceSppBannerArt } from './ParentIllustrations.tsx';
import { ScholarshipSection } from './DomainModulesPanel.tsx';

export interface FinanceInvoiceItem {
  id: string;
  invoiceNumber: string;
  studentId: string;
  studentName?: string;
  studentNis?: string;
  classroomName?: string;
  title: string;
  amountDue: number;
  amountPaid: number;
  status: string;
  dueDate: string;
  paidAt?: string;
  createdAt?: string;
}

interface FinanceSppViewProps {
  token?: string;
  schoolId?: string;
  role: string;
  schoolName: string;
  invoices: FinanceInvoiceItem[];
  students: Array<{ id: string; fullName: string; nis?: string; classroomName?: string; status: string }>;
  invoiceFilter: string;
  onChangeInvoiceFilter: (val: string) => void;
  canCreateInvoice: boolean;
  onOpenNewInvoiceModal: () => void;
  onPayInvoice: (invoiceId: string) => Promise<void> | void;
  payingInvoiceId: string | null;
  formatIDR: (val: number) => string;
  notify: (msg: string, type?: 'success' | 'error') => void;
  demo?: boolean;
}

type FinanceSubTab = 'tagihan' | 'riwayat' | 'rekap';

const MONTH_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatDateId(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return `${d.getDate()} ${MONTH_SHORT_ID[d.getMonth()]} ${d.getFullYear()}`;
}

function formatMonthKey(iso?: string): { key: string; label: string } {
  if (!iso) return { key: '0000-00', label: 'Lainnya' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { key: iso.slice(0, 7), label: iso.slice(0, 7) };
  const y = d.getFullYear();
  const m = d.getMonth();
  return {
    key: `${y}-${String(m + 1).padStart(2, '0')}`,
    label: `${MONTH_SHORT_ID[m]} ${y}`,
  };
}

export default function FinanceSppView({
  token = '',
  schoolId = '',
  role,
  schoolName,
  invoices,
  students,
  invoiceFilter,
  onChangeInvoiceFilter,
  canCreateInvoice,
  onOpenNewInvoiceModal,
  onPayInvoice,
  payingInvoiceId,
  formatIDR,
  notify,
  demo = false,
}: FinanceSppViewProps) {
  const isParentOrStudent = role === 'PARENT_GUARDIAN' || role === 'STUDENT';

  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [activeSubTab, setActiveSubTab] = useState<FinanceSubTab>('tagihan');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [activeInvoiceModal, setActiveInvoiceModal] = useState<FinanceInvoiceItem | null>(null);
  const [paymentChannel, setPaymentChannel] = useState<'VA' | 'EWALLET' | 'TRANSFER'>('VA');

  React.useEffect(() => {
    if (!activeInvoiceModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveInvoiceModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeInvoiceModal]);

  // Build unique student list from invoices + scoped students
  const studentOptions = useMemo(() => {
    const map = new Map<string, { id: string; fullName: string; nis: string; classroomName: string }>();
    for (const st of students) {
      map.set(st.id, {
        id: st.id,
        fullName: st.fullName,
        nis: st.nis || '—',
        classroomName: st.classroomName || '',
      });
    }
    for (const inv of invoices) {
      if (!map.has(inv.studentId)) {
        map.set(inv.studentId, {
          id: inv.studentId,
          fullName: inv.studentName || 'Siswa',
          nis: inv.studentNis || '—',
          classroomName: inv.classroomName || '',
        });
      } else {
        const cur = map.get(inv.studentId)!;
        if (!cur.classroomName && inv.classroomName) cur.classroomName = inv.classroomName;
        if ((!cur.nis || cur.nis === '—') && inv.studentNis) cur.nis = inv.studentNis;
      }
    }
    return Array.from(map.values());
  }, [students, invoices]);

  // Default to first student for parent/student; allow "ALL" for finance/admin staff
  const effectiveStudentId = useMemo(() => {
    if (selectedStudentId === 'ALL') return 'ALL';
    if (selectedStudentId && studentOptions.some(s => s.id === selectedStudentId)) return selectedStudentId;
    if (isParentOrStudent) return studentOptions[0]?.id || 'ALL';
    return studentOptions.length === 1 ? studentOptions[0].id : 'ALL';
  }, [selectedStudentId, studentOptions, isParentOrStudent]);

  const activeStudent = useMemo(() => {
    if (effectiveStudentId === 'ALL') return null;
    return studentOptions.find(s => s.id === effectiveStudentId) || studentOptions[0] || null;
  }, [effectiveStudentId, studentOptions]);

  const scopedInvoices = useMemo(() => {
    if (effectiveStudentId === 'ALL') return invoices;
    return invoices.filter(inv => inv.studentId === effectiveStudentId);
  }, [invoices, effectiveStudentId]);

  const totals = useMemo(() => {
    let totalDue = 0;
    let totalPaid = 0;
    let totalUnpaid = 0;
    for (const inv of scopedInvoices) {
      const due = Number(inv.amountDue || 0);
      totalDue += due;
      if (inv.status === 'PAID') {
        totalPaid += Number(inv.amountPaid || due);
      } else {
        totalUnpaid += Math.max(0, due - Number(inv.amountPaid || 0));
      }
    }
    return { totalDue, totalPaid, totalUnpaid };
  }, [scopedInvoices]);

  const paidInvoices = useMemo(
    () => scopedInvoices.filter(inv => inv.status === 'PAID'),
    [scopedInvoices]
  );

  const unpaidInvoices = useMemo(
    () => scopedInvoices.filter(inv => inv.status !== 'PAID'),
    [scopedInvoices]
  );

  const filteredInvoices = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return scopedInvoices.filter(inv => {
      if (invoiceFilter === 'PAID' && inv.status !== 'PAID') return false;
      if (invoiceFilter === 'UNPAID' && inv.status === 'PAID') return false;
      if (q) {
        const hay = `${inv.title} ${inv.invoiceNumber} ${inv.studentName || ''} ${inv.dueDate}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scopedInvoices, invoiceFilter, searchTerm]);

  const monthlyRecap = useMemo(() => {
    const map = new Map<string, { key: string; label: string; totalDue: number; totalPaid: number; count: number; paidCount: number }>();
    for (const inv of scopedInvoices) {
      const { key, label } = formatMonthKey(inv.dueDate || inv.createdAt);
      const cur = map.get(key) || { key, label, totalDue: 0, totalPaid: 0, count: 0, paidCount: 0 };
      const due = Number(inv.amountDue || 0);
      cur.totalDue += due;
      cur.count += 1;
      if (inv.status === 'PAID') {
        cur.totalPaid += Number(inv.amountPaid || due);
        cur.paidCount += 1;
      }
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.key.localeCompare(a.key));
  }, [scopedInvoices]);

  const handleDownloadReceipt = (target?: FinanceInvoiceItem | null) => {
    const inv = target || paidInvoices[0];
    if (!inv) {
      notify('Belum ada tagihan lunas untuk diunduh kwitansinya.', 'error');
      return;
    }
    const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
    const heading = demo ? 'KWITANSI SIMULASI DEMO' : 'KWITANSI PEMBAYARAN RESMI';
    const footerNote = demo
      ? 'SIMULASI DEMO: Dokumen ini hanya contoh tampilan pada mode demo dan bukan bukti pembayaran uang riil.'
      : 'Dokumen ini diterbitkan secara elektronik oleh sistem keuangan Edumora dan sah sebagai bukti pembayaran resmi sekolah.';
    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"/><title>${esc(heading)} - ${esc(inv.invoiceNumber)}</title></head><body style="font-family:system-ui,-apple-system,sans-serif;max-width:640px;margin:28px auto;color:#0f172a;line-height:1.55"><div style="border-bottom:3px solid #4f46e5;padding-bottom:12px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center"><div><h1 style="margin:0;font-size:19px;color:#312e81">${esc(heading)}</h1><p style="margin:4px 0 0;font-size:13px;color:#475569">${esc(schoolName)}</p></div><span style="background:${demo ? '#fef3c7' : '#dcfce7'};color:${demo ? '#92400e' : '#15803d'};padding:5px 12px;border-radius:999px;font-weight:700;font-size:12px">${demo ? 'DEMO' : 'LUNAS'}</span></div><table style="width:100%;font-size:13px;border-collapse:collapse"><tr><td style="padding:7px 0;color:#64748b">No. Tagihan</td><td style="padding:7px 0;font-weight:700">${esc(inv.invoiceNumber)}</td></tr><tr><td style="padding:7px 0;color:#64748b">Nama Siswa</td><td style="padding:7px 0;font-weight:700">${esc(inv.studentName || 'Siswa')} (${esc(inv.studentNis || '—')})</td></tr><tr><td style="padding:7px 0;color:#64748b">Keterangan</td><td style="padding:7px 0">${esc(inv.title)}</td></tr><tr><td style="padding:7px 0;color:#64748b">Tanggal Jatuh Tempo</td><td style="padding:7px 0">${esc(formatDateId(inv.dueDate))}</td></tr><tr><td style="padding:7px 0;color:#64748b">Tanggal Lunas</td><td style="padding:7px 0">${esc(formatDateId(inv.paidAt || inv.dueDate))}</td></tr><tr style="border-top:2px solid #e2e8f0"><td style="padding:12px 0;font-weight:700">Nominal Dibayar</td><td style="padding:12px 0;font-size:18px;font-weight:800;color:#15803d">${esc(formatIDR(inv.amountPaid || inv.amountDue))}</td></tr></table><p style="margin-top:24px;font-size:11px;color:#64748b">${esc(footerNote)}</p></body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Kwitansi-${inv.invoiceNumber.replace(/[^A-Za-z0-9_-]/g, '-')}.html`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Kwitansi pembayaran berhasil diunduh.', 'success');
  };

  const handleOpenQuickPay = () => {
    if (unpaidInvoices.length === 0) {
      notify('Seluruh tagihan pada daftar ini sudah lunas.', 'success');
      return;
    }
    setActiveInvoiceModal(unpaidInvoices[0]);
  };

  const handleExportCsvReport = () => {
    if (!scopedInvoices.length) {
      notify('Belum ada data tagihan untuk diekspor.', 'error');
      return;
    }
    downloadCsv('laporan-keuangan-spp', [
      ['No. Tagihan', 'Siswa', 'NIS', 'Keterangan', 'Jatuh Tempo', 'Nominal', 'Status'],
      ...scopedInvoices.map(inv => [
        inv.invoiceNumber,
        inv.studentName || '',
        inv.studentNis || '',
        inv.title,
        inv.dueDate,
        inv.amountDue,
        inv.status === 'PAID' ? 'Lunas' : 'Belum Dibayar',
      ]),
    ]);
    notify('Laporan keuangan CSV berhasil diunduh.', 'success');
  };

  const displayName = activeStudent ? activeStudent.fullName : `Semua Siswa (${studentOptions.length})`;
  const displayInitial = activeStudent ? activeStudent.fullName.trim().charAt(0).toUpperCase() : 'S';
  const displayClassText = activeStudent?.classroomName
    ? activeStudent.classroomName.startsWith('Kelas')
      ? activeStudent.classroomName
      : `Kelas ${activeStudent.classroomName}`
    : '';
  const displayMeta = activeStudent
    ? `NIS: ${activeStudent.nis}${displayClassText ? ` • ${displayClassText}` : ''}`
    : `${scopedInvoices.length} tagihan tercatat • ${schoolName}`;

  const syncedModalInvoice = activeInvoiceModal
    ? invoices.find(i => i.id === activeInvoiceModal.id) || activeInvoiceModal
    : null;

  return (
    <div className="max-w-5xl mx-auto space-y-3.5 pb-24 lg:pb-6 font-sans">
      {/* 1. COMPACT GRADIENT HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#5B60EC] via-[#7A79F6] to-[#AEA7FB] text-white shadow-[0_12px_28px_-12px_rgba(91,96,236,0.45)]">
        <div className="pointer-events-none absolute -top-10 -left-10 h-36 w-36 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-12 right-12 h-40 w-40 rounded-full bg-indigo-200/20 blur-2xl" />

        <div className="relative z-10 px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex items-start justify-between gap-2">
            <h1 className="font-sans text-[19px] sm:text-2xl font-extrabold tracking-tight leading-snug text-white whitespace-nowrap">
              Keuangan &amp; SPP
            </h1>
            {canCreateInvoice && (
              <button
                type="button"
                onClick={onOpenNewInvoiceModal}
                className="relative z-20 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/95 hover:bg-white text-[#4B42D8] text-[11px] font-bold shadow-sm cursor-pointer transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Terbitkan Tagihan Baru</span>
              </button>
            )}
          </div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-[11.5px] sm:text-[13px] text-white/90 leading-relaxed max-w-[55%] sm:max-w-[62%]">
              {isParentOrStudent
                ? 'Kelola tagihan, pembayaran, dan riwayat keuangan pendidikan anak.'
                : 'Buku besar tagihan SPP, verifikasi pembayaran, dan rekonsiliasi kas sekolah.'}
            </p>
            <div className="shrink-0 w-[142px] sm:w-[184px] -mt-6 sm:-mt-8 -mr-2 sm:mr-0 -mb-3">
              <FinanceSppBannerArt className="w-full h-auto drop-shadow-md" />
            </div>
          </div>
        </div>
      </section>

      {/* 2. STUDENT IDENTITY & SWITCHER BAR */}
      <section className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 px-3 py-2.5 sm:px-4 sm:py-3 shadow-[0_4px_18px_-8px_rgba(79,70,229,0.14)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-full bg-[#E8E6FD] dark:bg-indigo-950/80 text-[#4F46E5] dark:text-indigo-300 font-bold text-base flex items-center justify-center shrink-0 ring-3 ring-[#F4F3FF] dark:ring-indigo-950/40">
            {displayInitial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[14.5px] font-bold text-slate-900 dark:text-white leading-tight truncate">
              {displayName}
            </div>
            <div className="text-[10.5px] sm:text-[11.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums tracking-tight">
              {displayMeta}
            </div>
          </div>
        </div>

        {/* Ganti Siswa Pill Dropdown */}
        <label className="relative flex items-center gap-1.5 rounded-full border border-indigo-100 dark:border-slate-700 bg-[#FAF9FF] dark:bg-slate-900 px-2.5 py-1.5 shrink-0 cursor-pointer hover:border-indigo-200 transition-colors">
          <ArrowLeftRight className="w-3.5 h-3.5 text-[#5D53EA] dark:text-indigo-400 shrink-0" />
          <select
            aria-label="Ganti Siswa"
            value={effectiveStudentId}
            onChange={e => setSelectedStudentId(e.target.value)}
            className="appearance-none bg-transparent pr-4 text-[11.5px] font-bold text-slate-800 dark:text-white focus:outline-none cursor-pointer max-w-[104px] sm:max-w-[160px] truncate"
          >
            {!isParentOrStudent && <option value="ALL">Semua Siswa</option>}
            {studentOptions.map(st => (
              <option key={st.id} value={st.id} className="text-slate-900">
                {studentOptions.length <= 1 ? 'Ganti Siswa' : st.fullName}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 -ml-4 pointer-events-none shrink-0" />
        </label>
      </section>

      {/* 3. THREE-COLUMN COMPACT SUMMARY CARDS */}
      <section className="grid grid-cols-3 gap-1.5 sm:gap-3">
        {/* Card 1: Total Tagihan */}
        <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 px-2 py-2.5 sm:p-3.5 shadow-[0_4px_16px_-8px_rgba(79,70,229,0.14)] flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-[#EEECFF] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300 flex items-center justify-center shrink-0">
              <Wallet className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <span className="text-[9.5px] sm:hidden font-semibold text-slate-500 dark:text-slate-400 leading-tight">
              Total Tagihan
            </span>
          </div>
          <div className="min-w-0">
            <div className="hidden sm:block text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
              Total Tagihan
            </div>
            <div className="text-[12.5px] sm:text-base font-extrabold text-[#2D2A6E] dark:text-indigo-200 tabular-nums leading-tight whitespace-nowrap truncate">
              {formatIDR(totals.totalDue)}
            </div>
          </div>
        </div>

        {/* Card 2: Sudah Dibayar */}
        <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-emerald-100/80 dark:border-slate-800 px-2 py-2.5 sm:p-3.5 shadow-[0_4px_16px_-8px_rgba(16,185,129,0.14)] flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-[#E7FAEF] dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <span className="text-[9.5px] sm:hidden font-semibold text-slate-500 dark:text-slate-400 leading-tight">
              Sudah Dibayar
            </span>
          </div>
          <div className="min-w-0">
            <div className="hidden sm:block text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
              Sudah Dibayar
            </div>
            <div className="text-[12.5px] sm:text-base font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums leading-tight whitespace-nowrap truncate">
              {formatIDR(totals.totalPaid)}
            </div>
          </div>
        </div>

        {/* Card 3: Belum Dibayar */}
        <div className="rounded-2xl bg-white dark:bg-[#141c28] border border-orange-100/80 dark:border-slate-800 px-2 py-2.5 sm:p-3.5 shadow-[0_4px_16px_-8px_rgba(249,115,22,0.14)] flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-xl bg-[#FFF1E5] dark:bg-orange-950/70 text-orange-500 dark:text-orange-300 flex items-center justify-center shrink-0">
              <Clock className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <span className="text-[9.5px] sm:hidden font-semibold text-slate-500 dark:text-slate-400 leading-tight">
              Belum Dibayar
            </span>
          </div>
          <div className="min-w-0">
            <div className="hidden sm:block text-[11px] font-semibold text-slate-500 dark:text-slate-400 leading-tight">
              Belum Dibayar
            </div>
            <div className="text-[12.5px] sm:text-base font-extrabold text-orange-600 dark:text-orange-400 tabular-nums leading-tight whitespace-nowrap truncate">
              {formatIDR(totals.totalUnpaid)}
            </div>
          </div>
        </div>
      </section>

      {/* 4. FOUR QUICK ACTION TILES */}
      <section className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
        <button
          type="button"
          onClick={handleOpenQuickPay}
          className="min-h-[68px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 px-1.5 py-2.5 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.14)] hover:border-indigo-300 dark:hover:border-indigo-700 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-all active:scale-[0.98]"
        >
          <CreditCard className="w-4 h-4 sm:w-5 sm:h-5 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
          <span className="text-[10px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
            Bayar SPP
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('riwayat')}
          className="min-h-[68px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 px-1.5 py-2.5 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.14)] hover:border-indigo-300 dark:hover:border-indigo-700 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-all active:scale-[0.98]"
        >
          <Receipt className="w-4 h-4 sm:w-5 sm:h-5 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
          <span className="text-[10px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
            Riwayat Pembayaran
          </span>
        </button>

        <button
          type="button"
          onClick={() => handleDownloadReceipt(paidInvoices[0])}
          className="min-h-[68px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 px-1.5 py-2.5 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.14)] hover:border-indigo-300 dark:hover:border-indigo-700 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-all active:scale-[0.98]"
        >
          <Download className="w-4 h-4 sm:w-5 sm:h-5 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
          <span className="text-[10px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
            Unduh Kwitansi
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('rekap')}
          className="min-h-[68px] rounded-2xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 px-1.5 py-2.5 shadow-[0_4px_14px_-8px_rgba(79,70,229,0.14)] hover:border-indigo-300 dark:hover:border-indigo-700 flex flex-col items-center justify-center gap-1.5 text-center cursor-pointer transition-all active:scale-[0.98]"
        >
          <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5 text-[#5B52EA] dark:text-indigo-400 shrink-0" />
          <span className="text-[10px] sm:text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight">
            Laporan Keuangan
          </span>
        </button>
      </section>

      {/* 5. MAIN TABBED BILLING & TRANSACTIONS CARD */}
      <section className="rounded-3xl bg-white dark:bg-[#141c28] border border-indigo-100/70 dark:border-slate-800 p-3 sm:p-4 shadow-[0_6px_22px_-10px_rgba(79,70,229,0.16)] space-y-3">
        {/* 3-Segment Horizontal Tab Switcher */}
        <div
          role="tablist"
          aria-label="Navigasi keuangan dan SPP"
          className="flex items-stretch rounded-2xl bg-[#F7F6FC] dark:bg-slate-900 border border-indigo-100/70 dark:border-slate-800 p-0.5"
        >
          {(
            [
              { id: 'tagihan', label: 'Daftar Tagihan', icon: List, grow: 'flex-1' },
              { id: 'riwayat', label: 'Riwayat Transaksi', icon: ArrowLeftRight, grow: 'flex-[1.18]' },
              { id: 'rekap', label: 'Rekap Bulanan', icon: Calendar, grow: 'flex-1' },
            ] as const
          ).map((tab, idx) => {
            const Icon = tab.icon;
            const active = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveSubTab(tab.id)}
                className={`relative ${tab.grow} min-w-0 min-h-[38px] px-1 sm:px-2.5 py-2 rounded-[14px] flex items-center justify-center gap-1 sm:gap-1.5 text-[10px] sm:text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-[#5B52EA] to-[#746CF5] text-white shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-white'
                }`}
              >
                {idx > 0 && !active && (
                  <span aria-hidden="true" className="absolute left-0 top-2.5 bottom-2.5 w-px bg-slate-200 dark:bg-slate-700" />
                )}
                <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* =============================================================== */}
        {/* SUB-TAB 1: DAFTAR TAGIHAN                                       */}
        {/* =============================================================== */}
        {activeSubTab === 'tagihan' && (
          <div className="space-y-3">
            {/* Filter Dropdown + Search Box */}
            <div className="flex items-center gap-2">
              <div className="relative shrink-0">
                <select
                  aria-label="Filter status tagihan"
                  value={invoiceFilter}
                  onChange={e => onChangeInvoiceFilter(e.target.value)}
                  className="appearance-none rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-3 pr-7 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-400 cursor-pointer"
                >
                  <option value="">Semua Tagihan</option>
                  <option value="PAID">Lunas</option>
                  <option value="UNPAID">Belum Dibayar</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <label className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Cari tagihan..."
                  aria-label="Cari tagihan"
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400"
                />
              </label>
            </div>

            {/* Compact Tinted Invoice List */}
            {filteredInvoices.length > 0 ? (
              <div className="space-y-2.5">
                {filteredInvoices.map(inv => {
                  const isPaid = inv.status === 'PAID';
                  return (
                    <article
                      key={inv.id}
                      data-record-id={inv.id}
                      onClick={() => setActiveInvoiceModal(inv)}
                      className={`rounded-2xl border p-2.5 sm:p-3.5 transition-all cursor-pointer flex items-center gap-2 sm:gap-3 ${
                        isPaid
                          ? 'bg-[#F2FBF6] dark:bg-emerald-950/25 border-[#CBEFD9] dark:border-emerald-900/60 hover:border-emerald-300'
                          : 'bg-[#FFF9F2] dark:bg-orange-950/25 border-[#FCE2C8] dark:border-orange-900/60 hover:border-orange-300'
                      }`}
                    >
                      {/* Left Circular Document Icon */}
                      <div
                        className={`w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shrink-0 ${
                          isPaid
                            ? 'bg-[#EAE9FE] dark:bg-indigo-950/70 text-[#5B52EA] dark:text-indigo-300'
                            : 'bg-[#FFEDE0] dark:bg-orange-950/70 text-orange-500 dark:text-orange-300'
                        }`}
                      >
                        <FileText className="w-4 h-4 sm:w-5 sm:h-5" />
                      </div>

                      {/* Middle Info */}
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <h3 className="font-sans text-[12.5px] sm:text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
                          {inv.title}
                        </h3>
                        <div className="text-[10.5px] sm:text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
                          {inv.invoiceNumber}
                          {!isParentOrStudent && effectiveStudentId === 'ALL' && inv.studentName ? ` • ${inv.studentName}` : ''}
                        </div>
                        <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1 pt-0.5 whitespace-nowrap">
                          <Calendar className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>Jatuh Tempo: {formatDateId(inv.dueDate)}</span>
                        </div>
                      </div>

                      {/* Right Nominal + Status Pill + Disclosure Chevron */}
                      <div className="shrink-0 flex items-center gap-1 sm:gap-2">
                        <div className="text-right space-y-1">
                          <div className="text-[12.5px] sm:text-sm font-extrabold text-slate-900 dark:text-white tabular-nums whitespace-nowrap">
                            {formatIDR(inv.amountDue)}
                          </div>
                          {isPaid ? (
                            <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full bg-emerald-100/90 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[9.5px] sm:text-[10px] font-bold whitespace-nowrap">
                              <CheckCircle2 className="w-3 h-3" />
                              Lunas
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-1.5 sm:px-2 py-0.5 rounded-full bg-orange-100/90 dark:bg-orange-900/60 text-orange-700 dark:text-orange-300 text-[9.5px] sm:text-[10px] font-bold whitespace-nowrap">
                              <Clock className="w-3 h-3" />
                              Belum Dibayar
                            </span>
                          )}
                        </div>
                        <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 shrink-0" />
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
                Tidak ada tagihan yang cocok dengan filter saat ini.
              </div>
            )}

            {/* Bottom Payment Info Strip + Primary CTA */}
            <div className="rounded-2xl bg-[#F2F1FE] dark:bg-indigo-950/40 border border-indigo-100/80 dark:border-indigo-900/50 px-3 py-2.5 flex items-center justify-between gap-2.5">
              <div className="flex items-start gap-2 min-w-0 flex-1">
                <Info className="w-4 h-4 text-[#5B52EA] dark:text-indigo-400 shrink-0 mt-0.5" />
                <p className="text-[10.5px] sm:text-xs text-slate-600 dark:text-slate-300 leading-snug">
                  {demo
                    ? 'Mode Demo: Pembayaran SPP merupakan simulasi tampilan tanpa transaksi uang riil.'
                    : 'Pembayaran SPP online produksi belum dikonfigurasi. Hubungi bendahara sekolah untuk pencatatan manual.'}
                </p>
              </div>
              {unpaidInvoices.length > 0 ? (
                <button
                  type="button"
                  disabled={!demo}
                  onClick={handleOpenQuickPay}
                  title={!demo ? 'Integrasi pembayaran SPP produksi belum aktif' : 'Buka simulasi pembayaran demo'}
                  className="shrink-0 px-3 py-2 rounded-full bg-gradient-to-r from-[#5B52EA] to-[#746CF5] hover:from-[#4B42D8] hover:to-[#635AE8] disabled:opacity-50 disabled:cursor-not-allowed text-white text-[11px] sm:text-xs font-bold flex items-center gap-1 shadow-sm cursor-pointer whitespace-nowrap transition-all"
                >
                  <CreditCard className="w-3.5 h-3.5 shrink-0" />
                  <span>{demo ? 'Simulasi Bayar' : 'Belum Aktif'}</span>
                  <ChevronRight className="w-3.5 h-3.5 -mr-0.5 shrink-0" />
                </button>
              ) : (
                <span className="shrink-0 px-3 py-1.5 rounded-full bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold whitespace-nowrap">
                  Semua Lunas
                </span>
              )}
            </div>
          </div>
        )}

        {/* =============================================================== */}
        {/* SUB-TAB 2: RIWAYAT TRANSAKSI                                    */}
        {/* =============================================================== */}
        {activeSubTab === 'riwayat' && (
          <div className="space-y-2.5">
            {paidInvoices.length > 0 ? (
              paidInvoices.map(inv => (
                <div
                  key={inv.id}
                  className="rounded-2xl border border-emerald-100 dark:border-emerald-900/50 bg-[#F7FDFA] dark:bg-emerald-950/20 p-3 flex items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-900/60 text-emerald-600 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                        {inv.title}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                        {inv.invoiceNumber} &bull; Lunas {formatDateId(inv.paidAt || inv.dueDate)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="text-right">
                      <div className="text-xs sm:text-sm font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {formatIDR(inv.amountPaid || inv.amountDue)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDownloadReceipt(inv)}
                      className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 flex items-center gap-1 cursor-pointer"
                    >
                      <Download className="w-3 h-3" />
                      <span>Kwitansi</span>
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
                Belum ada riwayat transaksi lunas tercatat.
              </div>
            )}
          </div>
        )}

        {/* =============================================================== */}
        {/* SUB-TAB 3: REKAP BULANAN                                        */}
        {/* =============================================================== */}
        {activeSubTab === 'rekap' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-sans text-sm font-bold text-slate-900 dark:text-white">
                  Rekap Tagihan &amp; Realisasi Bulanan
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Ringkasan persentase pelunasan SPP per periode jatuh tempo.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCsvReport}
                className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Ekspor CSV</span>
              </button>
            </div>

            {monthlyRecap.length > 0 ? (
              <div className="space-y-2.5">
                {monthlyRecap.map(item => {
                  const pct = item.totalDue > 0 ? Math.round((item.totalPaid * 100) / item.totalDue) : 100;
                  return (
                    <div
                      key={item.key}
                      className="rounded-2xl border border-indigo-50 dark:border-slate-800 bg-[#FAF9FF] dark:bg-slate-900/60 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{item.label}</div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {item.paidCount} / {item.count} tagihan lunas
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="font-extrabold text-slate-900 dark:text-white">{formatIDR(item.totalDue)}</div>
                          <div className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            Terbayar {pct}%
                          </div>
                        </div>
                      </div>
                      <div className="h-2 w-full rounded-full bg-indigo-100/80 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#5B52EA] to-emerald-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-700 p-6 text-center text-xs text-slate-500">
                Belum ada rekap bulanan tersedia.
              </div>
            )}
          </div>
        )}
      </section>

      {/* M40: BEASISWA & BANTUAN PENDIDIKAN */}
      {token && schoolId && (
        <ScholarshipSection
          token={token}
          schoolId={schoolId}
          role={role}
          demo={demo}
          students={students}
          notify={notify}
        />
      )}

      {/* ================================================================= */}
      {/* INVOICE DETAIL & PAYMENT MODAL                                    */}
      {/* ================================================================= */}
      {syncedModalInvoice && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detail tagihan dan pembayaran"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-white dark:bg-[#141c28] w-full sm:max-w-lg max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border border-indigo-100 dark:border-slate-800 shadow-2xl p-4 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <div className="text-[11px] font-semibold text-[#5B52EA] dark:text-indigo-400 font-mono">
                  {syncedModalInvoice.invoiceNumber}
                </div>
                <h2 className="font-sans text-base sm:text-lg font-extrabold text-slate-900 dark:text-white leading-snug">
                  {syncedModalInvoice.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup detail tagihan"
                onClick={() => setActiveInvoiceModal(null)}
                className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-2xl bg-[#FAF9FF] dark:bg-slate-900/60 border border-indigo-50 dark:border-slate-800 p-3.5 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Nama Siswa</span>
                <span className="font-bold text-slate-900 dark:text-white">{syncedModalInvoice.studentName || 'Siswa'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Jatuh Tempo</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  {formatDateId(syncedModalInvoice.dueDate)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Status</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                    syncedModalInvoice.status === 'PAID'
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300'
                      : 'bg-orange-100 text-orange-700 dark:bg-orange-900/60 dark:text-orange-300'
                  }`}
                >
                  {syncedModalInvoice.status === 'PAID' ? 'Lunas' : 'Belum Dibayar'}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-indigo-100/70 dark:border-slate-800">
                <span className="font-bold text-slate-700 dark:text-slate-300">Total Tagihan</span>
                <span className="text-lg font-extrabold text-[#4F46E5] dark:text-indigo-300 tabular-nums">
                  {formatIDR(syncedModalInvoice.amountDue)}
                </span>
              </div>
            </div>

            {syncedModalInvoice.status !== 'PAID' ? (
              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Pilih Metode Pembayaran</div>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'VA', label: 'Virtual Account' },
                      { id: 'EWALLET', label: 'QRIS / E-Wallet' },
                      { id: 'TRANSFER', label: 'Transfer Bank' },
                    ] as const
                  ).map(ch => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setPaymentChannel(ch.id)}
                      className={`py-2 px-2 rounded-xl border text-[11px] font-bold text-center cursor-pointer transition-all ${
                        paymentChannel === ch.id
                          ? 'border-[#5B52EA] bg-[#F2F1FE] text-[#4F46E5] dark:bg-indigo-950/60 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setActiveInvoiceModal(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    disabled={payingInvoiceId === syncedModalInvoice.id || !demo}
                    onClick={async () => {
                      await onPayInvoice(syncedModalInvoice.id);
                    }}
                    title={!demo ? 'Integrasi pembayaran SPP produksi belum aktif' : 'Simulasi pembayaran SPP (mode demo)'}
                    className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#5B52EA] to-[#746CF5] hover:from-[#4B42D8] hover:to-[#635AE8] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>
                      {payingInvoiceId === syncedModalInvoice.id
                        ? 'Memproses...'
                        : demo
                          ? 'Simulasi Bayar (Demo)'
                          : 'Pembayaran Belum Aktif'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => handleDownloadReceipt(syncedModalInvoice)}
                  className="px-4 py-2.5 rounded-xl bg-[#5B52EA] hover:bg-[#4B42D8] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Kwitansi</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveInvoiceModal(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

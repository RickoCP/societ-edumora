import React, { useMemo, useState } from 'react';
import {
  Award,
  BarChart3,
  Briefcase,
  BriefcaseMedical,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  FileText,
  GraduationCap,
  Home,
  LayoutGrid,
  Pencil,
  Plane,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  User,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { TeacherTrainingCpdSection } from './DomainModulesPanel.tsx';

export interface HRPayrollViewProps {
  token: string;
  schoolId: string;
  schoolName?: string;
  userRole: string;
  canUseAI?: boolean;
  notify: (msg: string, type?: 'success' | 'error') => void;
  employees: any[];
  staffAttendances: any[];
  leaveRequests: any[];
  payrollSlips: any[];
  onRefresh: () => void | Promise<void>;
  onOpenAI?: (context: string) => void;
  demo?: boolean;
}

type HrTab = 'beranda' | 'employees' | 'attendance' | 'leave' | 'payroll' | 'performance' | 'reports';

function formatIdr(amount: number): string {
  return `Rp ${Math.round(amount || 0).toLocaleString('id-ID')}`;
}

function formatDateRange(start?: string, end?: string): string {
  if (!start) return '-';
  const s = new Date(start);
  const e = end ? new Date(end) : null;
  if (Number.isNaN(s.getTime())) return end && end !== start ? `${start} – ${end}` : start;
  if (!e || Number.isNaN(e.getTime()) || start === end) {
    return s.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  if (s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()) {
    return `${s.getDate()} – ${e.getDate()} ${e.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}`;
  }
  return `${s.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} – ${e.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

function leaveTypeBadge(type?: string) {
  switch (type) {
    case 'SICK':
      return {
        label: 'Cuti Sakit',
        cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800',
      };
    case 'IMPORTANT':
      return {
        label: 'Cuti Penting',
        cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
      };
    case 'MATERNITY':
      return {
        label: 'Cuti Melahirkan',
        cls: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800',
      };
    default:
      return {
        label: 'Cuti Tahunan',
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
      };
  }
}

function leaveStatusBadge(status?: string) {
  switch (status) {
    case 'APPROVED':
      return {
        label: 'Disetujui',
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300',
      };
    case 'REJECTED':
      return {
        label: 'Ditolak',
        cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300',
      };
    default:
      return {
        label: 'Menunggu',
        cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300',
      };
  }
}

function employmentLabel(type?: string): string {
  switch (type) {
    case 'PERMANENT':
    case 'TETAP':
      return 'Pegawai Tetap';
    case 'CONTRACT':
    case 'KONTRAK':
      return 'Kontrak';
    default:
      return 'Honorer';
  }
}

function categorizeEmployee(position?: string): 'guru' | 'tendik' | 'lainnya' {
  const p = (position || '').toLowerCase();
  if (p.includes('guru') || p.includes('wali kelas') || p.includes('kepala sekolah') || p.includes('pendidik')) {
    return 'guru';
  }
  if (p.includes('tata usaha') || p.includes('pustakawan') || p.includes('bendahara') || p.includes('administrasi') || p.includes('staf')) {
    return 'tendik';
  }
  return 'lainnya';
}

function HrHeroIllustration() {
  return (
    <svg viewBox="0 0 220 116" className="h-24 w-44 shrink-0 select-none sm:h-28 sm:w-52" aria-hidden="true">
      <defs>
        <linearGradient id="hrCalBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
      </defs>
      {/* Calendar card on far right */}
      <g transform="translate(154, 22) rotate(8)">
        <rect x="0" y="0" width="48" height="54" rx="11" fill="url(#hrCalBg)" />
        <rect x="0" y="0" width="48" height="16" rx="11" fill="#A5B4FC" />
        <rect x="10" y="-4" width="6" height="10" rx="3" fill="#EEF2FF" />
        <rect x="32" y="-4" width="6" height="10" rx="3" fill="#EEF2FF" />
        <rect x="8" y="23" width="9" height="7" rx="2" fill="#C7D2FE" />
        <rect x="20" y="23" width="9" height="7" rx="2" fill="#C7D2FE" />
        <rect x="32" y="23" width="9" height="7" rx="2" fill="#C7D2FE" />
        <rect x="8" y="34" width="9" height="7" rx="2" fill="#C7D2FE" />
        <circle cx="36" cy="44" r="11" fill="#22C55E" />
        <path d="M31 44 L34.5 47.5 L41 40.5" stroke="#FFFFFF" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* Staff 1 (Left, Hijab + tablet) */}
      <circle cx="44" cy="44" r="18" fill="#C4B5FD" />
      <circle cx="45" cy="46" r="12" fill="#FDE4CF" />
      <circle cx="41" cy="45" r="1.7" fill="#1E1B4B" />
      <circle cx="49" cy="45" r="1.7" fill="#1E1B4B" />
      <path d="M42 50 Q45 53 48 50" stroke="#B45309" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M24 94 C24 72, 64 72, 64 94 L64 116 L24 116 Z" fill="#A78BFA" />
      <rect x="16" y="74" width="22" height="28" rx="4" transform="rotate(-14 16 74)" fill="#475569" />
      {/* Staff 3 (Right, Khaki uniform) */}
      <circle cx="136" cy="48" r="15" fill="#451A03" />
      <circle cx="136" cy="52" r="12" fill="#FDE4CF" />
      <circle cx="132" cy="51" r="1.7" fill="#1E1B4B" />
      <circle cx="140" cy="51" r="1.7" fill="#1E1B4B" />
      <path d="M133 56 Q136 59 139 56" stroke="#B45309" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <path d="M116 96 C116 75, 156 75, 156 96 L156 116 L116 116 Z" fill="#D4A373" />
      {/* Staff 2 (Center, glasses + shirt & tie) */}
      <circle cx="90" cy="38" r="17" fill="#312E81" />
      <circle cx="90" cy="43" r="14.5" fill="#FDE4CF" />
      <path d="M76 38 Q90 25 104 38 L103 31 Q90 22 77 31 Z" fill="#312E81" />
      <rect x="80" y="40" width="8.5" height="6" rx="2" fill="none" stroke="#1E1B4B" strokeWidth="1.6" />
      <rect x="91.5" y="40" width="8.5" height="6" rx="2" fill="none" stroke="#1E1B4B" strokeWidth="1.6" />
      <line x1="88.5" y1="43" x2="91.5" y2="43" stroke="#1E1B4B" strokeWidth="1.5" />
      <path d="M85 51 Q90 55 95 51" stroke="#B45309" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M64 92 C64 66, 116 66, 116 92 L116 116 L64 116 Z" fill="#FFFFFF" />
      <polygon points="90,71 85,84 90,112 95,84" fill="#6366F1" />
    </svg>
  );
}

function GoldCoinsIllustration() {
  return (
    <svg viewBox="0 0 96 64" className="h-14 w-20 shrink-0 select-none" aria-hidden="true">
      <defs>
        <linearGradient id="coinGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="60%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      {/* Back tall stack */}
      {[46, 39, 32, 25, 18].map((y, idx) => (
        <g key={idx}>
          <ellipse cx="64" cy={y + 4} rx="20" ry="7.5" fill="#B45309" opacity="0.45" />
          <ellipse cx="64" cy={y} rx="20" ry="7.5" fill="url(#coinGold)" stroke="#FEF08A" strokeWidth="1" />
        </g>
      ))}
      {/* Front shorter stack */}
      {[50, 43, 36].map((y, idx) => (
        <g key={idx}>
          <ellipse cx="34" cy={y + 4} rx="18" ry="6.5" fill="#B45309" opacity="0.4" />
          <ellipse cx="34" cy={y} rx="18" ry="6.5" fill="url(#coinGold)" stroke="#FEF08A" strokeWidth="1" />
        </g>
      ))}
    </svg>
  );
}

function EdumoraBotMascot() {
  return (
    <svg viewBox="0 0 88 80" className="h-16 w-16 shrink-0 select-none sm:h-20 sm:w-20" aria-hidden="true">
      <defs>
        <linearGradient id="hrBotBody" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDD6FE" />
        </linearGradient>
      </defs>
      <circle cx="44" cy="11" r="4.5" fill="#C4B5FD" />
      <rect x="42.5" y="13" width="3" height="8" rx="1.5" fill="#E9D5FF" />
      <rect x="20" y="20" width="48" height="34" rx="17" fill="url(#hrBotBody)" />
      <rect x="26" y="27" width="36" height="20" rx="10" fill="#1E1B4B" />
      <circle cx="37" cy="36" r="3.5" fill="#38BDF8" />
      <circle cx="51" cy="36" r="3.5" fill="#38BDF8" />
      <path d="M39 42 Q44 46 49 42" stroke="#38BDF8" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <rect x="27" y="55" width="34" height="20" rx="10" fill="url(#hrBotBody)" />
      <path d="M68 48 Q77 38 73 27" stroke="#EDE9FE" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="75" cy="24" r="4" fill="#FDE047" />
    </svg>
  );
}

export default function HRPayrollView({
  token,
  schoolId,
  schoolName,
  userRole,
  canUseAI = false,
  notify,
  employees,
  staffAttendances,
  leaveRequests,
  payrollSlips,
  onRefresh,
  onOpenAI,
  demo = false,
}: HRPayrollViewProps) {
  const [activeTab, setActiveTab] = useState<HrTab>('beranda');
  const [academicYear, setAcademicYear] = useState('2026/2027');
  const [searchQuery, setSearchQuery] = useState('');
  const [leaveFilter, setLeaveFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');
  const [isProcessing, setIsProcessing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Modals
  const [selectedLeave, setSelectedLeave] = useState<any | null>(null);
  const [showAddEmployeeModal, setShowAddEmployeeModal] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<any | null>(null);
  const [confirmDeleteEmpId, setConfirmDeleteEmpId] = useState<string | null>(null);
  const [showAddLeaveModal, setShowAddLeaveModal] = useState(false);
  const [showAddAttendanceModal, setShowAddAttendanceModal] = useState(false);

  const [newEmployeeForm, setNewEmployeeForm] = useState({
    name: '',
    nip: '',
    position: 'Guru Kelas',
    employmentType: 'TETAP',
    baseSalary: '5500000',
    bankAccount: '',
  });

  const [newLeaveForm, setNewLeaveForm] = useState({
    employeeId: '',
    type: 'ANNUAL',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: '',
  });

  const [newAttendanceForm, setNewAttendanceForm] = useState({
    employeeId: '',
    date: new Date().toISOString().slice(0, 10),
    checkInTime: '06:50',
    checkOutTime: '15:30',
    status: 'PRESENT' as 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT',
  });

  const canManageHr = ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'].includes(userRole);
  const canManagePayroll = canManageHr || userRole === 'FINANCE_OFFICER';

  const empMap = useMemo(() => {
    const m = new Map<string, any>();
    for (const e of employees) m.set(e.id, e);
    return m;
  }, [employees]);

  // Live HR Summary counts
  const hrCounts = useMemo(() => {
    let guru = 0;
    let tendik = 0;
    let lainnya = 0;
    for (const e of employees) {
      const cat = categorizeEmployee(e.position);
      if (cat === 'guru') guru += 1;
      else if (cat === 'tendik') tendik += 1;
      else lainnya += 1;
    }
    return { total: employees.length, guru, tendik, lainnya };
  }, [employees]);

  // Live Attendance Donut stats
  const attendanceStats = useMemo(() => {
    const present = staffAttendances.filter(a => a.status === 'PRESENT').length;
    const late = staffAttendances.filter(a => a.status === 'LATE').length;
    const excused = staffAttendances.filter(a => a.status === 'EXCUSED').length;
    const absent = staffAttendances.filter(a => a.status === 'ABSENT').length;
    const total = staffAttendances.length;
    const onTimeRate = total > 0 ? Math.round(((present + late) / total) * 1000) / 10 : 100;
    return {
      total,
      present,
      late,
      excused,
      absent,
      onTimeRate,
      segments: [
        { key: 'present', label: 'Hadir', count: present, color: '#6D28D9' },
        { key: 'late', label: 'Terlambat', count: late, color: '#F59E0B' },
        { key: 'excused', label: 'Izin', count: excused, color: '#C7D2FE' },
        { key: 'absent', label: 'Alpha', count: absent, color: '#FB7185' },
      ],
    };
  }, [staffAttendances]);

  // Live Payroll summary
  const payrollSummary = useMemo(() => {
    const totalNet = payrollSlips.reduce((sum, s) => sum + Number(s.netSalary || 0), 0);
    const totalGross = payrollSlips.reduce((sum, s) => sum + Number(s.baseSalary || 0) + Number(s.allowances || 0), 0);
    const paidCount = payrollSlips.filter(s => s.status === 'PAID').length;
    const draftCount = payrollSlips.filter(s => s.status !== 'PAID').length;
    const periodMonth = payrollSlips[0]?.periodMonth || new Date().toISOString().slice(0, 7);
    return { totalNet, totalGross, paidCount, draftCount, periodMonth };
  }, [payrollSlips]);

  // Live Leave summary
  const leaveSummary = useMemo(() => {
    const annual = leaveRequests.filter(l => l.type === 'ANNUAL').length;
    const sick = leaveRequests.filter(l => l.type === 'SICK').length;
    const other = leaveRequests.filter(l => l.type === 'IMPORTANT' || l.type === 'MATERNITY').length;
    const pending = leaveRequests.filter(l => l.status === 'PENDING').length;
    return { annual, sick, other, pending };
  }, [leaveRequests]);

  // Live Agenda Kepegawaian timeline
  const hrAgenda = useMemo(() => {
    const currentMonthLabel = new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    return [
      {
        id: 'ag_leave',
        title: `Verifikasi Pengajuan Cuti (${leaveSummary.pending} menunggu)`,
        dateLabel: leaveSummary.pending > 0 ? 'Hari ini' : 'Tuntas',
        done: leaveSummary.pending === 0,
        tab: 'leave' as HrTab,
      },
      {
        id: 'ag_payroll',
        title: `Proses Payroll ${payrollSummary.periodMonth} (${payrollSummary.draftCount} draft)`,
        dateLabel: currentMonthLabel,
        done: payrollSummary.draftCount === 0 && payrollSlips.length > 0,
        tab: 'payroll' as HrTab,
      },
      {
        id: 'ag_perf',
        title: `Penilaian Kinerja Semester (${employees.length} pegawai)`,
        dateLabel: `TA ${academicYear}`,
        done: false,
        tab: 'performance' as HrTab,
      },
      {
        id: 'ag_data',
        title: 'Pemutakhiran Data Kepegawaian & NIP',
        dateLabel: `${employees.length} aktif`,
        done: employees.length > 0,
        tab: 'employees' as HrTab,
      },
    ];
  }, [leaveSummary.pending, payrollSummary, payrollSlips.length, employees.length, academicYear]);

  // Computed Staff Performance rows from real attendance + leaves + tenure
  const performanceRows = useMemo(() => {
    return employees.map(emp => {
      const empAtt = staffAttendances.filter(a => a.employeeId === emp.id);
      const presentCount = empAtt.filter(a => a.status === 'PRESENT').length;
      const lateCount = empAtt.filter(a => a.status === 'LATE').length;
      const empLeaves = leaveRequests.filter(l => l.employeeId === emp.id && l.status === 'APPROVED').length;
      const score = Math.max(75, Math.min(99, 94 + (presentCount > 0 ? 3 : 0) - lateCount * 4 - empLeaves));
      const rating = score >= 93 ? 'Sangat Baik' : score >= 85 ? 'Baik' : 'Perlu Pembinaan';
      return { emp, presentCount, lateCount, empLeaves, score, rating };
    });
  }, [employees, staffAttendances, leaveRequests]);

  // Donut SVG math
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const donutArcs = useMemo(() => {
    if (attendanceStats.total === 0) return [];
    let offset = 0;
    return attendanceStats.segments
      .filter(s => s.count > 0)
      .map(s => {
        const dash = (s.count / attendanceStats.total) * circumference;
        const arc = { ...s, dash, offset };
        offset += dash;
        return arc;
      });
  }, [attendanceStats, circumference]);

  const handleSync = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setTimeout(() => setRefreshing(false), 300);
    }
  };

  const handleExportCsv = () => {
    const rows: string[][] = [
      ['Nama Pegawai', 'NIP', 'Jabatan', 'Status Ikatan', 'Gaji Pokok', 'Slip Bulan Ini (Net)', 'Status Slip'],
    ];
    for (const emp of employees) {
      const slip = payrollSlips.find(s => s.employeeId === emp.id);
      rows.push([
        emp.name || 'Pegawai',
        emp.nip || '-',
        emp.position || '-',
        employmentLabel(emp.employmentType),
        String(emp.baseSalary || 0),
        slip ? String(slip.netSalary || 0) : '0',
        slip ? (slip.status === 'PAID' ? 'Terbayar' : 'Draft') : 'Belum Diterbitkan',
      ]);
    }
    const csv = rows.map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rekap-sdm-payroll-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Rekap CSV SDM & Payroll berhasil diunduh.', 'success');
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || isProcessing) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/hr/employees`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: newEmployeeForm.name,
          nip: newEmployeeForm.nip,
          position: newEmployeeForm.position,
          employmentType: newEmployeeForm.employmentType,
          baseSalary: Number(newEmployeeForm.baseSalary) || 4500000,
          bankAccount: newEmployeeForm.bankAccount.trim() || 'Belum diatur',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Pegawai ${newEmployeeForm.name} berhasil ditambahkan.`, 'success');
        setShowAddEmployeeModal(false);
        setNewEmployeeForm({ name: '', nip: '', position: 'Guru Kelas', employmentType: 'TETAP', baseSalary: '5500000', bankAccount: '' });
        await onRefresh();
      } else {
        notify(data.error?.message || 'Gagal menambah pegawai', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editingEmployee || isProcessing) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/hr/employees/${encodeURIComponent(editingEmployee.id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          name: editingEmployee.name,
          nip: editingEmployee.nip,
          position: editingEmployee.position,
          employmentType: editingEmployee.employmentType,
          baseSalary: Number(editingEmployee.baseSalary) || 0,
          bankAccount: editingEmployee.bankAccount,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Pegawai ${editingEmployee.name} berhasil diperbarui.`, 'success');
        setEditingEmployee(null);
        await onRefresh();
      } else {
        notify(data.error?.message || 'Gagal memperbarui pegawai', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleDeleteEmployee = async (empId: string, empName: string) => {
    setConfirmDeleteEmpId(null);
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/hr/employees/${encodeURIComponent(empId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify(`Pegawai "${empName}" berhasil dihapus.`, 'success');
        await onRefresh();
      } else {
        notify('Gagal menghapus pegawai', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    }
  };

  const handleCreateLeaveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || isProcessing) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/hr/leave-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newLeaveForm),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Pengajuan cuti berhasil dikirim dan menunggu persetujuan.', 'success');
        setShowAddLeaveModal(false);
        setNewLeaveForm({
          employeeId: employees[0]?.id || '',
          type: 'ANNUAL',
          startDate: new Date().toISOString().slice(0, 10),
          endDate: new Date().toISOString().slice(0, 10),
          reason: '',
        });
        await onRefresh();
      } else {
        notify(data.error?.message || 'Gagal mengirim pengajuan cuti', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApproveLeave = async (leaveId: string, status: 'APPROVED' | 'REJECTED') => {
    if (!token || isProcessing) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/hr/leave-requests/${encodeURIComponent(leaveId)}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Pengajuan cuti berhasil di-${status === 'APPROVED' ? 'setujui' : 'tolak'}.`, 'success');
        setSelectedLeave(null);
        await onRefresh();
      } else {
        notify(data.error?.message || 'Gagal memproses pengajuan cuti', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCreateAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || isProcessing) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/hr/attendances`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newAttendanceForm),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Presensi pegawai berhasil dicatat.', 'success');
        setShowAddAttendanceModal(false);
        await onRefresh();
      } else {
        notify(data.error?.message || 'Gagal mencatat presensi pegawai', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGeneratePayroll = async () => {
    if (!token || isProcessing) return;
    setIsProcessing(true);
    try {
      const periodMonth = new Date().toISOString().slice(0, 7);
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/hr/payroll/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ periodMonth }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        const count = data.data?.createdCount ?? 0;
        notify(
          count > 0
            ? `${count} slip gaji periode ${periodMonth} berhasil diterbitkan.`
            : `Seluruh pegawai sudah memiliki slip gaji untuk periode ${periodMonth}.`,
          'success'
        );
        await onRefresh();
      } else {
        notify(data.error?.message || 'Gagal menerbitkan batch payroll', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePaySlip = async (slipId: string) => {
    if (!token || isProcessing) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/hr/payroll/${encodeURIComponent(slipId)}/pay`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Slip gaji ditandai sudah dibayarkan.', 'success');
        await onRefresh();
      } else {
        notify(data.error?.message || 'Gagal memproses pembayaran slip gaji', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const openLeaveModal = () => {
    setNewLeaveForm(f => ({ ...f, employeeId: f.employeeId || employees[0]?.id || '' }));
    setShowAddLeaveModal(true);
  };

  const openAttendanceModal = () => {
    setNewAttendanceForm(f => ({ ...f, employeeId: f.employeeId || employees[0]?.id || '' }));
    setShowAddAttendanceModal(true);
  };

  const workflowTabs: Array<{ id: HrTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'beranda', label: 'Beranda', icon: Home },
    { id: 'employees', label: 'Pegawai', icon: Users },
    { id: 'attendance', label: 'Presensi', icon: CalendarCheck },
    { id: 'leave', label: 'Cuti & Izin', icon: Plane },
    { id: 'payroll', label: 'Payroll', icon: Wallet },
    { id: 'performance', label: 'Kinerja', icon: BarChart3 },
    { id: 'reports', label: 'Laporan', icon: FileText },
  ];

  const qNorm = searchQuery.trim().toLowerCase();
  const filteredEmployees = useMemo(() => {
    if (!qNorm) return employees;
    return employees.filter(e =>
      `${e.name || ''} ${e.nip || ''} ${e.position || ''} ${e.employmentType || ''}`.toLowerCase().includes(qNorm)
    );
  }, [employees, qNorm]);

  const filteredLeaves = useMemo(() => {
    return leaveRequests.filter(l => {
      if (leaveFilter !== 'ALL' && l.status !== leaveFilter) return false;
      if (!qNorm) return true;
      const emp = empMap.get(l.employeeId);
      return `${emp?.name || ''} ${l.reason || ''} ${l.type || ''}`.toLowerCase().includes(qNorm);
    });
  }, [leaveRequests, leaveFilter, qNorm, empMap]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-3.5 pb-4">
      {/* 1. PURPLE HERO BANNER */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5D2EE0] via-[#7A42F4] to-[#521FCC] p-4 text-white shadow-[0_14px_34px_-14px_rgba(93,46,224,0.6)] sm:p-5">
        <div className="pointer-events-none absolute -top-14 right-1/4 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-fuchsia-400/20 blur-2xl" />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/15 shadow-inner backdrop-blur-sm sm:h-14 sm:w-14">
              <Users className="h-6 w-6 text-white sm:h-7 sm:w-7" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold tracking-tight text-white leading-tight sm:text-2xl">
                Manajemen SDM &amp; Payroll
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-indigo-100/95 sm:text-sm max-w-xl">
                Kelola data pegawai, kehadiran, cuti, kinerja, dan penggajian terintegrasi.
              </p>
            </div>
          </div>

          <div className="hidden sm:block">
            <HrHeroIllustration />
          </div>
        </div>
      </section>

      {/* 2. 7-TAB WORKFLOW STRIP */}
      <div
        role="tablist"
        aria-label="Navigasi Manajemen SDM dan Payroll"
        className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-7 md:overflow-visible"
      >
        {workflowTabs.map(tab => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`flex min-w-[80px] shrink-0 flex-col items-center justify-center gap-1 rounded-2xl border px-2 py-2.5 text-[11px] font-bold transition-all cursor-pointer md:min-w-0 ${
                active
                  ? 'border-transparent bg-gradient-to-b from-[#6B3BF0] to-[#4F21C8] text-white shadow-[0_8px_20px_-8px_rgba(93,46,224,0.65)]'
                  : 'border-indigo-100/90 bg-white text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/40 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-200'
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? 'text-white' : 'text-[#5B2EE0] dark:text-indigo-400'}`} />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 3. ACADEMIC YEAR & SYNC BAR */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-2 rounded-2xl border border-indigo-100 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-xs dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-300">
          <Calendar className="h-3.5 w-3.5 text-[#5D2EE0] dark:text-indigo-400" />
          <span>Tahun Ajaran</span>
          <select
            aria-label="Pilih Tahun Ajaran"
            value={academicYear}
            onChange={e => setAcademicYear(e.target.value)}
            className="bg-transparent font-extrabold text-[#1E1748] focus:outline-none cursor-pointer dark:text-white"
          >
            <option value="2026/2027">2026/2027</option>
            <option value="2025/2026">2025/2026</option>
          </select>
        </label>

        <button
          type="button"
          onClick={() => void handleSync()}
          className="inline-flex items-center gap-1.5 rounded-2xl border border-indigo-100 bg-white px-3.5 py-2 text-xs font-bold text-[#1E1748] shadow-xs hover:bg-indigo-50/50 cursor-pointer dark:border-slate-800 dark:bg-[#141c28] dark:text-white"
        >
          <RefreshCw className={`h-3.5 w-3.5 text-amber-500 ${refreshing ? 'animate-spin' : ''}`} />
          <span>Sinkron SDM</span>
        </button>
      </div>

      {/* ============================ TAB: BERANDA ============================ */}
      {activeTab === 'beranda' && (
        <div className="space-y-3.5">
          {/* ROW 1: Ringkasan SDM + Kehadiran Bulan Ini */}
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {/* Ringkasan SDM */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Ringkasan SDM</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('employees')}
                  aria-label="Lihat semua pegawai"
                  className="text-slate-400 hover:text-[#5D2EE0] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('employees')}
                  className="flex items-center gap-2.5 rounded-2xl bg-[#F4F0FF] p-3 text-left transition-transform hover:scale-[1.01] cursor-pointer dark:bg-violet-950/35"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#6D28D9] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                    <Users className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-extrabold leading-none text-[#1E1748] dark:text-white">
                      {hrCounts.total}
                    </div>
                    <div className="mt-1 truncate text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Total Pegawai
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('employees')}
                  className="flex items-center gap-2.5 rounded-2xl bg-[#ECFDF3] p-3 text-left transition-transform hover:scale-[1.01] cursor-pointer dark:bg-emerald-950/35"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600 shadow-xs dark:bg-emerald-900/50 dark:text-emerald-300">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-extrabold leading-none text-[#1E1748] dark:text-white">
                      {hrCounts.guru}
                    </div>
                    <div className="mt-1 truncate text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Guru &amp; Pimpinan
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('employees')}
                  className="flex items-center gap-2.5 rounded-2xl bg-[#FFF7E6] p-3 text-left transition-transform hover:scale-[1.01] cursor-pointer dark:bg-amber-950/35"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-xs dark:bg-amber-900/50 dark:text-amber-300">
                    <Briefcase className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-extrabold leading-none text-[#1E1748] dark:text-white">
                      {hrCounts.tendik}
                    </div>
                    <div className="mt-1 truncate text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Tenaga Kependidikan
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('employees')}
                  className="flex items-center gap-2.5 rounded-2xl bg-[#EDF6FF] p-3 text-left transition-transform hover:scale-[1.01] cursor-pointer dark:bg-sky-950/35"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sky-600 shadow-xs dark:bg-sky-900/50 dark:text-sky-300">
                    <UserCheck className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-lg font-extrabold leading-none text-[#1E1748] dark:text-white">
                      {hrCounts.lainnya}
                    </div>
                    <div className="mt-1 truncate text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                      Tenaga Lainnya
                    </div>
                  </div>
                </button>
              </div>
            </section>

            {/* Kehadiran Bulan Ini (Donut Chart) */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarCheck className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Kehadiran Bulan Ini</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('attendance')}
                  aria-label="Detail kehadiran"
                  className="text-slate-400 hover:text-[#5D2EE0] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-4">
                <div className="relative h-28 w-28 shrink-0">
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="none"
                      stroke="currentColor"
                      className="text-indigo-100 dark:text-slate-800"
                      strokeWidth="12"
                    />
                    {donutArcs.map(arc => (
                      <circle
                        key={arc.key}
                        cx="50"
                        cy="50"
                        r={radius}
                        fill="none"
                        stroke={arc.color}
                        strokeWidth="12"
                        strokeDasharray={`${arc.dash} ${circumference - arc.dash}`}
                        strokeDashoffset={-arc.offset}
                      />
                    ))}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-lg font-extrabold leading-none text-[#1E1748] dark:text-white">
                      {attendanceStats.onTimeRate.toLocaleString('id-ID')}%
                    </span>
                    <span className="mt-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      Hadir
                    </span>
                  </div>
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  {attendanceStats.segments.map(seg => (
                    <div key={seg.key} className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: seg.color }} />
                        <span className="truncate font-semibold text-slate-700 dark:text-slate-200">{seg.label}</span>
                      </div>
                      <span className="shrink-0 font-extrabold text-[#1E1748] dark:text-white">{seg.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* ROW 2: Payroll Bulan Ini + Cuti & Izin Aktif */}
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {/* Payroll Bulan Ini */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Payroll Bulan Ini</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('payroll')}
                  aria-label="Lihat payroll"
                  className="text-slate-400 hover:text-[#5D2EE0] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xl font-extrabold tracking-tight text-[#1E1748] dark:text-white sm:text-2xl">
                    {formatIdr(payrollSummary.totalNet)}
                  </div>
                  <div className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                    Total Gaji Bersih ({payrollSlips.length} slip · {payrollSummary.periodMonth})
                  </div>
                  <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>
                      {payrollSummary.draftCount > 0
                        ? `${payrollSummary.draftCount} Slip Siap Dibayarkan`
                        : 'Seluruh Slip Sudah Terbayar'}
                    </span>
                  </div>
                </div>
                <GoldCoinsIllustration />
              </div>
            </section>

            {/* Cuti & Izin Aktif */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Plane className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Cuti &amp; Izin Aktif</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('leave')}
                  aria-label="Lihat cuti dan izin"
                  className="text-slate-400 hover:text-[#5D2EE0] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('leave')}
                  className="flex flex-col items-start gap-1.5 rounded-2xl bg-[#F4F0FF] p-3 text-left hover:bg-[#EAE3FF] cursor-pointer dark:bg-violet-950/35"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#6D28D9] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                      <Plane className="h-4 w-4" />
                    </span>
                    <span className="text-lg font-extrabold text-[#1E1748] dark:text-white">
                      {leaveSummary.annual}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Cuti</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('leave')}
                  className="flex flex-col items-start gap-1.5 rounded-2xl bg-[#FFF1F5] p-3 text-left hover:bg-[#FFE4EC] cursor-pointer dark:bg-rose-950/35"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-rose-600 shadow-xs dark:bg-rose-900/50 dark:text-rose-300">
                      <BriefcaseMedical className="h-4 w-4" />
                    </span>
                    <span className="text-lg font-extrabold text-[#1E1748] dark:text-white">
                      {leaveSummary.sick}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Sakit</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('leave')}
                  className="flex flex-col items-start gap-1.5 rounded-2xl bg-[#FFF7E6] p-3 text-left hover:bg-[#FFEFCC] cursor-pointer dark:bg-amber-950/35"
                >
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-amber-600 shadow-xs dark:bg-amber-900/50 dark:text-amber-300">
                      <FileText className="h-4 w-4" />
                    </span>
                    <span className="text-lg font-extrabold text-[#1E1748] dark:text-white">
                      {leaveSummary.other}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Izin</span>
                </button>
              </div>
            </section>
          </div>

          {/* ROW 3: Pengajuan Cuti Terbaru + Agenda Kepegawaian */}
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {/* Pengajuan Cuti Terbaru */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Plane className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Pengajuan Cuti Terbaru</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('leave')}
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#5D2EE0] hover:underline cursor-pointer dark:text-indigo-300"
                >
                  <span>Lihat Semua</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              {leaveRequests.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  Belum ada pengajuan cuti pegawai.
                </p>
              ) : (
                <div className="space-y-2">
                  {leaveRequests.slice(0, 4).map(lvr => {
                    const emp = empMap.get(lvr.employeeId);
                    const tBadge = leaveTypeBadge(lvr.type);
                    return (
                      <button
                        key={lvr.id}
                        type="button"
                        onClick={() => setSelectedLeave(lvr)}
                        className="flex w-full items-center gap-2.5 rounded-2xl border border-indigo-50 bg-[#FBFCFF] p-2.5 text-left transition-colors hover:border-indigo-200 hover:bg-indigo-50/40 cursor-pointer dark:border-slate-800 dark:bg-slate-900/50"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[#5D2EE0] dark:bg-indigo-950/60 dark:text-indigo-300">
                          <User className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-extrabold text-[#1E1748] dark:text-white">
                            {emp?.name || 'Pegawai'}
                          </div>
                          <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                            {emp?.position || 'Tenaga Sekolah'}
                          </div>
                        </div>
                        <div className="flex shrink-0 flex-col items-end gap-0.5">
                          <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${tBadge.cls}`}>
                            {tBadge.label}
                          </span>
                          <span className="text-[10px] font-medium text-slate-500">
                            {formatDateRange(lvr.startDate, lvr.endDate)}
                          </span>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Agenda Kepegawaian */}
            <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
                  <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Agenda Kepegawaian</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('payroll')}
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#5D2EE0] hover:underline cursor-pointer dark:text-indigo-300"
                >
                  <span>Lihat Semua</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="space-y-3.5 pl-1">
                {hrAgenda.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.tab)}
                    className="relative flex w-full items-start gap-2.5 text-left group cursor-pointer"
                  >
                    {idx < hrAgenda.length - 1 && (
                      <span
                        aria-hidden="true"
                        className="absolute left-[9px] top-6 h-6 w-0.5 bg-indigo-100 dark:bg-slate-800"
                      />
                    )}
                    {item.done ? (
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" />
                    ) : (
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-[#6D28D9] bg-white dark:bg-[#141c28]">
                        <span className="h-2 w-2 rounded-full bg-[#6D28D9]" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-extrabold text-[#1E1748] group-hover:text-[#5D2EE0] dark:text-white dark:group-hover:text-indigo-300">
                        {item.title}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        {item.dateLabel}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* ROW 4: FITUR CEPAT (6 SHORTCUT TILES) */}
          <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] dark:border-slate-800 dark:bg-[#141c28]">
            <div className="mb-3 flex items-center gap-2">
              <LayoutGrid className="h-4 w-4 text-[#5D2EE0] dark:text-indigo-400" />
              <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Fitur Cepat</h2>
            </div>

            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              <button
                type="button"
                onClick={() => setActiveTab('employees')}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F3F0FF] px-2 py-3 text-center transition-colors hover:bg-[#EAE4FF] cursor-pointer dark:bg-violet-950/35"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5D2EE0] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                  <User className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold leading-tight text-[#271C5A] dark:text-slate-200">
                  Direktori Pegawai
                </span>
              </button>

              <button
                type="button"
                onClick={() => (canManageHr ? openAttendanceModal() : setActiveTab('attendance'))}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F3F0FF] px-2 py-3 text-center transition-colors hover:bg-[#EAE4FF] cursor-pointer dark:bg-violet-950/35"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5D2EE0] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                  <CalendarCheck className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold leading-tight text-[#271C5A] dark:text-slate-200">
                  Absensi Pegawai
                </span>
              </button>

              <button
                type="button"
                onClick={openLeaveModal}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F3F0FF] px-2 py-3 text-center transition-colors hover:bg-[#EAE4FF] cursor-pointer dark:bg-violet-950/35"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5D2EE0] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                  <Plane className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold leading-tight text-[#271C5A] dark:text-slate-200">
                  Ajukan Cuti / Izin
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('payroll')}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F3F0FF] px-2 py-3 text-center transition-colors hover:bg-[#EAE4FF] cursor-pointer dark:bg-violet-950/35"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5D2EE0] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                  <Wallet className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold leading-tight text-[#271C5A] dark:text-slate-200">
                  Proses Payroll
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('performance')}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F3F0FF] px-2 py-3 text-center transition-colors hover:bg-[#EAE4FF] cursor-pointer dark:bg-violet-950/35"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5D2EE0] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                  <BarChart3 className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold leading-tight text-[#271C5A] dark:text-slate-200">
                  Penilaian Kinerja
                </span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#F3F0FF] px-2 py-3 text-center transition-colors hover:bg-[#EAE4FF] cursor-pointer dark:bg-violet-950/35"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-[#5D2EE0] shadow-xs dark:bg-violet-900/50 dark:text-violet-300">
                  <Download className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-bold leading-tight text-[#271C5A] dark:text-slate-200">
                  Ekspor Laporan
                </span>
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ============================ TAB: PEGAWAI ============================ */}
      {activeTab === 'employees' && (
        <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] space-y-3 dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">
                Direktori Pendidik &amp; Tenaga Kependidikan ({filteredEmployees.length})
              </h2>
              <p className="text-[11px] text-slate-500">Kelola profil kepegawaian, NIP, jabatan, dan gaji pokok.</p>
            </div>
            {canManageHr && (
              <button
                type="button"
                onClick={() => setShowAddEmployeeModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#5D2EE0] px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#4B21C2] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Pegawai</span>
              </button>
            )}
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Cari nama pegawai, NIP, atau jabatan..."
              className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] py-2 pl-8 pr-3 text-xs text-slate-800 focus:border-[#5D2EE0] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {filteredEmployees.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 p-5 text-center text-xs text-slate-500">
              Tidak ada data pegawai yang cocok.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {filteredEmployees.map(emp => (
                <div
                  key={emp.id}
                  className="rounded-2xl border border-indigo-100/80 bg-[#FBFCFF] p-3.5 text-xs space-y-2 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-[#1E1748] dark:text-white">
                        {emp.name || 'Pegawai'}
                      </div>
                      <div className="truncate text-[11px] font-medium text-slate-600 dark:text-slate-300">
                        {emp.position}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
                      {employmentLabel(emp.employmentType)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-white p-2.5 text-[11px] border border-indigo-50 dark:border-slate-800 dark:bg-[#141c28]">
                    <div>
                      <span className="text-slate-400">NIP</span>
                      <div className="truncate font-mono font-bold text-slate-700 dark:text-slate-200">{emp.nip}</div>
                    </div>
                    <div>
                      <span className="text-slate-400">Gaji Pokok</span>
                      <div className="font-bold text-[#5D2EE0] dark:text-indigo-300">
                        {formatIdr(emp.baseSalary || 0)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-slate-500">
                    <span>Bergabung {emp.joinedDate || '-'}</span>
                    {canManageHr && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEditingEmployee(emp)}
                          aria-label={`Edit ${emp.name}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-indigo-100 bg-white px-2 py-1 text-[11px] font-bold text-[#5D2EE0] hover:bg-indigo-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-indigo-300"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        {confirmDeleteEmpId === emp.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleDeleteEmployee(emp.id, emp.name)}
                              className="rounded-lg bg-rose-600 px-2 py-1 text-[10px] font-bold text-white cursor-pointer"
                            >
                              Ya, Hapus
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteEmpId(null)}
                              className="rounded-lg border px-2 py-1 text-[10px] font-semibold cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteEmpId(emp.id)}
                            aria-label={`Hapus ${emp.name}`}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* ============================ TAB: PRESENSI ============================ */}
      {activeTab === 'attendance' && (
        <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] space-y-3 dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <CalendarCheck className="h-4 w-4 text-[#5D2EE0]" />
                <span>Log Presensi Pegawai ({staffAttendances.length})</span>
              </h2>
              <p className="text-[11px] text-slate-500">Rekam kehadiran masuk, pulang, dan keterlambatan staf.</p>
            </div>
            {canManageHr && (
              <button
                type="button"
                onClick={openAttendanceModal}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#5D2EE0] px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#4B21C2] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Catat Presensi</span>
              </button>
            )}
          </div>

          {staffAttendances.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 p-5 text-center text-xs text-slate-500">
              Belum ada log presensi pegawai.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {staffAttendances.map(att => {
                const emp = empMap.get(att.employeeId);
                const statusMeta =
                  att.status === 'PRESENT'
                    ? { label: 'Hadir', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                    : att.status === 'LATE'
                      ? { label: 'Terlambat', cls: 'bg-amber-50 text-amber-700 border-amber-200' }
                      : att.status === 'EXCUSED'
                        ? { label: 'Izin', cls: 'bg-sky-50 text-sky-700 border-sky-200' }
                        : { label: 'Alpha', cls: 'bg-rose-50 text-rose-700 border-rose-200' };
                return (
                  <div
                    key={att.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-indigo-50 bg-[#FBFCFF] p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-extrabold text-[#1E1748] dark:text-white">
                        {emp?.name || 'Pegawai'}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                        <Clock className="h-3 w-3 text-[#5D2EE0]" />
                        <span>
                          {att.date} · Masuk <strong>{att.checkInTime}</strong> / Pulang{' '}
                          <strong>{att.checkOutTime || '-'}</strong>
                        </span>
                      </div>
                    </div>
                    <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusMeta.cls}`}>
                      {statusMeta.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ============================ TAB: CUTI & IZIN ============================ */}
      {activeTab === 'leave' && (
        <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] space-y-3 dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <Plane className="h-4 w-4 text-[#5D2EE0]" />
                <span>Pengajuan Cuti &amp; Izin ({filteredLeaves.length})</span>
              </h2>
              <p className="text-[11px] text-slate-500">Persetujuan cuti berjenjang oleh Kepala Sekolah.</p>
            </div>
            <button
              type="button"
              onClick={openLeaveModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#5D2EE0] px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#4B21C2] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Ajukan Cuti</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {([
              { id: 'ALL', label: 'Semua' },
              { id: 'PENDING', label: `Menunggu (${leaveSummary.pending})` },
              { id: 'APPROVED', label: 'Disetujui' },
              { id: 'REJECTED', label: 'Ditolak' },
            ] as const).map(f => (
              <button
                key={f.id}
                type="button"
                onClick={() => setLeaveFilter(f.id)}
                className={`rounded-xl px-3 py-1.5 text-[11px] font-bold cursor-pointer ${
                  leaveFilter === f.id
                    ? 'bg-[#5D2EE0] text-white'
                    : 'bg-indigo-50/70 text-slate-600 hover:bg-indigo-100/70 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filteredLeaves.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 p-5 text-center text-xs text-slate-500">
              Tidak ada pengajuan cuti pada filter ini.
            </p>
          ) : (
            <div className="space-y-2.5">
              {filteredLeaves.map(lvr => {
                const emp = empMap.get(lvr.employeeId);
                const tBadge = leaveTypeBadge(lvr.type);
                const sBadge = leaveStatusBadge(lvr.status);
                return (
                  <div
                    key={lvr.id}
                    className="rounded-2xl border border-indigo-100/80 bg-[#FBFCFF] p-3.5 text-xs space-y-2 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-extrabold text-[#1E1748] dark:text-white">
                          {emp?.name || 'Pegawai'}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {formatDateRange(lvr.startDate, lvr.endDate)}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${tBadge.cls}`}>
                          {tBadge.label}
                        </span>
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${sBadge.cls}`}>
                          {sBadge.label}
                        </span>
                      </div>
                    </div>

                    <p className="rounded-xl border border-indigo-50 bg-white p-2.5 text-slate-700 dark:border-slate-800 dark:bg-[#141c28] dark:text-slate-300">
                      {lvr.reason}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-slate-500">
                        {lvr.approvedBy ? `Keputusan: ${lvr.approvedBy}` : 'Menunggu persetujuan pimpinan'}
                      </span>
                      {lvr.status === 'PENDING' && canManageHr && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => void handleApproveLeave(lvr.id, 'APPROVED')}
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>Setuju</span>
                          </button>
                          <button
                            type="button"
                            disabled={isProcessing}
                            onClick={() => void handleApproveLeave(lvr.id, 'REJECTED')}
                            className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Tolak</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ============================ TAB: PAYROLL ============================ */}
      {activeTab === 'payroll' && (
        <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] space-y-3.5 dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <Wallet className="h-4 w-4 text-[#5D2EE0]" />
                <span>Slip Gaji &amp; Payroll ({payrollSlips.length})</span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Total bersih: <strong className="text-[#5D2EE0]">{formatIdr(payrollSummary.totalNet)}</strong> ·{' '}
                {payrollSummary.paidCount} terbayar, {payrollSummary.draftCount} draft.
              </p>
            </div>
            {canManagePayroll && (
              <button
                type="button"
                disabled={isProcessing}
                onClick={() => void handleGeneratePayroll()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#5D2EE0] px-3 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Terbitkan Batch</span>
              </button>
            )}
          </div>

          {payrollSlips.length === 0 ? (
            <p className="rounded-2xl bg-slate-50 p-5 text-center text-xs text-slate-500">
              Belum ada slip gaji yang diterbitkan.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {payrollSlips.map(slip => {
                const emp = empMap.get(slip.employeeId);
                const isPaid = slip.status === 'PAID';
                return (
                  <div
                    key={slip.id}
                    className="rounded-2xl border border-indigo-100/80 bg-[#FBFCFF] p-4 text-xs space-y-2.5 dark:border-slate-800 dark:bg-slate-900/60"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-extrabold text-[#1E1748] dark:text-white">
                          {emp?.name || 'Pegawai'}
                        </div>
                        <div className="font-mono text-[11px] text-slate-500">
                          NIP: {emp?.nip || '-'} · {slip.periodMonth}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                          isPaid
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                            : 'border-amber-200 bg-amber-50 text-amber-700'
                        }`}
                      >
                        {isPaid ? 'Terbayar' : 'Siap Dibayar'}
                      </span>
                    </div>

                    <div className="space-y-1.5 rounded-xl border border-indigo-50 bg-white p-3 dark:border-slate-800 dark:bg-[#141c28]">
                      <div className="flex justify-between">
                        <span className="text-slate-500">Gaji Pokok</span>
                        <span className="font-bold text-slate-800 dark:text-slate-200">{formatIdr(slip.baseSalary)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Tunjangan</span>
                        <span className="font-bold text-emerald-600">+ {formatIdr(slip.allowances)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Potongan</span>
                        <span className="font-bold text-rose-600">- {formatIdr(slip.deductions)}</span>
                      </div>
                      <div className="flex justify-between border-t border-indigo-50 pt-2 text-sm font-extrabold dark:border-slate-800">
                        <span className="text-[#1E1748] dark:text-white">Take Home Pay</span>
                        <span className="text-[#5D2EE0] dark:text-indigo-300">{formatIdr(slip.netSalary)}</span>
                      </div>
                    </div>

                    {!isPaid && canManagePayroll && (
                      <div className="space-y-1.5">
                        {!demo && (
                          <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                            Pencairan payroll bank belum dikonfigurasi pada mode produksi.
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={isProcessing || !demo}
                          onClick={() => void handlePaySlip(slip.id)}
                          title={!demo ? 'Integrasi pencairan bank produksi belum aktif' : 'Simulasi pencairan slip gaji (mode demo)'}
                          className="w-full rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                          {demo ? 'Simulasi Tandai Dibayarkan (Demo)' : 'Pencairan Belum Aktif'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ============================ TAB: KINERJA ============================ */}
      {activeTab === 'performance' && (
        <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] space-y-3 dark:border-slate-800 dark:bg-[#141c28]">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
              <Award className="h-4 w-4 text-[#5D2EE0]" />
              <span>Indeks Kinerja &amp; Kedisiplinan Pegawai</span>
            </h2>
            <p className="text-[11px] text-slate-500">
              Dihitung otomatis dari ketepatan presensi, riwayat cuti, dan masa pengabdian.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {performanceRows.map(({ emp, presentCount, lateCount, score, rating }) => (
              <div
                key={emp.id}
                className="rounded-2xl border border-indigo-50 bg-[#FBFCFF] p-3.5 text-xs space-y-2 dark:border-slate-800 dark:bg-slate-900/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-extrabold text-[#1E1748] dark:text-white">{emp.name}</div>
                    <div className="truncate text-[11px] text-slate-500">{emp.position}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-[#5D2EE0] dark:bg-indigo-950/60 dark:text-indigo-300">
                    {score} / 100
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#6D28D9] to-emerald-500"
                    style={{ width: `${score}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>
                    Tepat waktu: {presentCount} · Terlambat: {lateCount}
                  </span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">{rating}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ============================ TAB: LAPORAN ============================ */}
      {activeTab === 'reports' && (
        <section className="rounded-3xl border border-indigo-100/90 bg-white p-4 shadow-[0_6px_22px_-12px_rgba(79,70,229,0.2)] space-y-3.5 dark:border-slate-800 dark:bg-[#141c28]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#1E1748] dark:text-white">
                <FileText className="h-4 w-4 text-[#5D2EE0]" />
                <span>Laporan &amp; Ekspor SDM</span>
              </h2>
              <p className="text-[11px] text-slate-500">Unduh rekap data pegawai, gaji bersih, dan status payroll.</p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#5D2EE0] px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-[#4B21C2] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Unduh CSV SDM &amp; Payroll</span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl bg-[#F4F0FF] p-3 dark:bg-violet-950/35">
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Total Pegawai</div>
              <div className="mt-1 text-lg font-extrabold text-[#1E1748] dark:text-white">{employees.length}</div>
            </div>
            <div className="rounded-2xl bg-[#ECFDF3] p-3 dark:bg-emerald-950/35">
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Kehadiran</div>
              <div className="mt-1 text-lg font-extrabold text-emerald-700 dark:text-emerald-300">
                {attendanceStats.onTimeRate.toLocaleString('id-ID')}%
              </div>
            </div>
            <div className="rounded-2xl bg-[#FFF7E6] p-3 dark:bg-amber-950/35">
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Cuti Menunggu</div>
              <div className="mt-1 text-lg font-extrabold text-amber-700 dark:text-amber-300">
                {leaveSummary.pending}
              </div>
            </div>
            <div className="rounded-2xl bg-[#EDF6FF] p-3 dark:bg-sky-950/35">
              <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">Total Payroll</div>
              <div className="mt-1 text-sm font-extrabold text-[#5D2EE0] dark:text-indigo-300">
                {formatIdr(payrollSummary.totalNet)}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* M34: PENGEMBANGAN & PELATIHAN GURU CPD */}
      <TeacherTrainingCpdSection
        token={token}
        schoolId={schoolId}
        role={userRole}
        demo={demo}
        employees={employees}
        notify={notify}
      />

      {/* 4. BOTTOM PURPLE EDUMORA AI BANNER */}
      {canUseAI && onOpenAI && (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#5D2EE0] via-[#7A42F4] to-[#521FCC] p-4 text-white shadow-[0_12px_30px_-14px_rgba(93,46,224,0.65)]">
          <div className="relative z-10 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <EdumoraBotMascot />
              <div className="min-w-0">
                <h2 className="text-base font-extrabold tracking-tight text-white">Edumora AI</h2>
                <p className="mt-0.5 text-xs leading-relaxed text-indigo-100">
                  Analisis data SDM, deteksi anomali kehadiran, dan rekomendasi pengelolaan pegawai.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onOpenAI(
                  `Manajemen SDM & Payroll ${schoolName || 'Sekolah'} TA ${academicYear}: ${employees.length} pegawai (${hrCounts.guru} guru/pimpinan, ${hrCounts.tendik} tendik), tingkat kehadiran ${attendanceStats.onTimeRate}%, ${leaveSummary.pending} pengajuan cuti menunggu, total payroll bersih ${formatIdr(payrollSummary.totalNet)} (${payrollSummary.draftCount} draft). Berikan analisis efisiensi SDM dan rekomendasi prioritas.`
                )
              }
              className="inline-flex w-full shrink-0 items-center justify-center gap-1 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#4B1FC4] shadow-md transition-transform hover:scale-[1.02] cursor-pointer sm:w-auto"
            >
              <span>Coba Sekarang</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* ======================= MODAL: DETAIL & PERSETUJUAN CUTI ======================= */}
      {selectedLeave && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detail pengajuan cuti pegawai"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-start justify-between gap-3 border-b border-indigo-50 pb-3 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-extrabold text-[#1E1748] dark:text-white">
                  {empMap.get(selectedLeave.employeeId)?.name || 'Pegawai'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {leaveTypeBadge(selectedLeave.type).label} · {formatDateRange(selectedLeave.startDate, selectedLeave.endDate)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Tutup detail cuti"
                onClick={() => setSelectedLeave(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3.5 space-y-3 text-xs">
              <div className="rounded-2xl bg-[#F8F9FE] p-3 text-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
                {selectedLeave.reason}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Status</span>
                <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${leaveStatusBadge(selectedLeave.status).cls}`}>
                  {leaveStatusBadge(selectedLeave.status).label}
                </span>
              </div>
              {selectedLeave.status === 'PENDING' && canManageHr && (
                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void handleApproveLeave(selectedLeave.id, 'APPROVED')}
                    className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    Setujui Cuti
                  </button>
                  <button
                    type="button"
                    disabled={isProcessing}
                    onClick={() => void handleApproveLeave(selectedLeave.id, 'REJECTED')}
                    className="flex-1 rounded-xl bg-rose-600 py-2.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    Tolak
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================= MODAL: AJUKAN CUTI ======================= */}
      {showAddLeaveModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Ajukan Cuti"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Ajukan Permohonan Cuti / Izin</h2>
              <button
                type="button"
                aria-label="Tutup form cuti"
                onClick={() => setShowAddLeaveModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateLeaveRequest} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Pegawai *</label>
                <select
                  required
                  value={newLeaveForm.employeeId}
                  onChange={e => setNewLeaveForm(f => ({ ...f, employeeId: e.target.value }))}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">Pilih pegawai</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.nip})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Jenis Cuti</label>
                <select
                  value={newLeaveForm.type}
                  onChange={e => setNewLeaveForm(f => ({ ...f, type: e.target.value }))}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="ANNUAL">Cuti Tahunan</option>
                  <option value="SICK">Cuti Sakit</option>
                  <option value="IMPORTANT">Cuti Penting / Izin</option>
                  <option value="MATERNITY">Cuti Melahirkan</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Mulai *</label>
                  <input
                    type="date"
                    required
                    value={newLeaveForm.startDate}
                    onChange={e => setNewLeaveForm(f => ({ ...f, startDate: e.target.value }))}
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Selesai *</label>
                  <input
                    type="date"
                    required
                    value={newLeaveForm.endDate}
                    onChange={e => setNewLeaveForm(f => ({ ...f, endDate: e.target.value }))}
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Alasan *</label>
                <textarea
                  required
                  minLength={3}
                  rows={3}
                  value={newLeaveForm.reason}
                  onChange={e => setNewLeaveForm(f => ({ ...f, reason: e.target.value }))}
                  placeholder="Jelaskan alasan pengajuan cuti..."
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddLeaveModal(false)}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="rounded-xl bg-[#5D2EE0] px-4 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer"
                >
                  {isProcessing ? 'Mengirim…' : 'Kirim Pengajuan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================= MODAL: CATAT PRESENSI ======================= */}
      {showAddAttendanceModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Catat presensi pegawai"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Catat Presensi Pegawai</h2>
              <button
                type="button"
                aria-label="Tutup form presensi"
                onClick={() => setShowAddAttendanceModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateAttendance} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Pegawai *</label>
                <select
                  required
                  value={newAttendanceForm.employeeId}
                  onChange={e => setNewAttendanceForm(f => ({ ...f, employeeId: e.target.value }))}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="">Pilih pegawai</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Tanggal *</label>
                  <input
                    type="date"
                    required
                    value={newAttendanceForm.date}
                    onChange={e => setNewAttendanceForm(f => ({ ...f, date: e.target.value }))}
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Status</label>
                  <select
                    value={newAttendanceForm.status}
                    onChange={e =>
                      setNewAttendanceForm(f => ({
                        ...f,
                        status: e.target.value as 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT',
                      }))
                    }
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  >
                    <option value="PRESENT">Hadir</option>
                    <option value="LATE">Terlambat</option>
                    <option value="EXCUSED">Izin</option>
                    <option value="ABSENT">Alpha</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Jam Masuk *</label>
                  <input
                    type="time"
                    required
                    value={newAttendanceForm.checkInTime}
                    onChange={e => setNewAttendanceForm(f => ({ ...f, checkInTime: e.target.value }))}
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Jam Pulang</label>
                  <input
                    type="time"
                    value={newAttendanceForm.checkOutTime}
                    onChange={e => setNewAttendanceForm(f => ({ ...f, checkOutTime: e.target.value }))}
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddAttendanceModal(false)}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="rounded-xl bg-[#5D2EE0] px-4 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer"
                >
                  {isProcessing ? 'Menyimpan…' : 'Simpan Presensi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================= MODAL: TAMBAH PEGAWAI ======================= */}
      {showAddEmployeeModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tambah pegawai baru"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Tambah Pegawai Baru</h2>
              <button
                type="button"
                aria-label="Tutup form tambah pegawai"
                onClick={() => setShowAddEmployeeModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateEmployee} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Nama Lengkap &amp; Gelar *
                </label>
                <input
                  required
                  value={newEmployeeForm.name}
                  onChange={e => setNewEmployeeForm({ ...newEmployeeForm, name: e.target.value })}
                  placeholder="Contoh: Rina Wijaya, S.Pd."
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">NIP / NUPTK *</label>
                  <input
                    required
                    value={newEmployeeForm.nip}
                    onChange={e => setNewEmployeeForm({ ...newEmployeeForm, nip: e.target.value })}
                    placeholder="199001012020012001"
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Gaji Pokok</label>
                  <input
                    type="number"
                    min={0}
                    value={newEmployeeForm.baseSalary}
                    onChange={e => setNewEmployeeForm({ ...newEmployeeForm, baseSalary: e.target.value })}
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Jabatan *</label>
                <input
                  required
                  value={newEmployeeForm.position}
                  onChange={e => setNewEmployeeForm({ ...newEmployeeForm, position: e.target.value })}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Status Kepegawaian
                </label>
                <select
                  value={newEmployeeForm.employmentType}
                  onChange={e => setNewEmployeeForm({ ...newEmployeeForm, employmentType: e.target.value })}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="TETAP">Pegawai Tetap Yayasan</option>
                  <option value="KONTRAK">Pegawai Kontrak</option>
                  <option value="HONORER">Tenaga Honorer</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddEmployeeModal(false)}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="rounded-xl bg-[#5D2EE0] px-4 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer"
                >
                  {isProcessing ? 'Menyimpan…' : 'Simpan Pegawai'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================= MODAL: EDIT PEGAWAI ======================= */}
      {editingEmployee && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Edit data pegawai"
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-indigo-100 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-[#141c28]">
            <div className="flex items-center justify-between border-b border-indigo-50 pb-3 dark:border-slate-800">
              <h2 className="text-sm font-extrabold text-[#1E1748] dark:text-white">Edit Data Pegawai</h2>
              <button
                type="button"
                aria-label="Tutup form edit pegawai"
                onClick={() => setEditingEmployee(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleUpdateEmployee} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Nama Lengkap *</label>
                <input
                  required
                  value={editingEmployee.name || ''}
                  onChange={e => setEditingEmployee({ ...editingEmployee, name: e.target.value })}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">NIP *</label>
                  <input
                    required
                    value={editingEmployee.nip || ''}
                    onChange={e => setEditingEmployee({ ...editingEmployee, nip: e.target.value })}
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 font-mono text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Gaji Pokok</label>
                  <input
                    type="number"
                    min={0}
                    value={editingEmployee.baseSalary || 0}
                    onChange={e => setEditingEmployee({ ...editingEmployee, baseSalary: Number(e.target.value) })}
                    className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">Jabatan *</label>
                <input
                  required
                  value={editingEmployee.position || ''}
                  onChange={e => setEditingEmployee({ ...editingEmployee, position: e.target.value })}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  Status Kepegawaian
                </label>
                <select
                  value={editingEmployee.employmentType || 'PERMANENT'}
                  onChange={e => setEditingEmployee({ ...editingEmployee, employmentType: e.target.value })}
                  className="w-full rounded-xl border border-indigo-100 bg-[#F8F9FE] p-2.5 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                >
                  <option value="PERMANENT">Pegawai Tetap Yayasan</option>
                  <option value="CONTRACT">Pegawai Kontrak</option>
                  <option value="HONORER">Tenaga Honorer</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingEmployee(null)}
                  className="rounded-xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="rounded-xl bg-[#5D2EE0] px-4 py-2 text-xs font-bold text-white hover:bg-[#4B21C2] disabled:opacity-50 cursor-pointer"
                >
                  {isProcessing ? 'Menyimpan…' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { Users, CalendarCheck, Clock, Check, X, FileText, DollarSign, Award, RefreshCw, Plus, Pencil, Trash2 } from 'lucide-react';
import { HRPayrollHeroEngraving } from './GoldEngravings.tsx';

interface HRPayrollViewProps {
  token: string;
  schoolId: string;
  userRole: string;
  notify: (msg: string, type?: 'success' | 'error') => void;
  employees: any[];
  staffAttendances: any[];
  leaveRequests: any[];
  payrollSlips: any[];
  onRefresh: () => void;
}

export default function HRPayrollView({
  token,
  schoolId,
  userRole,
  notify,
  employees,
  staffAttendances,
  leaveRequests,
  payrollSlips,
  onRefresh,
}: HRPayrollViewProps) {
  const [activeTab, setActiveTab] = useState<'employees' | 'leave' | 'payroll'>('employees');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showAddEmployeeModal, setShowAddEmployeeModal] = useState(false);
  const [newEmployeeForm, setNewEmployeeForm] = useState({
    name: '',
    nip: '',
    position: 'Guru Kelas',
    employmentType: 'TETAP',
  });
  const [editingEmployee, setEditingEmployee] = useState<any | null>(null);
  const [showAddLeaveModal, setShowAddLeaveModal] = useState(false);
  const [newLeaveForm, setNewLeaveForm] = useState({
    employeeId: '',
    type: 'ANNUAL',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: '',
  });

  const handleCreateLeaveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || isProcessing) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/hr/leave-requests`, {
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
        onRefresh();
      } else {
        notify(data.error?.message || 'Gagal mengirim pengajuan cuti', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/hr/employees`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newEmployeeForm),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Pegawai ${newEmployeeForm.name} berhasil ditambahkan!`, 'success');
        setShowAddEmployeeModal(false);
        setNewEmployeeForm({ name: '', nip: '', position: 'Guru Kelas', employmentType: 'TETAP' });
        onRefresh();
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
    if (!token || !editingEmployee) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/hr/employees/${editingEmployee.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(editingEmployee),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Pegawai ${editingEmployee.name} berhasil diperbarui!`, 'success');
        setEditingEmployee(null);
        onRefresh();
      } else {
        notify(data.error?.message || 'Gagal memperbarui pegawai', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const [confirmDeleteEmpId, setConfirmDeleteEmpId] = useState<string | null>(null);

  const handleDeleteEmployee = async (empId: string, empName: string) => {
    setConfirmDeleteEmpId(null);
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/hr/employees/${empId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify(`Pegawai "${empName}" berhasil dihapus`, 'success');
        onRefresh();
      } else {
        notify('Gagal menghapus pegawai', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    }
  };

  const handleApproveLeave = async (leaveId: string, status: 'APPROVED' | 'REJECTED') => {
    if (!token) return;
    setIsProcessing(true);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/hr/leave-requests/${leaveId}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        notify(`Pengajuan cuti berhasil di-${status === 'APPROVED' ? 'setujui' : 'tolak'}.`, 'success');
        onRefresh();
      } else {
        notify('Gagal memproses pengajuan cuti', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Academic Institution Masthead Banner */}
      <div className="bg-[#19183F] dark:bg-[#12112E] border border-[#B48228] text-white rounded-2xl p-3 sm:p-4 relative overflow-hidden shadow-academic-lg">
        <div className="absolute top-0 right-1/4 w-80 h-80 bg-[#B48228]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 relative z-10">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-6 bg-[#B48228] rounded-full inline-block" />
              <h1 className="text-xl sm:text-2xl font-serif font-bold text-white tracking-tight">
                Manajemen SDM &amp; Payroll
              </h1>
            </div>
            <p className="text-xs sm:text-sm font-serif italic text-[#E5DFD5] pl-3.5">
              Dossier kepegawaian terpadu, persetujuan cuti berjenjang, dan slip gaji terenkripsi resmi.
            </p>
            <div className="flex items-center gap-2 pt-2 pl-3.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-[#B48228]/20 text-[#DFBF73] border border-[#B48228]/40">
                {employees.length} Pegawai Terdaftar
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-stone-200 border border-white/20">
                Kepegawaian &amp; Payroll Aktif
              </span>
            </div>
          </div>

          <div className="hidden lg:flex w-36 h-16 shrink-0 items-center justify-center">
            <HRPayrollHeroEngraving className="w-full h-full max-h-32 object-contain" />
          </div>
        </div>
      </div>

      {/* 2. Section Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <h2 className="text-lg sm:text-xl font-serif font-bold text-[#19183F] dark:text-[#FBF8F1] tracking-tight shrink-0">
            Administrasi Ketenagakerjaan
          </h2>
          <div className="h-[1px] bg-[#B48228]/40 flex-1 hidden sm:block" />
        </div>

        <button
          onClick={onRefresh}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#19183F] dark:text-[#E2E1F0] bg-white dark:bg-[#15142E] hover:bg-stone-50 border border-[#EADBCE] dark:border-[#2D2B59] rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#B48228]" />
          <span>Sinkron SDM</span>
        </button>
      </div>

      {/* 3. Sub-navigation tabs with Gold Academic styling */}
      <div className="flex flex-wrap items-center gap-2.5 pb-1">
        <button
          onClick={() => setActiveTab('employees')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border ${
            activeTab === 'employees'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          Direktori Pegawai &amp; Presensi ({employees.length})
        </button>
        <button
          onClick={() => setActiveTab('leave')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border ${
            activeTab === 'leave'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          Pengajuan Cuti ({leaveRequests.length})
        </button>
        <button
          onClick={() => setActiveTab('payroll')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border ${
            activeTab === 'payroll'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          Slip Gaji &amp; Payroll ({payrollSlips.length})
        </button>
      </div>

      {/* Tab Content: Employees & Staff Attendance */}
      {activeTab === 'employees' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="lg:col-span-2 bg-white dark:bg-[#15142E] rounded-2xl border border-[#EADBCE] dark:border-[#2D2B59] overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-[#EADBCE] dark:border-[#2D2B59] bg-[#FBF8F1] dark:bg-[#100F24] flex items-center justify-between">
              <h3 className="font-serif font-bold text-sm text-[#19183F] dark:text-white">Daftar Pendidik &amp; Tenaga Kependidikan</h3>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono text-[#79768F] dark:text-[#A8A5C0] tabular-nums">{employees.length} Pegawai Aktif</span>
                <button
                  type="button"
                  onClick={() => setShowAddEmployeeModal(true)}
                  className="px-2.5 py-1 bg-[#19183F] dark:bg-[#B48228] text-white hover:bg-[#252355] rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer inline-flex items-center gap-1"
                >
                  <Plus className="w-3 h-3 text-[#DFBF73] dark:text-white" />
                  <span>Pegawai</span>
                </button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FBF8F1] dark:bg-[#100F24] text-[#79768F] dark:text-[#8E8CA8] font-mono font-bold uppercase text-[10px] tracking-wider border-b border-[#EADBCE] dark:border-[#2D2B59]">
                  <tr>
                    <th className="px-5 py-3.5">Nama Pegawai</th>
                    <th className="px-5 py-3.5">NIP / Identitas</th>
                    <th className="px-5 py-3.5">Jabatan &amp; Penugasan</th>
                    <th className="px-5 py-3.5">Status Ikatan</th>
                    <th className="px-5 py-3.5">Mulai Bergabung</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EADBCE]/60 dark:divide-[#2D2B59]">
                  {employees.length === 0 ? (
                    <tr><td colSpan={6} className="px-5 py-6 text-center text-stone-500 italic">Belum ada data pegawai terdaftar.</td></tr>
                  ) : employees.map(emp => (
                    <tr key={emp.id} className="hover:bg-[#FBF8F1]/60 dark:hover:bg-[#1B193A]/50 transition-colors">
                      <td className="px-5 py-3.5 font-serif font-bold text-sm text-[#19183F] dark:text-white">{emp.name || 'Pegawai'}</td>
                      <td className="px-5 py-3.5 font-mono text-[#79768F] dark:text-[#A8A5C0] tabular-nums">{emp.nip}</td>
                      <td className="px-5 py-3.5 text-[#19183F] dark:text-[#E2E1F0] font-medium">{emp.position}</td>
                      <td className="px-5 py-3.5">
                        <span className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                          {emp.employmentType}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[#79768F] dark:text-[#A8A5C0] tabular-nums">{emp.joinedDate}</td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingEmployee(emp)}
                            title="Edit Pegawai"
                            className="p-1 rounded-lg text-stone-500 hover:text-[#19183F] hover:bg-[#EADBCE]/50 dark:hover:bg-[#2D2B59] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteEmpId === emp.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => handleDeleteEmployee(emp.id, emp.name)}
                                className="px-2 py-1 text-[10px] font-bold bg-rose-600 text-white rounded-md"
                              >
                                Hapus
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteEmpId(null)}
                                className="px-2 py-1 text-[10px] font-medium border border-stone-300 rounded-md"
                              >
                                Batal
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteEmpId(emp.id)}
                              title="Hapus Pegawai"
                              className="p-1 rounded-lg text-stone-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-[#15142E] rounded-2xl border border-[#EADBCE] dark:border-[#2D2B59] p-6 shadow-xs">
            <h3 className="font-serif font-bold text-base text-[#19183F] dark:text-white mb-3.5 flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-[#B48228]" />
              <span>Log Presensi Hari Ini</span>
            </h3>
            <div className="space-y-3">
              {staffAttendances.length === 0 ? (
                <p className="text-xs text-stone-500 italic">Belum ada log presensi staf hari ini.</p>
              ) : staffAttendances.map(att => (
                <div key={att.id} className="p-3.5 bg-[#FBF8F1] dark:bg-[#100F24] rounded-xl border border-[#EADBCE] dark:border-[#2D2B59] text-xs">
                  <div className="flex items-center justify-between font-serif font-bold text-sm text-[#19183F] dark:text-white">
                    <span>{employees.find(e => e.id === att.employeeId)?.name || 'Pegawai'}</span>
                    <span className="text-[10px] font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                      {att.status}
                    </span>
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-2 text-[11px] text-[#79768F] dark:text-[#A8A5C0] font-mono tabular-nums">
                    <div>Masuk: <strong className="text-[#19183F] dark:text-white">{att.checkInTime} WIB</strong></div>
                    <div>Pulang: <strong className="text-[#19183F] dark:text-white">{att.checkOutTime || '-'}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Leave Requests */}
      {activeTab === 'leave' && (
        <div className="bg-white dark:bg-[#15142E] rounded-2xl border border-[#EADBCE] dark:border-[#2D2B59] overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-[#EADBCE] dark:border-[#2D2B59] bg-[#FBF8F1] dark:bg-[#100F24] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif font-bold text-sm text-[#19183F] dark:text-white">Pengajuan Cuti Guru &amp; Tenaga Kependidikan</h3>
              <span className="text-xs text-[#79768F] dark:text-[#A8A5C0]">Persetujuan Kepala Sekolah</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setNewLeaveForm(f => ({ ...f, employeeId: f.employeeId || employees[0]?.id || '' }));
                setShowAddLeaveModal(true);
              }}
              className="px-3 py-1.5 bg-[#19183F] dark:bg-[#B48228] text-white hover:bg-[#252355] rounded-lg text-xs font-bold transition-all shadow-xs cursor-pointer inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5 text-[#DFBF73] dark:text-white" />
              <span>Ajukan Cuti</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FBF8F1] dark:bg-[#100F24] text-[#79768F] dark:text-[#8E8CA8] font-mono font-bold uppercase text-[10px] tracking-wider border-b border-[#EADBCE] dark:border-[#2D2B59]">
                <tr>
                  <th className="px-5 py-3.5">Nama Guru</th>
                  <th className="px-5 py-3.5">Jenis Cuti</th>
                  <th className="px-5 py-3.5">Rentang Tanggal</th>
                  <th className="px-5 py-3.5">Alasan Pengajuan</th>
                  <th className="px-5 py-3.5">Status Persetujuan</th>
                  <th className="px-5 py-3.5 text-right">Aksi Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBCE]/60 dark:divide-[#2D2B59]">
                {leaveRequests.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-6 text-center text-stone-500 italic">Belum ada pengajuan cuti.</td></tr>
                ) : leaveRequests.map(lvr => (
                  <tr key={lvr.id} className="hover:bg-[#FBF8F1]/60 dark:hover:bg-[#1B193A]/50 transition-colors">
                    <td className="px-5 py-3.5 font-serif font-bold text-sm text-[#19183F] dark:text-white">
                      {employees.find(e => e.id === lvr.employeeId)?.name || 'Pegawai'}
                    </td>
                    <td className="px-5 py-3.5 font-mono font-bold text-[#B48228]">{lvr.type}</td>
                    <td className="px-5 py-3.5 font-mono text-[#79768F] dark:text-[#A8A5C0] tabular-nums">{lvr.startDate} s/d {lvr.endDate}</td>
                    <td className="px-5 py-3.5 text-[#4A4868] dark:text-[#C5C3DC]">{lvr.reason}</td>
                    <td className="px-5 py-3.5">
                      <span className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-md border ${
                        lvr.status === 'APPROVED' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800' :
                        lvr.status === 'REJECTED' ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800' :
                        'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                      }`}>
                        {lvr.status}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      {lvr.status === 'PENDING' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            disabled={isProcessing}
                            onClick={() => handleApproveLeave(lvr.id, 'APPROVED')}
                            className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1 shadow-xs cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3.5 h-3.5" /> Setuju
                          </button>
                          <button
                            disabled={isProcessing}
                            onClick={() => handleApproveLeave(lvr.id, 'REJECTED')}
                            className="px-3 py-1.5 bg-rose-700 hover:bg-rose-800 text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1 shadow-xs cursor-pointer disabled:opacity-50"
                          >
                            <X className="w-3.5 h-3.5" /> Tolak
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-[#79768F] dark:text-[#A8A5C0] font-mono">Keputusan: {lvr.approvedBy || 'Kepala Sekolah'}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab Content: Payroll */}
      {activeTab === 'payroll' && (
        <div className="bg-white dark:bg-[#15142E] rounded-2xl border border-[#EADBCE] dark:border-[#2D2B59] p-6 shadow-xs">
          <div className="flex items-center justify-between pb-4 border-b border-[#EADBCE]/60 dark:border-[#2D2B59]">
            <div>
              <h3 className="font-serif font-bold text-base text-[#19183F] dark:text-white">Rekapitulasi Slip Gaji Periode Berjalan</h3>
              <p className="text-xs text-[#79768F] dark:text-[#A8A5C0] mt-0.5">Penetapan gaji pokok, tunjangan fungsional &amp; potongan iuran resmi.</p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800">
              {payrollSlips[0]?.periodMonth ? `Periode ${payrollSlips[0].periodMonth}` : 'Periode Berjalan'}
            </span>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
            {payrollSlips.length === 0 ? (
              <p className="text-xs text-stone-500 italic md:col-span-2">Belum ada slip gaji yang diterbitkan.</p>
            ) : payrollSlips.map(slip => {
              const emp = employees.find(e => e.id === slip.employeeId);
              return (
                <div key={slip.id} className="p-5 bg-[#FBF8F1] dark:bg-[#100F24] rounded-2xl border border-[#EADBCE] dark:border-[#2D2B59] text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-serif font-bold text-base text-[#19183F] dark:text-white">{emp?.name || 'Pegawai'}</div>
                      <div className="text-[11px] text-[#79768F] dark:text-[#A8A5C0] font-mono tabular-nums">NIP: {emp?.nip || '-'}</div>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-md border border-emerald-200 dark:border-emerald-800">
                      {slip.status}
                    </span>
                  </div>

                  <div className="mt-3.5 space-y-2 pt-3 border-t border-[#EADBCE]/60 dark:border-[#2D2B59]">
                    <div className="flex justify-between">
                      <span className="text-[#79768F] dark:text-[#A8A5C0]">Gaji Pokok:</span>
                      <span className="font-mono font-bold text-[#19183F] dark:text-white tabular-nums">Rp {slip.baseSalary.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#79768F] dark:text-[#A8A5C0]">Tunjangan Wali Kelas &amp; Kinerja:</span>
                      <span className="font-mono text-emerald-700 dark:text-emerald-400 font-bold tabular-nums">+ Rp {slip.allowances.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#79768F] dark:text-[#A8A5C0]">Potongan Iuran Kesehatan:</span>
                      <span className="font-mono text-rose-700 dark:text-rose-400 font-bold tabular-nums">- Rp {slip.deductions.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="pt-2.5 border-t border-[#EADBCE] dark:border-[#2D2B59] flex justify-between font-bold text-sm">
                      <span className="font-serif text-[#19183F] dark:text-white">Total Gaji Bersih (Take Home Pay):</span>
                      <span className="font-mono text-[#B48228] tabular-nums">Rp {slip.netSalary.toLocaleString('id-ID')}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modal: Ajukan Cuti */}
      {showAddLeaveModal && (
        <div role="dialog" aria-modal="true" aria-label="Ajukan Cuti" className="fixed inset-0 z-50 bg-[#19183F]/70 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">Ajukan Permohonan Cuti</h2>
            <form onSubmit={handleCreateLeaveRequest} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Pegawai *</label>
                <select
                  required
                  value={newLeaveForm.employeeId}
                  onChange={e => setNewLeaveForm(f => ({ ...f, employeeId: e.target.value }))}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl"
                >
                  <option value="">Pilih pegawai</option>
                  {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name} ({emp.nip})</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Jenis Cuti</label>
                <select
                  value={newLeaveForm.type}
                  onChange={e => setNewLeaveForm(f => ({ ...f, type: e.target.value }))}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl"
                >
                  <option value="ANNUAL">Cuti Tahunan</option>
                  <option value="SICK">Cuti Sakit</option>
                  <option value="PERSONAL">Keperluan Pribadi</option>
                  <option value="MATERNITY">Cuti Melahirkan</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Mulai *</label>
                  <input type="date" required value={newLeaveForm.startDate} onChange={e => setNewLeaveForm(f => ({ ...f, startDate: e.target.value }))} className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border rounded-xl" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Selesai *</label>
                  <input type="date" required value={newLeaveForm.endDate} onChange={e => setNewLeaveForm(f => ({ ...f, endDate: e.target.value }))} className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border rounded-xl" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Alasan Pengajuan *</label>
                <textarea required rows={3} value={newLeaveForm.reason} onChange={e => setNewLeaveForm(f => ({ ...f, reason: e.target.value }))} placeholder="Jelaskan alasan pengajuan cuti..." className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border rounded-xl" />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button type="button" onClick={() => setShowAddLeaveModal(false)} className="px-3.5 py-2 text-xs font-semibold border rounded-xl cursor-pointer">Batal</button>
                <button type="submit" disabled={isProcessing} className="px-4 py-2 text-xs font-bold text-white bg-[#19183F] dark:bg-[#B48228] rounded-xl disabled:opacity-50 cursor-pointer">{isProcessing ? 'Mengirim…' : 'Kirim Pengajuan'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tambah Pegawai */}
      {showAddEmployeeModal && (
        <div className="fixed inset-0 z-50 bg-[#19183F]/70 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">
              Tambah Data Pendidik / Pegawai Baru
            </h2>
            <form onSubmit={handleCreateEmployee} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Nama Lengkap &amp; Gelar *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Siti Rahmawati, S.Pd."
                  value={newEmployeeForm.name}
                  onChange={e => setNewEmployeeForm({ ...newEmployeeForm, name: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">NIP / NUPTK *</label>
                <input
                  type="text"
                  required
                  placeholder="198501012010012001"
                  value={newEmployeeForm.nip}
                  onChange={e => setNewEmployeeForm({ ...newEmployeeForm, nip: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Jabatan &amp; Penugasan *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Guru Matematika & Wali Kelas 5"
                  value={newEmployeeForm.position}
                  onChange={e => setNewEmployeeForm({ ...newEmployeeForm, position: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Status Kepegawaian</label>
                <select
                  value={newEmployeeForm.employmentType}
                  onChange={e => setNewEmployeeForm({ ...newEmployeeForm, employmentType: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                >
                  <option value="TETAP">Guru / Pegawai Tetap Yayasan</option>
                  <option value="KONTRAK">Pegawai Kontrak</option>
                  <option value="HONORER">Tenaga Honorer</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddEmployeeModal(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#19183F] dark:bg-[#B48228] hover:bg-[#252355] disabled:opacity-50 rounded-xl shadow-xs cursor-pointer"
                >
                  {isProcessing ? 'Menyimpan…' : 'Simpan Pegawai'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Edit Pegawai */}
      {editingEmployee && (
        <div className="fixed inset-0 z-50 bg-[#19183F]/70 dark:bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">
              Edit Data Pegawai
            </h2>
            <form onSubmit={handleUpdateEmployee} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Nama Lengkap &amp; Gelar *</label>
                <input
                  type="text"
                  required
                  value={editingEmployee.name}
                  onChange={e => setEditingEmployee({ ...editingEmployee, name: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">NIP / NUPTK *</label>
                <input
                  type="text"
                  required
                  value={editingEmployee.nip}
                  onChange={e => setEditingEmployee({ ...editingEmployee, nip: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Jabatan &amp; Penugasan *</label>
                <input
                  type="text"
                  required
                  value={editingEmployee.position}
                  onChange={e => setEditingEmployee({ ...editingEmployee, position: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Status Kepegawaian</label>
                <select
                  value={editingEmployee.employmentType}
                  onChange={e => setEditingEmployee({ ...editingEmployee, employmentType: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                >
                  <option value="TETAP">Guru / Pegawai Tetap Yayasan</option>
                  <option value="KONTRAK">Pegawai Kontrak</option>
                  <option value="HONORER">Tenaga Honorer</option>
                </select>
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingEmployee(null)}
                  className="px-3.5 py-2 text-xs font-semibold text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#19183F] dark:bg-[#B48228] hover:bg-[#252355] disabled:opacity-50 rounded-xl shadow-xs cursor-pointer"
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

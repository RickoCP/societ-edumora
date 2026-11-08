import React, { useState } from 'react';
import { Users, CalendarCheck, Clock, Check, X, FileText, DollarSign, Award, RefreshCw } from 'lucide-react';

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
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-white dark:bg-[#141c28] rounded-xl border border-slate-200 dark:border-slate-800 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-academic">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono font-bold text-amber-700 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded">
              FASE 5 · WORKFORCE
            </span>
            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">M16</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 mt-1 font-academic-heading">Manajemen SDM, Presensi Staf &amp; Penggajian (Payroll)</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Dossier kepegawaian terpadu, persetujuan cuti berjenjang, dan slip gaji terenkripsi berbasis peran.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors border border-slate-200 dark:border-slate-700 touch-target cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Sinkron SDM</span>
          </button>
        </div>
      </div>

      {/* Internal Navigation Sub-tabs */}
      <div className="flex items-center gap-4 border-b border-slate-200 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('employees')}
          className={`pb-2.5 transition-colors cursor-pointer shrink-0 ${activeTab === 'employees' ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400' : 'hover:text-slate-800 dark:hover:text-slate-200'}`}
        >
          Direktori Pegawai &amp; Presensi ({employees.length})
        </button>
        <button
          onClick={() => setActiveTab('leave')}
          className={`pb-2.5 transition-colors cursor-pointer shrink-0 ${activeTab === 'leave' ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400' : 'hover:text-slate-800 dark:hover:text-slate-200'}`}
        >
          Pengajuan Cuti ({leaveRequests.length})
        </button>
        <button
          onClick={() => setActiveTab('payroll')}
          className={`pb-2.5 transition-colors cursor-pointer shrink-0 ${activeTab === 'payroll' ? 'text-indigo-600 dark:text-indigo-400 border-b-2 border-indigo-600 dark:border-indigo-400' : 'hover:text-slate-800 dark:hover:text-slate-200'}`}
        >
          Slip Gaji &amp; Payroll ({payrollSlips.length})
        </button>
      </div>

      {/* Tab Content: Employees & Attendance */}
      {activeTab === 'employees' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-[#141c28] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-academic">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Daftar Pendidik &amp; Tenaga Kependidikan</h3>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">{employees.length} Pegawai Aktif</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="px-4 py-3">Nama Pegawai</th>
                    <th className="px-4 py-3">NIP / Identitas</th>
                    <th className="px-4 py-3">Jabatan &amp; Penugasan</th>
                    <th className="px-4 py-3">Status Ikatan</th>
                    <th className="px-4 py-3">Mulai Bergabung</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {employees.map(emp => (
                    <tr key={emp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-850 transition-colors">
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">{emp.name || 'Guru Budi Pratama'}</td>
                      <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300 tabular-nums">{emp.nip}</td>
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{emp.position}</td>
                      <td className="px-4 py-3">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                          {emp.employmentType}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400 tabular-nums">{emp.joinedDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-[#141c28] rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-academic">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-3 flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Log Presensi Hari Ini</span>
            </h3>
            <div className="space-y-3">
              {staffAttendances.map(att => (
                <div key={att.id} className="p-3 bg-slate-50 dark:bg-slate-900/40 rounded-lg border border-slate-200 dark:border-slate-700/60 text-xs">
                  <div className="flex items-center justify-between font-semibold text-slate-900 dark:text-slate-100">
                    <span>{employees.find(e => e.id === att.employeeId)?.name || 'Guru Budi'}</span>
                    <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                      {att.status}
                    </span>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    <div>Masuk: <strong className="text-slate-800 dark:text-slate-200">{att.checkInTime} WIB</strong></div>
                    <div>Pulang: <strong className="text-slate-800 dark:text-slate-200">{att.checkOutTime || '-'}</strong></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Leave Requests */}
      {activeTab === 'leave' && (
        <div className="bg-white dark:bg-[#141c28] rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-academic">
          <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">Pengajuan Cuti Guru &amp; Tenaga Kependidikan</h3>
            <span className="text-xs text-slate-500 dark:text-slate-400">Persetujuan Kepala Sekolah</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="px-4 py-3">Nama Guru</th>
                  <th className="px-4 py-3">Jenis Cuti</th>
                  <th className="px-4 py-3">Rentang Tanggal</th>
                  <th className="px-4 py-3">Alasan Pengajuan</th>
                  <th className="px-4 py-3">Status Persetujuan</th>
                  <th className="px-4 py-3 text-right">Aksi Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {leaveRequests.map(lvr => (
                  <tr key={lvr.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-850 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                      {employees.find(e => e.id === lvr.employeeId)?.name || 'Guru Budi Pratama'}
                    </td>
                    <td className="px-4 py-3 font-bold text-indigo-700 dark:text-indigo-400">{lvr.type}</td>
                    <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300 tabular-nums">{lvr.startDate} s/d {lvr.endDate}</td>
                    <td className="px-4 py-3 text-slate-700 dark:text-slate-300">{lvr.reason}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                        lvr.status === 'APPROVED' ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' :
                        lvr.status === 'REJECTED' ? 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800' :
                        'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800'
                      }`}>
                        {lvr.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {lvr.status === 'PENDING' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            disabled={isProcessing}
                            onClick={() => handleApproveLeave(lvr.id, 'APPROVED')}
                            className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                          >
                            <Check className="w-3 h-3" /> Setuju
                          </button>
                          <button
                            disabled={isProcessing}
                            onClick={() => handleApproveLeave(lvr.id, 'REJECTED')}
                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-[11px] font-semibold transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                          >
                            <X className="w-3 h-3" /> Tolak
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">Disetujui: {lvr.approvedBy || 'Kepala Sekolah'}</span>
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
        <div className="bg-white dark:bg-[#141c28] rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-academic">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 font-academic-heading">Rekapitulasi Slip Gaji Periode Berjalan</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Penetapan gaji pokok, tunjangan fungsional &amp; potongan iuran.</p>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
              Periode 2026-11
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
            {payrollSlips.map(slip => {
              const emp = employees.find(e => e.id === slip.employeeId);
              return (
                <div key={slip.id} className="p-4 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-700/60 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-slate-100">{emp?.name || 'Guru Budi Pratama'}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">NIP: {emp?.nip}</div>
                    </div>
                    <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                      {slip.status}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 pt-3 border-t border-slate-200 dark:border-slate-700/60">
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Gaji Pokok:</span>
                      <span className="font-mono text-slate-800 dark:text-slate-200 tabular-nums">Rp {slip.baseSalary.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Tunjangan Wali Kelas &amp; Kinerja:</span>
                      <span className="font-mono text-emerald-700 dark:text-emerald-400 tabular-nums">+ Rp {slip.allowances.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500 dark:text-slate-400">Potongan Iuran Kesehatan:</span>
                      <span className="font-mono text-rose-700 dark:text-rose-400 tabular-nums">- Rp {slip.deductions.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="pt-2 border-t border-slate-300 dark:border-slate-700 flex justify-between font-bold text-slate-900 dark:text-slate-100 text-sm">
                      <span>Total Gaji Bersih (Take Home Pay):</span>
                      <span className="font-mono text-indigo-700 dark:text-indigo-400 tabular-nums">Rp {slip.netSalary.toLocaleString('id-ID')}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useState } from 'react';
import { Landmark, Bus, FileCheck, CheckCircle2, AlertTriangle, Plus, RefreshCw, Layers, DollarSign, Trash2 } from 'lucide-react';
import { FacilitiesBudgetHeroEngraving } from './GoldEngravings.tsx';

interface FacilitiesBudgetViewProps {
  section?: 'budget'|'accreditation';
  planModules: string[];
  token: string;
  schoolId: string;
  userRole: string;
  notify: (msg: string, type?: 'success' | 'error') => void;
  facilities: any[];
  reservations: any[];
  transportRoutes: any[];
  documents: any[];
  budgetPlans: any[];
  accreditationStandards: any[];
  onRefresh: () => void;
}

export default function FacilitiesBudgetView({
  section, planModules, token,
  schoolId,
  userRole,
  notify,
  facilities,
  reservations,
  transportRoutes,
  documents,
  budgetPlans,
  accreditationStandards,
  onRefresh,
}: FacilitiesBudgetViewProps) {
  const allowedSections=([{id:'facilities',module:'M42',label:'Peminjaman fasilitas'},{id:'transport',module:'M26',label:'Transportasi'},{id:'documents',module:'M45',label:'Dokumen & persetujuan'}] as const).filter(x=>planModules.includes(x.module));
  const [activeTab, setActiveTab] = useState<'facilities' | 'transport' | 'documents' | 'budget' | 'accreditation'>(section||allowedSections[0]?.id||'facilities');
  const [showReserveModal, setShowReserveModal] = useState(false);
  const [reserveForm, setReserveForm] = useState({
    facilityId: facilities[0]?.id || '',
    purpose: '',
    date: '2026-11-20',
    startTime: '08:00',
    endTime: '11:00',
  });
  const [clashError, setClashError] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  const handleCancelReservation = async (reservationId: string, facilityName: string) => {
    setConfirmCancelId(null);
    if (!token) return;
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/facilities/reserve/${reservationId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify('Reservasi berhasil dibatalkan', 'success');
        onRefresh();
      } else {
        notify('Gagal membatalkan reservasi', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    }
  };

  const handleReserve = async (e: React.FormEvent) => {
    e.preventDefault();
    setClashError(null);
    if (!token) return;

    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/facilities/reserve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(reserveForm),
      });
      const data = await res.json();
      if (res.ok) {
        notify('Reservasi fasilitas berhasil disimpan dan disetujui.', 'success');
        setShowReserveModal(false);
        setReserveForm({ facilityId: facilities[0]?.id || '', purpose: '', date: '2026-11-20', startTime: '08:00', endTime: '11:00' });
        onRefresh();
      } else {
        setClashError(data.error?.message || 'Gagal mereservasi fasilitas');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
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
                {section==='budget'?'Anggaran RAPBS':section==='accreditation'?'Akreditasi':'Sarana & Logistik'}
              </h1>
            </div>
            <p className="text-xs sm:text-sm font-serif italic text-[#E5DFD5] pl-3.5">
              Reservasi fasilitas anti-bentrok, armada jemputan, tata naskah dinas, dan rencana RAPBS.
            </p>
            <div className="flex items-center gap-2 pt-2 pl-3.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-[#B48228]/20 text-[#DFBF73] border border-[#B48228]/40">
                {facilities.length} Gedung &amp; Lab Kampus
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-white/10 text-stone-200 border border-white/20">
                M26, M42, M43, M44, M45
              </span>
            </div>
          </div>

          <div className="hidden lg:flex w-36 h-16 shrink-0 items-center justify-center">
            <FacilitiesBudgetHeroEngraving className="w-full h-full max-h-32 object-contain" />
          </div>
        </div>
      </div>

      {/* 2. Section Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <h2 className="text-lg sm:text-xl font-serif font-bold text-[#19183F] dark:text-[#FBF8F1] tracking-tight shrink-0">
            {section==='budget'?'Rencana anggaran':section==='accreditation'?'Standar akreditasi':'Fasilitas & logistik'}
          </h2>
          <div className="h-[1px] bg-[#B48228]/40 flex-1 hidden sm:block" />
        </div>

        <div className="flex items-center gap-2.5">
          {activeTab === 'facilities' && (
            <button
              onClick={() => setShowReserveModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#19183F] dark:bg-[#252355] hover:bg-[#232152] border border-[#B48228]/50 rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#DFBF73]" />
              <span>Reservasi Fasilitas</span>
            </button>
          )}
          <button
            onClick={onRefresh}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#19183F] dark:text-[#E2E1F0] bg-white dark:bg-[#15142E] hover:bg-stone-50 border border-[#EADBCE] dark:border-[#2D2B59] rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#B48228]" />
            <span>Sinkron</span>
          </button>
        </div>
      </div>

      {!section&&<nav aria-label="Bagian operasional" className="flex flex-wrap gap-2">{allowedSections.map(x=><button key={x.id} aria-current={activeTab===x.id?'page':undefined} className={`touch-target px-3 rounded-lg border text-sm ${activeTab===x.id?'bg-indigo-950 text-white':'bg-white dark:bg-slate-800'}`} onClick={()=>setActiveTab(x.id)}>{x.label}</button>)}</nav>}
      {/* VIEW 1: Facilities */}
      {activeTab === 'facilities' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {facilities.map(fac => (
              <div key={fac.id} className="p-4 bg-white rounded-xl border border-slate-200 text-xs shadow-xs space-y-2">
                <div className="flex items-center justify-between font-bold text-slate-900">
                  <span className="text-sm">{fac.name}</span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                    KAPASITAS: {fac.capacity} ORANG
                  </span>
                </div>
                <p className="text-slate-600">{fac.description}</p>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Jadwal Penggunaan &amp; Reservasi Fasilitas</h3>
              <span className="text-xs text-slate-500">Dilengkapi Deteksi Bentrok Ruangan Real-Time</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Fasilitas Kampus</th>
                    <th className="px-4 py-3">Keperluan Agenda</th>
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Rentang Jam</th>
                    <th className="px-4 py-3 text-right">Status &amp; Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reservations.map(res => {
                    const fac = facilities.find(f => f.id === res.facilityId);
                    return (
                      <tr key={res.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3 font-semibold text-slate-900">{fac?.name || 'Auditorium'}</td>
                        <td className="px-4 py-3 text-slate-700">{res.purpose}</td>
                        <td className="px-4 py-3 font-mono text-slate-600">{res.date}</td>
                        <td className="px-4 py-3 font-mono text-indigo-700 font-bold">{res.startTime} - {res.endTime} WIB</td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {res.status}
                            </span>
                            {confirmCancelId === res.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleCancelReservation(res.id, fac?.name || 'Fasilitas')}
                                  className="px-2 py-1 text-[10px] font-bold bg-rose-600 text-white rounded-md"
                                >
                                  Batalkan
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmCancelId(null)}
                                  className="px-2 py-1 text-[10px] font-medium border border-slate-300 rounded-md"
                                >
                                  Tutup
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmCancelId(res.id)}
                                title="Batalkan Reservasi"
                                className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: Transportation */}
      {activeTab === 'transport' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Bus className="w-4 h-4 text-indigo-600" />
            <span>Manajemen Rute Armada Sekolah (M26)</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {transportRoutes.map(route => (
              <div key={route.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between font-bold text-slate-900">
                  <span>{route.routeName}</span>
                  <span className="font-mono text-indigo-700">{route.busNumber}</span>
                </div>
                <div className="text-slate-600 flex justify-between">
                  <span>Pengemudi: <strong>{route.driverName}</strong> ({route.driverPhone})</span>
                  <span className="font-mono font-bold text-slate-800">{route.activePassengers} / {route.capacity} Siswa</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 3: Documents Workflow */}
      {activeTab === 'documents' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Tata Naskah Dinas &amp; Persetujuan Digital (M45)</h3>
            <span className="text-xs text-slate-500">Penomoran Otomatis &amp; E-Sign</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Nomor Surat / Referensi</th>
                  <th className="px-4 py-3">Perihal &amp; Ringkasan</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Persetujuan</th>
                  <th className="px-4 py-3 text-right">Status Alur</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {documents.map(doc => (
                  <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">{doc.referenceNumber}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{doc.title}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">{doc.category}</td>
                    <td className="px-4 py-3 text-slate-700">{doc.currentApproverRole}</td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {doc.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 4: RAPBS Budgeting */}
      {activeTab === 'budget' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Rencana Anggaran Pendapatan &amp; Belanja Sekolah (RAPBS - M44)</h3>
              <p className="text-xs text-slate-500 mt-0.5">Realisasi penyerapan dana BOS dan yayasan berdasarkan target kerja.</p>
            </div>
            <span className="text-xs font-mono font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-lg border border-indigo-200">
              Tahun Anggaran 2026/2027
            </span>
          </div>

          <div className="space-y-4">
            {budgetPlans.map(b => {
              const pct = Math.round((b.spentAmount / b.plannedAmount) * 100);
              return (
                <div key={b.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span className="text-sm">{b.programName}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-200 text-slate-700 uppercase">
                      Pos: {b.category}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600 font-mono">
                    <span>Target Anggaran: Rp {b.plannedAmount.toLocaleString('id-ID')}</span>
                    <span>Realisasi Penyerapan: <strong className="text-indigo-700">Rp {b.spentAmount.toLocaleString('id-ID')}</strong> ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div className="bg-indigo-600 h-2 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* VIEW 5: Accreditation Standards */}
      {activeTab === 'accreditation' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">Standar Nasional Pendidikan &amp; Akreditasi BAN-S/M (M43)</h3>
            <span className="text-xs text-slate-500">Kesiapan Audit &amp; Dokumen Portofolio Mutu</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Kode Standar</th>
                  <th className="px-4 py-3">Komponen Standar Mutu</th>
                  <th className="px-4 py-3 text-center">Skor Evaluasi Diri</th>
                  <th className="px-4 py-3 text-center">Bukti Fisik Unggahan</th>
                  <th className="px-4 py-3 text-right">Kepatuhan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {accreditationStandards.map(s => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-indigo-700">{s.standardCode}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{s.title}</td>
                    <td className="px-4 py-3 text-center font-mono font-bold text-slate-800">
                      {s.selfScore} / {s.maxScore}
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-slate-600">{s.evidenceCount} Dokumen Terverifikasi</td>
                    <td className="px-4 py-3 text-right">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Reservasi Fasilitas */}
      {showReserveModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Landmark className="w-4 h-4 text-indigo-600" />
                <span>Reservasi Fasilitas Kampus</span>
              </h2>
              <button onClick={() => setShowReserveModal(false)} className="text-slate-400 hover:text-slate-600 text-xs">
                Tutup
              </button>
            </div>

            {clashError && (
              <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Tabrakan Jadwal Terdeteksi!</div>
                  <div>{clashError}</div>
                </div>
              </div>
            )}

            <form onSubmit={handleReserve} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pilih Fasilitas</label>
                <select
                  value={reserveForm.facilityId}
                  onChange={e => setReserveForm({ ...reserveForm, facilityId: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                >
                  {facilities.map(f => (
                    <option key={f.id} value={f.id}>{f.name} (Kapasitas: {f.capacity})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Agenda / Keperluan *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Latihan Persiapan Lomba Paduan Suara"
                  value={reserveForm.purpose}
                  onChange={e => setReserveForm({ ...reserveForm, purpose: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tanggal</label>
                <input
                  type="date"
                  required
                  value={reserveForm.date}
                  onChange={e => setReserveForm({ ...reserveForm, date: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jam Mulai</label>
                  <input
                    type="time"
                    required
                    value={reserveForm.startTime}
                    onChange={e => setReserveForm({ ...reserveForm, startTime: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jam Selesai</label>
                  <input
                    type="time"
                    required
                    value={reserveForm.endTime}
                    onChange={e => setReserveForm({ ...reserveForm, endTime: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowReserveModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  Validasi &amp; Simpan Reservasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

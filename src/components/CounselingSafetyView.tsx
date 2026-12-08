import React, { useState } from 'react';
import { Lock, ShieldAlert, HeartPulse, AlertTriangle, CheckCircle2, UserCheck, Plus, RefreshCw, EyeOff } from 'lucide-react';
import { CounselingSafetyHeroEngraving } from './GoldEngravings.tsx';

interface CounselingSafetyViewProps {
  planModules:string[];
  token: string;
  schoolId: string;
  userRole: string;
  notify: (msg: string, type?: 'success' | 'error') => void;
  counselingCases: any[];
  behaviorRecords: any[];
  emergencyDrills: any[];
  bullyingReports: any[];
  inclusivePlans: any[];
  healthProfiles: any[];
  clinicVisits: any[];
  onRefresh: () => void;
}

export default function CounselingSafetyView({
  planModules, token,
  schoolId,
  userRole,
  notify,
  counselingCases,
  behaviorRecords,
  emergencyDrills,
  bullyingReports,
  inclusivePlans,
  healthProfiles,
  clinicVisits,
  onRefresh,
}: CounselingSafetyViewProps) {
  const availableSections=([{id:'bk',module:'M19'},{id:'bullying',module:'M36'},{id:'emergency',module:'M35'},{id:'inclusive',module:'M37'},{id:'uks',module:'M27'}] as const).filter(x=>planModules.includes(x.module));
  const [activeSection, setActiveSection] = useState<'bk' | 'bullying' | 'emergency' | 'inclusive' | 'uks'>(availableSections[0]?.id||'bk');
  const [showBullyingModal, setShowBullyingModal] = useState(false);
  const [newBullyingReport, setNewBullyingReport] = useState({
    incidentType: 'VERBAL',
    incidentDetails: '',
    severity: 'MEDIUM',
    isAnonymous: true,
  });

  const isTeacher = userRole === 'HOMEROOM_TEACHER' || userRole === 'TEACHER';
  const canTriageReports = ['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(userRole);

  const [submittingBullying, setSubmittingBullying] = useState(false);
  const [updatingReportId, setUpdatingReportId] = useState<string | null>(null);

  const handleUpdateReportStatus = async (reportId: string, status: 'INVESTIGATING' | 'RESOLVED') => {
    if (updatingReportId) return;
    setUpdatingReportId(reportId);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/wellbeing/reports/${encodeURIComponent(reportId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Status laporan TPPK diubah menjadi ${status}.`, 'success');
        onRefresh();
      } else {
        notify(json.error?.message || 'Gagal memperbarui status laporan', 'error');
      }
    } catch {
      notify('Koneksi ke server gagal', 'error');
    } finally {
      setUpdatingReportId(null);
    }
  };

  const handleReportBullying = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingBullying) return;
    setSubmittingBullying(true);
    try {
      const res = await fetch(`/api/v1/schools/${encodeURIComponent(schoolId)}/wellbeing/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newBullyingReport),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Laporan pengaduan berhasil dikirim dan tercatat di TPPK.', 'success');
        setShowBullyingModal(false);
        setNewBullyingReport({ incidentType: 'VERBAL', incidentDetails: '', severity: 'MEDIUM', isAnonymous: true });
        onRefresh();
      } else {
        notify(json.error?.message || 'Gagal mengirim laporan pengaduan', 'error');
      }
    } catch {
      notify('Gagal mengirim laporan', 'error');
    } finally {
      setSubmittingBullying(false);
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
                Bimbingan Konseling &amp; Keselamatan
              </h1>
            </div>
            <p className="text-xs sm:text-sm font-serif italic text-[#E5DFD5] pl-3.5">
              Kerahasiaan mutlak hak privasi anak (UU PDP 27/2022), pos pengaduan ramah anak &amp; UKS.
            </p>
            <div className="flex items-center gap-2 pt-2 pl-3.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-[#B48228]/20 text-[#DFBF73] border border-[#B48228]/40">
                Terenkripsi End-to-End
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-white/10 text-stone-200 border border-white/20">
                M19, M27, M35, M36, M37
              </span>
            </div>
          </div>

          <div className="hidden lg:flex w-36 h-16 shrink-0 items-center justify-center">
            <CounselingSafetyHeroEngraving className="w-full h-full max-h-32 object-contain" />
          </div>
        </div>
      </div>

      {/* 2. Section Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <h2 className="text-lg sm:text-xl font-serif font-bold text-[#19183F] dark:text-[#FBF8F1] tracking-tight shrink-0">
            Layanan Kesejahteraan Siswa
          </h2>
          <div className="h-[1px] bg-[#B48228]/40 flex-1 hidden sm:block" />
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowBullyingModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 border border-rose-200 dark:border-rose-800 rounded-xl transition-colors cursor-pointer shadow-xs"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
            <span>Lapor Perundungan (Anonim)</span>
          </button>
          <button
            onClick={onRefresh}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#19183F] dark:text-[#E2E1F0] bg-white dark:bg-[#15142E] hover:bg-stone-50 border border-[#EADBCE] dark:border-[#2D2B59] rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#B48228]" />
            <span>Sinkron</span>
          </button>
        </div>
      </div>

      {/* 3. Sub-navigation tabs with Gold Academic styling */}
      <div className="flex flex-wrap items-center gap-2.5 pb-1">
        <button
          hidden={!planModules.includes('M19')} onClick={() => setActiveSection('bk')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border ${
            activeSection === 'bk'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          Bimbingan Konseling (M19)
        </button>
        <button
          hidden={!planModules.includes('M36')} onClick={() => setActiveSection('bullying')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border ${
            activeSection === 'bullying'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          Pos Anti-Bullying (M36) ({bullyingReports.length})
        </button>
        <button
          hidden={!planModules.includes('M35')} onClick={() => setActiveSection('emergency')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border ${
            activeSection === 'emergency'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          Kesiapsiagaan Darurat (M35)
        </button>
        <button
          hidden={!planModules.includes('M37')} onClick={() => setActiveSection('inclusive')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border ${
            activeSection === 'inclusive'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          Pendidikan Inklusi / IEP (M37) ({inclusivePlans.length})
        </button>
        <button
          hidden={!planModules.includes('M27')} onClick={() => setActiveSection('uks')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border ${
            activeSection === 'uks'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          Klinik UKS &amp; Alergi (M27)
        </button>
      </div>

      {/* SECTION 1: BK & Counseling (Strict RBAC & Privacy) */}
      {activeSection === 'bk' && (
        <div className="space-y-4">
          {isTeacher ? (
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-6 text-center space-y-3">
              <Lock className="w-10 h-10 text-amber-700 mx-auto" />
              <h3 className="text-base font-bold text-amber-900">Akses Dossier Kasus BK Dibatasi Ketat</h3>
              <p className="text-xs text-amber-800 max-w-xl mx-auto leading-relaxed">
                Berdasarkan Undang-Undang Perlindungan Data Pribadi (UU PDP No. 27/2022) dan Kode Etik Bimbingan Konseling, catatan psikologis dan sesi konseling siswa terenkripsi dan <strong>hanya dapat diakses oleh Guru BK Bersertifikasi dan Kepala Sekolah</strong>.
              </p>
              <div className="text-[11px] font-mono text-amber-700 bg-amber-100/60 inline-block px-3 py-1 rounded border border-amber-300">
                Peran Anda saat ini: {userRole} (Akses ditolak demi perlindungan hak privasi anak)
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                      <Lock className="w-4 h-4 text-indigo-600" />
                      <span>Kasus Konseling Aktif (Terkunci &amp; Rahasia)</span>
                    </h3>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                    AKSES OTORISASI KHUSUS
                  </span>
                </div>
                <div className="p-6 space-y-4">
                  {counselingCases.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">Belum ada kasus konseling aktif.</p>
                  ) : counselingCases.map(c => (
                    <div key={c.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-sm">{c.caseTitle}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {c.status}
                        </span>
                      </div>
                      <div className="text-slate-500 text-[11px]">
                        Siswa Terkait: <strong className="text-slate-800">{c.studentName || c.studentId || 'Siswa'}</strong>
                      </div>
                      <div className="p-3 bg-white rounded-lg border border-slate-200 text-slate-700 italic">
                        "{c.confidentialNotes}"
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono">
                        Tingkat Kerahasiaan: {c.confidentialityLevel} · Dibuka: {new Date(c.openedAt).toLocaleDateString('id-ID')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Behavior Points */}
              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
                <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-emerald-600" />
                  <span>Catatan Karakter &amp; Prestasi Adab</span>
                </h3>
                <div className="space-y-3">
                  {behaviorRecords.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">Belum ada catatan karakter siswa.</p>
                  ) : behaviorRecords.map(b => (
                    <div key={b.id} className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs">
                      <div className="flex items-center justify-between font-semibold">
                        <span className="text-slate-900">{b.studentName || b.studentId || 'Siswa'}</span>
                        <span className="font-mono font-bold text-emerald-700">+{b.points} Poin</span>
                      </div>
                      <p className="mt-1 text-slate-600 text-[11px]">{b.description}</p>
                      <div className="mt-2 text-[10px] font-mono text-slate-400">{b.date}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: Anti-Bullying Reports */}
      {activeSection === 'bullying' && (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <span>Pos Pengaduan Ramah Anak &amp; Whistleblower</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Seluruh laporan ditangani oleh Tim Pencegahan dan Penanganan Kekerasan (TPPK).</p>
            </div>
          </div>
          <div className="p-6 divide-y divide-slate-100">
            {bullyingReports.length === 0 ? (
              <p className="text-xs text-slate-500 italic">Belum ada laporan perundungan yang masuk.</p>
            ) : bullyingReports.map(rep => (
              <div key={rep.id} className="py-4 first:pt-0 last:pb-0 text-xs space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 uppercase">Kategori: {rep.incidentType}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                      Tingkat Keparahan: {rep.severity}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                      rep.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      rep.status === 'INVESTIGATING' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                      'bg-indigo-50 text-indigo-700 border-indigo-200'
                    }`}>
                      Status: {rep.status}
                    </span>
                    {canTriageReports && rep.status === 'REPORTED' && (
                      <button
                        type="button"
                        disabled={updatingReportId === rep.id}
                        onClick={() => void handleUpdateReportStatus(rep.id, 'INVESTIGATING')}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-amber-600 hover:bg-amber-700 text-white rounded-lg disabled:opacity-50 cursor-pointer"
                      >
                        Investigasi
                      </button>
                    )}
                    {canTriageReports && rep.status !== 'RESOLVED' && (
                      <button
                        type="button"
                        disabled={updatingReportId === rep.id}
                        onClick={() => void handleUpdateReportStatus(rep.id, 'RESOLVED')}
                        className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg disabled:opacity-50 cursor-pointer"
                      >
                        Selesaikan
                      </button>
                    )}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-slate-700">
                  {rep.incidentDetails}
                </div>
                <div className="text-[11px] text-slate-400 font-mono flex items-center gap-2">
                  <span>Pelapor: {rep.isAnonymous ? 'Anonim (Dilindungi)' : rep.complainantName || 'Teridentifikasi'}</span>
                  <span>·</span>
                  <span>Dilaporkan: {new Date(rep.reportedAt).toLocaleString('id-ID')}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 3: Emergency Management */}
      {activeSection === 'emergency' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {emergencyDrills.map(drill => (
            <div key={drill.id} className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-600" />
                  <h3 className="text-sm font-bold text-slate-900">Simulasi Evakuasi: {drill.drillType}</h3>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  {drill.status}
                </span>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Titik Kumpul Utama (Muster Station):</span>
                  <span className="font-semibold text-slate-900">{drill.musterPoint}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Jumlah Siswa Terhitung Selamat:</span>
                  <span className="font-mono font-bold text-emerald-700">
                    {drill.totalAccounted} / {drill.totalPresent} Jiwa ({drill.totalPresent > 0 ? Math.min(100, Math.round((drill.totalAccounted / drill.totalPresent) * 100)) : 0}%)
                  </span>
                </div>
              </div>

              {/* Headcount Progress Bar */}
              {(() => {
                const pct = drill.totalPresent > 0 ? Math.min(100, Math.round((drill.totalAccounted / drill.totalPresent) * 100)) : 0;
                return (
                  <div>
                    <div className="flex justify-between text-xs mb-1 font-semibold text-slate-700">
                      <span>Tally Headcount Lapangan</span>
                      <span className="font-mono text-emerald-700">{pct}% Terverifikasi</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                      <div className="bg-emerald-600 h-2.5 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })()}

              <p className="text-[11px] text-slate-500">
                Didukung roster offline-first untuk memastikan absensi fisik dapat dicocokkan seketika tanpa koneksi internet saat darurat.
              </p>
            </div>
          ))}
        </div>
      )}

      {/* SECTION 4: Inclusive IEP Plans */}
      {activeSection === 'inclusive' && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Program Pembelajaran Individual (IEP - Inklusi)</h3>
              <p className="text-xs text-slate-500 mt-0.5">Akomodasi kurikulum dan sarana untuk peserta didik berkebutuhan khusus.</p>
            </div>
          </div>

          <div className="space-y-4">
            {inclusivePlans.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">Belum ada rencana IEP inklusi yang terdaftar.</p>
            ) : inclusivePlans.map(iep => (
              <div key={iep.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-3">
                <div className="flex items-center justify-between font-bold text-slate-900">
                  <span>Siswa: {iep.studentName || iep.studentId}</span>
                  <span className="text-[10px] font-mono text-slate-500">Tinjau Ulang: {iep.reviewDate}</span>
                </div>
                <div className="text-slate-700">
                  <strong className="text-slate-900">Diagnosa &amp; Kebutuhan:</strong> {iep.diagnosis}
                </div>
                <div className="space-y-1">
                  <strong className="text-slate-900">Akomodasi Pembelajaran Terdaftar:</strong>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-600">
                    {iep.accommodations.map((acc: string, idx: number) => (
                      <li key={idx}>{acc}</li>
                    ))}
                  </ul>
                </div>
                <div className="p-2.5 bg-white rounded-lg border border-slate-200 text-slate-700">
                  <strong className="text-indigo-700">Target Belajar:</strong> {iep.learningGoals}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 5: UKS & Health */}
      {activeSection === 'uks' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-rose-600" />
              <span>Profil Medis &amp; Peringatan Alergi Siswa (M27)</span>
            </h3>
            {healthProfiles.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">Belum ada profil medis siswa yang tercatat.</p>
            ) : healthProfiles.map(h => (
              <div key={h.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between font-bold text-slate-900">
                  <span>{h.studentName || h.studentId}</span>
                  <span className="font-mono text-rose-700">Golongan Darah: {h.bloodType}</span>
                </div>
                <div className="text-slate-700">
                  <span className="text-rose-700 font-semibold">Daftar Alergi Makanan/Obat:</span>{' '}
                  {h.allergies.join(', ')}
                </div>
                <div className="pt-2 border-t border-slate-200 text-[11px] text-slate-500">
                  Kontak Darurat: <strong className="text-slate-800">{h.emergencyContact}</strong> ({h.emergencyPhone})
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Kunjungan Klinik UKS Terakhir</h3>
            {clinicVisits.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">Belum ada catatan kunjungan klinik UKS.</p>
            ) : clinicVisits.map(v => (
              <div key={v.id} className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between font-semibold text-slate-900">
                  <span>{v.studentName || v.studentId}</span>
                  <span className="text-[10px] text-slate-400 font-mono">{new Date(v.visitedAt).toLocaleDateString('id-ID')}</span>
                </div>
                <div className="text-slate-600">Keluhan: <strong>{v.complaint}</strong></div>
                <div className="text-slate-600">Tindakan UKS: {v.treatment}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal: Laporkan Perundungan */}
      {showBullyingModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-rose-600" />
                <span>Pos Pengaduan Ramah Anak</span>
              </h2>
              <button type="button" onClick={() => setShowBullyingModal(false)} className="text-slate-400 hover:text-slate-600 text-xs">
                Tutup
              </button>
            </div>
            <form onSubmit={handleReportBullying} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bentuk Perundungan</label>
                  <select
                    value={newBullyingReport.incidentType}
                    onChange={e => setNewBullyingReport({ ...newBullyingReport, incidentType: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                  >
                    <option value="VERBAL">Verbal (Ejekan, Penghinaan)</option>
                    <option value="PHYSICAL">Fisik (Pemukulan, Dorongan)</option>
                    <option value="CYBER">Siber (Media Sosial, WA)</option>
                    <option value="SOCIAL">Sosial (Pengucilan, Diskriminasi)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tingkat Keparahan</label>
                  <select
                    value={newBullyingReport.severity}
                    onChange={e => setNewBullyingReport({ ...newBullyingReport, severity: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                  >
                    <option value="LOW">Rendah</option>
                    <option value="MEDIUM">Sedang</option>
                    <option value="HIGH">Tinggi</option>
                    <option value="CRITICAL">Kritis / Mendesak</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Rincian Peristiwa &amp; Lokasi *</label>
                <textarea
                  required
                  minLength={5}
                  rows={4}
                  value={newBullyingReport.incidentDetails}
                  onChange={e => setNewBullyingReport({ ...newBullyingReport, incidentDetails: e.target.value })}
                  placeholder="Ceritakan kejadian secara objektif untuk ditindaklanjuti TPPK..."
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 p-3 bg-emerald-50 rounded-lg border border-emerald-200 text-[11px] text-emerald-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newBullyingReport.isAnonymous}
                  onChange={e => setNewBullyingReport({ ...newBullyingReport, isAnonymous: e.target.checked })}
                  className="rounded border-emerald-400 text-emerald-700"
                />
                <EyeOff className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Kirim secara anonim (identitas pelapor disembunyikan dari daftar laporan).</span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  disabled={submittingBullying}
                  onClick={() => setShowBullyingModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submittingBullying}
                  className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 rounded-lg shadow-xs"
                >
                  {submittingBullying ? 'Mengirim…' : 'Kirim Pengaduan Terlindungi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

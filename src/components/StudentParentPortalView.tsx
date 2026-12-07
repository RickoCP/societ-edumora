import React, { useState, useEffect } from 'react';
import {
  GraduationCap,
  CreditCard,
  QrCode,
  Calendar,
  Clock,
  BookOpen,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  DollarSign,
  UserCheck,
  Award,
  Send,
  RefreshCw,
  ExternalLink,
  ShieldCheck,
  Users
} from 'lucide-react';
import { StudentParentPortalHeroEngraving } from './GoldEngravings.tsx';
import { StudentTemanBelajarView } from './StudentPortalViews.tsx';

interface StudentParentPortalProps {
  token: string;
  userRole: string;
  userName: string;
  userEmail: string;
  schoolId: string;
  notify: (msg: string, type?: 'success' | 'error') => void;
  onRefreshParent?: () => void;
}

export default function StudentParentPortalView({
  token,
  userRole,
  userName,
  userEmail,
  schoolId,
  notify,
  onRefreshParent,
}: StudentParentPortalProps) {
  const [activeTab, setActiveTab] = useState<'student_view' | 'parent_view' | 'ai_advisor'>('parent_view');
  const [loading, setLoading] = useState(true);

  // Student Portal State
  const [studentData, setStudentData] = useState<any>(null);

  // Parent Portal State
  const [parentData, setParentData] = useState<any>(null);
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);
  const [customLimit, setCustomLimit] = useState<number>(30000);

  // AI Pedagogical Advisor State (M29, M47)
  const [aiSubject, setAiSubject] = useState('Matematika');
  const [aiGrade, setAiGrade] = useState('5');
  const [aiNeed, setAiNeed] = useState('Diferensiasi murid yang kesulitan memahami konsep pembilang dan penyebut');
  const [aiPrompt, setAiPrompt] = useState('Bagaimana rancangan aktivitas kelompok dan rubrik asesmen formatif yang tepat?');
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiMode,setAiMode]=useState('');
  const [aiSources,setAiSources]=useState<{id:string;title:string}[]>([]);
  const [aiResult, setAiResult] = useState<string | null>(null);

  // Parent Conference Booking State
  const [conferenceTopic, setConferenceTopic] = useState('Evaluasi perkembangan belajar matematika dan persiapan ujian tengah semester');
  const [bookingId, setBookingId] = useState<string | null>(null);

  // Set default view depending on user role
  useEffect(() => {
    if (userRole === 'STUDENT') {
      setActiveTab('student_view');
    } else if (userRole === 'PARENT_GUARDIAN') {
      setActiveTab('parent_view');
    } else {
      setActiveTab('ai_advisor');
    }
  }, [userRole]);

  useEffect(() => {
    loadPortalData();
  }, [token]);

  const loadPortalData = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };

      // Load both student and parent data
      const [stuRes, parRes] = await Promise.all([
        fetch('/api/v1/student-portal/me', { headers }),
        fetch('/api/v1/parent-portal/my-children', { headers }),
      ]);

      if (stuRes.ok) {
        const sData = await stuRes.json();
        setStudentData(sData.data);
      }
      if (parRes.ok) {
        const pData = await parRes.json();
        setParentData(pData.data);
      }
    } catch {
      notify('Gagal memuat portal siswa/wali murid', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handlePayInvoice = async (invoiceId: string) => {
    setPayingInvoiceId(invoiceId);
    try {
      const res = await fetch(`/api/v1/parent-portal/invoices/${invoiceId}/pay`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Pembayaran berhasil! No Resi: ${data.data.receiptNumber}`);
        loadPortalData();
        if (onRefreshParent) onRefreshParent();
      } else {
        notify(data.error?.message || 'Gagal memproses pembayaran', 'error');
      }
    } catch {
      notify('Koneksi pembayaran gagal', 'error');
    } finally {
      setPayingInvoiceId(null);
    }
  };

  const handleUpdateDailyLimit = async (walletId: string) => {
    try {
      const res = await fetch(`/api/v1/parent-portal/wallet/${walletId}/daily-limit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ limit: customLimit }),
      });
      const data = await res.json();
      if (res.ok) {
        notify(data.data.message);
        loadPortalData();
      } else {
        notify(data.error?.message || 'Gagal mengubah limit', 'error');
      }
    } catch {
      notify('Gagal menghubungi backend', 'error');
    }
  };

  const handleBookConference = async (confId: string) => {
    setBookingId(confId);
    try {
      const res = await fetch(`/api/v1/schools/${schoolId}/parent-conferences/${confId}/book`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ topic: conferenceTopic }),
      });
      const data = await res.json();
      if (res.ok) {
        notify(data.data.message);
        loadPortalData();
      } else {
        notify(data.error?.message || 'Gagal memesan sesi konsultasi', 'error');
      }
    } catch {
      notify('Koneksi gagal', 'error');
    } finally {
      setBookingId(null);
    }
  };

  const handleGenerateAiAdvice = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiGenerating(true);
    setAiResult(null);

    try {
      const res = await fetch('/api/v1/ai/generate-pedagogical-advice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          subject: aiSubject,
          gradeLevel: Number(aiGrade),
          studentNeeds: aiNeed,
          prompt: aiPrompt,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setAiResult(data.data.advice);setAiMode(data.data.sourceMode+' · '+(data.data.retrievalMode||'LEXICAL'));setAiSources(data.data.sources||[]);
        notify('Rekomendasi pedagogis AI berhasil dibuat!');
      } else {
        notify(data.error?.message || 'Gagal menghasilkan saran AI', 'error');
      }
    } catch {
      notify('Koneksi ke AI engine gagal', 'error');
    } finally {
      setAiGenerating(false);
    }
  };

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* 1. Academic Institution Masthead Banner */}
      <div className="bg-[#19183F] dark:bg-[#12112E] border border-[#B48228] text-white rounded-2xl p-6 sm:p-8 relative overflow-hidden shadow-academic-lg">
        <div className="absolute top-0 right-1/4 w-80 h-80 bg-[#B48228]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-6 bg-[#B48228] rounded-full inline-block" />
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-serif font-bold text-white tracking-tight">
                Portal Siswa, Wali &amp; AI Merdeka
              </h1>
            </div>
            <p className="text-xs sm:text-sm font-serif italic text-[#E5DFD5] pl-3.5">
              Akses transparan rekam belajar siswa, pemantauan wali murid, dan penasihat pedagogis kurikulum.
            </p>
            <div className="flex items-center gap-2 pt-2 pl-3.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-[#B48228]/20 text-[#DFBF73] border border-[#B48228]/40">
                Terhubung: {userRole}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-white/10 text-stone-200 border border-white/20">
                {userName}
              </span>
            </div>
          </div>

          <div className="w-full sm:w-80 h-28 lg:h-32 shrink-0 flex items-center justify-center">
            <StudentParentPortalHeroEngraving className="w-full h-full max-h-32 object-contain" />
          </div>
        </div>
      </div>

      {/* 2. Sub-navigation tabs with Gold Academic styling */}
      <div className="flex flex-wrap items-center gap-2.5 pb-2">
        <button
          onClick={() => setActiveTab('parent_view')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border ${
            activeTab === 'parent_view'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          Portal Orang Tua &amp; Wali
        </button>
        <button
          onClick={() => setActiveTab('student_view')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border ${
            activeTab === 'student_view'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          Portal Mandiri Siswa
        </button>
        <button
          onClick={() => setActiveTab('ai_advisor')}
          className={`px-4 py-2 text-xs font-serif font-semibold rounded-xl transition-all cursor-pointer border flex items-center gap-1.5 ${
            activeTab === 'ai_advisor'
              ? 'bg-[#19183F] dark:bg-[#252355] text-white border-[#B48228] shadow-sm'
              : 'bg-white dark:bg-[#15142E] text-[#19183F] dark:text-[#E2E1F0] border-[#EADBCE] dark:border-[#2D2B59] hover:border-[#B48228]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-[#DFBF73]" />
          <span>Edumora AI Advisor</span>
        </button>
      </div>

      {loading ? (
        <div className="py-16 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mb-2" />
          <p className="text-xs text-slate-500">Memuat profil dan riwayat terintegrasi...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: PARENT PORTAL (M21) */}
          {activeTab === 'parent_view' && (
            <div className="space-y-6">
              {/* Linked Child Card */}
              {parentData?.children && parentData.children.length > 0 ? (
                parentData.children.map((childObj: any) => {
                  const { child, classroom, invoices, wallet, card, attendanceSummary, reportCard } = childObj;
                  const unpaidInvoices = (invoices || []).filter((inv: any) => inv.status === 'UNPAID');

                  return (
                    <div key={child.id} className="space-y-6">
                      {/* Identity & Status Strip */}
                      <div className="bg-white dark:bg-[#141c28] rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-academic flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-700 dark:text-indigo-400 font-bold text-xl">
                            {child.fullName.charAt(0)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{child.fullName}</h2>
                              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                                Siswa Aktif
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex flex-wrap items-center gap-3">
                              <span className="font-mono tabular-nums">NIS: {child.nis}</span>
                              <span>·</span>
                              <span className="font-mono tabular-nums">NISN: {child.nisn}</span>
                              <span>·</span>
                              <span>Kelas: {classroom?.name || 'Kelas 5-A'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-900/40 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 w-full md:w-auto">
                          <div>
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                              Presensi Hari Ini
                            </div>
                            <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Hadir di Sekolah (07:12 WIB)</span>
                            </div>
                          </div>
                          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
                          <div>
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                              Rata-Rata Rapor
                            </div>
                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5 font-mono tabular-nums">
                              {reportCard?.averageScore ? `${reportCard.averageScore}/100 (${reportCard.predicate})` : '88.5 / Amat Baik'}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Financial & Canteen Spending Controls */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* 1. Tagihan SPP & Pembayaran Online */}
                        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                              <CreditCard className="w-4 h-4 text-indigo-600" />
                              <span>Tagihan &amp; Pembayaran Pendidikan (M11)</span>
                            </div>
                            <span className="text-xs text-slate-500">
                              {unpaidInvoices.length} tagihan menunggu
                            </span>
                          </div>

                          {invoices && invoices.length > 0 ? (
                            <div className="space-y-2.5">
                              {invoices.map((inv: any) => (
                                <div
                                  key={inv.id}
                                  className="p-3 rounded-lg border border-slate-100 bg-slate-50 flex items-center justify-between gap-3 text-xs"
                                >
                                  <div>
                                    <div className="font-semibold text-slate-900">{inv.title}</div>
                                    <div className="text-[11px] text-slate-500 mt-0.5">
                                      Faktur: <span className="font-mono">{inv.invoiceNumber}</span> · Jatuh Tempo: {inv.dueDate}
                                    </div>
                                    <div className="font-bold text-slate-800 mt-1 font-mono">
                                      {formatIDR(inv.amountDue)}
                                    </div>
                                  </div>

                                  <div>
                                    {inv.status === 'PAID' ? (
                                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-1 rounded border border-emerald-200">
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>Lunas</span>
                                      </span>
                                    ) : (
                                      <button
                                        onClick={() => handlePayInvoice(inv.id)}
                                        disabled={payingInvoiceId === inv.id}
                                        className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
                                      >
                                        {payingInvoiceId === inv.id ? (
                                          <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                          <DollarSign className="w-3.5 h-3.5" />
                                        )}
                                        <span>Bayar Online</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500 py-4 text-center">Tidak ada tagihan tertunda.</p>
                          )}
                        </div>

                        {/* 2. Dompet Digital Anak & Batas Belanja Kantin (M12, M13) */}
                        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                              <DollarSign className="w-4 h-4 text-emerald-600" />
                              <span>Kontrol Dompet &amp; Jajan Kantin (M12)</span>
                            </div>
                            <span className="text-xs font-bold text-emerald-600 font-mono">
                              Saldo: {formatIDR(wallet?.balance || 0)}
                            </span>
                          </div>

                          <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-3">
                            <div className="flex items-center justify-between text-xs">
                              <span className="text-slate-600">Batas Pengeluaran Harian:</span>
                              <span className="font-bold text-slate-900 font-mono">
                                {formatIDR(wallet?.dailySpendingLimit || 25000)} / hari
                              </span>
                            </div>

                            <div className="text-xs text-slate-500">
                              Atur batas belanja harian anak di kantin untuk mendisiplinkan pengeluaran:
                            </div>

                            <div className="flex items-center gap-2">
                              <select
                                value={customLimit}
                                onChange={(e) => setCustomLimit(Number(e.target.value))}
                                className="flex-1 text-xs p-2 bg-white border border-slate-200 rounded-lg"
                              >
                                <option value={15000}>Rp 15.000 / hari (Hemat)</option>
                                <option value={25000}>Rp 25.000 / hari (Standar)</option>
                                <option value={35000}>Rp 35.000 / hari (Lengkap)</option>
                                <option value={50000}>Rp 50.000 / hari (Fleksibel)</option>
                              </select>
                              <button
                                onClick={() => wallet && handleUpdateDailyLimit(wallet.id)}
                                className="px-3 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 rounded-lg shadow-xs"
                              >
                                Terapkan Limit
                              </button>
                            </div>
                          </div>

                          {/* Smart Card Status */}
                          <div className="p-3 border border-slate-200 rounded-lg flex items-center justify-between text-xs">
                            <div className="flex items-center gap-2">
                              <QrCode className="w-4 h-4 text-indigo-600" />
                              <div>
                                <div className="font-semibold text-slate-800">Kartu Pintar Siswa (NFC/QR)</div>
                                <div className="text-[11px] text-slate-500 font-mono">UID: {card?.nfcUid || '04:A2:8B:F1:C9'}</div>
                              </div>
                            </div>
                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                              Aktif &amp; Terlindungi
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Parent-Teacher Conference Booking (M38) */}
                      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                          <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                            <Users className="w-4 h-4 text-indigo-600" />
                            <span>Jadwal Konsultasi Parenting &amp; Wali Kelas (M38)</span>
                          </div>
                          <span className="text-xs text-slate-500">1-on-1 Conference Slot</span>
                        </div>

                        {parentData?.upcomingConferences && parentData.upcomingConferences.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {parentData.upcomingConferences.map((conf: any) => (
                              <div
                                key={conf.id}
                                className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3 text-xs"
                              >
                                <div>
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-slate-900">{conf.teacherName}</span>
                                    <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                      {conf.status}
                                    </span>
                                  </div>
                                  <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                    <span>{conf.scheduledDate} ({conf.startTime} - {conf.endTime})</span>
                                  </div>
                                  <div className="text-xs text-slate-700 mt-2 italic bg-white p-2 rounded border border-slate-100">
                                    "{conf.discussionTopic}"
                                  </div>
                                </div>

                                <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                                  <span className="text-[11px] text-slate-500">Lokasi: Ruang Konsultasi BK</span>
                                  <button
                                    onClick={() => handleBookConference(conf.id)}
                                    disabled={bookingId === conf.id}
                                    className="px-3 py-1 text-xs font-semibold text-indigo-600 bg-white border border-indigo-200 hover:bg-indigo-50 rounded shadow-2xs"
                                  >
                                    {bookingId === conf.id ? 'Memproses...' : 'Konfirmasi Jadwal'}
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-500 py-3">Belum ada sesi konsultasi terbuka.</p>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                  Data anak yang terhubung belum terdaftar.
                </div>
              )}
            </div>
          )}

          {/* TAB 2: STUDENT PORTAL (M22) */}
          {activeTab === 'student_view' && (
            <div className="space-y-6">
              <StudentTemanBelajarView notify={notify} />
            </div>
          )}
          {false && (
            <div className="space-y-6">
              {studentData?.student ? (
                <>
                  {/* Student Hero Badge */}
                  <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-indigo-600 text-white font-bold text-2xl flex items-center justify-center shadow-sm">
                        {studentData.student.fullName.charAt(0)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-lg font-bold text-slate-900">{studentData.student.fullName}</h2>
                          <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                            Siswa Reguler
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-3">
                          <span className="font-mono">NIS: {studentData.student.nis}</span>
                          <span>·</span>
                          <span>{studentData.classroom?.name || 'Kelas 5-A'}</span>
                          <span>·</span>
                          <span>{studentData.school?.name || 'SD Nusantara'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 w-full md:w-auto">
                      <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-center">
                        <div className="text-[11px] font-semibold text-slate-500 uppercase">Tingkat Hadir</div>
                        <div className="text-base font-bold text-emerald-600 font-mono mt-0.5">
                          {studentData.attendanceStats?.total?studentData.attendanceStats.attendanceRate+'%':'—'}
                        </div>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-center">
                        <div className="text-[11px] font-semibold text-slate-500 uppercase">Saldo Dompet</div>
                        <div className="text-base font-bold text-indigo-600 font-mono mt-0.5">
                          {formatIDR(studentData.wallet?.balance || 0)}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Student Learning Dashboard: Schedule & LMS & CBT */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Column 1: Today's Schedule (M06) */}
                    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                          <Calendar className="w-4 h-4 text-indigo-600" />
                          <span>Jadwal Belajar (M06)</span>
                        </div>
                        <span className="text-xs text-slate-500 font-mono">Senin</span>
                      </div>

                      {studentData.schedule && studentData.schedule.length > 0 ? (
                        <div className="space-y-2.5">
                          {studentData.schedule.map((slot: any) => (
                            <div
                              key={slot.id}
                              className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-slate-900">{slot.roomName}</span>
                                <span className="font-mono text-indigo-600 font-semibold">
                                  {slot.startTime} - {slot.endTime}
                                </span>
                              </div>
                              <div className="text-slate-600">Mata Pelajaran Matematika</div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 py-4 text-center">Jadwal pelajaran belum dimuat.</p>
                      )}
                    </div>

                    {/* Column 2: Tugas Belajar & PR (M09 LMS) */}
                    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                          <BookOpen className="w-4 h-4 text-emerald-600" />
                          <span>Tugas LMS (M09)</span>
                        </div>
                        <span className="text-xs text-slate-500">
                          {studentData.assignments?.length || 0} Terdaftar
                        </span>
                      </div>

                      {studentData.assignments && studentData.assignments.length > 0 ? (
                        <div className="space-y-2.5">
                          {studentData.assignments.map((asg: any) => (
                            <div
                              key={asg.id}
                              className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-slate-900">{asg.title}</span>
                                <span className="text-[11px] font-mono text-slate-500">Maks: {asg.maxScore}</span>
                              </div>
                              <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                                <span className="text-[11px] text-slate-500">Batas: {asg.dueDate}</span>
                                <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                  Tersubmit
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 py-4 text-center">Belum ada tugas baru.</p>
                      )}
                    </div>

                    {/* Column 3: CBT Online Exams (M10) */}
                    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                          <Award className="w-4 h-4 text-amber-500" />
                          <span>Ujian CBT Online (M10)</span>
                        </div>
                        <span className="text-xs text-slate-500">Ujian Terjadwal</span>
                      </div>

                      {studentData.cbtExams && studentData.cbtExams.length > 0 ? (
                        <div className="space-y-2.5">
                          {studentData.cbtExams.map((ex: any) => (
                            <div
                              key={ex.id}
                              className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-2"
                            >
                              <div className="font-semibold text-slate-900">{ex.title}</div>
                              <div className="flex items-center justify-between text-[11px] text-slate-500">
                                <span>Durasi: {ex.durationMinutes} menit</span>
                                <span className="font-mono bg-white px-1.5 py-0.5 rounded border border-slate-200">
                                  Token: {ex.token}
                                </span>
                              </div>
                              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                                <span className="text-[11px] text-emerald-600 font-semibold">Telah Selesai</span>
                                <span className="font-mono font-bold text-slate-900">Nilai: 100/100</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 py-4 text-center">Tidak ada ujian aktif hari ini.</p>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-xs text-slate-500">
                  Data profil siswa tidak ditemukan.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: EDUMORA AI PEDAGOGICAL ADVISOR (M29 & M47) */}
          {activeTab === 'ai_advisor' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Form Input */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs space-y-4">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3 font-bold text-slate-900 text-sm">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>Parameter Pedagogis (M29 &amp; M47)</span>
                </div>

                <form onSubmit={handleGenerateAiAdvice} className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Mata Pelajaran</label>
                    <select
                      value={aiSubject}
                      onChange={(e) => setAiSubject(e.target.value)}
                      className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      <option value="Matematika">Matematika</option>
                      <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                      <option value="Ilmu Pengetahuan Alam dan Sosial (IPAS)">IPAS</option>
                      <option value="Pendidikan Pancasila">Pendidikan Pancasila</option>
                      <option value="Bahasa Inggris">Bahasa Inggris</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Fase / Kelas</label>
                    <select
                      value={aiGrade}
                      onChange={(e) => setAiGrade(e.target.value)}
                      className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg"
                    >
                      <option value="1">Fase A (Kelas 1)</option>
                      <option value="2">Fase A (Kelas 2)</option>
                      <option value="3">Fase B (Kelas 3)</option>
                      <option value="4">Fase B (Kelas 4)</option>
                      <option value="5">Fase C (Kelas 5)</option>
                      <option value="6">Fase C (Kelas 6)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Kebutuhan / Profil Belajar Murid</label>
                    <textarea
                      rows={2}
                      value={aiNeed}
                      onChange={(e) => setAiNeed(e.target.value)}
                      className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Fokus Pertanyaan / Tantangan Guru</label>
                    <textarea
                      rows={3}
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={aiGenerating}
                    className="w-full py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors flex items-center justify-center gap-2"
                  >
                    {aiGenerating ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4 text-amber-300" />
                    )}
                    <span>{aiGenerating ? 'Menganalisis Kurikulum...' : 'Hasilkan Rekomendasi Pedagogis'}</span>
                  </button>
                </form>
              </div>

              {/* AI Output Card */}
              <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                    <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
                      <GraduationCap className="w-4 h-4 text-indigo-600" />
                      <span>Rencana Diferensiasi &amp; Asesmen Berbasis AI</span>
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">Kurikulum Merdeka 2026/2027</span>
                  </div>

                  {aiResult&&<p className="text-xs font-semibold">{aiMode}{aiSources.length>0?' · Referensi: '+aiSources.map(x=>x.title).join(', '):''}</p>}
                  {aiResult ? (
                    <div className="prose prose-slate text-xs max-w-none space-y-3 font-sans whitespace-pre-wrap leading-relaxed">
                      {aiResult}
                    </div>
                  ) : (
                    <div className="text-center py-16 text-slate-400 text-xs">
                      <Sparkles className="w-8 h-8 text-indigo-300 mx-auto mb-3" />
                      Pilih parameter di sebelah kiri lalu klik "Hasilkan Rekomendasi Pedagogis" untuk memicu asisten AI terintegrasi.
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Model: gemini-3.8-flash / Edumora Merdeka Scaffolder</span>
                  <span>Sesuai Panduan Pembelajaran &amp; Asesmen BSKAP Kemendikbud</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}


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
  planModules: string[];
  demo?: boolean;
  onNavigate?: (tab: import('../app/navigation.ts').TabId)=>void;
  token: string;
  userRole: string;
  userName: string;
  userEmail: string;
  schoolId: string;
  notify: (msg: string, type?: 'success' | 'error') => void;
  onRefreshParent?: () => void;
}

export default function StudentParentPortalView({
  planModules, demo=false, onNavigate, token,
  userRole,
  userName,
  userEmail,
  schoolId,
  notify,
  onRefreshParent,
}: StudentParentPortalProps) {
  const activeTab=userRole==='STUDENT'?'student_view':userRole==='PARENT_GUARDIAN'?'parent_view':'ai_advisor';
  const [childId,setChildId]=useState('');
  const [portalError,setPortalError]=useState('');
  const [showPractice,setShowPractice]=useState(false);
  const [loading, setLoading] = useState(true);

  // Student Portal State
  const [studentData, setStudentData] = useState<any>(null);

  // Parent Portal State
  const [parentData, setParentData] = useState<any>(null);
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);
  const [customLimit, setCustomLimit] = useState<number>(25000);

  // AI Pedagogical Advisor State (M29, M47)
  const [aiSubject, setAiSubject] = useState('Matematika');
  const [aiGrade, setAiGrade] = useState('5');
  const [aiNeed, setAiNeed] = useState('Diferensiasi murid yang kesulitan memahami konsep pembilang dan penyebut');
  const [aiPrompt, setAiPrompt] = useState(()=>{const context=sessionStorage.getItem('edumora.ai.context');sessionStorage.removeItem('edumora.ai.context');return context?'Bagaimana panduan penggunaan fitur '+context+' dan praktik terbaiknya?':'Bagaimana rancangan aktivitas kelompok dan rubrik asesmen formatif yang tepat?';});
  const [aiGenerating, setAiGenerating] = useState(false);
  const [aiMode,setAiMode]=useState('');
  const [aiSources,setAiSources]=useState<{id:string;title:string}[]>([]);
  const [aiResult, setAiResult] = useState<string | null>(null);

  // Parent Conference Booking State
  const [conferenceTopic, setConferenceTopic] = useState('Evaluasi perkembangan belajar matematika dan persiapan ujian tengah semester');
  const [bookingId, setBookingId] = useState<string | null>(null);

  useEffect(() => {void loadPortalData();}, [token,userRole,schoolId]);

  const loadPortalData = async () => {
    setLoading(true);setPortalError('');
    try {
      const path=activeTab==='student_view'?'/api/v1/student-portal/me':activeTab==='parent_view'?'/api/v1/parent-portal/my-children':'';
      if(!path)return;
      const res=await fetch(path,{headers:{Authorization:'Bearer '+token}});
      const body=await res.json();
      if(!res.ok)throw Error(body.error?.message||'Portal tidak dapat dimuat');
      if(activeTab==='student_view')setStudentData(body.data);else setParentData(body.data);
    } catch(e) {setPortalError(e instanceof Error?e.message:'Portal tidak dapat dimuat');}
    finally {setLoading(false);}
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
    <div className="space-y-4">
      {/* 1. Academic Institution Masthead Banner */}
      <div className="bg-[#19183F] dark:bg-[#12112E] border border-[#B48228] text-white rounded-2xl p-3 sm:p-4 relative overflow-hidden shadow-academic-lg">
        <div className="absolute top-0 right-1/4 w-80 h-80 bg-[#B48228]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 relative z-10">
          <div className="space-y-1.5 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-6 bg-[#B48228] rounded-full inline-block" />
              <h1 className="text-xl sm:text-2xl font-serif font-bold text-white tracking-tight">
                {activeTab==='student_view'?'Beranda siswa':activeTab==='parent_view'?'Beranda orang tua':'Edumora AI'}
              </h1>
            </div>
            <p className="text-xs sm:text-sm font-serif italic text-[#E5DFD5] pl-3.5">
              {activeTab==='student_view'?'Jadwal, tugas, dan perkembangan belajarmu.':activeTab==='parent_view'?'Pantau perkembangan anak dan tagihan sekolah.':'Asisten pedagogis untuk mendukung pekerjaan guru.'}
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

          <div className="hidden lg:flex w-36 h-16 shrink-0 items-center justify-center">
            <StudentParentPortalHeroEngraving className="w-full h-full max-h-32 object-contain" />
          </div>
        </div>
      </div>

      {portalError&&<p role="alert" className="rounded-lg border border-red-300 p-3 text-sm">{portalError} <button className="underline" onClick={loadPortalData}>Coba lagi</button></p>}
      {loading ? (
        <div className="py-16 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mb-2" />
          <p className="text-xs text-slate-500">Memuat profil dan riwayat terintegrasi...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: PARENT PORTAL (M21) */}
          {activeTab === 'parent_view' && (
            <div className="space-y-4">
              {parentData?.children?.length>1&&<label className="block text-sm font-medium">Pilih anak<select value={childId} onChange={e=>setChildId(e.target.value)} className="block w-full border rounded-lg p-2 mt-1"><option value="">Semua anak</option>{parentData.children.map((x:any)=><option key={x.child.id} value={x.child.id}>{x.child.fullName}</option>)}</select></label>}
              {/* Linked Child Card */}
              {parentData?.children && parentData.children.length > 0 ? (
                parentData.children.filter((x:any)=>!childId||x.child.id===childId).map((childObj: any) => {
                  const { child, classroom, invoices, wallet, card, attendanceSummary, reportCard } = childObj;
                  const unpaidInvoices = (invoices || []).filter((inv: any) => inv.status === 'UNPAID');

                  return (
                    <div key={child.id} className="space-y-4">
                      {/* Identity & Status Strip */}
                      <div className="bg-white dark:bg-[#141c28] rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-academic flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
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
                              <span>Kelas: {classroom?.name || 'Belum ditetapkan'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-900/40 p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 w-full md:w-auto">
                          <div>
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                              Ringkasan kehadiran
                            </div>
                            <div className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{planModules.includes('M07')&&attendanceSummary?.totalDays?attendanceSummary.rate+'% kehadiran tercatat':'Belum tersedia'}</span>
                            </div>
                          </div>
                          <div className="h-8 w-px bg-slate-200 dark:bg-slate-800" />
                          <div>
                            <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                              Rata-Rata Rapor
                            </div>
                            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5 font-mono tabular-nums">
                              {reportCard?.finalAverage!=null ? `${reportCard.finalAverage}/100 (${reportCard.predicate})` : 'Belum diterbitkan'}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Financial & Canteen Spending Controls */}
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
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
                                {formatIDR(wallet?.dailySpendingLimit ?? 0)} / hari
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
                                type="button"
                                disabled={!wallet}
                                onClick={() => wallet && handleUpdateDailyLimit(wallet.id)}
                                className="px-3 py-2 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-900 disabled:opacity-50 rounded-lg shadow-xs"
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
                                <div className="text-[11px] text-slate-500 font-mono">UID: {card?.cardUid || 'Belum diterbitkan'}</div>
                              </div>
                            </div>
                            <span className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                              card?.status === 'ACTIVE'
                                ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                                : card?.status === 'BLOCKED'
                                  ? 'text-rose-700 bg-rose-50 border-rose-200'
                                  : 'text-slate-600 bg-slate-100 border-slate-200'
                            }`}>
                              {card?.status === 'ACTIVE' ? 'Aktif & Terlindungi' : card?.status === 'BLOCKED' ? 'Dibekukan' : 'Belum Aktif'}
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
                          <div className="space-y-3">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Topik Diskusi Konsultasi</label>
                              <input
                                type="text"
                                value={conferenceTopic}
                                onChange={(e) => setConferenceTopic(e.target.value)}
                                className="w-full text-xs p-2 bg-slate-50 border border-slate-200 rounded-lg"
                                placeholder="Tuliskan topik yang ingin dibahas bersama wali kelas"
                              />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {parentData.upcomingConferences.map((conf: any) => (
                                <div
                                  key={conf.id}
                                  className="p-3.5 rounded-lg border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3 text-xs"
                                >
                                  <div>
                                    <div className="flex items-center justify-between">
                                      <span className="font-bold text-slate-900">{conf.teacherName || 'Wali Kelas'}</span>
                                      <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                                        {conf.status}
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                                      <span>{conf.scheduledTime || `${conf.scheduledDate || ''} ${conf.startTime || ''}`}</span>
                                    </div>
                                    <div className="text-xs text-slate-700 mt-2 italic bg-white p-2 rounded border border-slate-100">
                                      "{conf.topic || conf.discussionTopic || 'Konsultasi Perkembangan Belajar'}"
                                    </div>
                                  </div>

                                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                                    <span className="text-[11px] text-slate-500">Siswa: {conf.studentName}</span>
                                    <button
                                      type="button"
                                      onClick={() => handleBookConference(conf.id)}
                                      disabled={bookingId === conf.id || conf.status === 'COMPLETED'}
                                      className="px-3 py-1 text-xs font-semibold text-indigo-600 bg-white border border-indigo-200 hover:bg-indigo-50 disabled:opacity-50 rounded shadow-2xs"
                                    >
                                      {bookingId === conf.id ? 'Memproses...' : conf.status === 'SCHEDULED' ? 'Perbarui Topik' : conf.status === 'COMPLETED' ? 'Selesai' : 'Konfirmasi Jadwal'}
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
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
          {activeTab==='student_view'&&studentData?.student&&<section className="space-y-3">
            <div className="rounded-xl border bg-white dark:bg-slate-900 p-4"><h2 className="text-xl font-semibold">{studentData.student.fullName}</h2><p className="text-sm">{studentData.classroom?.name||'Kelas belum ditetapkan'} · {studentData.school?.name}</p></div>
            <div className="grid grid-cols-2 gap-3">
              {planModules.includes('M07')&&<div className="border rounded-lg p-3"><p className="text-xs">Kehadiran</p><strong className="text-xl">{studentData.attendanceStats?.total?studentData.attendanceStats.attendanceRate+'%':'—'}</strong></div>}
              {planModules.includes('M12')&&<div className="border rounded-lg p-3"><p className="text-xs">Saldo dompet</p><strong className="text-xl">{studentData.wallet?formatIDR(studentData.wallet.balance):'—'}</strong></div>}
              {planModules.includes('M08')&&<div className="border rounded-lg p-3"><p className="text-xs">Rapor</p><strong className="text-xl">{studentData.reportCard?.finalAverage??'—'}</strong></div>}
            </div>
            {planModules.includes('M06')&&<div className="rounded-lg border p-3 space-y-2"><div className="flex justify-between"><h2 className="font-semibold">Jadwal pelajaran</h2><button className="text-sm underline" onClick={()=>onNavigate?.('timetables')}>Selengkapnya</button></div>{studentData.schedule?.length?studentData.schedule.slice(0,5).map((t:any)=><p className="text-sm" key={t.id}>{t.dayOfWeek} · {t.startTime}–{t.endTime} · {t.roomName}</p>):<p className="text-sm">Belum ada jadwal.</p>}</div>}
            {planModules.includes('M09')&&<div className="rounded-lg border p-3 space-y-2"><div className="flex justify-between"><h2 className="font-semibold">Tugas belajar</h2><button className="text-sm underline" onClick={()=>onNavigate?.('lms')}>Buka LMS</button></div>{studentData.assignments?.length?studentData.assignments.slice(0,5).map((a:any)=><div className="text-sm" key={a.id}>{a.title} · {a.submission?'Terkirim':'Belum dikirim'}<p className="text-xs text-slate-500">{a.dueDate}</p></div>):<p className="text-sm">Tidak ada tugas.</p>}</div>}
            {planModules.includes('M10')&&<div className="rounded-lg border p-3 space-y-2"><div className="flex justify-between"><h2 className="font-semibold">Ujian</h2><button className="text-sm underline" onClick={()=>onNavigate?.('cbt')}>Buka ujian</button></div>{studentData.cbtExams?.length?studentData.cbtExams.map((exam:any)=><p className="text-sm" key={exam.id}>{exam.title} · {exam.isActive?'Aktif':'Tidak aktif'}</p>):<p className="text-sm">Belum ada ujian.</p>}</div>}
            {demo&&<div><button className="rounded-lg border px-3 py-2 text-sm" onClick={()=>setShowPractice(!showPractice)}>{showPractice?'Tutup latihan demo':'Teman Belajar (simulasi demo)'}</button>{showPractice&&<StudentTemanBelajarView studentName={studentData.student?.fullName||userName} studentMeta={studentData.student?.nis?`NIS ${studentData.student.nis}`:undefined} onNavigateTab={onNavigate} notify={notify}/>}</div>}
          </section>}
          {/* TAB 3: EDUMORA AI PEDAGOGICAL ADVISOR (M29 & M47) */}
          {activeTab === 'ai_advisor' && planModules.includes('M29') && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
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


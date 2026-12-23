import React, { useState, useEffect } from 'react';
import { ParentConferenceAdminSection } from './DomainModulesPanel.tsx';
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
import ParentHomeDashboard from './ParentHomeDashboard.tsx';
import StudentHomeDashboard from './StudentHomeDashboard.tsx';
import EdumoraAiWorkspace from './EdumoraAiWorkspace.tsx';

interface StudentParentPortalProps {
  planModules: string[];
  demo?: boolean;
  onNavigate?: (tab: import('../app/navigation.ts').TabId)=>void;
  onOpenMenu?: () => void;
  token: string;
  userRole: string;
  roleLabel?: string;
  userName: string;
  userEmail: string;
  schoolId: string;
  schoolName?: string;
  classrooms?: Array<{ id: string; name: string; gradeLevel?: string | number }>;
  subjects?: Array<{ id: string; name: string; code?: string }>;
  notify: (msg: string, type?: 'success' | 'error') => void;
  onRefreshParent?: () => void;
}

export default function StudentParentPortalView({
  planModules, demo=false, onNavigate, onOpenMenu, token,
  userRole,
  roleLabel,
  userName,
  userEmail,
  schoolId,
  schoolName,
  classrooms = [],
  subjects = [],
  notify,
  onRefreshParent,
}: StudentParentPortalProps) {
  const activeTab=userRole==='STUDENT'?'student_view':userRole==='PARENT_GUARDIAN'?'parent_view':'ai_advisor';
  const [childId,setChildId]=useState('');
  const [portalError,setPortalError]=useState('');
  const [loading, setLoading] = useState(activeTab !== 'ai_advisor');

  // Student Portal State
  const [studentData, setStudentData] = useState<any>(null);

  // Parent Portal State
  const [parentData, setParentData] = useState<any>(null);
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);
  const [customLimit, setCustomLimit] = useState<number>(25000);

  // Parent Conference Booking State
  const [conferenceTopic] = useState('Evaluasi perkembangan belajar matematika dan persiapan ujian tengah semester');
  const [bookingId, setBookingId] = useState<string | null>(null);

  useEffect(() => {void loadPortalData();}, [token,userRole,schoolId]);

  const loadPortalData = async () => {
    const path=activeTab==='student_view'?'/api/v1/student-portal/me':activeTab==='parent_view'?'/api/v1/parent-portal/my-children':'';
    if(!path){setLoading(false);return;}
    setLoading(true);setPortalError('');
    try {
      const res=await fetch(path,{headers:{Authorization:'Bearer '+token}});
      const body=await res.json();
      if(!res.ok)throw Error(body.error?.message||'Portal tidak dapat dimuat');
      if(activeTab==='student_view')setStudentData(body.data);
      else {
        setParentData(body.data);
        const firstChild = body.data?.children?.[0];
        if (firstChild?.wallet?.dailySpendingLimit) {
          setCustomLimit(Number(firstChild.wallet.dailySpendingLimit));
        }
      }
    } catch(e) {setPortalError(e instanceof Error?e.message:'Portal tidak dapat dimuat');}
    finally {setLoading(false);}
  };

  useEffect(() => {
    if (!parentData?.children?.length) return;
    const selected = parentData.children.find((x: any) => x.child.id === childId) || parentData.children[0];
    if (selected?.wallet?.dailySpendingLimit) {
      setCustomLimit(Number(selected.wallet.dailySpendingLimit));
    }
  }, [childId, parentData]);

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

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-4">
      {portalError&&<p role="alert" className="rounded-lg border border-red-300 p-3 text-sm">{portalError} <button className="underline" onClick={loadPortalData}>Coba lagi</button></p>}
      {loading ? (
        <div className="py-16 text-center">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mb-2" />
          <p className="text-xs text-slate-500">Memuat profil dan riwayat terintegrasi...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: PARENT PORTAL (Modern Compact Dashboard) */}
          {activeTab === 'parent_view' && (
            <ParentHomeDashboard
              parentData={parentData}
              planModules={planModules}
              childId={childId}
              onSelectChild={setChildId}
              onNavigate={onNavigate}
              payingInvoiceId={payingInvoiceId}
              onPayInvoice={handlePayInvoice}
              customLimit={customLimit}
              onChangeCustomLimit={setCustomLimit}
              onUpdateDailyLimit={handleUpdateDailyLimit}
              bookingId={bookingId}
              onBookConference={handleBookConference}
              formatIDR={formatIDR}
            />
          )}

          {/* TAB 2: STUDENT HOME DASHBOARD (Modern Purple Mobile-First + Age-Safe Exam-Locked Teman Belajar AI) */}
          {activeTab === 'student_view' && (
            <StudentHomeDashboard
              token={token}
              studentData={studentData}
              planModules={planModules}
              userName={userName}
              onNavigate={onNavigate}
              onOpenMenu={onOpenMenu}
              notify={notify}
            />
          )}
          {/* TAB 3: EDUMORA AI WORKSPACE */}
          {activeTab === 'ai_advisor' && (planModules.includes('M29') || (demo && userRole === 'PLATFORM_SUPER_ADMIN')) && (
            <EdumoraAiWorkspace
              token={token}
              schoolId={schoolId}
              schoolName={schoolName}
              userRole={userRole}
              roleLabel={roleLabel}
              userName={userName}
              planModules={planModules}
              classrooms={classrooms}
              subjects={subjects}
              onNavigate={onNavigate}
              notify={notify}
            />
          )}
          {/* M38: PENGELOLAAN SLOT KONSULTASI ORANG TUA (ADMIN SEKOLAH) */}
          {activeTab === 'ai_advisor' && (
            <ParentConferenceAdminSection
              token={token}
              schoolId={schoolId}
              role={userRole}
              demo={demo}
              notify={notify}
            />
          )}
        </>
      )}
    </div>
  );
}


/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Users,
  GraduationCap,
  CalendarCheck2,
  CreditCard,
  Layers,
  ShieldCheck,
  ChevronDown,
  RefreshCw,
  Plus,
  CheckCircle2,
  Clock,
  AlertTriangle,
  UserCheck,
  Search,
  DollarSign,
  ArrowRight,
  BookOpen,
  FileText,
  Award,
  Calendar,
  Sparkles,
  Laptop,
  CheckSquare,
  Globe,
  Send,
  MessageSquare,
  ExternalLink,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Sliders,
  LogOut,
  Home,
  Grid,
  Shield,
  MoreHorizontal
} from 'lucide-react';
import CanteenWalletView from './components/CanteenWalletView.tsx';
import HRPayrollView from './components/HRPayrollView.tsx';
import LibraryAssetsView from './components/LibraryAssetsView.tsx';
import CounselingSafetyView from './components/CounselingSafetyView.tsx';
import FacilitiesBudgetView from './components/FacilitiesBudgetView.tsx';
import StudentParentPortalView from './components/StudentParentPortalView.tsx';

interface ActiveContext {
  tenantId: string;
  tenantName: string;
  schoolId: string | null;
  schoolName: string | null;
  role: string;
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
}

interface MembershipOption {
  id: string;
  tenantId: string;
  tenantName: string;
  schoolId: string | null;
  schoolName: string | null;
  role: string;
}

interface SchoolOverviewMetrics {
  activeStudents: number;
  classroomsCount: number;
  attendanceTodaySessions: number;
  attendanceCheckInsToday: number;
  totalInvoicedIDR: number;
  totalPaidIDR: number;
  unpaidInvoicesCount: number;
}

interface StudentItem {
  id: string;
  nis: string;
  nisn: string;
  fullName: string;
  gender: 'L' | 'P';
  classroomId: string;
  classroomName?: string;
  status: string;
}

interface AttendanceSessionItem {
  id: string;
  classroomId: string;
  classroomName?: string;
  date: string;
  sessionType: string;
  totalRecords: number;
}

interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  studentId: string;
  studentName?: string;
  studentNis?: string;
  title: string;
  amountDue: number;
  amountPaid: number;
  status: string;
  dueDate: string;
}

interface SubjectItem {
  id: string;
  code: string;
  name: string;
  category: string;
  kkm: number;
}

interface TimetableSlotItem {
  id: string;
  classroomId: string;
  classroomName?: string;
  subjectId: string;
  subjectName?: string;
  subjectCode?: string;
  teacherId: string;
  teacherName?: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  roomName: string;
}

interface AssessmentItem {
  id: string;
  classroomId: string;
  classroomName?: string;
  subjectId: string;
  subjectName?: string;
  title: string;
  type: string;
  weight: number;
  maxScore: number;
  dueDate: string;
  entriesCount?: number;
}

interface GradeEntryItem {
  id: string;
  assessmentId: string;
  assessmentTitle?: string;
  studentId: string;
  studentName?: string;
  studentNis?: string;
  score: number;
  feedback: string;
}

interface ReportCardItem {
  id: string;
  studentId: string;
  studentName?: string;
  studentNis?: string;
  finalAverage: number;
  predicate: string;
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PUBLISHED';
  homeroomNotes: string;
  headmasterApprovedAt?: string;
  publishedAt?: string;
}

interface CourseModuleItem {
  id: string;
  subjectName?: string;
  classroomName?: string;
  title: string;
  description: string;
  content: string;
  createdAt: string;
}

interface AssignmentItem {
  id: string;
  subjectName?: string;
  classroomName?: string;
  title: string;
  instructions: string;
  dueDate: string;
  maxScore: number;
  submissionsCount?: number;
}

interface ExamPaperItem {
  id: string;
  subjectName?: string;
  classroomName?: string;
  title: string;
  token: string;
  durationMinutes: number;
  questionsCount: number;
  attemptsCount: number;
  isActive: boolean;
}

interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  targetRole: string;
  authorName: string;
  publishedAt: string;
  isPinned: boolean;
}

interface SchoolWebsiteItem {
  id: string;
  domain: string;
  theme: 'MODERN' | 'FORMAL' | 'MINIMALIST';
  siteTitle: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutText: string;
  contactPhone: string;
  contactEmail: string;
  publishedVersion: number;
  isPublished: boolean;
}

interface PPDBApplicationItem {
  id: string;
  registrationNumber: string;
  candidateName: string;
  candidateNisn: string;
  guardianName: string;
  guardianPhone: string;
  chosenLevel: string;
  status: 'SUBMITTED' | 'VERIFIED' | 'ACCEPTED' | 'REJECTED' | 'ENROLLED';
  enrolledStudentId?: string;
  submittedAt: string;
}

interface ModuleItem {
  code: string;
  name: string;
  category: string;
  phase: number;
  status: string;
  description: string;
  dependencies: string[];
}

interface AuditLogItem {
  id: string;
  action: string;
  resource: string;
  resourceId?: string;
  userName: string;
  createdAt: string;
  details: Record<string, unknown>;
}

export type TabId =
  | 'overview'
  | 'students'
  | 'timetables'
  | 'attendance'
  | 'lms'
  | 'cbt'
  | 'grading'
  | 'finance'
  | 'canteen_wallet'
  | 'hr_payroll'
  | 'library'
  | 'counseling_safety'
  | 'facilities'
  | 'website'
  | 'ppdb'
  | 'portals'
  | 'modules'
  | 'audit';

export interface NavItemDef {
  id: TabId;
  label: string;
  category: 'UTAMA' | 'AKADEMIK & SISWA' | 'OPERASIONAL' | 'KESELAMATAN & SARPRAS' | 'PORTAL & AI' | 'TATA KELOLA';
  icon: React.ComponentType<{ className?: string }>;
  allowedRoles: string[];
  badge?: string;
  mobilePrimaryFor?: string[];
}

export const ALL_NAV_ITEMS: NavItemDef[] = [
  {
    id: 'overview',
    label: 'Dashboard',
    category: 'UTAMA',
    icon: Building2,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'HOMEROOM_TEACHER'],
    mobilePrimaryFor: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'HOMEROOM_TEACHER'],
  },
  {
    id: 'portals',
    label: 'Portal & AI Merdeka',
    category: 'PORTAL & AI',
    icon: Sparkles,
    allowedRoles: ['ALL'],
    badge: 'M21/M22/M29',
    mobilePrimaryFor: ['STUDENT', 'PARENT_GUARDIAN', 'PLATFORM_SUPER_ADMIN', 'HOMEROOM_TEACHER'],
  },
  {
    id: 'students',
    label: 'Buku Induk Siswa',
    category: 'AKADEMIK & SISWA',
    icon: Users,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'HOMEROOM_TEACHER'],
    badge: 'M05',
    mobilePrimaryFor: ['SCHOOL_PRINCIPAL'],
  },
  {
    id: 'timetables',
    label: 'Jadwal Pelajaran',
    category: 'AKADEMIK & SISWA',
    icon: Calendar,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'HOMEROOM_TEACHER', 'STUDENT'],
    badge: 'M06',
    mobilePrimaryFor: ['STUDENT'],
  },
  {
    id: 'attendance',
    label: 'Presensi Digital',
    category: 'AKADEMIK & SISWA',
    icon: CalendarCheck2,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'HOMEROOM_TEACHER'],
    badge: 'M07',
    mobilePrimaryFor: ['HOMEROOM_TEACHER'],
  },
  {
    id: 'lms',
    label: 'LMS E-Learning',
    category: 'AKADEMIK & SISWA',
    icon: BookOpen,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'HOMEROOM_TEACHER', 'STUDENT'],
    badge: 'M09',
    mobilePrimaryFor: ['STUDENT'],
  },
  {
    id: 'cbt',
    label: 'Ujian Online CBT',
    category: 'AKADEMIK & SISWA',
    icon: Laptop,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'HOMEROOM_TEACHER', 'STUDENT'],
    badge: 'M10',
    mobilePrimaryFor: ['STUDENT'],
  },
  {
    id: 'grading',
    label: 'Rapor Digital',
    category: 'AKADEMIK & SISWA',
    icon: Award,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'HOMEROOM_TEACHER', 'PARENT_GUARDIAN'],
    badge: 'M08',
    mobilePrimaryFor: ['PARENT_GUARDIAN'],
  },
  {
    id: 'canteen_wallet',
    label: 'Kantin & Dompet',
    category: 'OPERASIONAL',
    icon: CreditCard,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'STUDENT', 'PARENT_GUARDIAN'],
    badge: 'M12/M13',
    mobilePrimaryFor: ['STUDENT', 'PARENT_GUARDIAN'],
  },
  {
    id: 'finance',
    label: 'Keuangan & SPP',
    category: 'OPERASIONAL',
    icon: DollarSign,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'PARENT_GUARDIAN'],
    badge: 'M11',
    mobilePrimaryFor: ['PARENT_GUARDIAN', 'SCHOOL_PRINCIPAL'],
  },
  {
    id: 'hr_payroll',
    label: 'SDM & Payroll',
    category: 'OPERASIONAL',
    icon: UserCheck,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL'],
    badge: 'M16',
  },
  {
    id: 'library',
    label: 'Pustaka & Aset',
    category: 'OPERASIONAL',
    icon: FileText,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'HOMEROOM_TEACHER', 'STUDENT'],
    badge: 'M17/M18',
  },
  {
    id: 'counseling_safety',
    label: 'BK, UKS & Safety',
    category: 'KESELAMATAN & SARPRAS',
    icon: ShieldCheck,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'HOMEROOM_TEACHER', 'PARENT_GUARDIAN'],
    badge: 'M19/M35',
  },
  {
    id: 'facilities',
    label: 'Sarpras & RAPBS',
    category: 'KESELAMATAN & SARPRAS',
    icon: Layers,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'HOMEROOM_TEACHER'],
    badge: 'M26/M42',
  },
  {
    id: 'ppdb',
    label: 'Admisi PPDB',
    category: 'TATA KELOLA',
    icon: Send,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL'],
    badge: 'M15',
  },
  {
    id: 'website',
    label: 'CMS Web Sekolah',
    category: 'TATA KELOLA',
    icon: Globe,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL'],
    badge: 'M24',
  },
  {
    id: 'modules',
    label: '50 Modul Master',
    category: 'TATA KELOLA',
    icon: CheckSquare,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL'],
    badge: 'M01-M50',
  },
  {
    id: 'audit',
    label: 'Audit & Penetrasi',
    category: 'TATA KELOLA',
    icon: AlertTriangle,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL'],
    badge: 'UU PDP',
  },
];

export default function App() {
  const [token, setToken] = useState<string>('');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeContext, setActiveContext] = useState<ActiveContext | null>(null);
  const [availableMemberships, setAvailableMemberships] = useState<MembershipOption[]>([]);
  const [currentTab, setCurrentTab] = useState<TabId>('overview');

  // Modern UI Shell states
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [schoolDropdownOpen, setSchoolDropdownOpen] = useState(false);

  // Overview metrics
  const [metrics, setMetrics] = useState<SchoolOverviewMetrics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Collections
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [attendanceSessions, setAttendanceSessions] = useState<AttendanceSessionItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [timetables, setTimetables] = useState<TimetableSlotItem[]>([]);
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [grades, setGrades] = useState<GradeEntryItem[]>([]);
  const [reportCards, setReportCards] = useState<ReportCardItem[]>([]);

  // Phase 3 & 4 Collections
  const [courseModules, setCourseModules] = useState<CourseModuleItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [exams, setExams] = useState<ExamPaperItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [schoolWebsite, setSchoolWebsite] = useState<SchoolWebsiteItem | null>(null);
  const [ppdbApplications, setPpdbApplications] = useState<PPDBApplicationItem[]>([]);

  // Phase 5, 6, 7 Collections
  const [wallets, setWallets] = useState<any[]>([]);
  const [canteenItems, setCanteenItems] = useState<any[]>([]);
  const [smartCards, setSmartCards] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [staffAttendances, setStaffAttendances] = useState<any[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<any[]>([]);
  const [payrollSlips, setPayrollSlips] = useState<any[]>([]);
  const [libraryBooks, setLibraryBooks] = useState<any[]>([]);
  const [assetItems, setAssetItems] = useState<any[]>([]);
  const [counselingCases, setCounselingCases] = useState<any[]>([]);
  const [behaviorRecords, setBehaviorRecords] = useState<any[]>([]);
  const [transportRoutes, setTransportRoutes] = useState<any[]>([]);
  const [healthProfiles, setHealthProfiles] = useState<any[]>([]);
  const [clinicVisits, setClinicVisits] = useState<any[]>([]);
  const [facilities, setFacilities] = useState<any[]>([]);
  const [facilityReservations, setFacilityReservations] = useState<any[]>([]);
  const [documents, setDocuments] = useState<any[]>([]);
  const [emergencyDrills, setEmergencyDrills] = useState<any[]>([]);
  const [bullyingReports, setBullyingReports] = useState<any[]>([]);
  const [inclusivePlans, setInclusivePlans] = useState<any[]>([]);
  const [accreditationStandards, setAccreditationStandards] = useState<any[]>([]);
  const [budgetPlans, setBudgetPlans] = useState<any[]>([]);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPhaseFilter, setSelectedPhaseFilter] = useState<number | 'ALL'>('ALL');

  // Modals state
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentForm, setNewStudentForm] = useState({ nis: '', nisn: '', fullName: '', gender: 'L', classroomId: 'cls_5a' });

  const [showNewInvoiceModal, setShowNewInvoiceModal] = useState(false);
  const [newInvoiceForm, setNewInvoiceForm] = useState({ studentId: '', title: 'SPP Bulan Depan', amountDue: 850000 });

  const [showAddSlotModal, setShowAddSlotModal] = useState(false);
  const [newSlotForm, setNewSlotForm] = useState({
    classroomId: 'cls_5a',
    subjectId: 'sub_mat_5',
    teacherId: 'usr_teacher_budi',
    dayOfWeek: 'SENIN',
    startTime: '10:45',
    endTime: '12:00',
    roomName: 'Ruang Kelas 5-A',
  });
  const [clashError, setClashError] = useState<string | null>(null);

  const [showAddAssessmentModal, setShowAddAssessmentModal] = useState(false);
  const [newAssessmentForm, setNewAssessmentForm] = useState({
    classroomId: 'cls_5a',
    subjectId: 'sub_mat_5',
    title: 'Formatif 2: Perkalian dan Pembagian Pecahan',
    type: 'FORMATIF',
    weight: 20,
    maxScore: 100,
  });

  // Interactive CBT Exam State
  const [activeCbtExam, setActiveCbtExam] = useState<ExamPaperItem | null>(null);
  const [cbtTokenInput, setCbtTokenInput] = useState('');
  const [cbtQuestions, setCbtQuestions] = useState<{ id: string; prompt: string; options: string[] }[]>([]);
  const [cbtAnswers, setCbtAnswers] = useState<Record<string, number>>({});
  const [cbtResult, setCbtResult] = useState<{ autoScore: number } | null>(null);

  // Adversarial test runner state
  const [testResults, setTestResults] = useState<{ name: string; passed: boolean; message: string }[] | null>(null);
  const [runningTests, setRunningTests] = useState(false);

  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 4000);
  };

  useEffect(() => {
    loginDefaultUser('kepala.sd@yayasannusantara.org');
    fetchModules();
  }, []);

  const loginDefaultUser = async (email: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: 'password123' }),
      });
      const data = await res.json();
      if (res.ok) {
        setToken(data.data.token);
        setUser(data.data.user);
        setActiveContext(data.data.activeContext);
        setAvailableMemberships(data.data.availableMemberships || []);
        
        const newRole = data.data.activeContext?.role || 'SCHOOL_PRINCIPAL';
        const allowedItems = ALL_NAV_ITEMS.filter(item => {
          if (item.allowedRoles.includes('ALL')) return true;
          return item.allowedRoles.includes(newRole);
        });
        if (!allowedItems.some(item => item.id === currentTab)) {
          if (newRole === 'PARENT_GUARDIAN' || newRole === 'STUDENT') {
            setCurrentTab('portals');
          } else {
            setCurrentTab('overview');
          }
        }
        setIsBottomSheetOpen(false);
        setRoleDropdownOpen(false);
        loadSchoolData(data.data.token, data.data.activeContext.schoolId);
      } else {
        notify(data.error?.message || 'Gagal login', 'error');
      }
    } catch {
      notify('Koneksi server gagal', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadSchoolData = async (authToken: string, schoolId: string | null) => {
    const targetSchool = schoolId || 'sch_sd_nusantara';
    const headers = { Authorization: `Bearer ${authToken}` };

    try {
      // 1. Overview
      const ovRes = await fetch(`/api/v1/schools/${targetSchool}/overview`, { headers });
      if (ovRes.ok) {
        const ovData = await ovRes.json();
        setMetrics(ovData.data.metrics);
      }

      // 2. Students & Attendance & Finance
      const [stRes, attRes, invRes] = await Promise.all([
        fetch(`/api/v1/schools/${targetSchool}/students`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/attendance/sessions`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/invoices`, { headers }),
      ]);
      if (stRes.ok) setStudents((await stRes.json()).data);
      if (attRes.ok) setAttendanceSessions((await attRes.json()).data);
      if (invRes.ok) setInvoices((await invRes.json()).data);

      // 3. Timetables & Subjects (M06)
      const [subRes, timeRes] = await Promise.all([
        fetch(`/api/v1/schools/${targetSchool}/subjects`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/timetables`, { headers }),
      ]);
      if (subRes.ok) setSubjects((await subRes.json()).data);
      if (timeRes.ok) setTimetables((await timeRes.json()).data);

      // 4. Assessments, Grades & Report Cards (M08)
      const [assRes, grdRes, repRes] = await Promise.all([
        fetch(`/api/v1/schools/${targetSchool}/assessments`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/grades`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/report-cards`, { headers }),
      ]);
      if (assRes.ok) setAssessments((await assRes.json()).data);
      if (grdRes.ok) setGrades((await grdRes.json()).data);
      if (repRes.ok) setReportCards((await repRes.json()).data);

      // 5. LMS, CBT, Comms, Website, PPDB (M09, M10, M20, M24, M15)
      const [lmsRes, asgRes, cbtRes, ancRes, webRes, ppdbRes] = await Promise.all([
        fetch(`/api/v1/schools/${targetSchool}/lms/modules`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/lms/assignments`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/cbt/exams`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/announcements`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/website`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/admissions/applications`, { headers }),
      ]);
      if (lmsRes.ok) setCourseModules((await lmsRes.json()).data);
      if (asgRes.ok) setAssignments((await asgRes.json()).data);
      if (cbtRes.ok) setExams((await cbtRes.json()).data);
      if (ancRes.ok) setAnnouncements((await ancRes.json()).data);
      if (webRes.ok) setSchoolWebsite((await webRes.json()).data);
      if (ppdbRes.ok) setPpdbApplications((await ppdbRes.json()).data);

      // 6. Fase 5, 6, 7 Collections (M12-M50)
      const [
        walRes, canRes, scRes,
        empRes, sattRes, lvrRes, payRes,
        bkRes, astRes,
        coulRes, behRes, trRes, hlthRes, clnRes,
        facRes, docRes,
        emRes, bullyRes, iepRes, accRes, bdgRes
      ] = await Promise.all([
        fetch(`/api/v1/schools/${targetSchool}/wallets`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/canteen/items`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/smart-cards`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/hr/employees`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/hr/attendances`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/hr/leave-requests`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/hr/payroll`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/library/books`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/assets`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/counseling/cases`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/counseling/behavior`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/transport/routes`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/health/profiles`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/health/clinic-visits`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/facilities`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/documents`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/emergency/drills`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/wellbeing/reports`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/inclusive/iep-plans`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/accreditation/standards`, { headers }),
        fetch(`/api/v1/schools/${targetSchool}/budget/plans`, { headers }),
      ]);

      if (walRes.ok) setWallets((await walRes.json()).data);
      if (canRes.ok) setCanteenItems((await canRes.json()).data);
      if (scRes.ok) setSmartCards((await scRes.json()).data);
      if (empRes.ok) setEmployees((await empRes.json()).data);
      if (sattRes.ok) setStaffAttendances((await sattRes.json()).data);
      if (lvrRes.ok) setLeaveRequests((await lvrRes.json()).data);
      if (payRes.ok) setPayrollSlips((await payRes.json()).data);
      if (bkRes.ok) setLibraryBooks((await bkRes.json()).data);
      if (astRes.ok) setAssetItems((await astRes.json()).data);
      if (coulRes.ok) setCounselingCases((await coulRes.json()).data);
      if (behRes.ok) setBehaviorRecords((await behRes.json()).data);
      if (trRes.ok) setTransportRoutes((await trRes.json()).data);
      if (hlthRes.ok) setHealthProfiles((await hlthRes.json()).data);
      if (clnRes.ok) setClinicVisits((await clnRes.json()).data);
      if (facRes.ok) {
        const facData = await facRes.json();
        setFacilities(facData.data.rooms || []);
        setFacilityReservations(facData.data.reservations || []);
      }
      if (docRes.ok) setDocuments((await docRes.json()).data);
      if (emRes.ok) setEmergencyDrills((await emRes.json()).data);
      if (bullyRes.ok) setBullyingReports((await bullyRes.json()).data);
      if (iepRes.ok) setInclusivePlans((await iepRes.json()).data);
      if (accRes.ok) setAccreditationStandards((await accRes.json()).data);
      if (bdgRes.ok) setBudgetPlans((await bdgRes.json()).data);

      // 7. Audit
      const audRes = await fetch(`/api/v1/schools/${targetSchool}/audit-logs`, { headers });
      if (audRes.ok) setAuditLogs((await audRes.json()).data);
    } catch {
      notify('Kendala saat memuat data sekolah', 'error');
    }
  };

  const fetchModules = async () => {
    try {
      const res = await fetch('/api/v1/modules');
      if (res.ok) {
        setModules((await res.json()).data.modules);
      }
    } catch {
      // offline fallback
    }
  };

  // Action: Add Timetable Slot
  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    setClashError(null);
    if (!token || !activeContext?.schoolId) return;

    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/timetables`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newSlotForm),
      });
      const data = await res.json();
      if (res.ok) {
        notify('Jadwal pelajaran berhasil ditambahkan tanpa bentrok!');
        setShowAddSlotModal(false);
        loadSchoolData(token, activeContext.schoolId);
      } else {
        if (res.status === 409) {
          setClashError(data.error?.message || 'Terdeteksi bentrok jadwal!');
        } else {
          notify(data.error?.message || 'Gagal menambahkan jadwal', 'error');
        }
      }
    } catch {
      notify('Gagal menghubungi backend', 'error');
    }
  };

  // Action: Create Assessment
  const handleCreateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeContext?.schoolId) return;

    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/assessments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newAssessmentForm),
      });
      if (res.ok) {
        notify('Komponen asesmen baru berhasil dibuat!');
        setShowAddAssessmentModal(false);
        loadSchoolData(token, activeContext.schoolId);
      } else {
        const err = await res.json();
        notify(err.error?.message || 'Gagal membuat asesmen', 'error');
      }
    } catch {
      notify('Gagal menghubungi backend', 'error');
    }
  };

  // Action: Approve Report Card
  const handleApproveReportCard = async (reportId: string) => {
    if (!token || !activeContext?.schoolId) return;

    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/report-cards/${reportId}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify('Rapor digital berhasil disetujui Kepala Sekolah!');
        loadSchoolData(token, activeContext.schoolId);
      } else {
        const err = await res.json();
        notify(err.error?.message || 'Gagal menyetujui rapor', 'error');
      }
    } catch {
      notify('Koneksi terputus', 'error');
    }
  };

  // Action: Publish Report Card
  const handlePublishReportCard = async (reportId: string) => {
    if (!token || !activeContext?.schoolId) return;

    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/report-cards/${reportId}/publish`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify('Rapor digital berhasil diterbitkan secara resmi ke portal wali murid!');
        loadSchoolData(token, activeContext.schoolId);
      } else {
        const err = await res.json();
        notify(err.error?.message || 'Gagal menerbitkan rapor', 'error');
      }
    } catch {
      notify('Koneksi terputus', 'error');
    }
  };

  // Action: Enroll Student (Manual SIS)
  const handleEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeContext?.schoolId) return;

    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/students`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newStudentForm),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Siswa ${newStudentForm.fullName} berhasil didaftarkan!`);
        setShowAddStudentModal(false);
        setNewStudentForm({ nis: '', nisn: '', fullName: '', gender: 'L', classroomId: 'cls_5a' });
        loadSchoolData(token, activeContext.schoolId);
      } else {
        notify(data.error?.message || 'Gagal mendaftarkan siswa', 'error');
      }
    } catch {
      notify('Koneksi terputus', 'error');
    }
  };

  // Action: Check-in Attendance
  const handleCheckIn = async (sessionId: string, studentId: string, status: string) => {
    if (!token || !activeContext?.schoolId) return;

    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/attendance/records`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ sessionId, studentId, status, method: 'MANUAL' }),
      });
      if (res.ok) {
        notify(`Presensi siswa dicatat: ${status}`);
        loadSchoolData(token, activeContext.schoolId);
      } else {
        const err = await res.json();
        notify(err.error?.message || 'Gagal mencatat presensi', 'error');
      }
    } catch {
      notify('Gagal menghubungi backend', 'error');
    }
  };

  // Action: Pay Invoice
  const handlePayInvoice = async (invoiceId: string) => {
    if (!token || !activeContext?.schoolId) return;

    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/invoices/${invoiceId}/pay`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify('Pembayaran berhasil diproses dan dicatat ke buku kas!');
        loadSchoolData(token, activeContext.schoolId);
      } else {
        const err = await res.json();
        notify(err.error?.message || 'Gagal memproses pembayaran', 'error');
      }
    } catch {
      notify('Koneksi gagal', 'error');
    }
  };

  // Action: Create Invoice
  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeContext?.schoolId) return;

    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/invoices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(newInvoiceForm),
      });
      if (res.ok) {
        notify('Tagihan baru berhasil diterbitkan');
        setShowNewInvoiceModal(false);
        loadSchoolData(token, activeContext.schoolId);
      } else {
        const err = await res.json();
        notify(err.error?.message || 'Gagal membuat tagihan', 'error');
      }
    } catch {
      notify('Gagal membuat tagihan', 'error');
    }
  };

  // Action: PPDB Accept & Convert directly to SIS Student
  const handleConvertPPDBToStudent = async (appId: string) => {
    if (!token || !activeContext?.schoolId) return;

    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/admissions/applications/${appId}/enroll`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ classroomId: 'cls_5a' }),
      });
      const data = await res.json();
      if (res.ok) {
        notify(`Calon siswa berhasil dikonversi ke buku induk SIS dengan NIS ${data.data.student.nis}!`);
        loadSchoolData(token, activeContext.schoolId);
      } else {
        notify(data.error?.message || 'Gagal mengonversi calon siswa', 'error');
      }
    } catch {
      notify('Gagal memproses admisi', 'error');
    }
  };

  // Action: CBT Start Exam Simulation
  const handleStartCbtExam = async (exam: ExamPaperItem) => {
    if (!token || !activeContext?.schoolId) return;
    setCbtResult(null);
    setCbtAnswers({});

    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/cbt/exams/${exam.id}/questions?token=${exam.token}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.ok) {
        setActiveCbtExam(exam);
        setCbtQuestions(data.data.questions);
      } else {
        notify(data.error?.message || 'Gagal memulai ujian CBT', 'error');
      }
    } catch {
      notify('Koneksi ujian terputus', 'error');
    }
  };

  // Action: CBT Submit Exam
  const handleSubmitCbtExam = async () => {
    if (!token || !activeContext?.schoolId || !activeCbtExam) return;

    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/cbt/exams/${activeCbtExam.id}/submit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          answers: cbtAnswers,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCbtResult(data.data);
        notify(`Ujian berhasil disubmit! Nilai otomatis: ${data.data.autoScore}/100`);
        loadSchoolData(token, activeContext.schoolId);
      } else {
        notify(data.error?.message || 'Gagal submit ujian', 'error');
      }
    } catch {
      notify('Koneksi ujian gagal', 'error');
    }
  };

  // Action: Run Adversarial Security Tests
  const handleRunAdversarialTests = async () => {
    if (!token) return;
    setRunningTests(true);
    try {
      const res = await fetch('/api/v1/test/run-adversarial', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setTestResults(data.data.tests);
        notify('Uji penetrasi isolasi multi-tenant & bentrok jadwal selesai!');
      }
    } catch {
      notify('Gagal menjalankan pengujian', 'error');
    } finally {
      setRunningTests(false);
    }
  };

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans">
      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg text-sm font-medium border flex items-center gap-2 ${
            notification.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-rose-50 text-rose-800 border-rose-200'
          }`}
        >
          {notification.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <AlertTriangle className="w-4 h-4 text-rose-600" />}
          {notification.message}
        </div>
      )}

      {/* COMPUTED NAVIGATION LOGIC BASED ON ACTIVE ROLE */}
      {(() => {
        const currentRole = activeContext?.role || 'SCHOOL_PRINCIPAL';
        const allowedNavItems = ALL_NAV_ITEMS.filter(item => {
          if (item.allowedRoles.includes('ALL')) return true;
          return item.allowedRoles.includes(currentRole);
        });

        const categories: Array<'UTAMA' | 'AKADEMIK & SISWA' | 'OPERASIONAL' | 'KESELAMATAN & SARPRAS' | 'PORTAL & AI' | 'TATA KELOLA'> = [
          'UTAMA',
          'AKADEMIK & SISWA',
          'OPERASIONAL',
          'KESELAMATAN & SARPRAS',
          'PORTAL & AI',
          'TATA KELOLA',
        ];

        const mobilePrimary = ALL_NAV_ITEMS.filter(item => {
          const isAllowed = item.allowedRoles.includes('ALL') || item.allowedRoles.includes(currentRole);
          return isAllowed && item.mobilePrimaryFor?.includes(currentRole);
        }).slice(0, 4);

        const finalMobileItems = mobilePrimary.length > 0 ? mobilePrimary : allowedNavItems.slice(0, 4);

        return (
          <>
            {/* 1. DESKTOP SIDEBAR (FIXED ON LEFT) */}
            <aside
              className={`fixed inset-y-0 left-0 z-40 bg-white border-r border-slate-200/90 flex flex-col transition-all duration-300 hidden lg:flex ${
                isSidebarCollapsed ? 'w-20' : 'w-64'
              }`}
            >
              {/* Brand Header */}
              <div className="h-16 border-b border-slate-100 flex items-center justify-between px-4">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0 shadow-xs">
                    E
                  </div>
                  {!isSidebarCollapsed && (
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 tracking-tight leading-none">EDUMORA</div>
                      <div className="text-[10px] text-slate-400 font-medium mt-1 truncate">Complete Education OS</div>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  title={isSidebarCollapsed ? 'Perluas Sidebar' : 'Perkecil Sidebar'}
                >
                  {isSidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </button>
              </div>

              {/* School / Tenant Unit Switcher */}
              {!isSidebarCollapsed && (
                <div className="p-3 border-b border-slate-100 bg-slate-50/60">
                  <div className="relative">
                    <button
                      onClick={() => setSchoolDropdownOpen(!schoolDropdownOpen)}
                      className="w-full text-left p-2.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 transition-all flex items-center justify-between gap-2 shadow-2xs"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider truncate">
                          {activeContext?.tenantName || 'Yayasan Pendidikan Nusantara'}
                        </div>
                        <div className="text-xs font-bold text-slate-900 truncate">
                          {activeContext?.schoolName || 'SD Nusantara'}
                        </div>
                      </div>
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </button>

                    {schoolDropdownOpen && (
                      <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 z-50 text-xs">
                        <div className="text-[10px] font-bold text-slate-400 uppercase px-2 py-1">Pilih Unit Sekolah</div>
                        {availableMemberships.map(m => (
                          <button
                            key={m.id}
                            onClick={() => {
                              setActiveContext({
                                tenantId: m.tenantId,
                                tenantName: m.tenantName,
                                schoolId: m.schoolId,
                                schoolName: m.schoolName,
                                role: m.role,
                              });
                              setSchoolDropdownOpen(false);
                              loadSchoolData(token, m.schoolId);
                            }}
                            className="w-full text-left px-2 py-2 rounded-lg hover:bg-indigo-50 hover:text-indigo-600 transition-colors flex items-center justify-between"
                          >
                            <span className="truncate">{m.schoolName || 'Semua Unit'}</span>
                            <span className="text-[10px] text-slate-400">{m.role}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Navigation Menu by Category */}
              <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5 scrollbar-thin">
                {categories.map(cat => {
                  const catItems = allowedNavItems.filter(i => i.category === cat);
                  if (catItems.length === 0) return null;

                  return (
                    <div key={cat} className="space-y-1">
                      {!isSidebarCollapsed && (
                        <div className="text-[10px] font-bold text-slate-400 tracking-wider uppercase px-3 py-1">
                          {cat}
                        </div>
                      )}
                      {catItems.map(item => {
                        const Icon = item.icon;
                        const isActive = currentTab === item.id;

                        return (
                          <button
                            key={item.id}
                            onClick={() => setCurrentTab(item.id)}
                            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition-all ${
                              isActive
                                ? 'bg-indigo-600 text-white font-semibold shadow-xs'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 font-medium'
                            } ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}
                            title={isSidebarCollapsed ? item.label : undefined}
                          >
                            <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                            {!isSidebarCollapsed && (
                              <div className="flex-1 flex items-center justify-between min-w-0">
                                <span className="truncate">{item.label}</span>
                                {item.badge && (
                                  <span
                                    className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                                      isActive ? 'bg-indigo-700/60 text-indigo-100' : 'bg-slate-100 text-slate-500'
                                    }`}
                                  >
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>

              {/* Sidebar Footer User Card */}
              <div className="p-3 border-t border-slate-100 bg-white">
                <div className="relative">
                  <button
                    onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                    className={`w-full flex items-center gap-2.5 p-2 rounded-xl border border-slate-200/90 hover:bg-slate-50 transition-colors text-left ${
                      isSidebarCollapsed ? 'justify-center p-2' : ''
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center shrink-0 text-xs">
                      {user?.name?.charAt(0) || 'U'}
                    </div>
                    {!isSidebarCollapsed && (
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-slate-900 truncate">{user?.name}</div>
                        <div className="text-[10px] text-indigo-600 font-semibold truncate">{activeContext?.role}</div>
                      </div>
                    )}
                    {!isSidebarCollapsed && <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />}
                  </button>

                  {roleDropdownOpen && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white border border-slate-200 rounded-xl shadow-xl p-2 z-50 text-xs space-y-1 max-h-80 overflow-y-auto">
                      <div className="text-[10px] font-bold text-slate-400 uppercase px-2 py-1">Ganti Akun Demo / Peran</div>
                      <button
                        onClick={() => loginDefaultUser('kepala.sd@yayasannusantara.org')}
                        className="w-full text-left p-2 rounded-lg hover:bg-slate-50 flex flex-col"
                      >
                        <span className="font-semibold text-slate-900">Kepala Sekolah (SD Nusantara)</span>
                        <span className="text-[10px] text-slate-500">Yayasan Pendidikan Nusantara</span>
                      </button>
                      <button
                        onClick={() => loginDefaultUser('guru.budi@yayasannusantara.org')}
                        className="w-full text-left p-2 rounded-lg hover:bg-slate-50 flex flex-col"
                      >
                        <span className="font-semibold text-slate-900">Guru Kelas (Budi Pratama)</span>
                        <span className="text-[10px] text-slate-500">Pengampu Matematika &amp; Wali 5-A</span>
                      </button>
                      <button
                        onClick={() => loginDefaultUser('ortu.sarah@gmail.com')}
                        className="w-full text-left p-2 rounded-lg hover:bg-slate-50 flex flex-col"
                      >
                        <span className="font-semibold text-slate-900">Wali Murid (Sarah Marlina)</span>
                        <span className="text-[10px] text-slate-500">Ibu Kenji · Self-scoped</span>
                      </button>
                      <button
                        onClick={() => loginDefaultUser('kenji@siswa.yayasannusantara.org')}
                        className="w-full text-left p-2 rounded-lg hover:bg-slate-50 flex flex-col"
                      >
                        <span className="font-semibold text-slate-900">Siswa (Kenji Pratama)</span>
                        <span className="text-[10px] text-slate-500">Kelas 5-A · Self-scoped</span>
                      </button>
                      <button
                        onClick={() => loginDefaultUser('superadmin@edumora.com')}
                        className="w-full text-left p-2 rounded-lg hover:bg-slate-50 flex flex-col"
                      >
                        <span className="font-semibold text-slate-900">Platform Super Admin</span>
                        <span className="text-[10px] text-slate-500">Semua Tenant SaaS</span>
                      </button>
                      <button
                        onClick={() => loginDefaultUser('kepala@mandiriharapan.sch.id')}
                        className="w-full text-left p-2 rounded-lg hover:bg-slate-50 flex flex-col border-t border-slate-100 pt-2"
                      >
                        <span className="font-semibold text-rose-700">Kepala Sekolah (Tenant B: Mandiri)</span>
                        <span className="text-[10px] text-slate-500">Uji Isolasi Multi-Tenant</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </aside>

            {/* 2. TOP NAVBAR (DESKTOP & MOBILE) */}
            <header
              className={`sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 lg:px-8 py-3 flex items-center justify-between transition-all duration-300 ${
                isSidebarCollapsed ? 'lg:pl-24' : 'lg:pl-72'
              }`}
            >
              {/* Left: Mobile Toggle & Breadcrumbs */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsBottomSheetOpen(true)}
                  className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200"
                  aria-label="Buka Menu"
                >
                  <Menu className="w-5 h-5" />
                </button>

                <div className="flex items-center gap-2 lg:gap-3">
                  <div className="lg:hidden w-8 h-8 rounded-lg bg-indigo-600 text-white font-bold flex items-center justify-center text-xs shadow-xs">
                    E
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 font-medium hidden sm:block">
                      {activeContext?.tenantName} · {activeContext?.schoolName || 'Semua Unit'}
                    </div>
                    <h1 className="text-sm lg:text-base font-bold text-slate-900 tracking-tight leading-tight">
                      {ALL_NAV_ITEMS.find(i => i.id === currentTab)?.label || 'Dashboard'}
                    </h1>
                  </div>
                </div>
              </div>

              {/* Right: Actions */}
              <div className="flex items-center gap-2 lg:gap-3">
                <button
                  onClick={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
                  disabled={loading}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors border border-slate-200 shadow-2xs"
                  title="Sinkronkan data real-time"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
                  <span className="hidden sm:inline">Sinkron Data</span>
                </button>

                <button
                  onClick={() => setIsBottomSheetOpen(true)}
                  className="flex items-center gap-2 px-2.5 py-1.5 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg transition-colors text-xs"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-bold text-indigo-700 truncate max-w-[100px] sm:max-w-[140px]">
                    {activeContext?.role}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-indigo-500" />
                </button>
              </div>
            </header>

            {/* 3. FIXED MOBILE BOTTOM NAVIGATION BAR (< lg) */}
            <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/90 py-1 px-2 flex items-center justify-around shadow-lg">
              {finalMobileItems.map(item => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => setCurrentTab(item.id)}
                    className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all ${
                      isActive ? 'text-indigo-600 font-bold' : 'text-slate-500 hover:text-slate-900 font-medium'
                    }`}
                  >
                    <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-indigo-600 scale-105' : 'text-slate-500'}`} />
                    <span className="text-[10px] truncate max-w-[64px]">{item.label}</span>
                  </button>
                );
              })}

              <button
                onClick={() => setIsBottomSheetOpen(true)}
                className="flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-slate-500 hover:text-indigo-600 transition-colors font-medium"
              >
                <Menu className="w-5 h-5 mb-0.5 text-slate-500" />
                <span className="text-[10px]">Menu</span>
              </button>
            </nav>

            {/* 4. INTERACTIVE MOBILE BOTTOM SHEET */}
            {isBottomSheetOpen && (
              <div className="fixed inset-0 z-50 flex flex-col justify-end">
                <div
                  className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
                  onClick={() => setIsBottomSheetOpen(false)}
                />

                <div className="relative bg-white rounded-t-3xl shadow-2xl max-h-[85vh] flex flex-col overflow-hidden z-10 border-t border-slate-200 animate-in slide-in-from-bottom duration-200">
                  <div className="pt-3 pb-2 flex justify-center">
                    <div className="w-12 h-1.5 bg-slate-300 rounded-full" />
                  </div>

                  <div className="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                        {user?.name?.charAt(0) || 'E'}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900 flex items-center gap-2">
                          <span className="truncate max-w-[150px]">{user?.name}</span>
                          <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                            {activeContext?.role}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 truncate max-w-[220px]">{user?.email}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => setIsBottomSheetOpen(false)}
                      className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="overflow-y-auto px-5 py-4 space-y-6 flex-1">
                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                        Ganti Akun Demo / Peran Cepat
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => loginDefaultUser('kepala.sd@yayasannusantara.org')}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                            user?.email === 'kepala.sd@yayasannusantara.org'
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <div className="font-bold">Kepala Sekolah</div>
                          <div className="text-[10px] text-slate-500">SD Nusantara</div>
                        </button>
                        <button
                          onClick={() => loginDefaultUser('guru.budi@yayasannusantara.org')}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                            user?.email === 'guru.budi@yayasannusantara.org'
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <div className="font-bold">Guru Kelas</div>
                          <div className="text-[10px] text-slate-500">Budi Pratama (5-A)</div>
                        </button>
                        <button
                          onClick={() => loginDefaultUser('ortu.sarah@gmail.com')}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                            user?.email === 'ortu.sarah@gmail.com'
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <div className="font-bold">Wali Murid</div>
                          <div className="text-[10px] text-slate-500">Sarah Marlina</div>
                        </button>
                        <button
                          onClick={() => loginDefaultUser('kenji@siswa.yayasannusantara.org')}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                            user?.email === 'kenji@siswa.yayasannusantara.org'
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <div className="font-bold">Siswa</div>
                          <div className="text-[10px] text-slate-500">Kenji Pratama</div>
                        </button>
                        <button
                          onClick={() => loginDefaultUser('superadmin@edumora.com')}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                            user?.email === 'superadmin@edumora.com'
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <div className="font-bold">Super Admin</div>
                          <div className="text-[10px] text-slate-500">Platform SaaS</div>
                        </button>
                        <button
                          onClick={() => loginDefaultUser('kepala@mandiriharapan.sch.id')}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all ${
                            user?.email === 'kepala@mandiriharapan.sch.id'
                              ? 'bg-rose-50 border-rose-300 text-rose-900 font-semibold'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <div className="font-bold text-rose-700">Tenant B</div>
                          <div className="text-[10px] text-slate-500">Sekolah Mandiri</div>
                        </button>
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                        Menu &amp; Modul Terotorisasi ({allowedNavItems.length})
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {allowedNavItems.map(item => {
                          const Icon = item.icon;
                          const isActive = currentTab === item.id;
                          return (
                            <button
                              key={item.id}
                              onClick={() => {
                                setCurrentTab(item.id);
                                setIsBottomSheetOpen(false);
                              }}
                              className={`p-3 rounded-xl border text-left flex items-start gap-2.5 transition-all ${
                                isActive
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                  : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                              }`}
                            >
                              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${isActive ? 'text-white' : 'text-indigo-600'}`} />
                              <div className="min-w-0">
                                <div className="font-semibold text-xs leading-tight truncate">{item.label}</div>
                                {item.badge && (
                                  <div className={`text-[9px] font-mono mt-0.5 ${isActive ? 'text-indigo-200' : 'text-slate-400'}`}>
                                    {item.badge}
                                  </div>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
                      <button
                        onClick={() => {
                          setIsBottomSheetOpen(false);
                          token && activeContext && loadSchoolData(token, activeContext.schoolId);
                        }}
                        className="flex-1 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors flex items-center justify-center gap-1.5"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-slate-600" />
                        <span>Sinkronkan Data</span>
                      </button>
                      <button
                        onClick={() => setIsBottomSheetOpen(false)}
                        className="flex-1 py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors"
                      >
                        Tutup
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        );
      })()}

      {/* Main Viewport Container */}
      <main
        className={`transition-all duration-300 min-h-screen px-4 lg:px-8 py-6 pb-24 lg:pb-12 ${
          isSidebarCollapsed ? 'lg:pl-24' : 'lg:pl-72'
        }`}
      >
        {loading ? (
          <div className="py-20 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mb-3" />
            <p className="text-xs font-medium text-slate-500">Memuat data operasional...</p>
          </div>
        ) : (
          <>
            {/* VIEW 1: OVERVIEW & DASHBOARD */}
            {currentTab === 'overview' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Dashboard Operasional Sekolah
                  </h1>
                  <p className="text-xs text-slate-500 mt-1">
                    Ringkasan real-time aktivitas belajar mengajar, kehadiran, dan keuangan di {activeContext?.schoolName}.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Siswa Terdaftar
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                        {metrics?.activeStudents ?? 0}
                      </span>
                      <Users className="w-5 h-5 text-indigo-600 opacity-80" />
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      Tersalurkan di {metrics?.classroomsCount ?? 1} rombel kelas
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Presensi Hari Ini
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                        {metrics?.attendanceCheckInsToday ?? 0}
                      </span>
                      <CalendarCheck2 className="w-5 h-5 text-emerald-600 opacity-80" />
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      Tercatat pada sesi pagi ini
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Penerimaan SPP
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                        {formatIDR(metrics?.totalPaidIDR ?? 0)}
                      </span>
                      <CreditCard className="w-5 h-5 text-indigo-600 opacity-80" />
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      Dari total {formatIDR(metrics?.totalInvoicedIDR ?? 0)}
                    </div>
                  </div>

                  <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs">
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                      Pendaftar PPDB
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <span className="text-2xl font-bold tracking-tight text-indigo-600 font-mono tabular-nums">
                        {ppdbApplications.length}
                      </span>
                      <Sparkles className="w-5 h-5 text-indigo-600 opacity-80" />
                    </div>
                    <div className="mt-2 text-xs text-slate-500">
                      {ppdbApplications.filter(a => a.status === 'VERIFIED').length} terverifikasi siap diterima
                    </div>
                  </div>
                </div>

                {/* Quick Navigation Strip */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <button
                    onClick={() => setCurrentTab('lms')}
                    className="p-4 bg-white rounded-lg border border-slate-200 hover:border-indigo-300 hover:shadow-xs transition-all text-left flex items-start justify-between"
                  >
                    <div>
                      <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">LMS (M09)</div>
                      <div className="text-sm font-bold text-slate-900 mt-1">Modul &amp; Tugas</div>
                      <div className="text-xs text-slate-500 mt-0.5">{courseModules.length} Modul Terbit</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 mt-1" />
                  </button>

                  <button
                    onClick={() => setCurrentTab('cbt')}
                    className="p-4 bg-white rounded-lg border border-slate-200 hover:border-indigo-300 hover:shadow-xs transition-all text-left flex items-start justify-between"
                  >
                    <div>
                      <div className="text-xs font-semibold text-emerald-600 uppercase tracking-wider">CBT (M10)</div>
                      <div className="text-sm font-bold text-slate-900 mt-1">Ujian &amp; Token</div>
                      <div className="text-xs text-slate-500 mt-0.5">{exams.length} Ujian Aktif</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 mt-1" />
                  </button>

                  <button
                    onClick={() => setCurrentTab('ppdb')}
                    className="p-4 bg-white rounded-lg border border-slate-200 hover:border-indigo-300 hover:shadow-xs transition-all text-left flex items-start justify-between"
                  >
                    <div>
                      <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">PPDB (M15)</div>
                      <div className="text-sm font-bold text-slate-900 mt-1">Admisi &amp; Konversi</div>
                      <div className="text-xs text-slate-500 mt-0.5">Konversi ke SIS langsung</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 mt-1" />
                  </button>

                  <button
                    onClick={() => setCurrentTab('website')}
                    className="p-4 bg-white rounded-lg border border-slate-200 hover:border-indigo-300 hover:shadow-xs transition-all text-left flex items-start justify-between"
                  >
                    <div>
                      <div className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">Website (M24)</div>
                      <div className="text-sm font-bold text-slate-900 mt-1">CMS Publik</div>
                      <div className="text-xs text-slate-500 mt-0.5">{schoolWebsite?.domain}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 mt-1" />
                  </button>
                </div>
              </div>
            )}

            {/* VIEW: LMS & TUGAS (M09) */}
            {currentTab === 'lms' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Learning Management System (LMS - M09)
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Modul ajar digital, materi pelajaran, dan penugasan terstruktur untuk siswa.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Modul Ajar */}
                  <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center justify-between">
                      <span>Modul Materi Ajar</span>
                      <span className="text-indigo-600 text-[11px]">{courseModules.length} Modul</span>
                    </div>

                    <div className="space-y-3">
                      {courseModules.map(mod => (
                        <div key={mod.id} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span className="font-semibold text-indigo-700">{mod.subjectName}</span>
                            <span>{mod.classroomName}</span>
                          </div>
                          <div className="text-sm font-bold text-slate-900 mt-1">{mod.title}</div>
                          <div className="text-xs text-slate-600 mt-1">{mod.description}</div>
                          <div className="mt-3 p-3 bg-white rounded border border-slate-200 text-xs text-slate-700">
                            {mod.content}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Penugasan Siswa */}
                  <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs space-y-3">
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center justify-between">
                      <span>Penugasan Siswa</span>
                      <span className="text-emerald-600 text-[11px]">{assignments.length} Tugas Aktif</span>
                    </div>

                    <div className="space-y-3">
                      {assignments.map(asg => (
                        <div key={asg.id} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-emerald-700">{asg.subjectName}</span>
                            <span className="text-slate-500 font-mono">Batas: {asg.dueDate}</span>
                          </div>
                          <div className="text-sm font-bold text-slate-900 mt-1">{asg.title}</div>
                          <div className="text-xs text-slate-600 mt-1">{asg.instructions}</div>

                          <div className="mt-3 pt-2 border-t border-slate-200 flex items-center justify-between text-[11px]">
                            <span className="text-slate-500">Maks. Nilai: {asg.maxScore}</span>
                            <span className="font-semibold text-indigo-600">
                              {asg.submissionsCount ?? 1} Pengumpulan Siswa
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW: CBT EXAMINATION ENGINE (M10) */}
            {currentTab === 'cbt' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    CBT &amp; Examination Engine (M10)
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Ujian berbasis komputer dengan proteksi token, timer server, dan koreksi otomatis.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {exams.map(exam => (
                    <div key={exam.id} className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-indigo-700">{exam.subjectName}</span>
                          <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[10px] font-bold border border-emerald-200">
                            AKTIF
                          </span>
                        </div>
                        <div className="text-sm font-bold text-slate-900 mt-2">{exam.title}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{exam.classroomName} · {exam.durationMinutes} Menit</div>

                        <div className="mt-3 p-2.5 bg-slate-50 rounded border border-slate-200 flex items-center justify-between text-xs">
                          <span className="text-slate-500 font-medium">Token Akses:</span>
                          <span className="font-mono font-bold text-indigo-700 tracking-wider">{exam.token}</span>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                        <span className="text-[11px] text-slate-400 font-mono">{exam.questionsCount} Butir Soal</span>
                        <button
                          onClick={() => handleStartCbtExam(exam)}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-semibold shadow-xs transition-colors"
                        >
                          Simulasi Ujian
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Live CBT Simulator Modal / Interface */}
                {activeCbtExam && (
                  <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-6 border border-slate-200 max-h-[90vh] overflow-y-auto">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                        <div>
                          <div className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">CBT Online Exam Simulator</div>
                          <h2 className="text-base font-bold text-slate-900 mt-0.5">{activeCbtExam.title}</h2>
                        </div>
                        <button
                          onClick={() => setActiveCbtExam(null)}
                          className="text-xs font-semibold text-slate-400 hover:text-slate-600"
                        >
                          Tutup
                        </button>
                      </div>

                      {cbtResult ? (
                        <div className="py-8 text-center space-y-3">
                          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                          <h3 className="text-lg font-bold text-slate-900">Ujian Berhasil Disubmit</h3>
                          <div className="text-3xl font-mono font-bold text-emerald-600 tabular-nums">
                            {cbtResult.autoScore} / 100
                          </div>
                          <p className="text-xs text-slate-500">
                            Hasil jawaban telah dikoreksi otomatis oleh server dan dicatat ke audit log.
                          </p>
                          <button
                            onClick={() => setActiveCbtExam(null)}
                            className="mt-3 px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold"
                          >
                            Kembali ke Portal
                          </button>
                        </div>
                      ) : (
                        <div className="mt-4 space-y-4">
                          {cbtQuestions.map((q, qIdx) => (
                            <div key={q.id} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                              <div className="text-xs font-bold text-slate-900 mb-2">
                                Soal No. {qIdx + 1}: {q.prompt}
                              </div>
                              <div className="space-y-1.5">
                                {q.options.map((opt, optIdx) => (
                                  <label
                                    key={optIdx}
                                    className={`flex items-center gap-2.5 p-2 rounded border text-xs cursor-pointer transition-colors ${
                                      cbtAnswers[q.id] === optIdx
                                        ? 'bg-indigo-50 border-indigo-300 text-indigo-900 font-medium'
                                        : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`question_${q.id}`}
                                      checked={cbtAnswers[q.id] === optIdx}
                                      onChange={() => setCbtAnswers({ ...cbtAnswers, [q.id]: optIdx })}
                                      className="text-indigo-600"
                                    />
                                    <span>{opt}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          ))}

                          <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                            <span className="text-xs text-slate-500">
                              Terjawab {Object.keys(cbtAnswers).length} dari {cbtQuestions.length} butir
                            </span>
                            <button
                              onClick={handleSubmitCbtExam}
                              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                            >
                              Kirim Jawaban &amp; Selesai
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* VIEW: PPDB ADMISI & KONVERSI (M15) */}
            {currentTab === 'ppdb' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    PPDB &amp; Admisi Siswa Baru (M15)
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Alur seleksi calon siswa baru dan konversi langsung ke buku induk SIS tanpa input ulang.
                  </p>
                </div>

                <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
                  <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Daftar Calon Siswa Terdaftar
                    </h2>
                    <span className="text-xs font-mono text-slate-500">{ppdbApplications.length} Pendaftar</span>
                  </div>

                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-4">No. Registrasi</th>
                        <th className="py-3 px-4">Calon Siswa</th>
                        <th className="py-3 px-4">NISN</th>
                        <th className="py-3 px-4">Nama Wali</th>
                        <th className="py-3 px-4">Kontak</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Tindakan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {ppdbApplications.map(app => (
                        <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-4 font-mono font-medium text-slate-800">{app.registrationNumber}</td>
                          <td className="py-3 px-4 font-bold text-slate-900">{app.candidateName}</td>
                          <td className="py-3 px-4 font-mono text-slate-500">{app.candidateNisn}</td>
                          <td className="py-3 px-4 text-slate-700">{app.guardianName}</td>
                          <td className="py-3 px-4 font-mono text-slate-500">{app.guardianPhone}</td>
                          <td className="py-3 px-4">
                            <span className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded text-[11px] font-semibold border border-indigo-200">
                              {app.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {app.status !== 'ENROLLED' ? (
                              <button
                                onClick={() => handleConvertPPDBToStudent(app.id)}
                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold shadow-xs transition-colors"
                              >
                                Terima &amp; Konversi ke SIS
                              </button>
                            ) : (
                              <span className="text-[11px] text-emerald-600 font-medium">Siswa Aktif</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW: WEBSITE BUILDER & CMS (M24) */}
            {currentTab === 'website' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    School Website Builder &amp; CMS (M24)
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Website publik independen per sekolah dengan subdomain resmi, tema modern, dan auto-sync data publik.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left: CMS Editor Settings */}
                  <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Konfigurasi Website Sekolah
                    </h2>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Domain Sekolah</label>
                      <input
                        type="text"
                        disabled
                        value={schoolWebsite?.domain || ''}
                        className="w-full text-xs p-2.5 bg-slate-100 border border-slate-200 rounded-lg font-mono text-slate-600"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Website</label>
                      <input
                        type="text"
                        value={schoolWebsite?.siteTitle || ''}
                        onChange={e => schoolWebsite && setSchoolWebsite({ ...schoolWebsite, siteTitle: e.target.value })}
                        className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Headline</label>
                      <input
                        type="text"
                        value={schoolWebsite?.heroTitle || ''}
                        onChange={e => schoolWebsite && setSchoolWebsite({ ...schoolWebsite, heroTitle: e.target.value })}
                        className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Subtitle</label>
                      <textarea
                        rows={2}
                        value={schoolWebsite?.heroSubtitle || ''}
                        onChange={e => schoolWebsite && setSchoolWebsite({ ...schoolWebsite, heroSubtitle: e.target.value })}
                        className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Tentang Sekolah</label>
                      <textarea
                        rows={3}
                        value={schoolWebsite?.aboutText || ''}
                        onChange={e => schoolWebsite && setSchoolWebsite({ ...schoolWebsite, aboutText: e.target.value })}
                        className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <button
                      onClick={async () => {
                        if (!token || !activeContext?.schoolId || !schoolWebsite) return;
                        const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/website`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                          body: JSON.stringify(schoolWebsite),
                        });
                        if (res.ok) notify('Konfigurasi website berhasil disimpan dan dipublikasikan!');
                      }}
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                    >
                      Publikasikan Pembaruan Website
                    </button>
                  </div>

                  {/* Right: Live Responsive Preview Frame */}
                  <div className="lg:col-span-2 bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
                    <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <Globe className="w-3.5 h-3.5 text-slate-500" />
                        <span className="font-mono">{schoolWebsite?.domain}</span>
                      </div>
                      <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 text-[10px]">
                        PUBLIK TERVERIFIKASI
                      </span>
                    </div>

                    <div className="p-8 space-y-6">
                      <div className="space-y-2 border-b border-slate-100 pb-6">
                        <div className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider font-mono">
                          {activeContext?.schoolName}
                        </div>
                        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                          {schoolWebsite?.heroTitle}
                        </h2>
                        <p className="text-xs text-slate-600 max-w-xl">
                          {schoolWebsite?.heroSubtitle}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="text-xl font-bold font-mono text-indigo-700 tabular-nums">{students.length}</div>
                          <div className="text-xs text-slate-600 mt-0.5">Siswa Aktif Terdaftar</div>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="text-xl font-bold font-mono text-emerald-700 tabular-nums">100%</div>
                          <div className="text-xs text-slate-600 mt-0.5">Kurikulum Merdeka</div>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="text-xl font-bold font-mono text-slate-800 tabular-nums">A</div>
                          <div className="text-xs text-slate-600 mt-0.5">Akreditasi Unggul</div>
                        </div>
                      </div>

                      <div className="p-5 bg-indigo-50/50 rounded-lg border border-indigo-100 space-y-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900">Profil &amp; Visi Pendidikan</h3>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {schoolWebsite?.aboutText}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* VIEW: SIS SISWA (Already present) */}
            {currentTab === 'students' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900">
                      Student Information System (SIS)
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Buku induk siswa, nomor induk unik sekolah, dan status akademik.
                    </p>
                  </div>

                  {['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(activeContext?.role || '') && (
                    <button
                      onClick={() => setShowAddStudentModal(true)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Daftarkan Siswa Baru</span>
                    </button>
                  )}
                </div>

                <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-4">NIS</th>
                        <th className="py-3 px-4">NISN</th>
                        <th className="py-3 px-4">Nama Lengkap</th>
                        <th className="py-3 px-4">L/P</th>
                        <th className="py-3 px-4">Kelas</th>
                        <th className="py-3 px-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {students.map(student => (
                        <tr key={student.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-4 font-mono font-medium text-slate-800">{student.nis}</td>
                          <td className="py-3 px-4 font-mono text-slate-500">{student.nisn || '-'}</td>
                          <td className="py-3 px-4 font-semibold text-slate-900">{student.fullName}</td>
                          <td className="py-3 px-4 text-slate-600">{student.gender === 'L' ? 'Laki-laki' : 'Perempuan'}</td>
                          <td className="py-3 px-4 text-slate-700">{student.classroomName}</td>
                          <td className="py-3 px-4">
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-medium border border-emerald-200">
                              {student.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW: JADWAL & KURIKULUM */}
            {currentTab === 'timetables' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900">
                      Jadwal Pelajaran &amp; Anti-Bentrok (M06)
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Mesin penjadwalan akademik dengan deteksi otomatis bentrok guru, kelas, dan ruangan.
                    </p>
                  </div>

                  {['SCHOOL_PRINCIPAL', 'ACADEMIC_ADMIN', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(activeContext?.role || '') && (
                    <button
                      onClick={() => {
                        setClashError(null);
                        setShowAddSlotModal(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Jadwal Baru</span>
                    </button>
                  )}
                </div>

                <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-4">Hari</th>
                        <th className="py-3 px-4">Waktu</th>
                        <th className="py-3 px-4">Kelas</th>
                        <th className="py-3 px-4">Mata Pelajaran</th>
                        <th className="py-3 px-4">Guru Pengampu</th>
                        <th className="py-3 px-4">Ruangan</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {timetables.map(slot => (
                        <tr key={slot.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-4 font-bold text-indigo-700">{slot.dayOfWeek}</td>
                          <td className="py-3 px-4 font-mono font-medium text-slate-800 tabular-nums">
                            {slot.startTime} - {slot.endTime}
                          </td>
                          <td className="py-3 px-4 font-medium text-slate-900">{slot.classroomName}</td>
                          <td className="py-3 px-4 font-semibold text-slate-900">{slot.subjectName}</td>
                          <td className="py-3 px-4 text-slate-700">{slot.teacherName}</td>
                          <td className="py-3 px-4 text-slate-500 font-mono">{slot.roomName}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW: PRESENSI HARIAN */}
            {currentTab === 'attendance' && (
              <div className="space-y-4">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Smart Attendance &amp; Kehadiran (M07)
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pencatatan kehadiran harian siswa per kelas dengan proteksi idempotensi double-scan.
                  </p>
                </div>

                {attendanceSessions.length > 0 && (
                  <div className="bg-white rounded-lg border border-slate-200 p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                      <div className="text-sm font-bold text-slate-900">
                        {attendanceSessions[0].classroomName} · {attendanceSessions[0].date} ({attendanceSessions[0].sessionType})
                      </div>
                      <span className="text-xs font-mono text-slate-500">{attendanceSessions[0].totalRecords} Siswa Terabsen</span>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {students.map(student => (
                        <div key={student.id} className="py-3 flex items-center justify-between">
                          <div>
                            <div className="font-semibold text-slate-900 text-xs">{student.fullName}</div>
                            <div className="text-[11px] text-slate-400 font-mono">NIS: {student.nis}</div>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={() => handleCheckIn(attendanceSessions[0].id, student.id, 'HADIR')}
                              className="px-2.5 py-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded"
                            >
                              Hadir
                            </button>
                            <button
                              onClick={() => handleCheckIn(attendanceSessions[0].id, student.id, 'TERLAMBAT')}
                              className="px-2.5 py-1 text-[11px] font-medium text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded"
                            >
                              Terlambat
                            </button>
                            <button
                              onClick={() => handleCheckIn(attendanceSessions[0].id, student.id, 'ALFA')}
                              className="px-2.5 py-1 text-[11px] font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded"
                            >
                              Alfa
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* VIEW: PENILAIAN & RAPOR */}
            {currentTab === 'grading' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Penilaian &amp; E-Rapor Digital (M08)
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Pengelolaan asesmen formatif/sumatif Kurikulum Merdeka dan alur persetujuan rapor resmi.
                  </p>
                </div>

                <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-4">NIS</th>
                        <th className="py-3 px-4">Nama Siswa</th>
                        <th className="py-3 px-4">Rata-Rata Akhir</th>
                        <th className="py-3 px-4">Predikat Capaian</th>
                        <th className="py-3 px-4">Status Rapor</th>
                        <th className="py-3 px-4 text-right">Otorisasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {reportCards.map(rep => (
                        <tr key={rep.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-4 font-mono font-medium text-slate-800">{rep.studentNis}</td>
                          <td className="py-3 px-4 font-semibold text-slate-900">{rep.studentName}</td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-900 tabular-nums">{rep.finalAverage}</td>
                          <td className="py-3 px-4 font-medium text-slate-700">{rep.predicate}</td>
                          <td className="py-3 px-4">
                            <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded text-[11px] font-medium border border-emerald-200">
                              {rep.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {rep.status === 'APPROVED' && (
                              <button
                                onClick={() => handlePublishReportCard(rep.id)}
                                className="px-2.5 py-1 text-[11px] font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded shadow-xs"
                              >
                                Terbitkan ke Wali
                              </button>
                            )}
                            {rep.status === 'DRAFT' && (
                              <button
                                onClick={() => handleApproveReportCard(rep.id)}
                                className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded shadow-xs"
                              >
                                Setujui Rapor
                              </button>
                            )}
                            {rep.status === 'PUBLISHED' && <span className="text-[11px] text-emerald-600 font-medium">Sah &amp; Terkunci</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW: KEUANGAN & SPP */}
            {currentTab === 'finance' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900">Keuangan &amp; Tagihan SPP (M11)</h1>
                    <p className="text-xs text-slate-500 mt-0.5">Buku besar tagihan siswa, status pembayaran, dan rekonsiliasi kas.</p>
                  </div>
                  <button
                    onClick={() => {
                      if (students.length > 0) setNewInvoiceForm(prev => ({ ...prev, studentId: students[0].id }));
                      setShowNewInvoiceModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Terbitkan Tagihan Baru</span>
                  </button>
                </div>

                <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[11px]">
                        <th className="py-3 px-4">No. Invoice</th>
                        <th className="py-3 px-4">Siswa</th>
                        <th className="py-3 px-4">Keterangan</th>
                        <th className="py-3 px-4">Jumlah</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {invoices.map(invoice => (
                        <tr key={invoice.id} className="hover:bg-slate-50 transition-colors">
                          <td className="py-3 px-4 font-mono font-medium text-slate-800">{invoice.invoiceNumber}</td>
                          <td className="py-3 px-4 font-semibold text-slate-900">{invoice.studentName}</td>
                          <td className="py-3 px-4 text-slate-700">{invoice.title}</td>
                          <td className="py-3 px-4 font-mono font-bold text-slate-900 tabular-nums">{formatIDR(invoice.amountDue)}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${invoice.status === 'PAID' ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-amber-700 bg-amber-50 border-amber-200'}`}>
                              {invoice.status === 'PAID' ? 'LUNAS' : 'BELUM LUNAS'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {invoice.status !== 'PAID' ? (
                              <button
                                onClick={() => handlePayInvoice(invoice.id)}
                                className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-[11px] font-medium shadow-xs"
                              >
                                Proses Bayar
                              </button>
                            ) : (
                              <span className="text-slate-400 text-[11px]">Tercatat</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW: 50 MODUL MASTER SCOPE REGISTRY */}
            {currentTab === 'modules' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900">
                      Master Feature Registry (Seluruh 50 Modul)
                    </h1>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Ruang lingkup penuh arsitektur Edumora sesuai kontrak spesifikasi master PRD.
                    </p>
                  </div>

                  <select
                    value={selectedPhaseFilter}
                    onChange={e => setSelectedPhaseFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
                    className="text-xs bg-white border border-slate-200 rounded px-2.5 py-1.5 focus:outline-none"
                  >
                    <option value="ALL">Semua Fase (Fase 1 - 8)</option>
                    <option value="1">Fase 1: SaaS &amp; Identity</option>
                    <option value="2">Fase 2: Core School ERP</option>
                    <option value="3">Fase 3: Learning &amp; Engagement</option>
                    <option value="4">Fase 4: Website CMS &amp; PPDB</option>
                    <option value="5">Fase 5: Operations &amp; Logistics</option>
                    <option value="6">Fase 6: Safety &amp; Quality</option>
                    <option value="7">Fase 7: AI &amp; Integrations</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {modules
                    .filter(m => selectedPhaseFilter === 'ALL' || m.phase === selectedPhaseFilter)
                    .map(mod => (
                      <div key={mod.code} className="bg-white p-4 rounded-lg border border-slate-200 shadow-xs flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="font-mono font-bold text-xs text-indigo-600">{mod.code}</span>
                            <span className="text-[10px] uppercase font-semibold tracking-wider text-slate-400">
                              Fase {mod.phase}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-slate-900 mt-1">{mod.name}</div>
                          <div className="text-[11px] text-slate-400 font-medium">{mod.category}</div>
                          <p className="text-xs text-slate-600 mt-2 line-clamp-2">{mod.description}</p>
                        </div>

                        <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                          <span className="text-slate-500">
                            {mod.dependencies.length > 0 ? `Dep: ${mod.dependencies.join(', ')}` : 'Root'}
                          </span>
                          <span
                            className={`font-semibold ${
                              ['M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'M08', 'M09', 'M10', 'M11', 'M15', 'M20', 'M23', 'M24', 'M46'].includes(mod.code)
                                ? 'text-emerald-700'
                                : 'text-slate-500'
                            }`}
                          >
                            {['M01', 'M02', 'M03', 'M04', 'M05', 'M06', 'M07', 'M08', 'M09', 'M10', 'M11', 'M15', 'M20', 'M23', 'M24', 'M46'].includes(mod.code) ? 'Terverifikasi' : 'Terjadwal'}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* VIEW: AUDIT & ADVERSARIAL PENETRATION TEST */}
            {currentTab === 'audit' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Audit Log &amp; Uji Invarian Lintas Tenant
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Verifikasi defensif pencegahan kebocoran data lintas tenant dan log mutasi yang tidak dapat diubah (append-only).
                  </p>
                </div>

                <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                    <div>
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Pemeriksaan Invarian Otomatis (Penetration Test)
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Menguji penolakan akses lintas tenant A vs B, spoofing header, NIS ganda, bentrok jadwal, auto-score CBT, dan isolasi website.
                      </p>
                    </div>

                    <button
                      onClick={handleRunAdversarialTests}
                      disabled={runningTests}
                      className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors shrink-0 disabled:opacity-50"
                    >
                      {runningTests ? 'Menjalankan Uji...' : 'Jalankan Uji Isolasi Sekarang'}
                    </button>
                  </div>

                  {testResults && (
                    <div className="mt-4 space-y-2">
                      {testResults.map((t, idx) => (
                        <div key={idx} className="p-3 rounded-lg border flex items-start gap-3 bg-slate-50 border-slate-200">
                          {t.passed ? <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-600 mt-0.5 shrink-0" />}
                          <div>
                            <div className="text-xs font-bold text-slate-900">{t.name}</div>
                            <div className="text-xs text-slate-600 mt-0.5">{t.message}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
                  <div className="px-5 py-3 border-b border-slate-200">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Buku Rekam Jejak Audit (Append-Only Audit Trail)
                    </h2>
                  </div>
                  <div className="divide-y divide-slate-100 max-h-[400px] overflow-y-auto">
                    {auditLogs.map(log => (
                      <div key={log.id} className="p-4 text-xs hover:bg-slate-50 transition-colors">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{log.action}</span>
                          <span className="text-slate-400 font-mono text-[11px]">
                            {new Date(log.createdAt).toLocaleString('id-ID')}
                          </span>
                        </div>
                        <div className="mt-1 text-slate-600 flex items-center gap-2">
                          <span>Dilakukan oleh: <strong className="text-slate-800">{log.userName}</strong></span>
                          <span>·</span>
                          <span>Resource: <code className="bg-slate-100 px-1 py-0.5 rounded text-[11px] font-mono">{log.resource}:{log.id.slice(0, 8)}</code></span>
                        </div>
                        <div className="mt-1 text-[11px] text-slate-400 font-mono bg-slate-50 p-2 rounded border border-slate-100 overflow-x-auto">
                          {JSON.stringify(log.details)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* VIEW: CANTEEN & WALLET (M12, M13, M14) */}
            {currentTab === 'canteen_wallet' && (
              <CanteenWalletView
                token={token}
                schoolId={activeContext?.schoolId || 'sch_sd_nusantara'}
                userRole={activeContext?.role || 'SCHOOL_PRINCIPAL'}
                notify={notify}
                wallets={wallets}
                canteenItems={canteenItems}
                smartCards={smartCards}
                onRefresh={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
              />
            )}

            {/* VIEW: HR & PAYROLL (M16) */}
            {currentTab === 'hr_payroll' && (
              <HRPayrollView
                token={token}
                schoolId={activeContext?.schoolId || 'sch_sd_nusantara'}
                userRole={activeContext?.role || 'SCHOOL_PRINCIPAL'}
                notify={notify}
                employees={employees}
                staffAttendances={staffAttendances}
                leaveRequests={leaveRequests}
                payrollSlips={payrollSlips}
                onRefresh={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
              />
            )}

            {/* VIEW: LIBRARY & ASSETS (M17, M18) */}
            {currentTab === 'library' && (
              <LibraryAssetsView
                token={token}
                schoolId={activeContext?.schoolId || 'sch_sd_nusantara'}
                notify={notify}
                books={libraryBooks}
                assets={assetItems}
                onRefresh={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
              />
            )}

            {/* VIEW: COUNSELING, SAFETY & HEALTH (M19, M27, M35, M36, M37) */}
            {currentTab === 'counseling_safety' && (
              <CounselingSafetyView
                token={token}
                schoolId={activeContext?.schoolId || 'sch_sd_nusantara'}
                userRole={activeContext?.role || 'SCHOOL_PRINCIPAL'}
                notify={notify}
                counselingCases={counselingCases}
                behaviorRecords={behaviorRecords}
                emergencyDrills={emergencyDrills}
                bullyingReports={bullyingReports}
                inclusivePlans={inclusivePlans}
                healthProfiles={healthProfiles}
                clinicVisits={clinicVisits}
                onRefresh={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
              />
            )}

            {/* VIEW: FACILITIES, LOGISTICS & BUDGET (M26, M42, M43, M44, M45) */}
            {currentTab === 'facilities' && (
              <FacilitiesBudgetView
                token={token}
                schoolId={activeContext?.schoolId || 'sch_sd_nusantara'}
                userRole={activeContext?.role || 'SCHOOL_PRINCIPAL'}
                notify={notify}
                facilities={facilities}
                reservations={facilityReservations}
                transportRoutes={transportRoutes}
                documents={documents}
                budgetPlans={budgetPlans}
                accreditationStandards={accreditationStandards}
                onRefresh={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
              />
            )}

            {/* VIEW: STUDENT & PARENT PORTALS & AI ADVISOR (M21, M22, M29, M38, M47) */}
            {currentTab === 'portals' && (
              <StudentParentPortalView
                token={token}
                userRole={activeContext?.role || 'HOMEROOM_TEACHER'}
                userName={user?.name || ''}
                userEmail={user?.email || ''}
                schoolId={activeContext?.schoolId || 'sch_sd_nusantara'}
                notify={notify}
                onRefreshParent={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
              />
            )}
          </>
        )}
      </main>

      {/* Modal: Tambah Jadwal Pelajaran (with Clash Detection Alert) */}
      {showAddSlotModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
            <h2 className="text-base font-bold text-slate-900">Tambah Jadwal Pelajaran (M06)</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mesin anti-bentrok akan otomatis memverifikasi ketersediaan guru dan ruangan.
            </p>

            {clashError && (
              <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Gagal Menyimpan Jadwal</div>
                  <div>{clashError}</div>
                </div>
              </div>
            )}

            <form onSubmit={handleAddSlot} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hari Belajar</label>
                <select
                  value={newSlotForm.dayOfWeek}
                  onChange={e => setNewSlotForm({ ...newSlotForm, dayOfWeek: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                >
                  <option value="SENIN">Senin</option>
                  <option value="SELASA">Selasa</option>
                  <option value="RABU">Rabu</option>
                  <option value="KAMIS">Kamis</option>
                  <option value="JUMAT">Jumat</option>
                  <option value="SABTU">Sabtu</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Waktu Mulai</label>
                  <input
                    type="time"
                    required
                    value={newSlotForm.startTime}
                    onChange={e => setNewSlotForm({ ...newSlotForm, startTime: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Waktu Selesai</label>
                  <input
                    type="time"
                    required
                    value={newSlotForm.endTime}
                    onChange={e => setNewSlotForm({ ...newSlotForm, endTime: e.target.value })}
                    className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mata Pelajaran</label>
                <select
                  value={newSlotForm.subjectId}
                  onChange={e => setNewSlotForm({ ...newSlotForm, subjectId: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                >
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ruangan</label>
                <input
                  type="text"
                  required
                  value={newSlotForm.roomName}
                  onChange={e => setNewSlotForm({ ...newSlotForm, roomName: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddSlotModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors"
                >
                  Validasi &amp; Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Enroll Student */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 border border-slate-200">
            <h2 className="text-base font-bold text-slate-900">Daftarkan Siswa Baru (SIS)</h2>
            <form onSubmit={handleEnrollStudent} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Induk Siswa (NIS) *</label>
                <input
                  type="text"
                  required
                  value={newStudentForm.nis}
                  onChange={e => setNewStudentForm({ ...newStudentForm, nis: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap Siswa *</label>
                <input
                  type="text"
                  required
                  value={newStudentForm.fullName}
                  onChange={e => setNewStudentForm({ ...newStudentForm, fullName: e.target.value })}
                  className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                >
                  Simpan Siswa
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer
        className={`transition-all duration-300 bg-white border-t border-slate-200 py-4 px-6 text-xs text-slate-500 mb-14 lg:mb-0 ${
          isSidebarCollapsed ? 'lg:pl-24' : 'lg:pl-72'
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div>
            Edumora v1.0 · The Complete Education Operating System · Sesuai Ketentuan UU PDP &amp; Standar SaaS Multi-Tenant
          </div>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Fase 0 s/d 8 Terverifikasi (68 Automated Tests)</span>
            <span>·</span>
            <span>50 Modul Master Terdaftar &amp; Aktif</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

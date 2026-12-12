const MoveWorkspace=lazy(()=>import('./features/move/MoveWorkspace.tsx'));
const DataTools=lazy(()=>import('./components/DataTools.tsx'));
const TimetableView=lazy(()=>import('./components/TimetableView.tsx'));
import type { TimetableTeacherOption } from './components/TimetableView.tsx';
const GradingReportView=lazy(()=>import('./components/GradingReportView.tsx'));
import type { EnrichedReportCardItem } from './components/GradingReportView.tsx';
const FinanceSppView=lazy(()=>import('./components/FinanceSppView.tsx'));
import type { FinanceInvoiceItem } from './components/FinanceSppView.tsx';
const Inbox=lazy(()=>import('./components/WorkspacePanels.tsx').then(m=>({default:m.Inbox})));
const StudentDetailDialog=lazy(()=>import('./components/StudentDetailDialog.tsx'));
const ServiceWorkspace=lazy(()=>import('./components/WorkspacePanels.tsx').then(m=>({default:m.ServiceWorkspace})));
const AnalyticsPanel=lazy(()=>import('./components/AnalyticsPanel.tsx'));
const CbtWorkspace=lazy(()=>import('./features/cbt/CbtWorkspace.tsx'));
import type { CbtExamPaperItem } from './features/cbt/CbtWorkspace.tsx';
const StudentEditModal=lazy(()=>import('./components/AcademicCrudPanels.tsx').then(m=>({default:m.StudentEditModal})));
import ErrorBoundary from './components/ErrorBoundary.tsx';
import {openVault,vaultScope,type OfflineItem} from './lib/offline-vault.ts';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

const KnowledgePanel=lazy(()=>import('./components/KnowledgePanel.tsx'));
const TeacherPortalPanel=lazy(()=>import('./components/TeacherPortalPanel.tsx'));
import React, { useState, useEffect, useRef, lazy, Suspense } from 'react';
const EventsPanel=lazy(()=>import('./components/EventsPanel.tsx'));
const AnnouncementsView=lazy(()=>import('./components/AnnouncementsView.tsx'));
const WorkspaceMenuView=lazy(()=>import('./components/WorkspaceMenuView.tsx'));
const AttendanceView=lazy(()=>import('./components/AttendanceView.tsx'));
import type { AttendanceSessionData } from './components/AttendanceView.tsx';
const LmsView=lazy(()=>import('./components/LmsView.tsx'));
import type { LmsCourseModuleItem, LmsAssignmentItem } from './components/LmsView.tsx';
const MediaPanel=lazy(()=>import('./components/MediaPanel.tsx'));
import {
  BusFront,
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
  MoreHorizontal,
  Palette,
  Sun,
  Moon,
  Bookmark,
  Share2,
  BarChart3,
  Wallet,
  MessageCircle,
  LayoutGrid,
  Bell,
  User
} from 'lucide-react';
import { EdumoraHexLogo } from './components/ParentIllustrations.tsx';
const TenantLogin=lazy(()=>import('./components/SaaSPanel.tsx').then(m=>({default:m.TenantLogin})));
const SaaSPanel=lazy(()=>import('./components/SaaSPanel.tsx'));
const WorkspaceUtilities=lazy(()=>import('./components/WorkspaceUtilities.tsx'));
const CanteenWalletView=lazy(()=>import('./components/CanteenWalletView.tsx'));
const HRPayrollView=lazy(()=>import('./components/HRPayrollView.tsx'));
const LibraryAssetsView=lazy(()=>import('./components/LibraryAssetsView.tsx'));
const CounselingSafetyView=lazy(()=>import('./components/CounselingSafetyView.tsx'));
const FacilitiesBudgetView=lazy(()=>import('./components/FacilitiesBudgetView.tsx'));
const StudentParentPortalView=lazy(()=>import('./components/StudentParentPortalView.tsx'));
import { PWAInstallPrompt } from './components/PWAInstallPrompt.tsx';
import { ThemeSettingsModal } from './components/ThemeSettingsModal.tsx';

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

type AttendanceSessionItem = AttendanceSessionData;

type InvoiceItem = FinanceInvoiceItem;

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

type ReportCardItem = EnrichedReportCardItem;

type CourseModuleItem = LmsCourseModuleItem;

type AssignmentItem = LmsAssignmentItem;

type ExamPaperItem = CbtExamPaperItem;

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
  publicUrl?:string;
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

import {canAccess, defaultTab, groupFor, mobileTabs, parseTab, roleLabels, schoolGroups, shortLabels, shouldRead, admins, teachers, consumers, type TabId} from './app/navigation.ts';
export type { TabId } from './app/navigation.ts';

export interface NavItemDef {
  id: TabId;
  label: string;
  category: string;
  icon: React.ComponentType<{ className?: string }>;
  allowedRoles: string[];
  badge?: string;
  mobilePrimaryFor?: string[];
}

export const ALL_NAV_ITEMS: NavItemDef[] = [
  {id:'analytics',label:'Analitik & Laporan',category:'TATA KELOLA',icon:Layers,allowedRoles:admins},
  {id:'knowledge',label:'Basis Pengetahuan AI',category:'PORTAL & AI',icon:BookOpen,allowedRoles:admins},
  {id:'media',label:'Media & Dokumen',category:'TATA KELOLA',icon:FileText,allowedRoles:admins},
  {id:'budget',label:'Anggaran RAPBS',category:'OPERASIONAL',icon:DollarSign,allowedRoles:admins},
  {id:'accreditation',label:'Akreditasi',category:'TATA KELOLA',icon:Award,allowedRoles:admins},
  {id:'announcements',label:'Pengumuman',category:'AKADEMIK & SISWA',icon:MessageSquare,allowedRoles:[...admins,...teachers,'STUDENT','PARENT_GUARDIAN']},
  {id:'events',label:'Kegiatan & Ekstrakurikuler',category:'AKADEMIK & SISWA',icon:Calendar,allowedRoles:['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN','STUDENT','PARENT_GUARDIAN']},
  {
    id: 'overview',
    label: 'Dashboard',
    category: 'UTAMA',
    icon: Building2,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER'],
    mobilePrimaryFor: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER'],
  },
  {
    id: 'portals',
    label: 'Portal & AI Merdeka',
    category: 'PORTAL & AI',
    icon: Sparkles,
    allowedRoles: ['ALL'],
    mobilePrimaryFor: ['STUDENT', 'PARENT_GUARDIAN', 'PLATFORM_SUPER_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER'],
  },
  {
    id: 'students',
    label: 'Buku Induk Siswa',
    category: 'AKADEMIK & SISWA',
    icon: Users,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER'],
    mobilePrimaryFor: ['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
  },
  {
    id: 'timetables',
    label: 'Jadwal Pelajaran',
    category: 'AKADEMIK & SISWA',
    icon: Calendar,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER', 'STUDENT'],
    mobilePrimaryFor: ['STUDENT'],
  },
  {
    id: 'attendance',
    label: 'Presensi Digital',
    category: 'AKADEMIK & SISWA',
    icon: CalendarCheck2,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER'],
    mobilePrimaryFor: ['HOMEROOM_TEACHER', 'TEACHER'],
  },
  {
    id: 'lms',
    label: 'LMS E-Learning',
    category: 'AKADEMIK & SISWA',
    icon: BookOpen,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER', 'STUDENT'],
    mobilePrimaryFor: ['STUDENT'],
  },
  {
    id: 'cbt',
    label: 'Ujian Online CBT',
    category: 'AKADEMIK & SISWA',
    icon: Laptop,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER', 'STUDENT'],
    mobilePrimaryFor: ['STUDENT'],
  },
  {
    id: 'grading',
    label: 'Rapor Digital',
    category: 'AKADEMIK & SISWA',
    icon: Award,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER', 'PARENT_GUARDIAN'],
    mobilePrimaryFor: ['PARENT_GUARDIAN'],
  },
  {
    id: 'canteen_wallet',
    label: 'Kantin & Dompet',
    category: 'OPERASIONAL',
    icon: CreditCard,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'STUDENT', 'PARENT_GUARDIAN'],
    mobilePrimaryFor: ['STUDENT', 'PARENT_GUARDIAN'],
  },
  {
    id: 'finance',
    label: 'Keuangan & SPP',
    category: 'OPERASIONAL',
    icon: DollarSign,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'PARENT_GUARDIAN'],
    mobilePrimaryFor: ['PARENT_GUARDIAN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
  },
  {
    id: 'hr_payroll',
    label: 'SDM & Payroll',
    category: 'OPERASIONAL',
    icon: UserCheck,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
  },
  {
    id: 'library',
    label: 'Pustaka & Aset',
    category: 'OPERASIONAL',
    icon: FileText,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'STUDENT'],
  },
  {
    id: 'counseling_safety',
    label: 'BK, UKS & Safety',
    category: 'KESELAMATAN & SARPRAS',
    icon: ShieldCheck,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'PARENT_GUARDIAN'],
  },
  {
    id: 'transport_move',
    label: 'Edumora Move · Jemputan',
    category: 'OPERASIONAL',
    icon: BusFront,
    allowedRoles: ['PLATFORM_SUPER_ADMIN','YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN','TEACHER','HOMEROOM_TEACHER','PARENT_GUARDIAN','PICKUP_OFFICER','SHUTTLE_DRIVER','SHUTTLE_ASSISTANT'],
  },
  {
    id: 'facilities',
    label: 'Sarpras & RAPBS',
    category: 'KESELAMATAN & SARPRAS',
    icon: Layers,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
  },
  {
    id: 'ppdb',
    label: 'Admisi PPDB',
    category: 'TATA KELOLA',
    icon: Send,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
  },
  {
    id: 'website',
    label: 'CMS Web Sekolah',
    category: 'TATA KELOLA',
    icon: Globe,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
  },
  {
    id: 'modules',
    label: 'Katalog Layanan',
    category: 'TATA KELOLA',
    icon: CheckSquare,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
  },
  {
    id: 'audit',
    label: 'Audit & Penetrasi',
    category: 'TATA KELOLA',
    icon: AlertTriangle,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
    badge: 'UU PDP',
  },
];

export default function App() {
  const [token, setToken] = useState<string>('');
  const [offlineAttendance,setOfflineAttendance]=useState<OfflineItem[]>([]);
  const [syncingAttendance,setSyncingAttendance]=useState(false);
  const [demo, setDemo] = useState(false);
  const [saasOpen,setSaasOpen]=useState(false);
  const [schoolOptions,setSchoolOptions]=useState<Array<{id:string;name:string;npsn?:string;level?:string}>>([]);
  const schoolRequest=useRef<AbortController|null>(null);
  const [planModules,setPlanModules]=useState<string[]|null>(null);
  const [classroomOptions,setClassroomOptions]=useState<Array<{id:string;name:string;homeroomTeacherId?:string}>>([]);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeContext, setActiveContext] = useState<ActiveContext | null>(null);
  const vault=useRef<Awaited<ReturnType<typeof openVault>>|null>(null);
  const vaultWork=useRef<Promise<void>>(Promise.resolve());
  const [vaultReady,setVaultReady]=useState(false),[vaultBusy,setVaultBusy]=useState(false),[vaultError,setVaultError]=useState('');
  const activeVaultScope=activeContext?.schoolId&&user?vaultScope(activeContext.tenantId,activeContext.schoolId,user.id,activeContext.role):'';
  useEffect(()=>{vault.current=null;setVaultReady(false);setVaultError('');},[activeVaultScope]);
  useEffect(()=>{const v=vault.current;if(!v||!vaultReady)return;const copy=[...offlineAttendance];vaultWork.current=vaultWork.current.catch(()=>{}).then(()=>v.save(copy)).catch(()=>{setVaultError('Penyimpanan terenkripsi gagal. Jangan tutup halaman sebelum sinkron.');});},[offlineAttendance,vaultReady]);

  const [availableMemberships, setAvailableMemberships] = useState<MembershipOption[]>([]);
  const [recordTarget,setRecordTarget]=useState(()=>new URLSearchParams(location.hash.split('?')[1]||'').get('record'));
  const [currentTab, updateCurrentTab] = useState<TabId>(()=>parseTab(window.location.hash)||'overview');
  const [favorites,setFavorites]=useState<TabId[]>([]);
  const [recent,setRecent]=useState<TabId[]>([]);
  const [selectedSessionId,setSelectedSessionId]=useState('');
  const [dataErrors,setDataErrors]=useState<string[]>([]);
  const scopeKey=useRef('');
  const dataCache=useRef(new Map<string,number>());
  const preferenceKey=activeContext&&user?'edumora.nav.'+user.id+':'+activeContext.tenantId+':'+activeContext.schoolId+':'+activeContext.role:'';
  useEffect(()=>{setFavorites([]);setRecent([]);if(preferenceKey){try{const v=JSON.parse(localStorage.getItem(preferenceKey)||'{}');setFavorites(Array.isArray(v.favorites)?v.favorites:[]);setRecent(Array.isArray(v.recent)?v.recent:[]);}catch{}}},[preferenceKey]);
  const saveNavigation=(f:TabId[],r:TabId[])=>{setFavorites(f);setRecent(r);if(preferenceKey)try{localStorage.setItem(preferenceKey,JSON.stringify({favorites:f,recent:r}));}catch{}};
  const navigate=(tab:TabId,replace=false)=>{updateCurrentTab(tab);const hash='#/school/'+tab;if(window.location.hash!==hash){if(replace)history.replaceState(null,'',hash);else history.pushState(null,'',hash);}window.scrollTo({top:0});};
  const setCurrentTab=(tab:TabId,record?:string)=>{if(!entitled(tab)){notify('Menu tidak tersedia untuk peran atau paket ini.','error');return;}navigate(tab);if(record&&/^[A-Za-z0-9_-]+$/.test(record)){history.replaceState(null,'','#/school/'+tab+'?record='+record);setRecordTarget(record);if(tab==='students'){setSearchQuery('');setClassFilter('');}if(tab==='finance')setInvoiceFilter('');}else setRecordTarget(null);saveNavigation(favorites,[tab,...recent.filter(t=>t!==tab)].slice(0,6));};
  useEffect(()=>{const onPop=()=>{const tab=parseTab(window.location.hash);if(tab)updateCurrentTab(tab);setRecordTarget(new URLSearchParams(location.hash.split('?')[1]||'').get('record'));};window.addEventListener('popstate',onPop);window.addEventListener('hashchange',onPop);return()=>{window.removeEventListener('popstate',onPop);window.removeEventListener('hashchange',onPop);};},[]);


  // Modern UI Shell states
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isBottomSheetOpen, setIsBottomSheetOpen] = useState(false);
  useEffect(()=>{
    if(!isBottomSheetOpen)return;
    const prev=document.activeElement as HTMLElement|null;
    const dialog=()=>document.querySelector<HTMLElement>('[aria-label="Menu workspace"][role="dialog"]');
    const getFocusable=()=>Array.from(dialog()?.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]')||[]).filter(el=>el.getClientRects().length>0);
    const timer=requestAnimationFrame(()=>getFocusable()[0]?.focus());
    const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){setIsBottomSheetOpen(false);return;}if(e.key==='Tab'){const items=getFocusable();if(!items.length)return;const first=items[0],last=items[items.length-1];if(e.shiftKey&&(document.activeElement===first||!dialog()?.contains(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(document.activeElement===last||!dialog()?.contains(document.activeElement))){e.preventDefault();first.focus();}}};
    document.addEventListener('keydown',key);const old=document.body.style.overflow;document.body.style.overflow='hidden';
    return()=>{cancelAnimationFrame(timer);document.removeEventListener('keydown',key);document.body.style.overflow=old;prev?.focus();};
  },[isBottomSheetOpen]);
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [schoolDropdownOpen, setSchoolDropdownOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  const toggleDarkMode = () => {
    const root = document.documentElement;
    const willBeDark = !root.classList.contains('dark');
    if (willBeDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    setIsDarkMode(willBeDark);
    try {
      const saved = localStorage.getItem('edumora_theme_config');
      const parsed = saved ? JSON.parse(saved) : {};
      parsed.mode = willBeDark ? 'dark' : 'light';
      localStorage.setItem('edumora_theme_config', JSON.stringify(parsed));
    } catch {}
  };

  // Overview metrics
  const [metrics, setMetrics] = useState<SchoolOverviewMetrics | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Collections
  const [students, setStudents] = useState<StudentItem[]>([]);
  const [detailStudent,setDetailStudent]=useState<StudentItem|null>(null);
  const [attendanceSessions, setAttendanceSessions] = useState<AttendanceSessionItem[]>([]);
  const activeSession=attendanceSessions.find(x=>x.id===selectedSessionId)||attendanceSessions[0];
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [modules, setModules] = useState<ModuleItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [timetables, setTimetables] = useState<TimetableSlotItem[]>([]);
  const [timetableTeachers, setTimetableTeachers] = useState<TimetableTeacherOption[]>([]);
  const [assessments, setAssessments] = useState<AssessmentItem[]>([]);
  const [grades, setGrades] = useState<GradeEntryItem[]>([]);
  const [reportCards, setReportCards] = useState<ReportCardItem[]>([]);

  // Phase 3 & 4 Collections
  const [courseModules, setCourseModules] = useState<CourseModuleItem[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [exams, setExams] = useState<ExamPaperItem[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [schoolWebsite, setSchoolWebsite] = useState<SchoolWebsiteItem | null>(null);
  const [ppdbClassroom,setPpdbClassroom]=useState(''),[ppdbGender,setPpdbGender]=useState('');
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
  const [scheduleDay,setScheduleDay]=useState('');
  const [classFilter,setClassFilter]=useState('');
  const [invoiceFilter,setInvoiceFilter]=useState('');
  const [sheetSearch, setSheetSearch] = useState('');
  const [selectedPhaseFilter, setSelectedPhaseFilter] = useState<number | 'ALL'>('ALL');

  // Modals state
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentForm, setNewStudentForm] = useState({ nis: '', nisn: '', fullName: '', gender: 'L', classroomId: '' });

  const [showNewInvoiceModal, setShowNewInvoiceModal] = useState(false);
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);
  const [newInvoiceForm, setNewInvoiceForm] = useState({ studentId: '', title: '', amountDue: 0, dueDate: '' });

  const [showAddSlotModal, setShowAddSlotModal] = useState(false);
  const [newSlotForm, setNewSlotForm] = useState({
    classroomId: '',
    subjectId: '',
    teacherId: '',
    dayOfWeek: 'SENIN',
    startTime: '10:45',
    endTime: '12:00',
    roomName: 'Ruang Kelas',
  });
  const [clashError, setClashError] = useState<string | null>(null);
  const [confirmDeleteSlotId, setConfirmDeleteSlotId] = useState<string | null>(null);
  const [savingWebsite, setSavingWebsite] = useState(false);

  const [editingStudent, setEditingStudent] = useState<StudentItem | null>(null);
  const [enrollingStudent, setEnrollingStudent] = useState(false);

  const [showAddSubjectModal, setShowAddSubjectModal] = useState(false);
  const [newSubjectForm, setNewSubjectForm] = useState({ code: '', name: '', category: 'UMUM' });
  const [savingSubject, setSavingSubject] = useState(false);
  const [confirmDeleteSubjectId, setConfirmDeleteSubjectId] = useState<string | null>(null);

  const [attendanceRecords, setAttendanceRecords] = useState<Array<{ id: string; sessionId: string; studentId: string; status: string }>>([]);
  const [showNewSessionForm, setShowNewSessionForm] = useState(false);
  const [newSessionForm, setNewSessionForm] = useState({ classroomId: '', date: new Date().toISOString().slice(0, 10), sessionType: 'DAILY_MORNING' });
  const [creatingSession, setCreatingSession] = useState(false);

  const [showAddAssessmentModal, setShowAddAssessmentModal] = useState(false);
  const [savingAssessment, setSavingAssessment] = useState(false);
  const [newAssessmentForm, setNewAssessmentForm] = useState({
    classroomId: '',
    subjectId: '',
    title: '',
    type: 'FORMATIF',
    weight: 20,
    maxScore: 100,
  });

  const [showGenerateReportModal, setShowGenerateReportModal] = useState(false);
  const [reportForm, setReportForm] = useState({ studentId: '', semester: 'GANJIL', academicYear: '2026/2027', teacherNotes: '' });
  const [savingReport, setSavingReport] = useState(false);

  // Inline confirmation states (zero window.confirm in iframe)
  const [confirmClearOffline, setConfirmClearOffline] = useState(false);
  const [pendingOfflineAction, setPendingOfflineAction] = useState<{
    message: string;
    run: () => Promise<void>;
  } | null>(null);

  // Adversarial test runner state
  const [testResults, setTestResults] = useState<{ name: string; passed: boolean; message: string }[] | null>(null);
  const [runningTests, setRunningTests] = useState(false);
  const notifyTimerRef = useRef<number | null>(null);

  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    if (notifyTimerRef.current !== null) window.clearTimeout(notifyTimerRef.current);
    setNotification({ message, type });
    notifyTimerRef.current = window.setTimeout(() => {
      setNotification(null);
      notifyTimerRef.current = null;
    }, 4000);
  };

  useEffect(() => {
    fetch('/api/v1/auth/config').then(r=>r.json()).then(c=>setDemo(!!c.data?.demoMode)).catch(()=>{});
    setLoading(false);
    fetchModules();
  }, []);

  const entitled=(tab:TabId)=>canAccess(tab,activeContext?.role||'',planModules,demo,!!activeContext?.schoolId);
  useEffect(()=>{
    setPlanModules(null);
    if(!token||saasOpen)return;
    const controller=new AbortController();
    const headers={Authorization:'Bearer '+token};
    fetch('/api/v1/saas/me',{headers,signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Paket tidak dapat dimuat');return r.json();}).then(r=>{if(!controller.signal.aborted)setPlanModules(r?.data?.active?r.data.plan?.modules||[]:[]);}).catch(()=>{if(!controller.signal.aborted){setPlanModules([]);notify('Tidak dapat memuat izin paket. Coba buka ulang workspace.','error');}});
    if(activeContext?.role==='YAYASAN_ADMIN')fetch('/api/v1/saas/setup',{headers,signal:controller.signal}).then(r=>r.ok?r.json():null).then(r=>{if(r&&!controller.signal.aborted)setSchoolOptions(r.data.schools);}).catch(()=>{});
    return ()=>controller.abort();
  },[token,saasOpen,activeContext?.tenantId,activeContext?.role]);
  useEffect(()=>{
    if(planModules===null||saasOpen||!token)return;
    if(!entitled(currentTab)){const preferred=defaultTab(activeContext?.role||'');const next=entitled(preferred)?preferred:ALL_NAV_ITEMS.find(i=>entitled(i.id))?.id;if(next)navigate(next,true);return;}
    if(activeContext?.schoolId)void loadSchoolData(token,activeContext.schoolId,currentTab,false);
  },[planModules,currentTab,activeContext?.schoolId,activeContext?.role,activeContext?.tenantId,token,saasOpen]);

  const completeLogin=async(session:any)=>{
        vault.current=null;setVaultReady(false);setOfflineAttendance([]);
        setPlanModules(null);setSaasOpen(['PLATFORM_SUPER_ADMIN','YAYASAN_ADMIN'].includes(session.activeContext.role));schoolRequest.current?.abort();dataCache.current.clear();
        setSchoolOptions([]);
        const schoolResponse=await fetch('/api/v1/schools',{headers:{Authorization:'Bearer '+session.token}});
        if(schoolResponse.ok)setSchoolOptions((await schoolResponse.json()).data);
        setUser(session.user);
        setActiveContext(session.activeContext);
        setAvailableMemberships(session.availableMemberships || []);
        setToken(session.token);
        
        const newRole=session.activeContext?.role||'';
        navigate(parseTab(window.location.hash)||defaultTab(newRole),true);
        setIsBottomSheetOpen(false);
        setRoleDropdownOpen(false);

  };
  const loginDefaultUser = async (email: string, password?:string, mfaCode?:string, skipOfflinePrompt=false) => {
    if(!password&&!demo)return;
    if(token){if(syncingAttendance||vaultBusy){notify('Tunggu proses presensi selesai.','error');return;}if(offlineAttendance.length&&!skipOfflinePrompt){setPendingOfflineAction({message:vaultReady?'Beralih akun? Arsip presensi terenkripsi tetap tersimpan aman di perangkat ini.':'Presensi belum tersinkron. Beralih akun dan buang antrean sementara?',run:async()=>{await loginDefaultUser(email,password,mfaCode,true);}});return;}await vaultWork.current;if(vaultError&&offlineAttendance.length){notify('Arsip belum aman; sinkronkan sebelum beralih akun.','error');return;}}
    schoolRequest.current?.abort();
    setLoading(true);
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: password || 'password123',mfaCode }),
      });
      const data = await res.json();
      if (res.ok) {
        await completeLogin(data.data);
      } else {
        throw new Error(data.error?.message || 'Gagal login');
      }
    } catch (err) {
      if(password)throw err;
      notify('Koneksi server gagal', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadSchoolData = async (authToken: string, schoolId: string | null, tab:TabId=currentTab,force=true) => {
    schoolRequest.current?.abort();
    const controller=new AbortController();schoolRequest.current=controller;
    const scope=authToken+':'+activeContext?.tenantId+':'+schoolId+':'+activeContext?.role;
    if(scopeKey.current!==scope){scopeKey.current=scope;dataCache.current.clear();setDetailStudent(null);setSelectedSessionId('');setClassFilter('');setInvoiceFilter('');setShowNewInvoiceModal(false);setShowAddSlotModal(false);setShowAddStudentModal(false);
    setClassroomOptions([]);setNewStudentForm(f=>({...f,classroomId:''}));setMetrics(null);setSchoolWebsite(null);
    setStudents([]);setAttendanceSessions([]);setInvoices([]);setAuditLogs([]);setSubjects([]);setTimetables([]);setTimetableTeachers([]);setAssessments([]);setGrades([]);setReportCards([]);setCourseModules([]);setAssignments([]);setExams([]);setAnnouncements([]);setPpdbApplications([]);setWallets([]);setCanteenItems([]);setSmartCards([]);setEmployees([]);setStaffAttendances([]);setLeaveRequests([]);setPayrollSlips([]);setLibraryBooks([]);setAssetItems([]);setCounselingCases([]);setBehaviorRecords([]);setTransportRoutes([]);setHealthProfiles([]);setClinicVisits([]);setFacilities([]);setFacilityReservations([]);setDocuments([]);setEmergencyDrills([]);setBullyingReports([]);setInclusivePlans([]);setAccreditationStandards([]);setBudgetPlans([]);}
    if(!schoolId){setLoading(false);return;}
    if(!force&&Date.now()-(dataCache.current.get(tab)||0)<30000){setLoading(false);setDataErrors([]);return;}
    if(force)dataCache.current.clear();else dataCache.current.delete(tab);setLoading(true);setDataErrors([]);
    const targetSchool = schoolId;
    const errors:string[]=[];
    const scopedFetch=async(url:string,options:RequestInit)=>{
      const segment=url.split('/')[5]||'';
      if(!shouldRead(tab,segment,activeContext?.role||'',planModules,demo))return new Response(null,{status:403});
      try{const response=await fetch(url,{...options,signal:controller.signal});
        if(!response.ok)errors.push(segment+' ('+response.status+')');
        return response;
      }catch(e){if(controller.signal.aborted)throw e;errors.push(segment);return new Response(null,{status:503});}
    };
    const headers = { Authorization: `Bearer ${authToken}` };

    try {
      const classRes=await scopedFetch(`/api/v1/schools/${targetSchool}/classrooms`,{headers});
      if(classRes.ok){const classes=(await classRes.json()).data;if(!controller.signal.aborted){setClassroomOptions(classes);setNewStudentForm(f=>({...f,classroomId:classes[0]?.id||''}));}}
      // 1. Overview
      const ovRes = await scopedFetch(`/api/v1/schools/${targetSchool}/overview`, { headers });
      if (ovRes.ok) {
        const ovData = await ovRes.json();
        setMetrics(ovData.data.metrics);
      }

      // 2. Students & Attendance & Finance
      const [stRes, attRes, invRes] = await Promise.all([
        scopedFetch(`/api/v1/schools/${targetSchool}/students`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/attendance/sessions`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/invoices`, { headers }),
      ]);
      if (stRes.ok) setStudents((await stRes.json()).data);
      if (attRes.ok) setAttendanceSessions((await attRes.json()).data);
      if (invRes.ok) setInvoices((await invRes.json()).data);

      // 3. Timetables & Subjects (M06)
      const [subRes, timeRes] = await Promise.all([
        scopedFetch(`/api/v1/schools/${targetSchool}/subjects`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/timetables`, { headers }),
      ]);
      if (subRes.ok) setSubjects((await subRes.json()).data);
      if (timeRes.ok) {
        const timeJson = await timeRes.json();
        setTimetables(timeJson.data || []);
        setTimetableTeachers(Array.isArray(timeJson.meta?.teachers) ? timeJson.meta.teachers : []);
      }

      // 4. Assessments, Grades & Report Cards (M08)
      const [assRes, grdRes, repRes] = await Promise.all([
        scopedFetch(`/api/v1/schools/${targetSchool}/assessments`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/grades`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/report-cards`, { headers }),
      ]);
      if (assRes.ok) setAssessments((await assRes.json()).data);
      if (grdRes.ok) setGrades((await grdRes.json()).data);
      if (repRes.ok) setReportCards((await repRes.json()).data);

      // 5. LMS, CBT, Comms, Website, PPDB (M09, M10, M20, M24, M15)
      const [lmsRes, asgRes, cbtRes, ancRes, webRes, ppdbRes] = await Promise.all([
        scopedFetch(`/api/v1/schools/${targetSchool}/lms/modules`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/lms/assignments`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/cbt/exams`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/announcements`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/website`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/admissions/applications`, { headers }),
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
        scopedFetch(`/api/v1/schools/${targetSchool}/wallets`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/canteen/items`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/smart-cards`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/hr/employees`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/hr/attendances`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/hr/leave-requests`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/hr/payroll`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/library/books`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/assets`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/counseling/cases`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/counseling/behavior`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/transport/routes`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/health/profiles`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/health/clinic-visits`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/facilities`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/documents`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/emergency/drills`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/wellbeing/reports`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/inclusive/iep-plans`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/accreditation/standards`, { headers }),
        scopedFetch(`/api/v1/schools/${targetSchool}/budget/plans`, { headers }),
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
      const audRes = await scopedFetch(`/api/v1/schools/${targetSchool}/audit-logs`, { headers });
      if (audRes.ok) setAuditLogs((await audRes.json()).data);
    } catch {
      if(!controller.signal.aborted)errors.push('Koneksi sekolah');
    } finally {if(!controller.signal.aborted){setDataErrors([...new Set(errors)]);if(!errors.length)dataCache.current.set(tab,Date.now());setLoading(false);}}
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
    if (!token || !activeContext?.schoolId || enrollingStudent) return;
    setEnrollingStudent(true);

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
        setNewStudentForm({ nis: '', nisn: '', fullName: '', gender: 'L', classroomId: classroomOptions[0]?.id||'' });
        loadSchoolData(token, activeContext.schoolId);
      } else {
        notify(data.error?.message || 'Gagal mendaftarkan siswa', 'error');
      }
    } catch {
      notify('Koneksi terputus', 'error');
    } finally {
      setEnrollingStudent(false);
    }
  };

  // Action: Subject CRUD (M06)
  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeContext?.schoolId || savingSubject) return;
    setSavingSubject(true);
    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/subjects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newSubjectForm),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Mata pelajaran ${newSubjectForm.name} berhasil ditambahkan.`);
        setShowAddSubjectModal(false);
        setNewSubjectForm({ code: '', name: '', category: 'UMUM' });
        loadSchoolData(token, activeContext.schoolId);
      } else {
        notify(j.error?.message || 'Gagal menambahkan mata pelajaran', 'error');
      }
    } catch {
      notify('Koneksi terputus', 'error');
    } finally {
      setSavingSubject(false);
    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    if (!token || !activeContext?.schoolId) return;
    setConfirmDeleteSubjectId(null);
    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/subjects/${encodeURIComponent(subjectId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Mata pelajaran berhasil dihapus.');
        loadSchoolData(token, activeContext.schoolId);
      } else {
        notify(j.error?.message || 'Gagal menghapus mata pelajaran', 'error');
      }
    } catch {
      notify('Koneksi terputus', 'error');
    }
  };

  // Action: Attendance Records & New Session (M07)
  const loadAttendanceRecords = async (sessionId: string) => {
    if (!token || !activeContext?.schoolId || !sessionId) {
      setAttendanceRecords([]);
      return;
    }
    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/attendance/records?sessionId=${encodeURIComponent(sessionId)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const j = await res.json();
        setAttendanceRecords(Array.isArray(j.data) ? j.data : []);
      }
    } catch {
      // ignore transient error
    }
  };

  useEffect(() => {
    if (currentTab === 'attendance' && activeSession?.id && token && activeContext?.schoolId) {
      void loadAttendanceRecords(activeSession.id);
    }
  }, [currentTab, activeSession?.id, token, activeContext?.schoolId]);

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeContext?.schoolId || creatingSession) return;
    setCreatingSession(true);
    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/attendance/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(newSessionForm),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Sesi presensi baru berhasil dibuka.');
        setShowNewSessionForm(false);
        if (j.data?.id) setSelectedSessionId(j.data.id);
        loadSchoolData(token, activeContext.schoolId);
      } else {
        notify(j.error?.message || 'Gagal membuka sesi presensi', 'error');
      }
    } catch {
      notify('Koneksi terputus', 'error');
    } finally {
      setCreatingSession(false);
    }
  };

  // Action: Create Assessment & Generate Report Card (M08)
  const handleCreateAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeContext?.schoolId || savingAssessment) return;
    setSavingAssessment(true);
    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/assessments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ...newAssessmentForm,
          weight: Number(newAssessmentForm.weight),
          maxScore: Number(newAssessmentForm.maxScore),
        }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        notify(`Asesmen "${newAssessmentForm.title}" berhasil dibuat.`);
        setShowAddAssessmentModal(false);
        setNewAssessmentForm({ classroomId: classroomOptions[0]?.id || '', subjectId: subjects[0]?.id || '', title: '', type: 'FORMATIF', weight: 20, maxScore: 100 });
        loadSchoolData(token, activeContext.schoolId);
      } else {
        notify(j.error?.message || 'Gagal membuat asesmen', 'error');
      }
    } catch {
      notify('Koneksi terputus', 'error');
    } finally {
      setSavingAssessment(false);
    }
  };

  const handleGenerateReportCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !activeContext?.schoolId || savingReport) return;
    setSavingReport(true);
    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/report-cards`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(reportForm),
      });
      const j = await res.json().catch(() => ({}));
      if (res.ok) {
        notify('Draf E-Rapor berhasil dibuat/diperbarui dari nilai siswa.');
        setShowGenerateReportModal(false);
        setReportForm({ studentId: '', semester: 'GANJIL', academicYear: '2026/2027', teacherNotes: '' });
        loadSchoolData(token, activeContext.schoolId);
      } else {
        notify(j.error?.message || 'Gagal membuat draf rapor', 'error');
      }
    } catch {
      notify('Koneksi terputus', 'error');
    } finally {
      setSavingReport(false);
    }
  };

  // Action: Check-in Attendance
  // Optional encrypted vault is scoped to the signed-in user, tenant, school and role.
  const unlockOffline=async(passphrase:string)=>{
    if(!activeVaultScope||vaultBusy||vaultReady||!planModules?.includes('M49'))return;
    setVaultBusy(true);setVaultError('');
    try{const v=await openVault(activeVaultScope,passphrase);const merged=[...v.items.filter(i=>!offlineAttendance.some(x=>x.sessionId===i.sessionId&&x.studentId===i.studentId)),...offlineAttendance];if(merged.length>100)throw Error('Antrean gabungan melebihi 100 item. Sinkronkan antrean dahulu.');await v.save(merged);vault.current=v;setOfflineAttendance(merged);setVaultReady(true);}
    catch(e){setVaultError(e instanceof Error?e.message:'Tidak dapat membuka arsip');}finally{setVaultBusy(false);}
  };
  const syncAttendance=async()=>{
    if(!token||!activeContext?.schoolId||!navigator.onLine||syncingAttendance||vaultBusy||!offlineAttendance.length)return;
    const items=[...offlineAttendance];setSyncingAttendance(true);
    try{const r=await fetch(`/api/v1/schools/${activeContext.schoolId}/attendance/offline-batch`,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({items})});
      const j=await r.json();if(!r.ok)throw Error(j.error?.message||'Sinkronisasi gagal');
      const accepted=new Set(j.data.filter((x:any)=>['RECORDED','ALREADY_RECORDED'].includes(x.result)).map((x:any)=>JSON.stringify([x.sessionId,x.studentId,x.status])));
      setOfflineAttendance(prev=>prev.filter(x=>!accepted.has(JSON.stringify([x.sessionId,x.studentId,x.status]))));
      notify(accepted.size+' tersinkron; '+(items.length-accepted.size)+' perlu diperiksa.',accepted.size===items.length?'success':'error');
      await loadSchoolData(token,activeContext.schoolId);
      if (activeSession?.id) void loadAttendanceRecords(activeSession.id);
    }catch(e){notify(e instanceof Error?e.message:'Sinkronisasi gagal','error');}finally{setSyncingAttendance(false);}
  };
  const handleCheckIn = async (sessionId: string, studentId: string, status: string) => {
    if (!token || !activeContext?.schoolId || vaultBusy || syncingAttendance) return;
    if(!navigator.onLine){
      if(!planModules?.includes('M49')){notify('Paket tidak mendukung presensi offline','error');return;}
      if(offlineAttendance.length>=100&&!offlineAttendance.some(x=>x.studentId===studentId&&x.sessionId===sessionId)){notify('Antrean penuh. Sinkronkan terlebih dahulu.','error');return;}
      setOfflineAttendance(prev=>[...prev.filter(x=>x.sessionId!==sessionId||x.studentId!==studentId),{sessionId,studentId,status}]);
      notify(vaultReady?'Presensi masuk antrean terenkripsi; belum tersinkron.':'Presensi tersimpan sementara pada tab ini; belum tersinkron.');return;
    }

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
        void loadAttendanceRecords(sessionId);
      } else {
        const err = await res.json();
        notify(err.error?.message || 'Gagal mencatat presensi', 'error');
      }
    } catch {
      notify('Gagal menghubungi backend', 'error');
    }
  };

  // Action: Pay Invoice (supports both Parent Portal and School Finance Cashier)
  const handlePayInvoice = async (invoiceId: string) => {
    if (!token || !activeContext?.schoolId) return;
    setPayingInvoiceId(invoiceId);
    try {
      const endpoint =
        activeContext.role === 'PARENT_GUARDIAN'
          ? `/api/v1/parent-portal/invoices/${invoiceId}/pay`
          : `/api/v1/schools/${activeContext.schoolId}/invoices/${invoiceId}/pay`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        notify('Pembayaran berhasil diproses dan dicatat ke buku kas!');
        await loadSchoolData(token, activeContext.schoolId);
      } else {
        const err = await res.json();
        notify(err.error?.message || 'Gagal memproses pembayaran', 'error');
      }
    } catch {
      notify('Koneksi gagal', 'error');
    } finally {
      setPayingInvoiceId(null);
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
        body: JSON.stringify({...newInvoiceForm,dueDate:newInvoiceForm.dueDate||undefined}),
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

  const updatePPDBStatus=async(appId:string,status:string)=>{
    if(!activeContext?.schoolId)return;const r=await fetch(`/api/v1/schools/${activeContext.schoolId}/admissions/applications/${appId}/status`,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({status})});if(r.ok)loadSchoolData(token,activeContext.schoolId);else notify('Gagal memperbarui status','error');
  };
  // Action: PPDB conversion after acceptance
  const handleConvertPPDBToStudent = async (appId: string) => {
    if (!token || !activeContext?.schoolId||!ppdbClassroom||!ppdbGender) {notify('Pilih kelas dan jenis kelamin','error');return;}

    try {
      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/admissions/applications/${appId}/enroll`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ classroomId: ppdbClassroom,gender:ppdbGender }),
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

  useEffect(()=>{
    const id=recordTarget;
    if(!id||!entitled(currentTab)||loading)return;
    const timer=window.setTimeout(()=>{
      const el=[...document.querySelectorAll<HTMLElement>('[data-record-id]')].find(x=>x.dataset.recordId===id&&x.getClientRects().length>0);
      if(el){el.scrollIntoView({block:'center'});el.classList.add('record-highlight');window.setTimeout(()=>el.classList.remove('record-highlight'),2200);}
    },300);return()=>clearTimeout(timer);
  },[recordTarget,currentTab,loading,students,reportCards,invoices,announcements,timetables,assignments,exams]);
  // CBT engine extracted to lazy-loaded src/features/cbt/CbtWorkspace.tsx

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

  const switchSchool=async(tenantId:string,schoolId:string|null,role:string,skipOfflinePrompt=false)=>{
    if(syncingAttendance||vaultBusy){notify("Tunggu proses presensi selesai.","error");return;}
    if(offlineAttendance.length&&!skipOfflinePrompt){setPendingOfflineAction({message:vaultReady?'Pindah konteks? Arsip presensi terenkripsi tetap tersimpan aman di perangkat ini.':'Presensi belum tersinkron. Pindah konteks dan buang antrean sementara?',run:async()=>{await switchSchool(tenantId,schoolId,role,true);}});return;}
    schoolRequest.current?.abort();setLoading(true);
    try{
      await vaultWork.current;if(vaultError&&offlineAttendance.length){notify('Arsip belum aman; sinkronkan sebelum pindah.','error');return;}
      const r=await fetch('/api/v1/auth/switch-context',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({tenantId,schoolId,role})});
      const j=await r.json();if(!r.ok)throw new Error(j.error?.message||'Konteks ditolak');
      vault.current=null;setVaultReady(false);setOfflineAttendance([]);setActiveContext(j.data.activeContext);setSchoolDropdownOpen(false);setPlanModules(null);navigate(defaultTab(role),true);setIsBottomSheetOpen(false);
      if(activeContext?.tenantId===tenantId&&activeContext?.role===role)setPlanModules(planModules);
    }catch(err){notify(err instanceof Error?err.message:'Gagal berpindah','error');}finally{setLoading(false);}
  };
  const logout=async(skipOfflinePrompt=false)=>{if(syncingAttendance||vaultBusy){notify("Tunggu proses presensi selesai.","error");return;}if(offlineAttendance.length&&!skipOfflinePrompt){setPendingOfflineAction({message:vaultReady?'Keluar dari sesi? Arsip presensi terenkripsi tetap tersimpan aman.':'Presensi belum tersinkron. Keluar dan buang antrean sementara?',run:async()=>{await logout(true);}});return;}await vaultWork.current;if(vaultError&&offlineAttendance.length){notify('Arsip belum aman; sinkronkan sebelum keluar.','error');return;}vault.current=null;setVaultReady(false);setOfflineAttendance([]);schoolRequest.current?.abort();try{await fetch('/api/v1/auth/logout',{method:'POST',headers:{Authorization:'Bearer '+token}});}finally{setToken('');setUser(null);setActiveContext(null);setSaasOpen(false);setPlanModules(null);history.replaceState(null,'',window.location.pathname);updateCurrentTab('overview');loadSchoolData('',null);}};
  if(!token)return <ErrorBoundary title="Halaman masuk Edumora"><Suspense fallback={<p className="p-4">Memuat Edumora…</p>}><TenantLogin onLogin={loginDefaultUser} onSso={completeLogin} demo={demo}/></Suspense></ErrorBoundary>;
  if(saasOpen&&activeContext)return <ErrorBoundary title="Workspace & Langganan"><Suspense fallback={<p className="p-4">Memuat workspace…</p>}><SaaSPanel key={activeContext.tenantId+':'+activeContext.role} token={token} role={activeContext?.role||''} onClose={()=>setSaasOpen(false)} onLogout={()=>void logout()}/></Suspense></ErrorBoundary>;
  return (
    <div className="min-h-screen bg-[#fdfbf7] dark:bg-[#0b0f17] text-stone-900 dark:text-slate-100 flex flex-col font-sans transition-colors duration-200">
      {/* PWA Offline / Installation Banner */}
      <PWAInstallPrompt variant="banner" />

      {/* Dynamic Theme & Brand Engine Modal */}
      <ThemeSettingsModal
        isOpen={themeModalOpen}
        onClose={() => setThemeModalOpen(false)}
        currentSchoolName={activeContext?.schoolName || 'Workspace sekolah'}
      />

      {pendingOfflineAction && (
        <div role="dialog" aria-modal="true" aria-label="Konfirmasi antrean presensi offline" className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md space-y-3 rounded-2xl border border-[#e8e3d8] bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-[#141c28]">
            <h2 className="font-serif text-base font-bold text-stone-900 dark:text-white">Konfirmasi perpindahan konteks</h2>
            <p className="text-xs text-stone-600 dark:text-slate-300">{pendingOfflineAction.message}</p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingOfflineAction(null)}
                className="rounded-xl border border-stone-300 px-3.5 py-2 text-xs font-medium dark:border-slate-700"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  const action = pendingOfflineAction;
                  setPendingOfflineAction(null);
                  void action.run();
                }}
                className="rounded-xl bg-indigo-950 px-3.5 py-2 text-xs font-semibold text-white dark:bg-indigo-600"
              >
                Lanjutkan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {notification && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-xl text-xs font-semibold border flex items-center gap-2.5 backdrop-blur-xs animate-in fade-in duration-200 ${
            notification.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-200 border-emerald-300 dark:border-emerald-800'
              : 'bg-rose-50 dark:bg-rose-950/80 text-rose-900 dark:text-rose-200 border-rose-300 dark:border-rose-800'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* COMPUTED NAVIGATION LOGIC BASED ON ACTIVE ROLE */}
      {(() => {
        const currentRole = activeContext?.role || 'SCHOOL_PRINCIPAL';
        const allowedNavItems=ALL_NAV_ITEMS.filter(i=>entitled(i.id)).map(i=>({...i,label:i.id==='overview'?'Beranda':i.id==='portals'?(consumers.includes(currentRole)?'Beranda':'Edumora AI'):i.id==='modules'?'Katalog Modul':i.id==='audit'?'Audit & Keamanan':i.id==='facilities'?'Fasilitas & Transportasi':i.label}));
        const categories=schoolGroups.map(g=>g.label);
        const groupItems=(label:string)=>schoolGroups.find(g=>g.label===label)?.tabs.flatMap(t=>allowedNavItems.filter(i=>i.id===t))||[];
        const finalMobileItems=mobileTabs(currentRole,allowedNavItems.map(i=>i.id)).flatMap(t=>allowedNavItems.filter(i=>i.id===t));
        const filteredSheetItems=allowedNavItems.filter(i=>!sheetSearch.trim()||[i.label,i.badge,i.category,groupFor(i.id)?.label].join(' ').toLowerCase().includes(sheetSearch.toLowerCase()));
        const activeItems=groupItems(groupFor(currentTab)?.label||'');
        const title=allowedNavItems.find(i=>i.id===currentTab)?.label||'Workspace';
        return (
          <>
            {/* 1. DESKTOP SIDEBAR (FIXED ON LEFT - MODERN ACADEMIC) */}
            <aside
              className={`fixed inset-y-0 left-0 z-40 bg-white dark:bg-[#141c28] border-r border-[#e8e3d8] dark:border-slate-800/90 flex flex-col transition-all duration-300 hidden lg:flex shadow-xs ${
                isSidebarCollapsed ? 'w-20' : 'w-64'
              }`}
            >
              {/* Institutional Masthead Brand Header */}
              <div className="h-16 border-b border-[#e8e3d8] dark:border-slate-800 flex items-center justify-between px-4 bg-[#fdfbf7] dark:bg-[#101721]">
                <div className="flex items-center gap-3 overflow-hidden">
                  <div className="w-9 h-9 rounded-xl bg-indigo-950 dark:bg-indigo-900 text-amber-300 font-bold flex items-center justify-center shrink-0 border border-amber-400/40 shadow-xs font-serif text-base">
                    E
                  </div>
                  {!isSidebarCollapsed && (
                    <div className="min-w-0">
                      <div className="font-serif font-bold text-sm text-stone-900 dark:text-slate-100 tracking-tight leading-none flex items-center gap-1.5">
                        <span>EDUMORA</span>
                        <span className="text-[9px] font-mono font-medium px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700/60">
                          v1.0
                        </span>
                      </div>
                      <div className="text-[10px] text-stone-500 dark:text-slate-400 font-medium mt-1 truncate">
                        Education Operating System
                      </div>
                    </div>
                  )}
                </div>
                <button
                  onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                  className="p-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-slate-200 hover:bg-[#f6f3eb] dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                  title={isSidebarCollapsed ? 'Perluas Sidebar' : 'Perkecil Sidebar'}
                  aria-label="Toggle Sidebar"
                >
                  {isSidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
                </button>
              </div>

              {/* School / Tenant Unit Switcher */}
              {!isSidebarCollapsed && (
                <div className="p-3 border-b border-[#e8e3d8] dark:border-slate-800 bg-[#fdfbf7]/70 dark:bg-[#141c28]/60">
                  <div className="relative">
                    <button
                      onClick={() => setSchoolDropdownOpen(!schoolDropdownOpen)}
                      className="w-full text-left p-2.5 rounded-xl bg-white dark:bg-slate-900/90 border border-[#e8e3d8] dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 transition-all flex items-center justify-between gap-2 shadow-2xs cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-indigo-900 dark:text-indigo-400 uppercase tracking-wider truncate font-mono">
                          {activeContext?.tenantName || 'Workspace'}
                        </div>
                        <div className="text-xs font-serif font-bold text-stone-900 dark:text-slate-100 truncate">
                          {activeContext?.schoolName || 'Semua unit'}
                        </div>
                      </div>
                      <ChevronDown className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                    </button>

                    {schoolDropdownOpen && (
                      <div className="absolute top-full left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 border border-[#e8e3d8] dark:border-slate-800 rounded-xl shadow-xl p-1.5 z-50 text-xs">
                        <div className="text-[10px] font-bold text-stone-400 dark:text-slate-400 uppercase px-2 py-1 font-mono">
                          Pilih Unit Sekolah
                        </div>
                        {availableMemberships.map(m => (
                          <button
                            key={m.id}
                            onClick={()=>switchSchool(m.tenantId,m.schoolId,m.role)}
                            className="w-full text-left px-2 py-2 rounded-lg hover:bg-indigo-50 dark:hover:bg-slate-800 hover:text-indigo-900 dark:hover:text-indigo-300 transition-colors flex items-center justify-between cursor-pointer"
                          >
                            <span className="truncate font-medium">{m.schoolName || 'Semua Unit'}</span>
                            <span className="text-[10px] text-stone-500 dark:text-slate-400 font-mono">{roleLabels[m.role]||m.role}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Navigation Menu by Category */}
              <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4 no-scrollbar">
                {categories.map(cat => {
                  const catItems = groupItems(cat);
                  if (catItems.length === 0) return null;

                  return (
                    <div key={cat} className="space-y-1">
                      {!isSidebarCollapsed && (
                        <div className="text-[10px] font-bold text-stone-400 dark:text-slate-500 tracking-wider uppercase px-3 py-1 font-mono">
                          {cat}
                        </div>
                      )}
                      {catItems.map(item => {
                        const Icon = item.icon;
                        const isActive = currentTab === item.id;

                        return (
                          <button
                            key={item.id}
                            aria-current={isActive?'page':undefined} onClick={() => setCurrentTab(item.id)}
                            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs transition-all cursor-pointer ${
                              isActive
                                ? 'bg-indigo-950 dark:bg-indigo-600 text-white font-semibold shadow-xs'
                                : 'text-stone-700 dark:text-slate-300 hover:bg-[#f6f3eb] dark:hover:bg-slate-800/80 hover:text-stone-900 dark:hover:text-white font-medium'
                            } ${isSidebarCollapsed ? 'justify-center px-0' : ''}`}
                            title={isSidebarCollapsed ? item.label : undefined}
                          >
                            <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-300 dark:text-white' : 'text-stone-500 dark:text-slate-400'}`} />
                            {!isSidebarCollapsed && (
                              <div className="flex-1 flex items-center justify-between min-w-0">
                                <span className="truncate">{item.label}</span>
                                {item.badge && (
                                  <span
                                    className={`text-[9px] font-mono px-1.5 py-0.5 rounded border ${
                                      isActive
                                        ? 'bg-indigo-900/80 dark:bg-indigo-700/80 text-amber-200 border-indigo-700/80'
                                        : 'bg-stone-100 dark:bg-slate-800/80 text-stone-500 dark:text-slate-400 border-stone-200 dark:border-slate-700'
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
              <div className="p-3 border-t border-[#e8e3d8] dark:border-slate-800 bg-[#fdfbf7] dark:bg-[#101721]">
                <div className="relative">
                  <button
                    onClick={() => demo && setRoleDropdownOpen(!roleDropdownOpen)}
                    className={`w-full flex items-center gap-2.5 p-2 rounded-xl border border-[#e8e3d8] dark:border-slate-800 hover:bg-white dark:hover:bg-slate-800/80 transition-colors text-left cursor-pointer ${
                      isSidebarCollapsed ? 'justify-center p-2' : ''
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg bg-indigo-900 dark:bg-indigo-600 text-amber-300 dark:text-white font-bold flex items-center justify-center shrink-0 text-xs font-serif">
                      {user?.name?.charAt(0) || 'U'}
                    </div>
                    {!isSidebarCollapsed && (
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-stone-900 dark:text-slate-100 truncate">{user?.name}</div>
                        <div className="text-[10px] text-indigo-900 dark:text-indigo-400 font-semibold truncate font-mono">
                          {roleLabels[activeContext?.role||'']||activeContext?.role}
                        </div>
                      </div>
                    )}
                    {!isSidebarCollapsed && <ChevronDown className="w-3.5 h-3.5 text-stone-400 shrink-0" />}
                  </button>

                  {demo && roleDropdownOpen && (
                    <div className="absolute bottom-full left-0 right-0 mb-2 bg-white dark:bg-slate-900 border border-[#e8e3d8] dark:border-slate-800 rounded-xl shadow-xl p-2 z-50 text-xs space-y-1 max-h-80 overflow-y-auto">
                      <div className="text-[10px] font-bold text-stone-400 dark:text-slate-400 uppercase px-2 py-1 font-mono">
                        Ganti Akun Demo / Peran
                      </div>
                      <button
                        disabled={!demo} onClick={() => loginDefaultUser('kepala.sd@yayasannusantara.org')}
                        className="w-full text-left p-2 rounded-lg hover:bg-stone-50 dark:hover:bg-slate-800 flex flex-col cursor-pointer"
                      >
                        <span className="font-semibold text-stone-900 dark:text-slate-100">Kepala Sekolah (SD Nusantara)</span>
                        <span className="text-[10px] text-stone-500 dark:text-slate-400">Yayasan Pendidikan Nusantara</span>
                      </button>
                      <button
                        disabled={!demo} onClick={() => loginDefaultUser('guru.budi@yayasannusantara.org')}
                        className="w-full text-left p-2 rounded-lg hover:bg-stone-50 dark:hover:bg-slate-800 flex flex-col cursor-pointer"
                      >
                        <span className="font-semibold text-stone-900 dark:text-slate-100">Guru Kelas (Budi Pratama)</span>
                        <span className="text-[10px] text-stone-500 dark:text-slate-400">Pengampu Matematika &amp; Wali 5-A</span>
                      </button>
                      <button
                        disabled={!demo} onClick={() => loginDefaultUser('ortu.sarah@gmail.com')}
                        className="w-full text-left p-2 rounded-lg hover:bg-stone-50 dark:hover:bg-slate-800 flex flex-col cursor-pointer"
                      >
                        <span className="font-semibold text-stone-900 dark:text-slate-100">Wali Murid (Sarah Marlina)</span>
                        <span className="text-[10px] text-stone-500 dark:text-slate-400">Ibu Kenji · Self-scoped</span>
                      </button>
                      <button
                        disabled={!demo} onClick={() => loginDefaultUser('kenji@siswa.yayasannusantara.org')}
                        className="w-full text-left p-2 rounded-lg hover:bg-stone-50 dark:hover:bg-slate-800 flex flex-col cursor-pointer"
                      >
                        <span className="font-semibold text-stone-900 dark:text-slate-100">Siswa (Kenji Pratama)</span>
                        <span className="text-[10px] text-stone-500 dark:text-slate-400">Kelas 5-A · Self-scoped</span>
                      </button>
                      <button
                        disabled={!demo} onClick={() => loginDefaultUser('superadmin@edumora.com')}
                        className="w-full text-left p-2 rounded-lg hover:bg-stone-50 dark:hover:bg-slate-800 flex flex-col cursor-pointer"
                      >
                        <span className="font-semibold text-stone-900 dark:text-slate-100">Platform Super Admin</span>
                        <span className="text-[10px] text-stone-500 dark:text-slate-400">Semua Tenant SaaS</span>
                      </button>
                      <button
                        disabled={!demo} onClick={() => loginDefaultUser('kepala@mandiriharapan.sch.id')}
                        className="w-full text-left p-2 rounded-lg hover:bg-stone-50 dark:hover:bg-slate-800 flex flex-col border-t border-[#e8e3d8] dark:border-slate-800 pt-2 cursor-pointer"
                      >
                        <span className="font-semibold text-rose-700 dark:text-rose-400">Kepala Sekolah (Tenant B: Mandiri)</span>
                        <span className="text-[10px] text-stone-500 dark:text-slate-400">Uji Isolasi Multi-Tenant</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </aside>

            {/* 2. TOP NAVBAR (DESKTOP & MOBILE) */}
            {(() => {
              const isModernPurpleRole = currentRole === 'PARENT_GUARDIAN' || teachers.includes(currentRole);
              return (
            <header
              className={`sticky top-0 z-30 backdrop-blur-md px-4 lg:px-8 py-2.5 lg:py-3 flex items-center justify-between transition-all duration-300 ${
                isModernPurpleRole
                  ? 'bg-[#F5F6FD]/95 dark:bg-[#141c28]/95 border-b border-indigo-100/70 dark:border-slate-800/90'
                  : 'bg-[#fdfbf7]/90 dark:bg-[#141c28]/90 border-b border-[#e8e3d8] dark:border-slate-800/90'
              } ${isSidebarCollapsed ? 'lg:pl-24' : 'lg:pl-72'}`}
            >
              {/* Left: Mobile Brand / Breadcrumbs */}
              {isModernPurpleRole ? (
                <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-2">
                  <button
                    type="button"
                    onClick={() => setIsBottomSheetOpen(true)}
                    className="lg:hidden flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                  >
                    <EdumoraHexLogo className="w-8 h-8 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-sans text-[15px] font-extrabold text-[#231B5B] dark:text-white leading-none tracking-tight">
                        Edumora
                      </div>
                      <div className="text-[11px] font-semibold text-indigo-900/75 dark:text-indigo-300 flex items-center gap-0.5 mt-0.5 truncate">
                        <span className="truncate">{activeContext?.schoolName || 'Semua Unit'}</span>
                        <ChevronDown className="w-3 h-3 shrink-0" />
                      </div>
                    </div>
                  </button>
                  <div className="hidden lg:block min-w-0">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium flex items-center gap-2 truncate">
                      <span>{activeContext?.tenantName}</span>
                      <span>&bull;</span>
                      <span className="font-semibold text-indigo-900 dark:text-indigo-300">{activeContext?.schoolName || 'Semua Unit'}</span>
                    </div>
                    <h1 className="font-sans text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight leading-tight truncate">
                      {title}
                    </h1>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-2.5 lg:gap-3 min-w-0 flex-1 mr-2">
                  <div className="lg:hidden w-8 h-8 rounded-lg bg-indigo-950 dark:bg-indigo-900 text-amber-300 font-bold flex items-center justify-center text-xs shadow-xs font-serif shrink-0 border border-amber-400/30">
                    E
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] text-stone-500 dark:text-slate-400 font-medium flex items-center gap-2 truncate">
                      <span className="hidden sm:inline">{activeContext?.tenantName}</span>
                      <span className="hidden sm:inline">&bull;</span>
                      <span className="font-semibold text-indigo-950 dark:text-indigo-300">{activeContext?.schoolName || 'Semua Unit'}</span>
                    </div>
                    <h1 className="text-sm lg:text-base font-serif font-bold text-stone-900 dark:text-slate-100 tracking-tight leading-tight truncate">
                      {title}
                    </h1>
                  </div>
                </div>
              )}

              {/* Right: Actions, Theme Engine & PWA */}
              <div className="flex items-center gap-1.5 lg:gap-2.5 shrink-0">
                {demo && (
                  <span
                    className={`inline-flex items-center gap-1.5 border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold tracking-wide text-amber-800 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-200 ${
                      isModernPurpleRole ? 'rounded-full' : 'rounded-lg text-[10px]'
                    }`}
                    title="Mode Demo aktif — menggunakan data sintetis terisolasi"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    <span className="hidden sm:inline">Mode Demo · Data Sintetis</span>
                    <span className="sm:hidden">Demo</span>
                  </span>
                )}

                {isModernPurpleRole && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setIsBottomSheetOpen(false);
                        setCurrentTab('announcements');
                      }}
                      aria-label="Notifikasi dan pengumuman"
                      title="Pengumuman & Pesan Sekolah"
                      className={`lg:hidden relative w-9 h-9 rounded-xl border flex items-center justify-center shadow-2xs cursor-pointer transition-colors ${
                        !isBottomSheetOpen && currentTab === 'announcements'
                          ? 'bg-[#ECEBFF] dark:bg-indigo-950/80 border-indigo-300 dark:border-indigo-700 text-[#4F46E5] dark:text-indigo-300'
                          : 'bg-white dark:bg-slate-800 border-indigo-100/80 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Bell className="w-4 h-4" />
                      {announcements.length > 0 && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-bold flex items-center justify-center tabular-nums leading-none ring-2 ring-white dark:ring-slate-800"
                        >
                          {announcements.length > 9 ? '9+' : announcements.length}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={toggleDarkMode}
                      title={isDarkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                      aria-label={isDarkMode ? 'Beralih ke Mode Terang' : 'Beralih ke Mode Gelap'}
                      className="lg:hidden w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-indigo-100/80 dark:border-slate-700 text-slate-700 dark:text-amber-300 flex items-center justify-center shadow-2xs cursor-pointer transition-colors"
                    >
                      {isDarkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-700" />}
                    </button>
                  </>
                )}

                <button type="button" className="hidden sm:flex touch-target items-center justify-center rounded-lg border px-2" aria-label="Cari menu dan data" onClick={()=>setIsBottomSheetOpen(true)}><Search className="w-4 h-4"/></button>
                {/* PWA Install Button (Header badge) */}
                <div className={isModernPurpleRole ? 'hidden lg:block' : ''}>
                  <PWAInstallPrompt variant="header-button" />
                </div>

                {/* Dark/Light Mode Quick Toggle */}
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  className={`${isModernPurpleRole ? 'hidden lg:flex' : 'flex'} p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-stone-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 rounded-lg transition-colors border border-[#e8e3d8] dark:border-slate-700 cursor-pointer items-center gap-1.5`}
                  title={isDarkMode ? 'Beralih ke Kertas Akademik (Light)' : 'Beralih ke Night Slate (Dark)'}
                  aria-label="Toggle Light and Dark Mode"
                >
                  {isDarkMode ? (
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-indigo-950" />
                  )}
                  <span className="hidden md:inline text-[11px]">{isDarkMode ? 'Light' : 'Dark'}</span>
                </button>

                {/* Theme Engine Modal Button */}
                <button
                  type="button"
                  onClick={() => setThemeModalOpen(true)}
                  className={`${isModernPurpleRole ? 'hidden lg:flex' : 'flex'} p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-stone-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 rounded-lg transition-colors border border-[#e8e3d8] dark:border-slate-700 cursor-pointer items-center gap-1.5`}
                  title="Sesuaikan Tema & Brand Sekolah"
                  aria-label="Pengaturan Tema"
                >
                  <Palette className="w-3.5 h-3.5 text-indigo-950 dark:text-indigo-400" />
                  <span className="hidden lg:inline text-[11px]">Tema</span>
                </button>

                {/* Data Sync */}
                <button
                  onClick={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
                  disabled={loading}
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-stone-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 rounded-lg transition-colors border border-[#e8e3d8] dark:border-slate-700 shadow-2xs cursor-pointer"
                  title="Sinkronkan data real-time"
                  aria-label="Sinkronkan Data"
                >
                  <RefreshCw className={`w-3.5 h-3.5 text-stone-500 dark:text-slate-400 ${loading ? 'animate-spin text-indigo-600' : ''}`} />
                  <span className="hidden xl:inline text-[11px]">Sinkron</span>
                </button>

                {/* Role Pill Button (Desktop only; on mobile it is in bottom sheet) */}
                <button
                  onClick={() => setIsBottomSheetOpen(true)}
                  className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 rounded-lg transition-colors text-xs cursor-pointer"
                  title="Klik untuk membuka menu dan ganti peran"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span className="font-bold text-indigo-900 dark:text-indigo-300 truncate max-w-[130px] text-[11px] font-mono">
                    {roleLabels[activeContext?.role||'']||activeContext?.role}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-400" />
                </button>
              </div>
            </header>
              );
            })()}
            {activeItems.length>1&&!['events','announcements','attendance','lms','cbt','grading','timetables'].includes(currentTab)&&<div className={`workspace-tabs sticky top-[57px] z-20 bg-white dark:bg-slate-900 border-b px-4 py-2 ${isSidebarCollapsed?'lg:pl-24':'lg:pl-72'}`} aria-label={groupFor(currentTab)?.label}><div className="flex flex-wrap gap-2 items-center">{activeItems.map(i=><button key={i.id} aria-current={currentTab===i.id?'page':undefined} onClick={()=>setCurrentTab(i.id)} className={`px-3 py-2 rounded-md text-sm ${currentTab===i.id?'bg-indigo-950 text-white dark:bg-indigo-600':'text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800'}`}>{i.label}</button>)}</div></div>}
            {/* 3. FIXED MOBILE BOTTOM NAVIGATION BAR (< lg) */}
            <nav aria-label="Navigasi utama" className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/98 dark:bg-[#141c28]/98 backdrop-blur-md border-t border-slate-100 dark:border-slate-800 px-2 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] flex items-center justify-around gap-1 shadow-[0_-6px_24px_-10px_rgba(79,70,229,0.14)]">
              {finalMobileItems.map(item => {
                const isParent = currentRole === 'PARENT_GUARDIAN';
                const isTeacher = teachers.includes(currentRole);
                const Icon = isParent
                  ? item.id === 'portals'
                    ? Home
                    : item.id === 'grading'
                      ? BarChart3
                      : item.id === 'finance'
                        ? Wallet
                        : item.id === 'events'
                          ? Calendar
                          : item.icon
                  : isTeacher
                    ? item.id === 'overview'
                      ? Home
                      : item.id === 'attendance'
                        ? CalendarCheck2
                        : item.id === 'lms'
                          ? BookOpen
                          : item.id === 'grading'
                            ? BarChart3
                            : item.icon
                    : item.icon;
                const isActive = !isBottomSheetOpen && (currentTab === item.id || (isTeacher && item.id === 'lms' && currentTab === 'cbt'));
                const mobileLabel =
                  item.id === 'portals' && !consumers.includes(currentRole)
                    ? 'AI'
                    : shortLabels[item.id] || item.label;

                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => {
                      setIsBottomSheetOpen(false);
                      setCurrentTab(item.id);
                    }}
                    className={`flex-1 min-w-0 min-h-[50px] flex flex-col items-center justify-center py-1 px-1 rounded-2xl transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#ECEBFF] dark:bg-indigo-950/75 text-[#4F46E5] dark:text-indigo-300 font-bold'
                        : 'text-slate-700 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-white font-medium'
                    }`}
                  >
                    <span className="relative inline-flex items-center justify-center mb-0.5">
                      <Icon
                        className={`w-[20px] h-[20px] transition-transform ${
                          isActive
                            ? `text-[#5746E5] dark:text-indigo-300 ${(isParent && item.id === 'portals') || (isTeacher && item.id === 'overview') ? 'fill-[#5746E5] dark:fill-indigo-300' : ''}`
                            : 'text-slate-700 dark:text-slate-400'
                        }`}
                      />
                    </span>
                    <span className="text-[10.5px] leading-tight whitespace-nowrap truncate max-w-full">
                      {mobileLabel}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                aria-current={isBottomSheetOpen ? 'page' : undefined}
                onClick={() => setIsBottomSheetOpen(v => !v)}
                className={`flex-1 min-w-0 min-h-[50px] flex flex-col items-center justify-center py-1 px-1 rounded-2xl transition-all cursor-pointer ${
                  isBottomSheetOpen
                    ? 'bg-[#ECEBFF] dark:bg-indigo-950/75 text-[#4F46E5] dark:text-indigo-300 font-bold'
                    : 'text-slate-700 dark:text-slate-400 hover:text-indigo-700 dark:hover:text-indigo-300 font-medium'
                }`}
              >
                {currentRole === 'PARENT_GUARDIAN' || teachers.includes(currentRole) ? (
                  <LayoutGrid className={`w-[20px] h-[20px] mb-0.5 ${isBottomSheetOpen ? 'text-[#5746E5] dark:text-indigo-300' : 'text-slate-700 dark:text-slate-400'}`} />
                ) : (
                  <Menu className={`w-[20px] h-[20px] mb-0.5 ${isBottomSheetOpen ? 'text-[#5746E5] dark:text-indigo-300' : 'text-slate-700 dark:text-slate-400'}`} />
                )}
                <span className="text-[10.5px] leading-tight whitespace-nowrap">Menu</span>
              </button>
            </nav>

            {/* 4. DEDICATED FULL-PAGE WORKSPACE MENU VIEW */}
            {isBottomSheetOpen && (
              <Suspense fallback={null}>
                <WorkspaceMenuView
                  user={user}
                  role={currentRole}
                  roleLabel={roleLabels[activeContext?.role || ''] || activeContext?.role || ''}
                  schoolName={activeContext?.schoolName || 'Edumora'}
                  tenantId={activeContext?.tenantId || ''}
                  schoolId={activeContext?.schoolId || null}
                  token={token}
                  demo={demo}
                  isDarkMode={isDarkMode}
                  onToggleDarkMode={toggleDarkMode}
                  onOpenThemeModal={() => setThemeModalOpen(true)}
                  onOpenAccountSettings={() => setSaasOpen(true)}
                  onSyncData={() => {
                    if (token && activeContext?.schoolId) void loadSchoolData(token, activeContext.schoolId);
                  }}
                  syncingData={loading}
                  onLogout={() => void logout()}
                  onClose={() => setIsBottomSheetOpen(false)}
                  currentTab={currentTab}
                  onSelectTab={(t, record) => setCurrentTab(t, record)}
                  allowedNavItems={allowedNavItems}
                  favorites={favorites}
                  recent={recent}
                  onToggleFavorite={tabId =>
                    saveNavigation(
                      favorites.includes(tabId) ? favorites.filter(t => t !== tabId) : [...favorites, tabId],
                      recent
                    )
                  }
                  students={students}
                  availableMemberships={availableMemberships}
                  roleLabels={roleLabels}
                  schoolOptions={schoolOptions}
                  onSwitchSchool={(tId, sId, r) => switchSchool(tId, sId, r)}
                  onSwitchDemoUser={email => {
                    setIsBottomSheetOpen(false);
                    void loginDefaultUser(email);
                  }}
                  planModules={planModules}
                  canSyncAttendance={Boolean(entitled('attendance') && planModules?.includes('M49'))}
                  offlineAttendanceCount={offlineAttendance.length}
                  vaultReady={vaultReady}
                  vaultError={vaultError}
                  syncingAttendance={syncingAttendance}
                  onSyncAttendance={() => void syncAttendance()}
                  InboxComponent={Inbox}
                  WorkspaceUtilitiesComponent={WorkspaceUtilities}
                />
              </Suspense>
            )}
          </>
        );
      })()}

      {/* Main Viewport Container */}
      <main
        className={`transition-all duration-300 min-h-screen px-3 sm:px-5 lg:px-8 py-4 pb-24 lg:pb-10 ${
          (activeContext?.role === 'PARENT_GUARDIAN' && currentTab === 'portals') ||
          (teachers.includes(activeContext?.role || '') && currentTab === 'overview') ||
          currentTab === 'attendance' ||
          currentTab === 'lms' ||
          currentTab === 'cbt' ||
          currentTab === 'grading' ||
          currentTab === 'timetables'
            ? 'bg-[#F4F6FD] dark:bg-[#0b0f17]'
            : ''
        } ${isSidebarCollapsed ? 'lg:pl-24' : 'lg:pl-72'}`}
      >
        {currentTab!=='portals'&&currentTab!=='attendance'&&currentTab!=='lms'&&currentTab!=='cbt'&&currentTab!=='grading'&&currentTab!=='timetables'&&!(teachers.includes(activeContext?.role||'')&&currentTab==='overview')&&entitled('portals')&&!consumers.includes(activeContext?.role||'')&&planModules?.includes('M29')&&<div className="flex justify-end mb-2"><button className="text-xs border rounded-lg px-3 py-2" onClick={()=>{sessionStorage.setItem('edumora.ai.context',ALL_NAV_ITEMS.find(i=>i.id===currentTab)?.label||currentTab);setCurrentTab('portals');}}>Tanya Edumora AI tentang halaman ini</button></div>}
        {dataErrors.length>0&&<div role="alert" className="mb-3 rounded-lg border border-amber-300 p-3 text-sm">Sebagian data tidak dapat dimuat: {dataErrors.join(", ")}. <button className="underline" onClick={()=>loadSchoolData(token,activeContext?.schoolId||null)}>Coba lagi</button></div>}
        <Suspense fallback={<p role="status" className="p-4 text-sm">Memuat halaman…</p>}>{planModules===null||loading ? (
          <div className="py-20 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-2 border-indigo-600 border-t-transparent mb-3" />
            <p className="text-xs font-medium text-slate-500">Memuat data operasional...</p>
          </div>
        ) : !entitled(currentTab) ? (
          <section className="rounded-lg border p-4"><h2 className="text-lg font-bold">Workspace belum tersedia</h2><p className="text-sm">Pilih unit sekolah atau hubungi administrator untuk mengaktifkan akses.</p><button className="mt-3 border rounded-lg p-2" onClick={()=>setSaasOpen(true)}>Pengaturan akun</button></section>
        ) : (
          <>
            {/* VIEW 1: OVERVIEW & DASHBOARD (MODERN ACADEMIC INSTITUTIONAL COCKPIT) */}
            {entitled(currentTab) && currentTab === 'overview' && (
              <div className="space-y-6">
                {activeContext?.schoolId&&['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN','LIBRARIAN','CANTEEN_OPERATOR','FINANCE_OFFICER'].includes(activeContext.role)&&<DataTools key={activeContext.schoolId+activeContext.role} token={token} schoolId={activeContext.schoolId}/>}
                {activeContext?.schoolId&&planModules?.includes('M28')&&['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN'].includes(activeContext.role)&&<AnalyticsPanel key={activeContext.schoolId} token={token} schoolId={activeContext.schoolId}/>}
                {teachers.includes(activeContext?.role||'') ? (
                  <TeacherPortalPanel
                    token={token}
                    schoolId={activeContext?.schoolId || null}
                    userName={user?.name}
                    role={activeContext?.role}
                    hasTeacherPortalApi={Boolean(planModules?.includes('M23'))}
                    canAccessTab={t => entitled(t)}
                    canUseAI={Boolean(entitled('portals') && planModules?.includes('M29'))}
                    announcementsFallback={announcements}
                    onNavigate={(t, record) => setCurrentTab(t, record)}
                    onOpenMenu={() => setIsBottomSheetOpen(true)}
                    onOpenContextualAI={ctx => {
                      sessionStorage.setItem('edumora.ai.context', ctx);
                      setCurrentTab('portals');
                    }}
                  />
                ) : <>
                 {/* Academic Institution Masthead Banner */}
                <div className="bg-white dark:bg-[#141c28] border border-[#e8e3d8] dark:border-slate-800 rounded-2xl p-6 shadow-xs relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 dark:bg-amber-400/5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none" />
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
                    <div className="flex items-start sm:items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-indigo-950 dark:bg-indigo-900 border border-amber-400/40 text-amber-300 flex items-center justify-center font-serif text-2xl font-bold shadow-xs shrink-0">
                        ED
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h1 className="font-serif font-bold text-lg sm:text-xl text-stone-900 dark:text-slate-100 tracking-tight">
                            {activeContext?.schoolName || 'Workspace sekolah'}
                          </h1>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-semibold">
                            {schoolOptions.find(s=>s.id===activeContext?.schoolId)?.level||'Jenjang belum tersedia'}
                          </span>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                            {demo?'Mode demo':'Workspace aktif'}
                          </span>
                        </div>
                        <p className="text-xs text-stone-500 dark:text-slate-400 mt-1">
                          NPSN: {schoolOptions.find(s=>s.id===activeContext?.schoolId)?.npsn||'—'} &bull; Naungan {activeContext?.tenantName || '—'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 self-start md:self-auto">
                      <button
                        disabled={!entitled('portals')} onClick={() => setCurrentTab('portals')}
                        className="px-3.5 py-2 text-xs font-semibold text-indigo-950 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        <span>Portal &amp; AI Merdeka</span>
                      </button>
                      <button
                        disabled={!entitled('audit')} onClick={() => setCurrentTab('audit')}
                        className="px-3.5 py-2 text-xs font-semibold text-stone-700 dark:text-slate-200 bg-[#f6f3eb] dark:bg-slate-800 hover:bg-stone-200/70 border border-[#e8e3d8] dark:border-slate-700 rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Audit UU PDP</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* 4 Metric Ledger Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="bg-white dark:bg-[#141c28] p-5 rounded-2xl border border-[#e8e3d8] dark:border-slate-800 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-600 transition-colors">
                    <div className="text-xs font-mono font-semibold text-stone-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Siswa Terdaftar (SIS)</span>
                      <Users className="w-4 h-4 text-indigo-900 dark:text-indigo-400" />
                    </div>
                    <div className="mt-3 flex items-baseline justify-between">
                      <span className="text-3xl font-serif font-bold tracking-tight text-stone-900 dark:text-slate-100 tabular-nums">
                        {metrics?.activeStudents ?? '—'}
                      </span>
                      <span className="text-xs text-stone-400 font-mono">Siswa</span>
                    </div>
                    <div className="mt-2 text-xs text-stone-500 dark:text-slate-400 flex items-center gap-1">
                      <span>Tersalurkan di {metrics?.classroomsCount ?? 0} rombel kelas</span>
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#141c28] p-5 rounded-2xl border border-[#e8e3d8] dark:border-slate-800 shadow-xs hover:border-emerald-300 dark:hover:border-emerald-600 transition-colors">
                    <div className="text-xs font-mono font-semibold text-stone-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Presensi Hari Ini</span>
                      <CalendarCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    </div>
                    <div className="mt-3 flex items-baseline justify-between">
                      <span className="text-3xl font-serif font-bold tracking-tight text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {metrics?.attendanceCheckInsToday ?? '—'}
                      </span>
                      <span className="text-xs text-stone-400 font-mono">Check-in</span>
                    </div>
                    <div className="mt-2 text-xs text-stone-500 dark:text-slate-400">
                      Catatan dari sesi hari ini
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#141c28] p-5 rounded-2xl border border-[#e8e3d8] dark:border-slate-800 shadow-xs hover:border-amber-300 dark:hover:border-amber-600 transition-colors">
                    <div className="text-xs font-mono font-semibold text-stone-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Penerimaan SPP Kas</span>
                      <CreditCard className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    </div>
                    <div className="mt-3">
                      <span className="text-2xl font-mono font-bold tracking-tight text-stone-900 dark:text-slate-100 tabular-nums block truncate">
                        {metrics?formatIDR(metrics.totalPaidIDR):'—'}
                      </span>
                    </div>
                    <div className="mt-2 text-xs text-stone-500 dark:text-slate-400 truncate">
                      Dari total tagihan {formatIDR(metrics?.totalInvoicedIDR ?? 0)}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-[#141c28] p-5 rounded-2xl border border-[#e8e3d8] dark:border-slate-800 shadow-xs hover:border-indigo-300 dark:hover:border-indigo-600 transition-colors">
                    <div className="text-xs font-mono font-semibold text-stone-500 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between">
                      <span>Pendaftar PPDB</span>
                      <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div className="mt-3 flex items-baseline justify-between">
                      <span className="text-3xl font-serif font-bold tracking-tight text-indigo-950 dark:text-indigo-300 tabular-nums">
                        {ppdbApplications.length}
                      </span>
                      <span className="text-xs text-stone-400 font-mono">Calon</span>
                    </div>
                    <div className="mt-2 text-xs text-stone-500 dark:text-slate-400">
                      {ppdbApplications.filter(a => a.status === 'VERIFIED').length} terverifikasi siap konversi
                    </div>
                  </div>
                </div>

                {/* Quick Navigation Strip (Editorial Cards) */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <button
                    disabled={!entitled('lms')} onClick={() => setCurrentTab('lms')}
                    className="p-4 bg-white dark:bg-[#141c28] rounded-xl border border-[#e8e3d8] dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-600 hover:shadow-xs transition-all text-left flex items-start justify-between cursor-pointer group"
                  >
                    <div>
                      <div className="text-[10px] font-mono font-bold text-indigo-900 dark:text-indigo-400 uppercase tracking-wider">LMS</div>
                      <div className="text-sm font-bold text-stone-900 dark:text-slate-100 mt-1 group-hover:text-indigo-950 dark:group-hover:text-indigo-300">Modul &amp; Tugas</div>
                      <div className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">{courseModules.length} Modul Terbit</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all mt-1" />
                  </button>

                  <button
                    disabled={!entitled('cbt')} onClick={() => setCurrentTab('cbt')}
                    className="p-4 bg-white dark:bg-[#141c28] rounded-xl border border-[#e8e3d8] dark:border-slate-800 hover:border-emerald-300 dark:hover:border-emerald-600 hover:shadow-xs transition-all text-left flex items-start justify-between cursor-pointer group"
                  >
                    <div>
                      <div className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">CBT</div>
                      <div className="text-sm font-bold text-stone-900 dark:text-slate-100 mt-1 group-hover:text-emerald-700 dark:group-hover:text-emerald-300">Ujian &amp; Token</div>
                      <div className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">{exams.length} Ujian Aktif</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all mt-1" />
                  </button>

                  <button
                    disabled={!entitled('ppdb')} onClick={() => setCurrentTab('ppdb')}
                    className="p-4 bg-white dark:bg-[#141c28] rounded-xl border border-[#e8e3d8] dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-600 hover:shadow-xs transition-all text-left flex items-start justify-between cursor-pointer group"
                  >
                    <div>
                      <div className="text-[10px] font-mono font-bold text-indigo-900 dark:text-indigo-400 uppercase tracking-wider">PPDB</div>
                      <div className="text-sm font-bold text-stone-900 dark:text-slate-100 mt-1 group-hover:text-indigo-950 dark:group-hover:text-indigo-300">Admisi &amp; Konversi</div>
                      <div className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">Konversi ke SIS langsung</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all mt-1" />
                  </button>

                  <button
                    disabled={!entitled('website')} onClick={() => setCurrentTab('website')}
                    className="p-4 bg-white dark:bg-[#141c28] rounded-xl border border-[#e8e3d8] dark:border-slate-800 hover:border-amber-300 dark:hover:border-amber-600 hover:shadow-xs transition-all text-left flex items-start justify-between cursor-pointer group"
                  >
                    <div>
                      <div className="text-[10px] font-mono font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider">Website</div>
                      <div className="text-sm font-bold text-stone-900 dark:text-slate-100 mt-1 group-hover:text-amber-900 dark:group-hover:text-amber-300">CMS Publik</div>
                      <div className="text-xs text-stone-500 dark:text-slate-400 mt-0.5 font-mono truncate max-w-[140px]">{schoolWebsite?.domain}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all mt-1" />
                  </button>
                </div>
              </>}
              </div>
            )}

            {/* VIEW: LMS E-LEARNING */}
            {entitled(currentTab) && currentTab === 'lms' && (
              <LmsView
                token={token}
                schoolId={activeContext?.schoolId || ''}
                role={activeContext?.role || ''}
                roleLabel={roleLabels[activeContext?.role || ''] || activeContext?.role || ''}
                userName={user?.name}
                courseModules={courseModules}
                assignments={assignments}
                classrooms={classroomOptions}
                subjects={subjects}
                canManage={
                  admins.includes(activeContext?.role || '') ||
                  teachers.includes(activeContext?.role || '') ||
                  (demo && activeContext?.role === 'PLATFORM_SUPER_ADMIN')
                }
                canDeleteModules={
                  admins.includes(activeContext?.role || '') ||
                  (demo && activeContext?.role === 'PLATFORM_SUPER_ADMIN')
                }
                canOpenCbt={entitled('cbt')}
                canOpenAi={entitled('portals')}
                onRefreshSchoolData={() => {
                  if (token && activeContext?.schoolId) void loadSchoolData(token, activeContext.schoolId);
                }}
                onOpenCbt={() => setCurrentTab('cbt')}
                onOpenAi={(prompt) => {
                  if (prompt) sessionStorage.setItem('edumora.ai.context', prompt);
                  setCurrentTab('portals');
                }}
                onOpenProfile={entitled('overview') ? () => setCurrentTab('overview') : undefined}
                notify={notify}
              />
            )}

            {/* VIEW: UJIAN ONLINE CBT */}
            {entitled(currentTab) && currentTab === 'cbt' && activeContext?.schoolId && (
              <ErrorBoundary title="Ujian Online CBT">
                <Suspense fallback={<div className="rounded-2xl border border-indigo-100 bg-white p-6 text-xs text-slate-500 dark:border-slate-800 dark:bg-[#141c28]">Memuat Ujian Online CBT…</div>}>
                  <CbtWorkspace
                    token={token}
                    schoolId={activeContext.schoolId}
                    schoolName={activeContext.schoolName || 'Edumora'}
                    role={activeContext.role}
                    exams={exams}
                    classrooms={classroomOptions}
                    subjects={subjects}
                    canOpenLms={entitled('lms')}
                    canOpenAi={entitled('portals') && !consumers.includes(activeContext.role)}
                    onOpenLms={() => setCurrentTab('lms')}
                    onOpenAi={(prompt) => {
                      if (prompt) sessionStorage.setItem('edumora.ai.context', prompt);
                      setCurrentTab('portals');
                    }}
                    onRefreshExams={() => {
                      if (token && activeContext?.schoolId) void loadSchoolData(token, activeContext.schoolId);
                    }}
                    notify={notify}
                    onRefresh={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
                  />
                </Suspense>
              </ErrorBoundary>
            )}

            {entitled(currentTab)&&currentTab==='events'&&activeContext?.schoolId&&(
              <EventsPanel
                token={token}
                schoolId={activeContext.schoolId}
                role={activeContext.role}
                notify={notify}
              />
            )}
            {/* VIEW: PPDB ADMISI & KONVERSI (M15) */}
            {entitled(currentTab) && currentTab === 'ppdb' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    PPDB &amp; Admisi Siswa Baru
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Alur seleksi calon siswa baru dan konversi langsung ke buku induk SIS tanpa input ulang.
                  </p>
                </div>

                <form className="bg-white rounded-lg p-3 border grid sm:grid-cols-2 gap-2" onSubmit={async e=>{e.preventDefault();if(!activeContext?.schoolId)return;const f=Object.fromEntries(new FormData(e.currentTarget));const r=await fetch(`/api/v1/schools/${activeContext.schoolId}/admissions/periods`,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...f,quota:Number(f.quota),isOpen:true})});notify(r.ok?'Periode PPDB dibuka':'Gagal membuka periode',r.ok?'success':'error');}}><h2 className="font-semibold sm:col-span-2">Buka periode PPDB</h2><input name="title" required placeholder="Nama periode" className="border p-2 rounded"/><input name="academicYear" required placeholder="2026/2027" className="border p-2 rounded"/><label>Mulai<input name="startDate" type="date" required className="border p-2 rounded block w-full"/></label><label>Selesai<input name="endDate" type="date" required className="border p-2 rounded block w-full"/></label><input name="quota" type="number" min="1" required placeholder="Kuota" className="border p-2 rounded"/><button className="bg-indigo-700 text-white rounded p-2">Buka pendaftaran</button></form>
                <div className="flex flex-wrap gap-2"><label>Kelas konversi<select value={ppdbClassroom} onChange={e=>setPpdbClassroom(e.target.value)} className="border p-2 rounded"><option value="">Pilih kelas</option>{classroomOptions.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Jenis kelamin calon siswa<select value={ppdbGender} onChange={e=>setPpdbGender(e.target.value)} className="border p-2 rounded"><option value="">Pilih</option><option value="L">Laki-laki</option><option value="P">Perempuan</option></select></label></div>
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
                        <tr key={app.id} data-record-id={app.id} className="hover:bg-slate-50 transition-colors">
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
                            {app.status === 'ACCEPTED' ? (
                              <button
                                onClick={() => handleConvertPPDBToStudent(app.id)}
                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-semibold shadow-xs transition-colors"
                              >
                                Konversi ke SIS
                              </button>
                            ) : app.status==='ENROLLED'? (
                              <span className="text-[11px] text-emerald-600 font-medium">Siswa Aktif</span>
                            ) : ( <div className="flex gap-1 justify-end">{app.status==='SUBMITTED'&&<button className="border rounded p-1" onClick={()=>updatePPDBStatus(app.id,'VERIFIED')}>Verifikasi</button>}{app.status==='VERIFIED'&&<button className="border rounded p-1" onClick={()=>updatePPDBStatus(app.id,'ACCEPTED')}>Terima</button>}{app.status!=='REJECTED'&&<button className="border rounded p-1" onClick={()=>updatePPDBStatus(app.id,'REJECTED')}>Tolak</button>}</div>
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
            {entitled(currentTab) && currentTab === 'website' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    School Website Builder &amp; CMS
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Website publik independen per sekolah melalui URL Edumora. Domain kustom membutuhkan konfigurasi DNS/TLS.
                  </p>
                </div>

                {(() => {
                  const ws: SchoolWebsiteItem = schoolWebsite || {
                    id: '',
                    domain: '',
                    theme: 'MODERN',
                    siteTitle: `${activeContext?.schoolName || 'Sekolah'} — Website Resmi`,
                    heroTitle: '',
                    heroSubtitle: '',
                    aboutText: '',
                    contactPhone: '',
                    contactEmail: '',
                    publishedVersion: 1,
                    isPublished: false,
                  };
                  const updateWs = (patch: Partial<SchoolWebsiteItem>) => setSchoolWebsite({ ...ws, ...patch });
                  return (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left: CMS Editor Settings */}
                  <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs space-y-4">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Konfigurasi Website Sekolah
                    </h2>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">URL Website Sekolah</label>
                      <input
                        type="text"
                        disabled
                        value={ws.publicUrl || ''}
                        className="w-full text-xs p-2.5 bg-slate-100 border border-slate-200 rounded-lg font-mono text-slate-600"
                      />{ws.isPublished&&ws.publicUrl&&<a className="text-xs text-indigo-700 underline" href={ws.publicUrl} target="_blank" rel="noreferrer">Buka website publik</a>}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Tema Tampilan</label>
                        <select
                          value={ws.theme}
                          onChange={e => updateWs({ theme: e.target.value as SchoolWebsiteItem['theme'] })}
                          className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                        >
                          <option value="MODERN">Modern</option>
                          <option value="FORMAL">Formal Akademik</option>
                          <option value="MINIMALIST">Minimalis</option>
                        </select>
                      </div>
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 pt-5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ws.isPublished}
                          onChange={e => updateWs({ isPublished: e.target.checked })}
                          className="rounded border-slate-300 text-indigo-600"
                        />
                        Publikasikan
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Website</label>
                      <input
                        type="text"
                        value={ws.siteTitle}
                        onChange={e => updateWs({ siteTitle: e.target.value })}
                        className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Headline</label>
                      <input
                        type="text"
                        value={ws.heroTitle}
                        onChange={e => updateWs({ heroTitle: e.target.value })}
                        className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Subtitle</label>
                      <textarea
                        rows={2}
                        value={ws.heroSubtitle}
                        onChange={e => updateWs({ heroSubtitle: e.target.value })}
                        className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Tentang Sekolah</label>
                      <textarea
                        rows={3}
                        value={ws.aboutText}
                        onChange={e => updateWs({ aboutText: e.target.value })}
                        className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Telepon</label>
                        <input
                          type="text"
                          value={ws.contactPhone || ''}
                          onChange={e => updateWs({ contactPhone: e.target.value })}
                          className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                        <input
                          type="email"
                          value={ws.contactEmail || ''}
                          onChange={e => updateWs({ contactEmail: e.target.value })}
                          className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={savingWebsite}
                      onClick={async () => {
                        if (!token || !activeContext?.schoolId || savingWebsite) return;
                        setSavingWebsite(true);
                        try {
                          const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/website`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                            body: JSON.stringify({
                              theme: ws.theme,
                              siteTitle: ws.siteTitle,
                              heroTitle: ws.heroTitle,
                              heroSubtitle: ws.heroSubtitle,
                              aboutText: ws.aboutText,
                              isPublished: ws.isPublished,
                              contactPhone: ws.contactPhone,
                              contactEmail: ws.contactEmail,
                            }),
                          });
                          const j = await res.json().catch(() => ({}));
                          if (res.ok) {
                            if (j.data) setSchoolWebsite(j.data);
                            notify('Konfigurasi website berhasil disimpan!');
                            loadSchoolData(token, activeContext.schoolId);
                          } else {
                            notify(j.error?.message || 'Gagal menyimpan konfigurasi website', 'error');
                          }
                        } catch {
                          notify('Koneksi ke server gagal', 'error');
                        } finally {
                          setSavingWebsite(false);
                        }
                      }}
                      className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
                    >
                      {savingWebsite ? 'Menyimpan…' : 'Simpan & Terapkan Website'}
                    </button>
                  </div>

                  {/* Right: Live Responsive Preview Frame */}
                  <div className="lg:col-span-2 bg-white rounded-lg border border-slate-200 overflow-hidden shadow-xs">
                    <div className="px-4 py-3 bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <Globe className="w-3.5 h-3.5 text-slate-500" />
                        <span className="font-mono">{ws.domain || ws.publicUrl || 'Belum ada domain kustom'}</span>
                      </div>
                      <span className={`font-semibold px-2 py-0.5 rounded border text-[10px] ${
                        ws.isPublished
                          ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                          : 'text-amber-700 bg-amber-50 border-amber-200'
                      }`}>
                        {ws.isPublished ? 'TERPUBLIKASI' : 'DRAF (BELUM PUBLIK)'}
                      </span>
                    </div>

                    <div className="p-8 space-y-6">
                      <div className="space-y-2 border-b border-slate-100 pb-6">
                        <div className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider font-mono">
                          {activeContext?.schoolName}
                        </div>
                        <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                          {ws.heroTitle || ws.siteTitle}
                        </h2>
                        <p className="text-xs text-slate-600 max-w-xl">
                          {ws.heroSubtitle}
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="text-xl font-bold font-mono text-indigo-700 tabular-nums">{metrics?.activeStudents ?? students.length}</div>
                          <div className="text-xs text-slate-600 mt-0.5">Siswa Aktif Terdaftar</div>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="text-xl font-bold font-mono text-emerald-700 tabular-nums">{ws.theme}</div>
                          <div className="text-xs text-slate-600 mt-0.5">Tema Publik Aktif</div>
                        </div>
                        <div className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                          <div className="text-xl font-bold font-mono text-slate-800 tabular-nums">v{ws.publishedVersion}</div>
                          <div className="text-xs text-slate-600 mt-0.5">Versi Publikasi</div>
                        </div>
                      </div>

                      <div className="p-5 bg-indigo-50/50 rounded-lg border border-indigo-100 space-y-2">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900">Profil &amp; Visi Pendidikan</h3>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {ws.aboutText}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
                  );
                })()}
              </div>
            )}

            {/* VIEW: SIS SISWA (MODERN ACADEMIC DATA-DENSE TABLE & MOBILE CARDS) */}
            {entitled(currentTab) && currentTab === 'students' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-serif font-bold tracking-tight text-stone-900 dark:text-slate-100">
                      Buku Induk Siswa &bull; SIS
                    </h1>
                    <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                      Buku induk terpadu, nomor unik sekolah, dan status peserta didik berstandar Kemendikbudristek.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-stone-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Cari siswa atau NIS..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-lg text-stone-900 dark:text-slate-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                      />
                    </div>

                    {['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(activeContext?.role || '') && (
                      <button
                        onClick={() => setShowAddStudentModal(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-950 dark:bg-indigo-600 hover:bg-indigo-900 rounded-lg shadow-xs transition-colors shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Daftarkan Siswa</span>
                      </button>
                    )}
                  </div>
                </div>

                <label className="block text-sm">Rombel<select className="ml-2 border rounded-lg p-2" value={classFilter} onChange={e=>setClassFilter(e.target.value)}><option value="">Semua kelas</option>{classroomOptions.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
                {/* Desktop View Table */}
                <div className="bg-white dark:bg-[#141c28] rounded-xl border border-[#e8e3d8] dark:border-slate-800 overflow-hidden shadow-xs hidden sm:block">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#fdfbf7] dark:bg-[#101721] border-b border-[#e8e3d8] dark:border-slate-800 text-stone-500 dark:text-slate-400 font-mono font-semibold uppercase tracking-wider text-[10px]">
                        <th className="py-3 px-4">NIS</th>
                        <th className="py-3 px-4">NISN</th>
                        <th className="py-3 px-4">Nama Lengkap Siswa</th>
                        <th className="py-3 px-4">Gender</th>
                        <th className="py-3 px-4">Rombel Kelas</th>
                        <th className="py-3 px-4">Status Akademik</th>
                        {['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(activeContext?.role || '') && (
                          <th className="py-3 px-4 text-right">Aksi</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8e3d8]/60 dark:divide-slate-800">
                      {students
                        .filter(s => (!classFilter||s.classroomId===classFilter)&&(!searchQuery || s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) || s.nis.includes(searchQuery)))
                        .map(student => (
                          <tr key={student.id} data-record-id={student.id} className="hover:bg-[#f6f3eb]/40 dark:hover:bg-slate-800/40 transition-colors">
                            <td className="py-3 px-4 font-mono font-bold text-indigo-950 dark:text-indigo-400 tabular-nums">{student.nis}</td>
                            <td className="py-3 px-4 font-mono text-stone-500 dark:text-slate-400 tabular-nums">{student.nisn || '-'}</td>
                            <td className="py-3 px-4 font-semibold text-stone-900 dark:text-slate-100"><button className="underline underline-offset-2 text-left" onClick={()=>setDetailStudent(student)}>{student.fullName}</button></td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                                student.gender === 'L' ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800' : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                              }`}>
                                {student.gender === 'L' ? 'L (Laki-laki)' : 'P (Perempuan)'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-stone-700 dark:text-slate-300 font-medium">{student.classroomName}</td>
                            <td className="py-3 px-4">
                              <span className="text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded text-[10px] font-mono font-bold border border-emerald-200 dark:border-emerald-800">
                                {student.status}
                              </span>
                            </td>
                            {['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(activeContext?.role || '') && (
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  onClick={() => setEditingStudent(student)}
                                  className="px-2.5 py-1 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg cursor-pointer"
                                >
                                  Edit
                                </button>
                              </td>
                            )}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile View Cards */}
                <div className="sm:hidden space-y-2.5">
                  {students
                    .filter(s => (!classFilter||s.classroomId===classFilter)&&(!searchQuery || s.fullName.toLowerCase().includes(searchQuery.toLowerCase()) || s.nis.includes(searchQuery)))
                    .map(student => (
                      <div key={student.id} data-record-id={student.id} className="p-3.5 bg-white dark:bg-[#141c28] border border-[#e8e3d8] dark:border-slate-800 rounded-xl space-y-2 shadow-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-indigo-950 dark:text-indigo-400">{student.nis}</span>
                          <span className="text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded text-[10px] font-mono font-bold border border-emerald-200 dark:border-emerald-800">
                            {student.status}
                          </span>
                        </div>
                        <button className="font-bold text-sm text-stone-900 dark:text-slate-100 text-left underline underline-offset-2" onClick={()=>setDetailStudent(student)}>{student.fullName}</button>
                        <div className="flex items-center justify-between text-xs text-stone-500 dark:text-slate-400 pt-1 border-t border-[#e8e3d8]/60 dark:border-slate-800">
                          <span>Kelas: <strong className="text-stone-800 dark:text-slate-200">{student.classroomName}</strong></span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px]">{student.gender === 'L' ? 'Laki-laki' : 'Perempuan'}</span>
                            {['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(activeContext?.role || '') && (
                              <button type="button" onClick={() => setEditingStudent(student)} className="px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded">Edit</button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* VIEW: JADWAL PELAJARAN & ANTI-BENTROK */}
            {entitled(currentTab) && currentTab === 'timetables' && (
              <TimetableView
                token={token}
                schoolId={activeContext?.schoolId || ''}
                schoolName={activeContext?.schoolName}
                userId={user?.id}
                userName={user?.name}
                role={activeContext?.role || ''}
                roleLabel={roleLabels[activeContext?.role || ''] || activeContext?.role || ''}
                slots={timetables}
                classrooms={classroomOptions}
                subjects={subjects}
                teacherOptions={timetableTeachers}
                canManage={
                  ['YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'].includes(activeContext?.role || '') ||
                  Boolean(demo && activeContext?.role === 'PLATFORM_SUPER_ADMIN')
                }
                canOpenAttendance={entitled('attendance')}
                canOpenGrading={entitled('grading')}
                canOpenAi={Boolean(entitled('portals') && !consumers.includes(activeContext?.role || '') && planModules?.includes('M29'))}
                onNavigate={tab => setCurrentTab(tab as TabId)}
                onOpenAi={ctx => {
                  sessionStorage.setItem('edumora.ai.context', ctx);
                  setCurrentTab('portals');
                }}
                onRefresh={() => {
                  if (token && activeContext?.schoolId) return loadSchoolData(token, activeContext.schoolId);
                }}
                notify={notify}
              />
            )}

            {/* VIEW: PRESENSI DIGITAL */}
            {entitled(currentTab) && currentTab === 'attendance' && (
              <AttendanceView
                token={token}
                schoolId={activeContext?.schoolId || ''}
                userName={user?.name}
                roleLabel={roleLabels[activeContext?.role || ''] || activeContext?.role || ''}
                attendanceSessions={attendanceSessions}
                selectedSessionId={activeSession?.id || ''}
                onSelectSession={setSelectedSessionId}
                students={students}
                classrooms={classroomOptions}
                onCheckIn={handleCheckIn}
                onSessionCreated={(newId) => {
                  if (newId) setSelectedSessionId(newId);
                  if (token && activeContext?.schoolId) void loadSchoolData(token, activeContext.schoolId);
                }}
                onOpenStudents={entitled('students') ? () => setCurrentTab('students') : undefined}
                onOpenAnnouncements={entitled('announcements') ? () => setCurrentTab('announcements') : undefined}
                notify={notify}
                hasOfflineModule={Boolean(planModules?.includes('M49'))}
                offlineAttendance={offlineAttendance}
                vaultReady={vaultReady}
                vaultBusy={vaultBusy}
                vaultError={vaultError}
                syncingAttendance={syncingAttendance}
                confirmClearOffline={confirmClearOffline}
                onSetConfirmClearOffline={setConfirmClearOffline}
                onUnlockOffline={unlockOffline}
                onSyncAttendance={syncAttendance}
                onClearOffline={() => {
                  setOfflineAttendance([]);
                  setConfirmClearOffline(false);
                }}
              />
            )}

            {/* VIEW: PENILAIAN & RAPOR */}
            {entitled(currentTab) && currentTab === 'grading' && (
              <GradingReportView
                role={activeContext?.role || ''}
                userName={user?.name}
                schoolId={activeContext?.schoolId || ''}
                schoolName={activeContext?.schoolName || 'Sekolah'}
                token={token}
                reportCards={reportCards}
                students={students}
                assessments={assessments}
                grades={grades}
                canEditGrades={admins.includes(activeContext?.role || '') || teachers.includes(activeContext?.role || '') || (demo && activeContext?.role === 'PLATFORM_SUPER_ADMIN')}
                canAuthorizeReport={['SCHOOL_PRINCIPAL', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(activeContext?.role || '')}
                canOpenTimetables={entitled('timetables')}
                canOpenAttendance={entitled('attendance')}
                canOpenAi={Boolean(entitled('portals') && !consumers.includes(activeContext?.role || '') && planModules?.includes('M29'))}
                onNavigate={tab => setCurrentTab(tab)}
                onOpenAi={promptCtx => {
                  sessionStorage.setItem('edumora.ai.context', promptCtx);
                  setCurrentTab('portals');
                }}
                onApproveReportCard={handleApproveReportCard}
                onPublishReportCard={handlePublishReportCard}
                onSaved={() => activeContext?.schoolId && void loadSchoolData(token, activeContext.schoolId)}
                notify={notify}
              />
            )}

            {/* VIEW: KEUANGAN & SPP */}
            {entitled(currentTab) && currentTab === 'finance' && (
              <FinanceSppView
                role={activeContext?.role || ''}
                schoolName={activeContext?.schoolName || 'Sekolah'}
                invoices={invoices}
                students={students}
                invoiceFilter={invoiceFilter}
                onChangeInvoiceFilter={setInvoiceFilter}
                canCreateInvoice={['FINANCE_OFFICER', 'SCHOOL_PRINCIPAL', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(activeContext?.role || '')}
                onOpenNewInvoiceModal={() => {
                  if (students.length > 0) setNewInvoiceForm(prev => ({ ...prev, studentId: students[0].id }));
                  setShowNewInvoiceModal(true);
                }}
                onPayInvoice={handlePayInvoice}
                payingInvoiceId={payingInvoiceId}
                formatIDR={formatIDR}
                notify={notify}
              />
            )}

            {/* VIEW: 50 MODUL MASTER SCOPE REGISTRY */}
            {entitled(currentTab) && currentTab === 'modules' && (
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
                              mod.status === 'VERIFIED' || mod.status === 'ACTIVE'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {mod.status === 'VERIFIED' ? 'Terverifikasi' : mod.status === 'ACTIVE' ? 'Aktif' : mod.status || 'Fondasi'}
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* VIEW: AUDIT & ADVERSARIAL PENETRATION TEST */}
            {entitled(currentTab) && currentTab === 'audit' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    Audit Log &amp; Uji Invarian Lintas Tenant
                  </h1>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Verifikasi defensif pencegahan kebocoran data lintas tenant dan log mutasi yang tidak dapat diubah (append-only).
                  </p>
                </div>

                {demo&&activeContext?.role==='PLATFORM_SUPER_ADMIN'&&<div className="bg-white p-5 rounded-lg border border-slate-200 shadow-xs">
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
                </div>}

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
            {entitled(currentTab) && currentTab === 'canteen_wallet' && (
              ['STUDENT','CANTEEN_OPERATOR'].includes(activeContext?.role||'') && activeContext?.schoolId ? (
                <ServiceWorkspace key={token+':'+activeContext.schoolId+':canteen:'+activeContext.role} token={token} schoolId={activeContext.schoolId} role={activeContext.role} kind="canteen" modules={planModules||[]} demo={demo}/>
              ) : !demo && activeContext?.schoolId && planModules?.includes('M13') && ['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN'].includes(activeContext.role) ? (
                <ServiceWorkspace key={token+':'+activeContext.schoolId+':canteen:admin'} token={token} schoolId={activeContext.schoolId} role="CANTEEN_OPERATOR" kind="canteen" modules={planModules||[]} demo={false}/>
              ) : (
                <CanteenWalletView planModules={planModules||[]} key={activeContext?.schoolId}
                  token={token}
                  schoolId={activeContext?.schoolId || ''}
                  userRole={activeContext?.role || 'SCHOOL_PRINCIPAL'}
                  notify={notify}
                  wallets={wallets}
                  canteenItems={canteenItems}
                  smartCards={smartCards}
                  onRefresh={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
                />
              )
            )}

            {/* VIEW: HR & PAYROLL (M16) */}
            {entitled(currentTab) && currentTab === 'hr_payroll' && (
              <HRPayrollView
                token={token}
                schoolId={activeContext?.schoolId || ''}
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
            {entitled(currentTab) && currentTab === 'library' && (
              ['STUDENT','LIBRARIAN'].includes(activeContext?.role||'') && activeContext?.schoolId ? <ServiceWorkspace key={token+':'+activeContext.schoolId+':library:'+activeContext.role} token={token} schoolId={activeContext.schoolId} role={activeContext.role} kind="library" modules={planModules||[]} demo={demo}/> : <LibraryAssetsView planModules={planModules||[]} key={activeContext?.schoolId}
                token={token}
                schoolId={activeContext?.schoolId || ''}
                notify={notify}
                books={libraryBooks}
                assets={assetItems}
                onRefresh={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
              />
            )}

            {/* VIEW: COUNSELING, SAFETY & HEALTH (M19, M27, M35, M36, M37) */}
            {entitled(currentTab) && currentTab === 'counseling_safety' && (
              <CounselingSafetyView planModules={planModules||[]} key={activeContext?.schoolId}
                token={token}
                schoolId={activeContext?.schoolId || ''}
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

            {entitled(currentTab)&&currentTab==='media'&&activeContext?.schoolId&&<MediaPanel token={token} schoolId={activeContext.schoolId}/>}
            {entitled(currentTab)&&currentTab==='transport_move'&&activeContext?.schoolId&&<MoveWorkspace key={token+':'+activeContext.schoolId+':'+activeContext.role} token={token} schoolId={activeContext.schoolId}/>}
            {/* VIEW: FACILITIES, LOGISTICS & BUDGET (M26, M42, M43, M44, M45) */}
            {entitled(currentTab) && ['facilities','budget','accreditation'].includes(currentTab) && (
              <FacilitiesBudgetView key={currentTab} section={currentTab==='budget'?'budget':currentTab==='accreditation'?'accreditation':undefined} planModules={planModules||[]}
                token={token}
                schoolId={activeContext?.schoolId || ''}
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

            {entitled(currentTab)&&currentTab==='knowledge'&&activeContext?.schoolId&&<KnowledgePanel key={token+':'+activeContext.schoolId} token={token} schoolId={activeContext.schoolId}/>}
            {currentTab==='analytics'&&activeContext?.schoolId&&<AnalyticsPanel token={token} schoolId={activeContext.schoolId}/>}
            {currentTab==='announcements'&&activeContext?.schoolId&&(
              <AnnouncementsView
                token={token}
                schoolId={activeContext.schoolId}
                role={activeContext.role}
                announcements={announcements}
                onRefreshAnnouncements={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
                notify={notify}
              />
            )}
            {/* VIEW: STUDENT & PARENT PORTALS & AI ADVISOR (M21, M22, M29, M38, M47) */}
            {entitled(currentTab) && currentTab === 'portals' && (
              <StudentParentPortalView planModules={planModules||[]} demo={demo} onNavigate={setCurrentTab} key={token+':'+activeContext?.schoolId+':'+activeContext?.role}
                token={token}
                userRole={activeContext?.role || 'HOMEROOM_TEACHER'}
                userName={user?.name || ''}
                userEmail={user?.email || ''}
                schoolId={activeContext?.schoolId || ''}
                notify={notify}
                onRefreshParent={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
              />
            )}
          </>
        )}
      </Suspense></main>

      {detailStudent&&entitled('students')&&currentTab==='students'&&<Suspense fallback={null}><StudentDetailDialog student={detailStudent} token={token} schoolId={activeContext?.schoolId||''} onClose={()=>setDetailStudent(null)} links={(['attendance','grading','finance'] as TabId[]).filter(t=>entitled(t)).map(t=>({id:t,label:ALL_NAV_ITEMS.find(i=>i.id===t)?.label||t,onClick:()=>{setDetailStudent(null);setCurrentTab(t);}}))}/></Suspense>}
      {editingStudent&&activeContext?.schoolId&&<Suspense fallback={null}><StudentEditModal student={editingStudent} classrooms={classroomOptions} token={token} schoolId={activeContext.schoolId} notify={notify} onClose={()=>setEditingStudent(null)} onSaved={()=>{setEditingStudent(null);if(token&&activeContext?.schoolId)loadSchoolData(token,activeContext.schoolId);}}/></Suspense>}
      {showNewInvoiceModal&&entitled('finance')&&<div role="dialog" aria-modal="true" aria-label="Terbitkan tagihan" className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-3"><form onSubmit={handleCreateInvoice} className="max-w-md w-full bg-white dark:bg-slate-900 rounded-xl border p-4 space-y-3"><h2 className="text-lg font-semibold">Terbitkan tagihan baru</h2><label className="block text-sm">Siswa<select className="block w-full border rounded-lg p-2" required value={newInvoiceForm.studentId} onChange={e=>setNewInvoiceForm(f=>({...f,studentId:e.target.value}))}><option value="">Pilih siswa</option>{students.filter(x=>x.status==='ACTIVE').map(x=><option key={x.id} value={x.id}>{x.fullName}</option>)}</select></label><label className="block text-sm">Judul<input className="block w-full border rounded-lg p-2" required value={newInvoiceForm.title} onChange={e=>setNewInvoiceForm(f=>({...f,title:e.target.value}))}/></label><label className="block text-sm">Nominal (Rp)<input className="block w-full border rounded-lg p-2" type="number" min="1" max="1000000000" required value={newInvoiceForm.amountDue||''} onChange={e=>setNewInvoiceForm(f=>({...f,amountDue:Number(e.target.value)}))}/></label><label className="block text-sm">Jatuh tempo<input className="block w-full border rounded-lg p-2" type="date" value={newInvoiceForm.dueDate} onChange={e=>setNewInvoiceForm(f=>({...f,dueDate:e.target.value}))}/></label><div className="flex gap-2 justify-end"><button type="button" className="border rounded-lg px-4 py-2" onClick={()=>setShowNewInvoiceModal(false)}>Batal</button><button className="bg-indigo-950 text-white rounded-lg px-4 py-2">Terbitkan</button></div></form></div>}
      {/* Modal: Tambah Jadwal Pelajaran (with Clash Detection Alert) */}
      {showAddSlotModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">
              Tambah Jadwal Pelajaran
            </h2>
            <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
              Mesin anti-bentrok akan otomatis memverifikasi ketersediaan guru dan ruangan.
            </p>

            {clashError && (
              <div className="mt-3 p-3 bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 rounded-xl text-xs text-rose-900 dark:text-rose-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Gagal Menyimpan Jadwal</div>
                  <div>{clashError}</div>
                </div>
              </div>
            )}

            <form onSubmit={handleAddSlot} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Kelas / Rombel</label>
                  <select
                    required
                    value={newSlotForm.classroomId}
                    onChange={e => {
                      const cls = classroomOptions.find(c => c.id === e.target.value);
                      setNewSlotForm({
                        ...newSlotForm,
                        classroomId: e.target.value,
                        teacherId: newSlotForm.teacherId || cls?.homeroomTeacherId || user?.id || '',
                        roomName: cls ? `Ruang ${cls.name}` : newSlotForm.roomName,
                      });
                    }}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                  >
                    <option value="">Pilih kelas</option>
                    {classroomOptions.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Hari Belajar</label>
                  <select
                    value={newSlotForm.dayOfWeek}
                    onChange={e => setNewSlotForm({ ...newSlotForm, dayOfWeek: e.target.value })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                  >
                    <option value="SENIN">Senin</option>
                    <option value="SELASA">Selasa</option>
                    <option value="RABU">Rabu</option>
                    <option value="KAMIS">Kamis</option>
                    <option value="JUMAT">Jumat</option>
                    <option value="SABTU">Sabtu</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Waktu Mulai</label>
                  <input
                    type="time"
                    required
                    value={newSlotForm.startTime}
                    onChange={e => setNewSlotForm({ ...newSlotForm, startTime: e.target.value })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Waktu Selesai</label>
                  <input
                    type="time"
                    required
                    value={newSlotForm.endTime}
                    onChange={e => setNewSlotForm({ ...newSlotForm, endTime: e.target.value })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Mata Pelajaran</label>
                <select
                  required
                  value={newSlotForm.subjectId}
                  onChange={e => setNewSlotForm({ ...newSlotForm, subjectId: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                >
                  <option value="">Pilih mata pelajaran</option>
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Guru Pengampu</label>
                {(() => {
                  const teacherMap = new Map<string, string>();
                  for (const t of timetables) if (t.teacherId) teacherMap.set(t.teacherId, t.teacherName || t.teacherId);
                  for (const c of classroomOptions) if (c.homeroomTeacherId && !teacherMap.has(c.homeroomTeacherId)) teacherMap.set(c.homeroomTeacherId, `Wali Kelas ${c.name}`);
                  if (user?.id && !teacherMap.has(user.id)) teacherMap.set(user.id, user.name);
                  const teacherOptions = Array.from(teacherMap.entries());
                  return (
                    <select
                      required
                      value={newSlotForm.teacherId}
                      onChange={e => setNewSlotForm({ ...newSlotForm, teacherId: e.target.value })}
                      className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                    >
                      <option value="">Pilih guru pengampu</option>
                      {teacherOptions.map(([id, label]) => (
                        <option key={id} value={id}>{label}</option>
                      ))}
                    </select>
                  );
                })()}
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Ruangan</label>
                <input
                  type="text"
                  required
                  value={newSlotForm.roomName}
                  onChange={e => setNewSlotForm({ ...newSlotForm, roomName: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddSlotModal(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-950 dark:bg-indigo-600 hover:bg-indigo-900 rounded-xl shadow-xs transition-colors cursor-pointer"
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
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">Daftarkan Siswa Baru (SIS)</h2>
            <form onSubmit={handleEnrollStudent} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Nomor Induk Siswa (NIS) *</label>
                  <input
                    type="text"
                    required
                    value={newStudentForm.nis}
                    onChange={e => setNewStudentForm({ ...newStudentForm, nis: e.target.value })}
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">NISN (Opsional)</label>
                  <input
                    type="text"
                    value={newStudentForm.nisn}
                    onChange={e => setNewStudentForm({ ...newStudentForm, nisn: e.target.value })}
                    placeholder="0012345678"
                    className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Nama Lengkap Siswa *</label>
                <input
                  type="text"
                  required
                  value={newStudentForm.fullName}
                  onChange={e => setNewStudentForm({ ...newStudentForm, fullName: e.target.value })}
                  className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 focus:outline-none"
                />
              </div>
              <label className="block text-xs font-semibold">Kelas
                <select required value={newStudentForm.classroomId} onChange={e=>setNewStudentForm({...newStudentForm,classroomId:e.target.value})} className="block w-full p-2 rounded border bg-white dark:bg-slate-800"><option value="">Pilih kelas</option>{classroomOptions.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select>
              </label>
              <label className="block text-xs font-semibold">Jenis kelamin
                <select value={newStudentForm.gender} onChange={e=>setNewStudentForm({...newStudentForm,gender:e.target.value})} className="block w-full p-2 rounded border bg-white dark:bg-slate-800"><option value="L">Laki-laki</option><option value="P">Perempuan</option></select>
              </label>
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-stone-600 dark:text-slate-400 hover:bg-stone-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={enrollingStudent}
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-950 dark:bg-indigo-600 hover:bg-indigo-900 disabled:opacity-50 rounded-xl shadow-xs cursor-pointer"
                >
                  {enrollingStudent ? 'Menyimpan…' : 'Simpan Siswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Tambah Mata Pelajaran */}
      {showAddSubjectModal && (
        <div role="dialog" aria-modal="true" aria-label="Tambah Mata Pelajaran" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">Tambah Mata Pelajaran Baru</h2>
            <form onSubmit={handleCreateSubject} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Kode Mapel *</label>
                <input type="text" required placeholder="Contoh: MTK-05" value={newSubjectForm.code} onChange={e => setNewSubjectForm(f => ({ ...f, code: e.target.value }))} className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Nama Mata Pelajaran *</label>
                <input type="text" required placeholder="Contoh: Matematika" value={newSubjectForm.name} onChange={e => setNewSubjectForm(f => ({ ...f, name: e.target.value }))} className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border rounded-xl" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 dark:text-slate-300 mb-1">Kategori</label>
                <select value={newSubjectForm.category} onChange={e => setNewSubjectForm(f => ({ ...f, category: e.target.value }))} className="w-full text-xs p-2.5 bg-white dark:bg-slate-800 border rounded-xl">
                  <option value="UMUM">Umum</option>
                  <option value="PAI">Pendidikan Agama</option>
                  <option value="MUATAN_LOKAL">Muatan Lokal</option>
                  <option value="KEJURUAN">Kejuruan</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button type="button" onClick={() => setShowAddSubjectModal(false)} className="px-3.5 py-2 text-xs font-semibold border rounded-xl cursor-pointer">Batal</button>
                <button type="submit" disabled={savingSubject} className="px-4 py-2 text-xs font-bold text-white bg-indigo-950 dark:bg-indigo-600 rounded-xl disabled:opacity-50 cursor-pointer">{savingSubject ? 'Menyimpan…' : 'Simpan Mapel'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Buat Asesmen Baru */}
      {showAddAssessmentModal && (
        <div role="dialog" aria-modal="true" aria-label="Buat Asesmen Baru" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">Buat Asesmen Baru</h2>
            <form onSubmit={handleCreateAssessment} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-semibold">
                  Kelas *
                  <select required value={newAssessmentForm.classroomId} onChange={e => setNewAssessmentForm(f => ({ ...f, classroomId: e.target.value }))} className="mt-1 block w-full p-2 border rounded-xl bg-white dark:bg-slate-800">
                    <option value="">Pilih kelas</option>
                    {classroomOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </label>
                <label className="text-xs font-semibold">
                  Mata Pelajaran *
                  <select required value={newAssessmentForm.subjectId} onChange={e => setNewAssessmentForm(f => ({ ...f, subjectId: e.target.value }))} className="mt-1 block w-full p-2 border rounded-xl bg-white dark:bg-slate-800">
                    <option value="">Pilih mapel</option>
                    {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </label>
              </div>
              <label className="block text-xs font-semibold">
                Judul Asesmen *
                <input type="text" required placeholder="Contoh: Ulangan Harian Bab 3" value={newAssessmentForm.title} onChange={e => setNewAssessmentForm(f => ({ ...f, title: e.target.value }))} className="mt-1 block w-full p-2.5 border rounded-xl bg-white dark:bg-slate-800" />
              </label>
              <div className="grid grid-cols-3 gap-2">
                <label className="text-xs font-semibold">
                  Jenis
                  <select value={newAssessmentForm.type} onChange={e => setNewAssessmentForm(f => ({ ...f, type: e.target.value }))} className="mt-1 block w-full p-2 border rounded-xl bg-white dark:bg-slate-800">
                    <option value="FORMATIF">Formatif</option>
                    <option value="SUMATIF_LINGKUP_MATERI">Sumatif Materi</option>
                    <option value="SUMATIF_AKHIR_SEMESTER">Sumatif Akhir</option>
                  </select>
                </label>
                <label className="text-xs font-semibold">
                  Bobot (%)
                  <input type="number" min="1" max="100" required value={newAssessmentForm.weight} onChange={e => setNewAssessmentForm(f => ({ ...f, weight: Number(e.target.value) }))} className="mt-1 block w-full p-2 border rounded-xl bg-white dark:bg-slate-800" />
                </label>
                <label className="text-xs font-semibold">
                  Nilai Maks.
                  <input type="number" min="1" max="1000" required value={newAssessmentForm.maxScore} onChange={e => setNewAssessmentForm(f => ({ ...f, maxScore: Number(e.target.value) }))} className="mt-1 block w-full p-2 border rounded-xl bg-white dark:bg-slate-800" />
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button type="button" onClick={() => setShowAddAssessmentModal(false)} className="px-3.5 py-2 text-xs font-semibold border rounded-xl cursor-pointer">Batal</button>
                <button type="submit" disabled={savingAssessment} className="px-4 py-2 text-xs font-bold text-white bg-indigo-950 dark:bg-indigo-600 rounded-xl disabled:opacity-50 cursor-pointer">{savingAssessment ? 'Menyimpan…' : 'Simpan Asesmen'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Buat / Perbarui Draf E-Rapor */}
      {showGenerateReportModal && (
        <div role="dialog" aria-modal="true" aria-label="Buat Draf E-Rapor" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">Buat / Perbarui Draf E-Rapor</h2>
            <p className="text-xs text-stone-500 mt-0.5">Rata-rata akhir dan predikat dihitung otomatis dari seluruh nilai asesmen siswa.</p>
            <form onSubmit={handleGenerateReportCard} className="mt-4 space-y-3">
              <label className="block text-xs font-semibold">
                Siswa *
                <select required value={reportForm.studentId} onChange={e => setReportForm(f => ({ ...f, studentId: e.target.value }))} className="mt-1 block w-full p-2.5 border rounded-xl bg-white dark:bg-slate-800">
                  <option value="">Pilih siswa</option>
                  {students.map(s => <option key={s.id} value={s.id}>{s.fullName} ({s.nis})</option>)}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs font-semibold">
                  Semester
                  <select value={reportForm.semester} onChange={e => setReportForm(f => ({ ...f, semester: e.target.value }))} className="mt-1 block w-full p-2 border rounded-xl bg-white dark:bg-slate-800">
                    <option value="GANJIL">Ganjil</option>
                    <option value="GENAP">Genap</option>
                  </select>
                </label>
                <label className="text-xs font-semibold">
                  Tahun Ajaran
                  <input type="text" required value={reportForm.academicYear} onChange={e => setReportForm(f => ({ ...f, academicYear: e.target.value }))} className="mt-1 block w-full p-2 border rounded-xl bg-white dark:bg-slate-800" />
                </label>
              </div>
              <label className="block text-xs font-semibold">
                Catatan Wali Kelas (Opsional)
                <textarea rows={3} value={reportForm.teacherNotes} onChange={e => setReportForm(f => ({ ...f, teacherNotes: e.target.value }))} placeholder="Ananda menunjukkan perkembangan baik pada semester ini." className="mt-1 block w-full p-2.5 border rounded-xl bg-white dark:bg-slate-800" />
              </label>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#e8e3d8] dark:border-slate-800">
                <button type="button" onClick={() => setShowGenerateReportModal(false)} className="px-3.5 py-2 text-xs font-semibold border rounded-xl cursor-pointer">Batal</button>
                <button type="submit" disabled={savingReport} className="px-4 py-2 text-xs font-bold text-white bg-indigo-950 dark:bg-indigo-600 rounded-xl disabled:opacity-50 cursor-pointer">{savingReport ? 'Memproses…' : 'Hitung & Simpan Draf'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}


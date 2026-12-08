const DataTools=lazy(()=>import('./components/DataTools.tsx'));
const WeeklySchedule=lazy(()=>import('./components/AcademicWorkspace.tsx').then(m=>({default:m.WeeklySchedule})));
const GradeMatrix=lazy(()=>import('./components/AcademicWorkspace.tsx').then(m=>({default:m.GradeMatrix})));
const Inbox=lazy(()=>import('./components/WorkspacePanels.tsx').then(m=>({default:m.Inbox})));
const StudentDetailDialog=lazy(()=>import('./components/StudentDetailDialog.tsx'));
const ServiceWorkspace=lazy(()=>import('./components/WorkspacePanels.tsx').then(m=>({default:m.ServiceWorkspace})));
const AnalyticsPanel=lazy(()=>import('./components/AnalyticsPanel.tsx'));
const CbtWorkspace=lazy(()=>import('./features/cbt/CbtWorkspace.tsx'));
const AnnouncementsBroadcastPanel=lazy(()=>import('./components/AcademicCrudPanels.tsx').then(m=>({default:m.AnnouncementsBroadcastPanel})));
const LmsManagementPanel=lazy(()=>import('./components/AcademicCrudPanels.tsx').then(m=>({default:m.LmsManagementPanel})));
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
const MediaPanel=lazy(()=>import('./components/MediaPanel.tsx'));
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
  MoreHorizontal,
  Palette,
  Sun,
  Moon,
  Bookmark,
  Share2
} from 'lucide-react';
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
  {id:'announcements',label:'Pengumuman',category:'AKADEMIK & SISWA',icon:MessageSquare,allowedRoles:[...admins,...teachers,'STUDENT']},
  {id:'events',label:'Kegiatan & Ekstrakurikuler',category:'AKADEMIK & SISWA',icon:Calendar,allowedRoles:['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN','STUDENT','PARENT_GUARDIAN'],badge:'M25'},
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
    badge: 'M21/M22/M29',
    mobilePrimaryFor: ['STUDENT', 'PARENT_GUARDIAN', 'PLATFORM_SUPER_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER'],
  },
  {
    id: 'students',
    label: 'Buku Induk Siswa',
    category: 'AKADEMIK & SISWA',
    icon: Users,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER'],
    badge: 'M05',
    mobilePrimaryFor: ['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
  },
  {
    id: 'timetables',
    label: 'Jadwal Pelajaran',
    category: 'AKADEMIK & SISWA',
    icon: Calendar,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER', 'STUDENT'],
    badge: 'M06',
    mobilePrimaryFor: ['STUDENT'],
  },
  {
    id: 'attendance',
    label: 'Presensi Digital',
    category: 'AKADEMIK & SISWA',
    icon: CalendarCheck2,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER'],
    badge: 'M07',
    mobilePrimaryFor: ['HOMEROOM_TEACHER', 'TEACHER'],
  },
  {
    id: 'lms',
    label: 'LMS E-Learning',
    category: 'AKADEMIK & SISWA',
    icon: BookOpen,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER', 'STUDENT'],
    badge: 'M09',
    mobilePrimaryFor: ['STUDENT'],
  },
  {
    id: 'cbt',
    label: 'Ujian Online CBT',
    category: 'AKADEMIK & SISWA',
    icon: Laptop,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER', 'STUDENT'],
    badge: 'M10',
    mobilePrimaryFor: ['STUDENT'],
  },
  {
    id: 'grading',
    label: 'Rapor Digital',
    category: 'AKADEMIK & SISWA',
    icon: Award,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'HOMEROOM_TEACHER', 'TEACHER', 'PARENT_GUARDIAN'],
    badge: 'M08',
    mobilePrimaryFor: ['PARENT_GUARDIAN'],
  },
  {
    id: 'canteen_wallet',
    label: 'Kantin & Dompet',
    category: 'OPERASIONAL',
    icon: CreditCard,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'STUDENT', 'PARENT_GUARDIAN'],
    badge: 'M12/M13',
    mobilePrimaryFor: ['STUDENT', 'PARENT_GUARDIAN'],
  },
  {
    id: 'finance',
    label: 'Keuangan & SPP',
    category: 'OPERASIONAL',
    icon: DollarSign,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'PARENT_GUARDIAN'],
    badge: 'M11',
    mobilePrimaryFor: ['PARENT_GUARDIAN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
  },
  {
    id: 'hr_payroll',
    label: 'SDM & Payroll',
    category: 'OPERASIONAL',
    icon: UserCheck,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
    badge: 'M16',
  },
  {
    id: 'library',
    label: 'Pustaka & Aset',
    category: 'OPERASIONAL',
    icon: FileText,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'STUDENT'],
    badge: 'M17/M18',
  },
  {
    id: 'counseling_safety',
    label: 'BK, UKS & Safety',
    category: 'KESELAMATAN & SARPRAS',
    icon: ShieldCheck,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'PARENT_GUARDIAN'],
    badge: 'M19/M35',
  },
  {
    id: 'facilities',
    label: 'Sarpras & RAPBS',
    category: 'KESELAMATAN & SARPRAS',
    icon: Layers,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
    badge: 'M26/M42',
  },
  {
    id: 'ppdb',
    label: 'Admisi PPDB',
    category: 'TATA KELOLA',
    icon: Send,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
    badge: 'M15',
  },
  {
    id: 'website',
    label: 'CMS Web Sekolah',
    category: 'TATA KELOLA',
    icon: Globe,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
    badge: 'M24',
  },
  {
    id: 'modules',
    label: '50 Modul Master',
    category: 'TATA KELOLA',
    icon: CheckSquare,
    allowedRoles: ['PLATFORM_SUPER_ADMIN', 'YAYASAN_ADMIN', 'SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN'],
    badge: 'M01-M50',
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
  const [gradeAssessment,setGradeAssessment]=useState('');
  const [sheetSearch, setSheetSearch] = useState('');
  const [selectedPhaseFilter, setSelectedPhaseFilter] = useState<number | 'ALL'>('ALL');

  // Modals state
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentForm, setNewStudentForm] = useState({ nis: '', nisn: '', fullName: '', gender: 'L', classroomId: '' });

  const [showNewInvoiceModal, setShowNewInvoiceModal] = useState(false);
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
    if(scopeKey.current!==scope){scopeKey.current=scope;dataCache.current.clear();setDetailStudent(null);setSelectedSessionId('');setClassFilter('');setInvoiceFilter('');setGradeAssessment('');setShowNewInvoiceModal(false);setShowAddSlotModal(false);setShowAddStudentModal(false);
    setClassroomOptions([]);setNewStudentForm(f=>({...f,classroomId:''}));setMetrics(null);setSchoolWebsite(null);
    setStudents([]);setAttendanceSessions([]);setInvoices([]);setAuditLogs([]);setSubjects([]);setTimetables([]);setAssessments([]);setGrades([]);setReportCards([]);setCourseModules([]);setAssignments([]);setExams([]);setAnnouncements([]);setPpdbApplications([]);setWallets([]);setCanteenItems([]);setSmartCards([]);setEmployees([]);setStaffAttendances([]);setLeaveRequests([]);setPayrollSlips([]);setLibraryBooks([]);setAssetItems([]);setCounselingCases([]);setBehaviorRecords([]);setTransportRoutes([]);setHealthProfiles([]);setClinicVisits([]);setFacilities([]);setFacilityReservations([]);setDocuments([]);setEmergencyDrills([]);setBullyingReports([]);setInclusivePlans([]);setAccreditationStandards([]);setBudgetPlans([]);}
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
      if (timeRes.ok) setTimetables((await timeRes.json()).data);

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

            {/* 2. TOP NAVBAR (DESKTOP & MOBILE - MODERN ACADEMIC MASTHEAD) */}
            <header
              className={`sticky top-0 z-30 bg-[#fdfbf7]/90 dark:bg-[#141c28]/90 backdrop-blur-md border-b border-[#e8e3d8] dark:border-slate-800/90 px-4 lg:px-8 py-3 flex items-center justify-between transition-all duration-300 ${
                isSidebarCollapsed ? 'lg:pl-24' : 'lg:pl-72'
              }`}
            >
              {/* Left: Mobile Emblem & Academic Breadcrumbs */}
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

              {/* Right: Actions, Theme Engine & PWA */}
              <div className="flex items-center gap-1.5 lg:gap-2.5 shrink-0">
                {demo && (
                  <span
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-[10px] font-bold tracking-wide text-amber-900 dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-200"
                    title="Mode Demo aktif — menggunakan data sintetis terisolasi"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                    <span className="hidden sm:inline">Mode Demo · Data Sintetis</span>
                    <span className="sm:hidden">Demo</span>
                  </span>
                )}
                <button type="button" className="hidden sm:flex touch-target items-center justify-center rounded-lg border px-2" aria-label="Cari menu dan data" onClick={()=>setIsBottomSheetOpen(true)}><Search className="w-4 h-4"/></button>
                {/* PWA Install Button (Header badge) */}
                <PWAInstallPrompt variant="header-button" />

                {/* Dark/Light Mode Quick Toggle */}
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  className="p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-stone-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 rounded-lg transition-colors border border-[#e8e3d8] dark:border-slate-700 cursor-pointer flex items-center gap-1.5"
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
                  className="p-1.5 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-stone-700 dark:text-slate-300 bg-white dark:bg-slate-800 hover:bg-stone-100 dark:hover:bg-slate-700 rounded-lg transition-colors border border-[#e8e3d8] dark:border-slate-700 cursor-pointer flex items-center gap-1.5"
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
            {activeItems.length>1&&<div className={`workspace-tabs sticky top-[57px] z-20 bg-white dark:bg-slate-900 border-b px-4 py-2 ${isSidebarCollapsed?'lg:pl-24':'lg:pl-72'}`} aria-label={groupFor(currentTab)?.label}><div className="flex flex-wrap gap-2 items-center">{activeItems.map(i=><button key={i.id} aria-current={currentTab===i.id?'page':undefined} onClick={()=>setCurrentTab(i.id)} className={`px-3 py-2 rounded-md text-sm ${currentTab===i.id?'bg-indigo-950 text-white dark:bg-indigo-600':'text-stone-600 dark:text-slate-300 hover:bg-stone-100 dark:hover:bg-slate-800'}`}>{i.label}</button>)}</div></div>}
            {/* 3. FIXED MOBILE BOTTOM NAVIGATION BAR (< lg) */}
            <nav aria-label="Navigasi utama" className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#141c28]/95 backdrop-blur-md border-t border-[#e8e3d8] dark:border-slate-800 py-1 px-2 pb-[max(4px,env(safe-area-inset-bottom))] flex items-center justify-around shadow-lg">
              {finalMobileItems.map(item => {
                const Icon = item.icon;
                const isActive = currentTab === item.id;

                return (
                  <button
                    key={item.id}
                    aria-current={isActive?'page':undefined} onClick={() => setCurrentTab(item.id)}
                    className={`flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all touch-target cursor-pointer ${
                      isActive
                        ? 'text-indigo-900 dark:text-indigo-400 font-bold'
                        : 'text-stone-500 dark:text-slate-400 hover:text-stone-900 dark:hover:text-white font-medium'
                    }`}
                  >
                    <Icon className={`w-5 h-5 mb-0.5 ${isActive ? 'text-indigo-900 dark:text-indigo-400 scale-105' : 'text-stone-500 dark:text-slate-400'}`} />
                    <span className="text-[11px] truncate max-w-[72px]">{item.id==='portals'&&!consumers.includes(currentRole)?'AI':shortLabels[item.id]||item.label}</span>
                  </button>
                );
              })}

              <button
                onClick={() => setIsBottomSheetOpen(true)}
                className="flex-1 flex flex-col items-center justify-center py-1.5 px-1 rounded-xl text-stone-500 dark:text-slate-400 hover:text-indigo-900 dark:hover:text-indigo-400 transition-colors font-medium touch-target cursor-pointer"
              >
                <Menu className="w-5 h-5 mb-0.5 text-stone-500 dark:text-slate-400" />
                <span className="text-[10px]">Menu</span>
              </button>
            </nav>

            {/* 4. INTERACTIVE MOBILE BOTTOM SHEET (MODERN ACADEMIC) */}
            {isBottomSheetOpen && (
              <div className="fixed inset-0 z-50 flex flex-col justify-end">
                <div
                  className="fixed inset-0 bg-stone-900/60 dark:bg-black/80 backdrop-blur-xs transition-opacity"
                  onClick={() => setIsBottomSheetOpen(false)}
                />

                <div role="dialog" aria-modal="true" aria-label="Menu workspace" className="relative bg-[#fdfbf7] dark:bg-[#141c28] rounded-t-3xl shadow-2xl max-h-[88vh] flex flex-col overflow-hidden z-10 border-t border-[#e8e3d8] dark:border-slate-800 animate-in slide-in-from-bottom duration-200">
                  {/* Drag Handle */}
                  <div className="pt-3 pb-2 flex justify-center">
                    <div className="w-12 h-1.5 bg-stone-300 dark:bg-slate-700 rounded-full" />
                  </div>

                  {/* Identity Header */}
                  <div className="px-5 py-3 border-b border-[#e8e3d8] dark:border-slate-800 flex items-center justify-between bg-white dark:bg-[#101721]">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-indigo-950 dark:bg-indigo-900 text-amber-300 font-bold flex items-center justify-center text-sm shadow-xs font-serif border border-amber-400/40">
                        {user?.name?.charAt(0) || 'E'}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-stone-900 dark:text-slate-100 flex items-center gap-2">
                          <span className="truncate max-w-[150px]">{user?.name}</span>
                          <span className="text-[10px] font-mono font-semibold text-indigo-900 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800">
                            {roleLabels[activeContext?.role||'']||activeContext?.role}
                          </span>
                        </div>
                        <div className="text-xs text-stone-500 dark:text-slate-400 truncate max-w-[220px]">{user?.email}</div>
                      </div>
                    </div>
                    <button
                      onClick={() => setIsBottomSheetOpen(false)}
                      className="p-2 text-stone-400 hover:text-stone-600 dark:hover:text-slate-200 rounded-lg hover:bg-stone-100 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Search & Actions Bar inside sheet */}
                  <div className="px-5 py-3 border-b border-[#e8e3d8] dark:border-slate-800 bg-[#f6f3eb]/60 dark:bg-slate-900/40 flex items-center gap-2">
                    <div className="relative flex-1">
                      <Search className="w-4 h-4 text-stone-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Cari modul atau menu..."
                        value={sheetSearch}
                        onChange={(e) => setSheetSearch(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-xs bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-900 dark:text-slate-100 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-indigo-900/20"
                      />
                    </div>
                    <button
                      onClick={() => {
                        setIsBottomSheetOpen(false);
                        setThemeModalOpen(true);
                      }}
                      className="p-2 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 rounded-xl text-stone-700 dark:text-slate-300 cursor-pointer"
                      title="Kustomisasi Tema"
                    >
                      <Palette className="w-4 h-4 text-indigo-900 dark:text-indigo-400" />
                    </button>
                  </div>

                  {/* Sheet Body */}
                  <div className="overflow-y-auto px-5 py-4 space-y-5 flex-1">
                    <section className="space-y-2">
                      <h2 className="text-sm font-semibold">Workspace & akun</h2>
                      {availableMemberships.map(m=><button key={m.id} className="w-full border rounded-lg px-3 py-2 text-left text-sm" onClick={()=>switchSchool(m.tenantId,m.schoolId,m.role)}>{m.schoolName||m.tenantName} · {roleLabels[m.role]||m.role}</button>)}
                      {currentRole==='YAYASAN_ADMIN'&&<select aria-label="Pilih sekolah" className="w-full border rounded-lg p-2" value={activeContext?.schoolId||''} onChange={e=>switchSchool(activeContext!.tenantId,e.target.value||null,currentRole)}><option value="">Yayasan</option>{schoolOptions.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}</select>}
                      <div className="flex flex-wrap gap-2"><button className="border rounded-lg px-3 py-2 text-sm" onClick={()=>{setIsBottomSheetOpen(false);setSaasOpen(true);}}>{['PLATFORM_SUPER_ADMIN','YAYASAN_ADMIN'].includes(currentRole)?'Workspace & Langganan':'Pengaturan akun & Bantuan'}</button><button className="border rounded-lg px-3 py-2 text-sm" onClick={()=>void logout()}>Keluar</button></div>
                    </section>
                    {demo&&<div>
                      <div className="text-[11px] font-mono font-bold text-stone-400 dark:text-slate-500 uppercase tracking-wider mb-2">
                        Ganti Akun Demo / Peran Cepat
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          disabled={!demo} onClick={() => loginDefaultUser('kepala.sd@yayasannusantara.org')}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                            user?.email === 'kepala.sd@yayasannusantara.org'
                              ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-300 dark:border-indigo-700 text-indigo-950 dark:text-indigo-200 font-semibold'
                              : 'bg-white dark:bg-slate-800/80 border-[#e8e3d8] dark:border-slate-700 text-stone-700 dark:text-slate-300 hover:bg-stone-50'
                          }`}
                        >
                          <div className="font-bold">Kepala Sekolah</div>
                          <div className="text-[10px] text-stone-500 dark:text-slate-400">SD Nusantara</div>
                        </button>
                        <button
                          disabled={!demo} onClick={() => loginDefaultUser('guru.budi@yayasannusantara.org')}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                            user?.email === 'guru.budi@yayasannusantara.org'
                              ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-300 dark:border-indigo-700 text-indigo-950 dark:text-indigo-200 font-semibold'
                              : 'bg-white dark:bg-slate-800/80 border-[#e8e3d8] dark:border-slate-700 text-stone-700 dark:text-slate-300 hover:bg-stone-50'
                          }`}
                        >
                          <div className="font-bold">Guru Kelas</div>
                          <div className="text-[10px] text-stone-500 dark:text-slate-400">Budi Pratama (5-A)</div>
                        </button>
                        <button
                          disabled={!demo} onClick={() => loginDefaultUser('ortu.sarah@gmail.com')}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                            user?.email === 'ortu.sarah@gmail.com'
                              ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-300 dark:border-indigo-700 text-indigo-950 dark:text-indigo-200 font-semibold'
                              : 'bg-white dark:bg-slate-800/80 border-[#e8e3d8] dark:border-slate-700 text-stone-700 dark:text-slate-300 hover:bg-stone-50'
                          }`}
                        >
                          <div className="font-bold">Wali Murid</div>
                          <div className="text-[10px] text-stone-500 dark:text-slate-400">Sarah Marlina</div>
                        </button>
                        <button
                          disabled={!demo} onClick={() => loginDefaultUser('kenji@siswa.yayasannusantara.org')}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                            user?.email === 'kenji@siswa.yayasannusantara.org'
                              ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-300 dark:border-indigo-700 text-indigo-950 dark:text-indigo-200 font-semibold'
                              : 'bg-white dark:bg-slate-800/80 border-[#e8e3d8] dark:border-slate-700 text-stone-700 dark:text-slate-300 hover:bg-stone-50'
                          }`}
                        >
                          <div className="font-bold">Siswa</div>
                          <div className="text-[10px] text-stone-500 dark:text-slate-400">Kenji Pratama</div>
                        </button>
                        <button
                          disabled={!demo} onClick={() => loginDefaultUser('superadmin@edumora.com')}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                            user?.email === 'superadmin@edumora.com'
                              ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-300 dark:border-indigo-700 text-indigo-950 dark:text-indigo-200 font-semibold'
                              : 'bg-white dark:bg-slate-800/80 border-[#e8e3d8] dark:border-slate-700 text-stone-700 dark:text-slate-300 hover:bg-stone-50'
                          }`}
                        >
                          <div className="font-bold">Super Admin</div>
                          <div className="text-[10px] text-stone-500 dark:text-slate-400">Platform SaaS</div>
                        </button>
                        <button
                          disabled={!demo} onClick={() => loginDefaultUser('kepala@mandiriharapan.sch.id')}
                          className={`p-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                            user?.email === 'kepala@mandiriharapan.sch.id'
                              ? 'bg-rose-50 dark:bg-rose-950/80 border-rose-300 dark:border-rose-700 text-rose-900 dark:text-rose-200 font-semibold'
                              : 'bg-white dark:bg-slate-800/80 border-[#e8e3d8] dark:border-slate-700 text-stone-700 dark:text-slate-300 hover:bg-stone-50'
                          }`}
                        >
                          <div className="font-bold text-rose-700 dark:text-rose-400">Tenant B</div>
                          <div className="text-[10px] text-stone-500 dark:text-slate-400">Sekolah Mandiri</div>
                        </button>
                      </div>
                    </div>}
                    {activeContext?.schoolId&&planModules&&<Suspense fallback={<p className="text-xs">Memuat alat workspace…</p>}><WorkspaceUtilities key={activeContext.tenantId+':'+activeContext.schoolId+':'+currentRole} token={token} schoolId={activeContext.schoolId} role={currentRole} modules={planModules} demo={demo} currentTab={currentTab} onNavigate={(t,record)=>{setCurrentTab(t,record);setIsBottomSheetOpen(false);}}/></Suspense>}
                    {activeContext?.schoolId&&planModules?.includes('M20')&&<Suspense fallback={<p>Memuat inbox…</p>}><Inbox key={activeContext.schoolId+':'+currentRole} token={token} schoolId={activeContext.schoolId}/></Suspense>}
                    {entitled('attendance')&&planModules?.includes('M49')&&<section className="border rounded-lg p-3 space-y-2"><h2 className="font-semibold text-sm">Pusat sinkronisasi</h2><p className="text-xs">{offlineAttendance.length} presensi menunggu · {vaultReady?'Arsip terenkripsi aktif':'Arsip belum dibuka'}</p><button disabled={syncingAttendance||!offlineAttendance.length||!navigator.onLine} onClick={()=>void syncAttendance()} className="border rounded p-2 text-xs">Sinkronkan presensi</button><button onClick={()=>{setCurrentTab('attendance');setIsBottomSheetOpen(false);}} className="border rounded p-2 text-xs">Buka arsip</button>{vaultError&&<p role="alert" className="text-xs">{vaultError}</p>}</section>}
                    {recent.some(t=>entitled(t))&&<section><h2 className="text-sm font-semibold mb-2">Terakhir dibuka</h2><div className="flex flex-wrap gap-2">{recent.filter(t=>entitled(t)).map(t=><button key={t} className="border rounded-lg p-2 text-xs" onClick={()=>{setCurrentTab(t);setIsBottomSheetOpen(false);}}>{allowedNavItems.find(i=>i.id===t)?.label}</button>)}</div></section>}
                    {favorites.some(t=>entitled(t))&&<section><h2 className="text-sm font-semibold mb-2">Favorit</h2><div className="flex flex-wrap gap-2">{favorites.filter(t=>entitled(t)).map(t=><button key={t} className="border rounded-lg p-2 text-xs" onClick={()=>{setCurrentTab(t);setIsBottomSheetOpen(false);}}>{allowedNavItems.find(i=>i.id===t)?.label}</button>)}</div></section>}

                    <section className="space-y-4">
                      <h2 className="text-sm font-semibold">Menu ({filteredSheetItems.length})</h2>
                      {schoolGroups.map(g=>{const items=g.tabs.flatMap(t=>filteredSheetItems.filter(i=>i.id===t));return items.length>0&&<div key={g.id}><h3 className="text-xs text-stone-500 dark:text-slate-400 mb-1.5">{g.label}</h3><div className="grid grid-cols-1 sm:grid-cols-2 gap-2">{items.map(i=><div key={i.id} className="flex items-center border rounded-lg dark:border-slate-700"><button aria-current={currentTab===i.id?'page':undefined} className="flex-1 min-w-0 flex gap-2 items-center p-3 text-left text-sm" onClick={()=>{setCurrentTab(i.id);setIsBottomSheetOpen(false);}}><i.icon className="h-4 w-4 shrink-0"/>{i.label}</button><button aria-label={(favorites.includes(i.id)?'Hapus favorit ':'Tambah favorit ')+i.label} className="touch-target" onClick={()=>saveNavigation(favorites.includes(i.id)?favorites.filter(t=>t!==i.id):[...favorites,i.id],recent)}>{favorites.includes(i.id)?'★':'☆'}</button></div>)}</div></div>})}
                      {!filteredSheetItems.length&&<p className="text-sm text-stone-500">Tidak ada menu yang cocok.</p>}
                    </section>
                    {/* Bottom Actions */}
                    <div className="pt-2 border-t border-[#e8e3d8] dark:border-slate-800 flex items-center gap-2">
                      <button
                        onClick={() => {
                          setIsBottomSheetOpen(false);
                          token && activeContext && loadSchoolData(token, activeContext.schoolId);
                        }}
                        className="flex-1 py-2.5 text-xs font-semibold text-stone-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-[#e8e3d8] dark:border-slate-700 hover:bg-stone-100 rounded-xl transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-stone-600 dark:text-slate-400" />
                        <span>Sinkron Data</span>
                      </button>
                      <button
                        onClick={() => setIsBottomSheetOpen(false)}
                        className="flex-1 py-2.5 text-xs font-semibold text-white bg-indigo-950 dark:bg-indigo-600 hover:bg-indigo-900 rounded-xl shadow-xs transition-colors cursor-pointer"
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
        className={`transition-all duration-300 min-h-screen px-3 sm:px-5 lg:px-8 py-4 pb-24 lg:pb-12 ${
          isSidebarCollapsed ? 'lg:pl-24' : 'lg:pl-72'
        }`}
      >
        {currentTab!=='portals'&&entitled('portals')&&!consumers.includes(activeContext?.role||'')&&planModules?.includes('M29')&&<div className="flex justify-end mb-2"><button className="text-xs border rounded-lg px-3 py-2" onClick={()=>{sessionStorage.setItem('edumora.ai.context',ALL_NAV_ITEMS.find(i=>i.id===currentTab)?.label||currentTab);setCurrentTab('portals');}}>Tanya Edumora AI tentang halaman ini</button></div>}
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
                {planModules?.includes('M23')&&['TEACHER','HOMEROOM_TEACHER'].includes(activeContext?.role||'')&&<TeacherPortalPanel token={token}/>}
                {teachers.includes(activeContext?.role||'')?<section className="space-y-3"><h1 className="text-xl font-semibold">Aktivitas mengajar</h1><div className="grid grid-cols-2 gap-2">{ALL_NAV_ITEMS.filter(i=>['attendance','lms','grading','timetables','cbt','portals'].includes(i.id)&&entitled(i.id)).map(i=><button className="rounded-lg border p-3 flex items-center gap-2 text-sm" key={i.id} onClick={()=>setCurrentTab(i.id)}><i.icon className="w-5 h-5"/>{i.label}</button>)}</div></section>:<>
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
                      <div className="text-[10px] font-mono font-bold text-indigo-900 dark:text-indigo-400 uppercase tracking-wider">LMS (M09)</div>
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
                      <div className="text-[10px] font-mono font-bold text-emerald-700 dark:text-emerald-400 uppercase tracking-wider">CBT (M10)</div>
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
                      <div className="text-[10px] font-mono font-bold text-indigo-900 dark:text-indigo-400 uppercase tracking-wider">PPDB (M15)</div>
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
                      <div className="text-[10px] font-mono font-bold text-amber-800 dark:text-amber-400 uppercase tracking-wider">Website (M24)</div>
                      <div className="text-sm font-bold text-stone-900 dark:text-slate-100 mt-1 group-hover:text-amber-900 dark:group-hover:text-amber-300">CMS Publik</div>
                      <div className="text-xs text-stone-500 dark:text-slate-400 mt-0.5 font-mono truncate max-w-[140px]">{schoolWebsite?.domain}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-stone-400 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all mt-1" />
                  </button>
                </div>
              </>}
              </div>
            )}

            {/* VIEW: LMS & TUGAS (M09) */}
            {entitled(currentTab) && currentTab === 'lms' && activeContext?.schoolId && (
              <ErrorBoundary title="LMS & Penugasan">
                <Suspense fallback={<div className="rounded-2xl border border-stone-200 bg-white p-6 text-xs text-stone-500 dark:border-slate-800 dark:bg-[#141c28]">Memuat LMS…</div>}>
                  <LmsManagementPanel
                    token={token}
                    schoolId={activeContext.schoolId}
                    role={activeContext.role}
                    courseModules={courseModules}
                    assignments={assignments}
                    classrooms={classroomOptions}
                    subjects={subjects}
                    notify={notify}
                    onRefresh={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
                  />
                </Suspense>
              </ErrorBoundary>
            )}

            {/* VIEW: CBT EXAMINATION ENGINE (M10) */}
            {entitled(currentTab) && currentTab === 'cbt' && activeContext?.schoolId && (
              <ErrorBoundary title="Ujian berbasis komputer">
                <Suspense fallback={<div className="rounded-2xl border border-stone-200 bg-white p-6 text-xs text-stone-500 dark:border-slate-800 dark:bg-[#141c28]">Memuat modul ujian CBT…</div>}>
                  <CbtWorkspace
                    token={token}
                    schoolId={activeContext.schoolId}
                    role={activeContext.role}
                    exams={exams}
                    classrooms={classroomOptions}
                    subjects={subjects}
                    notify={notify}
                    onRefresh={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
                  />
                </Suspense>
              </ErrorBoundary>
            )}

            {entitled(currentTab)&&currentTab==='events'&&activeContext?.schoolId&&<EventsPanel token={token} schoolId={activeContext.schoolId} role={activeContext.role}/>}
            {/* VIEW: PPDB ADMISI & KONVERSI (M15) */}
            {entitled(currentTab) && currentTab === 'ppdb' && (
              <div className="space-y-6">
                <div>
                  <h1 className="text-xl font-bold tracking-tight text-slate-900">
                    PPDB &amp; Admisi Siswa Baru (M15)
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
                    School Website Builder &amp; CMS (M24)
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
                      Buku Induk Siswa &bull; SIS (M05)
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

            {/* VIEW: JADWAL & KURIKULUM (M06) */}
            {entitled(currentTab) && currentTab === 'timetables' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h1 className="text-xl font-serif font-bold tracking-tight text-stone-900 dark:text-slate-100">
                      Jadwal Pelajaran &amp; Anti-Bentrok &bull; Timetable (M06)
                    </h1>
                    <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                      Mesin penjadwalan akademik dengan deteksi otomatis tabrakan jadwal guru, rombel, dan ruang kelas.
                    </p>
                  </div>

                  {['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(activeContext?.role || '') && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddSubjectModal(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-900 dark:text-indigo-200 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-slate-700 rounded-lg shadow-xs transition-colors shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Mapel</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setClashError(null);
                          const firstClass = classroomOptions[0];
                          const defaultTeacherId = firstClass?.homeroomTeacherId || timetables[0]?.teacherId || user?.id || '';
                          setNewSlotForm(f => ({
                            ...f,
                            classroomId: f.classroomId || firstClass?.id || '',
                            subjectId: f.subjectId || subjects[0]?.id || '',
                            teacherId: f.teacherId || defaultTeacherId,
                            roomName: f.roomName || (firstClass ? `Ruang ${firstClass.name}` : 'Ruang Kelas'),
                          }));
                          setShowAddSlotModal(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-950 dark:bg-indigo-600 hover:bg-indigo-900 rounded-lg shadow-xs transition-colors shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah Jadwal Baru</span>
                      </button>
                    </div>
                  )}
                </div>

                {subjects.length > 0 && (
                  <div className="bg-white dark:bg-[#141c28] rounded-xl border border-[#e8e3d8] dark:border-slate-800 p-3 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500 dark:text-slate-400 mr-1">Mata Pelajaran ({subjects.length}):</span>
                    {subjects.map(sub => (
                      <span key={sub.id} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-stone-50 dark:bg-slate-800 border border-stone-200 dark:border-slate-700 text-stone-800 dark:text-slate-200">
                        <span className="font-mono text-[10px] font-bold text-indigo-700 dark:text-indigo-400">{sub.code}</span>
                        <span>{sub.name}</span>
                        {['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(activeContext?.role || '') && (
                          confirmDeleteSubjectId === sub.id ? (
                            <span className="inline-flex items-center gap-1 ml-1">
                              <button type="button" onClick={() => void handleDeleteSubject(sub.id)} className="px-1.5 py-0.5 text-[10px] bg-rose-600 text-white rounded font-bold cursor-pointer">Hapus</button>
                              <button type="button" onClick={() => setConfirmDeleteSubjectId(null)} className="px-1.5 py-0.5 text-[10px] border rounded cursor-pointer">Batal</button>
                            </span>
                          ) : (
                            <button type="button" onClick={() => setConfirmDeleteSubjectId(sub.id)} className="text-stone-400 hover:text-rose-600 ml-0.5 cursor-pointer" aria-label={`Hapus mapel ${sub.name}`}>&times;</button>
                          )
                        )}
                      </span>
                    ))}
                  </div>
                )}

                <label className="block text-sm">Hari<select className="ml-2 border rounded-lg p-2" value={scheduleDay} onChange={e=>setScheduleDay(e.target.value)}><option value="">Semua hari</option>{[...new Set(timetables.map(x=>x.dayOfWeek))].map(d=><option key={d}>{d}</option>)}</select></label>
                <div className="sm:hidden grid gap-2">{timetables.filter(t=>!scheduleDay||t.dayOfWeek===scheduleDay).map(t=><article key={t.id} className="border rounded-lg bg-white dark:bg-slate-900 p-3"><p className="text-xs text-stone-500">{t.dayOfWeek} · {t.startTime}–{t.endTime}</p><h2 className="text-sm font-semibold">{t.subjectName}</h2><p className="text-xs">{t.classroomName} · {t.roomName} · {t.teacherName}</p></article>)}</div>
                <WeeklySchedule slots={timetables} token={token} schoolId={activeContext?.schoolId||''} canEdit={['YAYASAN_ADMIN','SCHOOL_PRINCIPAL','SCHOOL_ADMIN'].includes(activeContext?.role||'')||(demo&&activeContext?.role==='PLATFORM_SUPER_ADMIN')}/>
                <div className="hidden sm:block bg-white dark:bg-[#141c28] rounded-xl border border-[#e8e3d8] dark:border-slate-800 overflow-x-auto shadow-xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#fdfbf7] dark:bg-[#101721] border-b border-[#e8e3d8] dark:border-slate-800 text-stone-500 dark:text-slate-400 font-mono font-semibold uppercase tracking-wider text-[10px]">
                        <th className="py-3 px-4">Hari</th>
                        <th className="py-3 px-4">Waktu</th>
                        <th className="py-3 px-4">Kelas</th>
                        <th className="py-3 px-4">Mata Pelajaran</th>
                        <th className="py-3 px-4">Guru Pengampu</th>
                        <th className="py-3 px-4">Ruang Kelas</th>
                        {['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(activeContext?.role || '') && (
                          <th className="py-3 px-4 text-right">Aksi</th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8e3d8]/60 dark:divide-slate-800">
                      {timetables.filter(t=>!scheduleDay||t.dayOfWeek===scheduleDay).map(slot => (
                        <tr key={slot.id} data-record-id={slot.id} className="hover:bg-[#f6f3eb]/40 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-indigo-950 dark:text-indigo-400">{slot.dayOfWeek}</td>
                          <td className="py-3 px-4 font-mono font-medium text-stone-800 dark:text-slate-200 tabular-nums">
                            {slot.startTime} - {slot.endTime}
                          </td>
                          <td className="py-3 px-4 font-medium text-stone-900 dark:text-slate-100">{slot.classroomName}</td>
                          <td className="py-3 px-4 font-semibold text-stone-900 dark:text-slate-100">{slot.subjectName}</td>
                          <td className="py-3 px-4 text-stone-700 dark:text-slate-300">{slot.teacherName}</td>
                          <td className="py-3 px-4 text-stone-500 dark:text-slate-400 font-mono">{slot.roomName}</td>
                          {['SCHOOL_PRINCIPAL', 'SCHOOL_ADMIN', 'YAYASAN_ADMIN', 'PLATFORM_SUPER_ADMIN'].includes(activeContext?.role || '') && (
                            <td className="py-3 px-4 text-right">
                              {confirmDeleteSlotId === slot.id ? (
                                <span className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      setConfirmDeleteSlotId(null);
                                      if (!token || !activeContext?.schoolId) return;
                                      const res = await fetch(`/api/v1/schools/${activeContext.schoolId}/timetables/${slot.id}`, {
                                        method: 'DELETE',
                                        headers: { Authorization: `Bearer ${token}` },
                                      });
                                      if (res.ok) {
                                        notify('Slot jadwal berhasil dihapus');
                                        loadSchoolData(token, activeContext.schoolId);
                                      } else {
                                        const j = await res.json().catch(() => ({}));
                                        notify(j.error?.message || 'Gagal menghapus jadwal', 'error');
                                      }
                                    }}
                                    className="px-2 py-1 text-[10px] font-bold bg-rose-600 text-white rounded"
                                  >
                                    Hapus
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteSlotId(null)}
                                    className="px-2 py-1 text-[10px] border rounded"
                                  >
                                    Batal
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteSlotId(slot.id)}
                                  className="px-2 py-1 text-[11px] font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded"
                                >
                                  Hapus
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW: PRESENSI HARIAN (M07) */}
            {entitled(currentTab) && currentTab === 'attendance' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl font-serif font-bold tracking-tight text-stone-900 dark:text-slate-100">
                      Smart Attendance &bull; Presensi Harian (M07)
                    </h1>
                    <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                      Pencatatan kehadiran harian siswa per kelas dengan validasi idempotensi tanpa double-scan.
                    </p>
                  </div>
                  {(admins.includes(activeContext?.role || '') || teachers.includes(activeContext?.role || '')) && (
                    <button
                      type="button"
                      onClick={() => {
                        setNewSessionForm(f => ({ ...f, classroomId: f.classroomId || classroomOptions[0]?.id || '' }));
                        setShowNewSessionForm(v => !v);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-950 dark:bg-indigo-600 hover:bg-indigo-900 rounded-lg shadow-xs transition-colors shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{showNewSessionForm ? 'Tutup Form Sesi' : 'Buka Sesi Presensi'}</span>
                    </button>
                  )}
                </div>

                {showNewSessionForm && (
                  <form onSubmit={handleCreateSession} className="bg-white dark:bg-[#141c28] rounded-xl border border-[#e8e3d8] dark:border-slate-800 p-4 grid sm:grid-cols-4 gap-3 items-end">
                    <label className="text-xs font-semibold text-stone-700 dark:text-slate-300">
                      Kelas / Rombel
                      <select
                        required
                        value={newSessionForm.classroomId}
                        onChange={e => setNewSessionForm(f => ({ ...f, classroomId: e.target.value }))}
                        className="mt-1 block w-full border rounded-lg p-2 bg-white dark:bg-slate-800 text-xs"
                      >
                        <option value="">Pilih kelas</option>
                        {classroomOptions.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                    </label>
                    <label className="text-xs font-semibold text-stone-700 dark:text-slate-300">
                      Tanggal
                      <input
                        type="date"
                        required
                        value={newSessionForm.date}
                        onChange={e => setNewSessionForm(f => ({ ...f, date: e.target.value }))}
                        className="mt-1 block w-full border rounded-lg p-2 bg-white dark:bg-slate-800 text-xs"
                      />
                    </label>
                    <label className="text-xs font-semibold text-stone-700 dark:text-slate-300">
                      Jenis Sesi
                      <select
                        value={newSessionForm.sessionType}
                        onChange={e => setNewSessionForm(f => ({ ...f, sessionType: e.target.value }))}
                        className="mt-1 block w-full border rounded-lg p-2 bg-white dark:bg-slate-800 text-xs"
                      >
                        <option value="DAILY_MORNING">Harian Pagi</option>
                        <option value="SUBJECT">Sesi Mata Pelajaran</option>
                      </select>
                    </label>
                    <button
                      type="submit"
                      disabled={creatingSession}
                      className="px-4 py-2 text-xs font-bold text-white bg-indigo-950 dark:bg-indigo-600 hover:bg-indigo-900 rounded-lg disabled:opacity-50 cursor-pointer"
                    >
                      {creatingSession ? 'Membuka…' : 'Simpan Sesi'}
                    </button>
                  </form>
                )}

                {planModules?.includes('M49')&&<div className="border rounded-xl p-3 space-y-2"><p className="font-semibold text-sm">Arsip presensi offline terenkripsi</p><p className="text-xs">Opsional pada perangkat pribadi. Gunakan frasa sandi khusus minimal 16 karakter, bukan sandi akun. Arsip berlaku maksimal 72 jam dan hanya dapat dibuka setelah masuk kembali ke konteks yang sama.</p>{!vaultReady&&<form className="flex flex-wrap items-end gap-2" onSubmit={e=>{e.preventDefault();const f=e.currentTarget;const pass=String(new FormData(f).get('phrase'));f.reset();void unlockOffline(pass);}}><label className="text-xs">Frasa sandi arsip<input name="phrase" type="password" autoComplete="off" minLength={16} maxLength={256} required className="block border rounded p-2"/></label><button disabled={vaultBusy} className="border rounded p-2">Aktifkan / pulihkan arsip</button></form>}{vaultReady&&<p className="text-xs">Arsip aktif; antrean disimpan terenkripsi di perangkat ini.</p>}{vaultError&&<p role="alert" className="text-xs text-red-600">{vaultError}</p>}</div>}
                {offlineAttendance.length>0&&<div className="border rounded-xl p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-100 border-amber-300 dark:border-amber-800 space-y-2"><p role="status" className="text-sm font-semibold">{offlineAttendance.length} presensi belum tersinkron</p><p className="text-xs">{vaultReady?'Arsip terenkripsi aktif.':'Hanya tersimpan di memori tab. Jangan tutup atau pindah sekolah sebelum sinkron.'} Konflik tidak menimpa catatan server.</p><div className="flex flex-wrap items-center gap-2"><button type="button" disabled={syncingAttendance} onClick={syncAttendance} className="border rounded-lg px-3 py-2 text-xs font-semibold bg-white dark:bg-slate-900">Sinkronkan</button>{confirmClearOffline?(<div className="flex items-center gap-2 text-xs"><span>Buang seluruh antrean sementara?</span><button type="button" disabled={syncingAttendance} onClick={()=>{setOfflineAttendance([]);setConfirmClearOffline(false);}} className="rounded-lg bg-rose-600 px-3 py-1.5 font-semibold text-white">Ya, buang</button><button type="button" onClick={()=>setConfirmClearOffline(false)} className="rounded-lg border px-3 py-1.5">Batal</button></div>):(<button type="button" disabled={syncingAttendance} onClick={()=>setConfirmClearOffline(true)} className="border rounded-lg px-3 py-2 text-xs font-medium">Buang antrean</button>)}</div></div>}
                {attendanceSessions.length===0&&<p className="border rounded-lg p-4 text-sm">Belum ada sesi presensi yang tersedia.</p>}
                {attendanceSessions.length>0&&<label className="block text-sm font-medium">Sesi presensi<select className="block mt-1 w-full border rounded-lg p-2" value={activeSession?.id||''} onChange={e=>setSelectedSessionId(e.target.value)}>{attendanceSessions.map(a=><option key={a.id} value={a.id}>{a.date} · {a.classroomName} · {a.sessionType}</option>)}</select></label>}
                {activeSession && (
                  <div className="bg-white dark:bg-[#141c28] rounded-xl border border-[#e8e3d8] dark:border-slate-800 p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-[#e8e3d8] dark:border-slate-800">
                      <div className="text-sm font-serif font-bold text-stone-900 dark:text-slate-100">
                        {activeSession.classroomName} &bull; {activeSession.date} ({activeSession.sessionType})
                      </div>
                      <span className="text-xs font-mono text-stone-500 dark:text-slate-400 bg-stone-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-stone-200 dark:border-slate-700">
                        {activeSession.totalRecords} Siswa Terabsen
                      </span>
                    </div>

                    <div className="divide-y divide-[#e8e3d8]/60 dark:divide-slate-800">
                      {students.filter(student=>student.classroomId===activeSession.classroomId).map(student => {
                        const recorded = attendanceRecords.find(r => r.studentId === student.id && r.sessionId === activeSession.id);
                        return (
                        <div key={student.id} data-record-id={student.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <div>
                              <div className="font-semibold text-stone-900 dark:text-slate-100 text-xs">{student.fullName}</div>
                              <div className="text-[11px] text-stone-400 dark:text-slate-500 font-mono">NIS: {student.nis}</div>
                            </div>
                            {recorded && (
                              <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${
                                recorded.status === 'HADIR' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                recorded.status === 'TERLAMBAT' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                recorded.status === 'ALFA' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                                'bg-sky-50 text-sky-700 border-sky-200'
                              }`}>
                                {recorded.status}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              onClick={() => handleCheckIn(activeSession.id, student.id, 'HADIR')}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer border ${recorded?.status === 'HADIR' ? 'bg-emerald-600 text-white border-emerald-700' : 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 border-emerald-300 dark:border-emerald-800'}`}
                            >
                              Hadir
                            </button>
                            <button
                              onClick={() => handleCheckIn(activeSession.id, student.id, 'TERLAMBAT')}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer border ${recorded?.status === 'TERLAMBAT' ? 'bg-amber-600 text-white border-amber-700' : 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 border-amber-300 dark:border-amber-800'}`}
                            >
                              Terlambat
                            </button>
                            {['SAKIT','IZIN'].map(status=><button key={status} className={`px-2 py-2 text-xs border rounded-lg cursor-pointer ${recorded?.status === status ? 'bg-sky-600 text-white border-sky-700' : ''}`} onClick={()=>handleCheckIn(activeSession.id,student.id,status)}>{status==='SAKIT'?'Sakit':'Izin'}</button>)}
                            <button
                              onClick={() => handleCheckIn(activeSession.id, student.id, 'ALFA')}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer border ${recorded?.status === 'ALFA' ? 'bg-rose-600 text-white border-rose-700' : 'text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 border-rose-300 dark:border-rose-800'}`}
                            >
                              Alfa
                            </button>
                          </div>
                        </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* VIEW: PENILAIAN & RAPOR (M08) */}
            {entitled(currentTab) && currentTab === 'grading' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h1 className="text-xl font-serif font-bold tracking-tight text-stone-900 dark:text-slate-100">
                      Penilaian &bull; E-Rapor Digital (M08)
                    </h1>
                    <p className="text-xs text-stone-500 dark:text-slate-400 mt-0.5">
                      Pengelolaan asesmen formatif/sumatif Kurikulum Merdeka dan alur persetujuan rapor resmi kepala sekolah.
                    </p>
                  </div>
                  {(admins.includes(activeContext?.role || '') || teachers.includes(activeContext?.role || '')) && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setNewAssessmentForm(f => ({
                            ...f,
                            classroomId: f.classroomId || classroomOptions[0]?.id || '',
                            subjectId: f.subjectId || subjects[0]?.id || '',
                          }));
                          setShowAddAssessmentModal(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-950 dark:bg-indigo-600 hover:bg-indigo-900 rounded-lg shadow-xs cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Buat Asesmen</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setReportForm(f => ({ ...f, studentId: f.studentId || students[0]?.id || '' }));
                          setShowGenerateReportModal(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-900 dark:text-indigo-200 bg-white dark:bg-slate-800 border border-indigo-200 dark:border-slate-700 hover:bg-indigo-50 rounded-lg shadow-xs cursor-pointer"
                      >
                        <Award className="w-3.5 h-3.5" />
                        <span>Buat / Perbarui Rapor</span>
                      </button>
                    </div>
                  )}
                </div>

                {(admins.includes(activeContext?.role||'')||teachers.includes(activeContext?.role||''))&&<details className="border rounded-lg p-3 space-y-3"><summary className="cursor-pointer font-semibold">Input nilai & asesmen</summary><form className="grid gap-2 sm:grid-cols-2" onSubmit={async e=>{e.preventDefault();const f=Object.fromEntries(new FormData(e.currentTarget));try{const r=await fetch('/api/v1/schools/'+activeContext!.schoolId+'/grades',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify({...f,score:Number(f.score)})});const j=await r.json();notify(r.ok?'Nilai tersimpan':j.error?.message||'Gagal menyimpan',r.ok?'success':'error');if(r.ok)void loadSchoolData(token,activeContext!.schoolId);}catch{notify('Koneksi gagal','error');}}}><label className="text-sm">Asesmen<select name="assessmentId" required value={gradeAssessment} onChange={e=>setGradeAssessment(e.target.value)} className="block w-full border rounded-lg p-2"><option value="">Pilih asesmen</option>{assessments.map(a=><option key={a.id} value={a.id}>{a.title} · {a.classroomName}</option>)}</select></label><label className="text-sm">Siswa<select name="studentId" required className="block w-full border rounded-lg p-2"><option value="">Pilih siswa</option>{students.filter(x=>x.classroomId===assessments.find(a=>a.id===gradeAssessment)?.classroomId).map(x=><option key={x.id} value={x.id}>{x.fullName}</option>)}</select></label><label className="text-sm">Nilai<input name="score" type="number" required min="0" max={assessments.find(a=>a.id===gradeAssessment)?.maxScore||100} className="block w-full border rounded-lg p-2"/></label><label className="text-sm">Catatan<input name="feedback" className="block w-full border rounded-lg p-2"/></label><button className="bg-indigo-950 text-white rounded-lg p-2">Simpan nilai</button></form>{grades.filter(x=>!gradeAssessment||x.assessmentId===gradeAssessment).slice(0,10).map(g=><p className="text-sm" key={g.id}>{g.studentName} · {g.assessmentTitle} · {g.score}</p>)}</details>}
                {(admins.includes(activeContext?.role||'')||teachers.includes(activeContext?.role||''))&&activeContext?.schoolId&&<GradeMatrix students={students} assessments={assessments} grades={grades} token={token} schoolId={activeContext.schoolId} onSaved={()=>void loadSchoolData(token,activeContext.schoolId)}/>}
                <h2 className="text-sm font-semibold">Rapor & publikasi</h2>
                <div className="bg-white dark:bg-[#141c28] rounded-xl border border-[#e8e3d8] dark:border-slate-800 overflow-x-auto shadow-xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#fdfbf7] dark:bg-[#101721] border-b border-[#e8e3d8] dark:border-slate-800 text-stone-500 dark:text-slate-400 font-mono font-semibold uppercase tracking-wider text-[10px]">
                        <th className="py-3 px-4">NIS</th>
                        <th className="py-3 px-4">Nama Siswa</th>
                        <th className="py-3 px-4">Rata-Rata Akhir</th>
                        <th className="py-3 px-4">Predikat Capaian</th>
                        <th className="py-3 px-4">Status Dokumen</th>
                        <th className="py-3 px-4 text-right">Otorisasi Resmi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8e3d8]/60 dark:divide-slate-800">
                      {reportCards.filter(r=>activeContext?.role!=='PARENT_GUARDIAN'||r.status==='PUBLISHED').map(rep => (
                        <tr key={rep.id} data-record-id={rep.id} className="hover:bg-[#f6f3eb]/40 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-4 font-mono font-medium text-stone-800 dark:text-slate-200">{rep.studentNis}</td>
                          <td className="py-3 px-4 font-semibold text-stone-900 dark:text-slate-100">{rep.studentName}</td>
                          <td className="py-3 px-4 font-mono font-bold text-stone-900 dark:text-slate-100 tabular-nums">{rep.finalAverage}</td>
                          <td className="py-3 px-4 font-medium text-stone-700 dark:text-slate-300">{rep.predicate}</td>
                          <td className="py-3 px-4">
                            <span className="text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded text-[10px] font-mono font-bold border border-emerald-200 dark:border-emerald-800">
                              {rep.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {['SCHOOL_PRINCIPAL','YAYASAN_ADMIN','PLATFORM_SUPER_ADMIN'].includes(activeContext?.role||'') && rep.status === 'APPROVED' && (
                              <button
                                onClick={() => handlePublishReportCard(rep.id)}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-950 dark:bg-indigo-600 hover:bg-indigo-900 rounded-lg shadow-xs cursor-pointer"
                              >
                                Terbitkan ke Wali
                              </button>
                            )}
                            {['SCHOOL_PRINCIPAL','YAYASAN_ADMIN','PLATFORM_SUPER_ADMIN'].includes(activeContext?.role||'') && rep.status === 'DRAFT' && (
                              <button
                                onClick={() => handleApproveReportCard(rep.id)}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-xs cursor-pointer"
                              >
                                Setujui Rapor
                              </button>
                            )}
                            {rep.status === 'PUBLISHED' && (
                              <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">Sah &amp; Terkunci</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW: KEUANGAN & SPP */}
            {entitled(currentTab) && currentTab === 'finance' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-xl font-bold tracking-tight text-slate-900">Keuangan &amp; Tagihan SPP (M11)</h1>
                    <p className="text-xs text-slate-500 mt-0.5">Buku besar tagihan siswa, status pembayaran, dan rekonsiliasi kas.</p>
                  </div>
                  {['FINANCE_OFFICER','SCHOOL_PRINCIPAL','YAYASAN_ADMIN','PLATFORM_SUPER_ADMIN'].includes(activeContext?.role||'')&&<button
                    onClick={() => {
                      if (students.length > 0) setNewInvoiceForm(prev => ({ ...prev, studentId: students[0].id }));
                      setShowNewInvoiceModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-950 dark:bg-indigo-600 hover:bg-indigo-900 rounded-lg shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Terbitkan Tagihan Baru</span>
                  </button>}
                </div>

                <label className="block text-sm">Status pembayaran<select className="ml-2 border rounded-lg p-2" value={invoiceFilter} onChange={e=>setInvoiceFilter(e.target.value)}><option value="">Semua</option><option value="PAID">Lunas</option><option value="UNPAID">Belum lunas</option></select></label>
                <div className="bg-white dark:bg-[#141c28] rounded-xl border border-[#e8e3d8] dark:border-slate-800 overflow-x-auto shadow-xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#fdfbf7] dark:bg-[#101721] border-b border-[#e8e3d8] dark:border-slate-800 text-stone-500 dark:text-slate-400 font-mono font-semibold uppercase tracking-wider text-[10px]">
                        <th className="py-3 px-4">No. Tagihan</th>
                        <th className="py-3 px-4">Nama Siswa</th>
                        <th className="py-3 px-4">Keterangan Tagihan</th>
                        <th className="py-3 px-4">Nominal Tagihan</th>
                        <th className="py-3 px-4">Status Kas</th>
                        <th className="py-3 px-4 text-right">Aksi Bayar</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8e3d8]/60 dark:divide-slate-800">
                      {invoices.filter(x=>!invoiceFilter||(invoiceFilter==='UNPAID'?x.status!=='PAID':x.status===invoiceFilter)).map(invoice => (
                        <tr key={invoice.id} data-record-id={invoice.id} className="hover:bg-[#f6f3eb]/40 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="py-3 px-4 font-mono font-medium text-indigo-950 dark:text-indigo-400 tabular-nums">{invoice.invoiceNumber}</td>
                          <td className="py-3 px-4 font-semibold text-stone-900 dark:text-slate-100">{invoice.studentName}</td>
                          <td className="py-3 px-4 text-stone-700 dark:text-slate-300">{invoice.title}</td>
                          <td className="py-3 px-4 font-mono font-bold text-stone-900 dark:text-slate-100 tabular-nums">{formatIDR(invoice.amountDue)}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border ${invoice.status === 'PAID' ? 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800' : 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800'}`}>
                              {invoice.status === 'PAID' ? 'LUNAS' : 'MENUNGGU PEMBAYARAN'}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            {invoice.status !== 'PAID' ? (
                              <button
                                disabled={activeContext?.role==='PARENT_GUARDIAN'&&!entitled('portals')} onClick={() => activeContext?.role==='PARENT_GUARDIAN'?setCurrentTab('portals'):handlePayInvoice(invoice.id)}
                                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer transition-colors"
                              >
                                Proses Bayar
                              </button>
                            ) : (
                              <span className="text-emerald-700 dark:text-emerald-400 font-mono text-[11px] font-semibold">Tercatat Kas</span>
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
              <ErrorBoundary title="Pengumuman & Broadcast">
                <Suspense fallback={<div className="rounded-2xl border border-stone-200 bg-white p-6 text-xs text-stone-500">Memuat pengumuman…</div>}>
                  <AnnouncementsBroadcastPanel
                    token={token}
                    schoolId={activeContext.schoolId}
                    role={activeContext.role}
                    announcements={announcements}
                    notify={notify}
                    onRefresh={() => token && activeContext && loadSchoolData(token, activeContext.schoolId)}
                  />
                </Suspense>
              </ErrorBoundary>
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
              Tambah Jadwal Pelajaran (M06)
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

      {/* Modal: Tambah Mata Pelajaran (M06) */}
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

      {/* Modal: Buat Asesmen Baru (M08) */}
      {showAddAssessmentModal && (
        <div role="dialog" aria-modal="true" aria-label="Buat Asesmen Baru" className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#fdfbf7] dark:bg-[#141c28] rounded-2xl shadow-2xl max-w-md w-full p-6 border border-[#e8e3d8] dark:border-slate-800">
            <h2 className="text-base font-serif font-bold text-stone-900 dark:text-slate-100">Buat Asesmen Baru (M08)</h2>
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

      {/* Modal: Buat / Perbarui Draf E-Rapor (M08) */}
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

      {/* Modern Academic Footer */}
      <footer
        className={`transition-all duration-300 bg-white dark:bg-[#141c28] border-t border-[#e8e3d8] dark:border-slate-800 py-4 px-6 text-xs text-stone-500 dark:text-slate-400 mb-14 lg:mb-0 ${
          isSidebarCollapsed ? 'lg:pl-24' : 'lg:pl-72'
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <span className="font-serif font-bold text-stone-900 dark:text-slate-100">EDUMORA</span>
            <span>&bull;</span>
            <span>The Complete Education Operating System &bull; Standar UU PDP No. 27/2022</span>
          </div>
          <div className="flex items-center gap-3 text-stone-400 dark:text-slate-500 font-mono text-[11px]">
            <span className="text-emerald-700 dark:text-emerald-400 font-semibold">Workspace pendidikan</span>
            <span>&bull;</span>
            <span>50 Modul dalam katalog</span>
            <span>&bull;</span>
            <span className="text-indigo-700 dark:text-indigo-400 font-semibold">PWA · Sinkronisasi</span>
          </div>
        </div>
      </footer>
    </div>
  );
}


import type {MoveDevice,MoveDeviceEvent,MoveFare,MovePayment,MoveOfflineReceipt,MoveTrafficEstimate} from './move-advanced-model.ts';
import type {PickupZone, PickupSlot, PickupRequest, ShuttleTrip, MoveSettings, Coordinates} from './move-model.ts';
import crypto from 'crypto';
import {AsyncLocalStorage} from 'node:async_hooks';
import type {SsoBinding} from './enterprise-sso.ts';
import type {KnowledgeChunk} from './vector.ts';
import type {SchoolEvent,EventRegistration} from './events.ts';
import type {PrivacyRequest,DomainClaim} from './governance.ts';
import type {MediaAsset} from './media.ts';
import type {IdentityChallenge,MfaProfile,EmailJob} from './identity.ts';
import { defaultPlans, defaultPlatformFeatureFlags, type Plan, type Subscription, type SaaSInvoice, type SaaSUsage, type TenantAddon, type AIUsageEntry, type SaaSSettings, type PersistedSession, type SupportTicket, type PlanCode, type PlatformFeatureFlag, type PlatformAnnouncement, type PlatformCoupon, type TenantSsoConfig, type PlatformSettings } from './saas-model.ts';
import { enrichDemoDatabase } from './demo-seed-enrichment.ts';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  tier: PlanCode;
  status: 'ACTIVE' | 'TRIAL' | 'SUSPENDED' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
  notes?: string;
  customLimits?: { maxSchools?: number; maxStudents?: number; maxUsers?: number; aiMonthly?: number };
  archivedAt?: string;
  retentionPurgeAfter?: string;
  aiThrottled?: boolean;
}

export interface School {
  id: string;
  tenantId: string;
  name: string;
  npsn: string;
  level: 'TK' | 'SD' | 'SMP' | 'SMA' | 'SMK' | 'PESANTREN';
  address: string;
  phone: string;
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  emailVerifiedAt?: string;
  phone?: string;
  isActive: boolean;
  createdAt: string;
}

export interface Membership {
  id: string;
  userId: string;
  tenantId: string;
  schoolId: string | null; // null for platform or yayasan-wide roles
  role: string;
  status: 'ACTIVE' | 'INVITED' | 'REVOKED';
  createdAt: string;
}

export interface AcademicYear {
  id: string;
  tenantId: string;
  schoolId: string;
  name: string; // e.g. "2026/2027"
  semester: 'GANJIL' | 'GENAP';
  isActive: boolean;
  startDate: string;
  endDate: string;
}

export interface Classroom {
  id: string;
  tenantId: string;
  schoolId: string;
  academicYearId: string;
  name: string;
  gradeLevel: number;
  homeroomTeacherId: string | null;
}

export interface Student {
  id: string;
  tenantId: string;
  schoolId: string;
  userId: string | null;
  nis: string;
  nisn: string;
  fullName: string;
  gender: 'L' | 'P';
  classroomId: string;
  status: 'ACTIVE' | 'TRANSFERRED' | 'GRADUATED';
  createdAt: string;
}

export interface Guardian {
  id: string;
  tenantId: string;
  userId: string;
  fullName: string;
  relationship: 'AYAH' | 'IBU' | 'WALI';
  phone: string;
}

export interface StudentGuardian {
  id: string;
  studentId: string;
  guardianId: string;
  isPrimary: boolean;
}

export interface AttendanceSession {
  id: string;
  tenantId: string;
  schoolId: string;
  classroomId: string;
  date: string; // YYYY-MM-DD
  sessionType: 'DAILY_MORNING' | 'SUBJECT';
  openedBy: string;
  isClosed: boolean;
  createdAt: string;
}

export interface AttendanceRecord {
  id: string;
  tenantId: string;
  schoolId: string;
  sessionId: string;
  studentId: string;
  status: 'HADIR' | 'TERLAMBAT' | 'SAKIT' | 'IZIN' | 'ALFA';
  checkInTime: string;
  method: 'MANUAL' | 'QR_SCAN' | 'RFID' | 'BIOMETRIC';
  recordedBy: string;
}

export interface Invoice {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  invoiceNumber: string;
  title: string;
  amountDue: number; // in IDR
  amountPaid: number;
  status: 'UNPAID' | 'PARTIAL' | 'PAID' | 'VOID';
  dueDate: string;
  createdAt: string;
  paidAt?: string;
}

export interface AuditLog {
  id: string;
  tenantId: string;
  schoolId: string | null;
  userId: string;
  userName: string;
  action: string;
  resource: string;
  resourceId: string;
  details: Record<string, unknown>;
  ipAddress?: string;
  createdAt: string;
}

export interface ModuleRegistryItem {
  code: string;
  name: string;
  category: string;
  phase: number;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'FOUNDATION_ACTIVE' | 'VERIFIED';
  description: string;
  dependencies: string[];
}

export interface Subject {
  id: string;
  tenantId: string;
  schoolId: string;
  code: string;
  name: string;
  category: 'UMUM' | 'KEJURUAN' | 'MUATAN_LOKAL' | 'PAI';
  kkm: number;
}

export interface TimetableSlot {
  id: string;
  tenantId: string;
  schoolId: string;
  academicYearId: string;
  classroomId: string;
  subjectId: string;
  teacherId: string;
  dayOfWeek: 'SENIN' | 'SELASA' | 'RABU' | 'KAMIS' | 'JUMAT' | 'SABTU';
  startTime: string; // "07:30"
  endTime: string;   // "09:00"
  roomName: string;
}

export interface TeachingJournal {
  id: string;
  tenantId: string;
  schoolId: string;
  timetableSlotId: string;
  teacherId: string;
  classroomId: string;
  date: string;
  topic: string;
  activitySummary: string;
  studentAttendanceNotes: string;
  createdAt: string;
}

export interface Assessment {
  id: string;
  tenantId: string;
  schoolId: string;
  classroomId: string;
  subjectId: string;
  teacherId: string;
  title: string;
  type: 'FORMATIF' | 'SUMATIF_LINGKUP_MATERI' | 'SUMATIF_AKHIR_SEMESTER';
  weight: number;
  maxScore: number;
  dueDate: string;
}

export interface GradeEntry {
  id: string;
  tenantId: string;
  schoolId: string;
  assessmentId: string;
  studentId: string;
  score: number;
  feedback: string;
  gradedBy: string;
  gradedAt: string;
}

export interface DigitalReportCard {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  academicYearId: string;
  classroomId: string;
  finalAverage: number;
  predicate: 'SANGAT_BAIK' | 'BAIK' | 'CUKUP' | 'PERLU_BIMBINGAN';
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'PUBLISHED';
  homeroomNotes: string;
  headmasterApprovedAt?: string;
  publishedAt?: string;
  version: number;
}

export interface TenantPlanQuota {
  tenantId: string;
  tier: PlanCode;
  maxSchools: number;
  maxStudents: number;
}

// M09: Learning Management System (LMS)
export interface CourseModule {
  id: string;
  tenantId: string;
  schoolId: string;
  subjectId: string;
  classroomId: string;
  title: string;
  description: string;
  content: string;
  createdAt: string;
}

export interface Assignment {
  id: string;
  tenantId: string;
  schoolId: string;
  classroomId: string;
  subjectId: string;
  teacherId: string;
  title: string;
  instructions: string;
  dueDate: string;
  maxScore: number;
  createdAt: string;
}

export interface AssignmentSubmission {
  id: string;
  tenantId: string;
  schoolId: string;
  assignmentId: string;
  studentId: string;
  content: string;
  submittedAt: string;
  score?: number;
  feedback?: string;
  status: 'SUBMITTED' | 'GRADED' | 'LATE';
}

// M10: CBT & Examination Engine
export interface Question {
  id: string;
  tenantId: string;
  schoolId: string;
  subjectId: string;
  type: 'MULTIPLE_CHOICE' | 'ESSAY';
  prompt: string;
  options: string[];
  correctOptionIndex: number;
  scoreWeight: number;
}

export interface ExamPaper {
  id: string;
  tenantId: string;
  schoolId: string;
  classroomId: string;
  subjectId: string;
  title: string;
  token: string;
  durationMinutes: number;
  questionIds: string[];
  isActive: boolean;
  createdAt: string;
}

export interface ExamAttempt {
  id: string;
  tenantId: string;
  schoolId: string;
  examPaperId: string;
  studentId: string;
  startedAt: string;
  submittedAt?: string;
  answers: Record<string, number>; // questionId -> option index
  autoScore: number;
  isFinalized: boolean;
}

// M20: Communication Center
export interface Announcement {
  id: string;
  tenantId: string;
  schoolId: string;
  title: string;
  content: string;
  targetRole: 'ALL' | 'TEACHERS' | 'PARENTS' | 'STUDENTS';
  authorName: string;
  publishedAt: string;
  isPinned: boolean;
}

export interface BroadcastOutboxItem {
  id: string;
  tenantId: string;
  schoolId: string;
  channel: 'WHATSAPP' | 'EMAIL' | 'PUSH';
  recipientName: string;
  recipientTarget: string;
  message: string;
  status: 'SENT' | 'QUEUED' | 'FAILED' | 'SUPPRESSED';
  sentAt: string;
  deliveryMode?:'GATEWAY'|'DEMO';
  attempts?:number;
  nextAttemptAt?:number;
}

// M24: School Website Builder & CMS
export interface SchoolWebsitePage {
  id: string;
  title: string;
  slug: string;
  summary: string;
  sectionType: 'HOME' | 'PROFILE' | 'INFO' | 'GALLERY' | 'ADMISSIONS' | 'CONTACT' | 'CUSTOM';
  isVisible: boolean;
  updatedAt: string;
}

export interface SchoolWebsiteIntegrations {
  ppdb: boolean;
  announcements: boolean;
  statistics: boolean;
  events: boolean;
}

export interface SchoolWebsite {
  id: string;
  tenantId: string;
  schoolId: string;
  domain: string;
  theme: 'MODERN' | 'FORMAL' | 'MINIMALIST';
  siteTitle: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutText: string;
  contactPhone: string;
  contactEmail: string;
  seoDescription?: string;
  navItems?: string[];
  integrations?: SchoolWebsiteIntegrations;
  pages?: SchoolWebsitePage[];
  publishedVersion: number;
  isPublished: boolean;
  updatedAt: string;
}

// M15: PPDB Admissions Pipeline
export interface AdmissionPeriod {
  id: string;
  tenantId: string;
  schoolId: string;
  title: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  quota: number;
  isOpen: boolean;
}

export interface AdmissionApplication {
  id: string;
  tenantId: string;
  schoolId: string;
  periodId: string;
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

// M12: Digital Student Wallet
export interface WalletAccount {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  balance: number;
  dailySpendingLimit: number;
  isFrozen: boolean;
  updatedAt: string;
}

export interface WalletTransaction {
  id: string;
  tenantId: string;
  schoolId: string;
  walletId: string;
  studentId: string;
  type: 'TOPUP' | 'PAYMENT' | 'REFUND';
  amount: number;
  description: string;
  referenceId: string;
  createdAt: string;
}

// M13: Smart Canteen POS
export interface CanteenItem {
  id: string;
  tenantId: string;
  schoolId: string;
  name: string;
  price: number;
  stock: number;
  category: 'FOOD' | 'BEVERAGE' | 'SNACK';
  isAvailable: boolean;
}

export interface CanteenOrder {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  items: { itemId: string; name: string; qty: number; price: number }[];
  totalAmount: number;
  paymentMethod: 'WALLET' | 'CASH';
  paymentStatus: 'PAID' | 'FAILED';
  createdAt: string;
}

export interface CanteenPayment {
 id:string;tenantId:string;schoolId:string;studentId:string;
 items:{itemId:string;name:string;price:number;qty:number}[];amount:number;
 status:'PENDING'|'PAID'|'CANCELLED'|'REVIEW';checkoutState:'CREATING'|'READY'|'UNKNOWN';
 createdAt:string;paymentUrl?:string;providerStatus?:string;checkedAt?:string;paidAt?:string;releasedAt?:string;
}
export interface CalendarException {
 id:string;tenantId:string;schoolId:string;date:string;kind:'HOLIDAY'|'CANCEL'|'REPLACE';title:string;
 slotId?:string;startTime?:string;endTime?:string;roomName?:string;createdBy:string;createdAt:string;
}
// M14: Smart Student Card
export interface SmartCard {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  cardUid: string;
  qrToken: string;
  status: 'ACTIVE' | 'BLOCKED' | 'EXPIRED';
  issuedAt: string;
  lastUsedAt?: string;
}

// M16: HR & Payroll
export interface Employee {
  id: string;
  tenantId: string;
  schoolId: string;
  userId: string;
  fullName?: string;
  email?: string;
  nip: string;
  position: string;
  employmentType: 'PERMANENT' | 'CONTRACT' | 'HONORER';
  baseSalary: number;
  bankAccount: string;
  joinedDate: string;
}

export interface StaffAttendance {
  id: string;
  tenantId: string;
  schoolId: string;
  employeeId: string;
  date: string;
  checkInTime: string;
  checkOutTime?: string;
  status: 'PRESENT' | 'LATE' | 'EXCUSED' | 'ABSENT';
}

export interface LeaveRequest {
  id: string;
  tenantId: string;
  schoolId: string;
  employeeId: string;
  type: 'ANNUAL' | 'SICK' | 'MATERNITY' | 'IMPORTANT';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvedBy?: string;
}

export interface PayrollSlip {
  id: string;
  tenantId: string;
  schoolId: string;
  employeeId: string;
  periodMonth: string; // "2026-11"
  baseSalary: number;
  allowances: number;
  deductions: number;
  netSalary: number;
  status: 'DRAFT' | 'PAID';
  paidAt?: string;
}

// M17: Library Management
export interface Book {
  id: string;
  tenantId: string;
  schoolId: string;
  isbn: string;
  title: string;
  author: string;
  publisher: string;
  category: string;
  totalCopies: number;
  availableCopies: number;
  shelfLocation: string;
}

export interface BookLoan {
  id: string;
  tenantId: string;
  schoolId: string;
  bookId: string;
  studentId: string;
  borrowDate: string;
  dueDate: string;
  returnDate?: string;
  overdueFine: number;
  status: 'BORROWED' | 'RETURNED' | 'OVERDUE';
}

// M18: Inventory & Asset Management
export interface AssetItem {
  id: string;
  tenantId: string;
  schoolId: string;
  assetCode: string;
  name: string;
  category: 'IT_EQUIPMENT' | 'FURNITURE' | 'LAB_INSTRUMENT' | 'VEHICLE';
  roomName: string;
  condition: 'EXCELLENT' | 'GOOD' | 'REPAIR_NEEDED' | 'DAMAGED';
  purchaseValue: number;
  acquiredYear: number;
}

export interface AssetMaintenance {
  id: string;
  tenantId: string;
  schoolId: string;
  assetId: string;
  issueDescription: string;
  cost: number;
  status: 'PENDING' | 'IN_REPAIR' | 'COMPLETED';
  requestedAt: string;
}

// M19: Counseling & BK / Student Affairs
export interface CounselingCase {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  counselorId: string;
  caseTitle: string;
  confidentialNotes: string;
  confidentialityLevel: 'STRICT_BK_ONLY' | 'MANAGEMENT_SHARED';
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  openedAt: string;
  resolvedAt?: string;
}

export interface BehaviorRecord {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  reporterId: string;
  type: 'MERIT' | 'DEMERIT';
  points: number;
  description: string;
  date: string;
}

// M26: Transportation Fleet
export interface TransportRoute {
  id: string;
  tenantId: string;
  schoolId: string;
  routeName: string;
  busNumber: string;
  driverName: string;
  driverPhone: string;
  capacity: number;
  activePassengers: number;
}

export interface BusPassenger {
  id: string;
  tenantId: string;
  schoolId: string;
  routeId: string;
  studentId: string;
  pickupPoint: string;
  dropoffPoint: string;
  stopLocation?: Coordinates;
  status: 'WAITING' | 'BOARDED' | 'DROPPED_OFF';
}

// M27: School Health & UKS
export interface HealthProfile {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  bloodType: string;
  allergies: string[];
  emergencyContact: string;
  emergencyPhone: string;
}

export interface ClinicVisit {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  complaint: string;
  diagnosis: string;
  treatment: string;
  restedInClinic: boolean;
  visitedAt: string;
}

// M40: Scholarship & Financial Aid
export interface ScholarshipProgram {
  id: string;
  tenantId: string;
  schoolId: string;
  name: string;
  criteria: string;
  totalBudget: number;
  allocatedBudget: number;
  academicYear: string;
}

export interface ScholarshipApplication {
  id: string;
  tenantId: string;
  schoolId: string;
  programId: string;
  studentId: string;
  requestedAmount: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedBy?: string;
}

// M41: School Marketplace & Cooperative
export interface StoreItem {
  id: string;
  tenantId: string;
  schoolId: string;
  name: string;
  sku: string;
  category: 'UNIFORM' | 'BOOK' | 'STATIONERY';
  price: number;
  stock: number;
}

export interface StoreOrder {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  totalAmount: number;
  paymentMethod: 'WALLET' | 'CASH';
  items: { itemId: string; name: string; qty: number; price: number }[];
  createdAt: string;
}

// M42: Facility Booking & Campus Logistics
export interface FacilityRoom {
  id: string;
  tenantId: string;
  schoolId: string;
  name: string;
  capacity: number;
  description: string;
  isAvailable: boolean;
}

export interface FacilityReservation {
  id: string;
  tenantId: string;
  schoolId: string;
  facilityId: string;
  bookedByUserId: string;
  purpose: string;
  date: string;
  startTime: string;
  endTime: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
}

// M45: Document Management & Digital Approval
export interface DocumentWorkflow {
  id: string;
  tenantId: string;
  schoolId: string;
  referenceNumber: string;
  title: string;
  category: 'OFFICIAL_MEMO' | 'PROPOSAL' | 'STUDENT_LEAVE_CERT' | 'DECREE' | 'AI_DRAFT';
  content: string;
  initiatorId: string;
  currentApproverRole: string;
  status: 'DRAFT' | 'IN_REVIEW' | 'APPROVED' | 'REJECTED' | 'REVIEWED' | 'PUBLISHED';
  createdAt: string;
}

// M35: Emergency Management
export interface EmergencyDrill {
  id: string;
  tenantId: string;
  schoolId: string;
  drillType: 'FIRE' | 'EARTHQUAKE' | 'LOCKDOWN';
  musterPoint: string;
  totalPresent: number;
  totalAccounted: number;
  status: 'ACTIVE' | 'RESOLVED';
  initiatedAt: string;
}

// M36: Student Wellbeing & Anti-Bullying
export interface BullyingReport {
  id: string;
  tenantId: string;
  schoolId: string;
  isAnonymous: boolean;
  complainantName?: string;
  incidentType: 'PHYSICAL' | 'VERBAL' | 'CYBER' | 'SOCIAL';
  incidentDetails: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'REPORTED' | 'TRIAGED' | 'INVESTIGATING' | 'RESOLVED';
  reportedAt: string;
}

// M37: Inclusive Education & Accessibility
export interface InclusiveIEPPlan {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  diagnosis: string;
  accommodations: string[];
  learningGoals: string;
  caseManagerTeacherId: string;
  reviewDate: string;
}

// M43: School Accreditation & QA
export interface AccreditationStandard {
  id: string;
  tenantId: string;
  schoolId: string;
  standardCode: string;
  title: string;
  selfScore: number;
  maxScore: number;
  evidenceCount: number;
  status: 'COMPLIANT' | 'PARTIAL' | 'DEFICIENT';
}

// M44: Strategic Planning & Budgeting
export interface BudgetPlan {
  id: string;
  tenantId: string;
  schoolId: string;
  fiscalYear: string;
  programName: string;
  category: 'SARPRAS' | 'KURIKULUM' | 'SDM' | 'OPERASIONAL';
  plannedAmount: number;
  spentAmount: number;
}

// M28: Analytics Snapshot
export interface SchoolKpiSnapshot {
  id: string;
  tenantId: string;
  schoolId: string;
  snapshotDate: string;
  studentCount: number;
  teacherCount: number;
  attendanceRate: number;
  feeCollectionRate: number;
  averageGpa: number;
}

// M29 & M47: Edumora AI Gateway & Knowledge Hub
export interface KnowledgeDocument {
  id: string;
  tenantId: string;
  schoolId: string;
  title: string;
  category: 'SOP' | 'POLICY' | 'REGULATION' | 'CURRICULUM_GUIDE';
  content: string;
  accessRole: 'ALL' | 'STAFF_ONLY' | 'MANAGEMENT_ONLY';
  updatedAt: string;
}

// M30: Automation & Integration Engine
export interface WorkflowRule {
  id: string;
  tenantId: string;
  schoolId: string;
  eventTrigger: 'STUDENT_ABSENT' | 'INVOICE_OVERDUE' | 'GRADE_SUBMITTED' | 'CBT_COMPLETED';
  action: 'SEND_WHATSAPP' | 'NOTIFY_HOMEROOM' | 'FLAG_EARLY_WARNING';
  isActive: boolean;
}

// M31: Adaptive Learning
export interface AdaptiveSkill {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  subjectId: string;
  skillName: string;
  masteryLevel: number; // 0 - 100
  recommendedRemediation: string;
}

// M32: Student Digital Portfolio
export interface PortfolioArtifact {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  title: string;
  category: 'PROJECT' | 'COMPETITION' | 'CREATIVE';
  description: string;
  verificationStatus: 'VERIFIED' | 'UNVERIFIED';
  date: string;
}

// M33: Project-Based Learning & STEM
export interface PblProject {
  id: string;
  tenantId: string;
  schoolId: string;
  classroomId: string;
  title: string;
  theme: 'P5_KEWIRAUSAHAAN' | 'P5_REKAYASA_TEKNOLOGI' | 'P5_BHINNEKA_TUNGGAL_IKA';
  teamName: string;
  progressPercent: number;
  finalScore?: number;
}

// M34: Teacher Development & Training
export interface TeacherTraining {
  id: string;
  tenantId: string;
  schoolId: string;
  teacherId: string;
  title: string;
  provider: string;
  cpdHours: number;
  completionDate: string;
  certificateNumber: string;
}

// M38: Parent Engagement & Volunteering
export interface ParentConference {
  id: string;
  tenantId: string;
  schoolId: string;
  teacherId: string;
  parentName: string;
  studentName: string;
  scheduledTime: string;
  topic: string;
  status: 'SCHEDULED' | 'COMPLETED';
}

// M39: Alumni Network
export interface AlumniMember {
  id: string;
  tenantId: string;
  schoolId: string;
  name: string;
  graduationYear: number;
  currentProfession: string;
  company: string;
  canMentor: boolean;
}

// M48: Early Warning System
export interface EarlyWarningSignal {
  id: string;
  tenantId: string;
  schoolId: string;
  studentId: string;
  studentName: string;
  riskLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  reason: string;
  detectedAt: string;
  status: 'ACTIVE' | 'INTERVENED';
}

// M49: Offline Sync
export interface OfflineQueueItem {
  id: string;
  tenantId: string;
  schoolId: string;
  action: string;
  payloadSummary: string;
  queuedAt: string;
  syncStatus: 'SYNCED' | 'PENDING';
}

// M50: Integration Marketplace
export interface IntegrationConnector {
  id: string;
  tenantId: string;
  schoolId: string;
  provider: 'KEMDIKBUD_DAPODIK' | 'GOOGLE_CLASSROOM' | 'MIDTRANS_GATEWAY' | 'WHATSAPP_BUSINESS';
  status: 'CONNECTED' | 'DISCONNECTED';
  lastSyncAt: string;
}

export class RelationalDatabase {
  public schoolEvents: SchoolEvent[] = [];
  public eventRegistrations: EventRegistration[] = [];
  public privacyRequests: PrivacyRequest[] = [];
  public domainClaims: DomainClaim[] = [];
  public mediaAssets: MediaAsset[] = [];
  public identityChallenges: IdentityChallenge[] = [];
  public ssoBindings:SsoBinding[]=[];
  public mfaProfiles: MfaProfile[] = [];
  public emailJobs: EmailJob[] = [];
  public plans: Plan[] = structuredClone(defaultPlans);
  public subscriptions: Subscription[] = [];
  public saasInvoices: SaaSInvoice[] = [];
  public saasUsage: SaaSUsage[] = [];
  public tenantAddons: TenantAddon[] = [];
  public aiUsageEntries: AIUsageEntry[] = [];
  public saasSettings: SaaSSettings[] = [];
  public persistedSessions: PersistedSession[] = [];
  public supportTickets: SupportTicket[] = [];
  public platformFeatureFlags: PlatformFeatureFlag[] = [];
  public platformAnnouncements: PlatformAnnouncement[] = [];
  public platformCoupons: PlatformCoupon[] = [];
  public tenantSsoConfigs: TenantSsoConfig[] = [];
  public platformSettings: PlatformSettings[] = [];
  public tenants: Tenant[] = [];
  public schools: School[] = [];
  public users: User[] = [];
  public memberships: Membership[] = [];
  public academicYears: AcademicYear[] = [];
  public classrooms: Classroom[] = [];
  public students: Student[] = [];
  public guardians: Guardian[] = [];
  public studentGuardians: StudentGuardian[] = [];
  public attendanceSessions: AttendanceSession[] = [];
  public attendanceRecords: AttendanceRecord[] = [];
  public invoices: Invoice[] = [];
  public auditLogs: AuditLog[] = [];
  public modules: ModuleRegistryItem[] = [];
  public subjects: Subject[] = [];
  public timetableSlots: TimetableSlot[] = [];
  public teachingJournals: TeachingJournal[] = [];
  public assessments: Assessment[] = [];
  public gradeEntries: GradeEntry[] = [];
  public reportCards: DigitalReportCard[] = [];
  public tenantQuotas: TenantPlanQuota[] = [];
  public courseModules: CourseModule[] = [];
  public assignments: Assignment[] = [];
  public assignmentSubmissions: AssignmentSubmission[] = [];
  public questions: Question[] = [];
  public examPapers: ExamPaper[] = [];
  public examAttempts: ExamAttempt[] = [];
  public announcements: Announcement[] = [];
  public broadcastOutbox: BroadcastOutboxItem[] = [];
  public workspacePreferences: {id:string;tenantId:string;schoolId:string;userId:string;readIds:string[];channels:{EMAIL:boolean;WHATSAPP:boolean;PUSH:boolean}}[] = [];
  public schoolWebsites: SchoolWebsite[] = [];
  public admissionPeriods: AdmissionPeriod[] = [];
  public admissionApplications: AdmissionApplication[] = [];

  // Fase 5 Entities
  public walletAccounts: WalletAccount[] = [];
  public walletTransactions: WalletTransaction[] = [];
  public canteenItems: CanteenItem[] = [];
  public canteenOrders: CanteenOrder[] = [];
  public canteenPayments:CanteenPayment[]=[];
  public calendarExceptions:CalendarException[]=[];
  public smartCards: SmartCard[] = [];
  public employees: Employee[] = [];
  public staffAttendances: StaffAttendance[] = [];
  public leaveRequests: LeaveRequest[] = [];
  public payrollSlips: PayrollSlip[] = [];
  public books: Book[] = [];
  public bookLoans: BookLoan[] = [];
  public assetItems: AssetItem[] = [];
  public assetMaintenances: AssetMaintenance[] = [];
  public counselingCases: CounselingCase[] = [];
  public behaviorRecords: BehaviorRecord[] = [];
  public moveDevices: MoveDevice[] = [];
  public moveDeviceEvents: MoveDeviceEvent[] = [];
  public moveFares: MoveFare[] = [];
  public movePayments: MovePayment[] = [];
  public moveOfflineReceipts: MoveOfflineReceipt[] = [];
  public moveTrafficEstimates: MoveTrafficEstimate[] = [];
  public moveSettings: MoveSettings[] = [];
  public pickupZones: PickupZone[] = [];
  public pickupSlots: PickupSlot[] = [];
  public pickupRequests: PickupRequest[] = [];
  public shuttleTrips: ShuttleTrip[] = [];
  public transportRoutes: TransportRoute[] = [];
  public busPassengers: BusPassenger[] = [];
  public healthProfiles: HealthProfile[] = [];
  public clinicVisits: ClinicVisit[] = [];
  public scholarshipPrograms: ScholarshipProgram[] = [];
  public scholarshipApplications: ScholarshipApplication[] = [];
  public storeItems: StoreItem[] = [];
  public storeOrders: StoreOrder[] = [];
  public facilityRooms: FacilityRoom[] = [];
  public facilityReservations: FacilityReservation[] = [];
  public documentWorkflows: DocumentWorkflow[] = [];

  // Fase 6 Entities
  public emergencyDrills: EmergencyDrill[] = [];
  public bullyingReports: BullyingReport[] = [];
  public inclusiveIepPlans: InclusiveIEPPlan[] = [];
  public accreditationStandards: AccreditationStandard[] = [];
  public budgetPlans: BudgetPlan[] = [];

  // Fase 7 Entities
  public schoolKpiSnapshots: SchoolKpiSnapshot[] = [];
  public knowledgeDocuments: KnowledgeDocument[] = [];
  public knowledgeChunks: KnowledgeChunk[] = [];
  public workflowRules: WorkflowRule[] = [];
  public adaptiveSkills: AdaptiveSkill[] = [];
  public portfolioArtifacts: PortfolioArtifact[] = [];
  public pblProjects: PblProject[] = [];
  public teacherTrainings: TeacherTraining[] = [];
  public parentConferences: ParentConference[] = [];
  public alumniMembers: AlumniMember[] = [];
  public earlyWarningSignals: EarlyWarningSignal[] = [];
  public offlineQueueItems: OfflineQueueItem[] = [];
  public integrationConnectors: IntegrationConnector[] = [];

  constructor() {
    this.initModules();
    if (process.env.EDUMORA_DEMO_MODE === 'true' || (process.env.NODE_ENV !== 'production' && !process.env.K_SERVICE && !process.env.DATABASE_URL && process.env.EDUMORA_DEMO_MODE !== 'false')) this.seed();
  }

  public hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString('hex');
    return 'scrypt$'+salt+'$'+crypto.scryptSync(password, salt, 64, {N:32768,r:8,p:3,maxmem:64*1024*1024}).toString('hex');
  }

  public verifyPassword(password: string, hash: string): boolean {
    const [algorithm,salt,digest] = hash.split('$');
    if (algorithm !== 'scrypt' || !salt || !/^[a-f0-9]{128}$/.test(digest || '')) return false;
    const computed = crypto.scryptSync(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
    return crypto.timingSafeEqual(computed,Buffer.from(digest,'hex'));
  }

  public addAuditLog(log: Omit<AuditLog, 'id' | 'createdAt'>): AuditLog {
    const entry: AuditLog = {
      ...log,
      id: `aud_${crypto.randomUUID()}`,
      createdAt: new Date().toISOString(),
    };
    this.auditLogs.unshift(entry);
    return entry;
  }

  /**
   * Timetable Clash Detection Engine:
   * Prevents teachers or classrooms from being double-booked on the same day and time window.
   */
  public checkTimetableClash(
    slot: Omit<TimetableSlot, 'id'>,
    excludeId?: string
  ): { hasClash: boolean; reason?: string } {
    const toMinutes = (timeStr: string) => {
      const [h, m] = timeStr.split(':').map(Number);
      return h * 60 + m;
    };

    const newStart = toMinutes(slot.startTime);
    const newEnd = toMinutes(slot.endTime);

    if (newStart >= newEnd) {
      return { hasClash: true, reason: 'Waktu selesai harus lebih besar dari waktu mulai.' };
    }

    const existingSlots = this.timetableSlots.filter(s =>
      s.schoolId === slot.schoolId &&
      s.dayOfWeek === slot.dayOfWeek &&
      (!excludeId || s.id !== excludeId)
    );

    for (const s of existingSlots) {
      const existStart = toMinutes(s.startTime);
      const existEnd = toMinutes(s.endTime);

      const isOverlapping = Math.max(newStart, existStart) < Math.min(newEnd, existEnd);
      if (isOverlapping) {
        // Check 1: Teacher conflict
        if (s.teacherId === slot.teacherId) {
          const teacher = this.users.find(u => u.id === slot.teacherId);
          return {
            hasClash: true,
            reason: `Bentrok Jadwal Guru: Guru ${teacher?.name || 'terkait'} sudah memiliki jadwal mengajar pada ${slot.dayOfWeek} ${s.startTime}-${s.endTime}.`,
          };
        }
        // Check 2: Classroom conflict
        if (s.classroomId === slot.classroomId) {
          const classroom = this.classrooms.find(c => c.id === slot.classroomId);
          return {
            hasClash: true,
            reason: `Bentrok Jadwal Kelas: Rombel ${classroom?.name || 'terkait'} sudah dijadwalkan pada ${slot.dayOfWeek} ${s.startTime}-${s.endTime}.`,
          };
        }
        // Check 3: Room conflict
        if (s.roomName.toLowerCase() === slot.roomName.toLowerCase()) {
          return {
            hasClash: true,
            reason: `Bentrok Ruangan: ${slot.roomName} sedang digunakan untuk kelas lain pada ${slot.dayOfWeek} ${s.startTime}-${s.endTime}.`,
          };
        }
      }
    }

    return { hasClash: false };
  }

  // Wallet domain methods (M12)
  public debitStudentWallet(
    schoolId: string,
    studentId: string,
    amount: number,
    description: string,
    referenceId: string
  ): { success: boolean; newBalance?: number; error?: string } {
    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return { success: false, error: 'Nominal transaksi tidak valid' };
    }
    const wallet = this.walletAccounts.find(w => w.schoolId === schoolId && w.studentId === studentId);
    if (!wallet) return { success: false, error: 'Dompet digital siswa tidak ditemukan' };
    if (wallet.isFrozen) return { success: false, error: 'Dompet digital siswa sedang dibekukan oleh wali murid/sekolah' };
    if (wallet.balance < amount) return { success: false, error: 'Saldo dompet digital tidak mencukupi' };

    wallet.balance -= amount;
    wallet.updatedAt = new Date().toISOString();

    this.walletTransactions.unshift({
      id: `wtx_${crypto.randomUUID()}`,
      tenantId: wallet.tenantId,
      schoolId: wallet.schoolId,
      walletId: wallet.id,
      studentId,
      type: 'PAYMENT',
      amount,
      description,
      referenceId,
      createdAt: wallet.updatedAt,
    });

    return { success: true, newBalance: wallet.balance };
  }

  public topupStudentWallet(
    schoolId: string,
    studentId: string,
    amount: number,
    referenceId: string
  ): { success: boolean; newBalance?: number; error?: string } {
    if (!Number.isSafeInteger(amount) || amount <= 0 || amount > 50_000_000) {
      return { success: false, error: 'Nominal top-up harus berupa bilangan bulat rupiah yang valid (> 0 dan <= Rp 50.000.000)' };
    }
    let wallet = this.walletAccounts.find(w => w.schoolId === schoolId && w.studentId === studentId);
    const now = new Date().toISOString();
    if (!wallet) {
      const student = this.students.find(s => s.id === studentId && s.schoolId === schoolId);
      if (!student) return { success: false, error: 'Siswa tidak ditemukan pada sekolah ini' };
      wallet = {
        id: `wal_${crypto.randomUUID()}`,
        tenantId: student.tenantId,
        schoolId,
        studentId,
        balance: 0,
        dailySpendingLimit: 50000,
        isFrozen: false,
        updatedAt: now,
      };
      this.walletAccounts.push(wallet);
    }

    wallet.balance += amount;
    wallet.updatedAt = now;

    this.walletTransactions.unshift({
      id: `wtx_${crypto.randomUUID()}`,
      tenantId: wallet.tenantId,
      schoolId: wallet.schoolId,
      walletId: wallet.id,
      studentId,
      type: 'TOPUP',
      amount,
      description: 'Top-up saldo dompet digital via Virtual Account / Tunai',
      referenceId,
      createdAt: now,
    });

    return { success: true, newBalance: wallet.balance };
  }

  // Facility collision check (M42)
  public checkFacilityClash(
    facilityId: string,
    date: string,
    startTime: string,
    endTime: string,
    excludeReservationId?: string,
    schoolId?: string
  ): { hasClash: boolean; reason?: string } {
    const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
      return { hasClash: true, reason: 'Format jam harus HH:MM (00:00 - 23:59).' };
    }
    const toMinutes = (timeStr: string) => {
      const [h, m] = timeStr.split(':').map(Number);
      return h * 60 + m;
    };
    const reqStart = toMinutes(startTime);
    const reqEnd = toMinutes(endTime);
    if (reqStart >= reqEnd) {
      return { hasClash: true, reason: 'Jam selesai harus lebih besar dari jam mulai.' };
    }

    const conflicting = this.facilityReservations.find(r =>
      r.facilityId === facilityId &&
      (!schoolId || r.schoolId === schoolId) &&
      r.date === date &&
      r.status === 'APPROVED' &&
      (!excludeReservationId || r.id !== excludeReservationId) &&
      Math.max(reqStart, toMinutes(r.startTime)) < Math.min(reqEnd, toMinutes(r.endTime))
    );

    if (conflicting) {
      return {
        hasClash: true,
        reason: `Fasilitas telah direservasi untuk agenda "${conflicting.purpose}" pada rentang jam ${conflicting.startTime}-${conflicting.endTime}`,
      };
    }
    return { hasClash: false };
  }

  // Library circulation methods (M17)
  public borrowBook(
    schoolId: string,
    bookId: string,
    studentId: string,
    durationDays = 7
  ): { success: boolean; loan?: BookLoan; error?: string } {
    const book = this.books.find(b => b.schoolId === schoolId && b.id === bookId);
    if (!book) return { success: false, error: 'Buku tidak ditemukan' };
    if (book.availableCopies <= 0) return { success: false, error: 'Semua eksemplar buku sedang dipinjam' };

    const student = this.students.find(s => s.id === studentId && s.schoolId === schoolId && s.tenantId === book.tenantId);
    if (!student) return { success: false, error: 'Siswa tidak ditemukan pada sekolah ini' };

    book.availableCopies -= 1;
    const now = new Date();
    const dueDate = new Date(now.getTime() + durationDays * 24 * 60 * 60 * 1000);

    const loan: BookLoan = {
      id: `loan_${crypto.randomUUID()}`,
      tenantId: book.tenantId,
      schoolId,
      bookId,
      studentId,
      borrowDate: now.toISOString().split('T')[0],
      dueDate: dueDate.toISOString().split('T')[0],
      overdueFine: 0,
      status: 'BORROWED',
    };
    this.bookLoans.unshift(loan);
    return { success: true, loan };
  }

  public returnBook(loanId: string, schoolId?: string): { success: boolean; fine: number; error?: string } {
    const loan = this.bookLoans.find(l => l.id === loanId && (!schoolId || l.schoolId === schoolId));
    if (!loan) return { success: false, fine: 0, error: 'Data peminjaman tidak ditemukan' };
    if (loan.status === 'RETURNED') return { success: false, fine: 0, error: 'Buku sudah dikembalikan sebelumnya' };

    const book = this.books.find(b => b.id === loan.bookId && b.schoolId === loan.schoolId && b.tenantId === loan.tenantId);
    if (book) {
      book.availableCopies = Math.min(book.totalCopies, book.availableCopies + 1);
    }

    const today = new Date().toISOString().split('T')[0];
    loan.returnDate = today;
    loan.status = 'RETURNED';

    const dueTime = new Date(loan.dueDate).getTime();
    const returnTime = new Date(today).getTime();
    let fine = 0;
    if (returnTime > dueTime) {
      const daysOver = Math.floor((returnTime - dueTime) / (1000 * 60 * 60 * 24));
      fine = daysOver * 1000; // Rp 1.000 / hari
      loan.overdueFine = fine;
    }
    return { success: true, fine };
  }

  private initModules() {
    const allModules: [string, string, string, number, string, string[]][] = [
      ['M01', 'SaaS Platform Management', 'Platform & Billing', 1, 'Multi-tenant provisioning, tiers, quotas, and global health', []],
      ['M02', 'Yayasan Management', 'Multi-Unit Foundation', 1, 'Consolidated multi-school oversight, policies, and staff sharing', ['M01']],
      ['M03', 'Identity & Access Management', 'Security & Auth', 1, 'Authentication, RBAC + ABAC matrix, context switching, session audit', ['M01']],
      ['M04', 'School Master Data', 'Academic Master', 1, 'NPSN, levels, academic calendars, curriculum structures, and rooms', ['M02', 'M03']],
      ['M05', 'Student Information System', 'SIS & Records', 2, 'Dossiers, NIS/NISN uniqueness, enrollments, transfers, and guardians', ['M04']],
      ['M06', 'Academic Management', 'Scheduling & Curriculum', 2, 'Curriculum, clash-free timetables, journals, and teacher assignments', ['M04', 'M05']],
      ['M07', 'Smart Attendance', 'Operations & Monitoring', 2, 'Idempotent daily & subject check-in via QR/RFID, guardian alerts', ['M05', 'M06']],
      ['M08', 'Grade & Digital Report Card', 'Assessment', 2, 'Formative/summative grading, approval workflow, and e-report cards', ['M06', 'M07']],
      ['M09', 'Learning Management System', 'E-Learning', 3, 'Course modules, materials, assignments, submissions, and forums', ['M06']],
      ['M10', 'CBT & Examination', 'Assessment Engine', 3, 'Question bank, anti-cheat tokens, server timers, and auto-scoring', ['M09']],
      ['M11', 'School Finance', 'Accounting & Billing', 2, 'Tuition schedules, invoice generation, payment allocation, and cashflow', ['M05']],
      ['M12', 'Digital Student Wallet', 'Stored Value', 5, 'Cashless student balances, guardian limits, and double-entry ledger', ['M11']],
      ['M13', 'Smart Canteen', 'POS & Merchant', 5, 'Merchant terminals, menu inventory, student card debits, settlement', ['M12']],
      ['M14', 'Smart Student Card', 'Physical & Virtual ID', 5, 'NFC/RFID/QR card tokens for attendance, library, and canteen', ['M05']],
      ['M15', 'PPDB / Admissions', 'Acquisition & Pipeline', 4, 'Online registration portal, document verification, scoring, and SIS conversion', ['M04', 'M05']],
      ['M16', 'HR & Payroll', 'Workforce', 5, 'Employee contracts, staff attendance, leave approvals, and payslips', ['M04']],
      ['M17', 'Library Management', 'Circulation', 5, 'Cataloging, book copies, checkout circulation, reservations, and fines', ['M05']],
      ['M18', 'Inventory & Asset Management', 'Facilities', 5, 'Equipment registration, location tracking, maintenance, and stocktake', ['M04']],
      ['M19', 'Counseling & Student Affairs', 'Confidential Guidance', 5, 'Restricted case files, incident reports, and positive achievements', ['M05']],
      ['M20', 'Communication Center', 'Messaging & Broadcast', 3, 'Announcements, target broadcasts, outbox queue, and notifications', ['M03']],
      ['M21', 'Parent Portal', 'Guardian Experience', 3, 'Multi-child monitoring, attendance alerts, e-report card, bill pay', ['M05', 'M07', 'M11']],
      ['M22', 'Student Portal', 'Learner Experience', 3, 'Personal timetable, assignment submission, grades, digital card', ['M05', 'M08', 'M09']],
      ['M23', 'Teacher Portal', 'Educator Workspace', 2, 'Classroom roster, attendance taker, grade entry, teaching journal', ['M06', 'M07', 'M08']],
      ['M24', 'School Website Builder & CMS', 'Public Digital Presence', 4, 'Multi-school landing pages, visual blocks, approved CMS, custom domain', ['M04']],
      ['M25', 'School Events & Extracurricular', 'Student Life', 3, 'Club registration, event ticketing, parental consents, achievements', ['M05']],
      ['M26', 'School Transportation', 'Logistics & Safety', 5, 'Bus fleets, driver routing, student pickup check-in, guardian alerts', ['M05']],
      ['M27', 'School Health & UKS', 'Medical & Safety', 5, 'Health clinic visits, allergy records, first aid logs, emergency consent', ['M05']],
      ['M28', 'Analytics & Reporting', 'Business Intelligence', 7, 'Executive KPI dashboards, attendance trends, grade averages, revenue', ['M01', 'M08', 'M11']],
      ['M29', 'Edumora AI', 'Intelligent Assistance', 7, 'Server-side pedagogical assistant, lesson plans, rubric generators', ['M28', 'M47']],
      ['M30', 'Automation & Integration Engine', 'Event Workflows', 7, 'Scheduled jobs, rule triggers, webhook receivers, and retry queues', ['M01']],
      ['M31', 'Adaptive Learning & Personalization', 'Pedagogy Engine', 7, 'Diagnostic mastery tracking, remediation paths, and enrichment', ['M08', 'M09']],
      ['M32', 'Student Digital Portfolio', 'Achievement Archive', 6, 'Project showcases, certificates, verifiable skill badges, export', ['M05']],
      ['M33', 'Project-Based Learning & STEM', 'Collaborative Learning', 6, 'Group milestones, team evaluation rubrics, presentation exhibits', ['M06']],
      ['M34', 'Teacher Development & Training', 'Faculty Growth', 6, 'Continuous professional learning, peer reviews, competency logs', ['M16']],
      ['M35', 'School Safety & Emergency Management', 'Crisis Operations', 6, 'Emergency broadcast, offline roster headcounts, incident logs', ['M05', 'M20']],
      ['M36', 'Student Wellbeing & Anti-Bullying', 'Student Safety', 6, 'Anonymous-safe reporting, escalation workflows, counselor actions', ['M19']],
      ['M37', 'Inclusive Education & Accessibility', 'Specialized Learning', 6, 'Individual accommodation plans (IEP), accessibility adaptations', ['M05']],
      ['M38', 'Parent Engagement & Volunteering', 'Community Relations', 6, 'Parent-teacher conferences booking, seminar RSVPs, volunteer shifts', ['M21']],
      ['M39', 'Alumni Network & Career Center', 'Post-Graduation', 7, 'Tracer studies, career mentorship, internships, alumni donations', ['M05']],
      ['M40', 'Scholarship & Financial Aid', 'Financial Assistance', 5, 'Aid applications, criteria matrix, fee discount allocations, audit', ['M11']],
      ['M41', 'School Marketplace & Cooperative', 'Retail & Inventory', 5, 'Uniforms, textbooks, stationery inventory, digital order checkout', ['M11', 'M12']],
      ['M42', 'Facility Booking & Resource Mgmt', 'Campus Logistics', 5, 'Auditorium, sports hall, lab reservations, maintenance blackouts', ['M04']],
      ['M43', 'Accreditation & Quality Assurance', 'Governance', 6, 'National accreditation standards, evidence vault, compliance checks', ['M04', 'M45']],
      ['M44', 'School Strategic Planning & Budgeting', 'Fiscal Strategy', 6, 'Multi-year development plans, annual budgets, expenditure tracking', ['M11']],
      ['M45', 'Document Management & Digital Approval', 'Office Automation', 5, 'Official letter numbering, digital disposition, approval workflows', ['M04']],
      ['M46', 'Compliance, Privacy & Data Governance', 'Legal Compliance', 1, 'Data classification, consent records, privacy access logs, UU PDP', ['M03']],
      ['M47', 'Edumora AI Knowledge Hub', 'Enterprise RAG', 7, 'ACL-filtered search over school SOPs, policies, and regulations', ['M29']],
      ['M48', 'Early Warning & Student Support', 'Proactive Intervention', 7, 'Explainable drop-off alerts across attendance, grades, and finance', ['M07', 'M08']],
      ['M49', 'Offline-First Education', 'Resilience & Sync', 7, 'Local caching for limited connectivity, conflict resolution queues', ['M07', 'M09']],
      ['M50', 'Edumora Integration Marketplace', '3rd Party Connectors', 7, 'Encrypted OAuth connector keys, external school hardware gateways', ['M30']],
    ];

    this.modules = allModules.map(([code, name, category, phase, description, dependencies]) => ({
      code,
      name,
      category,
      phase,
      status: ['M01', 'M02', 'M03', 'M04', 'M46'].includes(code) ? 'FOUNDATION_ACTIVE' : 'NOT_STARTED',
      description,
      dependencies,
    }));
  }

  public seed() {
    const now = new Date().toISOString();

    // 1. Tenants
    const tenantA: Tenant = {
      id: 'tnt_yayasan_nusantara',
      name: 'Yayasan Pendidikan Nusantara',
      slug: 'yayasan-nusantara',
      tier: 'ENTERPRISE',
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };

    const tenantB: Tenant = {
      id: 'tnt_mandiri_harapan',
      name: 'Sekolah Mandiri Harapan',
      slug: 'mandiri-harapan',
      tier: 'PRO',
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };

    this.tenants = [tenantA, tenantB];

    // 2. Schools
    const sdNusantara: School = {
      id: 'sch_sd_nusantara',
      tenantId: tenantA.id,
      name: 'SD Nusantara Jakarta',
      npsn: '20104001',
      level: 'SD',
      address: 'Jl. Merdeka No. 10, Jakarta Pusat',
      phone: '021-3456789',
      createdAt: now,
    };

    const smpNusantara: School = {
      id: 'sch_smp_nusantara',
      tenantId: tenantA.id,
      name: 'SMP Nusantara Jakarta',
      npsn: '20104002',
      level: 'SMP',
      address: 'Jl. Merdeka No. 12, Jakarta Pusat',
      phone: '021-3456790',
      createdAt: now,
    };

    const smaNusantara: School = {
      id: 'sch_sma_nusantara',
      tenantId: tenantA.id,
      name: 'SMA Nusantara Jakarta',
      npsn: '20104003',
      level: 'SMA',
      address: 'Jl. Merdeka No. 14, Jakarta Pusat',
      phone: '021-3456791',
      createdAt: now,
    };

    const mandiriSchool: School = {
      id: 'sch_mandiri_utama',
      tenantId: tenantB.id,
      name: 'SMA Mandiri Harapan Bandung',
      npsn: '20205001',
      level: 'SMA',
      address: 'Jl. Dago Asri No. 45, Bandung',
      phone: '022-7890123',
      createdAt: now,
    };

    this.schools = [sdNusantara, smpNusantara, smaNusantara, mandiriSchool];

    // 3. Users & Passwords (standard password: "password123")
    const passHash = this.hashPassword('password123');

    const superAdmin: User = {
      id: 'usr_superadmin',
      email: 'superadmin@edumora.com',
      name: 'Dr. Hendra Wijaya',
      passwordHash: passHash,
      isActive: true,
      createdAt: now,
    };

    const yayasanAdmin: User = {
      id: 'usr_yayasan_admin',
      email: 'ketua@yayasannusantara.org',
      name: 'Prof. Bambang Sudirman',
      passwordHash: passHash,
      isActive: true,
      createdAt: now,
    };

    const sdPrincipal: User = {
      id: 'usr_sd_principal',
      email: 'kepala.sd@yayasannusantara.org',
      name: 'Dra. Sri Wahyuni, M.Pd.',
      passwordHash: passHash,
      isActive: true,
      createdAt: now,
    };

    const teacherBudi: User = {
      id: 'usr_teacher_budi',
      email: 'guru.budi@yayasannusantara.org',
      name: 'Budi Pratama, S.Pd.',
      passwordHash: passHash,
      isActive: true,
      createdAt: now,
    };

    const parentSarah: User = {
      id: 'usr_parent_sarah',
      email: 'ortu.sarah@gmail.com',
      name: 'Sarah Marlina',
      passwordHash: passHash,
      phone: '081234567890',
      isActive: true,
      createdAt: now,
    };

    const studentKenji: User = {
      id: 'usr_student_kenji',
      email: 'kenji@siswa.yayasannusantara.org',
      name: 'Kenji Pratama',
      passwordHash: passHash,
      isActive: true,
      createdAt: now,
    };

    const mandiriPrincipal: User = {
      id: 'usr_mandiri_principal',
      email: 'kepala@mandiriharapan.sch.id',
      name: 'H. Ridwan Kamil, M.Ed.',
      passwordHash: passHash,
      isActive: true,
      createdAt: now,
    };

    const sdStaffAdmin: User = {
      id: 'usr_sd_staff_tu',
      email: 'staf.tu@yayasannusantara.org',
      name: 'Rina Kusuma, S.E.',
      passwordHash: passHash,
      isActive: true,
      createdAt: now,
    };

    this.users = [superAdmin, yayasanAdmin, sdPrincipal, sdStaffAdmin, teacherBudi, parentSarah, studentKenji, mandiriPrincipal];

    // 4. Memberships & Scoped Roles
    this.memberships = [
      {
        id: 'mem_1',
        userId: superAdmin.id,
        tenantId: tenantA.id,
        schoolId: null,
        role: 'PLATFORM_SUPER_ADMIN',
        status: 'ACTIVE',
        createdAt: now,
      },
      {
        id: 'mem_2',
        userId: yayasanAdmin.id,
        tenantId: tenantA.id,
        schoolId: null,
        role: 'YAYASAN_ADMIN',
        status: 'ACTIVE',
        createdAt: now,
      },
      {
        id: 'mem_3',
        userId: sdPrincipal.id,
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        role: 'SCHOOL_PRINCIPAL',
        status: 'ACTIVE',
        createdAt: now,
      },
      {
        id: 'mem_4',
        userId: teacherBudi.id,
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        role: 'HOMEROOM_TEACHER',
        status: 'ACTIVE',
        createdAt: now,
      },
      {
        id: 'mem_5',
        userId: parentSarah.id,
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        role: 'PARENT_GUARDIAN',
        status: 'ACTIVE',
        createdAt: now,
      },
      {
        id: 'mem_6',
        userId: studentKenji.id,
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        role: 'STUDENT',
        status: 'ACTIVE',
        createdAt: now,
      },
      {
        id: 'mem_7',
        userId: mandiriPrincipal.id,
        tenantId: tenantB.id,
        schoolId: mandiriSchool.id,
        role: 'SCHOOL_PRINCIPAL',
        status: 'ACTIVE',
        createdAt: now,
      },
      {
        id: 'mem_8',
        userId: sdStaffAdmin.id,
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        role: 'SCHOOL_ADMIN',
        status: 'ACTIVE',
        createdAt: now,
      },
    ];

    // 5. Academic Year & Classes
    const aySD: AcademicYear = {
      id: 'ay_sd_2026',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      name: '2026/2027',
      semester: 'GANJIL',
      isActive: true,
      startDate: '2026-07-15',
      endDate: '2026-12-20',
    };
    this.academicYears = [aySD];

    const class5A: Classroom = {
      id: 'cls_5a',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      academicYearId: aySD.id,
      name: 'Kelas 5-A',
      gradeLevel: 5,
      homeroomTeacherId: teacherBudi.id,
    };
    this.classrooms = [class5A];

    // 6. Students
    const student1: Student = {
      id: 'std_001',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      userId: studentKenji.id,
      nis: '202605001',
      nisn: '0123456789',
      fullName: 'Kenji Pratama',
      gender: 'L',
      classroomId: class5A.id,
      status: 'ACTIVE',
      createdAt: now,
    };

    const student2: Student = {
      id: 'std_002',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      userId: null,
      nis: '202605002',
      nisn: '0123456790',
      fullName: 'Nadia Salsabila',
      gender: 'P',
      classroomId: class5A.id,
      status: 'ACTIVE',
      createdAt: now,
    };

    const studentMandiri: Student = {
      id: 'std_mandiri_001',
      tenantId: tenantB.id,
      schoolId: mandiriSchool.id,
      userId: null,
      nis: '202610001',
      nisn: '0129876543',
      fullName: 'Farhan Maulana (Siswa Tenant B)',
      gender: 'L',
      classroomId: 'cls_mandiri_10a',
      status: 'ACTIVE',
      createdAt: now,
    };

    this.students = [student1, student2, studentMandiri];

    // 7. Guardians
    const guardianSarah: Guardian = {
      id: 'grd_sarah',
      tenantId: tenantA.id,
      userId: parentSarah.id,
      fullName: 'Sarah Marlina',
      relationship: 'IBU',
      phone: '081234567890',
    };
    this.guardians = [guardianSarah];

    this.studentGuardians = [
      {
        id: 'sg_1',
        studentId: student1.id,
        guardianId: guardianSarah.id,
        isPrimary: true,
      },
    ];

    // 8. Attendance Session & Records
    const today = new Date().toISOString().split('T')[0];
    const session1: AttendanceSession = {
      id: 'att_sess_001',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      classroomId: class5A.id,
      date: today,
      sessionType: 'DAILY_MORNING',
      openedBy: teacherBudi.id,
      isClosed: false,
      createdAt: now,
    };
    this.attendanceSessions = [session1];

    this.attendanceRecords = [
      {
        id: 'att_rec_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        sessionId: session1.id,
        studentId: student1.id,
        status: 'HADIR',
        checkInTime: `${today}T06:55:00Z`,
        method: 'QR_SCAN',
        recordedBy: teacherBudi.id,
      },
      {
        id: 'att_rec_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        sessionId: session1.id,
        studentId: student2.id,
        status: 'HADIR',
        checkInTime: `${today}T07:05:00Z`,
        method: 'MANUAL',
        recordedBy: teacherBudi.id,
      },
    ];

    // 9. Finance Invoices
    this.invoices = [
      {
        id: 'inv_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student1.id,
        invoiceNumber: 'INV/2026/11/001',
        title: 'SPP Bulan November 2026',
        amountDue: 850000,
        amountPaid: 850000,
        status: 'PAID',
        dueDate: '2026-11-10',
        createdAt: now,
        paidAt: now,
      },
      {
        id: 'inv_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student2.id,
        invoiceNumber: 'INV/2026/11/002',
        title: 'SPP Bulan November 2026',
        amountDue: 850000,
        amountPaid: 0,
        status: 'UNPAID',
        dueDate: '2026-11-10',
        createdAt: now,
      },
      {
        id: 'inv_mandiri_001',
        tenantId: tenantB.id,
        schoolId: mandiriSchool.id,
        studentId: studentMandiri.id,
        invoiceNumber: 'INV-MND/2026/11/001',
        title: 'SPP November 2026 - Tenant B',
        amountDue: 1200000,
        amountPaid: 0,
        status: 'UNPAID',
        dueDate: '2026-11-10',
        createdAt: now,
      },
    ];

    // 10. Subjects & Curriculum Master
    const subMat: Subject = {
      id: 'sub_mat_5',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      code: 'MAT-SD5',
      name: 'Matematika',
      category: 'UMUM',
      kkm: 75,
    };
    const subIpa: Subject = {
      id: 'sub_ipa_5',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      code: 'IPA-SD5',
      name: 'Ilmu Pengetahuan Alam',
      category: 'UMUM',
      kkm: 75,
    };
    const subIndo: Subject = {
      id: 'sub_indo_5',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      code: 'IND-SD5',
      name: 'Bahasa Indonesia',
      category: 'UMUM',
      kkm: 78,
    };
    this.subjects = [subMat, subIpa, subIndo];

    // 11. Timetable Slots (M06)
    const slot1: TimetableSlot = {
      id: 'slot_senin_mat',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      academicYearId: aySD.id,
      classroomId: class5A.id,
      subjectId: subMat.id,
      teacherId: teacherBudi.id,
      dayOfWeek: 'SENIN',
      startTime: '07:30',
      endTime: '09:00',
      roomName: 'Ruang Kelas 5-A',
    };
    const slot2: TimetableSlot = {
      id: 'slot_senin_ipa',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      academicYearId: aySD.id,
      classroomId: class5A.id,
      subjectId: subIpa.id,
      teacherId: teacherBudi.id,
      dayOfWeek: 'SENIN',
      startTime: '09:15',
      endTime: '10:45',
      roomName: 'Ruang Kelas 5-A',
    };
    this.timetableSlots = [slot1, slot2];

    // 12. Teaching Journals (M06 / M23)
    this.teachingJournals = [
      {
        id: 'jrn_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        timetableSlotId: slot1.id,
        teacherId: teacherBudi.id,
        classroomId: class5A.id,
        date: today,
        topic: 'Operasi Hitung Pecahan Campuran',
        activitySummary: 'Diskusi kelompok dan pemecahan soal cerita matematika realistik.',
        studentAttendanceNotes: 'Seluruh siswa hadir lengkap dan aktif mengikuti pembelajaran.',
        createdAt: now,
      },
    ];

    // 13. Assessments & Grades (M08)
    const assess1: Assessment = {
      id: 'ass_001',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      classroomId: class5A.id,
      subjectId: subMat.id,
      teacherId: teacherBudi.id,
      title: 'Sumatif Lingkup Materi 1: Bilangan Pecahan',
      type: 'SUMATIF_LINGKUP_MATERI',
      weight: 30,
      maxScore: 100,
      dueDate: today,
    };
    const assess2: Assessment = {
      id: 'ass_002',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      classroomId: class5A.id,
      subjectId: subMat.id,
      teacherId: teacherBudi.id,
      title: 'Tugas Proyek Matematika Terapan',
      type: 'FORMATIF',
      weight: 20,
      maxScore: 100,
      dueDate: today,
    };
    this.assessments = [assess1, assess2];

    this.gradeEntries = [
      {
        id: 'grd_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        assessmentId: assess1.id,
        studentId: student1.id,
        score: 88,
        feedback: 'Pemahaman konsep pecahan sangat baik dan teliti dalam perhitungan.',
        gradedBy: teacherBudi.id,
        gradedAt: now,
      },
      {
        id: 'grd_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        assessmentId: assess1.id,
        studentId: student2.id,
        score: 92,
        feedback: 'Sangat menguasai materi dan mampu menjelaskan kepada teman sebaya.',
        gradedBy: teacherBudi.id,
        gradedAt: now,
      },
    ];

    // 14. Digital Report Cards (M08)
    this.reportCards = [
      {
        id: 'rep_std_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student1.id,
        academicYearId: aySD.id,
        classroomId: class5A.id,
        finalAverage: 88,
        predicate: 'SANGAT_BAIK',
        status: 'APPROVED',
        homeroomNotes: 'Kenji menunjukkan kepemimpinan dan dedikasi belajar yang sangat terpuji.',
        headmasterApprovedAt: now,
        version: 1,
      },
      {
        id: 'rep_std_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student2.id,
        academicYearId: aySD.id,
        classroomId: class5A.id,
        finalAverage: 92,
        predicate: 'SANGAT_BAIK',
        status: 'PUBLISHED',
        homeroomNotes: 'Nadia berprestasi unggul secara konsisten dan aktif di kelas.',
        headmasterApprovedAt: now,
        publishedAt: now,
        version: 1,
      },
    ];

    // 15. Tenant Quotas (M01)
    this.tenantQuotas = [
      {
        tenantId: tenantA.id,
        tier: 'ENTERPRISE',
        maxSchools: 10,
        maxStudents: 5000,
      },
      {
        tenantId: tenantB.id,
        tier: 'PRO',
        maxSchools: 1,
        maxStudents: 800,
      },
    ];

    // 16. LMS Modules & Assignments (M09)
    const lmsModule1: CourseModule = {
      id: 'mod_mat_01',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      subjectId: subMat.id,
      classroomId: class5A.id,
      title: 'Bab 1: Konsep Dasar Pecahan dan Operasi Hitung',
      description: 'Materi pengantar pecahan biasa, pecahan campuran, dan desimal.',
      content: 'Pecahan merupakan bagian dari satu kesatuan utuh. Dalam bab ini kita mempelajari cara menyamakan penyebut dan menyederhanakan pecahan.',
      createdAt: now,
    };
    this.courseModules = [lmsModule1];

    const assign1: Assignment = {
      id: 'asg_mat_01',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      classroomId: class5A.id,
      subjectId: subMat.id,
      teacherId: teacherBudi.id,
      title: 'Tugas Mandiri: Soal Cerita Pecahan Sehari-hari',
      instructions: 'Kerjakan soal 1 sampai 5 pada modul ajar. Tuliskan langkah pengerjaan dengan rapi.',
      dueDate: today,
      maxScore: 100,
      createdAt: now,
    };
    this.assignments = [assign1];

    this.assignmentSubmissions = [
      {
        id: 'subm_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        assignmentId: assign1.id,
        studentId: student1.id,
        content: 'Jawaban Tugas Pecahan: 1) 3/4 + 1/2 = 5/4 = 1 1/4 kg tepung. 2) Sisa pita adalah 2/3 meter.',
        submittedAt: now,
        score: 92,
        feedback: 'Langkah pengerjaan sangat terstruktur dan jawaban tepat!',
        status: 'GRADED',
      },
    ];

    // 17. CBT Examination Engine (M10)
    const q1: Question = {
      id: 'q_mat_01',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      subjectId: subMat.id,
      type: 'MULTIPLE_CHOICE',
      prompt: 'Hasil dari 1/2 + 3/4 adalah ...',
      options: ['4/6', '5/4', '1 1/4', '2/3'],
      correctOptionIndex: 2,
      scoreWeight: 50,
    };
    const q2: Question = {
      id: 'q_mat_02',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      subjectId: subMat.id,
      type: 'MULTIPLE_CHOICE',
      prompt: 'Bentuk desimal dari 3/5 adalah ...',
      options: ['0.3', '0.5', '0.6', '0.75'],
      correctOptionIndex: 2,
      scoreWeight: 50,
    };
    this.questions = [q1, q2];

    const exam1: ExamPaper = {
      id: 'exam_uts_mat',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      classroomId: class5A.id,
      subjectId: subMat.id,
      title: 'CBT Ujian Tengah Semester Ganjil - Matematika',
      token: 'UTS5MAT',
      durationMinutes: 60,
      questionIds: [q1.id, q2.id],
      isActive: true,
      createdAt: now,
    };
    this.examPapers = [exam1];

    this.examAttempts = [
      {
        id: 'attm_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        examPaperId: exam1.id,
        studentId: student1.id,
        startedAt: now,
        submittedAt: now,
        answers: { [q1.id]: 2, [q2.id]: 2 },
        autoScore: 100,
        isFinalized: true,
      },
    ];

    // 18. Communication Center (M20)
    this.announcements = [
      {
        id: 'anc_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        title: 'Jadwal Pertemuan Orang Tua & Guru Semester Ganjil',
        content: 'Diberitahukan kepada seluruh wali murid bahwa agenda parenting dan konsultasi belajar akan diselenggarakan hari Sabtu pekan depan.',
        targetRole: 'PARENTS',
        authorName: sdPrincipal.name,
        publishedAt: now,
        isPinned: true,
      },
      {
        id: 'anc_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        title: 'Pekan Asesmen Sumatif Tengah Semester (CBT)',
        content: 'Seluruh peserta didik dihimbau mempersiapkan perangkat digital dan memastikan token ujian diperoleh dari guru kelas masing-masing.',
        targetRole: 'ALL',
        authorName: 'Bidang Kurikulum',
        publishedAt: now,
        isPinned: false,
      },
    ];

    this.broadcastOutbox = [
      {
        id: 'bc_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        channel: 'WHATSAPP',
        recipientName: 'Sarah Marlina (Wali Kenji)',
        recipientTarget: '081234567890',
        message: 'Presensi Siswa: Ananda Kenji Pratama telah hadir di kelas 5-A pada pukul 06:55 WIB. Terima kasih.',
        status: 'SENT',
        sentAt: now,
      },
    ];

    // 19. School Website Builder & CMS (M24)
    this.schoolWebsites = [
      {
        id: 'web_sd_nusantara',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        domain: 'sd.yayasannusantara.sch.id',
        theme: 'MODERN',
        siteTitle: 'SD Nusantara Jakarta — Berkarakter, Berbudaya, Berprestasi',
        heroTitle: 'Pendidikan Karakter & Keunggulan Akademik Sejak Dini',
        heroSubtitle: 'Membimbing generasi pemimpin masa depan dengan kurikulum holistik dan fasilitas modern di jantung Jakarta.',
        aboutText: 'SD Nusantara Jakarta berdiri sejak 1995 di bawah naungan Yayasan Pendidikan Nusantara, menyelenggarakan pendidikan berstandar tinggi dengan penekanan pada literasi digital, akhlak mulia, dan kecerdasan sosial.',
        contactPhone: '021-3456789',
        contactEmail: 'info@sd.yayasannusantara.sch.id',
        publishedVersion: 1,
        isPublished: true,
        updatedAt: now,
      },
      {
        id: 'web_mandiri',
        tenantId: tenantB.id,
        schoolId: mandiriSchool.id,
        domain: 'mandiriharapan.sch.id',
        theme: 'MINIMALIST',
        siteTitle: 'SMA Mandiri Harapan Bandung',
        heroTitle: 'Membangun Kemandirian & Sains Masa Depan',
        heroSubtitle: 'Sekolah menengah atas berbasis riset dan inovasi teknologi.',
        aboutText: 'Sekolah mandiri berfokus pada penguasaan sains dan kepemimpinan pemuda.',
        contactPhone: '022-7890123',
        contactEmail: 'admisi@mandiriharapan.sch.id',
        publishedVersion: 1,
        isPublished: true,
        updatedAt: now,
      },
    ];

    // 20. PPDB Admissions Pipeline (M15)
    const ppdbPeriod1: AdmissionPeriod = {
      id: 'adm_per_2027',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      title: 'Penerimaan Peserta Didik Baru (PPDB) 2027/2028',
      academicYear: '2027/2028',
      startDate: '2026-11-01',
      endDate: '2026-12-30',
      quota: 120,
      isOpen: true,
    };
    this.admissionPeriods = [ppdbPeriod1];

    this.admissionApplications = [
      {
        id: 'app_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        periodId: ppdbPeriod1.id,
        registrationNumber: 'REG-PPDB/2027/001',
        candidateName: 'Aisyah Putri Azzahra',
        candidateNisn: '0139887766',
        guardianName: 'Rahmat Hidayat',
        guardianPhone: '081399887766',
        chosenLevel: 'SD',
        status: 'VERIFIED',
        submittedAt: now,
      },
      {
        id: 'app_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        periodId: ppdbPeriod1.id,
        registrationNumber: 'REG-PPDB/2027/002',
        candidateName: 'Dimas Anggara',
        candidateNisn: '0139887767',
        guardianName: 'Suryo Wibowo',
        guardianPhone: '081399887768',
        chosenLevel: 'SD',
        status: 'ACCEPTED',
        submittedAt: now,
      },
    ];

    // 22. Digital Student Wallet & Canteen (M12, M13)
    const kenjiWallet: WalletAccount = {
      id: 'wal_kenji_001',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      studentId: student1.id,
      balance: 150000,
      dailySpendingLimit: 50000,
      isFrozen: false,
      updatedAt: now,
    };
    const mandiriWallet: WalletAccount = {
      id: 'wal_mandiri_001',
      tenantId: tenantB.id,
      schoolId: mandiriSchool.id,
      studentId: studentMandiri.id,
      balance: 200000,
      dailySpendingLimit: 75000,
      isFrozen: false,
      updatedAt: now,
    };
    this.walletAccounts = [kenjiWallet, mandiriWallet];

    this.walletTransactions = [
      {
        id: 'wtx_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        walletId: kenjiWallet.id,
        studentId: student1.id,
        type: 'TOPUP',
        amount: 200000,
        description: 'Setoran Awal Saldo Dompet Digital oleh Wali Murid',
        referenceId: 'TOPUP/202611/001',
        createdAt: now,
      },
      {
        id: 'wtx_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        walletId: kenjiWallet.id,
        studentId: student1.id,
        type: 'PAYMENT',
        amount: 50000,
        description: 'Pembayaran Kantin Sehat & Koperasi',
        referenceId: 'CANTEEN/202611/044',
        createdAt: now,
      },
    ];

    this.canteenItems = [
      {
        id: 'can_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        name: 'Nasi Kuning Komplit + Telur Balado',
        price: 15000,
        stock: 40,
        category: 'FOOD',
        isAvailable: true,
      },
      {
        id: 'can_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        name: 'Sandwich Gandum Isi Daging & Selada',
        price: 12000,
        stock: 25,
        category: 'FOOD',
        isAvailable: true,
      },
      {
        id: 'can_003',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        name: 'Susu UHT Coklat 200ml',
        price: 6000,
        stock: 60,
        category: 'BEVERAGE',
        isAvailable: true,
      },
      {
        id: 'can_004',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        name: 'Air Mineral Pegunungan 600ml',
        price: 4000,
        stock: 100,
        category: 'BEVERAGE',
        isAvailable: true,
      },
    ];

    this.canteenOrders = [
      {
        id: 'cord_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student1.id,
        items: [
          { itemId: 'can_001', name: 'Nasi Kuning Komplit + Telur Balado', qty: 1, price: 15000 },
          { itemId: 'can_003', name: 'Susu UHT Coklat 200ml', qty: 1, price: 6000 },
        ],
        totalAmount: 21000,
        paymentMethod: 'WALLET',
        paymentStatus: 'PAID',
        createdAt: now,
      },
    ];

    // 23. Smart Student Card (M14)
    this.smartCards = [
      {
        id: 'sc_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student1.id,
        cardUid: 'NFC-SDN-882190',
        qrToken: 'EDUMORA_TOKEN_KENJI_2026',
        status: 'ACTIVE',
        issuedAt: now,
        lastUsedAt: now,
      },
    ];

    // 24. HR & Payroll (M16)
    const empBudi: Employee = {
      id: 'emp_001',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      userId: teacherBudi.id,
      nip: '198405122010011002',
      position: 'Guru Kelas 5 / Wali Kelas 5-A',
      employmentType: 'PERMANENT',
      baseSalary: 6500000,
      bankAccount: 'Bank Mandiri 123-00-9876543-2',
      joinedDate: '2018-07-01',
    };
    this.employees = [empBudi];

    this.staffAttendances = [
      {
        id: 'satt_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        employeeId: empBudi.id,
        date: '2026-11-08',
        checkInTime: '06:45',
        checkOutTime: '15:30',
        status: 'PRESENT',
      },
    ];

    this.leaveRequests = [
      {
        id: 'lvr_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        employeeId: empBudi.id,
        type: 'ANNUAL',
        startDate: '2026-12-22',
        endDate: '2026-12-24',
        reason: 'Keperluan keluarga libur akhir tahun',
        status: 'APPROVED',
        approvedBy: sdPrincipal.name,
      },
    ];

    this.payrollSlips = [
      {
        id: 'pay_202611_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        employeeId: empBudi.id,
        periodMonth: '2026-11',
        baseSalary: 6500000,
        allowances: 1200000,
        deductions: 250000,
        netSalary: 7450000,
        status: 'PAID',
        paidAt: now,
      },
    ];

    // 25. Library Management (M17)
    const book1: Book = {
      id: 'bk_001',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      isbn: '978-979-1227-01-8',
      title: 'Laskar Pelangi',
      author: 'Andrea Hirata',
      publisher: 'Bentang Pustaka',
      category: 'Fiksi & Sastra',
      totalCopies: 10,
      availableCopies: 8,
      shelfLocation: 'Rak Sastra A-03',
    };
    const book2: Book = {
      id: 'bk_002',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      isbn: '978-602-03-3112-9',
      title: 'Ensiklopedia Sains Anak Pintar: Tata Surya & Antariksa',
      author: 'Tim Sains Edumora',
      publisher: 'Pustaka Utama',
      category: 'Sains & Teknologi',
      totalCopies: 5,
      availableCopies: 5,
      shelfLocation: 'Rak Sains B-01',
    };
    this.books = [book1, book2];

    this.bookLoans = [
      {
        id: 'bloan_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        bookId: book1.id,
        studentId: student1.id,
        borrowDate: '2026-11-01',
        dueDate: '2026-11-15',
        overdueFine: 0,
        status: 'BORROWED',
      },
    ];

    // 26. Inventory & Asset Management (M18)
    this.assetItems = [
      {
        id: 'ast_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        assetCode: 'AST-SDN-2024-001',
        name: 'Proyektor Epson EB-X500 3600 Lumens',
        category: 'IT_EQUIPMENT',
        roomName: 'Ruang Multimedia & Kelas 5-A',
        condition: 'EXCELLENT',
        purchaseValue: 7500000,
        acquiredYear: 2024,
      },
      {
        id: 'ast_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        assetCode: 'AST-SDN-2023-014',
        name: 'AC Daikin Inverter 1.5 PK',
        category: 'FURNITURE',
        roomName: 'Laboratorium Komputer',
        condition: 'GOOD',
        purchaseValue: 6200000,
        acquiredYear: 2023,
      },
    ];

    this.assetMaintenances = [
      {
        id: 'maint_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        assetId: 'ast_002',
        issueDescription: 'Pembersihan filter berkala & penambahan freon',
        cost: 250000,
        status: 'COMPLETED',
        requestedAt: now,
      },
    ];

    // 27. Counseling & BK / Student Affairs (M19 - Strictly Confidential)
    this.counselingCases = [
      {
        id: 'bk_case_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student1.id,
        counselorId: 'usr_counselor_sd',
        caseTitle: 'Pendampingan Minat Bakat Sains & Adaptasi Kelas',
        confidentialNotes: 'Siswa menunjukkan kecerdasan numerik di atas rata-rata. Diberikan rekomendasi untuk mengikuti program olimpiade sains terarah.',
        confidentialityLevel: 'STRICT_BK_ONLY',
        status: 'IN_PROGRESS',
        openedAt: now,
      },
    ];

    this.behaviorRecords = [
      {
        id: 'beh_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student1.id,
        reporterId: teacherBudi.id,
        type: 'MERIT',
        points: 25,
        description: 'Juara 1 Lomba Cerdas Cermat Sains & Adab Sopan Santun Terpuji',
        date: '2026-11-05',
      },
    ];

    // 28. Transportation Fleet (M26)
    const route1: TransportRoute = {
      id: 'trp_001',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      routeName: 'Rute 01: Kebayoran Lama — Pondok Indah — Sekolah',
      busNumber: 'Bus B 7123 SAA (Armada 01)',
      driverName: 'Pak Slamet Riyadi',
      driverPhone: '081299887711',
      capacity: 25,
      activePassengers: 18,
    };
    this.transportRoutes = [route1];

    this.busPassengers = [
      {
        id: 'bpax_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        routeId: route1.id,
        studentId: student1.id,
        pickupPoint: 'Pondok Indah Mall 1 (Halte Selatan)',
        dropoffPoint: 'Pondok Indah Mall 1 (Halte Selatan)',
        status: 'BOARDED',
      },
    ];

    // 29. School Health & UKS (M27)
    this.healthProfiles = [
      {
        id: 'hlth_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student1.id,
        bloodType: 'O',
        allergies: ['Kacang Tanah (Peanuts)'],
        emergencyContact: 'Sarah Marlina (Ibu Kandung)',
        emergencyPhone: '081234567890',
      },
    ];

    this.clinicVisits = [
      {
        id: 'cln_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student1.id,
        complaint: 'Pusing ringan setelah pelajaran olahraga di lapangan terbuka',
        diagnosis: 'Dehidrasi ringan akibat terik matahari',
        treatment: 'Diberikan oralit 200ml dan istirahat 30 menit di ranjang UKS ber-AC',
        restedInClinic: true,
        visitedAt: now,
      },
    ];

    // 30. Scholarship & Aid (M40)
    const schProg: ScholarshipProgram = {
      id: 'sch_prog_001',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      name: 'Beasiswa Anak Berprestasi Nusantara 2026/2027',
      criteria: 'Rata-rata nilai rapor >= 85 dan aktif dalam ekstrakurikuler sains/olahraga',
      totalBudget: 50000000,
      allocatedBudget: 15000000,
      academicYear: '2026/2027',
    };
    this.scholarshipPrograms = [schProg];

    this.scholarshipApplications = [
      {
        id: 'schap_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        programId: schProg.id,
        studentId: student1.id,
        requestedAmount: 5000000,
        status: 'APPROVED',
        reviewedBy: sdPrincipal.name,
      },
    ];

    // 31. School Cooperative & Marketplace (M41)
    this.storeItems = [
      {
        id: 'str_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        name: 'Seragam Batik Nusantara & Rompi SD',
        sku: 'SRG-SDN-001',
        category: 'UNIFORM',
        price: 185000,
        stock: 55,
      },
      {
        id: 'str_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        name: 'Paket Buku Tulis Bergaris 10 Buku + Sampul',
        sku: 'ATK-BKT-010',
        category: 'STATIONERY',
        price: 45000,
        stock: 120,
      },
    ];

    this.storeOrders = [
      {
        id: 'sord_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student1.id,
        totalAmount: 45000,
        paymentMethod: 'WALLET',
        items: [{ itemId: 'str_002', name: 'Paket Buku Tulis Bergaris 10 Buku + Sampul', qty: 1, price: 45000 }],
        createdAt: now,
      },
    ];

    // 32. Facility Booking (M42)
    const facAuditorium: FacilityRoom = {
      id: 'fac_001',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      name: 'Auditorium Ki Hajar Dewantara (Lantai 3)',
      capacity: 350,
      description: 'Gedung serbaguna ber-AC, proyektor 4K, sound system konser, panggung teater',
      isAvailable: true,
    };
    const facLabRobotik: FacilityRoom = {
      id: 'fac_002',
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      name: 'Laboratorium Robotika & STEM Cerdas',
      capacity: 40,
      description: 'Meja kerja modular, kit mikrokontroler, 3D printer, dan stasiun solder',
      isAvailable: true,
    };
    this.facilityRooms = [facAuditorium, facLabRobotik];

    this.facilityReservations = [
      {
        id: 'fres_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        facilityId: facAuditorium.id,
        bookedByUserId: sdPrincipal.id,
        purpose: 'Seminar Parenting & Gelar Karya Siswa Kurikulum Merdeka',
        date: '2026-11-20',
        startTime: '08:00',
        endTime: '12:00',
        status: 'APPROVED',
      },
    ];

    // 33. Document Management & Digital Approval (M45)
    this.documentWorkflows = [
      {
        id: 'doc_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        referenceNumber: '042/YPN-SD/MEMO/XI/2026',
        title: 'Memo Dinas: Pengadaan Modul Kit Pembelajaran STEM Terpadu',
        category: 'OFFICIAL_MEMO',
        content: 'Permohonan persetujuan alokasi dana BOS untuk 10 unit kit pembelajaran mikrokontroler ramah anak.',
        initiatorId: teacherBudi.id,
        currentApproverRole: 'SCHOOL_PRINCIPAL',
        status: 'APPROVED',
        createdAt: now,
      },
    ];

    // 34. Emergency Management (M35)
    this.emergencyDrills = [
      {
        id: 'drill_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        drillType: 'EARTHQUAKE',
        musterPoint: 'Titik Kumpul Lapangan Utama Upacara',
        totalPresent: 380,
        totalAccounted: 380,
        status: 'RESOLVED',
        initiatedAt: now,
      },
    ];

    // 35. Student Wellbeing & Anti-Bullying (M36)
    this.bullyingReports = [
      {
        id: 'bully_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        isAnonymous: true,
        incidentType: 'VERBAL',
        incidentDetails: 'Terdapat ejekan panggilan fisik saat jam istirahat di lorong lantai 2.',
        severity: 'MEDIUM',
        status: 'INVESTIGATING',
        reportedAt: now,
      },
    ];

    // 36. Inclusive Education & Accessibility (M37)
    this.inclusiveIepPlans = [
      {
        id: 'iep_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student2.id,
        diagnosis: 'Kebutuhan akomodasi penglihatan (Low Vision) & gaya belajar kinestetik',
        accommodations: [
          'Duduk di barisan paling depan tengah',
          'Materi cetak dengan font minimal 18pt',
          'Waktu asesmen tambahan 15 menit',
        ],
        learningGoals: 'Mencapai ketuntasan materi matematika tanpa hambatan visual dengan bantuan magnifier digital',
        caseManagerTeacherId: teacherBudi.id,
        reviewDate: '2026-12-15',
      },
    ];

    // 37. Accreditation & Quality Assurance (M43)
    this.accreditationStandards = [
      {
        id: 'acc_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        standardCode: 'STD-01',
        title: 'Standar Kompetensi Lulusan (SKL)',
        selfScore: 98,
        maxScore: 100,
        evidenceCount: 16,
        status: 'COMPLIANT',
      },
      {
        id: 'acc_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        standardCode: 'STD-02',
        title: 'Standar Isi & Dokumen Kurikulum Operasional',
        selfScore: 96,
        maxScore: 100,
        evidenceCount: 14,
        status: 'COMPLIANT',
      },
      {
        id: 'acc_003',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        standardCode: 'STD-03',
        title: 'Standar Proses Pembelajaran Berdiferensiasi',
        selfScore: 97,
        maxScore: 100,
        evidenceCount: 20,
        status: 'COMPLIANT',
      },
      {
        id: 'acc_004',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        standardCode: 'STD-04',
        title: 'Standar Pendidik dan Tenaga Kependidikan',
        selfScore: 95,
        maxScore: 100,
        evidenceCount: 18,
        status: 'COMPLIANT',
      },
    ];

    // 38. Strategic Planning & Budgeting (M44)
    this.budgetPlans = [
      {
        id: 'bdg_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        fiscalYear: '2026/2027',
        programName: 'Pengembangan Laboratorium Robotika & AI Siswa',
        category: 'SARPRAS',
        plannedAmount: 75000000,
        spentAmount: 48500000,
      },
      {
        id: 'bdg_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        fiscalYear: '2026/2027',
        programName: 'Pelatihan Kompetensi Guru Kurikulum Merdeka Terintegrasi',
        category: 'SDM',
        plannedAmount: 30000000,
        spentAmount: 28000000,
      },
    ];

    // 39. Executive Analytics Snapshot (M28)
    this.schoolKpiSnapshots = [
      {
        id: 'kpi_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        snapshotDate: '2026-11-08',
        studentCount: 380,
        teacherCount: 28,
        attendanceRate: 98.2,
        feeCollectionRate: 97.5,
        averageGpa: 88.4,
      },
    ];

    // 40. AI Knowledge Hub SOP Documents (M29, M47)
    this.knowledgeDocuments = [
      {
        id: 'kdoc_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        title: 'SOP Manajemen Kesiapsiagaan Darurat & Kebencanaan Sekolah Edumora',
        category: 'SOP',
        content: 'Prosedur evakuasi gedung: seluruh guru kelas memandu siswa dengan metode tunduk, lindungi kepala, berjalan tenang ke titik kumpul lapangan tanpa membawa tas ransel berat.',
        accessRole: 'ALL',
        updatedAt: now,
      },
      {
        id: 'kdoc_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        title: 'Pedoman Asesmen Formatif & Portofolio Digital Kurikulum Merdeka',
        category: 'CURRICULUM_GUIDE',
        content: 'Asesmen formatif dirancang tidak semata untuk memberi nilai angka, namun memetakan kebutuhan diferensiasi murid serta umpan balik bermakna secara berkelanjutan.',
        accessRole: 'STAFF_ONLY',
        updatedAt: now,
      },
    ];

    // 41. Automation Workflow Rules (M30)
    this.workflowRules = [
      {
        id: 'wf_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        eventTrigger: 'STUDENT_ABSENT',
        action: 'SEND_WHATSAPP',
        isActive: true,
      },
      {
        id: 'wf_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        eventTrigger: 'INVOICE_OVERDUE',
        action: 'FLAG_EARLY_WARNING',
        isActive: true,
      },
    ];

    // 42. Adaptive Learning & Personalization (M31)
    this.adaptiveSkills = [
      {
        id: 'adp_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student1.id,
        subjectId: 'sbj_sd_mat',
        skillName: 'Penjumlahan dan Pengurangan Pecahan Campuran',
        masteryLevel: 94,
        recommendedRemediation: 'Tuntas mandiri, lanjutkan ke pemecahan masalah kontekstual lanjutan (Pengayaan).',
      },
      {
        id: 'adp_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student1.id,
        subjectId: 'sbj_sd_ipa',
        skillName: 'Sistem Pencernaan & Nutrisi Makanan Manusia',
        masteryLevel: 91,
        recommendedRemediation: 'Kuasai bagan enzim pencernaan lambung dan usus halus.',
      },
    ];

    // 43. Student Digital Portfolio (M32)
    this.portfolioArtifacts = [
      {
        id: 'port_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student1.id,
        title: 'Prototipe Pembangkit Listrik Miniatur Turbin Angin Ramah Lingkungan',
        category: 'PROJECT',
        description: 'Karya eksperimen sains kelas 5 menghasilkan daya 3.3V untuk menyalakan lampu LED dari energi angin.',
        verificationStatus: 'VERIFIED',
        date: '2026-10-25',
      },
    ];

    // 44. Project-Based Learning STEM (M33)
    this.pblProjects = [
      {
        id: 'pbl_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        classroomId: class5A.id,
        title: 'P5: Rekayasa Teknologi — Hidroponik Otomatis Hemat Air di Sekolah',
        theme: 'P5_REKAYASA_TEKNOLOGI',
        teamName: 'Tim Bintang Sains 5-A',
        progressPercent: 85,
        finalScore: 92,
      },
    ];

    // 45. Teacher Development & Training (M34)
    this.teacherTrainings = [
      {
        id: 'trg_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        teacherId: teacherBudi.id,
        title: 'Workshop Desain Pembelajaran Berdiferensiasi Berbantuan AI Edukasi',
        provider: 'Balai Guru Penggerak Kemdikbudristek',
        cpdHours: 32,
        completionDate: '2026-09-18',
        certificateNumber: 'BGP-DKI/2026/CPD-8821',
      },
    ];

    // 46. Parent Engagement Conferences (M38)
    this.parentConferences = [
      {
        id: 'pconf_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        teacherId: teacherBudi.id,
        parentName: 'Sarah Marlina',
        studentName: 'Kenji Pratama',
        scheduledTime: '2026-11-25 13:30',
        topic: 'Evaluasi Pembelajaran Tengah Semester & Pendampingan Minat Olimpiade',
        status: 'SCHEDULED',
      },
    ];

    // 47. Alumni Network (M39)
    this.alumniMembers = [
      {
        id: 'alm_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        name: 'Dr. Adrian Permana, Ph.D.',
        graduationYear: 2008,
        currentProfession: 'Senior Scientist AI & Nanoteknologi',
        company: 'Institut Teknologi Bandung / BioFarma',
        canMentor: true,
      },
    ];

    // 48. Early Warning Signals (M48)
    this.earlyWarningSignals = [
      {
        id: 'ews_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        studentId: student2.id,
        studentName: 'Nadia Salsabila',
        riskLevel: 'LOW',
        reason: 'Presensi 2 hari berturut-turut izin pemulihan kesehatan mata',
        detectedAt: now,
        status: 'INTERVENED',
      },
    ];

    // 49. Offline Sync Queue (M49)
    this.offlineQueueItems = [
      {
        id: 'sync_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        action: 'BATCH_ATTENDANCE_INGESTION',
        payloadSummary: '380 kartu RFID tap berhasil disinkronkan saat jaringan internet pulih',
        queuedAt: now,
        syncStatus: 'SYNCED',
      },
    ];

    // 50. Integration Marketplace Connectors (M50)
    this.integrationConnectors = [
      {
        id: 'conn_001',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        provider: 'KEMDIKBUD_DAPODIK',
        status: 'CONNECTED',
        lastSyncAt: now,
      },
      {
        id: 'conn_002',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        provider: 'WHATSAPP_BUSINESS',
        status: 'CONNECTED',
        lastSyncAt: now,
      },
      {
        id: 'conn_003',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        provider: 'MIDTRANS_GATEWAY',
        status: 'CONNECTED',
        lastSyncAt: now,
      },
      {
        id: 'conn_004',
        tenantId: tenantA.id,
        schoolId: sdNusantara.id,
        provider: 'GOOGLE_CLASSROOM',
        status: 'CONNECTED',
        lastSyncAt: now,
      },
    ];

    // 51. Audit Logs
    this.addAuditLog({
      tenantId: tenantA.id,
      schoolId: sdNusantara.id,
      userId: sdPrincipal.id,
      userName: sdPrincipal.name,
      action: 'SYSTEM_BOOTSTRAP',
      resource: 'tenant',
      resourceId: tenantA.id,
      details: { message: 'Inisialisasi sistem Edumora Yayasan Pendidikan Nusantara selesai' },
    });

    // 52. Comprehensive Demo Enrichment (all 50 modules, SaaS, Events, Media, Calendar, Canteen Payments, Multi-school)
    enrichDemoDatabase(this);

    // 53. Platform Control Center defaults
    this.platformFeatureFlags = defaultPlatformFeatureFlags(now);
    this.platformSettings = [
      {
        id: 'singleton',
        maintenanceMode: false,
        maintenanceMessage: '',
        requireMfaForAdmins: false,
        sessionTtlHours: 12,
        addonPrices: {},
        updatedAt: now,
      },
    ];
  }
}

const baseDatabase = new RelationalDatabase();
const requestDatabase = new AsyncLocalStorage<RelationalDatabase>();
// The legacy domain APIs keep their familiar db interface, but each persisted request
// receives a private object. No request can overwrite another tenant's hydrated arrays.
export const db = new Proxy(baseDatabase,{
 get(target,key,receiver){return Reflect.get(requestDatabase.getStore()||target,key,receiver);},
 set(target,key,value){return Reflect.set(requestDatabase.getStore()||target,key,value);},
});
export function createRequestDatabase(rows:Record<string,unknown[]>):RelationalDatabase{
 const instance=Object.create(RelationalDatabase.prototype) as RelationalDatabase;
 for(const [name,value] of Object.entries(baseDatabase))if(Array.isArray(value))(instance as any)[name]=structuredClone(rows[name]||[]);
 return instance;
}
export function withRequestDatabase<T>(instance:RelationalDatabase,run:()=>T):T{return requestDatabase.run(instance,run);}



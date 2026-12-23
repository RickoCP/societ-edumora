export type PlanCode = 'BASIC' | 'PRO' | 'FOUNDATION' | 'ENTERPRISE';
export interface Plan { code: PlanCode; name: string; price: number; maxSchools: number; maxStudents: number; maxUsers: number; aiMonthly: number; modules: string[]; version?:number; annualPrice?:number }
export interface Subscription { id: string; tenantId: string; plan: PlanCode; status: 'TRIAL'|'ACTIVE'|'PAST_DUE'|'SUSPENDED'|'CANCELLED'; periodEnd: string; createdAt: string }
export type SaaSInvoiceStatus = 'PENDING'|'PAID'|'EXPIRED'|'CANCELLED'|'REFUNDED'|'REVIEW';
export interface SaaSInvoice {
  id: string;
  tenantId: string;
  plan: PlanCode;
  amount: number;
  status: SaaSInvoiceStatus;
  createdAt: string;
  paidAt?: string;
  paymentUrl?: string;
  providerStatus?: string;
  billingCycle?: 'MONTHLY'|'ANNUAL';
  durationDays?: number;
  planVersion?: number;
  checkoutState?: 'CREATING'|'READY'|'UNKNOWN';
  lastReconciledAt?: string;
  baseAmount?: number;
  creditAmount?: number;
  expectedPeriodEnd?: string;
  expectedPlan?: PlanCode;
  appliedPeriodStart?: string;
  appliedPeriodEnd?: string;
  addonKind?: TenantAddon['kind'];
  addonQuantity?: number;
  addonDays?: number;
  settlementMethod?: 'MIDTRANS'|'BANK_TRANSFER'|'MANUAL';
  manualReference?: string;
  settledBy?: string;
  resolvedNote?: string;
  couponCode?: string;
  discountAmount?: number;
  taxAmount?: number;
  invoiceNumber?: string;
}
export interface TenantAddon {id:string;tenantId:string;kind:'AI_REQUESTS'|'STUDENTS'|'SCHOOLS'|'USERS';quantity:number;reference:string;expiresAt:string;createdAt:string;revokedAt?:string}
export interface AIUsageEntry {id:string;tenantId:string;month:string;model:string;status:'SUCCESS'|'FAILED'|'DEMO';inputTokens:number;outputTokens:number;totalTokens:number;usageKnown:boolean;estimatedCostMicros?:number;currency?:string;createdAt:string}
export interface SaaSUsage { tenantId: string; month: string; ai: number }
export interface SaaSSettings { tenantId: string; displayName: string; primaryColor: string; logoUrl: string; customDomain?: string }
export interface PersistedSession {
  tokenHash: string;
  userId: string;
  tenantId: string;
  schoolId: string | null;
  role: string;
  expiresAt: number;
  ssoTenantId?: string;
  impersonatedBy?: string;
  impersonationReason?: string;
  impersonationReadOnly?: boolean;
  createdAt?: string;
}
export interface SupportTicketReply {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  message: string;
  internal?: boolean;
  createdAt: string;
}
export type SupportTicketStatus = 'OPEN'|'IN_PROGRESS'|'WAITING_TENANT'|'RESOLVED'|'CLOSED';
export type SupportTicketPriority = 'LOW'|'MEDIUM'|'HIGH'|'URGENT';
export type SupportTicketCategory = 'BILLING'|'TECHNICAL'|'INTEGRATION'|'ACCOUNT'|'OTHER';
export interface SupportTicket {
  id: string;
  tenantId: string;
  userId: string;
  subject: string;
  message: string;
  status: SupportTicketStatus;
  createdAt: string;
  priority?: SupportTicketPriority;
  category?: SupportTicketCategory;
  assigneeId?: string;
  slaDueAt?: string;
  firstResponseAt?: string;
  resolvedAt?: string;
  replies?: SupportTicketReply[];
}
export interface PlatformFeatureFlag {
  id: string;
  key: string;
  label: string;
  enabled: boolean;
  description: string;
  tenantOverrides: Record<string, boolean>;
  updatedBy: string;
  updatedAt: string;
}
export interface PlatformAnnouncement {
  id: string;
  title: string;
  message: string;
  severity: 'INFO'|'WARNING'|'MAINTENANCE';
  targetRoles: string[];
  isActive: boolean;
  startsAt?: string;
  endsAt?: string;
  createdBy: string;
  createdAt: string;
}
export interface PlatformCoupon {
  id: string;
  code: string;
  discountType: 'PERCENT'|'FIXED';
  discountValue: number;
  maxUses: number;
  usedCount: number;
  validUntil?: string;
  isActive: boolean;
  applicablePlans: string[];
  createdAt: string;
}
export interface TenantSsoConfig {
  id: string;
  tenantId: string;
  providerName: string;
  issuer: string;
  clientId: string;
  authorizationUrl: string;
  tokenUrl?: string;
  publicKeyPem: string;
  redirectUri: string;
  isEnabled: boolean;
  updatedAt: string;
}
export interface PlatformSettings {
  id: string;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  requireMfaForAdmins: boolean;
  sessionTtlHours: number;
  addonPrices: Record<string, number>;
  workerLastTickAt?: string;
  workerLastStatus?: string;
  workerLastError?: string;
  opsAlertWebhookUrl?: string;
  updatedAt: string;
}
export const defaultPlatformFeatureFlags = (now: string): PlatformFeatureFlag[] => [
  { id: 'flag_self_signup', key: 'self_signup', label: 'Pendaftaran Mandiri', enabled: true, description: 'Izinkan sekolah/yayasan baru mendaftar sendiri melalui halaman registrasi.', tenantOverrides: {}, updatedBy: 'system', updatedAt: now },
  { id: 'flag_edumora_move', key: 'edumora_move', label: 'Edumora Move', enabled: true, description: 'Aktifkan modul penjemputan & armada shuttle Edumora Move.', tenantOverrides: {}, updatedBy: 'system', updatedAt: now },
  { id: 'flag_canteen_payments', key: 'canteen_payments', label: 'Pembayaran Kantin Online', enabled: true, description: 'Aktifkan checkout pembayaran kantin via gateway.', tenantOverrides: {}, updatedBy: 'system', updatedAt: now },
  { id: 'flag_ai_assistant', key: 'ai_assistant', label: 'Asisten AI Edumora', enabled: true, description: 'Aktifkan layanan asisten AI pedagogis dan analitik.', tenantOverrides: {}, updatedBy: 'system', updatedAt: now },
];
const all = Array.from({length:50},(_,i)=>'M'+String(i+1).padStart(2,'0'));
const basic = [...all.slice(0,8),'M11','M20','M21','M22','M23','M24','M46'];
const pro = all.filter(x=>!['M12','M13','M14','M30','M41','M47','M50'].includes(x));
export const defaultPlans: Plan[] = [
 {code:'BASIC',name:'Basic',price:299000,maxSchools:1,maxStudents:200,maxUsers:500,aiMonthly:0,modules:basic},
 {code:'PRO',name:'Professional',price:699000,maxSchools:1,maxStudents:800,maxUsers:2000,aiMonthly:100,modules:pro},
 {code:'FOUNDATION',name:'Foundation',price:1499000,maxSchools:5,maxStudents:2500,maxUsers:6500,aiMonthly:500,modules:all},
 {code:'ENTERPRISE',name:'Enterprise',price:0,maxSchools:10,maxStudents:5000,maxUsers:15000,aiMonthly:2000,modules:all},
];

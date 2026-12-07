export type PlanCode = 'BASIC' | 'PRO' | 'FOUNDATION' | 'ENTERPRISE';
export interface Plan { code: PlanCode; name: string; price: number; maxSchools: number; maxStudents: number; maxUsers: number; aiMonthly: number; modules: string[]; version?:number; annualPrice?:number }
export interface Subscription { id: string; tenantId: string; plan: PlanCode; status: 'TRIAL'|'ACTIVE'|'PAST_DUE'|'SUSPENDED'|'CANCELLED'; periodEnd: string; createdAt: string }
export interface SaaSInvoice { id: string; tenantId: string; plan: PlanCode; amount: number; status: 'PENDING'|'PAID'|'EXPIRED'|'CANCELLED'|'REFUNDED'|'REVIEW'; createdAt: string; paidAt?: string; paymentUrl?: string; providerStatus?: string; billingCycle?:'MONTHLY'|'ANNUAL'; durationDays?:number; planVersion?:number; checkoutState?:'CREATING'|'READY'|'UNKNOWN'; lastReconciledAt?:string; baseAmount?:number; creditAmount?:number; expectedPeriodEnd?:string; expectedPlan?:PlanCode; appliedPeriodStart?:string; appliedPeriodEnd?:string; addonKind?:TenantAddon['kind']; addonQuantity?:number; addonDays?:number }
export interface TenantAddon {id:string;tenantId:string;kind:'AI_REQUESTS'|'STUDENTS'|'SCHOOLS'|'USERS';quantity:number;reference:string;expiresAt:string;createdAt:string;revokedAt?:string}
export interface AIUsageEntry {id:string;tenantId:string;month:string;model:string;status:'SUCCESS'|'FAILED'|'DEMO';inputTokens:number;outputTokens:number;totalTokens:number;usageKnown:boolean;estimatedCostMicros?:number;currency?:string;createdAt:string}
export interface SaaSUsage { tenantId: string; month: string; ai: number }
export interface SaaSSettings { tenantId: string; displayName: string; primaryColor: string; logoUrl: string; customDomain?: string }
export interface PersistedSession { tokenHash: string; userId: string; tenantId: string; schoolId: string | null; role: string; expiresAt: number; ssoTenantId?:string }
export interface SupportTicket { id: string; tenantId: string; userId: string; subject: string; message: string; status: 'OPEN'|'RESOLVED'; createdAt: string }
const all = Array.from({length:50},(_,i)=>'M'+String(i+1).padStart(2,'0'));
const basic = [...all.slice(0,8),'M11','M20','M21','M22','M23','M24','M46'];
const pro = all.filter(x=>!['M12','M13','M14','M30','M41','M47','M50'].includes(x));
export const defaultPlans: Plan[] = [
 {code:'BASIC',name:'Basic',price:299000,maxSchools:1,maxStudents:200,maxUsers:500,aiMonthly:0,modules:basic},
 {code:'PRO',name:'Professional',price:699000,maxSchools:1,maxStudents:800,maxUsers:2000,aiMonthly:100,modules:pro},
 {code:'FOUNDATION',name:'Foundation',price:1499000,maxSchools:5,maxStudents:2500,maxUsers:6500,aiMonthly:500,modules:all},
 {code:'ENTERPRISE',name:'Enterprise',price:0,maxSchools:10,maxStudents:5000,maxUsers:15000,aiMonthly:2000,modules:all},
];

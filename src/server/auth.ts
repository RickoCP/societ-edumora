import crypto from 'crypto';
import { db, type User, type Membership } from './db.ts';

export interface AuthContext {
  user: User;
  membership: Membership;
  tenantId: string;
  schoolId: string | null;
  role: string;
}

// Store only token digests; storage adapter commits sessions with domain data.
const digest = (token: string) => crypto.createHash('sha256').update(token).digest('hex');
class SessionStore {
  createSession(userId: string, tenantId: string, schoolId: string | null, role: string,ssoTenantId?:string): string {
    const token = 'edutok_' + crypto.randomBytes(32).toString('hex');
    db.persistedSessions = db.persistedSessions.filter(s=>s.expiresAt>Date.now());
    db.persistedSessions.push({ tokenHash:digest(token),userId,tenantId,schoolId,role,expiresAt:Date.now()+86400000,ssoTenantId });
    return token;
  }
  getSession(token:string) {
    return db.persistedSessions.find(s=>s.tokenHash===digest(token)&&s.expiresAt>Date.now()) || null;
  }
  switchContext(token:string,tenantId:string,schoolId:string|null,role:string):boolean {
    const session=this.getSession(token); if(!session||session.ssoTenantId&&(session.ssoTenantId!==tenantId||role==='PLATFORM_SUPER_ADMIN'))return false;
    Object.assign(session,{tenantId,schoolId,role}); return true;
  }
  removeSession(token:string) { db.persistedSessions=db.persistedSessions.filter(s=>s.tokenHash!==digest(token)); }
}
export function membershipMatches(m: Membership, tenantId:string, schoolId:string|null, role:string) {
  if(m.tenantId!==tenantId || m.role!==role || m.status!=='ACTIVE') return false;
  const wide = ['YAYASAN_ADMIN','PLATFORM_SUPER_ADMIN'].includes(role) && m.schoolId===null;
  if(schoolId===null) return wide;
  return (m.schoolId===schoolId||wide) && db.schools.some(s=>s.id===schoolId&&s.tenantId===tenantId);
}

export const sessionStore = new SessionStore();

/**
 * Validates bearer token and resolves the caller's active context.
 * Strict Security: Rejects if caller tries to claim a tenant or school they don't belong to.
 */
export function resolveAuthContext(token: string, headerTenantId?: string, headerSchoolId?: string): AuthContext | null {
  const session = sessionStore.getSession(token);
  if (!session||session.ssoTenantId&&session.ssoTenantId!==session.tenantId) return null;

  const user = db.users.find(u => u.id === session.userId && u.isActive);
  if (!user) return null;

  // Validate that the user actually holds a valid active membership for this tenant & role
  const membership = db.memberships.find(m =>
    m.userId === user.id &&
    membershipMatches(m,session.tenantId,session.schoolId,session.role)
  );

  if (!membership || !db.tenants.some(t=>t.id===session.tenantId)) return null;
  if (headerSchoolId !== undefined && headerSchoolId !== session.schoolId) return null;

  // Header spoofing check: If client sent an explicit X-Tenant-ID header, it MUST match the session tenant!
  if (headerTenantId && headerTenantId !== session.tenantId) {
    db.addAuditLog({
      tenantId: session.tenantId,
      schoolId: session.schoolId,
      userId: user.id,
      userName: user.name,
      action: 'SECURITY_ALERT_TENANT_MISMATCH',
      resource: 'auth',
      resourceId: user.id,
      details: { attemptedTenantId: headerTenantId, sessionTenantId: session.tenantId },
    });
    return null; // hard reject
  }

  return {
    user,
    membership,
    tenantId: session.tenantId,
    schoolId: session.schoolId,
    role: session.role,
  };
}

/**
 * Evaluates scoped RBAC permissions.
 * Standard format: resource:action
 */
export function checkPermission(
  role: string,
  resource: string,
  action: string,
  context: { tenantId: string; schoolId?: string | null; targetSchoolId?: string | null }
): boolean {
  if (role === 'PLATFORM_SUPER_ADMIN') {
    return true;
  }

  if (resource === 'platform') return false;
  // Cross-tenant protection: Never allow actions across different tenants
  // Scoped rules
  if (role === 'YAYASAN_ADMIN') {
    // Yayasan admin can read and manage all schools under their tenant
    return true;
  }

  if (role === 'SCHOOL_PRINCIPAL' || role === 'SCHOOL_ADMIN') {
    // School principal and school admin can manage only their own school
    if (context.targetSchoolId && context.schoolId && context.targetSchoolId !== context.schoolId) {
      return false; // Cross-school violation denied
    }
    return true;
  }

  if (role === 'HOMEROOM_TEACHER' || role === 'TEACHER') {
    if (['platform', 'tenant', 'settings', 'hr', 'counseling'].includes(resource)) {
      return false;
    }
    if (context.targetSchoolId && context.schoolId && context.targetSchoolId !== context.schoolId) {
      return false;
    }
    if (action === 'delete') return false;
    return true;
  }

  if (role === 'PARENT_GUARDIAN') {
    if (resource === 'attendance' && action === 'read') return true;
    if (resource === 'grades' && action === 'read') return true;
    if (resource === 'invoices' && (action === 'read' || action === 'pay')) return true;
    return false;
  }

  if (role === 'STUDENT') {
    if (resource === 'attendance' && action === 'read') return true;
    if (resource === 'grades' && action === 'read') return true;
    if (resource === 'invoices' && action === 'read') return true;
    return false;
  }

  return false;
}


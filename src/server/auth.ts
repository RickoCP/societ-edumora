import crypto from 'crypto';
import { db, type User, type Membership } from './db.ts';
import { isPlatformRole, hasPlatformPermission } from './platform-roles.ts';

export interface AuthContext {
  user: User;
  membership: Membership;
  tenantId: string;
  schoolId: string | null;
  role: string;
  impersonatedBy?: string;
  impersonationReason?: string;
  impersonationReadOnly?: boolean;
}

// Store only token digests; storage adapter commits sessions with domain data.
const digest = (token: string) => crypto.createHash('sha256').update(token).digest('hex');
function sessionTtlMs(): number {
  const hours = Number(db.platformSettings[0]?.sessionTtlHours);
  if (Number.isFinite(hours) && hours >= 1 && hours <= 168) return Math.round(hours * 3600 * 1000);
  return 86400000;
}
class SessionStore {
  createSession(userId: string, tenantId: string, schoolId: string | null, role: string, ssoTenantId?: string): string {
    const token = 'edutok_' + crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    db.persistedSessions = db.persistedSessions.filter(s => s.expiresAt > now);
    db.persistedSessions.push({
      tokenHash: digest(token),
      userId,
      tenantId,
      schoolId,
      role,
      expiresAt: now + sessionTtlMs(),
      ssoTenantId,
      createdAt: new Date(now).toISOString(),
    });
    return token;
  }
  createImpersonationSession(params: {
    targetUserId: string;
    tenantId: string;
    schoolId: string | null;
    role: string;
    impersonatedBy: string;
    reason: string;
    durationMs?: number;
  }): { token: string; expiresAt: number } {
    const token = 'edutok_' + crypto.randomBytes(32).toString('hex');
    const now = Date.now();
    const expiresAt = now + Math.min(3600_000, Math.max(60_000, params.durationMs ?? 30 * 60_000));
    db.persistedSessions = db.persistedSessions.filter(s => s.expiresAt > now);
    db.persistedSessions.push({
      tokenHash: digest(token),
      userId: params.targetUserId,
      tenantId: params.tenantId,
      schoolId: params.schoolId,
      role: params.role,
      expiresAt,
      impersonatedBy: params.impersonatedBy,
      impersonationReason: params.reason,
      impersonationReadOnly: true,
      createdAt: new Date(now).toISOString(),
    });
    return { token, expiresAt };
  }
  getSession(token: string) {
    return db.persistedSessions.find(s => s.tokenHash === digest(token) && s.expiresAt > Date.now()) || null;
  }
  switchContext(token: string, tenantId: string, schoolId: string | null, role: string): boolean {
    const session = this.getSession(token);
    if (!session || session.impersonatedBy) return false;
    if (session.ssoTenantId && (session.ssoTenantId !== tenantId || isPlatformRole(role))) return false;
    Object.assign(session, { tenantId, schoolId, role });
    return true;
  }
  removeSession(token: string) { db.persistedSessions = db.persistedSessions.filter(s => s.tokenHash !== digest(token)); }
}
export function membershipMatches(m: Membership, tenantId: string, schoolId: string | null, role: string) {
  if (m.tenantId !== tenantId || m.role !== role || m.status !== 'ACTIVE') return false;
  const wide = (role === 'YAYASAN_ADMIN' || isPlatformRole(role)) && m.schoolId === null;
  if (schoolId === null) return wide;
  return (m.schoolId === schoolId || wide) && db.schools.some(s => s.id === schoolId && s.tenantId === tenantId);
}

export const sessionStore = new SessionStore();

/**
 * Validates bearer token and resolves the caller's active context.
 * Strict Security: Rejects if caller tries to claim a tenant or school they don't belong to.
 */
export function resolveAuthContext(token: string, headerTenantId?: string, headerSchoolId?: string): AuthContext | null {
  const session = sessionStore.getSession(token);
  if (!session || (session.ssoTenantId && session.ssoTenantId !== session.tenantId)) return null;

  if (session.impersonatedBy) {
    const actor = db.users.find(u => u.id === session.impersonatedBy && u.isActive);
    const actorMem = actor && db.memberships.find(m =>
      m.userId === actor.id &&
      m.schoolId === null &&
      m.status === 'ACTIVE' &&
      hasPlatformPermission(m.role, 'impersonate') &&
      (m.tenantId === 'platform' || m.role === 'PLATFORM_SUPER_ADMIN')
    );
    const tenant = db.tenants.find(t => t.id === session.tenantId);
    if (!actor || !actorMem || !tenant) return null;
    if (headerSchoolId !== undefined && headerSchoolId !== session.schoolId) return null;
    if (headerTenantId && headerTenantId !== session.tenantId) return null;
    const targetUser = db.users.find(u => u.id === session.userId) || actor;
    const syntheticMembership: Membership = db.memberships.find(m =>
      m.userId === targetUser.id && m.tenantId === session.tenantId && m.status === 'ACTIVE'
    ) || {
      id: 'impersonated_' + session.tokenHash.slice(0, 12),
      userId: targetUser.id,
      tenantId: session.tenantId,
      schoolId: session.schoolId,
      role: session.role,
      status: 'ACTIVE',
      createdAt: session.createdAt || new Date().toISOString(),
    };
    return {
      user: targetUser,
      membership: syntheticMembership,
      tenantId: session.tenantId,
      schoolId: session.schoolId,
      role: session.role,
      impersonatedBy: session.impersonatedBy,
      impersonationReason: session.impersonationReason,
      impersonationReadOnly: session.impersonationReadOnly !== false,
    };
  }

  const user = db.users.find(u => u.id === session.userId && u.isActive);
  if (!user) return null;

  // Validate that the user actually holds a valid active membership for this tenant & role
  const membership = db.memberships.find(m =>
    m.userId === user.id &&
    membershipMatches(m, session.tenantId, session.schoolId, session.role)
  );

  if (!membership || !db.tenants.some(t => t.id === session.tenantId)) return null;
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

  if (resource === 'platform') {
    return action === 'read' && hasPlatformPermission(role, 'platform.read');
  }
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


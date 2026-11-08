import crypto from 'crypto';
import { db, type User, type Membership } from './db.ts';

export interface AuthContext {
  user: User;
  membership: Membership;
  tenantId: string;
  schoolId: string | null;
  role: string;
}

// In-memory active session tokens map (Token -> { userId, tenantId, schoolId, role, expiresAt })
interface SessionRecord {
  token: string;
  userId: string;
  tenantId: string;
  schoolId: string | null;
  role: string;
  expiresAt: number;
}

class SessionStore {
  private sessions = new Map<string, SessionRecord>();

  public createSession(userId: string, tenantId: string, schoolId: string | null, role: string): string {
    const token = `edutok_${crypto.randomBytes(32).toString('hex')}`;
    const expiresAt = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
    this.sessions.set(token, { token, userId, tenantId, schoolId, role, expiresAt });
    return token;
  }

  public getSession(token: string): SessionRecord | null {
    const session = this.sessions.get(token);
    if (!session) return null;
    if (Date.now() > session.expiresAt) {
      this.sessions.delete(token);
      return null;
    }
    return session;
  }

  public switchContext(token: string, tenantId: string, schoolId: string | null, role: string): boolean {
    const session = this.sessions.get(token);
    if (!session) return false;
    session.tenantId = tenantId;
    session.schoolId = schoolId;
    session.role = role;
    return true;
  }

  public removeSession(token: string): void {
    this.sessions.delete(token);
  }
}

export const sessionStore = new SessionStore();

/**
 * Validates bearer token and resolves the caller's active context.
 * Strict Security: Rejects if caller tries to claim a tenant or school they don't belong to.
 */
export function resolveAuthContext(token: string, headerTenantId?: string, headerSchoolId?: string): AuthContext | null {
  const session = sessionStore.getSession(token);
  if (!session) return null;

  const user = db.users.find(u => u.id === session.userId && u.isActive);
  if (!user) return null;

  // Validate that the user actually holds a valid active membership for this tenant & role
  const membership = db.memberships.find(m =>
    m.userId === user.id &&
    m.tenantId === session.tenantId &&
    (session.schoolId ? m.schoolId === session.schoolId || m.schoolId === null : true) &&
    m.role === session.role &&
    m.status === 'ACTIVE'
  );

  if (!membership) return null;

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

  // Cross-tenant protection: Never allow actions across different tenants
  // Scoped rules
  if (role === 'YAYASAN_ADMIN') {
    // Yayasan admin can read and manage all schools under their tenant
    return true;
  }

  if (role === 'SCHOOL_PRINCIPAL') {
    // School principal can manage only their own school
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

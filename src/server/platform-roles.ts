export const PLATFORM_ROLES = [
  'PLATFORM_SUPER_ADMIN',
  'PLATFORM_FINANCE',
  'PLATFORM_SUPPORT',
  'PLATFORM_OPS',
  'PLATFORM_SECURITY',
] as const;

export type PlatformRole = (typeof PLATFORM_ROLES)[number];

export const PLATFORM_ROLE_LABELS: Record<PlatformRole, string> = {
  PLATFORM_SUPER_ADMIN: 'Super Admin Platform',
  PLATFORM_FINANCE: 'Keuangan & Billing',
  PLATFORM_SUPPORT: 'Dukungan Tenant',
  PLATFORM_OPS: 'Operasional & SRE',
  PLATFORM_SECURITY: 'Keamanan & Kepatuhan',
};

export type PlatformCapability =
  | 'platform.read'
  | 'tenants.write'
  | 'billing.read'
  | 'billing.write'
  | 'plans.write'
  | 'support.write'
  | 'ops.write'
  | 'security.read'
  | 'security.write'
  | 'impersonate'
  | 'team.write';

const CAPABILITY_ROLES: Record<PlatformCapability, readonly PlatformRole[]> = {
  'platform.read': PLATFORM_ROLES,
  'tenants.write': ['PLATFORM_SUPER_ADMIN', 'PLATFORM_OPS'],
  'billing.read': ['PLATFORM_SUPER_ADMIN', 'PLATFORM_FINANCE', 'PLATFORM_OPS', 'PLATFORM_SUPPORT'],
  'billing.write': ['PLATFORM_SUPER_ADMIN', 'PLATFORM_FINANCE'],
  'plans.write': ['PLATFORM_SUPER_ADMIN', 'PLATFORM_FINANCE'],
  'support.write': ['PLATFORM_SUPER_ADMIN', 'PLATFORM_SUPPORT', 'PLATFORM_OPS'],
  'ops.write': ['PLATFORM_SUPER_ADMIN', 'PLATFORM_OPS'],
  'security.read': ['PLATFORM_SUPER_ADMIN', 'PLATFORM_SECURITY', 'PLATFORM_OPS'],
  'security.write': ['PLATFORM_SUPER_ADMIN', 'PLATFORM_SECURITY'],
  'impersonate': ['PLATFORM_SUPER_ADMIN', 'PLATFORM_SUPPORT'],
  'team.write': ['PLATFORM_SUPER_ADMIN'],
};

export function isPlatformRole(role?: string | null): role is PlatformRole {
  return !!role && (PLATFORM_ROLES as readonly string[]).includes(role);
}

export function hasPlatformPermission(role: string | undefined | null, capability: PlatformCapability): boolean {
  if (!isPlatformRole(role)) return false;
  return CAPABILITY_ROLES[capability].includes(role);
}

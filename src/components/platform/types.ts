export type PlatformTabId =
  | 'overview'
  | 'tenants'
  | 'billing'
  | 'operations'
  | 'integrations'
  | 'security'
  | 'support'
  | 'settings';

export const formatIDR = (val: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(val || 0);

export const formatBytes = (bytes: number) => {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1073741824) return `${(bytes / 1048576).toFixed(1)} MB`;
  return `${(bytes / 1073741824).toFixed(2)} GB`;
};

export const OPERATIONS_LABELS: Record<string, { label: string; targetTab: PlatformTabId }> = {
  queuedNotifications: { label: 'Antrean Notifikasi', targetTab: 'operations' },
  failedNotifications: { label: 'Notifikasi Gagal', targetTab: 'operations' },
  queuedEmail: { label: 'Antrean Email', targetTab: 'operations' },
  failedEmail: { label: 'Email Gagal', targetTab: 'operations' },
  uncertainCheckout: { label: 'Checkout Menggantung', targetTab: 'billing' },
  paymentReview: { label: 'Perlu Review Pembayaran', targetTab: 'billing' },
  openTickets: { label: 'Tiket Terbuka', targetTab: 'support' },
  reviewCanteenPayment: { label: 'Review Bayar Kantin', targetTab: 'operations' },
};

export function createPlatformApi(token: string) {
  return async function api(path: string, method = 'GET', body?: unknown): Promise<any> {
    const res = await fetch('/api/v1' + path, {
      method,
      headers: {
        Authorization: 'Bearer ' + token,
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const text = await res.text();
    let json: any = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch {
      json = {};
    }
    if (!res.ok) {
      throw new Error(json.error?.message || json.error?.code || 'Permintaan gagal.');
    }
    return json.data;
  };
}

export const canCap = (role: string, cap: 'tenants.write' | 'billing.read' | 'billing.write' | 'plans.write' | 'support.write' | 'ops.write' | 'security.read' | 'security.write' | 'impersonate' | 'team.write') => {
  if (role === 'PLATFORM_SUPER_ADMIN') return true;
  const map: Record<string, string[]> = {
    'tenants.write': ['PLATFORM_OPS'],
    'billing.read': ['PLATFORM_FINANCE', 'PLATFORM_OPS', 'PLATFORM_SUPPORT'],
    'billing.write': ['PLATFORM_FINANCE'],
    'plans.write': ['PLATFORM_FINANCE'],
    'support.write': ['PLATFORM_SUPPORT', 'PLATFORM_OPS'],
    'ops.write': ['PLATFORM_OPS'],
    'security.read': ['PLATFORM_SECURITY', 'PLATFORM_OPS'],
    'security.write': ['PLATFORM_SECURITY'],
    'impersonate': ['PLATFORM_SUPPORT'],
    'team.write': [],
  };
  return (map[cap] || []).includes(role);
};

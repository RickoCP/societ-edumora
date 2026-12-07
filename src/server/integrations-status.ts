import crypto from 'node:crypto';
import { demoMode } from './scope.ts';
import { emailConfigured } from './identity.ts';
import { notificationConfig } from './notifications.ts';
import { vectorConfigured } from './vector.ts';
import { browserSsoConfig, ssoConfig } from './enterprise-sso.ts';
import { dedicatedTenant } from './storage/dedicated-cell.ts';

export type AdapterStatusState =
  | 'CONFIGURED_SANDBOX'
  | 'CONFIGURED_UNVERIFIED'
  | 'DEMO_ONLY'
  | 'NOT_CONFIGURED';

export interface IntegrationAdapterStatus {
  id: string;
  name: string;
  category: 'BILLING' | 'AI' | 'NOTIFICATIONS' | 'GOVERNMENT' | 'IDENTITY' | 'STORAGE' | 'INFRASTRUCTURE';
  state: AdapterStatusState;
  mode: string;
  requiredEnv: string[];
  missingEnv: string[];
  notes: string;
}

function isSet(key: string): boolean {
  const value = process.env[key]?.trim();
  return !!value && !value.includes('CHANGE_ME') && !value.startsWith('MY_');
}

function missing(keys: string[]): string[] {
  return keys.filter((k) => !isSet(k));
}

export function dapodikConfig(): { url: string; token: string } | null {
  const url = process.env.EDUMORA_DAPODIK_API_URL?.trim();
  const token = process.env.EDUMORA_DAPODIK_TOKEN?.trim();
  if (!url || !token || token.length < 16) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return null;
    // Block loopback and RFC1918 private addresses to prevent SSRF
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    return { url, token };
  } catch {
    return null;
  }
}

export async function syncDapodikSchool(
  payload: {
    tenantId: string;
    schoolId: string;
    npsn: string;
    studentCount: number;
    teacherCount: number;
  },
  send = fetch
): Promise<{ ok: boolean; syncedRecords: number; referenceId: string }> {
  const cfg = dapodikConfig();
  if (!cfg) throw new Error('DAPODIK_NOT_CONFIGURED');
  const referenceId = `dap_${crypto.randomUUID()}`;
  const response = await send(cfg.url, {
    method: 'POST',
    redirect: 'error',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': referenceId,
    },
    body: JSON.stringify({
      npsn: payload.npsn,
      studentCount: payload.studentCount,
      teacherCount: payload.teacherCount,
      referenceId,
    }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('DAPODIK_SYNC_REJECTED');
  return {
    ok: true,
    syncedRecords: payload.studentCount + payload.teacherCount,
    referenceId,
  };
}

export function getIntegrationsStatus(): {
  demoMode: boolean;
  storageMode: string;
  dedicatedTenant: boolean;
  adapters: IntegrationAdapterStatus[];
} {
  const isDemo = demoMode();
  const midtransKey = isSet('MIDTRANS_SERVER_KEY');
  const midtransEnv = process.env.MIDTRANS_ENV === 'production' ? 'production' : 'sandbox';
  const aiModel = isSet('EDUMORA_AI_MODEL');
  const geminiKey = isSet('GEMINI_API_KEY');
  const vectorOn = vectorConfigured();
  const dapodik = dapodikConfig();
  const wa = notificationConfig('WHATSAPP');
  const emailDelivery = notificationConfig('EMAIL');
  const push = notificationConfig('PUSH');
  const identityMail = emailConfigured();
  const sso = ssoConfig();
  const browserSso = browserSsoConfig();
  const s3Ready = isSet('EDUMORA_S3_BUCKET') && isSet('CLAMAV_HOST');
  const dbReady = isSet('DATABASE_URL') && process.env.EDUMORA_STORAGE_MODE === 'relational';
  const redisReady = isSet('REDIS_URL');
  const domainReady = process.env.EDUMORA_CUSTOM_DOMAIN_ROUTING === 'true' && isSet('EDUMORA_PLATFORM_HOST');
  const backupReady =
    /^[a-f0-9]{64}$/i.test(process.env.EDUMORA_BACKUP_KEY || '') && isSet('EDUMORA_BACKUP_S3_BUCKET');

  const adapters: IntegrationAdapterStatus[] = [
    {
      id: 'midtrans_saas',
      name: 'Midtrans SaaS Billing & Settlement',
      category: 'BILLING',
      state: midtransKey
        ? midtransEnv === 'sandbox'
          ? 'CONFIGURED_SANDBOX'
          : 'CONFIGURED_UNVERIFIED'
        : isDemo
          ? 'DEMO_ONLY'
          : 'NOT_CONFIGURED',
      mode: midtransKey ? midtransEnv.toUpperCase() : isDemo ? 'DEMO_BLOCKED_LIVE' : 'DISABLED',
      requiredEnv: ['MIDTRANS_ENV', 'MIDTRANS_SERVER_KEY'],
      missingEnv: missing(['MIDTRANS_SERVER_KEY']),
      notes: midtransKey
        ? `Mode ${midtransEnv} aktif di server; verifikasi webhook & rekonsiliasi sandbox diperlukan sebelum produksi.`
        : 'Server key Midtrans belum dikonfigurasi. Checkout & pembayaran nyata tetap fail-closed.',
    },
    {
      id: 'school_payment_gateway',
      name: 'Payment Gateway Sekolah (SPP, Dompet, Kantin)',
      category: 'BILLING',
      state: isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: isDemo ? 'SYNTHETIC_DEMO_ONLY' : 'BLOCKED_UNTIL_PARTNER_CONTRACT',
      requiredEnv: ['MIDTRANS_ENV', 'MIDTRANS_SERVER_KEY'],
      missingEnv: missing(['MIDTRANS_SERVER_KEY']),
      notes: 'Transaksi uang nyata sekolah diblokir secara bawaan sampai kontrak mitra pembayaran teregulasi dan rekonsiliasi sandbox lulus.',
    },
    {
      id: 'gemini_ai',
      name: 'Gemini Pedagogical AI Engine',
      category: 'AI',
      state: geminiKey && aiModel ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: geminiKey && aiModel ? String(process.env.EDUMORA_AI_MODEL) : isDemo ? 'DEMO_TEMPLATE_FALLBACK' : 'DISABLED',
      requiredEnv: ['GEMINI_API_KEY', 'EDUMORA_AI_MODEL'],
      missingEnv: missing(['GEMINI_API_KEY', 'EDUMORA_AI_MODEL']),
      notes: geminiKey
        ? 'API key tersedia di server; jawaban AI menggunakan retrieval berbasis peran tanpa menyimpan prompt mentah.'
        : 'GEMINI_API_KEY belum tersedia; mode demo menampilkan template pedagogis berlabel DEMO_TEMPLATE.',
    },
    {
      id: 'pgvector_embeddings',
      name: 'pgvector Semantic Knowledge Base',
      category: 'AI',
      state: vectorOn ? 'CONFIGURED_UNVERIFIED' : 'NOT_CONFIGURED',
      mode: vectorOn ? String(process.env.EDUMORA_EMBEDDING_MODEL) : 'LEXICAL_FALLBACK',
      requiredEnv: ['EDUMORA_VECTOR_ENABLED', 'EDUMORA_EMBEDDING_MODEL', 'GEMINI_API_KEY'],
      missingEnv: [
        ...(process.env.EDUMORA_VECTOR_ENABLED === 'true' ? [] : ['EDUMORA_VECTOR_ENABLED']),
        ...missing(['EDUMORA_EMBEDDING_MODEL', 'GEMINI_API_KEY']),
      ],
      notes: vectorOn
        ? 'Indexing semantik 768-dimensi siap diuji terhadap ekstensi pgvector pada PostgreSQL staging.'
        : 'Retrieval leksikal aktif secara aman; aktifkan EDUMORA_VECTOR_ENABLED=true dan ekstensi pgvector untuk pencarian vektor.',
    },
    {
      id: 'dapodik_adapter',
      name: 'Dapodik Kemendikbud Sync Adapter',
      category: 'GOVERNMENT',
      state: dapodik ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: dapodik ? 'HTTPS_ADAPTER' : isDemo ? 'DEMO_SIMULATED' : 'DISABLED',
      requiredEnv: ['EDUMORA_DAPODIK_API_URL', 'EDUMORA_DAPODIK_TOKEN'],
      missingEnv: missing(['EDUMORA_DAPODIK_API_URL', 'EDUMORA_DAPODIK_TOKEN']),
      notes: dapodik
        ? 'Adapter HTTPS Dapodik terkonfigurasi dengan Idempotency-Key; uji koneksi terhadap endpoint resmi sekolah.'
        : 'Kredensial resmi Dapodik belum dikonfigurasi. Tidak ada sinkronisasi eksternal yang dijalankan pada produksi.',
    },
    {
      id: 'notification_gateways',
      name: 'WhatsApp, Email & Push Delivery Gateways',
      category: 'NOTIFICATIONS',
      state:
        wa || emailDelivery || push || identityMail
          ? 'CONFIGURED_UNVERIFIED'
          : isDemo
            ? 'DEMO_ONLY'
            : 'NOT_CONFIGURED',
      mode: [
        identityMail ? 'IDENTITY_EMAIL' : null,
        emailDelivery ? 'EMAIL' : null,
        wa ? 'WHATSAPP' : null,
        push ? 'PUSH' : null,
      ]
        .filter(Boolean)
        .join(', ') || (isDemo ? 'DEMO_OUTBOX' : 'DISABLED'),
      requiredEnv: [
        'EDUMORA_EMAIL_WEBHOOK_URL',
        'EDUMORA_EMAIL_WEBHOOK_SECRET',
        'EDUMORA_WHATSAPP_DELIVERY_URL',
        'EDUMORA_EMAIL_DELIVERY_URL',
        'EDUMORA_PUSH_DELIVERY_URL',
      ],
      missingEnv: missing([
        'EDUMORA_EMAIL_WEBHOOK_URL',
        'EDUMORA_WHATSAPP_DELIVERY_URL',
        'EDUMORA_EMAIL_DELIVERY_URL',
        'EDUMORA_PUSH_DELIVERY_URL',
      ]),
      notes: 'Menggunakan kontrak signed HTTPS gateway dengan Idempotency-Key dan retry worker terukur.',
    },
    {
      id: 'enterprise_sso',
      name: 'Enterprise SSO (OIDC PKCE + Pinned RSA)',
      category: 'IDENTITY',
      state: browserSso ? 'CONFIGURED_UNVERIFIED' : sso ? 'CONFIGURED_SANDBOX' : 'NOT_CONFIGURED',
      mode: browserSso ? 'BROWSER_OIDC_PKCE' : sso ? 'TOKEN_BRIDGE_ONLY' : 'DISABLED',
      requiredEnv: [
        'EDUMORA_SSO_ISSUER',
        'EDUMORA_SSO_CLIENT_ID',
        'EDUMORA_SSO_PUBLIC_KEY',
        'EDUMORA_SSO_AUTHORIZATION_URL',
        'EDUMORA_SSO_TOKEN_URL',
        'EDUMORA_SSO_REDIRECT_URI',
      ],
      missingEnv: missing([
        'EDUMORA_SSO_ISSUER',
        'EDUMORA_SSO_CLIENT_ID',
        'EDUMORA_SSO_PUBLIC_KEY',
        'EDUMORA_SSO_AUTHORIZATION_URL',
        'EDUMORA_SSO_TOKEN_URL',
        'EDUMORA_SSO_REDIRECT_URI',
      ]),
      notes: browserSso
        ? 'Alur OIDC Authorization Code + S256 PKCE aktif; rotasi JWKS otomatis masih menunggu tahap rilis.'
        : 'Belum dikonfigurasi; khusus tenant ENTERPRISE setelah kunci publik RSA IdP terverifikasi.',
    },
    {
      id: 'media_s3_clamav',
      name: 'Private Object Storage (S3) & ClamAV Scanner',
      category: 'STORAGE',
      state: s3Ready ? 'CONFIGURED_UNVERIFIED' : 'NOT_CONFIGURED',
      mode: s3Ready ? 'S3_AES256_CLAMAV' : 'FAIL_CLOSED',
      requiredEnv: ['EDUMORA_S3_BUCKET', 'CLAMAV_HOST'],
      missingEnv: missing(['EDUMORA_S3_BUCKET', 'CLAMAV_HOST']),
      notes: 'Unggahan dokumen memvalidasi magic-bytes, memindai ClamAV, dan memverifikasi SHA-256.',
    },
    {
      id: 'relational_infra',
      name: 'PostgreSQL 17 RLS, Redis & Multi-Instance',
      category: 'INFRASTRUCTURE',
      state: dbReady ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: dbReady
        ? redisReady
          ? 'POSTGRES_V8_RLS_REDIS'
          : 'POSTGRES_V8_RLS_LOCAL_LIMITER'
        : isDemo
          ? 'ISOLATED_SYNTHETIC_DEMO'
          : 'DISABLED',
      requiredEnv: ['DATABASE_URL', 'EDUMORA_STORAGE_MODE', 'REDIS_URL'],
      missingEnv: [
        ...missing(['DATABASE_URL', 'REDIS_URL']),
        ...(process.env.EDUMORA_STORAGE_MODE === 'relational' ? [] : ['EDUMORA_STORAGE_MODE=relational']),
      ],
      notes: dbReady
        ? 'Schema v8 (94 tabel) dengan RLS non-owner dan advisory lock per-tenant.'
        : 'Preview menggunakan store sintetis terisolasi; wajib PostgreSQL 17 relasional dan Redis untuk staging/produksi.',
    },
    {
      id: 'domains_backup',
      name: 'Custom Domain Routing & Encrypted DR Backup',
      category: 'INFRASTRUCTURE',
      state: domainReady || backupReady ? 'CONFIGURED_UNVERIFIED' : 'NOT_CONFIGURED',
      mode: [domainReady ? 'HOST_ROUTING' : null, backupReady ? 'AES256_S3_BACKUP' : null].filter(Boolean).join(', ') || 'DNS_CLAIM_ONLY',
      requiredEnv: ['EDUMORA_PLATFORM_HOST', 'EDUMORA_BACKUP_KEY', 'EDUMORA_BACKUP_S3_BUCKET'],
      missingEnv: missing(['EDUMORA_PLATFORM_HOST', 'EDUMORA_BACKUP_KEY', 'EDUMORA_BACKUP_S3_BUCKET']),
      notes: 'Klaim DNS TXT tersedia di aplikasi; routing TLS dan latihan restore bucket S3 terenkripsi dilakukan di lingkungan staging.',
    },
  ];

  return {
    demoMode: isDemo,
    storageMode: isSet('DATABASE_URL') ? process.env.EDUMORA_STORAGE_MODE || 'transitional' : 'memory-demo',
    dedicatedTenant: !!dedicatedTenant(),
    adapters,
  };
}

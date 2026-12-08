import crypto from 'node:crypto';
import { createConnection } from 'node:net';
import { Pool } from 'pg';
import { createClient as createRedisClient } from 'redis';
import { S3Client, HeadBucketCommand } from '@aws-sdk/client-s3';
import { demoMode } from './scope.ts';
import { emailConfigured } from './identity.ts';
import { notificationConfig } from './notifications.ts';
import { vectorConfigured } from './vector.ts';
import { browserSsoConfig, ssoConfig } from './enterprise-sso.ts';
import { dedicatedTenant } from './storage/dedicated-cell.ts';
import { db } from './db.ts';
import {
  getEnvironment,
  isPostgresUrl,
  isRedisUrl,
  isSafePublicHttpsUrl,
  normalizeEnvValue,
  type EnvProfile,
  type EnvValidationIssue,
  type IntegrationCapabilities,
} from './env.ts';

export type AdapterStatusState =
  | 'CONFIGURED_SANDBOX'
  | 'CONFIGURED_UNVERIFIED'
  | 'DEMO_ONLY'
  | 'NOT_CONFIGURED';

export type IntegrationHealthStatus =
  | 'Connected'
  | 'Demo Mode'
  | 'Not Configured'
  | 'Degraded'
  | 'Error';

export interface IntegrationErrorEntry {
  at: string;
  code: string;
  message: string;
}

export interface IntegrationAdapterStatus {
  id: string;
  name: string;
  category: 'BILLING' | 'AI' | 'NOTIFICATIONS' | 'GOVERNMENT' | 'IDENTITY' | 'STORAGE' | 'INFRASTRUCTURE';
  status: IntegrationHealthStatus;
  adapterMode: string;
  state: AdapterStatusState;
  mode: string;
  requiredEnv: string[];
  optionalEnv: string[];
  missingEnv: string[];
  notes: string;
  configGuide: string[];
  lastConnectedAt: string | null;
  lastSyncAt: string | null;
  lastCheckedAt: string | null;
  lastLatencyMs: number | null;
  errorHistory: IntegrationErrorEntry[];
}

export interface IntegrationRuntimeState {
  statusOverride?: IntegrationHealthStatus;
  lastConnectedAt: string | null;
  lastSyncAt: string | null;
  lastCheckedAt: string | null;
  lastLatencyMs: number | null;
  errorHistory: IntegrationErrorEntry[];
}

const runtimeTelemetry = new Map<string, IntegrationRuntimeState>();

function getTelemetry(id: string): IntegrationRuntimeState {
  let entry = runtimeTelemetry.get(id);
  if (!entry) {
    entry = {
      lastConnectedAt: null,
      lastSyncAt: null,
      lastCheckedAt: null,
      lastLatencyMs: null,
      errorHistory: [],
    };
    runtimeTelemetry.set(id, entry);
  }
  return entry;
}

function sanitizeErrorMessage(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : typeof err === 'string' ? err : fallback;
  // Strip credentials, URLs with userinfo, bearer tokens, or long hex keys
  return raw
    .replace(/[a-z]+:\/\/[^@\s]+@/gi, '[redacted-url]@')
    .replace(/Bearer\s+[A-Za-z0-9._~+/=-]+/gi, 'Bearer [redacted]')
    .replace(/[a-f0-9]{32,}/gi, '[redacted-key]')
    .slice(0, 180);
}

function recordIntegrationResult(
  id: string,
  outcome: {
    status: IntegrationHealthStatus;
    latencyMs: number;
    errorCode?: string;
    errorMessage?: string;
    synced?: boolean;
  }
) {
  const entry = getTelemetry(id);
  const nowIso = new Date().toISOString();
  entry.lastCheckedAt = nowIso;
  entry.lastLatencyMs = outcome.latencyMs;
  entry.statusOverride = outcome.status;
  if (outcome.status === 'Connected' || outcome.status === 'Demo Mode') {
    entry.lastConnectedAt = nowIso;
    if (outcome.synced) entry.lastSyncAt = nowIso;
  }
  if (outcome.errorMessage) {
    entry.errorHistory.unshift({
      at: nowIso,
      code: outcome.errorCode || 'CHECK_FAILED',
      message: sanitizeErrorMessage(outcome.errorMessage, 'Koneksi gagal diverifikasi.'),
    });
    if (entry.errorHistory.length > 10) entry.errorHistory.length = 10;
  }
}

export function markIntegrationSynced(id: string) {
  const entry = getTelemetry(id);
  const nowIso = new Date().toISOString();
  entry.lastSyncAt = nowIso;
  entry.lastConnectedAt = nowIso;
}

function isSet(key: string): boolean {
  return normalizeEnvValue(process.env[key]) !== undefined;
}

function missing(keys: string[]): string[] {
  return keys.filter(k => !isSet(k));
}

export function dapodikConfig(): { url: string; token: string } | null {
  const url = normalizeEnvValue(process.env.EDUMORA_DAPODIK_API_URL);
  const token = normalizeEnvValue(process.env.EDUMORA_DAPODIK_TOKEN);
  if (!url || !token || token.length < 16) return null;
  if (!isSafePublicHttpsUrl(url)) return null;
  return { url, token };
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
  markIntegrationSynced('dapodik');
  return {
    ok: true,
    syncedRecords: payload.studentCount + payload.teacherCount,
    referenceId,
  };
}

function resolveHealthStatus(
  id: string,
  baseStatus: IntegrationHealthStatus
): IntegrationHealthStatus {
  const t = runtimeTelemetry.get(id);
  if (!t?.statusOverride) return baseStatus;
  // If configuration was removed later, honor current unconfigured state
  if (baseStatus === 'Not Configured' || baseStatus === 'Demo Mode') return baseStatus;
  return t.statusOverride;
}

export function getIntegrationsStatus(scope?: { tenantId?: string; role?: string }): {
  profile: EnvProfile;
  demoMode: boolean;
  storageMode: string;
  dedicatedTenant: boolean;
  capabilities: IntegrationCapabilities;
  validation: { ok: boolean; errors: EnvValidationIssue[]; warnings: EnvValidationIssue[] };
  adapters: IntegrationAdapterStatus[];
  auditLogs: Array<{
    id: string;
    action: string;
    resourceId: string;
    userName: string;
    details: unknown;
    createdAt: string;
  }>;
} {
  const env = getEnvironment();
  const isDemo = demoMode();
  const cfg = env.config;
  const isPlatformAdmin = !scope?.role || scope.role === 'PLATFORM_SUPER_ADMIN';

  const dbConfigured = isPostgresUrl(cfg.DATABASE_URL);
  const dbRelational = cfg.EDUMORA_STORAGE_MODE === 'relational';
  const redisConfigured = isRedisUrl(cfg.REDIS_URL);
  const midtransKey = !!cfg.MIDTRANS_SERVER_KEY;
  const midtransEnv = cfg.MIDTRANS_ENV === 'production' ? 'production' : 'sandbox';
  const s3Configured = !!cfg.EDUMORA_S3_BUCKET;
  const clamConfigured = !!cfg.CLAMAV_HOST;
  const ssoCore = ssoConfig();
  const ssoBrowser = browserSsoConfig();
  const dapodik = dapodikConfig();
  const geminiKey = !!cfg.GEMINI_API_KEY;
  const aiModel = cfg.EDUMORA_AI_MODEL || (isDemo ? 'gemini-4-hydrogen' : '');
  const vectorOn = vectorConfigured();
  const identityMail = emailConfigured();
  const emailDelivery = notificationConfig('EMAIL');
  const waDelivery = notificationConfig('WHATSAPP');
  const pushDelivery = notificationConfig('PUSH');
  const backupKeyValid = /^[a-f0-9]{64}$/i.test(cfg.EDUMORA_BACKUP_KEY || '');
  const backupReady = backupKeyValid && (!!cfg.EDUMORA_BACKUP_S3_BUCKET || !!cfg.EDUMORA_BACKUP_DIRECTORY);
  const monitoringReady = (cfg.EDUMORA_METRICS_TOKEN?.length || 0) >= 32;

  const lastDapodikSync =
    db.integrationConnectors.find(c => c.provider === 'KEMDIKBUD_DAPODIK' && (isPlatformAdmin || !scope?.tenantId || c.tenantId === scope.tenantId))?.lastSyncAt || null;

  const mk = (
    id: string,
    base: Omit<
      IntegrationAdapterStatus,
      'id' | 'lastConnectedAt' | 'lastSyncAt' | 'lastCheckedAt' | 'lastLatencyMs' | 'errorHistory'
    >,
    fallbackSyncAt: string | null = null
  ): IntegrationAdapterStatus => {
    const t = getTelemetry(id);
    return {
      id,
      ...base,
      status: resolveHealthStatus(id, base.status),
      lastConnectedAt: t.lastConnectedAt,
      lastSyncAt: t.lastSyncAt || fallbackSyncAt,
      lastCheckedAt: t.lastCheckedAt,
      lastLatencyMs: t.lastLatencyMs,
      errorHistory: [...t.errorHistory],
    };
  };

  const adapters: IntegrationAdapterStatus[] = [
    mk('postgresql', {
      name: 'PostgreSQL',
      category: 'INFRASTRUCTURE',
      status: dbConfigured ? (dbRelational ? 'Connected' : 'Degraded') : isDemo ? 'Demo Mode' : 'Not Configured',
      adapterMode: env.capabilities.database,
      state: dbConfigured ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: dbConfigured
        ? dbRelational
          ? 'POSTGRES_V8_RLS'
          : 'TRANSITIONAL_JSONB'
        : isDemo
          ? 'IN_MEMORY_DEMO'
          : 'DISABLED',
      requiredEnv: ['DATABASE_URL', 'EDUMORA_STORAGE_MODE'],
      optionalEnv: ['EDUMORA_RUNTIME_DB_ROLE', 'EDUMORA_SCHEMA_MANAGED', 'EDUMORA_DEDICATED_TENANT_ID'],
      missingEnv: [
        ...missing(['DATABASE_URL']),
        ...(dbRelational ? [] : ['EDUMORA_STORAGE_MODE=relational']),
      ],
      notes: dbConfigured
        ? 'Schema v8 (94 tabel) dengan Row-Level Security non-owner dan advisory lock per-tenant.'
        : 'Preview menggunakan penyimpanan sintetis in-memory. Production wajib PostgreSQL 17 relasional tanpa fallback.',
      configGuide: [
        'Siapkan instance PostgreSQL 17 (lihat compose.staging.yml atau PostgreSQL managed).',
        'Setel DATABASE_URL dan EDUMORA_STORAGE_MODE=relational.',
        'Jalankan scripts/migrate.ts untuk menerapkan 94 tabel Schema v8 dan kebijakan RLS.',
      ],
    }),
    mk('redis', {
      name: 'Redis',
      category: 'INFRASTRUCTURE',
      status: redisConfigured ? 'Connected' : isDemo ? 'Demo Mode' : 'Not Configured',
      adapterMode: env.capabilities.cache,
      state: redisConfigured ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: redisConfigured ? 'REDIS_DISTRIBUTED' : isDemo ? 'IN_MEMORY_LOCAL' : 'LOCAL_FALLBACK',
      requiredEnv: ['REDIS_URL'],
      optionalEnv: [],
      missingEnv: missing(['REDIS_URL']),
      notes: redisConfigured
        ? 'Rate limiter terdistribusi dan koordinasi lintas-instance aktif melalui Redis.'
        : 'Menggunakan rate limiter memori lokal per-instance. Aktifkan REDIS_URL untuk deployment multi-instance.',
      configGuide: [
        'Jalankan Redis 7+ dan setel REDIS_URL (redis:// atau rediss://).',
        'Gunakan tombol Test Connection untuk memverifikasi respons PING Redis.',
      ],
    }),
    mk('midtrans', {
      name: 'Midtrans',
      category: 'BILLING',
      status: midtransKey ? 'Connected' : isDemo ? 'Demo Mode' : 'Not Configured',
      adapterMode: env.capabilities.payment,
      state: midtransKey
        ? midtransEnv === 'sandbox'
          ? 'CONFIGURED_SANDBOX'
          : 'CONFIGURED_UNVERIFIED'
        : isDemo
          ? 'DEMO_ONLY'
          : 'NOT_CONFIGURED',
      mode: midtransKey ? `MIDTRANS_${midtransEnv.toUpperCase()}` : isDemo ? 'MOCK_DEMO' : 'DISABLED',
      requiredEnv: ['MIDTRANS_ENV', 'MIDTRANS_SERVER_KEY'],
      optionalEnv: ['EDUMORA_ADDON_AI_REQUESTS_IDR', 'EDUMORA_ADDON_STUDENTS_IDR'],
      missingEnv: missing(['MIDTRANS_SERVER_KEY']),
      notes: midtransKey
        ? `Adapter Midtrans (${midtransEnv}) terkonfigurasi dengan verifikasi signature SHA-512 webhook dan rekonsiliasi status.`
        : 'Transaksi pembayaran nyata dinonaktifkan (fail-closed 503 di staging/production).',
      configGuide: [
        'Gunakan MIDTRANS_ENV=sandbox untuk staging atau production setelah sertifikasi.',
        'Masukkan MIDTRANS_SERVER_KEY di secret manager server (jangan di frontend).',
        'Arahkan webhook Midtrans ke POST /api/v1/saas/webhooks/midtrans.',
      ],
    }),
    mk('s3', {
      name: 'S3 Object Storage',
      category: 'STORAGE',
      status: s3Configured ? 'Connected' : isDemo ? 'Demo Mode' : 'Not Configured',
      adapterMode: env.capabilities.storage,
      state: s3Configured ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: s3Configured ? 'S3_AES256' : isDemo ? 'DEMO_STORAGE' : 'FAIL_CLOSED',
      requiredEnv: ['EDUMORA_S3_BUCKET', 'EDUMORA_S3_REGION'],
      optionalEnv: ['EDUMORA_S3_ENDPOINT', 'EDUMORA_MEDIA_RETENTION_DAYS'],
      missingEnv: missing(['EDUMORA_S3_BUCKET']),
      notes: s3Configured
        ? 'Penyimpanan dokumen privat terisolasi per-tenant dengan enkripsi AES-256 dan verifikasi integritas SHA-256.'
        : isDemo
          ? 'Preview memakai Demo Storage sementara di memori (tidak persisten); staging/production wajib S3 privat.'
          : 'Unggahan dokumen fail-closed (503) sampai bucket S3 dan ClamAV dikonfigurasi.',
      configGuide: [
        'Buat bucket privat S3/R2/MinIO dan setel EDUMORA_S3_BUCKET serta EDUMORA_S3_REGION.',
        'Setel EDUMORA_S3_ENDPOINT jika menggunakan S3-compatible selain AWS.',
        'Pasangkan dengan CLAMAV_HOST agar seluruh unggahan dipindai sebelum disimpan.',
      ],
    }),
    mk('clamav', {
      name: 'ClamAV',
      category: 'STORAGE',
      status: clamConfigured ? 'Connected' : isDemo ? 'Demo Mode' : 'Not Configured',
      adapterMode: env.capabilities.antivirus,
      state: clamConfigured ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: clamConfigured ? 'CLAMD_INSTREAM' : isDemo ? 'DEMO_SIMULATED' : 'FAIL_CLOSED',
      requiredEnv: ['CLAMAV_HOST'],
      optionalEnv: ['CLAMAV_PORT'],
      missingEnv: missing(['CLAMAV_HOST']),
      notes: clamConfigured
        ? 'Pemindaian antivirus streaming zINSTREAM aktif pada setiap unggahan media.'
        : isDemo
          ? 'Preview menjalankan pemeriksaan magic-byte & tanda tangan EICAR simulasi khusus demo.'
          : 'Unggahan media ditolak otomatis (fail-closed) di luar demo tanpa ClamAV.',
      configGuide: [
        'Jalankan container clamd (lihat compose.staging.yml) di jaringan internal.',
        'Setel CLAMAV_HOST dan CLAMAV_PORT (default 3310).',
      ],
    }),
    mk('sso', {
      name: 'SSO / OIDC',
      category: 'IDENTITY',
      status: ssoBrowser ? 'Connected' : ssoCore ? 'Degraded' : isDemo ? 'Demo Mode' : 'Not Configured',
      adapterMode: env.capabilities.authentication,
      state: ssoBrowser ? 'CONFIGURED_UNVERIFIED' : ssoCore ? 'CONFIGURED_SANDBOX' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: ssoBrowser ? 'OIDC_PKCE_RS256' : ssoCore ? 'TOKEN_BRIDGE_ONLY' : isDemo ? 'DEMO_AUTH' : 'LOCAL_AUTH',
      requiredEnv: [
        'EDUMORA_SSO_ISSUER',
        'EDUMORA_SSO_CLIENT_ID',
        'EDUMORA_SSO_PUBLIC_KEY',
        'EDUMORA_SSO_AUTHORIZATION_URL',
        'EDUMORA_SSO_TOKEN_URL',
        'EDUMORA_SSO_REDIRECT_URI',
      ],
      optionalEnv: ['EDUMORA_SSO_CLIENT_SECRET'],
      missingEnv: missing([
        'EDUMORA_SSO_ISSUER',
        'EDUMORA_SSO_CLIENT_ID',
        'EDUMORA_SSO_PUBLIC_KEY',
        'EDUMORA_SSO_AUTHORIZATION_URL',
        'EDUMORA_SSO_TOKEN_URL',
        'EDUMORA_SSO_REDIRECT_URI',
      ]),
      notes: ssoBrowser
        ? 'Alur OIDC Authorization Code + PKCE (S256) dengan verifikasi RS256 pinned RSA key aktif.'
        : 'Tersedia untuk tenant ENTERPRISE setelah issuer, client ID, endpoint HTTPS, dan kunci publik RSA IdP dikonfigurasi.',
      configGuide: [
        'Daftarkan redirect URI HTTPS Edumora di IdP (Google Workspace, Entra ID, Okta, atau Keycloak).',
        'Setel EDUMORA_SSO_ISSUER, CLIENT_ID, PUBLIC_KEY (PEM), AUTHORIZATION_URL, TOKEN_URL, dan REDIRECT_URI.',
      ],
    }),
    mk(
      'dapodik',
      nameConfig({
        name: 'Dapodik Kemendikbud',
        category: 'GOVERNMENT',
        status: dapodik ? 'Connected' : isDemo ? 'Demo Mode' : 'Not Configured',
        adapterMode: env.capabilities.dapodik,
        state: dapodik ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
        mode: dapodik ? 'OFFICIAL_HTTPS_API' : isDemo ? 'MOCK_DEMO' : 'DISABLED',
        requiredEnv: ['EDUMORA_DAPODIK_API_URL', 'EDUMORA_DAPODIK_TOKEN'],
        optionalEnv: [],
        missingEnv: missing(['EDUMORA_DAPODIK_API_URL', 'EDUMORA_DAPODIK_TOKEN']),
        notes: dapodik
          ? 'Adapter resmi Dapodik HTTPS aktif dengan proteksi SSRF dan Idempotency-Key.'
          : isDemo
            ? 'Preview menggunakan adapter simulasi berlabel DEMO_SIMULATED berbasis jumlah catatan sintetis.'
            : 'Sinkronisasi Dapodik diblokir (503) di luar demo sampai kredensial resmi dipasang.',
        configGuide: [
          'Dapatkan endpoint HTTPS resmi dan bearer token sinkronisasi Dapodik (min. 16 karakter).',
          'Setel EDUMORA_DAPODIK_API_URL (HTTPS publik) dan EDUMORA_DAPODIK_TOKEN.',
        ],
      }),
      lastDapodikSync
    ),
    mk('gemini_ai', {
      name: 'Gemini AI',
      category: 'AI',
      status: geminiKey && aiModel ? 'Connected' : isDemo ? 'Demo Mode' : 'Not Configured',
      adapterMode: env.capabilities.ai,
      state: geminiKey && aiModel ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: geminiKey && aiModel ? aiModel : isDemo ? 'SIMULATED_DEMO' : 'DISABLED',
      requiredEnv: ['GEMINI_API_KEY', 'EDUMORA_AI_MODEL'],
      optionalEnv: ['EDUMORA_AI_INPUT_USD_PER_MILLION', 'EDUMORA_AI_OUTPUT_USD_PER_MILLION'],
      missingEnv: isDemo ? missing(['GEMINI_API_KEY']) : missing(['GEMINI_API_KEY', 'EDUMORA_AI_MODEL']),
      notes: geminiKey
        ? `Gemini API aktif di server (model: ${aiModel}) dengan pengaman batas kuota dan retrieval berbasis peran.`
        : 'GEMINI_API_KEY belum tersedia; mode preview memakai template pedagogis berlabel DEMO_TEMPLATE.',
      configGuide: [
        'Di AI Studio Preview, GEMINI_API_KEY dapat langsung diinjeksi melalui panel Secrets.',
        'Untuk staging/production, setel GEMINI_API_KEY dan EDUMORA_AI_MODEL secara eksplisit.',
      ],
    }),
    mk('pgvector', {
      name: 'pgvector',
      category: 'AI',
      status: vectorOn ? (dbConfigured ? 'Connected' : 'Degraded') : isDemo ? 'Demo Mode' : 'Not Configured',
      adapterMode: env.capabilities.pgvector,
      state: vectorOn ? 'CONFIGURED_UNVERIFIED' : 'NOT_CONFIGURED',
      mode: vectorOn ? String(cfg.EDUMORA_EMBEDDING_MODEL) : 'LEXICAL_FALLBACK',
      requiredEnv: ['EDUMORA_VECTOR_ENABLED', 'EDUMORA_EMBEDDING_MODEL', 'GEMINI_API_KEY'],
      optionalEnv: [],
      missingEnv: [
        ...(cfg.EDUMORA_VECTOR_ENABLED === true ? [] : ['EDUMORA_VECTOR_ENABLED=true']),
        ...missing(['EDUMORA_EMBEDDING_MODEL', 'GEMINI_API_KEY']),
      ],
      notes: vectorOn
        ? 'Indexing semantik 768-dimensi aktif dengan fallback leksikal aman apabila query gagal.'
        : 'Pencarian basis pengetahuan menggunakan retrieval leksikal berbasis peran secara aman.',
      configGuide: [
        'Aktifkan ekstensi PostgreSQL pgvector (CREATE EXTENSION vector;).',
        'Setel EDUMORA_VECTOR_ENABLED=true, EDUMORA_EMBEDDING_MODEL, dan GEMINI_API_KEY.',
      ],
    }),
    mk('email', {
      name: 'Email',
      category: 'NOTIFICATIONS',
      status: identityMail || emailDelivery ? 'Connected' : isDemo ? 'Demo Mode' : 'Not Configured',
      adapterMode: identityMail || emailDelivery ? 'PROVIDER_GATEWAY' : isDemo ? 'MOCK_DEMO' : 'DISABLED',
      state: identityMail || emailDelivery ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode:
        [identityMail ? 'IDENTITY_WEBHOOK' : null, emailDelivery ? 'BROADCAST_GATEWAY' : null]
          .filter(Boolean)
          .join(' + ') || (isDemo ? 'DEMO_OUTBOX' : 'DISABLED'),
      requiredEnv: ['EDUMORA_EMAIL_WEBHOOK_URL', 'EDUMORA_EMAIL_WEBHOOK_SECRET'],
      optionalEnv: ['EDUMORA_EMAIL_DELIVERY_URL', 'EDUMORA_EMAIL_DELIVERY_SECRET'],
      missingEnv: missing(['EDUMORA_EMAIL_WEBHOOK_URL', 'EDUMORA_EMAIL_WEBHOOK_SECRET']),
      notes: 'Pengiriman email verifikasi, undangan, reset sandi, dan pengumuman memakai signed HTTPS webhook dengan retry worker.',
      configGuide: [
        'Konfigurasikan gateway email HTTPS (Postmark/SES/Resend bridge) pada EDUMORA_EMAIL_WEBHOOK_URL dan SECRET.',
        'Untuk broadcast sekolah, tambahkan EDUMORA_EMAIL_DELIVERY_URL dan EDUMORA_EMAIL_DELIVERY_SECRET.',
      ],
    }),
    mk('whatsapp', {
      name: 'WhatsApp',
      category: 'NOTIFICATIONS',
      status: waDelivery ? 'Connected' : isDemo ? 'Demo Mode' : 'Not Configured',
      adapterMode: waDelivery ? 'PROVIDER_GATEWAY' : isDemo ? 'MOCK_DEMO' : 'DISABLED',
      state: waDelivery ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: waDelivery ? 'SIGNED_WHATSAPP_GATEWAY' : isDemo ? 'DEMO_OUTBOX' : 'DISABLED',
      requiredEnv: ['EDUMORA_WHATSAPP_DELIVERY_URL', 'EDUMORA_WHATSAPP_DELIVERY_SECRET'],
      optionalEnv: [],
      missingEnv: missing(['EDUMORA_WHATSAPP_DELIVERY_URL', 'EDUMORA_WHATSAPP_DELIVERY_SECRET']),
      notes: 'Mengirim notifikasi WhatsApp resmi dengan HMAC signature dan Idempotency-Key ke penerima yang terverifikasi.',
      configGuide: [
        'Hubungkan WhatsApp Business API gateway melalui HTTPS.',
        'Setel EDUMORA_WHATSAPP_DELIVERY_URL dan EDUMORA_WHATSAPP_DELIVERY_SECRET (min. 16 karakter).',
      ],
    }),
    mk('push', {
      name: 'Push Notification',
      category: 'NOTIFICATIONS',
      status: pushDelivery ? 'Connected' : isDemo ? 'Demo Mode' : 'Not Configured',
      adapterMode: pushDelivery ? 'PROVIDER_GATEWAY' : isDemo ? 'MOCK_DEMO' : 'DISABLED',
      state: pushDelivery ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: pushDelivery ? 'SIGNED_PUSH_GATEWAY' : isDemo ? 'DEMO_OUTBOX' : 'DISABLED',
      requiredEnv: ['EDUMORA_PUSH_DELIVERY_URL', 'EDUMORA_PUSH_DELIVERY_SECRET'],
      optionalEnv: [],
      missingEnv: missing(['EDUMORA_PUSH_DELIVERY_URL', 'EDUMORA_PUSH_DELIVERY_SECRET']),
      notes: 'Push notification untuk PWA/mobile melalui signed HTTPS gateway.',
      configGuide: [
        'Siapkan layanan FCM/Web Push gateway dan setel EDUMORA_PUSH_DELIVERY_URL serta SECRET.',
      ],
    }),
    mk('backup', {
      name: 'Backup & Disaster Recovery',
      category: 'INFRASTRUCTURE',
      status: backupReady ? 'Connected' : isDemo ? 'Demo Mode' : 'Not Configured',
      adapterMode: env.capabilities.backup,
      state: backupReady ? 'CONFIGURED_UNVERIFIED' : 'NOT_CONFIGURED',
      mode: env.capabilities.backup,
      requiredEnv: ['EDUMORA_BACKUP_KEY', 'EDUMORA_BACKUP_S3_BUCKET'],
      optionalEnv: ['EDUMORA_BACKUP_DIRECTORY', 'EDUMORA_BACKUP_RETENTION_DAYS', 'EDUMORA_BACKUP_S3_REGION'],
      missingEnv: [
        ...(backupKeyValid ? [] : ['EDUMORA_BACKUP_KEY (64-hex)']),
        ...missing(['EDUMORA_BACKUP_S3_BUCKET']),
      ],
      notes: 'Skrip backup terenkripsi AES-256-GCM, retensi, dan unggah off-site S3 tersedia di direktori scripts/.',
      configGuide: [
        'Buat kunci enkripsi terpisah: openssl rand -hex 32 -> EDUMORA_BACKUP_KEY.',
        'Gunakan bucket privat khusus EDUMORA_BACKUP_S3_BUCKET (terpisah dari bucket media).',
        'Jadwalkan scripts/offsite-backup.ts dan uji restore secara berkala.',
      ],
    }),
    mk('monitoring', {
      name: 'Monitoring & Metrics',
      category: 'INFRASTRUCTURE',
      status: monitoringReady ? 'Connected' : isDemo ? 'Demo Mode' : 'Degraded',
      adapterMode: env.capabilities.monitoring,
      state: monitoringReady ? 'CONFIGURED_UNVERIFIED' : isDemo ? 'DEMO_ONLY' : 'NOT_CONFIGURED',
      mode: monitoringReady ? 'PROMETHEUS_BEARER' : 'HEALTH_ENDPOINT_ONLY',
      requiredEnv: ['EDUMORA_METRICS_TOKEN'],
      optionalEnv: ['EDUMORA_PLATFORM_HOST', 'EDUMORA_CUSTOM_DOMAIN_ROUTING'],
      missingEnv: monitoringReady ? [] : ['EDUMORA_METRICS_TOKEN (min 32 chars)'],
      notes: monitoringReady
        ? 'Endpoint /api/metrics Prometheus aktif dengan autentikasi Bearer token timing-safe dan label terbatas.'
        : 'Endpoint /api/health dan /api/ready aktif; setel EDUMORA_METRICS_TOKEN (>=32 karakter) untuk mengaktifkan Prometheus scrape.',
      configGuide: [
        'Buat bearer token acak minimal 32 karakter dan setel EDUMORA_METRICS_TOKEN.',
        'Arahkan Prometheus scraper ke GET /api/metrics dengan header Authorization: Bearer <token>.',
      ],
    }),
  ];

  const auditLogs = db.auditLogs
    .filter(a => (a.action.startsWith('INTEGRATION_') || a.resource === 'integration') && (isPlatformAdmin || !scope?.tenantId || a.tenantId === scope.tenantId))
    .slice(0, 25)
    .map(a => ({
      id: a.id,
      action: a.action,
      resourceId: a.resourceId || '',
      userName: a.userName,
      details: a.details,
      createdAt: a.createdAt,
    }));

  return {
    profile: env.profile,
    demoMode: isDemo,
    storageMode: dbConfigured ? cfg.EDUMORA_STORAGE_MODE || 'transitional' : 'memory-demo',
    dedicatedTenant: !!dedicatedTenant(),
    capabilities: env.capabilities,
    validation: {
      ok: env.ok,
      errors: isPlatformAdmin ? env.errors : [],
      warnings: isPlatformAdmin ? env.warnings : [],
    },
    adapters,
    auditLogs,
  };
}

function nameConfig<T>(v: T): T {
  return v;
}

async function pingClamAv(host: string, port: number): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const socket = createConnection({ host, port });
    let data = '';
    let finished = false;
    const finish = (err?: Error) => {
      if (finished) return;
      finished = true;
      socket.destroy();
      err ? reject(err) : resolve();
    };
    socket.setTimeout(3500);
    socket.on('timeout', () => finish(new Error('ClamAV timeout')));
    socket.on('error', e => finish(e));
    socket.on('connect', () => socket.write('zPING\0'));
    socket.on('data', chunk => {
      data += chunk.toString();
      if (data.includes('PONG')) finish();
      else if (data.length > 64) finish(new Error('Invalid ClamAV response'));
    });
    socket.on('end', () => {
      if (data.includes('PONG')) finish();
      else finish(new Error('ClamAV closed without PONG'));
    });
  });
}

export async function testIntegrationConnection(
  integrationId: string,
  actor: { tenantId: string; userId: string; userName: string }
): Promise<{
  id: string;
  status: IntegrationHealthStatus;
  latencyMs: number;
  message: string;
  checkedAt: string;
}> {
  const started = performance.now();
  const env = getEnvironment();
  const isDemo = demoMode();
  const cfg = env.config;
  let status: IntegrationHealthStatus = 'Not Configured';
  let message = 'Integrasi belum dikonfigurasi.';
  let errorCode: string | undefined;
  let errorMessage: string | undefined;

  try {
    switch (integrationId) {
      case 'postgresql': {
        if (!cfg.DATABASE_URL) {
          status = isDemo ? 'Demo Mode' : 'Not Configured';
          message = isDemo
            ? 'Mode Demo aktif menggunakan store sintetis in-memory.'
            : 'DATABASE_URL belum dikonfigurasi.';
        } else if (!isPostgresUrl(cfg.DATABASE_URL)) {
          status = 'Error';
          errorCode = 'INVALID_DATABASE_URL';
          errorMessage = 'Format DATABASE_URL tidak valid.';
          message = errorMessage;
        } else {
          const pool = new Pool({ connectionString: cfg.DATABASE_URL, max: 1, connectionTimeoutMillis: 3500 });
          try {
            const client = await pool.connect();
            try {
              await client.query('SELECT 1');
              status = cfg.EDUMORA_STORAGE_MODE === 'relational' ? 'Connected' : 'Degraded';
              message =
                status === 'Connected'
                  ? 'Koneksi PostgreSQL relasional berhasil (SELECT 1 OK).'
                  : 'PostgreSQL terhubung, namun mode penyimpanan belum relational.';
            } finally {
              client.release();
            }
          } finally {
            await pool.end().catch(() => {});
          }
        }
        break;
      }

      case 'redis': {
        if (!cfg.REDIS_URL) {
          status = isDemo ? 'Demo Mode' : 'Not Configured';
          message = isDemo
            ? 'Mode Demo menggunakan cache/rate-limiter lokal in-memory.'
            : 'REDIS_URL belum dikonfigurasi.';
        } else if (!isRedisUrl(cfg.REDIS_URL)) {
          status = 'Error';
          errorCode = 'INVALID_REDIS_URL';
          errorMessage = 'Format REDIS_URL tidak valid.';
          message = errorMessage;
        } else {
          const client = createRedisClient({
            url: cfg.REDIS_URL,
            socket: { connectTimeout: 3000, reconnectStrategy: false },
          });
          client.on('error', () => {});
          try {
            await client.connect();
            const pong = await client.ping();
            status = pong === 'PONG' ? 'Connected' : 'Degraded';
            message = 'Redis merespons PING -> PONG.';
          } finally {
            await client.disconnect().catch(() => {});
          }
        }
        break;
      }

      case 's3': {
        if (!cfg.EDUMORA_S3_BUCKET) {
          status = isDemo ? 'Demo Mode' : 'Not Configured';
          message = isDemo
            ? 'Mode Demo menggunakan Demo Storage terisolasi di memori.'
            : 'EDUMORA_S3_BUCKET belum dikonfigurasi.';
        } else {
          const s3 = new S3Client({
            region: cfg.EDUMORA_S3_REGION || 'us-east-1',
            endpoint: cfg.EDUMORA_S3_ENDPOINT || undefined,
            forcePathStyle: !!cfg.EDUMORA_S3_ENDPOINT,
            maxAttempts: 1,
          });
          try {
            await s3.send(new HeadBucketCommand({ Bucket: cfg.EDUMORA_S3_BUCKET }), {
              abortSignal: AbortSignal.timeout(4000),
            });
            status = 'Connected';
            message = 'Bucket S3 dapat diakses (HeadBucket OK).';
          } finally {
            s3.destroy();
          }
        }
        break;
      }

      case 'clamav': {
        if (!cfg.CLAMAV_HOST) {
          status = isDemo ? 'Demo Mode' : 'Not Configured';
          message = isDemo
            ? 'Mode Demo menggunakan pemeriksaan magic-byte & EICAR simulasi.'
            : 'CLAMAV_HOST belum dikonfigurasi.';
        } else {
          await pingClamAv(cfg.CLAMAV_HOST, cfg.CLAMAV_PORT || 3310);
          status = 'Connected';
          message = 'ClamAV daemon merespons zPING -> PONG.';
        }
        break;
      }

      case 'midtrans': {
        if (!cfg.MIDTRANS_SERVER_KEY) {
          status = isDemo ? 'Demo Mode' : 'Not Configured';
          message = isDemo
            ? 'Mode Demo aktif (tidak ada transaksi uang nyata).'
            : 'MIDTRANS_SERVER_KEY belum dikonfigurasi.';
        } else if (env.profile === 'staging' && cfg.MIDTRANS_ENV === 'production') {
          status = 'Error';
          errorCode = 'PROD_PAYMENT_IN_STAGING';
          errorMessage = 'Staging tidak boleh memakai MIDTRANS_ENV=production.';
          message = errorMessage;
        } else {
          status = 'Degraded';
          message = `Konfigurasi Midtrans (${cfg.MIDTRANS_ENV || 'sandbox'}) valid di server (uji transaksi dilakukan melalui alur invoice sandbox).`;
        }
        break;
      }

      case 'sso': {
        const browser = browserSsoConfig();
        const bridge = ssoConfig();
        if (!bridge) {
          status = isDemo ? 'Demo Mode' : 'Not Configured';
          message = isDemo
            ? 'Mode Demo memakai autentikasi lokal sintetis.'
            : 'Konfigurasi Enterprise SSO/OIDC belum dipasang.';
        } else if (!browser) {
          status = 'Degraded';
          message = 'OIDC token bridge aktif, namun endpoint browser Authorization Code + PKCE belum lengkap.';
        } else {
          status = 'Degraded';
          message = 'Konfigurasi OIDC PKCE + pinned RSA public key valid dan siap digunakan.';
        }
        break;
      }

      case 'dapodik': {
        const d = dapodikConfig();
        if (!d) {
          status = isDemo ? 'Demo Mode' : 'Not Configured';
          message = isDemo
            ? 'Mode Demo memakai adapter simulasi Dapodik (DEMO_SIMULATED).'
            : 'EDUMORA_DAPODIK_API_URL / TOKEN belum valid atau belum dikonfigurasi.';
        } else {
          status = 'Degraded';
          message = 'Konfigurasi adapter HTTPS resmi Dapodik lulus validasi URL & keamanan SSRF.';
        }
        break;
      }

      case 'gemini_ai': {
        if (!cfg.GEMINI_API_KEY) {
          status = isDemo ? 'Demo Mode' : 'Not Configured';
          message = isDemo
            ? 'Mode Demo memakai template pedagogis (DEMO_TEMPLATE) karena GEMINI_API_KEY belum tersedia.'
            : 'GEMINI_API_KEY belum dikonfigurasi.';
        } else if (!isDemo && !cfg.EDUMORA_AI_MODEL) {
          status = 'Degraded';
          message = 'GEMINI_API_KEY tersedia, tetapi EDUMORA_AI_MODEL belum ditetapkan untuk non-demo.';
        } else {
          status = 'Connected';
          message = `Gemini AI siap digunakan di server (model: ${cfg.EDUMORA_AI_MODEL || 'gemini-4-hydrogen'}).`;
        }
        break;
      }

      case 'pgvector': {
        if (!vectorConfigured()) {
          status = isDemo ? 'Demo Mode' : 'Not Configured';
          message = 'Menggunakan retrieval leksikal fallback; pgvector belum diaktifkan.';
        } else if (!cfg.DATABASE_URL) {
          status = 'Degraded';
          message = 'EDUMORA_VECTOR_ENABLED=true, namun DATABASE_URL PostgreSQL belum dikonfigurasi.';
        } else {
          const pool = new Pool({ connectionString: cfg.DATABASE_URL, max: 1, connectionTimeoutMillis: 3500 });
          try {
            const c = await pool.connect();
            try {
              const ext = await c.query("SELECT extname FROM pg_extension WHERE extname = 'vector'");
              status = ext.rowCount ? 'Connected' : 'Degraded';
              message = ext.rowCount
                ? 'Ekstensi pgvector terpasang dan siap untuk pencarian semantik.'
                : 'PostgreSQL terhubung, namun ekstensi pgvector belum diaktifkan pada database.';
            } finally {
              c.release();
            }
          } finally {
            await pool.end().catch(() => {});
          }
        }
        break;
      }

      case 'email':
      case 'whatsapp':
      case 'push': {
        const ok =
          integrationId === 'email'
            ? emailConfigured() || !!notificationConfig('EMAIL')
            : integrationId === 'whatsapp'
              ? !!notificationConfig('WHATSAPP')
              : !!notificationConfig('PUSH');
        status = ok ? 'Degraded' : isDemo ? 'Demo Mode' : 'Not Configured';
        message = ok
          ? `Gateway ${integrationId} HTTPS terkonfigurasi; pengiriman nyata belum diverifikasi.`
          : isDemo
            ? `Mode Demo memakai outbox simulasi untuk kanal ${integrationId}.`
            : `Gateway ${integrationId} belum dikonfigurasi.`;
        break;
      }

      case 'backup': {
        const keyOk = /^[a-f0-9]{64}$/i.test(cfg.EDUMORA_BACKUP_KEY || '');
        const bucketOk = !!cfg.EDUMORA_BACKUP_S3_BUCKET;
        const dirOk = !!cfg.EDUMORA_BACKUP_DIRECTORY;
        if (!keyOk && !bucketOk && !dirOk) {
          status = isDemo ? 'Demo Mode' : 'Not Configured';
          message = isDemo
            ? 'Mode Demo tidak menjalankan backup off-site.'
            : 'EDUMORA_BACKUP_KEY dan target backup belum dikonfigurasi.';
        } else if (!keyOk) {
          status = 'Error';
          errorCode = 'INVALID_BACKUP_KEY';
          errorMessage = 'EDUMORA_BACKUP_KEY wajib berupa 64-hex.';
          message = errorMessage;
        } else if (bucketOk && cfg.EDUMORA_BACKUP_S3_BUCKET === cfg.EDUMORA_S3_BUCKET) {
          status = 'Error';
          errorCode = 'SHARED_BACKUP_BUCKET';
          errorMessage = 'Bucket backup tidak boleh sama dengan bucket media utama.';
          message = errorMessage;
        } else {
          status = 'Connected';
          message = bucketOk
            ? 'Konfigurasi backup terenkripsi AES-256 ke bucket S3 terisolasi valid.'
            : 'Konfigurasi backup terenkripsi AES-256 direktori lokal valid.';
        }
        break;
      }

      case 'monitoring': {
        const tokenLen = cfg.EDUMORA_METRICS_TOKEN?.length || 0;
        if (tokenLen >= 32) {
          status = 'Connected';
          message = 'Endpoint /api/health, /api/ready, dan /api/metrics (Bearer >=32 chars) aktif.';
        } else if (tokenLen > 0) {
          status = 'Error';
          errorCode = 'WEAK_METRICS_TOKEN';
          errorMessage = 'EDUMORA_METRICS_TOKEN kurang dari 32 karakter.';
          message = errorMessage;
        } else {
          status = isDemo ? 'Demo Mode' : 'Degraded';
          message = 'Endpoint /api/health aktif; EDUMORA_METRICS_TOKEN belum disetel untuk Prometheus.';
        }
        break;
      }

      default:
        throw new Error('UNKNOWN_INTEGRATION');
    }
  } catch (err) {
    if (err instanceof Error && err.message === 'UNKNOWN_INTEGRATION') throw err;
    status = 'Error';
    errorCode = 'CONNECTION_FAILED';
    errorMessage = sanitizeErrorMessage(err, 'Gagal menghubungi layanan eksternal.');
    message = errorMessage;
  }

  const latencyMs = Math.max(1, Math.round(performance.now() - started));
  recordIntegrationResult(integrationId, { status, latencyMs, errorCode, errorMessage });

  db.addAuditLog({
    tenantId: actor.tenantId,
    schoolId: null,
    userId: actor.userId,
    userName: actor.userName,
    action: 'INTEGRATION_TEST_CONNECTION',
    resource: 'integration',
    resourceId: integrationId,
    details: { status, latencyMs, profile: env.profile },
  });

  return {
    id: integrationId,
    status,
    latencyMs,
    message,
    checkedAt: new Date().toISOString(),
  };
}

export async function runAllIntegrationHealthChecks(actor: {
  tenantId: string;
  userId: string;
  userName: string;
}) {
  const ids = [
    'postgresql',
    'redis',
    'midtrans',
    's3',
    'clamav',
    'sso',
    'dapodik',
    'gemini_ai',
    'pgvector',
    'email',
    'whatsapp',
    'push',
    'backup',
    'monitoring',
  ];
  const results = await Promise.all(ids.map(id => testIntegrationConnection(id, actor)));
  db.addAuditLog({
    tenantId: actor.tenantId,
    schoolId: null,
    userId: actor.userId,
    userName: actor.userName,
    action: 'INTEGRATION_HEALTH_CHECK',
    resource: 'integration',
    resourceId: 'all',
    details: {
      total: results.length,
      connected: results.filter(r => r.status === 'Connected').length,
      demo: results.filter(r => r.status === 'Demo Mode').length,
      errors: results.filter(r => r.status === 'Error').length,
    },
  });
  return {
    checkedAt: new Date().toISOString(),
    results,
    snapshot: getIntegrationsStatus(),
  };
}

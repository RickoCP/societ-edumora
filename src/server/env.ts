import { z } from 'zod';

export type EnvProfile = 'preview' | 'staging' | 'production';

export interface IntegrationCapabilities {
  database: 'POSTGRESQL' | 'IN_MEMORY_DEMO';
  cache: 'REDIS' | 'IN_MEMORY_LOCAL';
  payment: 'MIDTRANS_PRODUCTION' | 'MIDTRANS_SANDBOX' | 'MOCK_DEMO' | 'DISABLED';
  storage: 'S3' | 'DEMO_STORAGE' | 'DISABLED';
  antivirus: 'CLAMAV' | 'DEMO_SIMULATED' | 'DISABLED';
  authentication: 'OIDC_SSO_PKCE' | 'OIDC_TOKEN_BRIDGE' | 'DEMO_AUTH' | 'LOCAL_AUTH';
  dapodik: 'OFFICIAL_API' | 'MOCK_DEMO' | 'DISABLED';
  ai: 'GEMINI_AI' | 'SIMULATED_DEMO' | 'DISABLED';
  pgvector: 'PGVECTOR' | 'LEXICAL_FALLBACK';
  notification: 'PROVIDER_GATEWAY' | 'MOCK_DEMO' | 'DISABLED';
  backup: 'ENCRYPTED_S3' | 'LOCAL_ENCRYPTED' | 'DISABLED';
  monitoring: 'PROMETHEUS_SECURED' | 'BASIC_HEALTH_ONLY';
}

export interface EnvValidationIssue {
  code: string;
  key: string;
  message: string;
  severity: 'error' | 'warning';
}

const PLACEHOLDER_PREFIXES = ['MY_', 'YOUR_', 'REPLACE_ME', 'DUMMY_', 'EXAMPLE_'];

export function normalizeEnvValue(raw: string | undefined): string | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const upper = trimmed.toUpperCase();
  if (
    upper.includes('CHANGE_ME') ||
    upper === 'UNDEFINED' ||
    upper === 'NULL' ||
    PLACEHOLDER_PREFIXES.some(p => upper.startsWith(p))
  ) {
    return undefined;
  }
  return trimmed;
}

const optStr = () => z.preprocess(v => normalizeEnvValue(typeof v === 'string' ? v : undefined), z.string().optional());
const optBool = () =>
  z.preprocess(
    v => {
      const n = normalizeEnvValue(typeof v === 'string' ? v : undefined);
      if (n === undefined) return undefined;
      if (n.toLowerCase() === 'true') return true;
      if (n.toLowerCase() === 'false') return false;
      return n;
    },
    z.boolean().optional()
  );
const optInt = (min: number, max: number) =>
  z.preprocess(
    v => {
      const n = normalizeEnvValue(typeof v === 'string' ? v : undefined);
      if (n === undefined) return undefined;
      const parsed = Number(n);
      return Number.isInteger(parsed) ? parsed : n;
    },
    z.number().int().min(min).max(max).optional()
  );
const optNum = (min: number, max: number) =>
  z.preprocess(
    v => {
      const n = normalizeEnvValue(typeof v === 'string' ? v : undefined);
      if (n === undefined) return undefined;
      const parsed = Number(n);
      return Number.isFinite(parsed) ? parsed : n;
    },
    z.number().min(min).max(max).optional()
  );

export const rawEnvSchema = z.object({
  EDUMORA_ENV_PROFILE: z
    .preprocess(v => normalizeEnvValue(typeof v === 'string' ? v : undefined)?.toLowerCase(), z.enum(['preview', 'staging', 'production']).optional()),
  NODE_ENV: z
    .preprocess(v => normalizeEnvValue(typeof v === 'string' ? v : undefined)?.toLowerCase(), z.enum(['development', 'test', 'production']).optional()),
  PORT: optInt(1, 65535),
  APP_URL: optStr(),
  K_SERVICE: optStr(),

  // Demo & runtime flags
  EDUMORA_DEMO_MODE: optBool(),
  EDUMORA_TRUST_PROXY_HOPS: optInt(0, 3),

  // PostgreSQL & relational storage
  DATABASE_URL: optStr(),
  EDUMORA_STORAGE_MODE: z.preprocess(
    v => normalizeEnvValue(typeof v === 'string' ? v : undefined)?.toLowerCase(),
    z.enum(['relational', 'transitional']).optional()
  ),
  EDUMORA_ALLOW_TRANSITIONAL_STORAGE: optBool(),
  EDUMORA_RUNTIME_DB_ROLE: optStr(),
  EDUMORA_MIGRATION_DATABASE_URL: optStr(),
  EDUMORA_SCHEMA_MANAGED: optBool(),
  EDUMORA_DEDICATED_TENANT_ID: optStr(),
  EDUMORA_ADMIN_EMAIL: optStr(),
  EDUMORA_ADMIN_PASSWORD: optStr(),

  // Redis
  REDIS_URL: optStr(),

  EDUMORA_MOVE_PAYMENT_ENABLED: optBool(),
  EDUMORA_MOVE_TRAFFIC_ENABLED: optBool(),
  GOOGLE_ROUTES_API_KEY: optStr(),

  // Billing / Midtrans / Add-ons
  MIDTRANS_ENV: z.preprocess(
    v => normalizeEnvValue(typeof v === 'string' ? v : undefined)?.toLowerCase(),
    z.enum(['sandbox', 'production']).optional()
  ),
  MIDTRANS_SERVER_KEY: optStr(),
  EDUMORA_ADDON_AI_REQUESTS_IDR: optInt(1000, 100000000),
  EDUMORA_ADDON_STUDENTS_IDR: optInt(1000, 100000000),
  EDUMORA_ADDON_SCHOOLS_IDR: optInt(1000, 100000000),
  EDUMORA_ADDON_USERS_IDR: optInt(1000, 100000000),

  // Storage & Antivirus
  EDUMORA_S3_BUCKET: optStr(),
  EDUMORA_S3_REGION: optStr(),
  EDUMORA_S3_ENDPOINT: optStr(),
  CLAMAV_HOST: optStr(),
  CLAMAV_PORT: optInt(1, 65535),
  EDUMORA_MEDIA_RETENTION_DAYS: optInt(30, 3650),
  EDUMORA_MEDIA_PURGE: optBool(),

  // Gemini AI & pgvector
  GEMINI_API_KEY: optStr(),
  EDUMORA_AI_MODEL: optStr(),
  EDUMORA_VECTOR_ENABLED: optBool(),
  EDUMORA_EMBEDDING_MODEL: optStr(),
  EDUMORA_AI_INPUT_USD_PER_MILLION: optNum(0, 10000),
  EDUMORA_AI_OUTPUT_USD_PER_MILLION: optNum(0, 10000),

  // Identity, Email Webhook & Enterprise SSO / OIDC
  EDUMORA_IDENTITY_KEY: optStr(),
  EDUMORA_SELF_SIGNUP: optBool(),
  EDUMORA_REQUIRE_VERIFIED_EMAIL: optBool(),
  EDUMORA_EMAIL_WEBHOOK_URL: optStr(),
  EDUMORA_EMAIL_WEBHOOK_SECRET: optStr(),
  EDUMORA_SSO_ISSUER: optStr(),
  EDUMORA_SSO_CLIENT_ID: optStr(),
  EDUMORA_SSO_PUBLIC_KEY: optStr(),
  EDUMORA_SSO_AUTHORIZATION_URL: optStr(),
  EDUMORA_SSO_TOKEN_URL: optStr(),
  EDUMORA_SSO_REDIRECT_URI: optStr(),
  EDUMORA_SSO_CLIENT_SECRET: optStr(),

  // Dapodik Kemendikbud
  EDUMORA_DAPODIK_API_URL: optStr(),
  EDUMORA_DAPODIK_TOKEN: optStr(),

  // Notifications
  EDUMORA_EMAIL_DELIVERY_URL: optStr(),
  EDUMORA_EMAIL_DELIVERY_SECRET: optStr(),
  EDUMORA_WHATSAPP_DELIVERY_URL: optStr(),
  EDUMORA_WHATSAPP_DELIVERY_SECRET: optStr(),
  EDUMORA_PUSH_DELIVERY_URL: optStr(),
  EDUMORA_PUSH_DELIVERY_SECRET: optStr(),

  // Domains, Monitoring & Backup
  EDUMORA_PLATFORM_HOST: optStr(),
  EDUMORA_CUSTOM_DOMAIN_ROUTING: optBool(),
  EDUMORA_METRICS_TOKEN: optStr(),
  EDUMORA_BACKUP_KEY: optStr(),
  EDUMORA_BACKUP_DIRECTORY: optStr(),
  EDUMORA_BACKUP_RETENTION_DAYS: optInt(1, 3650),
  EDUMORA_BACKUP_PRUNE: optBool(),
  EDUMORA_BACKUP_S3_BUCKET: optStr(),
  EDUMORA_BACKUP_S3_REGION: optStr(),
  EDUMORA_CONFIRM_EMPTY_RESTORE: optBool(),
});

export type ParsedEnvConfig = z.infer<typeof rawEnvSchema>;

export interface EdumoraEnvironment {
  ok: boolean;
  profile: EnvProfile;
  isDemo: boolean;
  port: number;
  config: ParsedEnvConfig;
  capabilities: IntegrationCapabilities;
  errors: EnvValidationIssue[];
  warnings: EnvValidationIssue[];
}

export function isSafePublicHttpsUrl(value: string | undefined): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:') return false;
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
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function isPostgresUrl(value: string | undefined): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'postgres:' || parsed.protocol === 'postgresql:';
  } catch {
    return false;
  }
}

export function isRedisUrl(value: string | undefined): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'redis:' || parsed.protocol === 'rediss:';
  } catch {
    return false;
  }
}

export function resolveEnvProfile(raw: NodeJS.ProcessEnv = process.env): EnvProfile {
  const explicit = normalizeEnvValue(raw.EDUMORA_ENV_PROFILE)?.toLowerCase();
  if (explicit === 'preview' || explicit === 'staging' || explicit === 'production') {
    return explicit;
  }
  const demoFlag = normalizeEnvValue(raw.EDUMORA_DEMO_MODE)?.toLowerCase();
  if (demoFlag === 'true') return 'preview';

  const nodeEnv = normalizeEnvValue(raw.NODE_ENV)?.toLowerCase();
  const hasDb = !!normalizeEnvValue(raw.DATABASE_URL);
  const isCloudRun = raw.K_SERVICE !== undefined;

  if (nodeEnv === 'production' || isCloudRun) return 'production';
  if (hasDb || demoFlag === 'false') return 'staging';
  return 'preview';
}

export function detectCapabilities(
  profile: EnvProfile,
  config: ParsedEnvConfig
): IntegrationCapabilities {
  const isPreview = profile === 'preview';
  const hasDb = isPostgresUrl(config.DATABASE_URL);
  const hasRedis = isRedisUrl(config.REDIS_URL);
  const hasMidtrans = !!config.MIDTRANS_SERVER_KEY;
  const hasS3 = !!config.EDUMORA_S3_BUCKET;
  const hasClamAv = !!config.CLAMAV_HOST;
  const hasSsoCore = !!(config.EDUMORA_SSO_ISSUER && config.EDUMORA_SSO_CLIENT_ID && config.EDUMORA_SSO_PUBLIC_KEY);
  const hasSsoBrowser =
    hasSsoCore &&
    !!(config.EDUMORA_SSO_AUTHORIZATION_URL && config.EDUMORA_SSO_TOKEN_URL && config.EDUMORA_SSO_REDIRECT_URI);
  const hasDapodik = isSafePublicHttpsUrl(config.EDUMORA_DAPODIK_API_URL) && (config.EDUMORA_DAPODIK_TOKEN?.length || 0) >= 16;
  const hasGemini = !!config.GEMINI_API_KEY && (isPreview || !!config.EDUMORA_AI_MODEL);
  const hasPgvector = config.EDUMORA_VECTOR_ENABLED === true && !!config.EDUMORA_EMBEDDING_MODEL && !!config.GEMINI_API_KEY;
  const hasNotificationGateway = !!(
    (config.EDUMORA_EMAIL_WEBHOOK_URL && config.EDUMORA_EMAIL_WEBHOOK_SECRET) ||
    (config.EDUMORA_EMAIL_DELIVERY_URL && config.EDUMORA_EMAIL_DELIVERY_SECRET) ||
    (config.EDUMORA_WHATSAPP_DELIVERY_URL && config.EDUMORA_WHATSAPP_DELIVERY_SECRET) ||
    (config.EDUMORA_PUSH_DELIVERY_URL && config.EDUMORA_PUSH_DELIVERY_SECRET)
  );
  const hasBackupKey = /^[a-f0-9]{64}$/i.test(config.EDUMORA_BACKUP_KEY || '');
  const hasBackupS3 = hasBackupKey && !!config.EDUMORA_BACKUP_S3_BUCKET;
  const hasBackupLocal = hasBackupKey && !!config.EDUMORA_BACKUP_DIRECTORY;
  const hasMonitoringToken = (config.EDUMORA_METRICS_TOKEN?.length || 0) >= 32;

  return {
    database: hasDb ? 'POSTGRESQL' : 'IN_MEMORY_DEMO',
    cache: hasRedis ? 'REDIS' : 'IN_MEMORY_LOCAL',
    payment: hasMidtrans
      ? config.MIDTRANS_ENV === 'production'
        ? 'MIDTRANS_PRODUCTION'
        : 'MIDTRANS_SANDBOX'
      : isPreview
        ? 'MOCK_DEMO'
        : 'DISABLED',
    storage: hasS3 ? 'S3' : isPreview ? 'DEMO_STORAGE' : 'DISABLED',
    antivirus: hasClamAv ? 'CLAMAV' : isPreview ? 'DEMO_SIMULATED' : 'DISABLED',
    authentication: hasSsoBrowser
      ? 'OIDC_SSO_PKCE'
      : hasSsoCore
        ? 'OIDC_TOKEN_BRIDGE'
        : isPreview
          ? 'DEMO_AUTH'
          : 'LOCAL_AUTH',
    dapodik: hasDapodik ? 'OFFICIAL_API' : isPreview ? 'MOCK_DEMO' : 'DISABLED',
    ai: hasGemini ? 'GEMINI_AI' : isPreview ? 'SIMULATED_DEMO' : 'DISABLED',
    pgvector: hasPgvector ? 'PGVECTOR' : 'LEXICAL_FALLBACK',
    notification: hasNotificationGateway ? 'PROVIDER_GATEWAY' : isPreview ? 'MOCK_DEMO' : 'DISABLED',
    backup: hasBackupS3 ? 'ENCRYPTED_S3' : hasBackupLocal ? 'LOCAL_ENCRYPTED' : 'DISABLED',
    monitoring: hasMonitoringToken ? 'PROMETHEUS_SECURED' : 'BASIC_HEALTH_ONLY',
  };
}

export function validateEnvironment(raw: NodeJS.ProcessEnv = process.env): EdumoraEnvironment {
  const profile = resolveEnvProfile(raw);
  const errors: EnvValidationIssue[] = [];
  const warnings: EnvValidationIssue[] = [];

  const parsedResult = rawEnvSchema.safeParse(raw);
  let config: ParsedEnvConfig = {};

  if (!parsedResult.success) {
    for (const issue of parsedResult.error.issues) {
      const key = issue.path.join('.') || 'ENV';
      errors.push({
        code: 'INVALID_ENV_FORMAT',
        key,
        message: `Variabel ${key} memiliki format yang tidak valid.`,
        severity: 'error',
      });
    }
  } else {
    config = parsedResult.data;
  }

  const isDemo = profile === 'preview' && config.EDUMORA_DEMO_MODE !== false;
  const capabilities = detectCapabilities(profile, config);

  // Guard: never allow demo mode in production profile
  if (profile === 'production' && config.EDUMORA_DEMO_MODE === true) {
    errors.push({
      code: 'DEMO_FORBIDDEN_IN_PRODUCTION',
      key: 'EDUMORA_DEMO_MODE',
      message: 'EDUMORA_DEMO_MODE=true dilarang pada profil production.',
      severity: 'error',
    });
  }

  // Guard: staging must never accidentally point to Midtrans production
  if (profile === 'staging' && config.MIDTRANS_ENV === 'production') {
    errors.push({
      code: 'PROD_PAYMENT_IN_STAGING',
      key: 'MIDTRANS_ENV',
      message: 'Profil staging wajib menggunakan MIDTRANS_ENV=sandbox, bukan production.',
      severity: 'error',
    });
  }

  // Database URL validation when supplied or required
  if (config.DATABASE_URL && !isPostgresUrl(config.DATABASE_URL)) {
    errors.push({
      code: 'INVALID_DATABASE_URL',
      key: 'DATABASE_URL',
      message: 'DATABASE_URL harus menggunakan skema postgres:// atau postgresql://.',
      severity: 'error',
    });
  }

  if (config.REDIS_URL && !isRedisUrl(config.REDIS_URL)) {
    errors.push({
      code: 'INVALID_REDIS_URL',
      key: 'REDIS_URL',
      message: 'REDIS_URL harus menggunakan skema redis:// atau rediss://.',
      severity: 'error',
    });
  }

  // Conditional paired-dependency checks (applies across all profiles if partially configured)
  if (config.EDUMORA_S3_BUCKET && !config.CLAMAV_HOST && profile !== 'preview') {
    errors.push({
      code: 'MISSING_CLAMAV_DEPENDENCY',
      key: 'CLAMAV_HOST',
      message: 'CLAMAV_HOST wajib dikonfigurasi ketika EDUMORA_S3_BUCKET aktif.',
      severity: 'error',
    });
  }

  if (config.EDUMORA_VECTOR_ENABLED === true) {
    if (!config.GEMINI_API_KEY) {
      errors.push({
        code: 'MISSING_VECTOR_API_KEY',
        key: 'GEMINI_API_KEY',
        message: 'GEMINI_API_KEY wajib tersedia ketika EDUMORA_VECTOR_ENABLED=true.',
        severity: 'error',
      });
    }
    if (!config.EDUMORA_EMBEDDING_MODEL) {
      errors.push({
        code: 'MISSING_EMBEDDING_MODEL',
        key: 'EDUMORA_EMBEDDING_MODEL',
        message: 'EDUMORA_EMBEDDING_MODEL wajib diatur ketika EDUMORA_VECTOR_ENABLED=true.',
        severity: 'error',
      });
    }
  }

  if (config.EDUMORA_DAPODIK_API_URL || config.EDUMORA_DAPODIK_TOKEN) {
    if (!isSafePublicHttpsUrl(config.EDUMORA_DAPODIK_API_URL)) {
      errors.push({
        code: 'INVALID_DAPODIK_URL',
        key: 'EDUMORA_DAPODIK_API_URL',
        message: 'EDUMORA_DAPODIK_API_URL wajib menggunakan HTTPS publik yang valid.',
        severity: 'error',
      });
    }
    if (!config.EDUMORA_DAPODIK_TOKEN || config.EDUMORA_DAPODIK_TOKEN.length < 16) {
      errors.push({
        code: 'INVALID_DAPODIK_TOKEN',
        key: 'EDUMORA_DAPODIK_TOKEN',
        message: 'EDUMORA_DAPODIK_TOKEN minimal 16 karakter ketika integrasi Dapodik dikonfigurasi.',
        severity: 'error',
      });
    }
  }

  if (config.EDUMORA_SSO_ISSUER || config.EDUMORA_SSO_AUTHORIZATION_URL) {
    for (const k of ['EDUMORA_SSO_ISSUER', 'EDUMORA_SSO_CLIENT_ID', 'EDUMORA_SSO_PUBLIC_KEY'] as const) {
      if (!config[k]) {
        errors.push({
          code: 'INCOMPLETE_SSO_CONFIG',
          key: k,
          message: `${k} wajib diatur ketika Enterprise SSO diaktifkan.`,
          severity: 'error',
        });
      }
    }
    if (config.EDUMORA_SSO_AUTHORIZATION_URL) {
      for (const k of ['EDUMORA_SSO_AUTHORIZATION_URL', 'EDUMORA_SSO_TOKEN_URL', 'EDUMORA_SSO_REDIRECT_URI'] as const) {
        if (!isSafePublicHttpsUrl(config[k])) {
          errors.push({
            code: 'INVALID_SSO_HTTPS_URL',
            key: k,
            message: `${k} wajib menggunakan URL HTTPS publik yang valid.`,
            severity: 'error',
          });
        }
      }
    }
  }

  const notifPairs = [
    ['EDUMORA_EMAIL_WEBHOOK_URL', 'EDUMORA_EMAIL_WEBHOOK_SECRET'],
    ['EDUMORA_EMAIL_DELIVERY_URL', 'EDUMORA_EMAIL_DELIVERY_SECRET'],
    ['EDUMORA_WHATSAPP_DELIVERY_URL', 'EDUMORA_WHATSAPP_DELIVERY_SECRET'],
    ['EDUMORA_PUSH_DELIVERY_URL', 'EDUMORA_PUSH_DELIVERY_SECRET'],
  ] as const;

  for (const [urlKey, secretKey] of notifPairs) {
    if (config[urlKey] || config[secretKey]) {
      if (!isSafePublicHttpsUrl(config[urlKey])) {
        errors.push({
          code: 'INVALID_GATEWAY_URL',
          key: urlKey,
          message: `${urlKey} wajib berupa URL HTTPS publik yang valid.`,
          severity: 'error',
        });
      }
      if (!config[secretKey] || (config[secretKey]?.length || 0) < 16) {
        errors.push({
          code: 'INVALID_GATEWAY_SECRET',
          key: secretKey,
          message: `${secretKey} minimal 16 karakter ketika ${urlKey} dikonfigurasi.`,
          severity: 'error',
        });
      }
    }
  }

  if (config.EDUMORA_BACKUP_S3_BUCKET && config.EDUMORA_S3_BUCKET && config.EDUMORA_BACKUP_S3_BUCKET === config.EDUMORA_S3_BUCKET) {
    errors.push({
      code: 'SHARED_BACKUP_BUCKET',
      key: 'EDUMORA_BACKUP_S3_BUCKET',
      message: 'Bucket backup harus terpisah dari EDUMORA_S3_BUCKET.',
      severity: 'error',
    });
  }

  if (config.EDUMORA_METRICS_TOKEN && config.EDUMORA_METRICS_TOKEN.length < 32) {
    errors.push({
      code: 'WEAK_METRICS_TOKEN',
      key: 'EDUMORA_METRICS_TOKEN',
      message: 'EDUMORA_METRICS_TOKEN minimal 32 karakter.',
      severity: 'error',
    });
  }

  if (config.EDUMORA_IDENTITY_KEY && !/^[a-f0-9]{64}$/i.test(config.EDUMORA_IDENTITY_KEY)) {
    errors.push({
      code: 'INVALID_IDENTITY_KEY',
      key: 'EDUMORA_IDENTITY_KEY',
      message: 'EDUMORA_IDENTITY_KEY wajib berupa 64 karakter heksadesimal (32 byte).',
      severity: 'error',
    });
  }

  if (config.EDUMORA_BACKUP_KEY) {
    if (!/^[a-f0-9]{64}$/i.test(config.EDUMORA_BACKUP_KEY)) {
      errors.push({
        code: 'INVALID_BACKUP_KEY',
        key: 'EDUMORA_BACKUP_KEY',
        message: 'EDUMORA_BACKUP_KEY wajib berupa 64 karakter heksadesimal (32 byte).',
        severity: 'error',
      });
    } else if (config.EDUMORA_IDENTITY_KEY && config.EDUMORA_BACKUP_KEY === config.EDUMORA_IDENTITY_KEY) {
      errors.push({
        code: 'REUSED_BACKUP_KEY',
        key: 'EDUMORA_BACKUP_KEY',
        message: 'EDUMORA_BACKUP_KEY harus berbeda dari EDUMORA_IDENTITY_KEY.',
        severity: 'error',
      });
    }
  }

  // Staging strict requirements
  if (profile === 'staging') {
    if (!config.DATABASE_URL) {
      errors.push({
        code: 'STAGING_REQUIRES_DATABASE',
        key: 'DATABASE_URL',
        message: 'Profil staging mewajibkan DATABASE_URL PostgreSQL.',
        severity: 'error',
      });
    }
    if (config.EDUMORA_STORAGE_MODE !== 'relational' && config.EDUMORA_ALLOW_TRANSITIONAL_STORAGE !== true) {
      errors.push({
        code: 'STAGING_REQUIRES_RELATIONAL',
        key: 'EDUMORA_STORAGE_MODE',
        message: 'Profil staging mewajibkan EDUMORA_STORAGE_MODE=relational.',
        severity: 'error',
      });
    }
    if (!config.REDIS_URL) {
      warnings.push({
        code: 'STAGING_REDIS_RECOMMENDED',
        key: 'REDIS_URL',
        message: 'REDIS_URL belum disetel; rate limiter menggunakan memori lokal per-instance.',
        severity: 'warning',
      });
    }
  }

  // Production strict requirements (never allow mock adapters or missing core security secrets)
  if (profile === 'production') {
    if (!config.DATABASE_URL) {
      errors.push({
        code: 'PRODUCTION_REQUIRES_DATABASE',
        key: 'DATABASE_URL',
        message: 'DATABASE_URL PostgreSQL wajib dikonfigurasi pada production.',
        severity: 'error',
      });
    }
    if (config.EDUMORA_STORAGE_MODE !== 'relational') {
      errors.push({
        code: 'PRODUCTION_REQUIRES_RELATIONAL',
        key: 'EDUMORA_STORAGE_MODE',
        message: 'Production wajib menggunakan EDUMORA_STORAGE_MODE=relational.',
        severity: 'error',
      });
    }
    if (config.EDUMORA_ALLOW_TRANSITIONAL_STORAGE === true) {
      errors.push({
        code: 'TRANSITIONAL_STORAGE_FORBIDDEN',
        key: 'EDUMORA_ALLOW_TRANSITIONAL_STORAGE',
        message: 'Storage transisional JSONB tidak diizinkan pada production.',
        severity: 'error',
      });
    }
    if (!config.EDUMORA_IDENTITY_KEY) {
      errors.push({
        code: 'PRODUCTION_REQUIRES_IDENTITY_KEY',
        key: 'EDUMORA_IDENTITY_KEY',
        message: 'EDUMORA_IDENTITY_KEY (64-hex) wajib dikonfigurasi pada production.',
        severity: 'error',
      });
    }
    if (!config.REDIS_URL) {
      warnings.push({
        code: 'PRODUCTION_REDIS_RECOMMENDED',
        key: 'REDIS_URL',
        message: 'REDIS_URL direkomendasikan untuk rate limiting & koordinasi multi-instance.',
        severity: 'warning',
      });
    }
    if (!config.EDUMORA_BACKUP_KEY) {
      warnings.push({
        code: 'PRODUCTION_BACKUP_KEY_RECOMMENDED',
        key: 'EDUMORA_BACKUP_KEY',
        message: 'EDUMORA_BACKUP_KEY belum dikonfigurasi untuk backup terenkripsi.',
        severity: 'warning',
      });
    }
  }

  // Preview warnings (informational, non-blocking)
  if (profile === 'preview') {
    warnings.push({
      code: 'PREVIEW_DEMO_ACTIVE',
      key: 'EDUMORA_DEMO_MODE',
      message: 'Aplikasi berjalan pada profil Preview/Demo dengan data sintetis. Dilarang memasukkan data siswa atau transaksi nyata.',
      severity: 'warning',
    });
  }

  return {
    ok: errors.length === 0,
    profile,
    isDemo,
    port: config.PORT ?? 3000,
    config,
    capabilities,
    errors,
    warnings,
  };
}

export function getEnvironment(): EdumoraEnvironment {
  return validateEnvironment(process.env);
}

import 'dotenv/config';
import { validateEnvironment, normalizeEnvValue } from '../src/server/env.ts';

const env = validateEnvironment(process.env);
console.log(`[Edumora Preflight] Profile: ${env.profile.toUpperCase()} | Demo Mode: ${env.isDemo ? 'ON' : 'OFF'}`);
console.log('Active Capabilities:');
for (const [domain, adapter] of Object.entries(env.capabilities)) {
  console.log(`  - ${domain}: ${adapter}`);
}

const strictMode = env.profile === 'production' || process.argv.includes('--strict');
let failures = env.errors.length;

if (env.errors.length > 0) {
  console.log('\nValidation Errors:');
  for (const err of env.errors) {
    console.log(`  [FAIL] ${err.key} (${err.code}): ${err.message}`);
  }
}

if (env.warnings.length > 0) {
  console.log('\nWarnings:');
  for (const warn of env.warnings) {
    console.log(`  [WARN] ${warn.key} (${warn.code}): ${warn.message}`);
  }
}

if (strictMode) {
  const groups: Record<string, string[]> = {
    database: ['DATABASE_URL', 'EDUMORA_RUNTIME_DB_ROLE'],
    identity: ['EDUMORA_IDENTITY_KEY', 'EDUMORA_EMAIL_WEBHOOK_URL', 'EDUMORA_EMAIL_WEBHOOK_SECRET'],
    distributed: ['REDIS_URL'],
    media: ['EDUMORA_S3_BUCKET', 'CLAMAV_HOST'],
    billing: ['MIDTRANS_SERVER_KEY'],
    ai: ['GEMINI_API_KEY', 'EDUMORA_AI_MODEL'],
    monitoring: ['EDUMORA_METRICS_TOKEN'],
    backup: ['EDUMORA_BACKUP_KEY', 'EDUMORA_BACKUP_S3_BUCKET', 'EDUMORA_BACKUP_DIRECTORY'],
    domain: ['EDUMORA_PLATFORM_HOST'],
  };
  if (env.config.EDUMORA_VECTOR_ENABLED === true) {
    groups.embeddings = ['EDUMORA_EMBEDDING_MODEL', 'GEMINI_API_KEY'];
  }
  if (env.config.EDUMORA_SSO_ISSUER || env.config.EDUMORA_SSO_AUTHORIZATION_URL) {
    groups.enterpriseSso = [
      'EDUMORA_SSO_ISSUER',
      'EDUMORA_SSO_CLIENT_ID',
      'EDUMORA_SSO_PUBLIC_KEY',
      'EDUMORA_SSO_AUTHORIZATION_URL',
      'EDUMORA_SSO_TOKEN_URL',
      'EDUMORA_SSO_REDIRECT_URI',
    ];
  }
  if (env.config.EDUMORA_DAPODIK_API_URL) {
    groups.dapodik = ['EDUMORA_DAPODIK_API_URL', 'EDUMORA_DAPODIK_TOKEN'];
  }
  for (const channel of ['EMAIL', 'WHATSAPP', 'PUSH']) {
    if (normalizeEnvValue(process.env['EDUMORA_' + channel + '_DELIVERY_URL'])) {
      groups[channel.toLowerCase() + 'Delivery'] = [
        'EDUMORA_' + channel + '_DELIVERY_URL',
        'EDUMORA_' + channel + '_DELIVERY_SECRET',
      ];
    }
  }

  console.log('\nStrict Production Readiness Groups:');
  for (const [group, keys] of Object.entries(groups)) {
    const missing = keys.filter(k => !normalizeEnvValue(process.env[k]));
    if (missing.length) {
      failures++;
      console.log(`  ${group}: missing ${missing.join(', ')}`);
    } else {
      console.log(`  ${group}: configured (connectivity NOT verified)`);
    }
  }

  const checks: Record<string, boolean> = {
    relational: env.config.EDUMORA_STORAGE_MODE === 'relational',
    managedSchema: env.config.EDUMORA_SCHEMA_MANAGED === true && !env.config.EDUMORA_MIGRATION_DATABASE_URL,
    demoDisabled: env.config.EDUMORA_DEMO_MODE === false,
    identityKey: /^[a-f0-9]{64}$/i.test(env.config.EDUMORA_IDENTITY_KEY || ''),
    backupKey:
      /^[a-f0-9]{64}$/i.test(env.config.EDUMORA_BACKUP_KEY || '') &&
      env.config.EDUMORA_BACKUP_KEY !== env.config.EDUMORA_IDENTITY_KEY,
    metricsToken: (env.config.EDUMORA_METRICS_TOKEN || '').length >= 32,
    isolatedBuckets:
      !!env.config.EDUMORA_BACKUP_S3_BUCKET &&
      env.config.EDUMORA_BACKUP_S3_BUCKET !== env.config.EDUMORA_S3_BUCKET,
    emailHttps: !!env.config.EDUMORA_EMAIL_WEBHOOK_URL?.startsWith('https://'),
  };

  console.log('\nStrict Security Checks:');
  for (const [key, ok] of Object.entries(checks)) {
    console.log(`  ${key}: ${ok ? 'PASS' : 'FAIL'}`);
    if (!ok) failures++;
  }
}

if (failures > 0) {
  process.exitCode = 1;
}

console.log(
  '\nConfiguration-only preflight; production approval requires actual integration, security and recovery tests.'
);

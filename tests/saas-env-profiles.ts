import assert from 'node:assert/strict';
import express from 'express';
import {
  validateEnvironment,
  normalizeEnvValue,
  resolveEnvProfile,
  detectCapabilities,
} from '../src/server/env.ts';
import { initializeStorage } from '../src/server/persistence.ts';
import { createRateLimiter } from '../src/server/rate-limit.ts';
import { apiRouter } from '../src/server/api.ts';
import { getIntegrationsStatus } from '../src/server/integrations-status.ts';

async function main() {
  const savedEnv = { ...process.env };
  const restoreEnv = () => {
    for (const k of Object.keys(process.env)) {
      if (!(k in savedEnv)) delete process.env[k];
    }
    Object.assign(process.env, savedEnv);
  };

  let passed = 0;
  const check = (name: string) => {
    passed++;
    console.log(`  [PASS] ${name}`);
  };

  try {
    // ------------------------------------------------------------------
    // 1. Preview runs cleanly without PostgreSQL (only EDUMORA_DEMO_MODE=true)
    // ------------------------------------------------------------------
    const previewEnv = validateEnvironment({
      EDUMORA_DEMO_MODE: 'true',
      GEMINI_API_KEY: 'MY_GEMINI_API_KEY', // placeholder must normalize to undefined
      APP_URL: 'MY_APP_URL',
    });
    assert.equal(previewEnv.ok, true, 'Preview with only EDUMORA_DEMO_MODE=true must validate cleanly');
    assert.equal(previewEnv.profile, 'preview');
    assert.equal(previewEnv.isDemo, true);
    assert.equal(previewEnv.config.GEMINI_API_KEY, undefined, 'Placeholder GEMINI_API_KEY must normalize to undefined');
    assert.equal(previewEnv.capabilities.database, 'IN_MEMORY_DEMO');
    assert.equal(normalizeEnvValue('CHANGE_ME_SECRET'), undefined);
    assert.equal(normalizeEnvValue('   '), undefined);

    process.env.EDUMORA_DEMO_MODE = 'true';
    delete process.env.EDUMORA_ENV_PROFILE;
    delete process.env.DATABASE_URL;
    delete process.env.REDIS_URL;
    delete process.env.MIDTRANS_SERVER_KEY;
    delete process.env.EDUMORA_S3_BUCKET;
    delete process.env.CLAMAV_HOST;
    delete process.env.EDUMORA_SSO_ISSUER;
    delete process.env.EDUMORA_DAPODIK_API_URL;
    delete process.env.EDUMORA_DAPODIK_TOKEN;

    const storageMw = await initializeStorage();
    assert.equal(typeof storageMw, 'function');
    check('1. Preview berjalan bersih tanpa PostgreSQL (EDUMORA_DEMO_MODE=true saja)');

    // ------------------------------------------------------------------
    // 2. Preview runs cleanly without Redis (local in-memory rate limiter)
    // ------------------------------------------------------------------
    assert.equal(previewEnv.capabilities.cache, 'IN_MEMORY_LOCAL');
    const limiter = await createRateLimiter();
    assert.equal(typeof limiter, 'function');
    check('2. Preview berjalan bersih tanpa Redis (in-memory local rate limiter)');

    // ------------------------------------------------------------------
    // 3. Preview runs cleanly without Midtrans credentials
    // ------------------------------------------------------------------
    assert.equal(previewEnv.capabilities.payment, 'MOCK_DEMO');
    const app = express();
    app.use(express.json({ limit: '8mb' }));
    app.use('/api/v1', storageMw, limiter, apiRouter);
    const server = await new Promise<import('node:http').Server>(resolve => {
      const s = app.listen(0, () => resolve(s));
    });
    const port = (server.address() as { port: number }).port;
    const base = `http://127.0.0.1:${port}/api/v1`;

    const req = async (
      path: string,
      opts: { method?: string; token?: string; body?: unknown } = {}
    ) => {
      const res = await fetch(base + path, {
        method: opts.method || 'GET',
        headers: {
          ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
          ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        },
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      });
      const text = await res.text();
      let json: any = null;
      try {
        json = JSON.parse(text);
      } catch {
        json = text;
      }
      return { status: res.status, json, raw: text };
    };

    try {
      const cfgRes = await req('/auth/config');
      assert.equal(cfgRes.status, 200);
      assert.equal(cfgRes.json.data.demoMode, true);
      assert.equal(cfgRes.json.data.profile, 'preview');
      assert.equal(cfgRes.json.data.capabilities.payment, 'MOCK_DEMO');

      const loginAdmin = await req('/auth/login', {
        method: 'POST',
        body: { email: 'superadmin@edumora.com', password: 'password123' },
      });
      assert.equal(loginAdmin.status, 200);
      const superToken = loginAdmin.json.data.token as string;

      const loginPrincipal = await req('/auth/login', {
        method: 'POST',
        body: { email: 'kepala.sd@yayasannusantara.org', password: 'password123' },
      });
      assert.equal(loginPrincipal.status, 200);
      const principalToken = loginPrincipal.json.data.token as string;
      const schoolId = loginPrincipal.json.data.activeContext.schoolId as string;

      check('3. Preview berjalan bersih tanpa Midtrans credentials');

      // ------------------------------------------------------------------
      // 4. Preview runs cleanly without S3 and ClamAV (Demo Storage + EICAR reject)
      // ------------------------------------------------------------------
      assert.equal(previewEnv.capabilities.storage, 'DEMO_STORAGE');
      assert.equal(previewEnv.capabilities.antivirus, 'DEMO_SIMULATED');

      const mediaList = await req(`/schools/${schoolId}/media`, { token: principalToken });
      assert.equal(mediaList.status, 200);
      assert.equal(mediaList.json.data.storageAdapter, 'DEMO_STORAGE');

      // Valid PDF upload in Demo Storage
      const pdfBytes = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF');
      const uploadOk = await req(`/schools/${schoolId}/media`, {
        method: 'POST',
        token: principalToken,
        body: {
          name: 'rapor-demo.pdf',
          contentType: 'application/pdf',
          base64: pdfBytes.toString('base64'),
        },
      });
      assert.equal(uploadOk.status, 201, `Expected 201 for Demo Storage upload, got ${uploadOk.status}`);
      const uploadedId = uploadOk.json.data.id as string;

      const dlOk = await req(`/schools/${schoolId}/media/${uploadedId}`, { token: principalToken });
      assert.equal(dlOk.status, 200);
      assert.ok(dlOk.raw.startsWith('%PDF-'));

      // EICAR test string inside PDF header must be rejected by Demo Antivirus
      const eicarPdf = Buffer.from(
        '%PDF-1.4\nX5O!P%@AP[4\\PZX54(P^)7CC)7}$EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*\n%%EOF'
      );
      const uploadMalware = await req(`/schools/${schoolId}/media`, {
        method: 'POST',
        token: principalToken,
        body: {
          name: 'eicar-test.pdf',
          contentType: 'application/pdf',
          base64: eicarPdf.toString('base64'),
        },
      });
      assert.equal(uploadMalware.status, 422, 'Demo antivirus must reject EICAR signature');
      assert.equal(uploadMalware.json.error.code, 'MALWARE_DETECTED');
      check('4. Preview berjalan bersih tanpa S3 & ClamAV (Demo Storage + EICAR reject)');

      // ------------------------------------------------------------------
      // 5. Preview runs cleanly without SSO and Dapodik (honest DEMO_SIMULATED)
      // ------------------------------------------------------------------
      assert.equal(previewEnv.capabilities.authentication, 'DEMO_AUTH');
      assert.equal(previewEnv.capabilities.dapodik, 'MOCK_DEMO');

      const ssoCfgRes = await req('/auth/sso/config');
      assert.equal(ssoCfgRes.status, 200);
      assert.equal(ssoCfgRes.json.data.browserEnabled, false);

      const connectors = await req(`/schools/${schoolId}/integrations`, { token: principalToken });
      assert.equal(connectors.status, 200);
      const dapConnector = connectors.json.data.find((c: any) => c.provider === 'KEMDIKBUD_DAPODIK');
      assert.ok(dapConnector, 'Dapodik connector seeded in demo');
      const syncRes = await req(`/schools/${schoolId}/integrations/${dapConnector.id}/sync`, {
        method: 'POST',
        token: principalToken,
      });
      assert.equal(syncRes.status, 200);
      assert.equal(syncRes.json.data.deliveryMode, 'DEMO_SIMULATED');
      check('5. Preview berjalan bersih tanpa SSO & Dapodik (DEMO_SIMULATED transparan)');

      // ------------------------------------------------------------------
      // 10. Super Admin Integration Management API (14 integrations, test, health check, audit logs, RBAC)
      // ------------------------------------------------------------------
      const statusRes = await req('/saas/integrations/status', { token: superToken });
      assert.equal(statusRes.status, 200);
      const snap = statusRes.json.data;
      assert.equal(snap.adapters.length, 14, 'Must list all 14 core integrations');
      const expectedIds = [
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
      for (const id of expectedIds) {
        const item = snap.adapters.find((a: any) => a.id === id);
        assert.ok(item, `Missing integration ${id}`);
        assert.ok(
          ['Connected', 'Demo Mode', 'Not Configured', 'Degraded', 'Error'].includes(item.status),
          `Invalid status ${item.status} for ${id}`
        );
      }

      // Non-Super-Admin cannot trigger test connection or global health check
      const denyTest = await req('/saas/integrations/postgresql/test', {
        method: 'POST',
        token: principalToken,
      });
      assert.equal(denyTest.status, 403);
      const denyHealth = await req('/saas/integrations/health-check', {
        method: 'POST',
        token: principalToken,
      });
      assert.equal(denyHealth.status, 403);

      // Super Admin runs single test connection & full health check
      const singleTest = await req('/saas/integrations/postgresql/test', {
        method: 'POST',
        token: superToken,
      });
      assert.equal(singleTest.status, 200);
      assert.equal(singleTest.json.data.result.status, 'Demo Mode');
      assert.equal(typeof singleTest.json.data.result.latencyMs, 'number');

      const unknownTest = await req('/saas/integrations/not_real_service/test', {
        method: 'POST',
        token: superToken,
      });
      assert.equal(unknownTest.status, 404);

      const allHealth = await req('/saas/integrations/health-check', {
        method: 'POST',
        token: superToken,
      });
      assert.equal(allHealth.status, 200);
      assert.equal(allHealth.json.data.results.length, 14);
      assert.ok(
        allHealth.json.data.snapshot.auditLogs.some(
          (l: any) => l.action === 'INTEGRATION_HEALTH_CHECK'
        ),
        'Audit log must record INTEGRATION_HEALTH_CHECK'
      );
      check('10. Super Admin Integration Management API (14 integrasi, test, health-check, audit log, RBAC 403)');
    } finally {
      server.close();
    }

    // ------------------------------------------------------------------
    // 6. Staging profile activates real integrations & rejects Midtrans production
    // ------------------------------------------------------------------
    const stagingKey = 'a'.repeat(64);
    const stagingBackupKey = 'b'.repeat(64);
    const stagingValid = validateEnvironment({
      EDUMORA_ENV_PROFILE: 'staging',
      EDUMORA_DEMO_MODE: 'false',
      DATABASE_URL: 'postgresql://edumora:secret@db.internal:5432/edumora_staging',
      EDUMORA_STORAGE_MODE: 'relational',
      REDIS_URL: 'rediss://cache.internal:6379',
      MIDTRANS_ENV: 'sandbox',
      MIDTRANS_SERVER_KEY: 'SB-Mid-server-staging-test-key',
      EDUMORA_S3_BUCKET: 'edumora-staging-media',
      EDUMORA_S3_REGION: 'ap-southeast-1',
      CLAMAV_HOST: 'clamav.internal',
      CLAMAV_PORT: '3310',
      GEMINI_API_KEY: 'AIzaSyStagingTestKey1234567890',
      EDUMORA_AI_MODEL: 'gemini-2.5-flash',
      EDUMORA_VECTOR_ENABLED: 'true',
      EDUMORA_EMBEDDING_MODEL: 'text-embedding-004',
      EDUMORA_IDENTITY_KEY: stagingKey,
      EDUMORA_EMAIL_WEBHOOK_URL: 'https://mail-gateway.edumora.id/send',
      EDUMORA_EMAIL_WEBHOOK_SECRET: 'staging-email-webhook-secret-12345',
      EDUMORA_DAPODIK_API_URL: 'https://dapodik-sandbox.kemdikbud.go.id/api/sync',
      EDUMORA_DAPODIK_TOKEN: 'staging-dapodik-token-1234567890',
      EDUMORA_SSO_ISSUER: 'https://idp.staging.edumora.id',
      EDUMORA_SSO_CLIENT_ID: 'edumora-staging-client',
      EDUMORA_SSO_PUBLIC_KEY: '-----BEGIN PUBLIC KEY-----\nMIIBIjAN\n-----END PUBLIC KEY-----',
      EDUMORA_SSO_AUTHORIZATION_URL: 'https://idp.staging.edumora.id/oauth2/authorize',
      EDUMORA_SSO_TOKEN_URL: 'https://idp.staging.edumora.id/oauth2/token',
      EDUMORA_SSO_REDIRECT_URI: 'https://staging.edumora.id/sso/callback',
      EDUMORA_BACKUP_KEY: stagingBackupKey,
      EDUMORA_BACKUP_S3_BUCKET: 'edumora-staging-backups',
      EDUMORA_METRICS_TOKEN: 'metrics-token-staging-at-least-32-chars!!',
    });
    assert.equal(stagingValid.ok, true, `Staging valid config failed: ${JSON.stringify(stagingValid.errors)}`);
    assert.equal(stagingValid.profile, 'staging');
    assert.equal(stagingValid.isDemo, false);
    assert.equal(stagingValid.capabilities.database, 'POSTGRESQL');
    assert.equal(stagingValid.capabilities.cache, 'REDIS');
    assert.equal(stagingValid.capabilities.payment, 'MIDTRANS_SANDBOX');
    assert.equal(stagingValid.capabilities.storage, 'S3');
    assert.equal(stagingValid.capabilities.antivirus, 'CLAMAV');
    assert.equal(stagingValid.capabilities.authentication, 'OIDC_SSO_PKCE');
    assert.equal(stagingValid.capabilities.dapodik, 'OFFICIAL_API');
    assert.equal(stagingValid.capabilities.ai, 'GEMINI_AI');
    assert.equal(stagingValid.capabilities.pgvector, 'PGVECTOR');
    assert.equal(stagingValid.capabilities.notification, 'PROVIDER_GATEWAY');
    assert.equal(stagingValid.capabilities.backup, 'ENCRYPTED_S3');
    assert.equal(stagingValid.capabilities.monitoring, 'PROMETHEUS_SECURED');

    const stagingProdMidtrans = validateEnvironment({
      EDUMORA_ENV_PROFILE: 'staging',
      EDUMORA_DEMO_MODE: 'false',
      DATABASE_URL: 'postgresql://edumora:secret@db.internal:5432/edumora_staging',
      EDUMORA_STORAGE_MODE: 'relational',
      MIDTRANS_ENV: 'production',
      MIDTRANS_SERVER_KEY: 'Mid-server-live-should-fail-in-staging',
    });
    assert.equal(stagingProdMidtrans.ok, false);
    assert.ok(stagingProdMidtrans.errors.some(e => e.code === 'PROD_PAYMENT_IN_STAGING'));
    check('6. Staging mengaktifkan integrasi nyata & menolak MIDTRANS_ENV=production');

    // ------------------------------------------------------------------
    // 7. Production rejects incomplete/insecure config with sanitized errors (zero secrets leaked)
    // ------------------------------------------------------------------
    const sensitiveSecret = 'SUPER_SECRET_NEVER_LEAK_999888777';
    const prodBad = validateEnvironment({
      EDUMORA_ENV_PROFILE: 'production',
      EDUMORA_DEMO_MODE: 'true',
      EDUMORA_ALLOW_TRANSITIONAL_STORAGE: 'true',
      EDUMORA_IDENTITY_KEY: 'not-a-64-hex-key',
      EDUMORA_METRICS_TOKEN: 'too-short',
      EDUMORA_S3_BUCKET: 'same-bucket',
      EDUMORA_BACKUP_S3_BUCKET: 'same-bucket',
      EDUMORA_DAPODIK_API_URL: 'http://127.0.0.1:8080/internal',
      EDUMORA_DAPODIK_TOKEN: sensitiveSecret,
    });
    assert.equal(prodBad.ok, false);
    const errCodes = new Set(prodBad.errors.map(e => e.code));
    assert.ok(errCodes.has('DEMO_FORBIDDEN_IN_PRODUCTION'));
    assert.ok(errCodes.has('PRODUCTION_REQUIRES_DATABASE'));
    assert.ok(errCodes.has('PRODUCTION_REQUIRES_RELATIONAL'));
    assert.ok(errCodes.has('TRANSITIONAL_STORAGE_FORBIDDEN'));
    assert.ok(errCodes.has('INVALID_IDENTITY_KEY'));
    assert.ok(errCodes.has('MISSING_CLAMAV_DEPENDENCY'));
    assert.ok(errCodes.has('SHARED_BACKUP_BUCKET'));
    assert.ok(errCodes.has('WEAK_METRICS_TOKEN'));
    assert.ok(errCodes.has('INVALID_DAPODIK_URL'));
    const serializedErrors = JSON.stringify(prodBad.errors);
    assert.equal(serializedErrors.includes(sensitiveSecret), false, 'Error output must never leak secret values');
    check('7. Production menolak konfigurasi tidak lengkap/tidak aman tanpa membocorkan secret');

    // ------------------------------------------------------------------
    // 8. Production never selects mock adapters
    // ------------------------------------------------------------------
    const prodMinimal = validateEnvironment({
      EDUMORA_ENV_PROFILE: 'production',
      EDUMORA_DEMO_MODE: 'false',
      DATABASE_URL: 'postgresql://edumora:pw@prod-db.internal:5432/edumora',
      EDUMORA_STORAGE_MODE: 'relational',
      EDUMORA_IDENTITY_KEY: 'c'.repeat(64),
    });
    assert.equal(prodMinimal.ok, true);
    assert.equal(prodMinimal.isDemo, false);
    const prodCapValues = Object.values(prodMinimal.capabilities);
    for (const val of prodCapValues) {
      assert.equal(
        /DEMO|MOCK/i.test(val),
        false,
        `Production capability must NEVER use mock/demo adapter, got: ${val}`
      );
    }
    assert.equal(prodMinimal.capabilities.payment, 'DISABLED');
    assert.equal(prodMinimal.capabilities.storage, 'DISABLED');
    assert.equal(prodMinimal.capabilities.antivirus, 'DISABLED');
    assert.equal(prodMinimal.capabilities.dapodik, 'DISABLED');
    assert.equal(prodMinimal.capabilities.ai, 'DISABLED');
    assert.equal(prodMinimal.capabilities.notification, 'DISABLED');
    assert.equal(resolveEnvProfile({ NODE_ENV: 'production' }), 'production');
    assert.equal(detectCapabilities('production', prodMinimal.config).database, 'POSTGRESQL');
    check('8. Production tidak pernah memilih mock/demo adapter');

    // ------------------------------------------------------------------
    // 9. Production database failure NEVER falls back to in-memory storage
    // ------------------------------------------------------------------
    process.env.EDUMORA_ENV_PROFILE = 'production';
    process.env.EDUMORA_DEMO_MODE = 'false';
    process.env.EDUMORA_STORAGE_MODE = 'relational';
    process.env.EDUMORA_IDENTITY_KEY = 'd'.repeat(64);
    delete process.env.DATABASE_URL;

    await assert.rejects(
      () => initializeStorage(),
      /Environment validation failed for production: DATABASE_URL/,
      'Missing DATABASE_URL in production must throw, never fall back to in-memory'
    );

    // Unreachable PostgreSQL host in production must also reject, never fall back to in-memory
    process.env.DATABASE_URL = 'postgresql://edumora:pw@127.0.0.1:1/edumora_unreachable';
    await assert.rejects(
      () => initializeStorage(),
      /ECONNREFUSED|connect|timeout/i,
      'Unreachable PostgreSQL in production must throw, never fall back to in-memory'
    );

    // Verify status snapshot never leaks secrets even when env vars are set
    process.env.MIDTRANS_SERVER_KEY = 'SB-Mid-server-secret-must-not-appear';
    process.env.EDUMORA_DAPODIK_TOKEN = 'dapodik-secret-must-not-appear-999';
    const snapText = JSON.stringify(getIntegrationsStatus());
    assert.equal(snapText.includes('SB-Mid-server-secret-must-not-appear'), false);
    assert.equal(snapText.includes('dapodik-secret-must-not-appear-999'), false);
    check('9. Kegagalan database pada production tidak pernah fallback ke in-memory & zero secret leak');

    console.log(`\nALL ${passed} ENVIRONMENT PROFILE & INTEGRATION TESTS PASSED.`);
  } finally {
    restoreEnv();
  }
}

main().catch(err => {
  console.error('saas-env-profiles failed:', err);
  process.exit(1);
});

import fs from 'node:fs';
import path from 'node:path';
import { apiRouter } from '../src/server/api.ts';

interface ExtractedOp {
  method: string;
  expressPath: string;
  openApiPath: string;
}

function extractRoutes(): ExtractedOp[] {
  const seen = new Set<string>();
  const ops: ExtractedOp[] = [];
  for (const layer of (apiRouter as any).stack || []) {
    if (!layer.route?.path) continue;
    const expressPath = String(layer.route.path);
    const openApiPath = expressPath.replace(/:([A-Za-z0-9_]+)/g, '{$1}');
    const methods = Object.keys(layer.route.methods || {}).filter((m) => layer.route.methods[m]);
    for (const method of methods) {
      const m = method.toLowerCase();
      const key = `${m.toUpperCase()} ${expressPath}`;
      if (seen.has(key)) continue;
      seen.add(key);
      ops.push({ method: m, expressPath, openApiPath });
    }
  }
  ops.sort((a, b) => a.openApiPath.localeCompare(b.openApiPath) || a.method.localeCompare(b.method));
  return ops;
}

function tagFor(openApiPath: string): string {
  if (openApiPath.startsWith('/saas/platform/')) return 'Platform Control Center';
  if (openApiPath.startsWith('/saas/')) return 'SaaS & Tenant';
  if (openApiPath.startsWith('/auth/')) return 'Identity & Auth';
  if (openApiPath.startsWith('/ai/')) return 'Edumora AI';
  if (openApiPath.startsWith('/public/')) return 'Public Site';
  if (openApiPath.startsWith('/payments/')) return 'Payments';
  if (openApiPath.startsWith('/parent-portal/')) return 'Parent Portal';
  if (openApiPath.startsWith('/student-portal/')) return 'Student Portal';
  if (openApiPath.startsWith('/teacher-portal/')) return 'Teacher Portal';
  const match = openApiPath.match(/^\/schools\/\{schoolId\}\/([^/]+)/);
  if (match) return `School · ${match[1]}`;
  return 'Core';
}

function buildSpec() {
  const ops = extractRoutes();
  const paths: Record<string, Record<string, unknown>> = {};
  for (const op of ops) {
    paths[op.openApiPath] ||= {};
    const paramNames = Array.from(op.openApiPath.matchAll(/\{([A-Za-z0-9_]+)\}/g)).map((m) => m[1]);
    const isPublic =
      op.openApiPath.startsWith('/public/') ||
      op.openApiPath === '/auth/login' ||
      op.openApiPath === '/auth/config' ||
      op.openApiPath === '/saas/register' ||
      op.openApiPath === '/saas/plans' ||
      op.openApiPath === '/saas/webhooks/midtrans';
    paths[op.openApiPath][op.method] = {
      tags: [tagFor(op.openApiPath)],
      summary: `${op.method.toUpperCase()} ${op.openApiPath}`,
      ...(isPublic ? { security: [] } : { security: [{ bearerAuth: [] }] }),
      ...(paramNames.length
        ? {
            parameters: paramNames.map((name) => ({
              name,
              in: 'path',
              required: true,
              schema: { type: 'string' },
            })),
          }
        : {}),
      responses: {
        '200': { description: 'OK' },
        ...(isPublic ? {} : { '401': { description: 'Unauthorized' }, '403': { description: 'Forbidden' } }),
      },
    };
  }
  return {
    openapi: '3.1.0',
    info: {
      title: 'Edumora SaaS API',
      version: '14.0.0',
      description: 'Auto-generated from live Express apiRouter.stack. Do not edit manually; run `npx tsx scripts/generate-openapi.ts`.',
    },
    servers: [{ url: '/api/v1' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer' },
      },
    },
    paths,
  };
}

const outPath = path.resolve('docs/openapi.json');
const spec = buildSpec();
const json = JSON.stringify(spec, null, 2) + '\n';
const opCount = Object.values(spec.paths).reduce((n, p) => n + Object.keys(p).length, 0);

if (process.argv.includes('--check')) {
  if (!fs.existsSync(outPath)) {
    console.error('OPENAPI_MISSING: docs/openapi.json does not exist. Run `npx tsx scripts/generate-openapi.ts`.');
    process.exit(1);
  }
  const existing = fs.readFileSync(outPath, 'utf8');
  if (existing !== json) {
    console.error('OPENAPI_DRIFT: docs/openapi.json is out of sync with apiRouter.stack. Run `npx tsx scripts/generate-openapi.ts`.');
    process.exit(1);
  }
  console.log(`PASS OpenAPI contract in sync (${Object.keys(spec.paths).length} paths, ${opCount} operations).`);
} else {
  fs.writeFileSync(outPath, json, 'utf8');
  console.log(`Wrote docs/openapi.json (${Object.keys(spec.paths).length} paths, ${opCount} operations).`);
}

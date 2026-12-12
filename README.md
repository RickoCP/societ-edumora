# Edumora — The Complete Education Operating System

> **Enterprise multi-tenant education management SaaS platform uniting foundation, school, teachers, students, parents, staff, and public services.**

[![Status](https://img.shields.io/badge/status-active--development-blue.svg)](#)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x%20Strict-blue)](#)
[![Architecture](https://img.shields.io/badge/architecture-modular--monolith-green)](#)
[![Scope](https://img.shields.io/badge/modules-50%20master%20modules-indigo)](#)

---

## 1. Quick Start & Environment Profiles

Edumora supports **three isolated environment profiles** validated centrally via Zod in `src/server/env.ts` without removing or weakening any SaaS infrastructure:

| Profile | Template File | Purpose | Core Requirement |
|---|---|---|---|
| **Preview / Demo** | `.env.example` / `.env.preview.example` | Google AI Studio Preview & product demonstrations | Only `EDUMORA_DEMO_MODE=true` (optional `GEMINI_API_KEY`) |
| **Staging / UAT** | `.env.staging.example` | Integration testing, migrations, sandbox payment & tenant isolation | PostgreSQL 17 (`EDUMORA_STORAGE_MODE=relational`), Midtrans **sandbox** only |
| **Production** | `.env.production.example` | Live multi-tenant customer deployments | Strict fail-closed validation, PostgreSQL 17 RLS, `EDUMORA_IDENTITY_KEY`, zero mock/demo fallbacks |

### A. Running in Google AI Studio Preview (Demo Mode)
No external database, Redis, S3, ClamAV, Midtrans, SSO, or Dapodik credentials are required:
```bash
EDUMORA_DEMO_MODE=true
# Optional: GEMINI_API_KEY is injected automatically via AI Studio Secrets when available
```
- Uses isolated synthetic data (8 demo roles: Super Admin, Admin Yayasan, Kepala Sekolah, Staf TU, Wali Kelas, Orang Tua, Siswa SD, Tenant B Mandiri).
- Displays a clear **Mode Demo · Data Sintetis** badge in the header and login screen.
- Never enter real student records or live payment data in preview mode.

### B. Local Development
```bash
# 1. Install dependencies
npm install

# 2. Copy preview environment template (or .env.staging.example for local Postgres/Redis)
cp .env.example .env

# 3. Start full-stack Express + Vite dev server on port 3000
npm run dev

# 4. Run automated verification
npm run lint
EDUMORA_DEMO_MODE=true npm test
node tests/saas-env-profiles.ts
```
Access the application at `http://localhost:3000`.

### C. Staging Deployment (Integration Testing & UAT)
```bash
cp .env.staging.example .env
# Fill PostgreSQL, Redis, Midtrans Sandbox, S3 staging bucket, ClamAV, etc.
docker compose -f compose.staging.yml up -d
npx tsx scripts/migrate.ts
npx tsx scripts/preflight.ts
npm run build && npm start
```
- `MIDTRANS_ENV=production` is **strictly blocked** on the `staging` profile (`PROD_PAYMENT_IN_STAGING`).
- External integrations without credentials fail closed (`503`) rather than pretending to succeed.

### D. Production Deployment
```bash
cp .env.production.example .env
# Populate real secrets via Secret Manager / Cloud Run / Kubernetes Secrets
npx tsx scripts/migrate.ts
npx tsx scripts/preflight.ts --strict
npm run build && npm start
```
- `EDUMORA_DEMO_MODE=true` and `EDUMORA_ALLOW_TRANSITIONAL_STORAGE=true` are **strictly rejected**.
- Database startup failure throws immediately and **never** falls back to in-memory storage.
- Mock/demo adapters are completely disabled across payment, storage, antivirus, Dapodik, AI, and notifications.

---

## 2. Environment Variable Matrix (Required vs Optional)

| Domain | Environment Variables | Preview / Demo | Staging | Production |
|---|---|---|---|---|
| **Runtime Profile** | `EDUMORA_ENV_PROFILE`, `EDUMORA_DEMO_MODE`, `PORT` | `EDUMORA_DEMO_MODE=true` | `EDUMORA_ENV_PROFILE=staging`, `EDUMORA_DEMO_MODE=false` | `EDUMORA_ENV_PROFILE=production`, `EDUMORA_DEMO_MODE=false` |
| **PostgreSQL (Schema v13, 108 tables, RLS)** | `DATABASE_URL`, `EDUMORA_STORAGE_MODE`, `EDUMORA_RUNTIME_DB_ROLE`, `EDUMORA_SCHEMA_MANAGED` | Optional (in-memory demo) | **Required** (`relational`) | **Required** (`relational`, managed role) |
| **Redis (Distributed Rate Limit & Coordination)** | `REDIS_URL` | Optional (local limiter) | Recommended | Recommended (multi-instance) |
| **Midtrans Billing** | `MIDTRANS_ENV`, `MIDTRANS_SERVER_KEY` | Optional (`MOCK_DEMO`) | Optional (`sandbox` only) | Optional (`production`, fail-closed `503` if unset) |
| **S3 Storage & ClamAV** | `EDUMORA_S3_BUCKET`, `EDUMORA_S3_REGION`, `EDUMORA_S3_ENDPOINT`, `CLAMAV_HOST`, `CLAMAV_PORT` | Optional (`DEMO_STORAGE` + EICAR check) | Paired (`CLAMAV_HOST` required with S3) | Paired & Private bucket (`503` if unset) |
| **Identity & MFA** | `EDUMORA_IDENTITY_KEY` (64-hex), `EDUMORA_EMAIL_WEBHOOK_URL`, `EDUMORA_EMAIL_WEBHOOK_SECRET` | Optional | Recommended | **`EDUMORA_IDENTITY_KEY` Required** |
| **Enterprise SSO / OIDC** | `EDUMORA_SSO_ISSUER`, `CLIENT_ID`, `PUBLIC_KEY`, `AUTHORIZATION_URL`, `TOKEN_URL`, `REDIRECT_URI` | Optional | Optional (all-or-none HTTPS) | Optional (all-or-none HTTPS + PKCE) |
| **Dapodik Kemendikbud** | `EDUMORA_DAPODIK_API_URL`, `EDUMORA_DAPODIK_TOKEN` | Optional (`DEMO_SIMULATED`) | Optional (public HTTPS, min 16 char token) | Optional (public HTTPS, SSRF-guarded) |
| **Gemini AI & pgvector** | `GEMINI_API_KEY`, `EDUMORA_AI_MODEL`, `EDUMORA_VECTOR_ENABLED`, `EDUMORA_EMBEDDING_MODEL` | Optional (`GEMINI_API_KEY` activates real Gemini) | Optional (paired with `EDUMORA_AI_MODEL`) | Optional (paired with `EDUMORA_AI_MODEL`) |
| **Notifications (Email / WA / Push)** | `EDUMORA_{EMAIL,WHATSAPP,PUSH}_DELIVERY_URL`, `_SECRET` | Optional (demo outbox) | Optional (public HTTPS + HMAC secret) | Optional (public HTTPS + HMAC secret) |
| **Backup & DR** | `EDUMORA_BACKUP_KEY` (64-hex, distinct), `EDUMORA_BACKUP_S3_BUCKET`, `EDUMORA_BACKUP_DIRECTORY` | Optional | Recommended | Recommended (isolated bucket from media) |
| **Monitoring & Domains** | `EDUMORA_METRICS_TOKEN` (>=32 chars), `EDUMORA_PLATFORM_HOST`, `EDUMORA_CUSTOM_DOMAIN_ROUTING` | Optional | Recommended | Recommended (`/api/metrics` Bearer protected) |

---

## 3. Super Admin Integration Management

Super Admins (`PLATFORM_SUPER_ADMIN`) have a dedicated **Manajemen Integrasi & Infrastruktur SaaS** panel inside **Platform Control Center** monitoring all **14 integrations**:
`PostgreSQL`, `Redis`, `Midtrans`, `S3 Object Storage`, `ClamAV`, `SSO / OIDC`, `Dapodik Kemendikbud`, `Gemini AI`, `pgvector`, `Email`, `WhatsApp`, `Push Notification`, `Backup & Disaster Recovery`, and `Monitoring & Metrics`.

- **Health Statuses:** `Connected`, `Demo Mode`, `Not Configured`, `Degraded`, `Error`.
- **Actions:** Per-integration **Test Connection** (`POST /api/v1/saas/integrations/:id/test`) and global **Health Check** (`POST /api/v1/saas/integrations/health-check`).
- **Diagnostics:** Last successful connection, last synchronization, latency (ms), bounded sanitized error history, step-by-step configuration guide, and integration audit log.
- **Secret Protection:** Only environment variable *names* and sanitized statuses are exposed; credential values are never returned in API responses, error messages, logs, or frontend bundles.

---

## 4. Security & Secret Management Guidelines

1. **Never commit real credentials** to `.env*` files or version control. Inject secrets via Google AI Studio Secrets (preview), Cloud Run Secret Manager, Vault, or Kubernetes Secrets.
2. **Placeholders are treated as unconfigured:** values like `MY_*`, `YOUR_*`, `CHANGE_ME`, `REPLACE_ME`, or empty strings are normalized to `undefined` by `src/server/env.ts`.
3. **Separate cryptographic keys and buckets:** `EDUMORA_BACKUP_KEY` must differ from `EDUMORA_IDENTITY_KEY`, and `EDUMORA_BACKUP_S3_BUCKET` must be isolated from `EDUMORA_S3_BUCKET`.
4. **SSRF & Transport hardening:** all external webhook, SSO, notification, and Dapodik endpoints enforce public HTTPS URLs (blocking private IP ranges and localhost).

---

## 5. Architecture & 50 Master Modules

Edumora is engineered as an **Event-Driven Modular Monolith** in strict TypeScript:
- **Server Runtime:** Node.js + Express with strict `zod` validation, PostgreSQL 17 Schema v8 (94 domain tables) with Row-Level Security, per-tenant advisory locks, Redis distributed rate limiting, and append-only audit trail.
- **Client Runtime:** React 19 + Vite + Tailwind CSS v4, responsive mobile-first layouts, PWA with encrypted 72-hour offline attendance vault.

All 50 master modules (`M01`–`M50`) are tracked in `docs/FEATURE_REGISTRY.md` and `docs/SAAS_MODULE_AUDIT.md`:

| Category | Modules |
|---|---|
| **SaaS & Identity** | M01 Platform SaaS, M02 Yayasan Management, M03 IAM & Security, M04 School Master Data |
| **Academic & SIS** | M05 Student Information System, M06 Academic Scheduling, M07 Smart Attendance, M08 Grade & Digital Report Card, M09 LMS, M10 CBT & Examination |
| **Finance & Commerce** | M11 School Finance, M12 Digital Student Wallet, M13 Smart Canteen POS, M14 Smart Student Card, M40 Scholarship, M41 Cooperative Marketplace |
| **Admissions, HR & Ops** | M15 PPDB Admissions, M16 HR & Payroll, M17 Library Management, M18 Asset & Inventory, M19 Counseling & BK, M42 Facility Booking |
| **Portals & Comms** | M20 Communication Center, M21 Parent Portal, M22 Student Portal, M23 Teacher Portal, M24 School Website Builder & CMS, M38 Parent Engagement |
| **Services & Safety** | M25 School Events, M26 Transportation, M27 UKS Health, M35 Emergency Management, M36 Anti-Bullying & Wellbeing, M37 Inclusive Education |
| **Pedagogy & Talent** | M31 Adaptive Learning, M32 Digital Portfolio, M33 STEM & Project Lab, M34 Teacher Professional Dev, M39 Alumni & Career Center |
| **Governance & AI** | M28 Analytics & Reports, M29 Edumora AI, M30 Automation Engine, M43 Accreditation QA, M44 Strategic Budgeting, M45 Document & Approval, M46 Privacy Governance, M47 AI Knowledge Hub, M48 Early Warning System, M49 Offline-First Education, M50 Integration Marketplace |

---

## 6. Documentation Index & Verification

- [Release Backlog & Status Matrix](docs/BACKLOG_SAAS.md)
- [50-Module Audit](docs/SAAS_MODULE_AUDIT.md)
- [Relational Staging Operations](docs/SAAS_RELATIONAL_OPERATIONS.md)
- [SaaS Transformation & Guardrails](docs/SAAS_TRANSFORMATION.md)
- [AI Studio Handover](docs/AI_STUDIO_HANDOVER.md)
- [Architecture](docs/ARCHITECTURE.md) · [ERD](docs/ERD.md) · [API Spec](docs/API_SPEC.md) · [RBAC Matrix](docs/RBAC_MATRIX.md) · [Tenant Isolation](docs/TENANT_ISOLATION.md)

> Development/preview mode is not production approval. Do not enable live payments or real student data until staging PostgreSQL + pgvector, external provider credentials, DNS/TLS, backup restore drills, and security release gates are verified.

### Edumora Move (M26)

Smart Pickup dan School Shuttle: [panduan operasional, keamanan, migrasi, dan pengujian](docs/EDUMORA_MOVE.md).

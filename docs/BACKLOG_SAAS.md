# Edumora SaaS — Release Backlog & Status Matrix

Status taxonomy used consistently across this backlog:
- **`Implemented`** — Code, schema, validation, and security guards are in place on the repository branch.
- **`Tested`** — Covered by automated tests executed and passing in this workspace/CI.
- **`Demo only`** — Runs with isolated synthetic demo data (`EDUMORA_DEMO_MODE=true`); fail-closed in production without real provider credentials.
- **`Integration pending`** — Adapter contract and fail-closed guards exist, awaiting live/sandbox external credentials, DNS/TLS, or staging infrastructure verification.
- **`Production ready`** — Fully certified for live student data and real payments after staging, security, legal, and provider sign-off. *(None currently certified for live rollout until staging/provider gates pass.)*

Keep the existing 50-module product scope (M01–M50) and PostgreSQL 17 Schema v8 (94 tables).

| Priority | Item | Status | Verification & Release Condition |
|---|---|---|---|
| P0 | Tenant provisioning, role/plan/quotas, tenant-aware access | `Implemented` · `Tested` | 8 demo roles (incl. `SCHOOL_ADMIN` / Staf TU) seeded; UI navigation aligned 1:1 with backend RBAC; **121 school endpoint/method combos** verified against unauthenticated & cross-tenant access (**242 assertions**), **89 BASIC plan denials**, **321 role denials** |
| P0 | PostgreSQL 17 Schema v8 (94 tables), RLS & per-tenant concurrency | `Implemented` · `Integration pending` (local PG) | 28 direct-SQL school list endpoints + 55 GET routes hydrated with aggregate-scoped queries (incl. `/saas/integrations/status`, `/teacher-portal/me`, `/student-portal/me`, `/parent-portal/my-children`); `saas-postgres.ts` & `saas-relational.ts` wired in CI (local sandbox lacks Postgres server) |
| P0 | Account setup, verification, invitation, recovery, MFA | `Implemented` · `Tested` · `Integration pending` | Verified in `tests/saas-identity.ts`; requires live SMTP/email sandbox credentials before production |
| P0 | Subscription, billing, proration, add-ons, refunds, reconciliation | `Implemented` · `Tested` · `Integration pending` | Verified in `tests/saas-billing-quote.ts`, `tests/saas-addons-media-usage.ts`, `tests/saas-p03.ts`; live Midtrans sandbox/production webhook & reconciliation pending credentials |
| P0 | Secure production configuration, 3 environment profiles & preflight | `Implemented` · `Tested` | Centralized Zod validation in `src/server/env.ts` (`preview`, `staging`, `production`), minimal `.env.example` for AI Studio Preview + `.env.{preview,staging,production}.example`; strict production fail-closed guard (no in-memory or mock fallback); staging rejects `MIDTRANS_ENV=production`; `scripts/preflight.ts` refactored and tested via `tests/saas-env-profiles.ts` |
| P1 | Published website (M24), PPDB (M15), custom domains | `Implemented` · `Tested` · `Integration pending` | Verified in `tests/saas-public-site.ts` & `tests/saas-governance.ts`; live DNS TXT verification & TLS edge routing pending staging |
| P1 | Monitoring, notification worker & 14-integration Super Admin management | `Implemented` · `Tested` · `Integration pending` | `GET /api/v1/saas/integrations/status`, `POST /api/v1/saas/integrations/:id/test`, `POST /api/v1/saas/integrations/health-check` + `IntegrationManagementPanel` monitor all 14 integrations (`Connected`, `Demo Mode`, `Not Configured`, `Degraded`, `Error`), telemetry, error history, config guides, and audit logs with zero secret exposure |
| P1 | UU PDP privacy requests, own-account export & access revocation | `Implemented` · `Tested` · `Integration pending` | Workflow, export & inline confirmation tested (`tests/saas-governance.ts`, `tests/saas-p03.ts`); school-record retention policy & legal review pending |
| P1 | Secure document storage, magic-byte & ClamAV scan (M45) | `Implemented` · `Tested` · `Integration pending` | Explicit Demo Storage + EICAR/magic-byte Demo Antivirus adapter strictly in preview mode; fail-closed (`503`) in staging/production without S3 & ClamAV (`tests/saas-media.ts`, `tests/saas-addons-media-usage.ts`, `tests/saas-env-profiles.ts`) |
| P1 | Backup, retention & off-site DR scripts | `Implemented` · `Integration pending` | Encrypted restore, retention & off-site S3 scripts in `scripts/`; scheduled staging restore drill pending |
| P1 | School events & extracurriculars (M25) | `Implemented` · `Tested` · `Demo only` (paid tickets) | Creation, consent, conflict detection, reschedule re-consent, ICS export & 15-min demo ticket hold verified (`tests/saas-events.ts`, `tests/saas-next.ts`); real school merchant payment pending |
| P2 | 50-Module CRUD completion & audit | `Implemented` · `Tested` | Restored & hardened 16 CRUD endpoints (Books C/U/D + active-loan `409`, Assets U/D, Canteen Items C/U/D, HR Employees C/U/D + duplicate NIP `409`, Facility Reserve Delete, Students Patch, Timetables/Announcements/LMS Delete) + dedicated M23 Teacher Portal (`GET /teacher-portal/me` + `TeacherPortalPanel`); all verified in `tests/saas-crud-audit.ts` |
| P2 | School finance / wallet / smart canteen (M11–M13) | `Implemented` · `Demo only` · `Integration pending` | Catalog CRUD & demo wallet/POS flows tested; real payment gateway/e-wallet settlement intentionally blocked (`503`) outside demo mode until regulated sandbox partner is configured |
| P2 | AI/RAG (`@google/genai`), pgvector (M29/M47) & Dapodik adapter (M50) | `Implemented` · `Tested` · `Integration pending` | Role-scoped RAG + lexical fallback + token budget ledger verified (`tests/saas-knowledge.ts`); real HTTPS Dapodik adapter with SSRF guard + `Idempotency-Key` + honest `DEMO_SIMULATED` labeling verified (`tests/saas-crud-audit.ts`); live Gemini API key, pgvector CI run & official Dapodik/WA/Push credentials pending |
| P2 | Multi-instance deployment & concurrency | `Implemented` · `Tested` · `Integration pending` | `compose.multi-instance.yml`, `compose.staging.yml`, `infra/nginx-staging.conf` supplied; 24x parallel multi-tenant isolation verified in `tests/saas-crud-audit.ts`; multi-node staging k6 load test pending |
| P3 | Enterprise SSO (OIDC PKCE), encrypted offline vault, analytics & dedicated cell | `Implemented` · `Tested` · `Integration pending` | Browser OIDC PKCE + pinned RSA key, 72h AES-GCM offline attendance vault, live aggregate analytics CSV & dedicated cell guard verified (`tests/saas-next.ts`); live IdP/JWKS rotation, control-plane DB routing & native mobile packaging pending |
| P3 | UI/UX audit & responsive polish | `Implemented` · `Tested` | Upgraded `SaaSPanel`, `IntegrationManagementPanel`, `TenantLogin` (8-role synthetic demo switcher), `EnterpriseLogin`, `AnalyticsPanel`, `EventsPanel`, `KnowledgePanel`, `MediaPanel`, `TeacherPortalPanel` (M23), plus top header Demo Mode indicator with preserved Playwright selectors |

## Release Gate
- **No real student data and no real-money transactions** until staging PostgreSQL + pgvector, live/sandbox payment & notification providers, TLS/DNS custom domains, Playwright CI, and UU PDP privacy compliance sign-offs are completed.

## Verification Log (Latest Session)
- `npm run lint` (`tsc --noEmit`): **PASS**
- `EDUMORA_DEMO_MODE=true npm test`: **PASS** (`68 PASSED, 0 FAILED` + `68` SaaS HTTP & payment state checks)
- All 14 standalone SaaS test suites (`saas-identity`, `saas-public-site`, `saas-media`, `saas-governance`, `saas-events`, `saas-knowledge`, `saas-billing-quote`, `saas-monitoring`, `saas-route-security`, `saas-addons-media-usage`, `saas-p03`, `saas-next`, `saas-crud-audit`, `saas-env-profiles`): **PASS**
- `npm run build`: **PASS**
- Playwright Chromium browser E2E (`tests/browser/saas.spec.ts`): **PASS** (`4 passed`: owner workspace/billing/privacy/logout, school admin events creation, mobile platform operations panel, school analytics & encrypted offline vault)
- PostgreSQL integration tests (`saas-postgres.ts`, `saas-relational.ts`): wired in `.github/workflows/saas-quality.yml` (includes `tests/saas-crud-audit.ts` & `tests/saas-env-profiles.ts`); local sandbox container does not have PostgreSQL service installed.

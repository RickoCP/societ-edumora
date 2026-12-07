# Edumora SaaS transformation — historical compatibility milestone

> Historical baseline only. The current implementation is relational PostgreSQL schema v8 with RLS; use [BACKLOG_SAAS.md](BACKLOG_SAAS.md), [SAAS_RELATIONAL_OPERATIONS.md](SAAS_RELATIONAL_OPERATIONS.md), and [AI_STUDIO_HANDOVER.md](AI_STUDIO_HANDOVER.md) for current release guidance. The earlier JSONB status and historical backlog below are superseded.
Base: main fa741081. All 50 module entries and existing views are retained.
This is **not approved for production student data**. The PostgreSQL adapter is an explicitly opted-in JSONB compatibility bridge, not the final relational migration or database-enforced tenant isolation.

## Implemented
- Scoped authenticated request guards for school, tenant, role, class, selected object references; strict context switch; parent/student ownership; no demo fallback student.
- scrypt salted password digests; hashed, revocable session tokens; production bootstrap with an explicit platform admin; no implicit Cloud Run demo mode.
- SaaS control panel and login/registration; plans BASIC/PRO/FOUNDATION/ENTERPRISE, module entitlement mapping, school/student/user/AI request quotas, trial and suspension, platform tenant provisioning, support tickets.
- SaaS billing separated from school finance, Midtrans Snap checkout and provider-confirmed status reconciliation/webhook, replay-safe settlement, expiry/cancel/refund/chargeback review. Real school payment, wallet, external connector and broadcast simulation are intentionally blocked outside demo.
- Tenant school setup, academic years, classrooms, member creation, student batch import preview/commit and tenant-scoped JSON export API and owner UI; branding config. Main navigation is filtered by plan at tab granularity, and school/student class choices are refreshed using actual tenant data.
- PostgreSQL JSONB persistence with transaction row lock and shared hashed session data; staging Docker Compose, CI with PostgreSQL service.
- Existing 68 assertions plus 68 HTTP security and SaaS checks, including tenant school setup/import. PostgreSQL 17.12 integration passed restart, hashed session persistence, concurrent quota checks, and encrypted backup/restore locally. No production deployment.

## Local
Node 24+. npm ci; npm run lint; npm test; npm run build. For demo: EDUMORA_DEMO_MODE=true npm start after build (or npm run dev).
For private staging: configure DATABASE_URL, EDUMORA_ALLOW_TRANSITIONAL_STORAGE=true, EDUMORA_DEMO_MODE=false, initial EDUMORA_ADMIN_EMAIL and EDUMORA_ADMIN_PASSWORD. Keep EDUMORA_SELF_SIGNUP=false until verified email onboarding is built. Start with empty database; never switch a demo database into production.
Use `compose.staging.yml` with supplied secrets, not example credentials. Redis container is reserved for subsequent distributed rate limiting/queue adapters; the current implementation does not use Redis.
Midtrans sandbox must have its notification URL configured to /api/v1/saas/webhooks/midtrans. Never set MIDTRANS_ENV=production before sandbox review. Default no key: returns 503, not fake success.

## Release blockers (not complete)
- P0: replace compatibility bridge with normalized relational tables, scoped repository queries, composite FKs, database RLS and non-bypass role. Snapshot adapter is globally serialized and cannot meet production scale or per-tenant RLS; migration and concurrency/load verification required.
- P0: audit each of all 50 modules against actual API, DB, UI, permissions and invariants; more object-level checks, full schema validation, finance ledger transactions, CBT timing and privacy, security pen test. Role policy is intentionally conservative where ownership is not modeled. Conferencing requires guardian IDs. Implement tenant membership invitations, email verification/reset, MFA/SSO; test multi-role flows. Complete frontend per-action entitlement matrix for all 50 modules; tab-level navigation alone is not sufficient.
- P1: billing plan versioning, annual plans/proration/add-ons, retry/recovery of ambiguous checkout, scheduled reconciliation, manual finance review, real school fees gateway, licensed stored value partner; verify Midtrans sandbox/production credentials and policies.
- P1: implement secure object storage, virus scanning, media and file quotas, custom-domain DNS ownership/TLS, school site renderer/public admissions, import Excel and export all linked records, full white-label rendering, support SLA, privacy/consent/export/deletion workflows. Current export is a scoped JSON baseline not complete mandatory data portability.
- P2: external notification service/queue, integration providers with credentials and official access, AI RAG/pgvector and measured token budgets, Redis distributed limits/session cache if needed, observability, automated backup retention, off-site replication and disaster recovery monitoring, browser E2E/accessibility, k6 peak scenarios, multi-instance test beyond serialized bridge, pilot school.
- P3: enterprise dedicated database, integrations marketplace, mobile stores, advanced analytics and offline-first.
No credentials, real school data, provider calls or production deployments were performed for this change.

## Encrypted staging backup and restore
The compatibility bridge can be backed up as an authenticated AES-256-GCM snapshot (file mode 0600, refuses overwrite). Use a secret manager for the 32-byte key (hex) and independent encrypted off-site storage. It contains all tenant records; restrict access to trusted operators. This is not a backup of external services, file objects or the future relational schema.

1. Set DATABASE_URL and EDUMORA_ALLOW_TRANSITIONAL_STORAGE=true for staging, and EDUMORA_BACKUP_KEY using a separately generated key.
2. Run `node scripts/staging-backup.ts backup /secure/location/edumora-YYYYMMDD.enc`. Copy the encrypted artifact to restricted off-site storage.
3. To restore, create a separate empty database, stop app instances targeting that database, use its DATABASE_URL and set EDUMORA_CONFIRM_EMPTY_RESTORE=true.
4. Run `node scripts/staging-backup.ts restore /secure/location/edumora-YYYYMMDD.enc`. Restore refuses existing tables, clears all sessions, and verifies ciphertext integrity. Do not restore over a live database.
5. Start staging against the restored database; validate tenant counts, login, entitlement, and business records before approving recovery.

Proposed staging retention: daily 14 days, weekly 8 weeks, monthly 6 months, adjusted to contractual retention and privacy obligations. Automating schedules, retention deletion, secret rotation, point-in-time recovery, off-site replication and RPO/RTO monitoring remains a production task.

Relational staging migration and operations: [SAAS_RELATIONAL_OPERATIONS.md](SAAS_RELATIONAL_OPERATIONS.md). This supersedes the bridge-only status above; the compatibility adapter is retained.

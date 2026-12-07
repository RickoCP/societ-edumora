# SaaS relational staging and operations
## Migration
Use PostgreSQL 17 with database owner capable of schema/role creation in **private staging**. Back up the legacy database first. Set EDUMORA_STORAGE_MODE=relational. Initialization creates 94 typed entity tables (schema version 8) in schema edumora (including identity and email queues); migrations from the old snapshot run in one transaction and retain the original snapshot read-only as a recovery source. Reopening relational data with the legacy mode is refused. Primary keys, tenant/school composite foreign keys, core user/class/guardian links and uniqueness are enforced. No automatic destructive migration or schema downgrade. Fields absent from the catalog are rejected; resolve any invalid historical records explicitly, never silently discard them.

Tenant-data requests read/write using a NOLOGIN NOSUPERUSER NOBYPASSRLS role with tenant context determined exclusively from the hashed session. Test queries directly with that role. Identity, platform provisioning and provider callbacks use a dedicated NOLOGIN NOSUPERUSER NOBYPASSRLS control-plane role with DML only. Managed runtime uses a separate NOINHERIT non-owner login; no migration credential in the app process. Legacy handlers hydrate isolated request-local entity arrays. Tenant-data transactions acquire a shared control-plane lock plus a per-tenant lock; privileged control-plane requests/worker acquire the exclusive lock. Different tenant requests can run concurrently, verified by the PostgreSQL barrier test. Direct queries replacing array hydration are still needed. This is a material relational migration, **not final production-grade domain repository design**, and full per-object authorization coverage remains a release blocker. Do not use real student data until full security/scale audit.

## Identity and worker
Configure EDUMORA_IDENTITY_KEY with a random 32-byte hexadecimal key. For email delivery configure EDUMORA_EMAIL_WEBHOOK_URL (HTTPS) and EDUMORA_EMAIL_WEBHOOK_SECRET; do not enable public signup until the end-to-end email path is tested. The worker delivers JSON {recipient,template,token,kind} to an operator-controlled transactional email adapter, with bearer auth and Idempotency-Key. Adapter must deduplicate and send the appropriate email, never log private tokens. Jobs use bounded exponential retry, ciphertext at rest and are erased on successful delivery. No external provider is configured automatically. QA must test real email transport. For existing accounts, EDUMORA_REQUIRE_VERIFIED_EMAIL=true requires verified accounts; migrate admin identities first. MFA uses TOTP with encrypted secret, single-use recovery codes and session revocation after enabling.

Run `node scripts/ops-worker.ts` or compose worker. `--once` processes one bounded tick. It checks expired subscriptions, cleans expired sessions/challenges, sends one queued email and reconciles one payment when credentials configured. Redis distributed auth rate limiting is enabled by REDIS_URL; unavailable Redis fails closed for protected auth endpoints. Standalone local dev falls back to in-memory limiter. Configure trust proxy hops only behind a trusted proxy with overwritten forwarding headers.

## Billing
Invoice captures price and duration at checkout, plus plan version; monthly (30 days) and annual (365 days) supported, with conservative upgrade proration for a single traceable paid period. Ambiguous provider responses preserve the invoice and mark checkout UNKNOWN rather than minting another order. Platform and tenant can reconcile; provider confirmed states only. Refund/chargeback/review rules remain. Production Midtrans integration requires sandbox test and reconciliation of pending checkout recovery. Add-ons, complex stacked-period proration and school fees provider workflow still pending.

## Backup
Relational mode supports the existing AES-256-GCM staging script; snapshot includes all typed collections. Restore to an empty database only, invalidates sessions and clears unfulfilled identity tokens and mail jobs. Keep credentials and key outside source control. Test recovery before production.

## Validation
Run npm run lint, npm test, node tests/saas-identity.ts, npm run build, and node tests/saas-relational.ts on empty PostgreSQL with staging credentials. Repeat with EDUMORA_TEST_LEGACY_MIGRATION=true on another empty database. Tests cover table count, migration, role RLS read/write, school onboarding and isolation. Worker and relational backup restoration also checked. The previous bridge test remains for backward compatibility.


## Public school site and media
Published school sites render at /api/v1/public/sites/:tenantSlug/:schoolId. HTML text is escaped and CSP constrains browser execution. PPDB public form requires affirmative guardian consent, an active M15 entitlement, published website, open period, remaining capacity and duplicate NISN checks. Custom-domain claims support DNS TXT verification; an optional host routing mode serves verified claims only; TLS issuance and live DNS testing still require infrastructure. Current consent check and request tracking are not a full privacy-governance system.

Media is scoped to tenant and school, M45 and permitted admin roles. Uploads validate PDF/PNG/JPEG signatures, maximum 5 MB and tier storage quota, scan via ClamAV INSTREAM and persist to private S3-compatible object storage with AES256 server-side encryption. Downloads verify SHA-256 integrity. Configure bucket/IAM credentials and actual ClamAV; failure is closed. Unit tests exercise the scanner protocol via mock, not a live antivirus or S3. Backup/restore of external bucket objects, cleanup of orphaned objects and deletion/retention governance remain separate tasks.

See static 50-module inventory in SAAS_MODULE_AUDIT.md. It is not an E2E audit and does not attest complete business functionality.

## Governance, events and staging
Privacy requests track requester, category, review state and audit history; fulfillment, legal review and retention policy require operational procedures. Custom-domain ownership is verified using DNS TXT challenges, without enabling routing or TLS. Basic M25 event registration checks school scope, entitlement, available capacity and guardian consent. Attendance and cancellation supported; paid ticketing remains pending.

Run node tests/saas-governance.ts and node tests/saas-events.ts. For encrypted scheduled backups run node scripts/backup-retention.ts with EDUMORA_BACKUP_DIRECTORY and EDUMORA_BACKUP_RETENTION_DAYS; pruning is dry-run unless EDUMORA_BACKUP_PRUNE=true. Off-site copies and restoration drills must be scheduled separately.

The compose.multi-instance.yml overlay and infra/nginx-staging.conf provide a two-instance reverse-proxy staging configuration; verify with Docker Compose before release. Use tests/load/tenant-isolation.js with k6 in staging: supply test tenant tokens and school IDs per script. No multi-instance container/load-run or real TLS verification claimed.

## Managed deployment and least privilege
Provision a separate PostgreSQL LOGIN NOINHERIT NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE account through your secure DB administration workflow. Set DATABASE_URL to that login, EDUMORA_RUNTIME_DB_ROLE to its name, and EDUMORA_MIGRATION_DATABASE_URL to the owner connection in a separate trusted migration job. Run node scripts/migrate.ts with EDUMORA_STORAGE_MODE=relational. Remove the migration URL and set EDUMORA_SCHEMA_MANAGED=true for app and worker. Runtime rejects a schema version other than 6. PostgreSQL integration tests exercised a real separate login, denied DDL, and denied unauthenticated bare-role reads. The control role has broad DML by design; do not expose it to arbitrary SQL or clients. Events use an explicit aggregate read/write collection set; remaining legacy handlers still hydrate scoped arrays.

## Billing quotes and knowledge
The upgrade credit is computed server-side against a single settled invoice with traceable remaining period. Ambiguous legacy/stacked periods require manual review; downgrades wait until expiry. Settlement checks the original subscription snapshot. This is not an accounting or settlement certification. AI retrieval uses bounded lexical scoring over documents with tenant/school/role checks; configured providers receive up to four excerpts and 1200 output tokens. No production heuristic fallback. Confirm data processing agreement, avoid uploading personal student data, and verify model access before activation. Vector retrieval and cost accounting not yet implemented.

## Runbooks
Use /api/ready for DB readiness; /api/metrics requires separate bearer token. Metrics do not contain identifiers or URLs. Use a dedicated private backup bucket: backup-retention.ts uploads encrypted files before pruning (failure skips prune); offsite-backup.ts download requires a new local file and checks SHA-256. Actual S3 restore drills, external metrics collection and alerts remain deployment tasks. For verified host routing set EDUMORA_CUSTOM_DOMAIN_ROUTING=true and EDUMORA_PLATFORM_HOST on the trusted reverse proxy; provision TLS separately and restrict forwarded headers. node scripts/preflight.ts reports missing config only; it does not contact providers.

## Automated regression suite
Run node tests/saas-route-security.ts to exercise every declared school endpoint/method for bearer authentication and foreign tenant denial (105 combinations / 210 assertions at time of writing). This does not prove all object-level permissions. Schools, knowledge, and 26 additional list endpoints use direct parameterized SQL repositories inside the same RLS transaction. 55 GET routes use declared aggregate hydration, while other routes/most writes remain in compatibility hydration.

Run npm run build, npx playwright install chromium, then npx playwright test. The browser suite uses synthetic/demo data only, including self-registration, quote and privacy workflow, school events, and mobile platform login. Do not point the runner at production.


## Schema v6 operations

- Apply the additive migration with the migration-owner connection before deploying the new runtime; it creates quota add-on and AI usage tables and adds invoice period/media deletion fields.
- Platform grants are manual contractual entitlements with expiry, unique reference and audit trail. Revocation does not delete existing students/users; it only prevents additional usage above the effective quota. Automated add-on collection is not implemented.
- AI usage records measured provider counts where returned, or unmeasured reserved estimates; configured USD-per-million rates yield estimated micro-USD values, not provider invoices. Token budgeting is an estimate, not a guaranteed provider-side hard cap.
- Media archival hides the object from retrieval and retains its storage usage until permanent purge. Set EDUMORA_MEDIA_RETENTION_DAYS (minimum 30), keep EDUMORA_MEDIA_PURGE=false until object-store retention/backup and approved deletion workflows are verified. Run `node scripts/media-orphan-audit.ts` for dry-run candidate count only. Object versioning/lifecycle and offsite recovery remain operator tasks.
- Calendar ranges are exclusive at the end and limited to 366 days; scope/permissions apply to ICS and JSON. Existing event schedules with active participants are locked rather than silently changing consent.

## Schema v8 optional integrations

- Before enabling embeddings, install pgvector in private staging using an operator connection: `CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA public;`. Configure EDUMORA_VECTOR_ENABLED, EDUMORA_EMBEDDING_MODEL and GEMINI_API_KEY. Verify provider output dimension 768 and the real SQL query before rollout. Without the extension, lexical retrieval is retained; the current exact-distance query does not use an ANN index.
- Configure prices and signed gateway endpoints only via the server environment (.env.example). Test payment and notification idempotency with sandbox credentials.
- Tenant rehearsal: `node scripts/tenant-portability.ts TENANT_ID` prints counts only; encrypted export requires EDUMORA_CONFIRM_TENANT_REHEARSAL=true, EDUMORA_BACKUP_KEY and output filename. Run on an isolated read-only replica or controlled staging. Snapshot excludes credentials, external media pointers, invoices, add-ons, delivery queues and SSO bindings; all accounts disabled and tenant suspended. Do not connect rehearsal to production providers. Actual dedicated DB routing is not implemented.

### Browser OIDC and dedicated cells

Register an exact HTTPS root redirect URI at the IdP. Set EDUMORA_SSO_ISSUER, EDUMORA_SSO_CLIENT_ID, EDUMORA_SSO_PUBLIC_KEY (pinned RSA >=2048 bit), EDUMORA_SSO_AUTHORIZATION_URL, EDUMORA_SSO_TOKEN_URL, EDUMORA_SSO_REDIRECT_URI, and optional client secret server-side. The authorize/exchange flow uses state, nonce, S256 PKCE, a 5-minute challenge and local MFA; linking additionally requires the local password and verified email. Token verification uses a pinned key, not automatic discovery/JWKS rotation. Verify against the actual provider before production.

Dedicated database cell: provision and verify an isolated relational database with exactly one customer tenant (and optional platform record); set EDUMORA_DEDICATED_TENANT_ID and disable demo. Startup, readiness and worker check tenant inventory and reject mismatch; new tenant provisioning disabled. Deploy behind a dedicated hostname with its own runtime DB login and secrets. This is separate deployment isolation, not transparent runtime routing from a shared control plane. Snapshot rehearsal cannot be used as a live cutover artifact without data and identity recovery validation.

Schema v8 adds an optional event ticket price. Paid event registration is demo only; hold 15 minutes, server price, synthetic invoice, simulated cancellation/refund. It is not a merchant payment integration.

# Edumora SaaS — release backlog

Statuses describe the implementation branch, not a production certification. Keep the existing 50-module product scope.

| Priority | Item | Status / release condition |
|---|---|---|
| P0 | Tenant provisioning, role/plan/quotas, tenant-aware access | Implemented foundation; non-owner control-plane role and separate managed runtime login verified; 105 school endpoint/method cross-tenant and anonymous denial checks pass; verify remaining per-object actions |
| P0 | PostgreSQL typed schema, legacy migration, RLS and per-tenant concurrency | Implemented; staging integration tests; 28 school list endpoints plus schools and knowledge use direct SQL; 55 school GET routes validated with aggregate-specific PostgreSQL hydration; migrate remaining writes/read paths incrementally before scale rollout |
| P0 | Account setup, verification, invitation, recovery, MFA | Implemented; email sandbox and real recovery procedure required |
| P0 | Subscription, billing, refunds, chargebacks, reconciliation | Implemented foundation; proration quote/upgrade guard implemented for traceable periods; stacked contiguous periods tracked, ambiguous legacy periods fail closed; manual and paid add-on checkout, verified settlement and refund/revoke implemented; live Midtrans reconciliation pending |
| P0 | Secure production configuration | Fail-closed controls in code; managed runtime separation verified; config preflight added; verify secrets, TLS, Redis, object storage and scanner |
| P1 | Published website, PPDB, custom domains | Publication and PPDB workflows, DNS claims implemented; verified-domain routing implemented; live DNS/TLS staging pending |
| P1 | Monitoring, email worker, repair/reconciliation | Operations and bounded worker foundation; authenticated Prometheus metrics and database readiness implemented; alerting and signed notification gateway queue, retries and idempotency implemented; real provider smoke and alerting pending |
| P1 | Export and privacy requests | Request/review tracking implemented; approved own-account export implemented; tenant-only account access revocation implemented; complete school-record fulfillment/deletion/retention rules and legal review pending |
| P1 | Document isolation, quota, malware scan | Implemented; archive/restore, configurable retention, opt-in expiry purge and dry-run orphan audit implemented; live S3/ClamAV, version retention and recovery drills pending |
| P1 | Backup and DR | Encrypted restore and retention script implemented; off-site encrypted S3 upload/download script implemented; real bucket and regular recovery drills pending |
| P1 | M25 school events | Registration/consent/capacity foundation implemented; attendance and owned registration cancellation implemented; date range, schedule edits before registrations, and authenticated ICS export implemented; conflict detection, reschedule re-consent and 15-minute paid ticket reservation/refund simulation implemented; real school merchant payment and refunds pending |
| P2 | Deployment multi-instance | Staging compose overlay and nginx supplied; local 40 concurrent two-tenant reads passed; actual multi-instance staging and k6 benchmark pending |
| P2 | Full module audit | Static inventory, 210 anonymous and foreign-tenant denial assertions, 76 plan denials, 273 role denials and four browser smoke tests pass; complete 50-module per-action E2E and penetration testing pending |
| P2 | School finance / wallet / canteen | Sandbox gateway and regulated payment partner required; no real-money release |
| P2 | AI/RAG and connectors | role-scoped lexical retrieval and bounded requests/output implemented; measured/estimated usage ledger, token budget estimate and owner display implemented; versioned embeddings and scoped pgvector ranking with lexical fallback implemented; real extension/provider, pricing/usage, Dapodik and actual WhatsApp/push gateway verification pending |
| P3 | Enterprise | Pinned-key enterprise SSO token exchange, encrypted disabled-account tenant rehearsal and scoped offline attendance sync implemented; browser Authorization Code + PKCE with pinned key, optional encrypted 72-hour attendance archive, live aggregate analytics/CSV, and dedicated isolated-cell boot guard implemented; live IdP/JWKS rotation, shared control-plane dedicated DB routing/migration, mobile distribution and additional business E2E pending |

Release gate: no real student data or money until production access, integration and privacy controls are verified. Development integration into main for AI Studio is not production sign-off. Do not deploy production until CI and staging sign-off.

## P0–P3 implementation notes

- List pagination opt-in: offset and limit (1–200); historical array response retained. Teacher access to classes and related exam/attendance records restricted to assignments. No claim of full object-level workflow coverage.
- Add-on checkout prices configured on server; existing invoices settle only through verified gateway status; missing prices disable checkout. Paid school events support explicitly synthetic demo pricing/reservations; live merchant payment remains blocked.
- Embeddings are model/revision scoped; pgvector is optional and lexical fallback remains. SQL exact ranking is not ANN indexing.
- Signed notification gateway delivery is an operator integration contract, not direct vendor certification.
- Offline attendance defaults to volatile memory; optional user-unlocked AES-GCM archive stores only encrypted identifiers and statuses, scoped to tenant/school/user/role, expires in 72 hours. No credentials or roster persisted; online sign-in is required to recover.
- Enterprise SSO accepts verified RS256 ID tokens tied to one-use challenges; browser code exchange now available with explicit HTTPS endpoints and PKCE, pinned RSA key. Tenant portability is rehearsal only (disabled users, suspended subscriptions, excluded invoices/media/credentials); not production migration. Dedicated cell mode accepts exactly one configured tenant plus the platform record and denies tenant creation.

## Current validation and remaining release work

- Run tests/saas-next.ts for event reschedule/re-consent, demo ticket expiry and refund, encrypted vault wrong-password and stale-writer checks, live-data analytics, OIDC state/PKCE/nonce/replay and dedicated provisioning guard.
- PostgreSQL 17 aggregate test exercises 55 GET routes and bounded two-tenant concurrent reads; CI is configured to test real pgvector with synthetic vectors. Local host did not contain pgvector.
- Remaining engineering: per-action and business workflow E2E for all 50 modules; migrate remaining writes off compatibility snapshots, shared-control-plane dedicated database routing and verified cutover, dedicated/mobile native packaging, real provider contracts, and expanded reports. Do not label these complete.
- Offline archive uses a user-supplied passphrase, not a device-wide encrypted store; browser/XSS trust, protected devices, retention policy and real data privacy approval remain required.

- Handover regression: teacher cannot spoof an assigned classroom when referencing attendance session or assessment in another classroom; school invoice rejects invalid or missing amounts/invalid dates, and attendance rejects inactive students.

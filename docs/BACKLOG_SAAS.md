# Edumora SaaS — release backlog

Statuses describe the implementation branch, not a production certification. Keep the existing 50-module product scope.

| Priority | Item | Status / release condition |
|---|---|---|
| P0 | Tenant provisioning, role/plan/quotas, tenant-aware access | Implemented foundation; non-owner control-plane role and separate managed runtime login verified; 105 school endpoint/method cross-tenant and anonymous denial checks pass; verify remaining per-object actions |
| P0 | PostgreSQL typed schema, legacy migration, RLS and per-tenant concurrency | Implemented; staging integration tests; schools, knowledge and 24 additional school list endpoints use direct SQL; events route uses aggregate-specific hydration; replace remaining legacy hydration with direct scoped repositories before scale rollout |
| P0 | Account setup, verification, invitation, recovery, MFA | Implemented; email sandbox and real recovery procedure required |
| P0 | Subscription, billing, refunds, chargebacks, reconciliation | Implemented foundation; proration quote/upgrade guard implemented for traceable periods; stacked contiguous periods tracked, ambiguous legacy periods fail closed; manual and paid add-on checkout, verified settlement and refund/revoke implemented; live Midtrans reconciliation pending |
| P0 | Secure production configuration | Fail-closed controls in code; managed runtime separation verified; config preflight added; verify secrets, TLS, Redis, object storage and scanner |
| P1 | Published website, PPDB, custom domains | Publication and PPDB workflows, DNS claims implemented; verified-domain routing implemented; live DNS/TLS staging pending |
| P1 | Monitoring, email worker, repair/reconciliation | Operations and bounded worker foundation; authenticated Prometheus metrics and database readiness implemented; alerting and signed notification gateway queue, retries and idempotency implemented; real provider smoke and alerting pending |
| P1 | Export and privacy requests | Request/review tracking implemented; approved own-account export implemented; tenant-only account access revocation implemented; complete school-record fulfillment/deletion/retention rules and legal review pending |
| P1 | Document isolation, quota, malware scan | Implemented; archive/restore, configurable retention, opt-in expiry purge and dry-run orphan audit implemented; live S3/ClamAV, version retention and recovery drills pending |
| P1 | Backup and DR | Encrypted restore and retention script implemented; off-site encrypted S3 upload/download script implemented; real bucket and regular recovery drills pending |
| P1 | M25 school events | Registration/consent/capacity foundation implemented; attendance and owned registration cancellation implemented; date range, schedule edits before registrations, and authenticated ICS export implemented; paid tickets, conflicts and re-consent workflow pending |
| P2 | Deployment multi-instance | Staging compose overlay and nginx supplied; actual multi-instance deployment/load test pending |
| P2 | Full module audit | Static inventory, 210 anonymous and foreign-tenant denial assertions, 76 plan denials, 273 role denials and three browser smoke tests pass; complete 50-module per-action E2E and penetration testing pending |
| P2 | School finance / wallet / canteen | Sandbox gateway and regulated payment partner required; no real-money release |
| P2 | AI/RAG and connectors | role-scoped lexical retrieval and bounded requests/output implemented; measured/estimated usage ledger, token budget estimate and owner display implemented; versioned embeddings and scoped pgvector ranking with lexical fallback implemented; real extension/provider, pricing/usage, Dapodik and actual WhatsApp/push gateway verification pending |
| P3 | Enterprise | Pinned-key enterprise SSO token exchange, encrypted disabled-account tenant rehearsal and scoped offline attendance sync implemented; full browser OIDC/JWKS, live dedicated DB routing, durable offline data, mobile distribution and advanced analytics pending |

Release gate: no real student data or money until production access, integration and privacy controls are verified. Keep draft PR until CI and staging sign-off.

## P0–P3 implementation notes

- List pagination opt-in: offset and limit (1–200); historical array response retained. Teacher access to classes and related exam/attendance records restricted to assignments. No claim of full object-level workflow coverage.
- Add-on checkout prices configured on server; existing invoices settle only through verified gateway status; missing prices disable checkout. Paid school event tickets remain pending.
- Embeddings are model/revision scoped; pgvector is optional and lexical fallback remains. SQL exact ranking is not ANN indexing.
- Signed notification gateway delivery is an operator integration contract, not direct vendor certification.
- Offline attendance queue is volatile in the current tab; conflicts do not overwrite server records. No persistent student data in offline browser storage.
- Enterprise SSO accepts verified RS256 ID tokens tied to one-use challenges; not an end-to-end browser redirect integration. Tenant portability is rehearsal only (disabled users, suspended subscriptions, excluded invoices/media/credentials); not production migration.

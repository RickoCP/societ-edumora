# Edumora SaaS — release backlog

Statuses describe the implementation branch, not a production certification. Keep the existing 50-module product scope.

| Priority | Item | Status / release condition |
|---|---|---|
| P0 | Tenant provisioning, role/plan/quotas, tenant-aware access | Implemented foundation; non-owner control-plane role and separate managed runtime login verified; 103 school endpoint/method cross-tenant and anonymous denial checks pass; verify remaining per-object actions |
| P0 | PostgreSQL typed schema, legacy migration, RLS and per-tenant concurrency | Implemented; staging integration tests; schools, knowledge and 18 additional school list endpoints use direct SQL; events route uses aggregate-specific hydration; replace remaining legacy hydration with direct scoped repositories before scale rollout |
| P0 | Account setup, verification, invitation, recovery, MFA | Implemented; email sandbox and real recovery procedure required |
| P0 | Subscription, billing, refunds, chargebacks, reconciliation | Implemented foundation; proration quote/upgrade guard implemented for traceable periods; stacked contiguous periods tracked, ambiguous legacy periods fail closed; manual quota add-ons implemented, automated purchase and live Midtrans reconciliation pending |
| P0 | Secure production configuration | Fail-closed controls in code; managed runtime separation verified; config preflight added; verify secrets, TLS, Redis, object storage and scanner |
| P1 | Published website, PPDB, custom domains | Publication and PPDB workflows, DNS claims implemented; verified-domain routing implemented; live DNS/TLS staging pending |
| P1 | Monitoring, email worker, repair/reconciliation | Operations and bounded worker foundation; authenticated Prometheus metrics and database readiness implemented; alerting and external delivery smoke tests pending |
| P1 | Export and privacy requests | Request/review tracking implemented; approved own-account export implemented; complete school-record fulfillment/deletion/retention rules and legal review pending |
| P1 | Document isolation, quota, malware scan | Implemented; archive/restore, configurable retention, opt-in expiry purge and dry-run orphan audit implemented; live S3/ClamAV, version retention and recovery drills pending |
| P1 | Backup and DR | Encrypted restore and retention script implemented; off-site encrypted S3 upload/download script implemented; real bucket and regular recovery drills pending |
| P1 | M25 school events | Registration/consent/capacity foundation implemented; attendance and owned registration cancellation implemented; date range, schedule edits before registrations, and authenticated ICS export implemented; paid tickets, conflicts and re-consent workflow pending |
| P2 | Deployment multi-instance | Staging compose overlay and nginx supplied; actual multi-instance deployment/load test pending |
| P2 | Full module audit | Static inventory, 206 route-level denial assertions and three browser smoke tests pass; complete 50-module per-action E2E and penetration testing pending |
| P2 | School finance / wallet / canteen | Sandbox gateway and regulated payment partner required; no real-money release |
| P2 | AI/RAG and connectors | role-scoped lexical retrieval and bounded requests/output implemented; measured/estimated usage ledger, token budget estimate and owner display implemented; vector retrieval, verified provider pricing/usage and Dapodik/WhatsApp/push pending |
| P3 | Enterprise | Dedicated DB, SSO, offline/mobile distribution and advanced analytics pending |

Release gate: no real student data or money until production access, integration and privacy controls are verified. Keep draft PR until CI and staging sign-off.

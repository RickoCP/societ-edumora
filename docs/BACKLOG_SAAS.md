# Edumora SaaS — release backlog

Statuses describe the implementation branch, not a production certification. Keep the existing 50-module product scope.

| Priority | Item | Status / release condition |
|---|---|---|
| P0 | Tenant provisioning, role/plan/quotas, tenant-aware access | Implemented foundation; verify every object-level action and non-owner control-plane DB privileges |
| P0 | PostgreSQL typed schema, legacy migration, RLS and per-tenant concurrency | Implemented; staging integration tests; replace legacy array hydration with scoped repositories before scale rollout |
| P0 | Account setup, verification, invitation, recovery, MFA | Implemented; email sandbox and real recovery procedure required |
| P0 | Subscription, billing, refunds, chargebacks, reconciliation | Implemented foundation; Midtrans sandbox, proration/add-ons and settlement reconciliation pending |
| P0 | Secure production configuration | Fail-closed controls in code; verify secrets, TLS, Redis, object storage, scanner and least-privilege deployment |
| P1 | Published website, PPDB, custom domains | Publication and PPDB workflows, DNS claims implemented; live DNS/TLS routing pending |
| P1 | Monitoring, email worker, repair/reconciliation | Operations and bounded worker foundation; metrics/alerting and external delivery smoke tests pending |
| P1 | Export and privacy requests | Request/review tracking implemented; fulfillment/deletion/retention rules and legal review pending |
| P1 | Document isolation, quota, malware scan | Implemented; real S3/ClamAV testing, object-retention and orphan cleanup pending |
| P1 | Backup and DR | Encrypted restore and retention script implemented; off-site replication and regular recovery drills pending |
| P1 | M25 school events | Registration/consent/capacity foundation implemented; attendance, paid tickets, detailed calendars pending |
| P2 | Deployment multi-instance | Staging compose overlay and nginx supplied; actual multi-instance deployment/load test pending |
| P2 | Full module audit | Static inventory supplied; route-by-route authorization audit, 50-module UI E2E and penetration testing pending |
| P2 | School finance / wallet / canteen | Sandbox gateway and regulated payment partner required; no real-money release |
| P2 | AI/RAG and connectors | Retrieval infrastructure, budget controls, Dapodik/WhatsApp/push provider verification pending |
| P3 | Enterprise | Dedicated DB, SSO, offline/mobile distribution and advanced analytics pending |

Release gate: no real student data or money until production access, integration and privacy controls are verified. Keep draft PR until CI and staging sign-off.

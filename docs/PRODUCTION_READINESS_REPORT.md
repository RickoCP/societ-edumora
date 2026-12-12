# Edumora Move — Production Readiness Report

## 1. Executive Summary
Edumora Move has been upgraded across **P0 (Stability, Security & Integrity)**, **P1 (Smart Pickup, School Shuttle & Midtrans Billing)**, **P2 (AI Transportation Intelligence, IoT Smart School Gate & Offline First)**, and **P3 (15-View Mobile-First UI/UX & Production Engineering)** while preserving 100% of existing Edumora features, PostgreSQL schema v13 compatibility, Redis, Midtrans, S3, ClamAV, SSO, and Dapodik infrastructure.

## 2. Deployment, Multi-Instance & Backup/Recovery Readiness
- **Docker Compose Topology Preserved:**
  - Local dev: `docker-compose.yml` (PostgreSQL 17 `pgvector` + Redis 7).
  - Staging single-instance: `compose.staging.yml` (`db`, `redis`, `clamav`, `app`, `worker`).
  - Multi-instance horizontal scaling: `compose.staging.yml` + `compose.multi-instance.yml` (`app` + `app2` behind `nginx` gateway with `EDUMORA_TRUST_PROXY_HOPS=1`, Redis-backed rate limiting, PostgreSQL RLS, and single-leader advisory lock `pg_advisory_xact_lock(82733001)` inside `scripts/ops-worker.ts`).
- **Feature Flags (`.env.example`):**
  - `EDUMORA_MOVE_PAYMENT_ENABLED=false` (enable only after Midtrans sandbox validation with `MIDTRANS_SERVER_KEY` & `MIDTRANS_ENV`).
  - `EDUMORA_MOVE_TRAFFIC_ENABLED=false` (enable only with server-side `GOOGLE_ROUTES_API_KEY` and explicit school opt-in).
  - Offline sync controlled per tenant via plan entitlement `M49`.
- **Backup & Recovery Runbook:**
  1. Schedule encrypted daily `pg_dump --format=custom` backups of PostgreSQL schema `edumora` + WAL archiving (PITR).
  2. Test quarterly restore into an isolated staging database and run `npm run lint` + `tests/workspace-relational.ts` to verify schema v13 integrity and RLS policies.
  3. On worker failure or restart, `scripts/ops-worker.ts` safely resumes Midtrans checkout/reconciliation, Google Routes refresh, and 7-day telemetry/receipt retention pruning via idempotent database transactions.

## 3. Monitoring & Alerting
- **Application Readiness:** `/api/health`, `/api/ready`, `/api/metrics` (Bearer `EDUMORA_METRICS_TOKEN >= 32 chars`).
- **Move Operational Health:** `GET /api/v1/schools/:schoolId/transport/move/health` reports pickup queue backlog, active/stale GPS trips, active shuttle incidents (`SOS`/`BREAKDOWN`), IoT device online/degraded/offline counts, and Midtrans payment `REVIEW` counts with zero PII or credentials.
- **Incident & Device Alerts:** `SOS` and `BREAKDOWN` actions immediately notify school staff and affected guardians; IoT gateway faults (`GATE_BARRIER` fault/obstruction, `NVR_VMS` storage low/offline, `ESP32` battery <20%, offline heartbeat >10m) surface in `GET /devices` alerts.

## 4. Verified vs. External Hardware/Vendor UAT Matrix
| Capability | Verification Status | Evidence / Remaining Prerequisite |
| --- | --- | --- |
| Schema v13 compatibility & strict column contract | **Verified** | All Move rows strictly adhere to `src/server/storage/schema.ts` v13. |
| P0 Security, RBAC, Tenant/School Isolation, Concurrency, Credential Rotation, Replay Guard | **Verified (Automated)** | `tests/move-http.ts`, `tests/move-advanced.ts`, `tests/move-security-concurrency.ts`. |
| P1 Smart Pickup, Signage, SLA, Shuttle SOS/Breakdown/Geofence, Billing Packages/Auto-Invoice/Reminders/Report | **Verified (Automated + E2E)** | `tests/move-security-concurrency.ts`, `tests/browser/move.spec.ts`. |
| P2 Time-Window VRP, Fleet CVRP, Calendar-Aware Queue Forecast + MAE, Advisory AI Assistant | **Verified (Automated)** | `tests/move-advanced.ts`, `tests/move-security-concurrency.ts`. |
| P2 IoT & Smart Gate Adapters (10 hardware kinds) | **Contract-Verified** | `integrations/move-edge/test_gateway.py` + server telemetry tests. **Physical vendor hardware UAT required on-site.** |
| P2 Offline First (AES-GCM Vault, Backoff Retry, Manifest TTL, Conflict UI) | **Verified (Build + Server Sync Tests)** | `tests/move-security-concurrency.ts` + `useMoveOffline.ts`. |
| P3 15-View Mobile-First UI (`390×844` & `1280×900`) | **Verified (Playwright E2E)** | `tests/browser/move.spec.ts`, `tests/browser/saas.spec.ts`, `tests/browser/production-workspace.spec.ts`. |
| P3 Concurrent Load Resilience | **Verified (Local Benchmark)** | `tests/move-load-concurrency.ts` (40 concurrent reads + 20 concurrent telemetry replay burst). |
| Live Midtrans Sandbox/Production Snap & Recurring | **External UAT Required** | Requires live merchant `MIDTRANS_SERVER_KEY` & webhook URL; recurring requires Midtrans Subscription merchant activation + explicit parent consent. |
| Live Google Routes Traffic API | **External UAT Required** | Contract mocked & verified in `tests/move-advanced.ts`; requires live `GOOGLE_ROUTES_API_KEY` in staging. |
| Native Android Screen-Off / OEM Battery Tracking | **Source + Signing Configured; Device UAT Required** | `apps/move-android` configured with `FOREGROUND_SERVICE_LOCATION`, bounded WakeLock, backoff, and env-based release signing; requires physical Android 14/15 test before fleet rollout. |

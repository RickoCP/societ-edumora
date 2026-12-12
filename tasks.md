# Edumora Move — P0–P3 Implementation Checklist

## P0 — Stability, Security & Data Integrity
- [x] Audit existing Edumora Move source code, schema v13, RBAC, and docs (`EDUMORA_MOVE.md`, `EDUMORA_MOVE_ADVANCED.md`)
- [x] Preserve PostgreSQL schema v13 compatibility without data loss (`v1→v13`, `v8→v13`, `v12→v13`)
- [x] Enforce strict tenant isolation, school isolation, and RBAC across all Move endpoints
- [x] Add concurrency tests for pickup slots, parking zones, shuttle vehicle capacity, and duplicate payments (`tests/move-security-concurrency.ts`)
- [x] Enforce physical identity verification invariant (QR/OTP/RFID/ANPR/GPS/AI never release children automatically)
- [x] Add device credential rotation (`POST /devices/:id/rotate`), config patch (`PATCH /devices/:id`), replay protection, and IP/device failed-auth brute-force rate limiting
- [x] Add automated unit, integration, concurrency, and Playwright E2E test suites

## P1 — Smart Pickup, School Shuttle & Midtrans Shuttle Subscription
- [x] Smart Pickup: digital queue number (`Q-001`), pickup slots w/ capacity & toggle, geofence check-in w/ manual fallback, queue wait prediction, parking capacity & recommended zone
- [x] Smart Pickup: privacy-safe Digital Signage board (`GET /signage` + fullscreen UI), teacher readiness dashboard, multi-child single vehicle pickup, authorized delegate relation, camera QR scanner, handover proof notes, real-time notifications, Pickup SLA report (`GET /reports/sla` + CSV export)
- [x] School Shuttle: route/vehicle CRUD (`POST/PATCH /routes`), enrollment & unenroll (`POST/DELETE /enrollments`), digital manifest, live GPS tracking, extensible hardware GPS gateway, GPS offline/stale detection, Google Routes ETA integration, home/school geofence proximity alerts
- [x] School Shuttle: Vehicle Breakdown workflow, Emergency SOS, Delay, Route Change, and Incident Resolution workflows
- [x] Native Android App (`apps/move-android`): env-driven release `signingConfigs`, R8/ProGuard rules, bounded `PARTIAL_WAKE_LOCK` + exponential backoff in `TrackingService`, screen-off/minimized physical device UAT checklist
- [x] Midtrans Shuttle Subscription: monthly packages (`ROUND_TRIP`, `PICKUP_ONLY`, `DROPOFF_ONLY`), automatic monthly invoice generation (`POST /billing/generate-monthly`), non-punitive payment reminders (`POST /billing/reminders`), server-side webhook & reconciler, duplicate/refund/chargeback `REVIEW` handling, revenue report (`GET /billing/report`) & CSV export, documented Midtrans recurring evaluation

## P2 — AI Transportation Intelligence, IoT & Smart School Gate, Offline First
- [x] AI Route Optimization: time-window-aware VRP + 2-opt with savings & rationale (`POST /trips/:id/optimize`), multi-vehicle fleet CVRP capacity/load-balancing preview (`POST /optimize/fleet`), explicit admin approval only, never auto-modifies active trips
- [x] Queue Prediction: 15m/30m/60m interval forecasts, peak-hour distribution, school calendar & event impact, walk-forward MAE historical accuracy evaluation, recommended pickup slots & officer staffing count
- [x] AI Transportation Assistant (`POST /ai/assistant`): daily summary, delay analysis, queue anomaly detection, operational advice — strictly advisory-only
- [x] IoT & Smart School Gate: 11 device kinds (`GPS`, `NATIVE`, `CCTV`, `NVR_VMS`, `RFID`, `ANPR`, `PARKING`, `GATE_BARRIER`, `MQTT_GATEWAY`, `ESP32`, `LED_SIGNAGE`), heartbeat `ONLINE`/`DEGRADED`/`OFFLINE` monitoring, automated alerts, vendor-neutral Python adapters (`integrations/move-edge/adapters.py`) + contract test suite (`test_gateway.py`)
- [x] Offline First: IndexedDB AES-GCM encrypted storage, explicit item lifecycle (`PENDING`/`SYNCING`/`SYNCHRONIZED`/`CONFLICT`), exponential backoff auto-retry, conflict resolution UI, time-bounded encrypted offline manifest snapshot (8h TTL), connection status badge, strict refusal of offline handover/dropoff/trip-end

## P3 — UI/UX Redesign (15 Views) & Production Engineering
- [x] Mobile-first Edumora purple UI covering all 15 views with zero horizontal overflow (`390×844`), inline confirmations (zero `window.confirm`), skeleton loading, empty/error states, and bottom-sheet details
- [x] Move operational health & observability endpoint (`GET /transport/move/health`) without PII/secrets
- [x] Concurrent pickup & telemetry load test (`tests/move-load-concurrency.ts`)
- [x] Feature flags documented in `.env.example`, Docker Compose (`compose.staging.yml`, `compose.multi-instance.yml`) & `ops-worker.ts` preserved
- [x] Final documentation deliverables: `SECURITY.md`, `design.md`, `tasks.md`, `docs/MOVE_API.md`, `docs/PRODUCTION_READINESS_REPORT.md`

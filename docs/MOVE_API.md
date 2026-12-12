# Edumora Move — API Reference (`/api/v1`)

All school-scoped routes sit under `/api/v1/schools/:schoolId/transport/move` and require Bearer authentication, active tenant subscription, module `M26` entitlement (plus `M49` for offline sync), and matching tenant/school scope.

## 1. Overview, Signage, SLA & Health
| Method | Endpoint | Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/transport/move` | Admin, Officer, Teacher, Parent, Driver, Assistant, Finance | Role-scoped overview (pickups, zones, slots, trips, routes, queue prediction, SLA & fleet summaries, recommended zone). |
| `GET` | `/transport/move/signage` | Admin, Officer, Teacher | Privacy-safe digital signage board feed (queue codes `Q-001`, zone names, masked plates; zero student PII). |
| `GET` | `/transport/move/reports/sla?days=7` | Admin, Officer | Pickup SLA report (`days` 1–90): avg/median/p95 wait times, SLA compliance %, daily breakdown. |
| `GET` | `/transport/move/health` | Admin, Officer | Non-PII operational health snapshot (queue depth, stale GPS trips, active incidents, IoT device health counts, payment review counts). |

## 2. Smart Pickup & Settings
| Method | Endpoint | Roles | Description |
| --- | --- | --- | --- |
| `POST` | `/transport/move/settings` | Admin | Configure school geofence coordinates, radius (50–1500m), speed assumption, and Google Routes traffic flag. |
| `POST` / `PATCH` | `/transport/move/zones` / `/zones/:id` | Admin | Create or update pickup zones and vehicle capacities (blocks deactivating occupied zones). |
| `POST` / `PATCH` | `/transport/move/slots` / `/slots/:id` | Admin | Create or update pickup time slots and vehicle quotas. |
| `POST` | `/transport/move/pickups` | Parent | Register single/multi-child pickup request with optional `collectorRelation` (delegate) and `slotId`. Returns one-time 12-hex code & `queueCode`. |
| `POST` | `/transport/move/pickups/:id/arrival-request` | Parent | Request arrival check-in via GPS geofence (verified server-side without storing parent GPS) or manual fallback. |
| `POST` | `/transport/move/pickups/:id/code` | Parent | Rotate one-time 12-hex pickup verification code (15m TTL, max 5 attempts). |
| `POST` | `/transport/move/pickups/:id/action` | Officer, Admin, Teacher, Parent | Execute `ARRIVE`, `READY`, `CALL`, `COMPLETE` (requires `identityVerified: true` + valid code + optional `handoverNote`), or `CANCEL`. |

## 3. School Shuttle & Live Tracking
| Method | Endpoint | Roles | Description |
| --- | --- | --- | --- |
| `POST` / `PATCH` | `/transport/move/routes` / `/routes/:id` | Admin | Create or update shuttle vehicle/route configuration (enforces capacity >= enrolled passengers). |
| `POST` / `DELETE` | `/transport/move/enrollments` / `/enrollments/:id` | Admin | Enroll or remove student from a shuttle route (blocks removal while student is `BOARDED`). |
| `POST` | `/transport/move/trips` | Admin | Schedule `TO_SCHOOL` or `TO_HOME` trip with driver and optional assistant. |
| `POST` | `/transport/move/trips/:id/action` | Driver, Assistant, Admin, Parent (`SKIP`) | Execute `START`, `BOARD`, `DROP`, `ABSENT`, `SKIP`, `END`, `CANCEL`, `INCIDENT`, `SOS`, `BREAKDOWN` (with optional `replacementBus`), `DELAY` (with `delayMinutes`), `ROUTE_CHANGE`, or `RESOLVE_INCIDENT`. |
| `POST` | `/transport/move/trips/:id/location` | Assigned Driver | Submit live browser GPS fix (`<= 60s` fresh); automatically triggers deduplicated home/school proximity alerts. |

## 4. Midtrans Shuttle Subscription & Finance
| Method | Endpoint | Roles | Description |
| --- | --- | --- | --- |
| `GET` | `/transport/move/billing` | Admin, Finance, Parent | Route fares (with `ROUND_TRIP`, `PICKUP_ONLY`, `DROPOFF_ONLY` prices), enrollments, payment history, recurring evaluation note. |
| `GET` | `/transport/move/billing/report?period=YYYY-MM` | Admin, Finance | Revenue report aggregated by route and period for CSV export. |
| `POST` | `/transport/move/billing/fares` | Admin, Finance | Configure monthly base fare per route. |
| `POST` | `/transport/move/billing/generate-monthly` | Admin, Finance | Automatically generate monthly `PENDING` invoices for enrolled active students. |
| `POST` | `/transport/move/billing/reminders` | Admin, Finance | Send non-punitive payment reminder notifications for pending period invoices. |
| `POST` | `/transport/move/billing/checkout` | Parent | Create idempotent Midtrans Snap checkout (`packageType`: `ROUND_TRIP` | `PICKUP_ONLY` | `DROPOFF_ONLY`). |
| `POST` | `/transport/move/billing/payments/:id/reconcile` | Admin, Finance, Parent | Trigger server-side Midtrans status reconciliation (15s rate limit). |
| `POST` | `/api/v1/payments/shuttle/midtrans` | Midtrans Webhook | Verifies SHA-512 `signature_key` and reconciles status server-side. |

## 5. AI Transportation Intelligence
| Method | Endpoint | Roles | Description |
| --- | --- | --- | --- |
| `POST` | `/transport/move/trips/:id/optimize` | Admin | Time-window VRP + 2-opt preview (`apply: false`) or explicit apply (`apply: true`) on `SCHEDULED` trips only. |
| `POST` | `/transport/move/optimize/fleet` | Admin | Multi-vehicle CVRP capacity & geographic load-balancing preview (read-only advisory). |
| `POST` | `/transport/move/ai/assistant` | Admin, Officer, Teacher | Advisory operational assistant (`DAILY_SUMMARY`, `DELAY_ANALYSIS`, `QUEUE_ANOMALY`, `OPERATIONAL_ADVICE`). |

## 6. IoT Devices & Offline Sync
| Method | Endpoint | Roles | Description |
| --- | --- | --- | --- |
| `GET` / `POST` | `/transport/move/devices` | Admin, Driver (`NATIVE`), Officer (read) | List devices (with heartbeat `healthStatus` & alerts) or register device (`GPS`, `NATIVE`, `CCTV`, `NVR_VMS`, `RFID`, `ANPR`, `PARKING`, `GATE_BARRIER`, `MQTT_GATEWAY`, `ESP32`, `LED_SIGNAGE`). |
| `PATCH` | `/transport/move/devices/:id` | Admin | Update device name, zone binding, or HTTPS console URL. |
| `POST` | `/transport/move/devices/:id/rotate` | Admin, Owner Driver (`NATIVE`) | Atomically rotate one-time `move_...` secret while preserving replay protection. |
| `POST` | `/transport/move/devices/:id/revoke` | Admin, Owner Driver (`NATIVE`) | Permanently revoke device credential. |
| `POST` | `/api/v1/move-devices/:id/telemetry` | Device Bearer (`move_...`) | Ingest replay-protected telemetry with strict schema & rate-limit enforcement (advisory-only; never releases children). |
| `POST` | `/transport/move/offline-sync` | Admin, Officer, Teacher, Driver, Assistant | Idempotent batch sync for offline `READY`, `BOARD`, `ABSENT` records (`APPLIED`, `ALREADY_APPLIED`, `CONFLICT`). |

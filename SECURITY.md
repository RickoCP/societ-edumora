# Security Architecture & Threat Model — Edumora & Edumora Move

## 1. Multi-Tenant & School Isolation
- **PostgreSQL Row-Level Security (RLS):** All tenant-scoped tables in schema `edumora` enforce RLS policies bound to `current_setting('edumora.tenant_id', true)` under unprivileged role `edumora_tenant_runtime`.
- **Route & Object Scope Enforcement:** Every `/api/v1/schools/:schoolId/transport/move/*` route validates active subscription entitlement (`M26`, plus `M49` for offline sync), tenant match, school match, role capability, and student/guardian/class/driver ownership before reading or mutating records.
- **Database Schema Integrity:** Relational schema v13 strictly validates persisted columns on write (`writeRelational`), preventing unvalidated field injection.

## 2. Child Safety Invariants (Non-Negotiable)
1. **Physical Verification Mandatory:** QR codes, 12-hex single-use OTP codes (15-minute TTL, max 5 attempts, SHA-256 hashed with `timingSafeEqual`), RFID scans, ANPR detections, GPS geofences, and AI recommendations **never** automatically release a child. `COMPLETE` requires `identityVerified: true` by an authenticated `PICKUP_OFFICER` or school administrator plus active guardian-student link re-verification.
2. **Offline Safety Boundary:** Offline encrypted storage (`IndexedDB` AES-GCM via `PBKDF2`) allows only `READY`, `BOARD`, and `ABSENT`. Final child handover (`COMPLETE`), shuttle dropoff (`DROP`), trip end (`END`), pickup codes/QR, and historical GPS queues are strictly blocked offline.
3. **Billing Never Endangers Children:** Shuttle payment status (`PENDING`, `CANCELLED`, `REVIEW`) never denies a student boarding, dropoff, or safe handover.
4. **Zero Child Biometric/Facial Recognition:** CCTV and NVR/VMS integrations accept only operational metadata (`MOTION`, `VEHICLE_DETECTED`, `RECORDING_OK`, `STORAGE_LOW`, online/offline) and HTTPS authenticated console links (without embedded credentials). Facial recognition on children is explicitly prohibited in both server validation and edge adapters.

## 3. Location & Personal Data Protection
- **No Precise Historical GPS Storage:** Only the latest active shuttle position is stored on `shuttleTrips.location` and deleted immediately upon trip completion (`END`).
- **Scoped GPS Visibility:** Guardians see live shuttle coordinates only while a trip is `ACTIVE` and their own child is `WAITING` or `BOARDED`.
- **Privacy-Safe Digital Signage:** `GET /transport/move/signage` exposes only daily queue codes (`Q-001`), zone names, and masked license plates (`B **** XY`) — never student or guardian names.
- **No Raw ANPR Plate Persistence:** ANPR events store only `matched`, `confidence`, and matched `pickupIds`, discarding raw camera plates.

## 4. IoT & Native Android Device Authentication
- **Scoped Per-Device Credentials:** Each device receives a one-time `move_<64-hex>` secret stored exclusively as SHA-256 `keyHash`. Device tokens are never valid as user sessions.
- **Credential Rotation & Revocation:** `POST /devices/:id/rotate` atomically replaces `keyHash` (invalidating the prior secret immediately) while preserving monotonic `lastSequence` replay protection. `POST /devices/:id/revoke` permanently disables the device.
- **Replay & Rate-Limit Protection:** Strictly increasing `sequence` numbers, freshness windows (60s GPS / 300s other sensors), per-device cadence throttling, and IP-based failed-auth brute-force rate limiting in `src/server/rate-limit.ts` (Redis-backed in production).
- **Android Hardening:** `FLAG_SECURE`, `allowBackup=false`, `usesCleartextTraffic=false`, no secret persistence on disk, `START_NOT_STICKY`, and CI-only release signing via environment variables.

## 5. Payment & Webhook Integrity (Midtrans)
- Webhook endpoint `/api/v1/payments/shuttle/midtrans` verifies SHA-512 `signature_key` using `timingSafeEqual`, then queries Midtrans server-side status API (`/v2/:orderId/status`) before mutating payment state.
- Duplicate settlements, refunds, chargebacks, and fraud denials transition orders to `REVIEW` for manual finance reconciliation rather than silent overwrites.

## 6. Audit Trail & Non-PII Logging
- Every critical Move state transition (pickup create/code rotate/arrive/ready/call/complete/cancel, shuttle route/enrollment/trip/SOS/breakdown/delay/board/drop/end, device register/update/rotate/revoke, fare update/invoice generation/payment settlement, VRP apply, AI assistant queries) writes an immutable entry to `auditLogs`.
- Operational logs and `/transport/move/health` omit secrets, tokens, raw coordinates, and student PII.

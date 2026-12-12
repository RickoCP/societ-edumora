# Edumora Move advanced release

Extends the core Move release, retains all previous infrastructure and M26 entitlement; offline additionally checks M49. New schema v13 adds six tenant/school-scoped tables and two optional columns in prior Move tables. Use managed PostgreSQL migration before deployment, back up existing data. Do not run schema downgrades.

## Features and capabilities

| Area | Implemented | Deployment/validation gate |
|---|---|---|
| GPS hardware | Scoped device registration/revoke, per-device bearer credential digest, binding to fleet route, replay prevention, timestamp/rate validation, latest active trip position. GPSD gateway for GNSS devices. | Connect a physical GNSS device or vendor adapter and verify TLS/NTP, route binding and update cadence. |
| Native | Android foreground location service with persistent visible notification, explicit trip ID, stop/revoke and foreground browser fallback. | Build/sign with Android Studio/SDK 35, test screen-off, permission, connectivity, OEM battery behavior. No silent auto-start. |
| Actual traffic | Google Routes API TRAFFIC_AWARE with prior remaining stops in manifest order, provider-response validation and short-lived cache. | Server key + traffic flag + explicit school toggle. Quota and consent review. |
| Monthly shuttle fee | School route pricing, per-student monthly fee, server-side immutable amount, periodic renewal checkout, idempotency, worker, signed webhook and independently fetched provider status; refund/chargeback review. | Midtrans sandbox account, worker, production merchant setup and webhook. Not automatic subscription/card charging. |
| Optimization | Deterministic nearest neighbour plus bounded 2-opt on configured coordinates, preview and explicit apply to scheduled trip. | Coordinates must be accurate; no claim of shortest road route or ML optimum. |
| Queue forecast | Historical matching weekday/hour arrival windows, median recent actual service time, volume, capacity, confidence and next 15 minute backlog. | Sufficient actual school observations; defaults and insufficient-data labels before then. |
| Offline | AES-GCM encrypted action queue using passphrase and per-user/tenant/school/role scope. Retry when online or on user command. Server immutable receipts, conflict detection, current role/assignment/state validation. | HTTPS + M49. Keep an already-loaded operational workspace open; roster is not cached persistently. Offline READY/BOARD/ABSENT only, no DROP/COMPLETE/release/END or OTP. |
| CCTV | Authorized camera status and motion/vehicle events and optional HTTPS VMS console link (no credentials in URL). | Vendor event adapter/NVR; no direct RTSP or embedded raw CCTV streams. |
| RFID/ANPR/IoT | UID match against active school Smart Card, high-confidence ANPR match against today's pickups, zone occupancy observations; staff dashboard and retention. | Physical reader, plate recognition vendor or parking counter, event mapping. Never use sensor match as release authorization. |
| QR | Local QR generation with pickup-bound one-time code, camera decode in browser, manual fallback; no image upload. | HTTPS and camera permission; exercise physical scanning in UAT. |

## Configuration

Use a restricted server secret store. The following variables default disabled:

```dotenv
EDUMORA_MOVE_PAYMENT_ENABLED=false
EDUMORA_MOVE_TRAFFIC_ENABLED=false
GOOGLE_ROUTES_API_KEY=
```

Midtrans also uses existing MIDTRANS_ENV and MIDTRANS_SERVER_KEY; staging must use sandbox, production uses production. Worker commits local checkout identity **before** provider creation. Never resend a checkout if the request outcome is uncertain; worker checks provider status. Snap's status can be 404 before payment method selection, which is not evidence of cancellation. Configure webhook at /api/v1/payments/shuttle/midtrans (direct or trusted dispatcher when using other Edumora Midtrans webhook routes). Validate amount, ID and currency, confirm results via status API. A late settlement, refund or chargeback enters REVIEW; resolve with provider records and school finance staff. A pending/review/paid fee cannot be paid again for the same student/month. Never deny safe transport or leave a child behind because of billing status.

Enable Google Routes API with a server-restricted key. Configure location and traffic consent for each school in Move → Pengaturan. Requests send only necessary route coordinates, no student IDs/names. Provider data is refreshed by ops-worker (one estimate per tick, minimum 120 seconds between refreshes for a stable route, up to 20 preceding stops). Provider estimate includes traffic but not boarding/stop dwell times; fallback straight-line estimate visibly labeled. Cache is invalidated when destination/stop order changes, origin moves materially or data becomes stale. Quota and pricing depend on Google account; restrict usage, review provider privacy terms and school data policy before activation.

Reference contracts:
- Google computeRoutes: https://developers.google.com/maps/documentation/routes/reference/rest/v2/TopLevel/computeRoutes
- Midtrans notifications: https://docs.midtrans.com/docs/https-notification-webhooks
- Midtrans status: https://docs.midtrans.com/reference/get-transaction-status
- Android location FGS: https://developer.android.com/about/versions/14/changes/fgs-types-required

## Operation

1. Migrate to v13. Run web app and existing ops-worker in staging; configure HTTPS and restricted notification/payment/routes credentials.
2. Move → Perangkat provides scoped credentials (shown once). Register/revoke in school context. Native pairing is initiated by the actual driver; active trip ID is mandatory. See apps/move-android/README.md and integrations/move-edge/README.md.
3. Admin → Langganan sets route fees. Parent selects period in Langganan; wait for worker checkout link, pay via configured Midtrans, then confirm status.
4. Set each student home stop coordinate, review optimization before trip begins. No automatic changes of active trip. For route optimization, coordinate completeness is required before applying.
5. Staff unlock encrypted offline vault using passphrase before connectivity loss. Confirm pending sync with server before changing critical operational status. Conflicts require human review; never treat locally queued actions as confirmed.
6. At pickup, guardian displays new QR. Officer scans after vehicle stops and verifies physical collector identity, then submits server-held one-time code. Scanner does not advance status by itself.
7. Check device status and advisory park/reader/camera events. Device events retained for seven days with a bounded per-school count; GPS history not stored. Movement location and traffic estimate stop being accessible after trip closure. Worker purges expired metadata/receipts/cache. Do not expose camera credentials, raw photos or card UIDs in logs.

## Tests

```sh
npm ci
npm run lint
npm test
npm run build
python3 -m py_compile integrations/move-edge/gateway.py
# With clean disposable database; CI has PostgreSQL service:
EDUMORA_WORKSPACE_TEST_DATABASE_URL=postgresql://... node tests/workspace-relational.ts
# Browser: depends on Chromium, available via Playwright installation
npx playwright test tests/browser/move.spec.ts
# Native: on Android SDK + JDK + Gradle
cd apps/move-android && gradle :app:assembleDebug
```

Advanced HTTP tests use mocked provider responses (no real traffic requests, no payments), credentials scoped to the test fixture, QR data rendered and decoded in-memory using jsQR and qrcode. Real camera, hardware, Google Routes, Midtrans, native APK and PostgreSQL staging require external dependencies and deployment/UAT. Do not enable production flags until validated.

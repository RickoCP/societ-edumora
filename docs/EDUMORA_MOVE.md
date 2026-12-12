# Edumora Move — Smart Pickup & School Shuttle

## Release scope

Extends existing M26 School Transportation (Professional, Foundation, Enterprise plans); no separate application or replacement of PostgreSQL, Redis, Midtrans, S3, ClamAV, SSO or Dapodik.

### Smart Pickup
- Guardian selects one or multiple linked active students, pickup date (today through seven days ahead), authorized collector name, plate and configured slot.
- Guardian submits manual arrival or an explicit GPS check-in request. School coordinates, radius and estimated shuttle speed are configured by the school. Parent GPS coordinates are validated but not persisted. A GPS signal alone never releases a child.
- Pickup officer/admin confirms actual arrival; assigned teacher/officer marks individual children ready.
- School calls first ready arrived vehicle into an available zone. Capacity is reserved until completion or cancellation. Estimated queue minutes use a three-minute service assumption and zone capacity, not traffic prediction.
- Parent requests a random 12-hex-character one-time code; only its SHA-256 digest is stored. Code expires in 15 minutes with five failed attempts allowed per issuance. A new code invalidates the previous one.
- Physical verification of collector identity and stopped vehicle remains required. Completion verifies guardian membership and student links are still valid. Multiple children release together; no code reuse.
- Parent can cancel before call; staff can cancel outstanding requests. Reconciliation/audit and guardian inbox/push events are recorded.

### School Shuttle
- Administrators register fleet/route information, student enrollments, pickup/dropoff points (optionally home stop coordinates), driver/assistant memberships and date/direction-specific trips. Capacity and conflicting private pickup are checked.
- Drivers or admins acknowledge vehicle inspection before starting. Driver and assistant confirm boarding, absence and handover/dropoff. Parent can skip individual scheduled trips.
- Trips cannot end until all students are absent or dropped off and final vehicle inspection is acknowledged. An incident can be reported during active trips.
- Assigned driver may submit GPS from a foreground browser on HTTPS; tracking stops when trip closes. Positions stale after 45 seconds; no historical path is retained. Guardians see only relevant active shuttle location and their own children's entries while waiting/boarded; no location after dropoff/absence. User-initiated OpenStreetMap embed/link is an optional external map.
- Optional straight-line distance / estimated duration uses a configured average speed; not a traffic-aware routing ETA. Actual road routing and background tracking require provider/native/device integration.
- Inbox entries target individually linked active guardian accounts. Existing PUSH gateway is used only when configured; otherwise entries are available in inbox with delivery suppressed. No fake delivery confirmation.

## Staff roles
Create school-scoped accounts via SaaS account management or invitations:
- PICKUP_OFFICER: confirm physical arrival, ready students, assign zones, verify code/identity and close.
- SHUTTLE_DRIVER: assigned trips only; start/finish, manifest, location and incident.
- SHUTTLE_ASSISTANT: assigned trips only; manifest and incident, final inspection.
- SCHOOL_ADMIN/SCHOOL_PRINCIPAL/YAYASAN_ADMIN: settings, routes, enrollments, trips, command center.
- TEACHER/HOMEROOM_TEACHER: only assigned-class students, readiness.
- PARENT_GUARDIAN: own linked children, pickup and shuttle status, skip trip.
- Student and unrelated operational roles are denied Move access.

## Deployment
1. Back up database. Migrate using existing relational migration mechanism (schema v13 includes Move core and advanced tables).
2. Managed deployments must run migrations before switching app/worker to v13. No destructive changes.
3. Configure M26 entitlement, zones, optional slots, school GPS center/radius, driver/assistant memberships and routes. Configure existing push gateway for external delivery.
4. Pilot with one class and one vehicle. Verify physical lane capacity and supervision procedures; do not direct children into moving traffic. Train staff on offline manual handover escalation.
5. For driver geolocation use a secure HTTPS origin, grant permission, keep app in foreground and avoid operating the phone while driving. Phone GPS is not a hardware GPS tracker.

## Verification
- npm ci; npm run lint; npm test; npm run build
- node tests/move-http.ts (API, role/tenant/student scope, geofence, queue, code lockout, GPS scope, manifests)
- npx playwright test tests/browser/move.spec.ts (admin setup, mobile guardian, complete handover)
- EDUMORA_WORKSPACE_TEST_DATABASE_URL=<disposable empty PostgreSQL DB> node tests/workspace-relational.ts (v8→v12 migration and RLS).
- API: /api/v1/schools/:schoolId/transport/move and subordinate settings, zones, slots, pickups, routes, enrollments, trips/action and trips/location.

## Advanced release (schema v13)

See [EDUMORA_MOVE_ADVANCED.md](EDUMORA_MOVE_ADVANCED.md) for hardware, Android native, Google Routes, Midtrans subscription, data-driven route/queue recommendations, offline sync and QR scanner. Device and vendor UAT still required.

# Edumora — Modern Academic UX workspace

Base: aacc902134fb191e5292f30c4f347400ed196e37 (2026-12-07)

## Delivered
- P0: categorized navigation, tabs, responsive role-aware primary navigation, direct hash links and browser history; existing permission and subscription policies respected. Separate school and SaaS workspace, grouped SaaS administration. Student/parent real portal data, no simulated values in the default student portal.
- P1: compact operational module layouts, attendance session selection and status capture, grade-entry workflow, invoice issuance dialog, classroom/search and finance filters, student summary detail, mobile exam pager and client-side countdown, separate budget/accreditation, media and knowledge pages, wallet/card consistency.
- P2: menu favorites and recently viewed pages scoped to user and school, scoped record search, announcements, agenda, task summaries, CSV, help, connection indication, existing offline attendance archive preserved.
- P3: role/entitlement-shaped requests, cache and cancellation, lazy module loading, keyboard focus and Escape for workspace menu, visible focus, mobile and dark mode improvements, regression and navigation tests.
- Existing 50-module catalog and infrastructure (PostgreSQL, Redis, Midtrans, S3, ClamAV, SSO, Dapodik, PWA, environment profiles) are retained. No API authorization expansion or database migration in this UI release.

## Follow-up work (not done by this change)
- Define and test backend scope for additional specialist roles, student library and POS access before exposing new actions.
- Realtime notifications/message inbox/push delivery; cross-module notification preferences and universal search with deep record links beyond the current bounded data search.
- Full weekly timetable grid, richer gradebook matrix and full individual student dossier; more data exports and workflow-specific bulk operations.
- Server-authoritative CBT timer, interruption/resume and enforced submission deadline (the current countdown is a UI guide only).
- AI contextual entry points across modules, and richer offline synchronization center; maintain scope and explicit online/offline behavior.
- Further split App.tsx into separate feature route components, deeper visual-regression, accessibility and cross-device testing, staging integration and production verification.

Validation here uses synthetic demo data and does not establish production integration readiness.

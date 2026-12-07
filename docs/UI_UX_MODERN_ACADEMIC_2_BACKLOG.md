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

## Second implementation: P1–P3 and backend
- Weekly recurring timetable calendar, date/week navigation, class/day filtering and CSV; grade matrix with atomic bulk-update API and per-cell validation. Student dossier has scoped attendance, grades, published reports, invoices, loans, wallet summary and CSV exports as permitted.
- CBT start/save/submit routes persist attempts and individual answers. The deadline derives from stored start time and exam duration, server rejects late answer changes, and expired sessions finalize using the last saved answers when contacted. Resume does not reset duration; answer key remains server-only.
- Specialist roles LIBRARIAN, CANTEEN_OPERATOR and FINANCE_OFFICER are provisionable and receive narrow school/plan policies. Students can read catalog/own loans, view their own wallet and order from demo canteen with authoritative item prices, idempotency, available stock, balance and daily limit. Production payment restrictions remain until a real provider is configured; loans are issued by library staff.
- Private school inbox combines targeted broadcasts and role announcements, polling every 15 seconds while the menu is visible. Read status/preferences persisted by user+school; external EMAIL/WHATSAPP/PUSH delivery uses existing gateway worker and respects preferences. PostgreSQL schema v9 adds workspacePreferences with tenant isolation and unique user/school key.
- Search filters matching data before cap, includes catalog records, and uses optional record deep links/highlights on supported screens. Context-aware AI advisor entry point for existing authorized roles and M29; offline center exposes existing encrypted attendance queue and sync controls.
- AcademicWorkspace and WorkspacePanels lazy-loaded, with additional keyboard/focus and responsive regression checks. Existing PostgreSQL, Redis, Midtrans, S3, ClamAV, SSO, Dapodik and profiles preserved.

### Remaining integration/quality boundaries
- Gateway credentials/actual external push delivery acceptance, full production staging/pgvector/Redis verification and device-specific visual/accessibility acceptance require actual environment. Inbox uses bounded polling, not SSE/WebSocket, and no peer-to-peer chat. CBT deadline is enforced on requests, not a separate background finalization worker. Calendar represents recurring timetable, not a school holiday/override scheduling service.
- Scope of dossier is permitted academic/financial/loan/wallet data, not confidential counseling or medical records. AI guidance remains subject to existing provider, quota and role rules; no mutation by AI. Search deep linking is supported for rendered records; some legacy screens still navigate only to the module. Bulk operations implemented for grades, not every possible module. App shell and legacy JSX remain; major new views and many previous features are lazy components.
- Managed deployments must run existing relational schema migration process before starting v9 runtime. Run the isolated PostgreSQL migration/persistence/RLS test using an empty disposable database: `EDUMORA_WORKSPACE_TEST_DATABASE_URL=postgresql://... node tests/workspace-relational.ts`. Never point this test to a live database.

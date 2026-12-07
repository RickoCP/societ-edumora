# 50-module route inventory (static audit)

This inventory is generated from actual route declarations and the backend entitlement mapping after the staging migration. A route is not proof of complete, secure business behavior. Shared/module-composite UI and simulated integrations need further validation. No penetration test claim.

| Module | Name | Routes | Coverage observation |
|---|---|---:|---|
| M01 | SaaS Platform Management | 26 | Tested locally (incl. `/saas/integrations/status` honest adapter status); live external services pending |
| M02 | Yayasan Management | 1 | Route present & tenant-isolated; full multi-school E2E pending |
| M03 | Identity & Access Management | 12 | Tested locally (8 synthetic demo roles incl. `SCHOOL_ADMIN`, MFA, invitations, SSO PKCE); live email sandbox pending |
| M04 | School Master Data | 4 | Route present & tested |
| M05 | Student Information System | 3 | `GET`, `POST`, `PATCH /students/:id` tested (NIS uniqueness + RBAC + cross-tenant) |
| M06 | Academic Management | 3 | `GET`, `POST`, `DELETE /timetables/:id` tested (clash detection + RBAC) |
| M07 | Smart Attendance | 3 | Online + encrypted offline batch replay tested |
| M08 | Grade & Digital Report Card | 7 | Lifecycle & teacher classroom scope tested |
| M09 | Learning Management System | 5 | `GET/POST/DELETE /lms/modules`, assignments & teacher scope tested |
| M10 | CBT & Examination | 3 | Auto-scoring, token & learner scope tested |
| M11 | School Finance | 3 | Invoice validation & demo payment tested; live school gateway pending |
| M12 | Digital Student Wallet | 3 | Demo only; non-demo mutations intentionally fail-closed `503` until gateway verified |
| M13 | Smart Canteen | 5 | Menu CRUD (`GET/POST/PUT/DELETE /canteen/items`) + demo POS order tested; non-demo payments fail-closed `503` |
| M14 | Smart Student Card | 2 | Active/freeze toggle tested |
| M15 | PPDB / Admissions | 7 | Public submission, consent, quota & enrollment tested |
| M16 | HR & Payroll | 9 | Employee CRUD (`GET/POST/PUT/DELETE /hr/employees` + duplicate NIP `409`), leave approval & payroll tested |
| M17 | Library Management | 6 | Book CRUD (`GET/POST/PUT/DELETE /library/books` + active-loan `409`) & circulation tested |
| M18 | Inventory & Asset Management | 4 | Asset CRUD (`GET/POST/PUT/DELETE /assets`) tested |
| M19 | Counseling & Student Affairs | 2 | Confidential RBAC (teacher denied) tested |
| M20 | Communication Center | 5 | Announcements (`GET/POST/DELETE`) & signed notification gateway queue tested |
| M21 | Parent Portal | 3 | Ownership-scoped children, invoices & daily limit tested |
| M05 | M07 | 2 | Route present; E2E business coverage incomplete |
| M22 | Student Portal | 1 | Route present; E2E business coverage incomplete |
| M05 | M08 | 2 | Route present; E2E business coverage incomplete |
| M23 | Teacher Portal | 1 | Dedicated `GET /teacher-portal/me` (class-scoped) + `TeacherPortalPanel` implemented & tested |
| M06 | M07 | 2 | Route present; E2E business coverage incomplete |
| M24 | School Website Builder & CMS | 7 | New staging features tested locally; external services not verified |
| M25 | School Events & Extracurricular | 5 | Registration, attendance and cancellation tested; paid registration pending |
| M26 | School Transportation | 2 | Route present; E2E business coverage incomplete |
| M27 | School Health & UKS | 2 | Route present; E2E business coverage incomplete |
| M28 | Analytics & Reporting | 1 | Route present; E2E business coverage incomplete |
| M01 | M08 | 25 | New staging features tested locally; external services not verified |
| M29 | Edumora AI | 1 | Route present; E2E business coverage incomplete |
| M30 | Automation & Integration Engine | 1 | Route present; E2E business coverage incomplete |
| M31 | Adaptive Learning & Personalization | 1 | Route present; E2E business coverage incomplete |
| M32 | Student Digital Portfolio | 1 | Route present; E2E business coverage incomplete |
| M33 | Project-Based Learning & STEM | 1 | Route present; E2E business coverage incomplete |
| M34 | Teacher Development & Training | 1 | Route present; E2E business coverage incomplete |
| M35 | School Safety & Emergency Management | 1 | Route present; E2E business coverage incomplete |
| M36 | Student Wellbeing & Anti-Bullying | 2 | Route present; E2E business coverage incomplete |
| M37 | Inclusive Education & Accessibility | 1 | Route present; E2E business coverage incomplete |
| M38 | Parent Engagement & Volunteering | 2 | Route present; E2E business coverage incomplete |
| M39 | Alumni Network & Career Center | 1 | Route present; E2E business coverage incomplete |
| M40 | Scholarship & Financial Aid | 1 | Route present; E2E business coverage incomplete |
| M41 | School Marketplace & Cooperative | 1 | Route present; E2E business coverage incomplete |
| M42 | Facility Booking & Resource Mgmt | 3 | Rooms, collision-checked reserve & `DELETE /facilities/reserve/:id` tested |
| M43 | Accreditation & Quality Assurance | 1 | Route present; E2E business coverage incomplete |
| M44 | School Strategic Planning & Budgeting | 1 | Route present; E2E business coverage incomplete |
| M45 | Document Management & Digital Approval | 4 | New staging features tested locally; external services not verified |
| M46 | Compliance, Privacy & Data Governance | 5 | Privacy request workflow tested; policy and fulfillment pending |

## Actual route inventory

### M01 — SaaS Platform Management
- `GET /platform/tenants`
- `GET /saas/plans`
- `POST /saas/register`
- `POST /saas/platform/provision`
- `GET /saas/me`
- `GET /saas/platform/overview`
- `PATCH /saas/platform/plans/:code`
- `PATCH /saas/platform/tenants/:id/status`
- `POST /saas/schools`
- `POST /saas/users`
- `GET /saas/setup`
- `POST /saas/setup/year`
- `POST /saas/setup/classroom`
- `POST /saas/setup/import-students`
- `GET /saas/export`
- `PATCH /saas/settings`
- `GET /saas/invoices`
- `POST /saas/invoices`
- `POST /saas/billing/quote`
- `POST /saas/platform/invoices/:id/reconcile`
- `POST /saas/invoices/:id/reconcile`
- `POST /saas/webhooks/midtrans`
- `GET /saas/support`
- `POST /saas/support`
- `PATCH /saas/platform/support/:id`
- `POST /saas/invitations`

### M02 — Yayasan Management
- `GET /schools`

### M03 — Identity & Access Management
- `GET /auth/config`
- `POST /auth/login`
- `GET /auth/me`
- `POST /auth/switch-context`
- `POST /auth/logout`
- `POST /auth/request-verification`
- `POST /auth/verify-email`
- `POST /auth/request-reset`
- `POST /auth/reset-password`
- `POST /auth/accept-invite`
- `POST /auth/mfa/setup`
- `POST /auth/mfa/enable`

### M04 — School Master Data
- `GET /schools/:schoolId/overview`
- `GET /schools/:schoolId/subjects`
- `POST /schools/:schoolId/subjects`
- `GET /schools/:schoolId/classrooms`

### M05 — Student Information System
- `GET /schools/:schoolId/students`
- `POST /schools/:schoolId/students`

### M06 — Academic Management
- `GET /schools/:schoolId/timetables`
- `POST /schools/:schoolId/timetables`

### M07 — Smart Attendance
- `GET /schools/:schoolId/attendance/sessions`
- `POST /schools/:schoolId/attendance/sessions`
- `POST /schools/:schoolId/attendance/records`

### M08 — Grade & Digital Report Card
- `GET /schools/:schoolId/assessments`
- `POST /schools/:schoolId/assessments`
- `GET /schools/:schoolId/grades`
- `POST /schools/:schoolId/grades`
- `GET /schools/:schoolId/report-cards`
- `POST /schools/:schoolId/report-cards/:id/approve`
- `POST /schools/:schoolId/report-cards/:id/publish`

### M09 — Learning Management System
- `GET /schools/:schoolId/lms/modules`
- `POST /schools/:schoolId/lms/modules`
- `GET /schools/:schoolId/lms/assignments`
- `POST /schools/:schoolId/lms/assignments`

### M10 — CBT & Examination
- `GET /schools/:schoolId/cbt/exams`
- `GET /schools/:schoolId/cbt/exams/:id/questions`
- `POST /schools/:schoolId/cbt/exams/:id/submit`

### M11 — School Finance
- `GET /schools/:schoolId/invoices`
- `POST /schools/:schoolId/invoices`
- `POST /schools/:schoolId/invoices/:invoiceId/pay`

### M12 — Digital Student Wallet
- `GET /schools/:schoolId/wallets`
- `GET /schools/:schoolId/wallets/:studentId/transactions`
- `POST /schools/:schoolId/wallets/:studentId/topup`

### M13 — Smart Canteen
- `GET /schools/:schoolId/canteen/items`
- `POST /schools/:schoolId/canteen/order`

### M14 — Smart Student Card
- `GET /schools/:schoolId/smart-cards`
- `POST /schools/:schoolId/smart-cards/:id/toggle-freeze`

### M15 — PPDB / Admissions
- `GET /schools/:schoolId/admissions/periods`
- `GET /schools/:schoolId/admissions/applications`
- `POST /schools/:schoolId/admissions/applications`
- `POST /schools/:schoolId/admissions/applications/:id/status`
- `POST /schools/:schoolId/admissions/applications/:id/enroll`
- `POST /public/sites/:slug/:schoolId/admissions`
- `POST /schools/:schoolId/admissions/periods`

### M16 — HR & Payroll
- `GET /schools/:schoolId/hr/employees`
- `GET /schools/:schoolId/hr/attendances`
- `GET /schools/:schoolId/hr/leave-requests`
- `POST /schools/:schoolId/hr/leave-requests`
- `POST /schools/:schoolId/hr/leave-requests/:id/approve`
- `GET /schools/:schoolId/hr/payroll`

### M17 — Library Management
- `GET /schools/:schoolId/library/books`
- `POST /schools/:schoolId/library/borrow`
- `POST /schools/:schoolId/library/return`

### M18 — Inventory & Asset Management
- `GET /schools/:schoolId/assets`
- `POST /schools/:schoolId/assets`

### M19 — Counseling & Student Affairs
- `GET /schools/:schoolId/counseling/cases`
- `GET /schools/:schoolId/counseling/behavior`

### M20 — Communication Center
- `GET /schools/:schoolId/announcements`
- `POST /schools/:schoolId/announcements`
- `GET /schools/:schoolId/broadcasts`
- `POST /schools/:schoolId/broadcasts/send`

### M21 — Parent Portal
- `GET /parent-portal/my-children`
- `POST /parent-portal/invoices/:id/pay`
- `POST /parent-portal/wallet/:walletId/daily-limit`

### M05 — M07
- `GET /schools/:schoolId/students`
- `POST /schools/:schoolId/students`

### M22 — Student Portal
- `GET /student-portal/me`

### M05 — M08
- `GET /schools/:schoolId/students`
- `POST /schools/:schoolId/students`

### M23 — Teacher Portal
- `GET /teacher-portal/me` (strictly `classAccess`-scoped; student & parent denied `403`)

### M06 — M07
- `GET /schools/:schoolId/timetables`
- `POST /schools/:schoolId/timetables`

### M24 — School Website Builder & CMS
- `GET /schools/:schoolId/website`
- `POST /schools/:schoolId/website`
- `GET /public/sites/:slug/:schoolId`
- `GET /public/domain/:domain`
- `GET /saas/domains`
- `POST /saas/domains`
- `POST /saas/domains/:id/verify`

### M25 — School Events & Extracurricular
- `GET /schools/:schoolId/events`
- `POST /schools/:schoolId/events`
- `POST /schools/:schoolId/events/:id/register`
- `PATCH /schools/:schoolId/events/:id/status`
- `PATCH /schools/:schoolId/events/:id/registrations/:registrationId`

### M26 — School Transportation
- `GET /schools/:schoolId/transport/routes`
- `GET /schools/:schoolId/transport/manifest`

### M27 — School Health & UKS
- `GET /schools/:schoolId/health/profiles`
- `GET /schools/:schoolId/health/clinic-visits`

### M28 — Analytics & Reporting
- `GET /schools/:schoolId/analytics/snapshot`

### M01 — M08
- `GET /platform/tenants`
- `GET /saas/plans`
- `POST /saas/register`
- `POST /saas/platform/provision`
- `GET /saas/me`
- `GET /saas/platform/overview`
- `PATCH /saas/platform/plans/:code`
- `PATCH /saas/platform/tenants/:id/status`
- `POST /saas/schools`
- `POST /saas/users`
- `GET /saas/setup`
- `POST /saas/setup/year`
- `POST /saas/setup/classroom`
- `POST /saas/setup/import-students`
- `GET /saas/export`
- `PATCH /saas/settings`
- `GET /saas/invoices`
- `POST /saas/invoices`
- `POST /saas/billing/quote`
- `POST /saas/platform/invoices/:id/reconcile`
- `POST /saas/invoices/:id/reconcile`
- `POST /saas/webhooks/midtrans`
- `GET /saas/support`
- `POST /saas/support`
- `PATCH /saas/platform/support/:id`
- `POST /saas/invitations`

### M29 — Edumora AI
- `POST /ai/generate-pedagogical-advice`

### M30 — Automation & Integration Engine
- `GET /schools/:schoolId/automation/rules`

### M31 — Adaptive Learning & Personalization
- `GET /schools/:schoolId/adaptive/skills`

### M32 — Student Digital Portfolio
- `GET /schools/:schoolId/portfolio/artifacts`

### M33 — Project-Based Learning & STEM
- `GET /schools/:schoolId/pbl/projects`

### M34 — Teacher Development & Training
- `GET /schools/:schoolId/training/records`

### M35 — School Safety & Emergency Management
- `GET /schools/:schoolId/emergency/drills`

### M36 — Student Wellbeing & Anti-Bullying
- `GET /schools/:schoolId/wellbeing/reports`
- `POST /schools/:schoolId/wellbeing/report`

### M37 — Inclusive Education & Accessibility
- `GET /schools/:schoolId/inclusive/iep-plans`

### M38 — Parent Engagement & Volunteering
- `GET /schools/:schoolId/parent-conferences`
- `POST /schools/:schoolId/parent-conferences/:id/book`

### M39 — Alumni Network & Career Center
- `GET /schools/:schoolId/alumni`

### M40 — Scholarship & Financial Aid
- `GET /schools/:schoolId/scholarships`

### M41 — School Marketplace & Cooperative
- `GET /schools/:schoolId/cooperative/items`

### M42 — Facility Booking & Resource Mgmt
- `GET /schools/:schoolId/facilities`
- `POST /schools/:schoolId/facilities/reserve`

### M43 — Accreditation & Quality Assurance
- `GET /schools/:schoolId/accreditation/standards`

### M44 — School Strategic Planning & Budgeting
- `GET /schools/:schoolId/budget/plans`

### M45 — Document Management & Digital Approval
- `GET /schools/:schoolId/documents`
- `GET /schools/:schoolId/media`
- `POST /schools/:schoolId/media`
- `GET /schools/:schoolId/media/:id`

### M46 — Compliance, Privacy & Data Governance
- `GET /schools/:schoolId/audit-logs`
- `GET /saas/privacy`
- `POST /saas/privacy`
- `PATCH /saas/privacy/:id`
- `GET /saas/privacy/:id/export`

## Release checks
- Review every route for field validation, object-level RBAC, tenant/school scope, plan and quota.
- Run browser E2E for each role and module, actual provider sandbox checks and load tests.
- Do not equate seeded assertions, module registry status or route counts with completed modules.

## Additional verified coverage
- Dynamic router inventory (`tests/saas-route-security.ts`) checked **121 school endpoint/method combinations** against unauthenticated and foreign-tenant requests (**242 assertions**) plus **89 BASIC plan denials**.
- P0–P3 role matrix (`tests/saas-p03.ts`) verified **321 role-specific denial assertions** across teacher, student, and parent accounts, plus pagination, offline replay/conflict, add-on settlement/refund, vector scope, notification idempotency, SSO nonce/replay, and privacy access revocation.
- CRUD & integration audit (`tests/saas-crud-audit.ts`) verified all 16 restored/hardened CRUD endpoints (happy path, `400`/`404`/`409` guards, RBAC, cross-tenant `403`), M23 Teacher Portal (`/teacher-portal/me`), `/saas/integrations/status` (no secrets exposed), Dapodik SSRF guard & non-demo `503` fail-closed behavior, and 24x parallel cross-tenant reads.
- M47 Knowledge Hub: `GET` and `POST /schools/:schoolId/knowledge/documents`; lexical + pgvector retrieval with tenant/school/role scoping and explicit provider vs demo labeling.
- Schema v8: 55+ school GET routes hydrated with scoped aggregates in PostgreSQL; CI (`.github/workflows/saas-quality.yml`) runs PostgreSQL 17 + pgvector integration tests and four Playwright Chromium smoke tests alongside all 13 SaaS test suites.

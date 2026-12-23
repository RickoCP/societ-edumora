# EDUMORA MASTER FEATURE REGISTRY (50 MODULES)

> **Document Status:** Active Canonical Registry  
> **Rule:** Every module must have genuine database tables, domain rules, API endpoints, responsive UI, RBAC checks, and automated tests. No dummy UIs or unverified claims.

## Summary Status Counters
- **Total Master Modules:** 50
- **Verified Core (CRUDA + automated tests):** 21 (M01, M02, M03, M05, M06, M07, M08, M09, M10, M15, M16, M17, M18, M20, M21, M22, M23, M24, M26, M28, M46)
- **Operational CRUD Expanded (via `domain-actions.ts`, pending live staging acceptance):** 22 (M04, M14, M19, M27, M30, M31, M32, M33, M34, M35, M36, M37, M38, M39, M40, M41, M42, M43, M44, M45, M48, M49)
- **Demo / External Provider Gated (do NOT advertise real-money production before sandbox/provider verification):** 7 (M11, M12, M13, M25, M29, M47, M50)
- **Blocked:** 0

---

## Master Feature Table

| Code | Module Name | Bounded Context | Phase | Dependencies | Current Status | Verification Evidence |
|---|---|---|---|---|---|---|
| **M01** | SaaS Platform Management | Platform & Billing | Fase 1 | None | `VERIFIED` | Control Center P0–P3 suite, 5-role RBAC, schema v14 |
| **M02** | Yayasan Management | Multi-Unit Foundation | Fase 1 | M01 | `VERIFIED` | Multi-school onboarding, quote, context switch |
| **M03** | Identity & Access Management | Security & Auth | Fase 1 | M01 | `VERIFIED` | RBAC, MFA, impersonation full logout cleanup, audit |
| **M04** | School Master Data | Academic Master | Fase 1 | M02, M03 | `PARTIAL` | Subjects/classrooms/academic year create & delete; archive pending |
| **M05** | Student Information System | SIS & Records | Fase 2 | M04 | `VERIFIED` | Tenant-scoped unique NIS, enrollment, PATCH, dossier |
| **M06** | Academic Management | Scheduling & Curriculum | Fase 2 | M04, M05 | `VERIFIED` | Clash detection engine, exceptions, ICS export |
| **M07** | Smart Attendance | Operations & Monitoring | Fase 2 | M05, M06 | `VERIFIED` | Session + offline-batch encrypted vault sync |
| **M08** | Grade & Digital Report Card | Assessment | Fase 2 | M06, M07 | `VERIFIED` | Formatif/Sumatif, approve/publish + revisionReason guard |
| **M09** | Learning Management System | E-Learning | Fase 3 | M06 | `VERIFIED` | Course modules, assignment submission & grading |
| **M10** | CBT & Examination | Assessment Engine | Fase 3 | M09 | `VERIFIED` | Question bank, start/save/submit, expiry worker |
| **M11** | School Finance | Accounting & Billing | Fase 2 | M05 | `PROVIDER_GATED` | Demo-only `/pay` guard (`503` outside demo); real SPP bank settlement pending |
| **M12** | Digital Student Wallet | Stored Value | Fase 5 | M11 | `PROVIDER_GATED` | Demo-only topup w/ `Idempotency-Key`; real funding pending |
| **M13** | Smart Canteen | POS & Merchant | Fase 5 | M12 | `PROVIDER_GATED` | Midtrans Snap contract & stock locking; sandbox E2E pending |
| **M14** | Smart Student Card | Physical & Virtual ID | Fase 5 | M05 | `OPERATIONAL_CRUD` | List, freeze/unfreeze, issue (`POST`), replace (`POST /:id/replace`) |
| **M15** | PPDB / Admissions | Acquisition & Pipeline | Fase 4 | M04, M05 | `VERIFIED` | Public registration & SIS student conversion |
| **M16** | HR & Payroll | Workforce | Fase 5 | M04 | `VERIFIED` | Employees CRUD, attendance, leave, payroll (`pay` demo-gated) |
| **M17** | Library Management | Circulation | Fase 5 | M05 | `VERIFIED` | ISBN catalog, loan & return, borrowed-book delete guard |
| **M18** | Inventory & Asset Management | Facilities | Fase 5 | M04 | `VERIFIED` | Asset CRUD with tenant isolation |
| **M19** | Counseling & Student Affairs | Confidential Guidance | Fase 5 | M05 | `OPERATIONAL_CRUD` | BK CRU + tenant scoping + `STRICT_BK_ONLY` redaction for Yayasan + read audit |
| **M20** | Communication Center | Messaging & Broadcast | Fase 3 | M03 | `VERIFIED` | Announcements CRUD, targeting, SSE live inbox & outbox queue |
| **M21** | Parent Portal | Guardian Experience | Fase 3 | M05, M07, M11 | `VERIFIED` | Linked-child verification, distinct Jemputan icon, demo pay guard |
| **M22** | Student Portal | Learner Experience | Fase 3 | M05, M08, M09 | `VERIFIED` | Self-scoped record isolation, card, CBT & LMS submit |
| **M23** | Teacher Portal | Educator Workspace | Fase 2 | M06, M07, M08 | `VERIFIED` | Assignment-scoped workspace |
| **M24** | School Website Builder & CMS | Public Digital Presence | Fase 4 | M04 | `VERIFIED` | Strict JSON renderer, CRUD editor & publish toggle |
| **M25** | School Events & Extracurricular | Student Life | Fase 3 | M05 | `PROVIDER_GATED` | Free event CRUD/consent active; paid tickets/refunds demo-gated |
| **M26** | School Transportation | Logistics & Safety | Fase 5 | M05 | `VERIFIED` | Edumora Move zones, handovers, GPS telemetry, shuttle |
| **M27** | School Health & UKS | Medical & Safety | Fase 5 | M05 | `OPERATIONAL_CRUD` | Profiles GET/PUT (`tenantId` scoped), clinic visits GET/POST, read audit |
| **M28** | Analytics & Reporting | Business Intelligence | Fase 7 | All core | `VERIFIED` | SQL-aggregated KPI views & CSV export |
| **M29** | Edumora AI | Intelligent Assistance | Fase 7 | M28, M47 | `PROVIDER_GATED` | Quota, throttle (`429`), drafts CRUD; live LLM output review pending |
| **M30** | Automation & Integration Engine | Event Workflows | Fase 7 | All core | `OPERATIONAL_CRUD` | Workflow rules GET/POST/PATCH/DELETE (`domain-actions.ts`) |
| **M31** | Adaptive Learning & Personalization | Pedagogy Engine | Fase 7 | M08, M09 | `OPERATIONAL_CRUD` | Diagnostic skills GET/POST/PATCH with classroom scope |
| **M32** | Student Digital Portfolio | Achievement Archive | Fase 6 | M05 | `OPERATIONAL_CRUD` | Artifacts GET/POST/PATCH verification workflow |
| **M33** | Project-Based Learning & STEM | Collaborative Learning | Fase 6 | M06 | `OPERATIONAL_CRUD` | P5/STEM projects GET/POST/PATCH progress & score |
| **M34** | Teacher Development & Training | Faculty Growth | Fase 6 | M16 | `OPERATIONAL_CRUD` | CPD training GET/POST with duplicate certificate guard |
| **M35** | School Safety & Emergency Management | Crisis Operations | Fase 6 | M05, M20 | `OPERATIONAL_CRUD` | Drills GET/POST/PATCH headcount & resolution |
| **M36** | Student Wellbeing & Anti-Bullying | Student Safety | Fase 6 | M19 | `OPERATIONAL_CRUD` | Safe-haven reporting, anonymous complainant redaction, TPPK triage, read audit |
| **M37** | Inclusive Education & Accessibility | Specialized Learning | Fase 6 | M05 | `OPERATIONAL_CRUD` | IEP plans GET/POST/PATCH (`tenantId` scoped) + read audit |
| **M38** | Parent Engagement & Volunteering | Community Relations | Fase 6 | M21 | `OPERATIONAL_CRUD` | Conference slots POST/PATCH/DELETE w/ clash guard + booking |
| **M39** | Alumni Network & Career Center | Post-Graduation | Fase 7 | M05 | `OPERATIONAL_CRUD` | Opt-in alumni directory GET/POST/PATCH/DELETE (consent revoke) |
| **M40** | Scholarship & Financial Aid | Financial Assistance | Fase 5 | M11 | `OPERATIONAL_CRUD` | Programs & applications CRUD w/ budget-cap enforcement |
| **M41** | School Marketplace & Cooperative | Retail & Inventory | Fase 5 | M11, M12 | `OPERATIONAL_CRUD` | Items CRUD w/ unique SKU & orders w/ stock deduction (`WALLET` demo-gated) |
| **M42** | Facility Booking & Resource Mgmt | Campus Logistics | Fase 5 | M04 | `OPERATIONAL_CRUD` | Rooms CRUD & reservation approval/reschedule w/ clash guard |
| **M43** | Accreditation & Quality Assurance | Governance | Fase 6 | M04, M45 | `OPERATIONAL_CRUD` | BAN-S/M standards GET/PATCH |
| **M44** | School Strategic Planning & Budgeting | Fiscal Strategy | Fase 6 | M11 | `OPERATIONAL_CRUD` | RAPBS workplans GET/POST/PATCH |
| **M45** | Document Management & Digital Approval | Office Automation | Fase 5 | M04 | `OPERATIONAL_CRUD` | Formal documents CRUD/approval + media vault |
| **M46** | Compliance, Privacy & Data Governance | Legal Compliance | Fase 1 | M03 | `VERIFIED` | UU PDP requests, export, revoke-access & audit logs |
| **M47** | Edumora AI Knowledge Hub | Enterprise RAG | Fase 7 | M29 | `PROVIDER_GATED` | ACL-filtered lexical & optional pgvector search; live embedding eval pending |
| **M48** | Early Warning & Student Support | Proactive Intervention | Fase 7 | M07, M08 | `OPERATIONAL_CRUD` | Signals GET/PATCH intervention status & reason |
| **M49** | Offline-First Education | Resilience & Sync | Fase 7 | M07, M09 | `OPERATIONAL_CRUD` | Versioned build-time SW precache + encrypted attendance vault |
| **M50** | Edumora Integration Marketplace | 3rd Party Connectors | Fase 7 | M30 | `PROVIDER_GATED` | Connector status & health check; live Dapodik/WA/SMTP/OIDC pending |

---

## Definition of Done (DoD) per Modul
1. **Schema & Migration:** Explicit types, foreign keys, tenant scoping, validation invariants.
2. **Domain Logic:** Pure business rules, isolated from HTTP layer, tested via unit tests.
3. **Backend API:** REST endpoints with OpenAPI schema, Zod boundary validation, error codes, and request tracking.
4. **RBAC & Isolation:** Server-enforced permissions and tenant checks (adversarial tests included).
5. **Responsive UI:** Web + mobile viewport compatibility, accessible colors, loading/empty/error states.
6. **Automated Verification:** Unit + integration + negative tests passing in test runner.
7. **Audit & Traceability:** Append-only log for sensitive mutations.

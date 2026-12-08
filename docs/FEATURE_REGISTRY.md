# EDUMORA MASTER FEATURE REGISTRY (50 MODULES)

> **Document Status:** Active Canonical Registry  
> **Rule:** Every module must have genuine database tables, domain rules, API endpoints, responsive UI, RBAC checks, and automated tests. No dummy UIs or unverified claims.

## Summary Status Counters
- **Total Master Modules:** 50
- **Verified Complete:** 39 (M01-M24, M26, M27, M29, M35, M36, M37, M38, M40, M41, M42, M43, M44, M45, M46, M50)
- **Active / Foundation Ready:** 11 (M25, M28, M30, M31, M32, M33, M34, M39, M47, M48, M49)
- **Blocked:** 0

---

## Master Feature Table

| Code | Module Name | Bounded Context | Phase | Dependencies | Current Status | Verification Evidence |
|---|---|---|---|---|---|---|
| **M01** | SaaS Platform Management | Platform & Billing | Fase 1 | None | `VERIFIED` | Unit + Tenant isolation test suite |
| **M02** | Yayasan Management | Multi-Unit Foundation | Fase 1 | M01 | `VERIFIED` | Multi-school aggregation tests |
| **M03** | Identity & Access Management | Security & Auth | Fase 1 | M01 | `VERIFIED` | RBAC test suite & session audit |
| **M04** | School Master Data | Academic Master | Fase 1 | M02, M03 | `VERIFIED` | School, subjects, classrooms CRUD + settings |
| **M05** | Student Information System | SIS & Records | Fase 2 | M04 | `VERIFIED` | Unique NIS, classroom enrollment, dossier |
| **M06** | Academic Management | Scheduling & Curriculum | Fase 2 | M04, M05 | `VERIFIED` | Clash detection engine (teacher/room conflict) |
| **M07** | Smart Attendance | Operations & Monitoring | Fase 2 | M05, M06 | `VERIFIED` | Session + idempotent check-in record suite |
| **M08** | Grade & Digital Report Card | Assessment | Fase 2 | M06, M07 | `VERIFIED` | Formatif/Sumatif, approval state machine |
| **M09** | Learning Management System | E-Learning | Fase 3 | M06 | `VERIFIED` | Course modules, assignment grading suite |
| **M10** | CBT & Examination | Assessment Engine | Fase 3 | M09 | `VERIFIED` | Question bank, auto-scoring test suite |
| **M11** | School Finance | Accounting & Billing | Fase 2 | M05 | `VERIFIED` | Invoice generation & balanced ledger audit |
| **M12** | Digital Student Wallet | Stored Value | Fase 5 | M11 | `VERIFIED` | Ledger debit/topup balance integrity suite |
| **M13** | Smart Canteen | POS & Merchant | Fase 5 | M12 | `VERIFIED` | Real-time stock reservation & wallet checkout |
| **M14** | Smart Student Card | Physical & Virtual ID | Fase 5 | M05 | `VERIFIED` | NFC chip UID & anti-clone dynamic token |
| **M15** | PPDB / Admissions | Acquisition & Pipeline | Fase 4 | M04, M05 | `VERIFIED` | Public registration & SIS student conversion |
| **M16** | HR & Payroll | Workforce | Fase 5 | M04 | `VERIFIED` | Staff attendances, leave approvals & payroll |
| **M17** | Library Management | Circulation | Fase 5 | M05 | `VERIFIED` | ISBN catalog, loan & return fine suite |
| **M18** | Inventory & Asset Management | Facilities | Fase 5 | M04 | `VERIFIED` | Asset codes, room tracking & maintenance |
| **M19** | Counseling & Student Affairs | Confidential Guidance | Fase 5 | M05 | `VERIFIED` | Strict BK confidential RBAC isolation (read-only dossier + character log) |
| **M20** | Communication Center | Messaging & Broadcast | Fase 3 | M03 | `VERIFIED` | Announcements CRUD, targeting, SSE live inbox & outbox queue |
| **M21** | Parent Portal | Guardian Experience | Fase 3 | M05, M07, M11 | `VERIFIED` | Linked-child verification filter, smart card, online pay & conferences |
| **M22** | Student Portal | Learner Experience | Fase 3 | M05, M08, M09 | `VERIFIED` | Self-scoped record isolation, card, CBT & LMS assignment submit |
| **M23** | Teacher Portal | Educator Workspace | Fase 2 | M06, M07, M08 | `VERIFIED` | Assignment-scoped workspace |
| **M24** | School Website Builder & CMS | Public Digital Presence | Fase 4 | M04 | `VERIFIED` | Strict JSON renderer, CRUD editor & publish toggle |
| **M25** | School Events & Extracurricular | Student Life | Fase 3 | M05 | `FOUNDATION_ACTIVE` | Event CRUD, capacity & consent guard |
| **M26** | School Transportation | Logistics & Safety | Fase 5 | M05 | `VERIFIED` | Bus routes & passenger check-in manifest (read-only view) |
| **M27** | School Health & UKS | Medical & Safety | Fase 5 | M05 | `VERIFIED` | Medical profiles, allergies & clinic visits (read-only view) |
| **M28** | Analytics & Reporting | Business Intelligence | Fase 7 | All core | `FOUNDATION_ACTIVE` | Multi-tenant aggregated KPI views |
| **M29** | Edumora AI | Intelligent Assistance | Fase 7 | M28, M47 | `VERIFIED` | Server gateway & Kurikulum Merdeka AI Engine |
| **M30** | Automation & Integration Engine | Event Workflows | Fase 7 | All core | `FOUNDATION_ACTIVE` | Workflow rules view & event triggers |
| **M31** | Adaptive Learning & Personalization | Pedagogy Engine | Fase 7 | M08, M09 | `FOUNDATION_ACTIVE` | Diagnostic mastery view |
| **M32** | Student Digital Portfolio | Achievement Archive | Fase 6 | M05 | `FOUNDATION_ACTIVE` | Portfolio showcase view |
| **M33** | Project-Based Learning & STEM | Collaborative Learning | Fase 6 | M06 | `FOUNDATION_ACTIVE` | Group rubric showcase view |
| **M34** | Teacher Development & Training | Faculty Growth | Fase 6 | M16 | `FOUNDATION_ACTIVE` | Competency & training view |
| **M35** | School Safety & Emergency Management | Crisis Operations | Fase 6 | M05, M20 | `VERIFIED` | Muster headcount progress tally (read-only view) |
| **M36** | Student Wellbeing & Anti-Bullying | Student Safety | Fase 6 | M19 | `VERIFIED` | Anonymous safe-haven reporting & TPPK triage workflow |
| **M37** | Inclusive Education & Accessibility | Specialized Learning | Fase 6 | M05 | `VERIFIED` | Individualized Education Program (IEP) view |
| **M38** | Parent Engagement & Volunteering | Community Relations | Fase 6 | M21 | `VERIFIED` | 1-on-1 parent conference booking engine |
| **M39** | Alumni Network & Career Center | Post-Graduation | Fase 7 | M05 | `FOUNDATION_ACTIVE` | Opt-in alumni directory view |
| **M40** | Scholarship & Financial Aid | Financial Assistance | Fase 5 | M11 | `VERIFIED` | Multi-tier scholarship directory view |
| **M41** | School Marketplace & Cooperative | Retail & Inventory | Fase 5 | M11, M12 | `VERIFIED` | Uniform/book catalog view |
| **M42** | Facility Booking & Resource Mgmt | Campus Logistics | Fase 5 | M04 | `VERIFIED` | Time-slot collision rejection engine & booking CRUD |
| **M43** | Accreditation & Quality Assurance | Governance | Fase 6 | M04, M45 | `VERIFIED` | BAN-S/M 8-standard compliance view |
| **M44** | School Strategic Planning & Budgeting | Fiscal Strategy | Fase 6 | M11 | `VERIFIED` | RAPBS annual workplans view |
| **M45** | Document Management & Digital Approval | Office Automation | Fase 5 | M04 | `VERIFIED` | Formal documents, e-approvals & private S3/ClamAV media vault |
| **M46** | Compliance, Privacy & Data Governance | Legal Compliance | Fase 1 | M03 | `VERIFIED` | Consent records, privacy workflow & audit logs (UU PDP) |
| **M47** | Edumora AI Knowledge Hub | Enterprise RAG | Fase 7 | M29 | `FOUNDATION_ACTIVE` | ACL-filtered lexical & optional pgvector search over school SOPs |
| **M48** | Early Warning & Student Support | Proactive Intervention | Fase 7 | M07, M08 | `FOUNDATION_ACTIVE` | Explainable multi-factor dropout risk monitor |
| **M49** | Offline-First Education | Resilience & Sync | Fase 7 | M07, M09 | `FOUNDATION_ACTIVE` | AES-256-GCM encrypted `localStorage` attendance vault + offline batch sync |
| **M50** | Edumora Integration Marketplace | 3rd Party Connectors | Fase 7 | M30 | `VERIFIED` | Connectors & health checks (Dapodik, Midtrans, WA, SMTP, S3, OIDC) |

---

## Definition of Done (DoD) per Modul
1. **Schema & Migration:** Explicit types, foreign keys, tenant scoping, validation invariants.
2. **Domain Logic:** Pure business rules, isolated from HTTP layer, tested via unit tests.
3. **Backend API:** REST endpoints with OpenAPI schema, Zod boundary validation, error codes, and request tracking.
4. **RBAC & Isolation:** Server-enforced permissions and tenant checks (adversarial tests included).
5. **Responsive UI:** Web + mobile viewport compatibility, accessible colors, loading/empty/error states.
6. **Automated Verification:** Unit + integration + negative tests passing in test runner.
7. **Audit & Traceability:** Append-only log for sensitive mutations.

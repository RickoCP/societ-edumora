# EDUMORA CHANGELOG

All notable changes to the Edumora platform will be documented in this file.

## [0.6.0] - 2026-11-08 (UI Modernization, Enterprise Sidebar & Mobile Bottom Sheet)
### Added
- **Enterprise Collapsible Sidebar (Desktop):** Modern left sidebar navigation with categorical groupings (`UTAMA`, `AKADEMIK & SISWA`, `OPERASIONAL`, `KESELAMATAN & SARPRAS`, `PORTAL & AI`, `TATA KELOLA`), unit school switcher, user profile card, and desktop collapse/expand toggle.
- **Mobile Native Bottom Sheet (Drawer):** Full iOS/Android-style bottom sheet with pull-handle bar, backdrop blur, 1-tap quick role switcher (6 personas), school unit switcher, and touch-target module directory.
- **Fixed Mobile Bottom Navigation Bar:** Context-aware mobile bottom bar with 4 primary quick-access buttons tailored to the user's role + 1 menu trigger for the bottom sheet.
- **Strict Role-Based Navigation & Page Isolation:** Dynamic filtering of menus and tabs based on authenticated role (`STUDENT`, `PARENT_GUARDIAN`, `HOMEROOM_TEACHER`, `SCHOOL_PRINCIPAL`, `PLATFORM_SUPER_ADMIN`), with automatic redirect guards for unauthorized pages.
- **Anti-Slop Modern Aesthetic:** Clean typography (Plus Jakarta Sans & JetBrains Mono), zero pill badge sandwiches, high-contrast states, and fully responsive layouts from 360px mobile to 1440px+ desktop.

## [0.5.0] - 2026-11-08 (Fase 7 & 8 - User Portals, AI Pedagogical Engine & Integrations)
### Added
- **M21 Parent Portal:** Linked-child verification filter, live school presence tracker, digital SPP invoice payment with simulated Midtrans/QRIS gateway, and child canteen spending limit controls.
- **M22 Student Portal:** Self-scoped learner view, daily timetable, LMS assignments & submission tracking, CBT exam dashboard, and smart card credentials.
- **M29 & M47 Edumora AI Pedagogical Advisor:** Server-side pedagogical engine utilizing `@google/genai` (model `gemini-3.8-flash`) with structured fallback heuristics for Kurikulum Merdeka differentiation, Capaian Pembelajaran, and KKTP rubrics.
- **M38 Parent-Teacher Conferences:** 1-on-1 consultation scheduling with homeroom teachers and discussion agenda tracking.
- **M50 Integration Marketplace:** Two-way synchronization connectors with live status tracking for Kemendikbudristek Dapodik, WhatsApp Business API, and Midtrans Payment Gateway.
- **Automated Verification:** 68 passing tests across 16 comprehensive test suites covering multi-tenant isolation, anti-clash scheduling, BK privacy protection, and portal security.

## [0.4.0] - 2026-11-08 (Fase 5, 6, 7 - Operations, Safety, Governance & Ecosystem)
### Added
- **M12 Digital Student Wallet:** Double-entry ledger balance, parent daily limit, top-up pipeline, and debit audit records.
- **M13 Smart Canteen POS:** Food/beverage catalog, live stock reservation, and cashless student card payment.
- **M14 Smart Student Card:** Physical chip UID (NFC), dynamic anti-clone QR token, and card freeze/unfreeze security toggle.
- **M16 HR, Staff Attendance & Payroll:** Personnel directory, daily check-in logs, multi-tier leave approval, and payslip calculation.
- **M17 Library Circulation:** ISBN book cataloging, available copy tracking, loan management, and auto-calculated overdue fines.
- **M18 Asset & Inventory Management:** Campus equipment registry, room placement, condition classification, and maintenance orders.
- **M19 Counseling & BK Confidential Dossiers:** Strict RBAC/ABAC isolation (denying access to regular teachers; restricted to authorized counselors and headmaster per UU PDP No. 27/2022).
- **M26 Transportation Fleet:** Bus routes, vehicle fleet, driver contacts, and student passenger pickup manifest.
- **M27 School Health & UKS:** Student medical records, allergy warnings, emergency contacts, and clinic visit logs.
- **M35 Emergency Management:** Crisis drill alarms, evacuation muster station headcount tally (100% accounted indicator).
- **M36 Student Wellbeing & Anti-Bullying Safe Haven:** Encrypted anonymous incident reporting and TPPK investigation status.
- **M37 Inclusive Education & Accessibility:** Individualized Education Program (IEP) tracking and special needs accommodations.
- **M42 Facility Booking & Resource Management:** Campus hall and lab reservations with double-booking collision prevention engine.
- **M43 School Accreditation & QA:** BAN-S/M 8-standard compliance evidence vault and self-assessment score tracking.
- **M44 School Strategic Planning & Budgeting:** Annual RAPBS workplans and planned vs realized expenditure tracking.
- **M45 Document Management & Digital Approval:** Official letter numbering, electronic memo routing, and disposition workflows.
- **Expanded Test Suite:** 60 automated tests across 14 test suites verifying wallet debit invariants, BK privacy protection, library inventory, and facility conflict detection.

## [0.3.0] - 2026-11-08 (Fase 3 & 4 - E-Learning, Examination, Website & PPDB Pipeline)
### Added
- **M09 LMS:** Course modules, digital materials, assignments, student submissions, and rubric grading.
- **M10 CBT Examination Engine:** Question bank, security access tokens, server-side timer, and instant auto-scoring.
- **M15 PPDB Admissions:** Public registration portal, official registration numbers, scoring, and automated SIS student enrollment.
- **M20 Communication Center:** Targeted broadcast messages, announcement pins, and delivery outbox.
- **M24 School Website Builder & CMS:** Multi-school digital presence with distinct domain namespaces and content blocks.

## [0.2.0] - 2026-11-08 (Fase 2 - Core School ERP Verified)
### Added
- **M04 Master Data Expansion:** Mata pelajaran (Subjects with KKM), Rombongan Belajar (Classrooms), and Curriculum structures.
- **M06 Academic Scheduling with Clash Detection:** Timetable engine with automatic collision rejection for teachers, classrooms, and rooms on overlapping time windows.
- **M08 Grade & Digital Report Card:** Formatif, Sumatif Lingkup Materi, SAS, weighted score calculation, and hierarchical approval pipeline (`DRAFT` -> `APPROVED` -> `PUBLISHED`).
- **M23 Educator Workspace:** Interactive schedule viewing, class attendance, and grade submissions.
- **Expanded Test Suite:** 28 automated tests covering timetable clash detection, report card state machine, and financial ledger parity.

## [0.1.0] - 2026-11-08 (Fase 0 - Bootstrap & Foundation)
### Added
- Complete architecture documentation suite:
  - `README.md` with quickstart, commands, and topology.
  - `docs/PRD.md` with personas, user journeys, and scope invariants.
  - `docs/FEATURE_REGISTRY.md` mapping all 50 master modules with explicit DoD and verification requirements.
  - `docs/ARCHITECTURE.md` defining modular monolith bounded contexts and multi-tenant scoping.
  - `docs/ERD.md` detailing relational tables, foreign keys, indexes, and constraints.
  - `docs/API_SPEC.md` covering REST OpenAPI endpoints, error codes, and context switching.
  - `docs/RBAC_MATRIX.md` defining permissions and sensitive access rules.
  - `docs/TENANT_ISOLATION.md` detailing threat model and adversarial test plans.
  - `docs/SECURITY_PRIVACY.md` detailing data classification under UU PDP.
  - `docs/DESIGN_SYSTEM.md` defining Plus Jakarta Sans typography and anti-slop rules.
  - `docs/IMPLEMENTATION_PLAN.md` mapping 8 execution phases.
  - `docs/TEST_STRATEGY.md` with testing pyramid and quality gates.
  - `docs/OPERATIONS_RUNBOOK.md` with incident response procedures.
  - `docs/DECISIONS.md` recording ADR-001 through ADR-003 and open questions.
- CI/CD workflow configuration (`.github/workflows/ci.yml`).
- Docker Compose configuration (`docker-compose.yml`) for PostgreSQL + Redis local environment.
- Server-side domain layer, relational store with foreign key enforcement, multi-tenant middleware, and seed data.
- Automated test runner verifying tenant isolation, RBAC matrix, and academic invariants.
- High-density responsive frontend with role switcher, real metrics, and full context switching.

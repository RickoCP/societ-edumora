# EDUMORA PRODUCT REQUIREMENTS DOCUMENT (PRD)

> **Document Version:** 1.0  
> **Target Audience:** Engineering, Product, Security, Stakeholders  
> **Scope:** Full 50 Modules across 8 Phases

---

## 1. Product Vision & Value Proposition

Edumora is **The Complete Education Operating System** — an enterprise-grade, multi-tenant SaaS platform that unifies foundations (yayasan), schools (TK/PAUD, SD, SMP, SMA, SMK, Pesantren), teachers, students, parents, staff, and public visitors in one coherent digital ecosystem.

### Key Value Pillars
1. **Zero Duplicate Data:** A single unified relational source of truth connecting admissions, academic progression, attendance, grading, and finances.
2. **True Multi-Tenancy with Strict Isolation:** Foundations manage multiple schools with cross-unit consolidation, while independent schools operate autonomously without data crossover.
3. **Privacy by Default:** Student records, counseling logs, biometric templates, and health data are classified as sensitive personal data with purpose-limited access and strict audit trails.
4. **Resilient & Inclusive:** Usable in bandwidth-constrained school environments with offline capabilities, mobile-first responsive interfaces, and accessible design.

---

## 2. Personas & Stakeholder Journeys

| Persona | Primary Goals | Key Capabilities Required |
|---|---|---|
| **Platform Super Admin** | SaaS operations, tenant provisioning, system health | Tenant provisioning, billing plans, global audit, quota enforcement |
| **Yayasan Admin / Owner** | Multi-school oversight, consolidated finances, cross-school staffing | Aggregate analytics, inter-school student transfers, institutional policies |
| **School Principal** | Institutional excellence, academic quality, staff performance | High-level school KPIs, approval of report cards, budget oversight |
| **Teacher / Homeroom** | Classroom management, grading, attendance, curriculum planning | Daily attendance, grading rubrics, exam bank, parent communication, lesson journals |
| **Student** | Learning, assignments, exams, tracking progress, digital ID | Personalized portal, timetable, LMS submissions, CBT testing, wallet balance |
| **Parent / Guardian** | Monitoring child development, attendance alerts, tuition payment | Multi-child dashboard, instant absence notices, invoice settlement, teacher chat |
| **Finance Officer** | Tuition invoicing, reconciliation, cashflow management | Fee schedules, payment gateway hooks, scholarship deductions, journal ledger |
| **Counselor (BK)** | Confidential student welfare, behavioral guidance | Restricted case notes, incident tracking, guidance logs with strict privacy |
| **Public Visitor** | Discovering school info, admissions registration | Dynamic school portal, PPDB application pipeline, announcement board |

---

## 3. High-Level System Scope & Invariants

### 3.1 Non-Goals (MVP Boundaries)
- No unverified direct write integration with government Dapodik/EMIS without sanctioned APIs. Export/Import standard templates are provided instead.
- No direct storage or issuance of electronic money without licensed payment partners.
- No automated autonomous disciplinary or diagnostic decisions by AI without certified human review.

### 3.2 Non-Negotiable Invariants
- **Multi-Tenant Scoping:** Every single data read and write must be bound to the caller's verified `tenant_id` and authorized `school_id`.
- **Financial Balance:** Every financial transaction must be ledger-balanced and idempotent.
- **Audit Trails:** Critical actions (grade publishing, student transfers, refund processing, counseling access) generate immutable append-only audit events.
- **Truthful UI:** All buttons, filters, forms, and workflows must connect to verified backend endpoints.

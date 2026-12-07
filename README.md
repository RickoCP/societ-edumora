# Edumora — The Complete Education Operating System

> **Enterprise multi-tenant education management SaaS platform uniting foundation, school, teachers, students, parents, staff, and public services.**

[![Status](https://img.shields.io/badge/status-active--development-blue.svg)](#)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x%20Strict-blue)](#)
[![Architecture](https://img.shields.io/badge/architecture-modular--monolith-green)](#)
[![Scope](https://img.shields.io/badge/modules-50%20master%20modules-indigo)](#)

---

## 1. Quick Start

### Prerequisites
- Node.js >= 20.x
- npm >= 10.x / pnpm >= 9.x
- Docker & Docker Compose (optional for local PostgreSQL + Redis container)

### Local Development
```bash
# 1. Install dependencies
npm install

# 2. Copy environment template
cp .env.example .env

# 3. Start development server (Full-stack Express + Vite on port 3000)
npm run dev

# 4. Run automated tests (Unit, Integration, RBAC, Multi-tenant isolation)
npm run test

# 5. Typecheck & Lint
npm run lint
```

Access the application in your browser at `http://localhost:3000`.

---

## 2. Architecture Summary

Edumora is engineered as an **Event-Driven Modular Monolith** in a strict TypeScript codebase:
- **Server Runtime:** Express 4.x with strict schema validation (`zod`), REST OpenAPI contracts, contextual session management, and transactional outbox.
- **Client Runtime:** React 19 + Vite + Tailwind CSS v4 design system, role-aware routing, and optimistic mutation pipelines.
- **Data & Multi-Tenancy:** Schema-enforced relational domain with composite tenant guards (`tenant_id`, `school_id`), row-level access validation, and append-only audit trail.
- **Security:** Scoped RBAC + ABAC (`resource:action:scope`), timing-safe hashing, CSRF & header defenses, strictly isolated test suites for tenant leakage prevention.

```text
[ Client Browser / PWA ] ── HTTPS ──> [ Express Server API :3000 ]
                                              │
                      ┌───────────────────────┼───────────────────────┐
                      ▼                       ▼                       ▼
              [ Auth & Session ]      [ RBAC / Tenant ]      [ Domain Services ]
              (Context verify)        (Scope validation)     (50 Bounded Contexts)
                      │                       │                       │
                      └───────────────────────┼───────────────────────┘
                                              ▼
                                 [ Transactional Data Store ]
                                   (Tenants, Schools, Invariants)
```

---

## 3. The 50 Master Modules Structure

All 50 master modules defined in `EDUMORA_MASTER_DEVELOPMENT_SPEC.md` are actively tracked in `docs/FEATURE_REGISTRY.md`:

| Category | Modules |
|---|---|
| **SaaS & Identity** | M01 Platform SaaS, M02 Yayasan Management, M03 IAM & Security, M04 School Master Data |
| **Academic & SIS** | M05 Student Information System, M06 Academic Scheduling, M07 Smart Attendance, M08 Grade & Digital Report Card, M09 LMS, M10 CBT & Examination |
| **Finance & Commerce** | M11 School Finance, M12 Digital Student Wallet, M13 Smart Canteen POS, M14 Smart Student Card, M40 Scholarship, M41 Cooperative Marketplace |
| **Admissions, HR & Ops** | M15 PPDB Admissions, M16 HR & Payroll, M17 Library Management, M18 Asset & Inventory, M19 Counseling & BK, M42 Facility Booking |
| **Portals & Comms** | M20 Communication Center, M21 Parent Portal, M22 Student Portal, M23 Teacher Portal, M24 School Website Builder & CMS, M38 Parent Engagement |
| **Services & Safety** | M25 School Events, M26 Transportation, M27 UKS Health, M35 Emergency Management, M36 Anti-Bullying & Wellbeing, M37 Inclusive Education |
| **Pedagogy & Talent** | M31 Adaptive Learning, M32 Digital Portfolio, M33 STEM & Project Lab, M34 Teacher Professional Dev, M39 Alumni & Career Center |
| **Governance & AI** | M28 Analytics & Reports, M29 Edumora AI, M30 Automation Engine, M43 Accreditation QA, M44 Strategic Budgeting, M45 Document & Approval, M46 Privacy Governance, M47 AI Knowledge Hub, M48 Early Warning System, M49 Offline-First Education, M50 Integration Marketplace |

---

## 4. Documentation Index

- [PRD & Requirements](docs/PRD.md)
- [Feature Registry & Status](docs/FEATURE_REGISTRY.md)
- [Architecture & Bounded Contexts](docs/ARCHITECTURE.md)
- [Entity Relationship Diagram (ERD)](docs/ERD.md)
- [API Specification](docs/API_SPEC.md)
- [RBAC & Permission Matrix](docs/RBAC_MATRIX.md)
- [Tenant Isolation & Threat Model](docs/TENANT_ISOLATION.md)
- [Security & Data Governance](docs/SECURITY_PRIVACY.md)
- [Design System & Tokens](docs/DESIGN_SYSTEM.md)
- [Implementation Plan](docs/IMPLEMENTATION_PLAN.md)
- [Test Strategy & Verification](docs/TEST_STRATEGY.md)
- [Operations & Runbook](docs/OPERATIONS_RUNBOOK.md)
- [Architecture Decision Records (ADR)](docs/DECISIONS.md)
- [Changelog](docs/CHANGELOG.md)
- [Progress Report](docs/PROGRESS_REPORT.md)

---

## 5. Automated Verification

Run our end-to-end multi-tenant isolation, RBAC security, and domain test suite:
```bash
npm run test
```
The test runner executes 30+ automated test suites covering:
1. Cross-tenant leakage prevention (Tenant A vs Tenant B)
2. Scoped RBAC permissions (Principal, Teacher, Parent, Student, Super Admin)
3. Financial idempotency & ledger consistency
4. Academic invariant enforcement (duplicate NIS prevention, timetable collision detection)
5. Session context binding & tamper-proofing


## SaaS staging transformation
See [SaaS transformation status and deployment guardrails](docs/SAAS_TRANSFORMATION.md).
The SaaS baseline includes the control plane, tenant isolation, onboarding, identity, billing, quota/entitlement, and PostgreSQL relational schema v8 (94 domain tables) with RLS and managed runtime credentials. The JSONB adapter is legacy compatibility only. See [current release backlog](docs/BACKLOG_SAAS.md), [relational staging operations](docs/SAAS_RELATIONAL_OPERATIONS.md), [50-module audit](docs/SAAS_MODULE_AUDIT.md), and [AI Studio handover](docs/AI_STUDIO_HANDOVER.md). Development/preview integration is not production approval. Do not enable live payments or real student data until staging and security release gates are verified.

# EDUMORA SYSTEM ARCHITECTURE DOCUMENT

> **Architecture Style:** Event-Driven Modular Monolith with Bounded Contexts  
> **Tech Stack:** Express 4.x + TypeScript 5.x Strict + React 19 + Tailwind CSS v4 + Zod Boundary Validation

---

## 1. Architectural Philosophy

Edumora adopts a **Modular Monolith** pattern inside a single unified codebase. This eliminates premature microservices operational overhead while strictly enforcing domain boundaries, modular dependency graphs, and clean vertical slices.

### High-Level Topology
```text
┌────────────────────────────────────────────────────────────────────────┐
│                        CLIENT RUNTIME (Vite / React 19)                │
│  - Design System (Tailwind CSS v4, Plus Jakarta Sans, JetBrains Mono)  │
│  - Role-Aware Portals (Platform, Yayasan, School, Teacher, Parent)     │
│  - Form & Validation State (React Hooks, Zod Schemas)                 │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ HTTPS / REST (JSON)
┌───────────────────────────────────▼────────────────────────────────────┐
│                       SERVER RUNTIME (Express / Node.js)               │
│                                                                        │
│  ┌───────────────────────────┐      ┌───────────────────────────────┐  │
│  │ Context & Auth Middleware │ ───> │ Multi-Tenant Scoping Guard    │  │
│  │ (Session, Active Context) │      │ (Enforces tenant_id & school) │  │
│  └───────────────────────────┘      └──────────────┬────────────────┘  │
│                                                    │                   │
│  ┌─────────────────────────────────────────────────▼────────────────┐  │
│  │                     BOUNDED CONTEXT DOMAIN SERVICES              │  │
│  │  - Identity & IAM                - Academic & Curricula          │  │
│  │  - Student Information System    - Attendance & Biometrics       │  │
│  │  - Examination & CBT             - Finance & Ledger              │  │
│  │  - School Website & CMS          - Audit & Compliance Logging    │  │
│  └─────────────────────────────────────────────────┬────────────────┘  │
│                                                    │                   │
│  ┌─────────────────────────────────────────────────▼────────────────┐  │
│  │                TRANSACTIONAL DATA STORE & REPOSITORIES           │  │
│  │  - Relational Schema with Foreign Keys & Invariants             │  │
│  │  - Transactional Outbox for Domain Events                       │  │
│  │  - Immutable Audit Log Storage                                  │  │
│  └──────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Multi-Tenant Defense-in-Depth Strategy

1. **Context Resolution:** The caller presents a session token. The server resolves the authenticated user, lists authorized memberships, and binds the request to the active `tenant_id` and `school_id`.
2. **Client Header & Body Mistrust:** The server NEVER relies solely on `tenant_id` provided in request payloads. It compares provided IDs against active context and throws HTTP 403 Forbidden on mismatches.
3. **Relational Query Scoping:** All queries include `where: { tenant_id: activeTenantId }`. School-specific tables additionally require `school_id: activeSchoolId`.
4. **Composite Foreign Keys:** Relationships enforce tenant integrity (e.g., student enrollment foreign keys match both `school_id` and `tenant_id`).
5. **Adversarial Negative Testing:** An automated test suite simulates Tenant B querying Tenant A's IDs to verify hard refusal.

---

## 3. Transactional Consistency & Event Outbox

- **Financial Integrity:** School invoices and student wallets use append-only ledger entries. Double entry invariants ensure total debits equal total credits.
- **Idempotency:** Payment intents and external webhooks require unique idempotency keys to prevent duplicate billing.
- **Event Outbox:** When a business entity changes state (e.g., `attendance.recorded` or `invoice.issued`), an event is written to the outbox table within the same transaction to guarantee reliable downstream processing.

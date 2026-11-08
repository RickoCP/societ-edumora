# ARCHITECTURE DECISION RECORDS (ADR) & OPEN QUESTIONS

---

## Record 001: Modular Monolith with Vertical Domain Slices
- **Status:** Accepted
- **Context:** Building 50 enterprise education modules from scratch with strict multi-tenancy and data consistency.
- **Decision:** Implement a modular monolith within a single strict TypeScript repository rather than premature microservices. Domain boundaries are enforced via domain services, explicit repositories, and transactional outbox.
- **Consequence:** Simplifies end-to-end transactional integrity, accelerates test suite execution, and eliminates distributed transaction failure modes.

---

## Record 002: Dual-Layer Multi-Tenant Scoping
- **Status:** Accepted
- **Context:** Preventing cross-tenant data leaks and multi-unit school cross-contamination.
- **Decision:** Authenticated session context directly binds `tenant_id` and authorized `school_id`. All server queries inject these constraints. Client input headers/parameters are verified against the authenticated context and rejected on mismatch.
- **Consequence:** Eliminates IDOR and ensures zero tenant leakage even under adversarial penetration attempts.

---

## Record 003: High-Density Anti-AI Slop Design System
- **Status:** Accepted
- **Context:** Educational operators require clear, compact, accessible information density without distracting AI cliches.
- **Decision:** Standardize on `Plus Jakarta Sans`, tabular figures `JetBrains Mono` (`tabular-nums`), 60-30-10 color budget, zero static pill tags, and clean editorial titles.
- **Consequence:** Premium, trustworthy enterprise appearance conforming to WCAG 2.2 AA.

---

## Open Decisions for Stakeholder Confirmation (Section 23 of Master Spec)
1. **SaaS Billing Model:** Per-school, per-student, per-yayasan, or hybrid pricing? (Defaulting to hybrid tier quota).
2. **Payment Partner:** Midtrans, Xendit, or DOKU for official Indonesian sandbox? (Defaulting to abstracted generic provider with sandbox).
3. **WhatsApp Business Provider:** Official Meta Cloud API or verified partner? (Defaulting to outbox queue adapter).
4. **Offline Sync Storage:** IndexedDB with encrypted local storage quota limits.

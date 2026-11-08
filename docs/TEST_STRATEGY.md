# EDUMORA TEST STRATEGY & VERIFICATION PROTOCOL

> **Principle:** Every feature and security invariant is verified with automated test suites before claiming status.

---

## 1. Test Pyramid & Coverage Hierarchy

```text
       ▲
      / \        E2E Journeys (Playwright / Multi-Role Journeys)
     /   \       Contract & API Tests (OpenAPI & HTTP boundary validation)
    /     \      Security & Adversarial Tests (Cross-tenant leak prevention, RBAC)
   /       \     Integration Tests (Relational store, foreign keys, transactions)
  /─────────\    Unit Tests (Pure domain invariants, calculations, state machines)
```

---

## 2. Mandatory Test Categories

### 2.1 Adversarial Tenant Isolation Suite
- **Tenant A vs Tenant B:** Create student in Tenant A. Attempt access using Tenant B session. Assert HTTP 403 / access denied.
- **Header Tampering:** Attempt request with valid Tenant B token but header `X-Tenant-ID: tenant_a`. Assert rejection.
- **Cross-School Scoping:** Verify a teacher at SD Nusantara cannot view or modify grades for SMA Nusantara.

### 2.2 Scoped RBAC Permission Suite
- **Principal Scope:** Verify school-wide visibility, but deny cross-tenant or platform super admin operations.
- **Teacher Scope:** Verify restricted to assigned classroom rosters. Deny access to sensitive counseling or foundation finance.
- **Parent Scope:** Verify linked child only. Assert error if accessing other children.
- **Student Scope:** Verify self only. Assert error if accessing classmate records.

### 2.3 Financial Integrity & Idempotency Suite
- **Idempotent Webhooks:** Post the same payment webhook twice with identical transaction ID. Assert only 1 payment is recorded.
- **Ledger Balance:** Invoices and payment receipts must match ledger totals without floating point precision errors.
- **Concurrency Locking:** Simultaneous payment attempts must not double-credit invoices.

---

## 3. Test Runner Commands
```bash
# Execute full automated test suite
npm run test

# Run typecheck and syntax verification
npm run lint

# Build full-stack production bundle
npm run build
```

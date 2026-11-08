# EDUMORA MULTI-TENANT ISOLATION SPECIFICATION & THREAT MODEL

> **Zero-Tolerance Standard:** 0 cross-tenant data leaks under any automated or manual penetration test.

---

## 1. Threat Scenarios & Mitigations

### Scenario T-01: Direct Object Reference (IDOR) on Student ID
- **Threat:** User from Tenant B manipulates URL to request `/api/v1/schools/sch_sd_nusantara/students/std_001` (Tenant A).
- **Defense:** The scoping middleware resolves the user's active session. It validates that `sch_sd_nusantara` belongs to `tenant_b`. Validation fails -> immediate HTTP 403 Forbidden with audit alert.

### Scenario T-02: Tenant Spoofing via Headers
- **Threat:** Attacker attaches `X-Tenant-ID: tnt_yayasan_nusantara` in the HTTP header while logged in as Tenant B.
- **Defense:** The server treats incoming client headers as untrusted hints. The authenticated context is derived strictly from cryptographic session state stored on the server. If `X-Tenant-ID` differs from the session's verified tenant, the request is rejected with `INVALID_TENANT_CONTEXT`.

### Scenario T-03: Cross-School Data Bleed within Same Tenant
- **Threat:** Teacher from SD Nusantara queries exams or attendance belonging to SMA Nusantara (both owned by Yayasan Nusantara).
- **Defense:** Teachers only possess school-scoped memberships (`school_id: sch_sd_nusantara`). Query filters enforce `school_id = activeSchoolId`.

### Scenario T-04: Ledger & Payment Concurrency Injection
- **Threat:** Simultaneous payment webhooks or double-clicks attempt to settle the same student invoice twice.
- **Defense:** Transactions use optimistic concurrency locks, idempotency checks against unique transaction IDs, and append-only ledger journals.

---

## 2. Adversarial Test Suite Requirements
Every CI build runs tests where:
1. Client 1 (Tenant A) creates an entity.
2. Client 2 (Tenant B) attempts `GET`, `PATCH`, and `DELETE` on Client 1's entity ID.
3. Client 2 receives strictly `403 Forbidden` or `404 Not Found`.
4. Audit log records the unauthorized cross-tenant attempt.

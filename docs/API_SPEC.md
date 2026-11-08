# EDUMORA API SPECIFICATION (REST / OPENAPI 3.1)

> **Base URL:** `/api/v1`  
> **Headers:**
> - `Content-Type: application/json`
> - `Authorization: Bearer <session_token>`
> - `X-Tenant-ID: <active_tenant_id>` (optional client hint, validated against session)
> - `X-School-ID: <active_school_id>` (optional client hint, validated against session)
> - `Idempotency-Key: <unique_uuid>` (required on mutations)

---

## 1. Authentication & Session Context

### `POST /api/v1/auth/login`
- **Request Body:** `{ email: string, password: string }`
- **Response 200:**
  ```json
  {
    "data": {
      "user": { "id": "usr_1", "email": "admin@yayasan.org", "name": "Ahmad Dahlan" },
      "token": "tok_xyz...",
      "memberships": [
        { "tenantId": "tnt_nusantara", "schoolId": null, "role": "YAYASAN_ADMIN" },
        { "tenantId": "tnt_nusantara", "schoolId": "sch_sd", "role": "SCHOOL_PRINCIPAL" }
      ],
      "activeContext": { "tenantId": "tnt_nusantara", "schoolId": "sch_sd", "role": "SCHOOL_PRINCIPAL" }
    }
  }
  ```
- **Response 401:** `{ "error": { "code": "INVALID_CREDENTIALS", "message": "Email atau kata sandi tidak valid." } }`

### `POST /api/v1/auth/switch-context`
- **Request Body:** `{ tenantId: string, schoolId: string | null, role: string }`
- **Validation:** Verifies caller has an active membership matching the target context.
- **Response 200:** `{ "data": { "activeContext": { ... } } }`

### `GET /api/v1/me`
- **Response 200:** Returns user profile, active memberships, and current active context.

---

## 2. Platform Management (M01)
- `GET /api/v1/platform/tenants` (Requires `PLATFORM_SUPER_ADMIN`)
- `POST /api/v1/platform/tenants` (Provision new tenant)
- `GET /api/v1/platform/metrics` (System-wide health and tenant quotas)

---

## 3. School Master Data (M04)
- `GET /api/v1/schools` (List schools for active tenant)
- `POST /api/v1/schools` (Create unit school)
- `GET /api/v1/schools/:schoolId/details` (Get school metadata and academic years)

---

## 4. Student Information System (M05)
- `GET /api/v1/schools/:schoolId/students` (Filter by classroom, grade, status)
- `POST /api/v1/schools/:schoolId/students` (Enroll new student, enforces unique NIS)
- `GET /api/v1/schools/:schoolId/students/:studentId` (Full student dossier)

---

## 5. Attendance Operations (M07)
- `GET /api/v1/schools/:schoolId/attendance/sessions` (Get sessions for date & class)
- `POST /api/v1/schools/:schoolId/attendance/sessions` (Open daily/subject attendance session)
- `POST /api/v1/schools/:schoolId/attendance/records` (Record attendance check-in, idempotent)

---

## 6. Financial Billing (M11)
- `GET /api/v1/schools/:schoolId/invoices` (List invoices, filter by status)
- `POST /api/v1/schools/:schoolId/invoices` (Generate tuition invoice)
- `POST /api/v1/schools/:schoolId/invoices/:invoiceId/pay` (Process payment, updates ledger)

---

## 7. Audit & Verification (M46)
- `GET /api/v1/schools/:schoolId/audit-logs` (Filtered append-only audit trail)
- `GET /api/v1/system/test-isolation` (Adversarial test verification endpoint)

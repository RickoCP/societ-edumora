# EDUMORA ROLE-BASED ACCESS CONTROL (RBAC) & PERMISSION MATRIX

> **Security Model:** Dual-Layer RBAC + Scoped ABAC (`resource:action:scope`)  
> **Default Policy:** Explicit Deny

---

## 1. System Roles Taxonomy

1. **Platform Roles:** `PLATFORM_SUPER_ADMIN`, `PLATFORM_SUPPORT`
2. **Foundation (Yayasan) Roles:** `YAYASAN_ADMIN`, `YAYASAN_FINANCE`, `YAYASAN_AUDITOR`
3. **School Administrative Roles:** `SCHOOL_PRINCIPAL`, `SCHOOL_ADMIN`, `ACADEMIC_ADMIN`, `FINANCE_OFFICER`
4. **Pedagogical Roles:** `HOMEROOM_TEACHER`, `TEACHER`, `COUNSELOR_BK`
5. **Operational Roles:** `LIBRARIAN`, `INVENTORY_OFFICER`, `SAFETY_OFFICER`
6. **Consumer Roles:** `STUDENT`, `PARENT_GUARDIAN`, `ALUMNI`, `PUBLIC_GUEST`

---

## 2. Granular Permissions Matrix

| Resource / Action | Platform Super Admin | Yayasan Admin | School Principal | Teacher | Parent Guardian | Student |
|---|---|---|---|---|---|---|
| `saas:provision_tenant` | ✅ Global | ❌ | ❌ | ❌ | ❌ | ❌ |
| `school:create_unit` | ✅ Global | ✅ Tenant | ❌ | ❌ | ❌ | ❌ |
| `school:view_dashboard` | ✅ All | ✅ Tenant | ✅ School | ❌ | ❌ | ❌ |
| `student:enroll` | ❌ | ❌ | ✅ School | ❌ | ❌ | ❌ |
| `student:read_dossier` | ❌ | ✅ Aggregate | ✅ School | ✅ Assigned Class | ✅ Linked Child | ✅ Self Only |
| `attendance:open_session` | ❌ | ❌ | ✅ School | ✅ Assigned Class | ❌ | ❌ |
| `attendance:record` | ❌ | ❌ | ✅ School | ✅ Assigned Class | ❌ | ❌ |
| `attendance:view_status` | ❌ | ✅ Summary | ✅ School | ✅ Assigned Class | ✅ Linked Child | ✅ Self Only |
| `grade:input` | ❌ | ❌ | ❌ | ✅ Assigned Class | ❌ | ❌ |
| `report_card:approve` | ❌ | ❌ | ✅ School | ✅ Homeroom | ❌ | ❌ |
| `finance:create_invoice` | ❌ | ❌ | ✅ School | ❌ | ❌ | ❌ |
| `finance:record_payment` | ❌ | ❌ | ✅ School | ❌ | ❌ | ❌ |
| `finance:view_bills` | ❌ | ✅ Consolidated | ✅ School | ❌ | ✅ Linked Child | ✅ Self Only |
| `counseling:read_cases` | ❌ | ❌ | ✅ Limited Policy | ❌ (Denied) | ❌ (Denied) | ❌ (Denied) |
| `website:publish` | ❌ | ❌ | ✅ School | ❌ | ❌ | ❌ |

---

## 3. High-Risk Operations Safeguards
1. **Counseling (BK) Confidentiality:** General teachers and platform support are hard-denied access to counseling notes (`counseling:read_cases`).
2. **Parent-Child Link Verification:** Parents can never access a student record without a verified `student_guardians` relationship record.
3. **Cross-Tenant Guard:** An authenticated user with Tenant A credentials will receive a hard `403 Forbidden` if attempting to pass or query Tenant B IDs.

# EDUMORA ENTITY RELATIONSHIP SPECIFICATION (ERD)

> **Document Version:** 1.0  
> **Database Target:** PostgreSQL / Strict Relational Data Engine  
> **Conventions:** UUID/ULID Primary Keys, UTC Timestamps, Tenant & School Composite Scoping

---

## 1. Core Entity Domains

```text
  [ users ] 1 ─────── N [ memberships ] N ─────── 1 [ tenants ]
                               │                         │ 1
                               │                         │
                               ▼                         ▼ N
                           [ roles ]                 [ schools ]
                                                         │ 1
       ┌───────────────────────┬─────────────────────────┴───────────────────────┐
       ▼ N                     ▼ N                       ▼ N                     ▼ N
 [ classrooms ]         [ academic_years ]          [ students ]             [ employees ]
       │ 1                     │ 1                       │ 1                     │ 1
       ▼ N                     ▼ N                       ▼ N                     ▼ N
 [ enrollments ] <─────────────┘                   [ invoices ]             [ teaching_assignments ]
       │ 1                                               │ 1
       ▼ N                                               ▼ N
 [ attendance_records ]                            [ invoice_lines ]
```

---

## 2. Table Schemas & Foreign Key Constraints

### 2.1 Identity & Multi-Tenancy

#### `tenants`
- `id` (VARCHAR PK)
- `name` (VARCHAR NOT NULL)
- `slug` (VARCHAR UNIQUE NOT NULL)
- `tier` (VARCHAR NOT NULL: 'BASIC' | 'PRO' | 'ENTERPRISE')
- `status` (VARCHAR NOT NULL: 'ACTIVE' | 'TRIAL' | 'SUSPENDED' | 'CANCELLED')
- `created_at` (TIMESTAMP NOT NULL)
- `updated_at` (TIMESTAMP NOT NULL)

#### `schools`
- `id` (VARCHAR PK)
- `tenant_id` (VARCHAR NOT NULL FK -> tenants.id)
- `name` (VARCHAR NOT NULL)
- `npsn` (VARCHAR NOT NULL)
- `level` (VARCHAR NOT NULL: 'TK' | 'SD' | 'SMP' | 'SMA' | 'SMK' | 'PESANTREN')
- `address` (TEXT)
- `created_at` (TIMESTAMP NOT NULL)
- `updated_at` (TIMESTAMP NOT NULL)
- **Constraint:** UNIQUE (`tenant_id`, `npsn`)

#### `users`
- `id` (VARCHAR PK)
- `email` (VARCHAR UNIQUE NOT NULL)
- `name` (VARCHAR NOT NULL)
- `password_hash` (VARCHAR NOT NULL)
- `is_active` (BOOLEAN DEFAULT TRUE)
- `created_at` (TIMESTAMP NOT NULL)

#### `memberships`
- `id` (VARCHAR PK)
- `user_id` (VARCHAR NOT NULL FK -> users.id)
- `tenant_id` (VARCHAR NOT NULL FK -> tenants.id)
- `school_id` (VARCHAR NULL FK -> schools.id)
- `role` (VARCHAR NOT NULL)
- `status` (VARCHAR NOT NULL: 'ACTIVE' | 'INVITED' | 'REVOKED')
- `created_at` (TIMESTAMP NOT NULL)
- **Constraint:** UNIQUE (`user_id`, `tenant_id`, `school_id`, `role`)

### 2.2 Academic & SIS

#### `academic_years`
- `id` (VARCHAR PK)
- `tenant_id` (VARCHAR NOT NULL FK -> tenants.id)
- `school_id` (VARCHAR NOT NULL FK -> schools.id)
- `name` (VARCHAR NOT NULL) -- e.g. "2026/2027"
- `semester` (VARCHAR NOT NULL: 'ODD' | 'EVEN')
- `is_active` (BOOLEAN DEFAULT FALSE)
- `start_date` (DATE NOT NULL)
- `end_date` (DATE NOT NULL)

#### `classrooms`
- `id` (VARCHAR PK)
- `tenant_id` (VARCHAR NOT NULL FK -> tenants.id)
- `school_id` (VARCHAR NOT NULL FK -> schools.id)
- `academic_year_id` (VARCHAR NOT NULL FK -> academic_years.id)
- `name` (VARCHAR NOT NULL) -- e.g. "X IPA 1"
- `grade_level` (INTEGER NOT NULL)
- `homeroom_teacher_id` (VARCHAR NULL FK -> users.id)

#### `students`
- `id` (VARCHAR PK)
- `tenant_id` (VARCHAR NOT NULL FK -> tenants.id)
- `school_id` (VARCHAR NOT NULL FK -> schools.id)
- `user_id` (VARCHAR NULL FK -> users.id)
- `nis` (VARCHAR NOT NULL)
- `nisn` (VARCHAR NULL)
- `full_name` (VARCHAR NOT NULL)
- `gender` (VARCHAR NOT NULL: 'L' | 'P')
- `status` (VARCHAR NOT NULL: 'ACTIVE' | 'TRANSFERRED' | 'GRADUATED')
- `created_at` (TIMESTAMP NOT NULL)
- **Constraint:** UNIQUE (`school_id`, `nis`)

#### `enrollments`
- `id` (VARCHAR PK)
- `tenant_id` (VARCHAR NOT NULL FK -> tenants.id)
- `school_id` (VARCHAR NOT NULL FK -> schools.id)
- `student_id` (VARCHAR NOT NULL FK -> students.id)
- `classroom_id` (VARCHAR NOT NULL FK -> classrooms.id)
- `academic_year_id` (VARCHAR NOT NULL FK -> academic_years.id)
- `enrolled_at` (TIMESTAMP NOT NULL)
- **Constraint:** UNIQUE (`student_id`, `academic_year_id`)

#### `guardians`
- `id` (VARCHAR PK)
- `tenant_id` (VARCHAR NOT NULL FK -> tenants.id)
- `user_id` (VARCHAR NOT NULL FK -> users.id)
- `full_name` (VARCHAR NOT NULL)
- `relationship` (VARCHAR NOT NULL: 'FATHER' | 'MOTHER' | 'GUARDIAN')
- `phone` (VARCHAR NOT NULL)

#### `student_guardians`
- `id` (VARCHAR PK)
- `student_id` (VARCHAR NOT NULL FK -> students.id)
- `guardian_id` (VARCHAR NOT NULL FK -> guardians.id)
- `is_primary` (BOOLEAN DEFAULT TRUE)
- **Constraint:** UNIQUE (`student_id`, `guardian_id`)

### 2.3 Operations & Attendance

#### `attendance_sessions`
- `id` (VARCHAR PK)
- `tenant_id` (VARCHAR NOT NULL FK -> tenants.id)
- `school_id` (VARCHAR NOT NULL FK -> schools.id)
- `classroom_id` (VARCHAR NOT NULL FK -> classrooms.id)
- `date` (DATE NOT NULL)
- `session_type` (VARCHAR NOT NULL: 'DAILY_MORNING' | 'SUBJECT')
- `opened_by` (VARCHAR NOT NULL FK -> users.id)
- `is_closed` (BOOLEAN DEFAULT FALSE)
- **Constraint:** UNIQUE (`classroom_id`, `date`, `session_type`)

#### `attendance_records`
- `id` (VARCHAR PK)
- `session_id` (VARCHAR NOT NULL FK -> attendance_sessions.id)
- `student_id` (VARCHAR NOT NULL FK -> students.id)
- `status` (VARCHAR NOT NULL: 'PRESENT' | 'LATE' | 'SICK' | 'EXCUSED' | 'ABSENT')
- `check_in_time` (TIMESTAMP NULL)
- `method` (VARCHAR NOT NULL: 'MANUAL' | 'QR_SCAN' | 'RFID' | 'BIOMETRIC')
- `recorded_by` (VARCHAR NOT NULL FK -> users.id)
- **Constraint:** UNIQUE (`session_id`, `student_id`)

### 2.4 Finance & Invoicing

#### `invoices`
- `id` (VARCHAR PK)
- `tenant_id` (VARCHAR NOT NULL FK -> tenants.id)
- `school_id` (VARCHAR NOT NULL FK -> schools.id)
- `student_id` (VARCHAR NOT NULL FK -> students.id)
- `invoice_number` (VARCHAR NOT NULL)
- `title` (VARCHAR NOT NULL)
- `amount_due` (BIGINT NOT NULL) -- stored in IDR Rupiah
- `amount_paid` (BIGINT DEFAULT 0)
- `status` (VARCHAR NOT NULL: 'UNPAID' | 'PARTIAL' | 'PAID' | 'VOID')
- `due_date` (DATE NOT NULL)
- `created_at` (TIMESTAMP NOT NULL)
- **Constraint:** UNIQUE (`school_id`, `invoice_number`)

#### `audit_logs`
- `id` (VARCHAR PK)
- `tenant_id` (VARCHAR NOT NULL FK -> tenants.id)
- `school_id` (VARCHAR NULL FK -> schools.id)
- `user_id` (VARCHAR NOT NULL)
- `action` (VARCHAR NOT NULL)
- `resource` (VARCHAR NOT NULL)
- `resource_id` (VARCHAR NOT NULL)
- `details` (JSON NOT NULL)
- `ip_address` (VARCHAR NULL)
- `created_at` (TIMESTAMP NOT NULL)

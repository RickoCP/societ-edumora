# EDUMORA — MASTER DEVELOPMENT SPECIFICATION

> **Version:** 1.0 | **Date:** 2026-11-08 | **Status:** Greenfield / Build from Zero  
> **Product:** Edumora — The Complete Education Operating System  
> **Document type:** Master PRD + Engineering Specification + AI Coding Agent Execution Contract  
> **Language:** Bahasa Indonesia (UI default), English technical identifiers

---

## 0. PERINTAH UTAMA UNTUK AI CODING AGENT

Anda adalah **Principal Software Architect, Product Manager, Senior Full-Stack Engineer, Security Engineer, QA Automation Engineer, DevOps Engineer, dan UX Engineer** yang bertugas membangun **EDUMORA dari nol** menjadi produk SaaS manajemen pendidikan multi-tenant yang siap diuji dan dikembangkan secara komersial.

**Baca dokumen ini seluruhnya sebelum menulis kode.** Dokumen ini adalah *source of truth* ruang lingkup produk. **Seluruh 50 modul wajib tercatat di feature registry dan roadmap; tidak boleh dihapus, disederhanakan diam-diam, atau dianggap selesai hanya karena halaman UI tersedia.** Pengerjaan boleh bertahap berdasarkan dependensi, tetapi fitur akhir tidak boleh hilang.

### Aturan wajib

1. **Jangan membuat demo palsu.** Tombol, form, tabel, filter, laporan, dan workflow harus tersambung ke backend, validasi, database, permission, dan pengujian; jika belum, beri status `NOT_IMPLEMENTED` secara jujur.
2. **Jangan klaim selesai tanpa bukti.** Tampilkan perintah build/test, hasil aktual, dan bukti endpoint atau E2E yang berjalan.
3. **Kerjakan secara vertikal (vertical slice).** Untuk setiap fitur: database → domain → service/use case → API → UI → permission → tests → docs.
4. **Jaga isolasi tenant di sisi server dan database.** `tenant_id` tidak boleh dipercayai dari body/request client; gunakan context keanggotaan terverifikasi. `school_id` wajib divalidasi terhadap tenant dan membership.
5. **Perlakukan data anak, biometrik, kesehatan, konseling, lokasi, dan pembayaran sebagai data sensitif.** Terapkan minimisasi, persetujuan/landasan pemrosesan yang sah, least privilege, audit, dan retensi.
6. **Jangan melakukan aksi berisiko secara otomatis** (menghapus data produksi, memproses uang nyata, mengirim broadcast nyata, memublikasikan data siswa, men-deploy ke produksi) tanpa persetujuan eksplisit.
7. **Jangan gunakan kredensial produksi di seed atau repository.** Semua secret melalui environment/secret manager; `.env.example` berisi placeholder.
8. **Jika ada ketidakjelasan, catat asumsi di `docs/DECISIONS.md` dan lanjutkan dengan default aman**, kecuali keputusan menyangkut regulasi, uang nyata, atau keselamatan, yang harus dimintakan konfirmasi.
9. **Pastikan aplikasi mobile-friendly**; dashboard responsif, PWA untuk peran relevan, aksesibilitas WCAG 2.2 AA sebagai target.
10. **Gunakan TDD untuk domain kritis**, contract tests untuk API, integration tests untuk database, dan E2E untuk user journeys.
11. **Dilarang menandai semua fitur selesai dalam satu langkah** tanpa implementasi dan pengujian nyata. Jangan mengubah test agar kegagalan tersembunyi.
12. **Buat checkpoint dan laporkan status tiap fase**: selesai, parsial, blocked, belum dimulai, risiko, dan next actions.

### Instruksi eksekusi pertama

- Inspeksi repository; bila kosong, scaffold monorepo.
- Buat dokumen turunan sebagaimana bagian 21.
- Buat **feature registry 50 modul** dengan status awal `NOT_STARTED`.
- Tentukan dan dokumentasikan ADR untuk pilihan stack yang berbeda dari rekomendasi.
- Implementasikan fase foundation terlebih dahulu, kemudian lanjutkan seluruh fase sampai selesai sesuai kapasitas eksekusi. Jika konteks/waktu habis, tinggalkan handoff yang bisa dilanjutkan tanpa kehilangan pekerjaan.
- Jangan menunggu persetujuan untuk keputusan teknis rutin yang sudah ditetapkan dokumen ini.

---

## 1. VISI, NILAI, DAN BATASAN PRODUK

### 1.1 Visi

Edumora adalah **Education Operating System** yang menyatukan operasional yayasan, sekolah, guru, siswa, orang tua, staf, dan layanan publik dalam satu SaaS multi-tenant. Produk mendukung TK/PAUD, SD, SMP, SMA, SMK, madrasah, pesantren, dan yayasan multi-sekolah melalui konfigurasi, bukan hardcode per jenjang.

### 1.2 Sasaran

- Mengurangi input data berulang antar-modul.
- Mempercepat administrasi, pembelajaran, dan pembayaran.
- Menyediakan visibilitas yang sesuai hak akses kepada orang tua dan siswa.
- Memungkinkan setiap sekolah memiliki website profesional dinamis sendiri.
- Meningkatkan mutu belajar, kesejahteraan, keselamatan, dan akuntabilitas.
- Mendukung sekolah dengan konektivitas internet terbatas.
- Menghasilkan bisnis SaaS yang aman, terukur, dapat diaudit, dan dapat dikonfigurasi.

### 1.3 Bukan bagian dari asumsi MVP

- Tidak mengklaim integrasi resmi Dapodik/EMIS atau sistem pemerintah tanpa API/izin yang tersedia.
- Tidak menyimpan/menerbitkan uang elektronik secara mandiri tanpa penilaian regulasi dan mitra berizin.
- Tidak melakukan diagnosis medis/psikologis, penentuan hukuman/kelulusan otomatis oleh AI.
- Tidak menjanjikan pengenalan wajah tanpa DPIA/asesmen privasi, persetujuan yang sah, dan alternatif nonbiometrik.
- Tidak memproses transaksi pembayaran nyata sebelum sandbox dan compliance review lulus.

### 1.4 Indikator keberhasilan (target awal untuk divalidasi, bukan traction aktual)

- 0 temuan kebocoran lintas tenant pada security tests.
- Semua operasi finansial idempotent dan ledger-balanced.
- ≥ 95% E2E critical journeys lulus sebelum pilot; target rilis produksi 100% critical journeys.
- P95 API core reads < 500 ms pada beban uji yang didefinisikan (bukan jaminan tanpa benchmark).
- Availability target pilot 99.5%, target produksi 99.9% setelah kapasitas/biaya disepakati.
- WCAG 2.2 AA sebagai target audit.
- Core Web Vitals website publik sesuai ambang Google pada perangkat target.

---

## 2. PENGGUNA, ORGANISASI, DAN MULTI-TENANCY

### 2.1 Struktur organisasi

```text
EDUMORA PLATFORM (operator SaaS)
  ├── TENANT A (Yayasan A)
  │    ├── School 1 (SD)
  │    ├── School 2 (SMP)
  │    └── School 3 (SMA)
  ├── TENANT B (Sekolah Mandiri)
  │    └── School 4
  └── TENANT C (Yayasan C)
       ├── School 5
       └── School 6
```

Satu user dapat memiliki membership di lebih dari satu tenant/sekolah. Satu orang tua dapat mempunyai beberapa anak lintas sekolah. Satu guru dapat mengajar di beberapa sekolah jika diizinkan. Konteks aktif dipilih eksplisit dan diverifikasi setiap request.

### 2.2 Role bawaan

- `PLATFORM_SUPER_ADMIN`, `PLATFORM_SUPPORT`, `PLATFORM_FINANCE`.
- `TENANT_OWNER`, `FOUNDATION_ADMIN`, `FOUNDATION_FINANCE`, `FOUNDATION_AUDITOR`.
- `SCHOOL_PRINCIPAL`, `SCHOOL_ADMIN`, `ACADEMIC_ADMIN`, `HOMEROOM_TEACHER`, `TEACHER`, `FINANCE_OFFICER`, `HR_OFFICER`, `ADMISSION_OFFICER`, `LIBRARIAN`, `INVENTORY_OFFICER`, `COUNSELOR`, `CANTEEN_OPERATOR`, `TRANSPORT_OFFICER`, `HEALTH_OFFICER`, `WEBSITE_EDITOR`, `WEBSITE_PUBLISHER`, `SAFETY_OFFICER`.
- `STUDENT`, `PARENT_GUARDIAN`, `ALUMNI`, `PUBLIC_GUEST`.

### 2.3 Permission model

Gunakan **RBAC + scoped ABAC**: `resource:action` dengan scope `platform|tenant|school|class|self|linked_child|assigned_case`. Contoh: `grade:read:assigned_class`, `grade:publish:school`, `finance:refund:school`, `website:publish:school`, `counseling:read:assigned_case`. Default deny. Permission server-side dan audit untuk perubahan berisiko.

### 2.4 Matriks contoh akses

| Tindakan | Platform | Yayasan | Kepala sekolah | Guru | Orang tua | Siswa |
|---|---|---|---|---|---|---|
| Mengatur paket SaaS | Ya | Tidak | Tidak | Tidak | Tidak | Tidak |
| Melihat ringkasan sekolah | Metadata agregat sesuai kebutuhan | Sesuai unit | Sekolah sendiri | Kelas ditugaskan | Anak terkait | Diri sendiri |
| Menginput nilai | Tidak | Tidak | Sesuai otorisasi | Kelas ditugaskan | Tidak | Tidak |
| Melihat rapor siswa | Tidak secara default | Terbatas kebijakan | Sekolah sendiri | Sesuai tugas | Anak terkait | Diri sendiri |
| Memproses refund | Tidak secara default | Jika diberi izin | Jika diberi izin | Tidak | Ajukan saja | Tidak |
| Melihat catatan konseling | Tidak | Tidak secara default | Sesuai kebijakan kasus | Tidak secara default | Sesuai hak/aturan | Sesuai hak/aturan |
| Menerbitkan website | Tidak | Jika diberi izin | Jika diberi izin | Tidak | Tidak | Tidak |

Support platform **tidak** boleh bebas membuka data anak. Gunakan mekanisme support access beralasan, dibatasi waktu, disetujui, dan diaudit bila diperlukan.

### 2.5 Tenant lifecycle

`PENDING_VERIFICATION → TRIAL → ACTIVE → PAST_DUE → GRACE_PERIOD → SUSPENDED → CANCELLED → ARCHIVED`.

- Grace period dan read-only mode configurable.
- Export data sebelum penghentian sesuai kontrak/retensi.
- Tidak boleh menghapus data tanpa retention workflow dan konfirmasi.

---

## 3. ARSITEKTUR DAN TECH STACK

### 3.1 Arsitektur target

**Modular monolith** dalam monorepo, dengan bounded contexts yang jelas; event-driven internal dan outbox untuk integrasi. Hindari microservices prematur. Pisahkan proses background worker dan web runtime. Siapkan kontrak untuk ekstraksi service kelak.

**Stack default (gunakan versi stabil yang kompatibel saat implementasi; pin exact version di lockfile):**

| Area | Rekomendasi |
|---|---|
| Monorepo | pnpm workspaces + Turborepo |
| Web + PWA | Next.js App Router + React + TypeScript strict |
| UI | Tailwind CSS + shadcn/ui + Radix; design tokens |
| Forms | React Hook Form + Zod |
| Data fetching | TanStack Query untuk interaksi client, server fetching untuk halaman cocok |
| Backend | NestJS + Fastify adapter; REST OpenAPI |
| Database | PostgreSQL + Prisma migrations; SQL khusus untuk RLS/index bila perlu |
| Cache/jobs | Redis + BullMQ |
| Storage | Google Cloud Storage atau adapter S3-compatible |
| Auth | OIDC-compatible auth; Google login opsional, secure sessions; MFA untuk admin |
| Realtime | SSE untuk stream server→client; WebSocket bila dua arah diperlukan |
| AI | Gemini API/Vertex AI melalui server-side gateway, model configurable |
| RAG | PostgreSQL pgvector + retrieval ACL-aware |
| Observability | OpenTelemetry, structured logs, tracing, metrics, error reporting |
| Infrastructure | Docker, Google Cloud Run, Cloud SQL, Memorystore, Cloud Storage, Secret Manager |
| CI/CD | GitHub Actions, lint/typecheck/test/build/security scan/migrations gate |
| Testing | Vitest/Jest, Supertest, Testcontainers, Playwright, axe-core |

Jika pengguna memilih Google AI Studio untuk prototyping, hasil tetap harus dapat dipindahkan ke repository/deployment standar tanpa vendor lock-in yang tidak perlu.

### 3.2 Struktur repository

```text
edumora/
  apps/
    web/                 # SaaS dashboard + portal role + public website renderer
    api/                 # NestJS REST API
    worker/              # background jobs / scheduled workflows
  packages/
    ui/                  # reusable design system
    domain/              # domain types, business rules, contracts
    auth/                # identity/permission helpers
    config/              # validated environment configuration
    database/            # Prisma schema, migrations, seeds
    events/              # event contracts + outbox
    integrations/        # payment, email, WA, storage, devices
    ai/                  # AI gateway, prompts, safety, retrieval
    testing/             # fixtures, factories, test utilities
  infra/
    docker/
    cloudrun/
    terraform/           # optional IaC, no production secrets
  docs/
    PRD.md
    ARCHITECTURE.md
    ERD.md
    API_SPEC.md
    RBAC_MATRIX.md
    TENANT_ISOLATION.md
    SECURITY_PRIVACY.md
    DESIGN_SYSTEM.md
    IMPLEMENTATION_PLAN.md
    FEATURE_REGISTRY.md
    TEST_STRATEGY.md
    OPERATIONS_RUNBOOK.md
    DECISIONS.md
    CHANGELOG.md
  .github/workflows/
  docker-compose.yml
  pnpm-workspace.yaml
  turbo.json
  .env.example
  README.md
```

### 3.3 Engineering constraints

- TypeScript strict, no implicit any, schema validation on boundary.
- Domain services do not import Next.js/HTTP controllers.
- Prisma access via repositories/services; transactions for consistency.
- Domain events persisted via transactional outbox; consumers idempotent.
- All dates UTC in storage, display by school timezone (`Asia/Jakarta` default, configurable).
- Currency stored in integer smallest unit (IDR integer rupiah) or decimal-safe, never binary float.
- Immutable audit trails for sensitive operations, append-only financial ledger.
- Optimistic locking/version fields for competing updates.
- Pagination, sorting, filtering and authorization applied server-side.
- Background retries with exponential backoff, dead-letter queue, alerting.
- Secure upload with size/MIME validation, malware scanning where feasible, signed URLs, per-tenant namespace.
- Consistent API errors (`code`, `message`, `details`, `requestId`) without exposing secrets.

### 3.4 Multi-tenant defense-in-depth

- Trusted session resolves active membership and allowed schools.
- Query scoping and write guards; unique constraints include tenant where relevant.
- Composite foreign keys or validated cross-tenant relationships.
- PostgreSQL RLS for sensitive shared tables where practical, set DB context transaction-scoped; test connection pooling behavior.
- Separate public website read model with only approved/published fields.
- Automated adversarial tests: tenant A cannot read/write tenant B; school A cannot access school B without permission.

---

## 4. DATA MODEL — ENTITY REGISTRY

Implementasikan ERD dan migrations dengan field dasar `id (UUID/ULID)`, `created_at`, `updated_at`, `created_by`, `tenant_id` pada tenant-owned tables, `school_id` pada school-scoped tables, `version` untuk concurrency, `deleted_at` hanya jika sesuai domain. Gunakan constraints/index/FK dan enum/status yang eksplisit. Jangan menganggap daftar di bawah sebagai pengganti detail ERD; **turunkan semua relasi dan aturan integritas**.

### 4.1 SaaS / Identity

`users`, `user_identities`, `sessions`, `mfa_factors`, `tenants`, `schools`, `memberships`, `roles`, `permissions`, `role_permissions`, `membership_roles`, `tenant_settings`, `school_settings`, `subscription_plans`, `plan_features`, `subscriptions`, `subscription_invoices`, `subscription_payments`, `usage_meters`, `feature_flags`, `support_tickets`, `audit_logs`, `consent_records`, `data_access_requests`.

### 4.2 Academic / SIS

`academic_years`, `semesters`, `grade_levels`, `majors`, `classrooms`, `class_groups`, `subjects`, `curricula`, `curriculum_subjects`, `learning_outcomes`, `teacher_assignments`, `timetables`, `timetable_slots`, `academic_calendars`, `students`, `guardians`, `student_guardians`, `enrollments`, `student_documents`, `student_transfers`, `promotions`, `graduations`, `alumni_profiles`.

### 4.3 Attendance / Grade / Learning

`attendance_sessions`, `attendance_records`, `attendance_devices`, `attendance_corrections`, `leave_requests`, `assessments`, `assessment_components`, `grade_entries`, `rubrics`, `report_cards`, `report_card_items`, `report_card_approvals`, `courses`, `course_modules`, `learning_materials`, `assignments`, `assignment_submissions`, `submission_feedback`, `discussion_threads`, `discussion_posts`, `learning_progress`, `question_banks`, `questions`, `question_options`, `exam_papers`, `exam_schedules`, `exam_attempts`, `exam_answers`, `exam_results`, `exam_audit_events`.

### 4.4 Finance / Wallet / Canteen

`fee_types`, `fee_schedules`, `student_invoices`, `invoice_lines`, `discounts`, `scholarship_awards`, `payment_intents`, `payment_transactions`, `payment_webhook_events`, `receipts`, `refund_requests`, `refund_transactions`, `financial_accounts`, `journal_entries`, `journal_lines`, `wallet_accounts`, `wallet_ledger_entries`, `wallet_limits`, `wallet_holds`, `canteen_merchants`, `canteen_products`, `canteen_inventory`, `canteen_orders`, `canteen_order_lines`, `canteen_settlements`, `student_cards`, `card_events`.

### 4.5 Admissions / HR / Facilities

`admission_periods`, `admission_tracks`, `admission_applications`, `application_documents`, `application_reviews`, `admission_assessments`, `admission_decisions`, `re_enrollments`, `employees`, `employment_contracts`, `staff_attendance`, `leave_balances`, `staff_leave_requests`, `payroll_periods`, `payslips`, `payroll_lines`, `training_records`, `library_books`, `book_copies`, `library_loans`, `library_reservations`, `library_fines`, `assets`, `asset_locations`, `asset_movements`, `maintenance_orders`, `stocktakes`, `counseling_cases`, `counseling_case_access`, `student_incidents`, `student_achievements`.

### 4.6 Communication / Website

`announcements`, `message_threads`, `thread_participants`, `messages`, `notification_templates`, `notifications`, `notification_deliveries`, `broadcast_campaigns`, `communication_preferences`, `websites`, `website_domains`, `website_themes`, `website_pages`, `website_page_versions`, `website_sections`, `website_posts`, `website_categories`, `website_media`, `website_menus`, `website_redirects`, `website_publish_jobs`, `public_content_approvals`.

### 4.7 Extended / AI / Integration

`school_events`, `event_registrations`, `extracurricular_programs`, `extracurricular_enrollments`, `facility_bookings`, `transport_routes`, `transport_vehicles`, `transport_assignments`, `transport_checkins`, `health_visits`, `health_consents`, `uk_stock`, `learning_diagnostics`, `competency_mastery`, `personalized_learning_plans`, `student_portfolios`, `portfolio_artifacts`, `student_projects`, `project_milestones`, `teacher_competencies`, `teacher_development_plans`, `safety_plans`, `evacuation_drills`, `emergency_incidents`, `emergency_accountability`, `bullying_reports`, `wellbeing_interventions`, `accessibility_accommodations`, `parent_meetings`, `parent_volunteering`, `alumni_mentorships`, `scholarship_programs`, `scholarship_applications`, `marketplace_products`, `marketplace_orders`, `accreditation_standards`, `accreditation_evidence`, `quality_improvement_plans`, `strategic_plans`, `budgets`, `budget_lines`, `documents`, `document_versions`, `approval_workflows`, `approval_steps`, `ai_conversations`, `ai_messages`, `ai_usage`, `knowledge_documents`, `knowledge_chunks`, `student_support_alerts`, `support_interventions`, `offline_sync_operations`, `integration_connections`, `api_credentials`, `webhook_subscriptions`, `outbox_events`, `job_runs`.

### 4.8 Required invariants

- Unique NIS per school according to school policy; NISN format validation and duplication detection, not global ownership assumption without authority.
- A student enrollment belongs to exactly one school/academic year/class assignment context at a time unless documented exception.
- Grade entry must reference a valid assessment and authorized teaching assignment.
- Parent-child relationship must be verified; never infer from email alone.
- School invoice totals = sum(lines) - adjustments; payment allocations cannot exceed permitted amounts.
- Ledger entries balance; no destructive editing of posted financial records.
- Website published revision immutable; preview draft cannot leak to public.
- Consent withdrawal and data retention must propagate to optional processing paths where legally appropriate.

---

## 5. MASTER FEATURE REGISTRY — SEMUA 50 MODUL

**Definition of Done per modul:** schema+migration, domain/use cases, API, UI responsif, RBAC/tenant guard, audit (jika relevan), unit/integration/E2E tests, dokumentasi, seed/demo yang jujur, monitoring, error/empty/loading states. Status awal `NOT_STARTED`. Setiap modul harus dipecah menjadi user stories dan acceptance criteria di dokumen turunan.

### M01 — SaaS Platform Management

- Registrasi tenant dan verifikasi; tenant provisioning; trial; aktivasi/suspend/arsip.
- Paket Basic/Pro/Enterprise, add-on, feature flags, kuota sekolah/siswa/staf/storage/usage.
- Billing langganan SaaS, invoice, perpanjangan, upgrade/downgrade, grace period.
- Dashboard SaaS: MRR/ARR, active tenants, usage, churn, error rates, support.
- Domain/subdomain, dukungan pelanggan, platform audit, impersonation/support access yang terkontrol.
- **Acceptance:** tenant trial dapat dibuat; paket membatasi fitur di server; tenant yang suspend tidak bisa melakukan operasi terlarang; tenant lain tidak terdampak.

### M02 — Yayasan Management

- Multi-unit school, organisasi, kepala sekolah, kebijakan, kalender bersama, manajemen guru lintas sekolah.
- Dashboard konsolidasi dan perbandingan KPI; keuangan dan anggaran agregat sesuai izin.
- Mutasi siswa antarunit dengan workflow, audit, persetujuan dan integritas histori.
- **Acceptance:** yayasan melihat sekolahnya saja; data sensitif per siswa tidak otomatis terbuka lintas sekolah.

### M03 — Identity & Access Management

- Email/password, OIDC/Google, MFA admin, password reset, sessions, invitations.
- Multi-role, multi-membership, active context, role-permission matrix, approval untuk akses sensitif.
- Device/session revocation, login audit, rate limiting, suspicious login controls.
- **Acceptance:** cross-tenant access denied; parent only linked children; teacher only assigned classes; platform support default-deny.

### M04 — School Master Data

- Profil/NPSN, jenjang, tahun ajaran/semester, kelas, jurusan, ruangan, mapel, struktur organisasi.
- Kurikulum, hari belajar, jam pelajaran, kalender, import/export, deduplication.
- **Acceptance:** setiap sekolah dapat dikonfigurasi tanpa mengubah source code; import menghasilkan validasi baris dan laporan error.

### M05 — Student Information System

- Biodata, NIS/NISN, wali, kontak darurat, dokumen, enrollment, kelas, mutasi, kelulusan, alumni.
- Riwayat akademik dan administratif, data keluarga, kebutuhan dukungan belajar (akses khusus).
- **Acceptance:** perubahan kelas mempertahankan histori; parent-child link memerlukan verifikasi.

### M06 — Academic Management

- Kurikulum Merdeka/K13/custom; mata pelajaran, capaian/tujuan, jadwal, teacher assignment.
- Deteksi bentrok guru/kelas/ruang, jurnal mengajar, kalender, remedial/pengayaan.
- **Acceptance:** tidak dapat menyimpan jadwal bentrok tanpa override berizin dan alasan.

### M07 — Smart Attendance

- Manual, QR dinamis, RFID/NFC, perangkat fingerprint; biometrik/geolocation opsional dengan privasi.
- Hadir/sakit/izin/alfa/terlambat, sesi per mapel, koreksi, absensi staf, notifikasi wali.
- Offline queue dan rekonsiliasi; deteksi duplikasi; laporan per hari/bulan/semester.
- **Acceptance:** double scan idempotent; koreksi diaudit; alternatif nonbiometrik selalu tersedia.

### M08 — Grade & Digital Report Card

- Penilaian formatif/sumatif, tugas/ujian/praktik, rubrik, bobot, remedial, rekap.
- Approval wali kelas/kepala sekolah, template Kurikulum Merdeka/K13/custom, PDF dan e-signature.
- Publikasi rapor hanya ke siswa/wali terkait, audit versi dan perubahan nilai.
- **Acceptance:** rapor terbit dari nilai yang telah divalidasi; perubahan setelah publish memerlukan revisi terkontrol.

### M09 — Learning Management System

- Kursus/kelas, modul, materi file/video/audio, penjadwalan, tugas individu/kelompok.
- Pengumpulan tugas, feedback, forum, progres, kuis, materi offline.
- **Acceptance:** siswa hanya mengakses kelas terdaftar; deadline dan keterlambatan ditangani sesuai kebijakan.

### M10 — CBT & Examination

- Bank soal, pilihan ganda/isian/esai/menjodohkan, randomisasi, jadwal/token, timer.
- Autosave, reconnect/resume, koreksi otomatis/manual, analisis soal, laporan.
- Anti-cheating berbasis log dan kontrol wajar, bukan klaim pencegahan mutlak.
- **Acceptance:** submit idempotent; timer ditegakkan server; nilai esai tidak dianggap otomatis final tanpa review.

### M11 — School Finance

- SPP, uang pangkal, biaya kegiatan/buku/seragam, recurring invoices, diskon, cicilan, beasiswa.
- Manual transfer, VA/QRIS/e-wallet melalui gateway, webhook, receipt, rekonsiliasi.
- Piutang, tunggakan, buku kas, pengeluaran, approvals, laporan arus kas.
- **Acceptance:** webhook duplikat tidak membuat pembayaran ganda; invoice/payment ledger dapat diaudit; SaaS billing terpisah.

### M12 — Digital Student Wallet

- Saldo internal, top-up, spending limit orang tua, mutasi, freeze/unfreeze, refund/koreksi.
- Ledger append-only, holds, idempotency, settlement; mitra berizin bila model memerlukan.
- **Acceptance:** saldo tidak negatif tanpa aturan khusus; transaksi paralel tidak double-spend; regulasi dikaji sebelum uang nyata.

### M13 — Smart Canteen

- Merchant kantin, POS, produk/menu, stok, pembayaran kartu/QR/wallet, pre-order.
- Spending limits, transaksi, laporan merchant, settlement, informasi alergi bila tersedia.
- **Acceptance:** stok tidak oversold; order/payment atomic atau saga terkontrol; pembelian ditolak jika limit terlampaui.

### M14 — Smart Student Card

- Kartu digital/fisik QR/RFID/NFC, penerbitan, revoke, replacement, audit penggunaan.
- Digunakan untuk absensi, kantin, perpustakaan, event; token tidak mengungkap PII.
- **Acceptance:** kartu hilang yang diblokir tidak dapat digunakan; kartu baru tidak menghapus histori.

### M15 — PPDB / Admissions

- Landing PPDB, periode/jalur, formulir, dokumen, verifikasi, tes/wawancara, keputusan.
- Pembayaran formulir, pengumuman, daftar ulang, konversi ke student, funnel analytics.
- **Acceptance:** aplikasi yang diterima dapat dikonversi tanpa duplikasi siswa; publik tidak melihat data pendaftar lain.

### M16 — HR & Payroll

- Profil pegawai/guru, kontrak, jabatan, absensi, cuti, evaluasi, kompetensi, pelatihan.
- Payroll, tunjangan/potongan, slip gaji, approvals, ekspor; peraturan ketenagakerjaan configurable.
- **Acceptance:** slip gaji hanya dapat dibaca pegawai terkait dan pejabat berizin; payroll lock setelah approval.

### M17 — Library Management

- Katalog, copy/eksemplar, barcode/QR, pinjam/kembali, reservasi, perpanjangan, denda.
- Buku rusak/hilang, riwayat, laporan stok dan sirkulasi.
- **Acceptance:** satu eksemplar tidak dapat dipinjam dua orang bersamaan.

### M18 — Inventory & Asset Management

- Registrasi aset, kategori, kode, lokasi, QR, mutasi, peminjaman, maintenance, stock opname.
- Pengadaan/penghapusan, kondisi, laporan, penyusutan opsional.
- **Acceptance:** mutasi aset tercatat lengkap dengan pemilik lokasi dan audit.

### M19 — Counseling & Student Affairs

- Prestasi, pelanggaran, konseling rahasia, follow-up, pembinaan, komunikasi wali sesuai hak.
- Case-level permissions, minimal data, access logs, retensi, referral.
- **Acceptance:** guru biasa tidak dapat membuka catatan BK sensitif; AI tidak memutuskan diagnosis/sanksi.

### M20 — Communication Center

- Pengumuman sekolah/kelas, chat, grup, WA/email/push, templates, broadcast dan scheduling.
- Notifikasi absensi, nilai, tagihan, tugas, PPDB; opt-in/out dan delivery receipts.
- **Acceptance:** pesan lintas tenant tidak terkirim; broadcast berizin, retry tidak mengirim ganda.

### M21 — Parent Portal

- Multi-anak, absensi, jadwal, tugas, nilai/rapor, tagihan, wallet/limit, izin, chat.
- Kalender, persetujuan kegiatan, notifikasi, informasi transport bila aktif.
- **Acceptance:** satu orang tua hanya melihat anak yang terhubung dan terverifikasi.

### M22 — Student Portal

- Jadwal, materi, tugas, CBT, nilai, rapor, absensi, kartu digital, saldo, perpustakaan.
- Ekstrakurikuler, pengumuman, AI tutor aman sesuai usia.
- **Acceptance:** siswa tidak dapat mengubah nilai atau melihat data siswa lain.

### M23 — Teacher Portal

- Jadwal, kelas, absensi, jurnal, materi, tugas, penilaian, soal CBT, rapor.
- Chat wali, kalender, cuti, dokumen HR, AI teaching assistant.
- **Acceptance:** semua tindakan guru dibatasi oleh teaching assignments dan tahun ajaran aktif.

### M24 — School Website Builder & CMS

- Website publik **per sekolah**, subdomain/custom domain, SSL, SEO, sitemap, OpenGraph, analytics.
- Visual section/page builder: hero, rich text, cards, stats, CTA, gallery, video, FAQ, testimonial, contact, PPDB, maps.
- Themes (modern/formal/minimalist/Islamic), logo, font, warna, header/footer, menu.
- Draft/preview/publish/schedule, version history/rollback, CMS posts/categories/tags/media, editorial approval.
- Safe auto-sync data publik yang **disetujui**: profil sekolah, agenda, prestasi, guru opt-in, PPDB; tidak pernah data pribadi siswa/keuangan/BK.
- Rendering aman dari JSON schema tervalidasi; sanitasi konten, preview token singkat, CDN/ISR invalidation.
- **Acceptance:** website A tidak memuat konten B; draft tidak bisa dibuka publik; custom domain diverifikasi ownership.

### M25 — School Events & Extracurricular

- Kegiatan, ekstrakurikuler, pembina, pendaftaran, jadwal, absensi, tiket/registrasi, izin wali.
- Prestasi, sertifikat, dokumentasi, anggaran dan laporan.
- **Acceptance:** kapasitas event ditegakkan, persetujuan wali dicatat untuk kegiatan yang memerlukan.

### M26 — School Transportation

- Armada, driver, rute, penugasan siswa, jadwal, GPS opsional, check-in/out, notifikasi.
- Biaya transportasi, insiden, keterlambatan, kontrol lokasi dan retensi.
- **Acceptance:** lokasi anak hanya terlihat oleh petugas/wali berizin dan tidak dipublikasikan.

### M27 — School Health & UKS

- Kunjungan UKS, pertolongan pertama, alergi penting, persetujuan, stok, rujukan.
- Kontak darurat, insiden, laporan agregat tanpa PII.
- **Acceptance:** catatan kesehatan hanya terlihat oleh role berizin; tidak digunakan untuk diagnosis otomatis.

### M28 — Analytics & Reporting

- Dashboard role-specific SaaS/yayasan/kepala sekolah/guru/finance/orang tua/siswa.
- Tren absensi, nilai, tugas, PPDB, tagihan, transaksi, HR, kantin, KPI; filter dan export.
- Data lineage, definisi metrik, scheduled reports, agregasi tenant-safe.
- **Acceptance:** dashboard aggregate tidak mengungkap data sekolah lain; angka rekonsiliasi ke transaksi sumber.

### M29 — Edumora AI

- AI guru (modul ajar, soal, rubrik, feedback), siswa (tutor), orang tua (ringkasan), kepala sekolah (insight), admin (surat), website (konten).
- Prompt templates versioned, approval manusia, redaction PII, quotas, cost tracking, AI audit, model routing.
- **Acceptance:** AI tidak bisa membaca data di luar permission user; konten publik AI perlu approval; tidak ada keputusan high-stakes otomatis.

### M30 — Automation & Integration Engine

- Workflow rules, event-driven triggers, invoice/reminder/notification jobs, report schedules.
- Integrasi gateway, WA/email, perangkat, webhooks, retry/dead-letter/idempotency.
- **Acceptance:** workflow gagal dapat diretry aman; ada observability dan audit per execution.

### M31 — Adaptive Learning & Personalized Education

- Diagnostic assessments, competency map, adaptive practice, rekomendasi remedial/pengayaan.
- Individual learning plans, teacher overrides, progress dashboard, explainable recommendations.
- **Acceptance:** rekomendasi dapat dikoreksi guru; siswa tidak diberi label deterministik permanen.

### M32 — Student Digital Portfolio

- Proyek/karya, prestasi, sertifikat, ekstrakurikuler, refleksi, portofolio keterampilan.
- Controlled sharing dan export saat pindah/lulus; parental consent untuk publikasi anak.
- **Acceptance:** artefak private default; public share memerlukan izin.

### M33 — Project-Based Learning & STEM Lab

- Proyek kelompok, task board, milestones, submission, rubrik kolaborasi/presentasi.
- Galeri karya, integrasi lab/IoT opsional, equipment booking.
- **Acceptance:** penilaian individu dan kelompok dapat dibedakan.

### M34 — Teacher Development & Professional Learning

- Competency matrix, training, microlearning, mentoring, peer review, certifications.
- Development plans, reflection, evidence portfolio.
- **Acceptance:** evaluasi staf hanya terlihat oleh otoritas HR yang relevan.

### M35 — School Safety & Emergency Management

- Emergency plans, evacuation maps, assembly points, SOS untuk petugas, drills.
- Emergency broadcasts, student accountability (`SAFE`, `UNCONFIRMED`, `NEEDS_HELP`), contact tree.
- Offline roster snapshot dan prosedur; incident reports dan post-mortem.
- **Acceptance:** tidak mengklaim SOS terkirim saat offline tanpa kanal aktif; status aman harus diverifikasi petugas; drill tidak memicu alarm nyata.

### M36 — Student Wellbeing & Anti-Bullying

- Pelaporan aman/rahasia, case management, tindakan dan tindak lanjut, school climate surveys.
- Counselor referrals, strict access, anti-retaliation safeguards, retention policy.
- **Acceptance:** identitas pelapor tidak terekspos ke pihak tidak berizin; anonim tidak dijanjikan bila metadata dapat mengidentifikasi.

### M37 — Inclusive Education & Accessibility

- Accommodation plans, accessible content, captions/transcripts, text-to-speech/speech-to-text.
- Individual support goals, teacher/assistant collaboration, accessibility settings.
- **Acceptance:** aplikasi keyboard accessible, screen-reader usable, accommodation data protected.

### M38 — Parent Engagement & Volunteering

- Teacher-parent meeting bookings, parent seminars, surveys, volunteering, consent forms.
- Attendance, reminders, feedback and engagement dashboard.
- **Acceptance:** meeting slots tidak double-book; data keluarga tidak terlihat peserta lain.

### M39 — Alumni Network & Career Center

- Alumni profiles, tracer study, mentorship, internships, scholarships, jobs, higher-ed information.
- Opt-in directory, alumni events, alumni-school engagement.
- **Acceptance:** alumni directory private/opt-in; kontak tidak di-scrape atau dibuka publik.

### M40 — Scholarship & Financial Aid

- Scholarship programs, eligibility rules, application, document verification, review/approval.
- Award allocation, fee discounts, disbursement tracking, audit, reporting.
- **Acceptance:** penilaian sensitif transparan dan ditinjau manusia; tidak ada diskriminasi otomatis.

### M41 — School Marketplace & Cooperative

- Koperasi, seragam, buku, perlengkapan, catalog, inventory, cart, orders, fulfillment.
- Integrasi pembayaran, wallet bila diperbolehkan, laporan penjualan, returns.
- **Acceptance:** stok reserved atomically, pembayaran idempotent, merchant isolation.

### M42 — Facility Booking & Resource Management

- Booking aula/lab/lapangan/perangkat, availability, approval, maintenance blackout.
- Check-in/out, conflict prevention, utilization reports.
- **Acceptance:** tidak ada booking tumpang tindih untuk resource eksklusif.

### M43 — Accreditation & Quality Assurance

- Standards framework configurable, evidence documents, checklist, owners, audit.
- Self-evaluation, gap analysis, improvement plans, expiry reminders.
- **Acceptance:** setiap evidence terhubung ke standar, versi, pemilik, dan audit trail.

### M44 — School Strategic Planning & Budgeting

- School work plans, annual budgets, approvals, allocations, actual vs budget.
- KPI targets, program milestones, foundation consolidation.
- **Acceptance:** budget approvals berjenjang; perubahan budget setelah disetujui diaudit.

### M45 — Document Management & Digital Approval

- Incoming/outgoing letters, numbering, templates, disposition, versioning, retention.
- Approval workflows, e-sign integration (jangan klaim tanda tangan tersertifikasi tanpa provider), search.
- **Acceptance:** nomor surat unik sesuai scope/periode; dokumen approved tidak diubah tanpa versi baru.

### M46 — Compliance, Privacy & Data Governance

- Consent management, data classification, retention, data subject requests, audit access.
- Breach incident workflow, lawful basis registry, data exports, vendor access controls.
- **Acceptance:** akses data sensitif tercatat; retention jobs dry-run dan approval; data exports terotorisasi.

### M47 — Edumora AI Knowledge Hub

- ACL-aware RAG untuk SOP, kebijakan, kalender, dokumen, FAQ, dan admin knowledge.
- Retrieval citations, knowledge versioning, access filtering before retrieval, feedback.
- **Acceptance:** dokumen privat tidak muncul dalam jawaban atau citation user tidak berizin.

### M48 — Early Warning & Student Support

- Aturan dan indikator penurunan kehadiran/nilai/tugas; teacher review; intervention plans.
- Explainable flags, bias monitoring, overrides, outcomes tracking.
- **Acceptance:** alert adalah sinyal dukungan, bukan label/hukuman otomatis; hanya staf berwenang melihatnya.

### M49 — Offline-First Education

- PWA caching untuk materi yang diizinkan, offline attendance/task drafts, sync queue.
- Conflict resolution, encrypted local storage where feasible, logout wipe, sync status.
- **Acceptance:** offline tidak menyatakan data tersinkron; konflik data tidak menimpa update tanpa aturan; data sensitif tidak dicache sembarangan.

### M50 — Edumora Integration Marketplace

- Catalog integrasi, OAuth/API key management, webhooks, connector configs, usage limits.
- Google Workspace/Microsoft 365, video meetings, device integrations, government APIs only when authorized.
- **Acceptance:** scopes minimal, credentials encrypted, revoke works, provider outages isolated.

---

## 6. WORKFLOW BISNIS END-TO-END (WAJIB E2E)

### W01 — SaaS onboarding

1. Yayasan/sekolah registrasi.
2. Email verified, tenant dibuat `TRIAL`.
3. Pilih paket, isi profil sekolah, buat admin, tahun ajaran.
4. Import master data dan pengguna.
5. Invite guru, wali, siswa; role dan membership terbentuk.
6. Dashboard sekolah siap digunakan; kuota/fitur aktif sesuai paket.
7. Subscription invoice dan payment lifecycle terpisah dari finance sekolah.

**Error cases:** duplikat domain, email belum verified, trial expired, provisioning retry, invalid import.

### W02 — Penerimaan siswa baru

1. School publish PPDB website.
2. Calon wali mendaftar dan mengisi formulir.
3. Upload dokumen dengan validasi.
4. Petugas verifikasi; jalur seleksi, tes/wawancara bila perlu.
5. Keputusan diterbitkan dan notifikasi dikirim.
6. Daftar ulang, invoice biaya masuk, pembayaran.
7. Konversi ke student + guardian link + enrollment + class placement.

**Error cases:** duplicate applicant, missing docs, webhook repeated, conversion repeated, expired admission period.

### W03 — Kehadiran harian

1. Guru membuka sesi absensi.
2. Siswa scan QR/RFID atau guru input manual.
3. Server validasi sesi, keanggotaan kelas, anti-duplicate.
4. Attendance record disimpan dan event outbox dibuat.
5. Parent notification diproses asynchronous.
6. Dashboard dan laporan diperbarui.
7. Koreksi membutuhkan alasan/approval sesuai aturan.

### W04 — Penilaian dan rapor

1. Guru membuat assessment dan bobot.
2. Siswa mengerjakan tugas/CBT; guru input nilai.
3. Rekap dan rubrik dihitung deterministik.
4. Wali kelas memvalidasi; kepala sekolah menyetujui.
5. Rapor versi final diterbitkan dan dapat diunduh.
6. Revisi mengikuti workflow; histori versi tetap tersedia.

### W05 — SPP dan pembayaran

1. Finance membuat fee schedule dan recurring invoices.
2. Orang tua melihat tagihan dan memilih metode.
3. Backend membuat payment intent idempotent; gateway sandbox.
4. Webhook diverifikasi signature dan status ke provider bila perlu.
5. Alokasi payment + receipt + ledger ditulis atomically.
6. Orang tua menerima konfirmasi; finance melihat rekonsiliasi.
7. Refund/void mengikuti approval dan status provider.

### W06 — Kantin cashless

1. Orang tua top-up via provider sesuai regulasi dan limit.
2. Siswa memilih menu dan scan kartu.
3. Sistem memeriksa kartu, saldo, limit, stok, merchant.
4. Reservasi stok dan hold dana/charge terkontrol.
5. Order sukses, ledger tercatat, stok berkurang.
6. Settlement merchant dan notifikasi wali.
7. Kegagalan mengembalikan hold/reservasi secara idempotent.

### W07 — Website sekolah

1. Editor memilih tema dan menambah sections.
2. Menulis konten CMS dan mengunggah media.
3. Preview hanya untuk user berizin.
4. Publisher approve dan publish revision immutable.
5. Website tersedia via subdomain/custom domain terverifikasi.
6. Publik dapat melihat PPDB/berita/agenda yang sudah disetujui.
7. Rollback mengaktifkan revision lama tanpa kehilangan histori.

### W08 — Emergency response

1. Safety officer memilih drill atau real emergency (konfirmasi eksplisit).
2. Sistem menampilkan prosedur, roster, dan jalur evakuasi.
3. Broadcast melalui kanal tersedia dengan delivery status.
4. Petugas melakukan accountability per siswa.
5. Orang tua menerima informasi sesuai kebijakan komunikasi.
6. Incident ditutup setelah verifikasi; post-mortem dicatat.

### W09 — AI tutor dan knowledge

1. User login dan memilih konteks.
2. Permintaan diperiksa permission, usia, rate limit, dan kebijakan data.
3. RAG mencari hanya dokumen yang boleh diakses user.
4. AI menghasilkan jawaban dengan referensi dan disclaimer yang tepat.
5. Guru/admin dapat review output; feedback dicatat tanpa logging PII berlebihan.

### W10 — Offline sync

1. User mengunduh materi yang diizinkan.
2. Guru mencatat absensi offline; client memberi local operation ID.
3. Saat online, sync batch idempotent dikirim.
4. Server cek authorization ulang, version, conflict.
5. UI menampilkan accepted/rejected/conflicted; tidak mengklaim sinkron jika gagal.

---

## 7. API DESIGN DAN KONTRAK

### 7.1 Konvensi

- Prefix `/api/v1`; OpenAPI 3.x generated; consistent pagination (`cursor` preferred for large datasets).
- Auth via secure HTTP-only cookie untuk web dan token scoped untuk device/integration; CSRF protection untuk cookie mutation.
- `Idempotency-Key` untuk pembayaran, wallet, PPDB conversion, order, sync.
- Header `X-Request-ID`; active school context dipilih user tetapi diverifikasi terhadap membership.
- Standard responses: `{data, meta}`; errors `{error:{code,message,details,requestId}}`.
- Versioning dan deprecation policy.

### 7.2 Endpoint contoh (harus dilengkapi untuk semua modul)

```text
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
GET    /api/v1/me
GET    /api/v1/me/memberships
POST   /api/v1/me/active-context

POST   /api/v1/platform/tenants
GET    /api/v1/platform/tenants
POST   /api/v1/tenants/:tenantId/schools
GET    /api/v1/schools/:schoolId/dashboard

GET    /api/v1/schools/:schoolId/students
POST   /api/v1/schools/:schoolId/students
GET    /api/v1/schools/:schoolId/classes
POST   /api/v1/schools/:schoolId/timetables

POST   /api/v1/schools/:schoolId/attendance/sessions
POST   /api/v1/schools/:schoolId/attendance/records
POST   /api/v1/schools/:schoolId/grades
POST   /api/v1/schools/:schoolId/report-cards/:id/publish

GET    /api/v1/schools/:schoolId/courses
POST   /api/v1/schools/:schoolId/assignments
POST   /api/v1/schools/:schoolId/exams/:id/attempts
POST   /api/v1/schools/:schoolId/exam-attempts/:id/submit

GET    /api/v1/schools/:schoolId/invoices
POST   /api/v1/schools/:schoolId/payment-intents
POST   /api/v1/webhooks/payments/:provider
GET    /api/v1/parents/me/children

POST   /api/v1/schools/:schoolId/admissions/applications
POST   /api/v1/schools/:schoolId/admissions/applications/:id/enroll

GET    /api/v1/schools/:schoolId/website/pages
POST   /api/v1/schools/:schoolId/website/pages
POST   /api/v1/schools/:schoolId/website/pages/:id/publish
GET    /api/v1/public/sites/:hostname/*

POST   /api/v1/schools/:schoolId/ai/chat
POST   /api/v1/schools/:schoolId/ai/knowledge/search
POST   /api/v1/schools/:schoolId/offline/sync
GET    /api/v1/schools/:schoolId/events/stream
```

### 7.3 API contract requirements

Untuk **setiap endpoint**, dokumentasikan auth scope, input Zod/DTO, response schema, error codes, pagination, idempotency, audit, rate limits, examples, dan integration tests. Buat generated API client TypeScript untuk web.

---

## 8. UI/UX DAN INFORMATION ARCHITECTURE

### 8.1 Prinsip

- Mobile-first responsive, navigasi role-aware, bahasa Indonesia default, locale-ready.
- Desain profesional, ringan, konsisten, accessible, dark mode opsional.
- Empty/loading/error/success states, skeleton, toasts, destructive confirmations.
- Tabel dengan pencarian, filter, sort, pagination, bulk actions yang aman.
- Form dengan validasi inline, autosave draft jika tepat, indikator unsaved changes.
- Data sensitif dimasking sesuai role; jangan menampilkan NIK penuh secara default.
- PWA installable untuk portal orang tua/siswa/guru, dengan offline support yang jelas.

### 8.2 Menu SaaS operator

`Overview`, `Tenants`, `Plans & Subscriptions`, `Billing`, `Usage & Quotas`, `Feature Flags`, `Support`, `System Health`, `Audit Logs`, `Platform Settings`.

### 8.3 Menu yayasan

`Dashboard`, `Unit Sekolah`, `SDM`, `Keuangan Konsolidasi`, `Akademik Konsolidasi`, `Program & Anggaran`, `Mutu & Akreditasi`, `Dokumen`, `Laporan`, `Pengaturan`.

### 8.4 Menu sekolah

`Dashboard`, `Data Master`, `Siswa`, `Akademik`, `Absensi`, `Penilaian & Rapor`, `LMS`, `CBT`, `PPDB`, `Keuangan`, `Wallet & Kantin`, `Kartu Siswa`, `SDM & Payroll`, `Perpustakaan`, `Inventaris`, `BK & Kesiswaan`, `Komunikasi`, `Kegiatan`, `Transportasi`, `UKS`, `Website Builder`, `Keselamatan`, `Beasiswa`, `Koperasi`, `Fasilitas`, `Akreditasi`, `Perencanaan & Anggaran`, `Dokumen & Approval`, `Analitik`, `AI`, `Integrasi`, `Pengaturan`.

### 8.5 Portal role

- **Guru:** kelas, jadwal, absensi, jurnal, materi, tugas, CBT, nilai, komunikasi, AI guru.
- **Siswa:** beranda, jadwal, materi, tugas, ujian, nilai, absensi, kartu, wallet, portofolio, kegiatan, AI tutor.
- **Orang tua:** anak saya, absensi, perkembangan, rapor, tagihan, kantin/limit, izin, chat, kegiatan, transport, notifikasi.
- **Publik:** homepage sekolah, profil, program, guru yang disetujui, galeri, berita, agenda, PPDB, kontak.

### 8.6 Website builder JSON contract (contoh)

```json
{
  "schemaVersion": 1,
  "pageId": "home",
  "sections": [
    {
      "id": "hero-1",
      "type": "hero",
      "props": {
        "title": "Selamat datang di sekolah kami",
        "subtitle": "Belajar, bertumbuh, dan berprestasi",
        "imageAssetId": "approved-public-asset-id",
        "cta": { "label": "Daftar PPDB", "href": "/ppdb" }
      }
    }
  ]
}
```

Renderer hanya menerima daftar section types yang di-allowlist, validated JSON, sanitized rich text, dan approved media.

---

## 9. AI ARCHITECTURE, KEAMANAN, DAN GUARDRAILS

### 9.1 AI capabilities

- Guru: generate materi, soal, rubrik, feedback, refleksi, remedial.
- Siswa: tutor bertahap, latihan adaptif, penjelasan konsep; tidak sekadar memberikan jawaban tugas tanpa pedagogi.
- Orang tua: ringkasan anak sendiri, reminder, FAQ sekolah.
- Kepala sekolah: insight KPI, absensi, finance, admissions; berbasis data valid.
- Admin: surat, dokumen, ringkasan, pencarian SOP.
- Website: draft konten, SEO, FAQ, editorial assist.
- Knowledge hub: RAG dengan sumber yang dapat ditelusuri.
- Early warning: indikator yang dapat dijelaskan, review guru, monitoring bias.

### 9.2 AI gateway

- Semua request AI melalui backend; tidak ada API key AI di browser.
- Model configurable via env/settings; provider abstraction; timeout, retry, fallback, quotas, token/cost metering.
- Prompt templates versioned; structured output validation; content moderation/safety policy.
- Retrieval **filter by tenant, school, role, document ACL before vector search**.
- PII redaction/minimization; no default training on student data; vendor data processing terms reviewed.
- Human approval untuk publishing, grading final, student interventions, dan keputusan signifikan.
- Prompt injection defense: dokumen retrieved dianggap untrusted, tool calls allowlisted, no arbitrary database queries.

### 9.3 AI evaluation

- Golden datasets non-PII untuk jawaban faktual, hallucination, unauthorized access, Indonesian language quality.
- Red-team tests: tenant crossover, sensitive counseling, student data exfiltration, malicious document instructions.
- Track answer quality, refusal accuracy, latency, costs, citation correctness.

---

## 10. SECURITY, PRIVACY, DAN REGULATORY READINESS

- Threat model STRIDE per bounded context; OWASP ASVS dan OWASP API Security Top 10 sebagai referensi.
- MFA admin, strong password hashing, secure sessions, CSRF, CSP, HSTS, rate limiting, input sanitization.
- Encryption at rest/in transit, secret rotation, scoped service accounts, least privilege IAM.
- Object storage private by default, signed URL short TTL, upload scanning and size limits.
- PII masking, purpose limitation, lawful basis/consent management, data retention and deletion workflows.
- DPIA/asesmen risiko untuk biometrik, lokasi siswa, profil perilaku, AI student profiling.
- Audit log append-only untuk nilai, keuangan, BK, kesehatan, akses data sensitif, permission, publishing.
- Backup encrypted, periodic restore drills, incident response, RPO/RTO target yang ditentukan dan diuji.
- Payment gateway signatures, replay protection, webhook idempotency, refund approvals, ledger reconciliation.
- Child safeguarding: no open public chat with minors, reporting abuse, moderation, restricted visibility.
- Indonesia regulatory review: UU PDP, ketentuan PSE yang relevan, regulasi sistem pembayaran bila berlaku, aturan pendidikan/arsip; **verifikasi persyaratan terbaru sebelum go-live**, jangan mengklaim otomatis compliant.

---

## 11. INTEGRASI EKSTERNAL

### 11.1 Adapter interfaces

`PaymentProvider`, `EmailProvider`, `WhatsAppProvider`, `PushProvider`, `ObjectStorageProvider`, `IdentityProvider`, `AttendanceDeviceProvider`, `MapsProvider`, `VideoMeetingProvider`, `AIServicesProvider`, `GovernmentEducationConnector`.

### 11.2 Ketentuan

- Sandbox/mock adapter untuk local development, clearly labeled.
- Production adapters memerlukan kredensial, onboarding, contract, dan pengujian terpisah.
- WhatsApp Business API/approved provider; hindari scraping WhatsApp.
- Google Workspace dan Microsoft 365 melalui OAuth scopes minimal.
- Integrasi Dapodik/EMIS dan lainnya hanya bila ada jalur resmi dan izin; sediakan import/export jika API tidak tersedia.
- Devices: protokol dan gateway spesifik, jangan menganggap semua fingerprint/RFID compatible.
- Webhook signed, rate limited, retryable, idempotent, with delivery logs.

---

## 12. FINANCIAL DOMAIN — DETAIL WAJIB

### 12.1 Pemisahan ledger

1. **Platform SaaS Billing**: sekolah/yayasan membayar Edumora.
2. **School Finance**: siswa/wali membayar sekolah.
3. **Wallet/Canteen**: transaksi nilai tersimpan/kantin sesuai model legal dan settlement.

Jangan gabungkan ketiganya menjadi satu balance tanpa accounting boundary.

### 12.2 State machine

```text
Invoice: DRAFT -> ISSUED -> PARTIALLY_PAID -> PAID
                           \-> OVERDUE -> PAID
                           \-> VOID (with policy)
Payment: CREATED -> PENDING -> SUCCEEDED | FAILED | EXPIRED | CANCELLED
Refund: REQUESTED -> APPROVED -> PROCESSING -> SUCCEEDED | FAILED
Order: CREATED -> RESERVED -> PAID -> FULFILLED | CANCELLED
```

Validasi transisi di domain layer; callback out-of-order dan repeated events harus aman. Implementasikan double-entry journal untuk transaksi keuangan yang memerlukannya, reconciliation report, end-of-day closing, reversal not destructive edits, serta integer/decimal-safe arithmetic.

### 12.3 Tests wajib

- Duplicate payment webhook, out-of-order callback, gateway timeout, user retry.
- Concurrent wallet debits, low balance, spending limit, blocked card.
- Concurrent canteen stock purchase, cancel/reversal, settlement mismatch.
- Partial payment, scholarship adjustment, invoice void after partial payment.

---

## 13. REALTIME, OFFLINE, DAN PERFORMANCE

- SSE untuk notifications, dashboard deltas, admissions status, payment updates; auth, reconnect, heartbeat, replay cursor.
- WebSocket hanya untuk chat/interactive collaboration yang memerlukan dua arah.
- Durable events via outbox; event handlers idempotent; avoid depending on in-memory state across Cloud Run instances.
- Offline PWA: explicitly cache public/allowed content; avoid caching sensitive medical/BK/finance records.
- Background sync may be limited by browser/platform; provide foreground sync fallback.
- Performance: indexes, pagination, caching, query plans, CDN public pages, image optimization, queue expensive exports.
- Load tests for school start-time attendance spikes, report-card publication, PPDB peaks, payment webhook bursts.

---

## 14. NOTIFICATIONS DAN KOMUNIKASI

Event catalog minimal:

`student.enrolled`, `attendance.recorded`, `attendance.absent`, `grade.published`, `report_card.published`, `assignment.due`, `invoice.issued`, `invoice.overdue`, `payment.succeeded`, `wallet.low_balance`, `canteen.order_paid`, `admission.status_changed`, `website.published`, `safety.incident_started`, `safety.student_accounted_for`, `document.approval_requested`.

Setiap event harus punya `eventId`, `tenantId`, `schoolId?`, `actorId?`, `occurredAt`, `schemaVersion`, `payload` minimal. Template notifikasi locale-aware; per-channel consent/preferences; delivery retries, throttling, deduplication, quiet hours bila relevan. Emergency alerts punya kebijakan khusus dan audit.

---

## 15. TESTING STRATEGY DAN QUALITY GATES

### 15.1 Test pyramid

- Unit tests: domain invariants, permission decisions, calculations, state machines.
- Integration tests: PostgreSQL/Redis nyata via Testcontainers, migrations, RLS, outbox.
- Contract tests: OpenAPI schema, provider adapters, webhooks.
- E2E Playwright: SaaS onboarding, school setup, parent link, attendance, report card, payment sandbox, PPDB, website publish, emergency drill, offline sync.
- Accessibility automated + manual keyboard/screen reader review.
- Security tests: cross-tenant access, IDOR, privilege escalation, file leaks, CSRF, injection, rate limits.
- Performance/load tests: attendance peaks, exams, reports, PPDB, payment.

### 15.2 Minimum CI pipeline

`install -> lint -> format-check -> typecheck -> unit -> integration -> contract -> build -> e2e smoke -> dependency scan -> container scan`.

Production deployment gated by migrations safety, critical E2E, security checks, backup readiness, and approvals.

### 15.3 Definition of Done feature

- [ ] User story + acceptance criteria documented.
- [ ] Database schema/migration + rollback considerations.
- [ ] Server-side RBAC + tenant/school authorization.
- [ ] API validation, errors, idempotency where required.
- [ ] Real UI with accessible states and mobile layout.
- [ ] Unit + integration + E2E for critical path.
- [ ] Audit, metrics, logs for sensitive operations.
- [ ] Docs, seed/demo, changelog updated.
- [ ] Tests executed and results attached.
- [ ] No hidden mocks, placeholder endpoints, or inert buttons.

---

## 16. SEED DATA DAN DEMO ENVIRONMENT

Create deterministic non-sensitive synthetic fixtures:

- Tenant A (Yayasan Nusantara) with SD/SMP/SMA; Tenant B (Sekolah Mandiri) with one school.
- Academic years/semesters, subjects, classrooms, teachers, staff, students, guardians, classes.
- Attendance, assessments, assignments, exam questions, invoices, sample payment sandbox, library, canteen, website pages.
- Roles for all major personas, demo accounts **only for local development** with credentials documented separately and not usable in production.
- Test scenarios specifically proving tenant A/B isolation and multi-child parent portal.

---

## 17. DEVOPS, DEPLOYMENT, DAN OPERASIONAL

### 17.1 Local development

`docker compose up -d` untuk PostgreSQL + Redis + local object storage emulator jika perlu; `pnpm install`, `pnpm db:migrate`, `pnpm db:seed`, `pnpm dev`. README harus berisi langkah lengkap untuk Windows/WSL2 dan Linux/macOS, troubleshooting, env validation.

### 17.2 Cloud deployment

- Web/API/worker sebagai container terpisah di Cloud Run atau infrastruktur setara.
- Cloud SQL PostgreSQL, Redis managed, private object storage, Secret Manager, CDN, custom domain/TLS.
- Separate dev/staging/prod projects and secrets.
- Database migrations as controlled one-off job, never uncontrolled migration from multiple app instances.
- Autoscaling limits, connection pooling, queues, budgets/alerts, logs and traces.
- Blue/green or canary release where feasible; rollback plan.

### 17.3 Operational runbooks

Incident severity, alerting, on-call ownership, failed payments, queue backlog, tenant isolation incident, data breach, emergency broadcast failure, database restore, domain/SSL failures, AI provider outage, degraded offline sync.

---

## 18. ROADMAP IMPLEMENTASI DARI NOL

**Semua modul tetap masuk master scope.** Tahap tidak berarti modul di luar fase dihapus. Agent wajib memelihara dependencies dan status di `FEATURE_REGISTRY.md`.

### Fase 0 — Discovery, Architecture, Bootstrap

- Validate scope 50 modul; create PRD, ERD draft, architecture ADR, threat model, role matrix.
- Scaffold monorepo, configs, CI, Docker, DB, auth foundation, design system.
- Baseline lint/typecheck/test/build green; feature registry created.
- **Exit gate:** local app runs, CI green, database migrates, first authenticated route works.

### Fase 1 — SaaS & Identity Foundation (M01–M04, M46 base)

- Tenant/school lifecycle, memberships, permissions, subscription plans, usage metering.
- School settings, academic years, master data, consent/audit foundations.
- **Exit gate:** two synthetic tenants provably isolated; school onboarding works.

### Fase 2 — Core School ERP (M05–M08, M11, M23)

- SIS, academic scheduling, attendance, grades/report cards, school invoices, teacher portal.
- **Exit gate:** student enrollment → attendance → grades → report card; invoice sandbox journey works.

### Fase 3 — Learning & Engagement (M09–M10, M20–M22, M25)

- LMS, CBT, notifications/chat, parent/student portals, events.
- **Exit gate:** teacher publishes task/exam; student completes; parent sees authorized result.

### Fase 4 — Website & Admissions (M15, M24)

- Public website builder/CMS, themes, domain, PPDB, conversion to SIS.
- **Exit gate:** each school publishes distinct website and admits a student end-to-end.

### Fase 5 — Finance Ecosystem & Operations (M12–M14, M16–M19, M26–M27, M40–M42, M45)

- Wallet/canteen/card with legal gating, HR/payroll, library, inventory, counseling, transport, UKS, scholarship, marketplace, facilities, documents.
- **Exit gate:** each module's critical transaction and authorization tests pass.

### Fase 6 — Quality, Safety & Planning (M32–M38, M43–M44)

- Portfolio, STEM, teacher development, emergency, wellbeing, inclusive education, parent engagement, accreditation, budgeting.
- **Exit gate:** emergency drill and case privacy tests pass; evidence/approval workflows audited.

### Fase 7 — Intelligence & Integrations (M28–M31, M39, M47–M50)

- Advanced analytics, Edumora AI, automation, adaptive learning, alumni, RAG, early warning, offline, integration marketplace.
- **Exit gate:** AI ACL red-team tests pass; offline conflict tests pass; integration secrets isolated.

### Fase 8 — Hardening, Pilot, Commercial Launch

- Load/security/accessibility audits, DR drills, compliance review, cost model, user acceptance testing.
- Pilot with authorized schools; feedback and fixes; release docs and operational ownership.
- **Exit gate:** zero critical security bugs, critical E2E green, incident runbook, backups verified, production approval.

---

## 19. USER STORIES DAN ACCEPTANCE CRITERIA FORMAT

Untuk setiap fitur turunkan backlog dengan format:

```markdown
### STORY: [MODUL-ID]-[NNN] Judul
As a [role], I want [capability], so that [benefit].

**Preconditions:** ...
**Main flow:** 1 ... 2 ... 3 ...
**Alternative/error flows:** ...
**Data & validation:** ...
**Permission & tenant scope:** ...
**API endpoints:** ...
**UI routes/components:** ...
**Events & notifications:** ...
**Security/privacy:** ...
**Tests:** unit / integration / E2E / security

**Acceptance (Given/When/Then):**
- Given ..., When ..., Then ...
- Given invalid permission, When ..., Then 403 and no data leak.
- Given duplicate request, When ..., Then exactly-once business effect.

**Status:** NOT_STARTED | IN_PROGRESS | BLOCKED | IMPLEMENTED | VERIFIED
**Evidence:** PR, tests, screenshots, build logs, docs.
```

Setiap 50 modul wajib memiliki stories; jangan membuat satu story besar yang tidak dapat diuji.

---

## 20. DEFINITION OF READY DAN RISK REGISTER

Sebelum implementasi sebuah story, pastikan:

- Scope dan actor jelas.
- Entity/data ownership jelas.
- RBAC/tenant boundaries jelas.
- Business invariants dan failure cases jelas.
- UI/UX states dan API contract jelas.
- Acceptance tests bisa ditulis.

**Risiko utama dan mitigasi:**

| Risiko | Mitigasi |
|---|---|
| Cross-tenant data leakage | Server guards, composite FKs, RLS, adversarial tests |
| Data anak bocor | Data minimization, least privilege, encryption, audits |
| Double payment/wallet spend | Idempotency, DB transactions, ledger, concurrency tests |
| AI hallucination/overreach | Human review, ACL RAG, evals, safe defaults |
| Vendor lock-in | Adapter interfaces, portable schema, export tooling |
| Scope terlalu luas | Vertical slices, feature registry, gates, staged delivery |
| Kinerja lambat | Indexes, profiling, caching, load tests |
| Integrasi pihak ketiga belum tersedia | Mock sandbox clearly labeled, official API gating |
| Offline conflicts | Operation IDs, versioning, explicit reconciliation |
| Regulated financial services | Legal review, licensed providers, no unauthorized launch |

---

## 21. ARTEFAK YANG HARUS DIBUAT AI AGENT

Agent wajib membuat dan menjaga dokumen berikut sebagai hasil kerja repository, bukan hanya penjelasan di chat:

1. `README.md`: quick start, commands, architecture summary, deployment environments.
2. `docs/PRD.md`: vision, personas, goals, 50 modules, user journeys, non-goals.
3. `docs/FEATURE_REGISTRY.md`: 50 modules, subfeatures, dependencies, status, evidence.
4. `docs/ARCHITECTURE.md`: bounded contexts, diagrams, decisions, event flows.
5. `docs/ERD.md`: detailed entities, fields, FKs, indexes, constraints.
6. `docs/API_SPEC.md` + generated OpenAPI file.
7. `docs/RBAC_MATRIX.md`: all roles, permissions, scopes, high-risk actions.
8. `docs/TENANT_ISOLATION.md`: threat model and test scenarios.
9. `docs/SECURITY_PRIVACY.md`: data classification, consent, retention, AI policies.
10. `docs/DESIGN_SYSTEM.md`: tokens, navigation, responsive layouts, accessibility.
11. `docs/IMPLEMENTATION_PLAN.md`: phases, dependency graph, milestones, estimates as assumptions.
12. `docs/TEST_STRATEGY.md`: pyramid, critical E2E, quality gates, test data.
13. `docs/OPERATIONS_RUNBOOK.md`: deploy, rollback, restore, incidents, monitoring.
14. `docs/DECISIONS.md`: ADRs, assumptions, open questions.
15. `docs/CHANGELOG.md`: completed features and migrations.
16. `.env.example`: validated environment variables, placeholders only.
17. `docker-compose.yml`, CI workflows, migration and seed scripts.
18. `docs/PROGRESS_REPORT.md`: current phase, tests executed, blockers, next steps.

---

## 22. AGENT EXECUTION PROTOCOL (GUNAKAN BERULANG)

### Sebelum coding

1. Baca `EDUMORA_MASTER_DEVELOPMENT_SPEC.md` dan status repository.
2. Perbarui feature registry dan pilih story berikut berdasarkan dependensi.
3. Tulis acceptance criteria, API contract, DB migration plan, dan security cases.
4. Jika story menyangkut pembayaran, biometrik, kesehatan, data anak, atau external provider, pastikan compliance gating.

### Saat coding

1. Tulis failing tests untuk domain critical path.
2. Implementasikan schema/migration.
3. Implementasikan domain/use case + repository + API.
4. Implementasikan UI nyata dan responsive.
5. Tambahkan permission/tenant checks, audit, events, errors.
6. Jalankan unit/integration/E2E; perbaiki error tanpa mematikan test.
7. Update docs dan feature registry.

### Setelah coding

Laporkan dengan format:

```markdown
## EDUMORA IMPLEMENTATION REPORT
**Phase / Module / Story:** ...
**Status:** VERIFIED | IMPLEMENTED_NOT_VERIFIED | BLOCKED
**Files changed:** ...
**DB migrations:** ...
**API endpoints:** ...
**UI routes:** ...
**RBAC/tenant checks:** ...
**Tests executed (actual output):** ...
**Known limitations / mocks:** ...
**Security/privacy notes:** ...
**Next 3 stories:** ...
```

**Larangan:** jangan menulis “100% complete” jika hanya scaffold, UI, atau sebagian backend. Jangan menyembunyikan `TODO`, `FIXME`, test skipped, hardcoded values, atau integration placeholders.

---

## 23. PERTANYAAN PRODUK YANG PERLU DIKONFIRMASI SEBELUM GO-LIVE

Agent boleh memulai fase foundation dengan default aman, tetapi tandai pertanyaan berikut sebagai `OPEN_DECISION`:

1. Model penagihan SaaS: per sekolah, per siswa, per yayasan, atau hybrid?
2. Target awal: SD/SMP/SMA swasta, madrasah, pesantren, atau semua?
3. Apakah yayasan membayar terpusat atau tiap sekolah terpisah?
4. Penyedia pembayaran sekolah dan SaaS yang dipilih?
5. Apakah wallet hanya closed-loop via mitra berizin atau model lain?
6. Provider WhatsApp Business API dan kebijakan biaya pesan?
7. Jenis perangkat RFID/fingerprint dan protokol integrasinya?
8. Persyaratan dokumen rapor per kurikulum/jenjang/daerah?
9. Retensi data siswa, BK, kesehatan, biometrik, dan audit berdasarkan kebijakan/legal review?
10. Hosting region, RPO/RTO, SLA, dan budget infrastruktur?
11. Custom domain termasuk paket apa?
12. Bahasa selain Indonesia dan kebutuhan multi-currency?
13. Integrasi resmi sistem pemerintah apa yang benar-benar tersedia dan diizinkan?
14. Kebijakan publikasi foto/profil anak dan consent wali?
15. Penanggung jawab operasional insiden keamanan dan keselamatan?

---

## 24. FINAL ACCEPTANCE — EDUMORA SEBAGAI PRODUK

Sistem baru layak dinyatakan **selesai sesuai master scope** hanya jika:

- [ ] Seluruh **50 modul** memiliki implementasi dan evidence terverifikasi, atau secara transparan diberi status belum selesai.
- [ ] Multi-tenant dan multi-school isolation lulus test negatif.
- [ ] Semua role utama dapat menjalankan user journeys sesuai kewenangan.
- [ ] Semua tombol/fitur produksi memiliki backend nyata; mocks terisolasi ke dev/test.
- [ ] Payments, wallet, order, dan finance lulus concurrency/idempotency tests.
- [ ] Website tiap sekolah dapat diedit, dipreview, dipublish, dan dipisahkan dengan aman.
- [ ] Portal guru, siswa, orang tua, sekolah, yayasan, dan platform berjalan.
- [ ] AI memenuhi ACL, audit, safety, dan human-in-the-loop.
- [ ] Offline sync, emergency, dan data sensitif lulus test khusus.
- [ ] CI/CD, monitoring, backup/restore, migration, rollback, dan runbooks tersedia.
- [ ] Security/privacy/compliance review selesai sebelum data nyata digunakan.
- [ ] Dokumentasi pengguna dan developer cukup untuk handover.

### Instruksi penutup untuk agent

**Mulai dari nol.** Jangan membangun 50 modul sebagai 50 halaman dummy. Bangun Edumora sebagai produk nyata, bertahap, dengan domain yang konsisten dan pengujian otomatis. Pertahankan seluruh ruang lingkup dalam registry, buat setiap fase dapat dijalankan dan didemokan secara end-to-end, serta selalu laporkan kondisi sebenarnya. Jika eksekusi terhenti, siapkan handoff yang memungkinkan agent berikutnya melanjutkan tanpa mengulang atau kehilangan requirement.

---

**END OF EDUMORA MASTER DEVELOPMENT SPECIFICATION v1.0**

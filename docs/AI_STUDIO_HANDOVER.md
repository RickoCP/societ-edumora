# Edumora SaaS — handover ke Google AI Studio

Repository: RickoCP/societ-edumora
Branch: feat/edumora-saas
Pull request: #1 (draft; main tidak diubah dalam sesi ini).

## Baseline yang harus dipertahankan

- React/Vite, Node.js 24, Express, PostgreSQL 17; 92 tabel domain, schema versi 6.
- Multi-tenant, multi-school, RBAC, entitlement, RLS terpisah untuk runtime non-owner dan operator migration, advisory locking per tenant; tidak boleh mem-bypass isolasi tenant.
- Onboarding, undangan, email verification, reset, MFA, subscription, invoice, proration, refund/chargeback/reconciliation foundation, manual add-on, export & privacy workflow, media secure upload/scanner/retention, website sekolah/PPDB/domain claim, kalender dan kegiatan, monitoring dan backup terenkripsi.
- AI knowledge retrieval lexical dengan pembatasan role, penggunaan AI tercatat; penyimpanan dokumen dan token ledger tidak merekam prompt mentah.
- Seluruh 50 modul tetap dalam scope; keberadaan route/UI tidak berarti semua workflow sudah selesai.

## Langkah awal AI Studio

1. Impor branch feat/edumora-saas (bukan main lama); baca README, BACKLOG_SAAS, SAAS_MODULE_AUDIT dan SAAS_RELATIONAL_OPERATIONS.
2. Untuk demo isolated tanpa data riil gunakan EDUMORA_DEMO_MODE=true; kosongkan DATABASE_URL bila postgres belum tersedia, jangan mengaktifkan pembayaran riil, jangan gunakan akun demo di production.
3. Untuk staging gunakan EDUMORA_DEMO_MODE=false dan relational PostgreSQL. Jalankan migration dengan role owner terpisah, lalu runtime non-owner dengan EDUMORA_SCHEMA_MANAGED=true. Periksa .env.example, compose.staging.yml dan compose.multi-instance.yml. Jangan masukkan secret ke git/FE.
4. Jalankan npm ci, npm run lint, npm test, npm run build, semua tes tests/saas-*.ts sesuai mode yang ditentukan, dan npx playwright test. Tes PostgreSQL harus menggunakan database disposable tersendiri.
5. Lanjutkan backlog dengan tes sebelum dan sesudah perubahan. Jangan menghapus fitur atau mengganti stack/arsitektur demi preview.

## Backlog lanjutan

| Prioritas | Kebutuhan | Acceptance gate |
|---|---|---|
| P0 | Staging PostgreSQL + Redis + ClamAV + S3, migration, environment, secrets, HTTPS | Startup/ready, runtime role non-owner, scan malware, tenant read/write isolation, restore drill |
| P0 | Per-action RBAC/ownership dan matriks paket seluruh 50 modul | E2E setiap role, siswa/ortu hanya data milik sendiri, tidak ada cross-tenant access maupun quota bypass |
| P0 | Midtrans sandbox, callback settlement/refund/chargeback, rekonsiliasi | Resend/replay/out-of-order event, invoice mismatch, duplicate settlement, double credit, no real payments |
| P0 | Optimasi persistence dan query | Migrasikan sisa compatibility hydration ke repository spesifik; pagination, indexes, transaction and race tests |
| P1 | Otomatisasi add-on berbayar, paid event ticket | Idempotent checkout/settlement, entitlement aktif setelah provider terverifikasi, refund/revoke, consent & inventory consistency |
| P1 | AI vector retrieval pgvector + embedding provider | Chunk/version/index, scoped query before ranking, model migration, no cross-tenant knowledge leakage, budget controls |
| P1 | Privacy & retention end-to-end | Fulfillment/deletion/anonymization approval untuk data sekolah dan minor; kebijakan lokal tervalidasi; restore dan document object versions |
| P1 | Email, WhatsApp, push, Dapodik, custom domains | Real sandbox credentials, provider contracts, DNS/TLS, retry/idempotency, outbox and delivery accounting |
| P2 | 50 modul school UX/E2E, calendar conflict/re-consent, reports | Full happy/negative paths, UI responsive, accessibility, no mock success in production |
| P2 | Observability, load/concurrency, multi-instance | Queue resilience, Redis limits, metrics/alerts, staging benchmark and failover/DR |
| P3 | Enterprise SSO, dedicated tenant DB, offline mutation sync, mobile distribution | Separate tenancy and identity threat model; offline no unencrypted sensitive data; app store signing and rollout |
| P3 | Real-money school wallet/canteen/fees | Approved payment partner and business policy, immutable ledger, reconciliation, no simulated real money |

## Prompt untuk AI Studio (salin)

Lanjutkan Edumora dari branch feat/edumora-saas dan draft PR #1. Baca seluruh docs dan kode aktual dahulu. Pertahankan 50 modul, PostgreSQL schema v6, RLS multi-tenant, RBAC, subscription dan semua tes yang ada. Buat preview demo dengan data synthetic dan EDUMORA_DEMO_MODE=true. Jangan menonaktifkan security check, membuat pembayaran palsu tampak riil, atau menaruh secrets di frontend. Kerjakan backlog di tabel secara berurutan dengan acceptance criteria dan tes masing-masing. Gunakan konfigurasi provider sandbox untuk integrasi, beri label jelas untuk setiap simulasi. Jalankan typecheck, test, build, PostgreSQL integration dan browser E2E. Catat apa yang diverifikasi dan apa yang masih membutuhkan layanan/keputusan bisnis. Tidak ada data siswa riil atau uang riil sebelum staging, keamanan, privacy dan persetujuan release tervalidasi.

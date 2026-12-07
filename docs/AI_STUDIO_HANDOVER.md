# Edumora SaaS — handover ke Google AI Studio

Repository: RickoCP/societ-edumora
Target handover: main (setelah PR #1 SaaS digabung).
Status: baseline development/preview, bukan persetujuan release produksi.

## Baseline yang harus dipertahankan

- React/Vite, Node.js 24, Express, PostgreSQL 17; 94 tabel domain, schema versi 8.
- Multi-tenant, multi-school, RBAC, entitlement, RLS terpisah untuk runtime non-owner dan operator migration, advisory locking per tenant; tidak boleh mem-bypass isolasi tenant.
- Onboarding, undangan, email verification, reset, MFA, subscription, invoice, proration, refund/chargeback/reconciliation foundation, manual dan paid add-on, export & privacy workflow, media secure upload/scanner/retention, website sekolah/PPDB/domain claim, kalender dan kegiatan, monitoring dan backup terenkripsi.
- AI knowledge retrieval lexical dengan pembatasan role, penggunaan AI tercatat; penyimpanan dokumen dan token ledger tidak merekam prompt mentah.
- Seluruh 50 modul tetap dalam scope; keberadaan route/UI tidak berarti semua workflow sudah selesai.

## Langkah awal AI Studio

1. Impor commit terbaru dari main setelah PR #1 digabung; pastikan schema v8; baca README, BACKLOG_SAAS, SAAS_MODULE_AUDIT dan SAAS_RELATIONAL_OPERATIONS.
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
| P1 | Verifikasi sandbox add-on berbayar; verifikasi paid event ticket demo dan integrasi merchant sekolah | Idempotent checkout/settlement, entitlement aktif setelah provider terverifikasi, refund/revoke, consent & inventory consistency |
| P1 | Verifikasi pgvector + embedding provider (kode sudah tersedia) | Chunk/version/index, scoped query before ranking, model migration, no cross-tenant knowledge leakage, budget controls |
| P1 | Privacy & retention end-to-end | Fulfillment/deletion/anonymization approval untuk data sekolah dan minor; kebijakan lokal tervalidasi; restore dan document object versions |
| P1 | Email, WhatsApp, push, Dapodik, custom domains | Real sandbox credentials, provider contracts, DNS/TLS, retry/idempotency, outbox and delivery accounting |
| P2 | 50 modul school UX/E2E, calendar conflict/re-consent, reports | Full happy/negative paths, UI responsive, accessibility, no mock success in production |
| P2 | Observability, load/concurrency, multi-instance | Queue resilience, Redis limits, metrics/alerts, staging benchmark and failover/DR |
| P3 | OIDC IdP/JWKS live, shared dedicated tenant DB routing/cutover, offline security review, mobile distribution | Separate tenancy and identity threat model; offline no unencrypted sensitive data; app store signing and rollout |
| P3 | Real-money school wallet/canteen/fees | Approved payment partner and business policy, immutable ledger, reconciliation, no simulated real money |

## Prompt untuk AI Studio (salin)

Lanjutkan Edumora dari commit terbaru branch main setelah PR #1 digabung. Baca seluruh docs dan kode aktual dahulu. Pertahankan 50 modul, PostgreSQL schema v8, RLS multi-tenant, RBAC, subscription dan semua tes yang ada. Buat preview demo dengan data synthetic dan EDUMORA_DEMO_MODE=true. Jangan menonaktifkan security check, membuat pembayaran palsu tampak riil, atau menaruh secrets di frontend. Kerjakan backlog di tabel secara berurutan dengan acceptance criteria dan tes masing-masing. Gunakan konfigurasi provider sandbox untuk integrasi, beri label jelas untuk setiap simulasi. Jalankan typecheck, test, build, PostgreSQL integration dan browser E2E; jangan klaim lulus bila layanan tidak tersedia. Catat apa yang diverifikasi dan apa yang masih membutuhkan layanan/keputusan bisnis. Tidak ada data siswa riil atau uang riil sebelum staging, keamanan, privacy dan persetujuan release tervalidasi.

## Baseline tambahan P0–P3

Checkout add-on berbasis harga server, pembatasan akses kelas guru, validasi presensi/CBT, 28 daftar SQL langsung + sekolah dan knowledge, pagination, tenant onboarding dan matriks entitlement, gateway notifikasi bertanda tangan, semantic retrieval dengan fallback lexical, revokasi akses privacy, antrean presensi offline dengan arsip AES-GCM pilihan, SSO Authorization Code + PKCE dan pertukaran ID token RS256 dan snapshot rehearsal tenant terenkripsi dan dedicated cell guard tersedia. Jangan mengklaim integrasi live, akses sepenuhnya tanpa internet atau dedicated routing shared-control-plane telah selesai. Jalankan tests/saas-p03.ts dan route security; gunakan sandbox privasi dan billing.

## Tambahan v8

Analitik aktual tanpa angka KPI palsu, CSV agregat presensi, 55 GET routes PostgreSQL, 40 request serentak dua tenant, konflik/re-consent event, tiket berbayar DEMO dengan reservasi 15 menit, recovery arsip offline terenkripsi, OIDC browser dan guard deployment dedicated cell. Pertahankan fail-closed pembayaran, jangan mengaktifkan data riil sebelum menjalankan acceptance gate. Jalankan juga tests/saas-next.ts dan suite browser (4 skenario).

## Handover development vs production release

Merge main untuk AI Studio adalah integrasi development, bukan persetujuan produksi. CI SaaS sebelumnya gagal tanpa langkah/log job; status harus diperiksa dan tidak boleh dipaksa lulus dengan menghapus test. Preview: gunakan data synthetic, set EDUMORA_DEMO_MODE=true, jangan isi DATABASE_URL sample, MIDTRANS_ENV=sandbox, jangan isi kredensial pembayaran, SSO, atau integrasi yang belum tersedia. Gunakan npm run dev untuk preview development; npm run build && npm start untuk production-like preview terisolasi. Runtime wajib Node.js 24+. Jangan auto-deploy production, jangan gunakan demo dengan data nyata. Baca .env.example sebagai daftar variabel, bukan secrets yang siap disalin.

Terakhir: guard presensi/nilai menguji kelas referensi server dan kelas payload harus konsisten, presensi hanya siswa aktif, invoice sekolah mewajibkan nominal IDR integer positif dan validasi tanggal.

# EDUMORA UI DESIGN AUDIT & ROUTE INVENTORY
**Architecture Specification: Modern Academic (Modern Editorial SaaS + Warm Academic)**
**Compliance**: WCAG 2.2 Level AA | UU PDP No. 27/2022 | PWA Offline Ready (M49)

---

## 1. Executive Summary & Design Vision
The Edumora UI redesign transitions the education operating system from a generic multi-tab dashboard into an **authoritative, institutional-grade Modern Academic platform**.
- **Modern Editorial SaaS**: Clean typographic hierarchy, generous container padding math, clear content boundaries, monospaced tabular numerals (`tabular-nums`) for grades/currency/NISN, and zero static pill capsules.
- **Warm Academic Feel**: Warm ivory/paper background (`#FDFBF7` in light mode, `#0C0F14` in dark mode), academic slate and deep indigo anchors, gold/amber leather highlights, and authentic university masthead aesthetics.
- **100% Scope Preservation**: All 50 modules (M01-M50), 18 functional views/tabs, 11 role archetypes, and multi-tenant isolation guarantees remain fully operational and verified by automated tests.

---

## 2. Complete Route & Tab Inventory (18 Views)

| # | Tab ID | Label | Modules Covered | Primary Roles | Responsive Archetype | Mobile Primary |
|---|--------|-------|-----------------|---------------|----------------------|----------------|
| 1 | `overview` | Dashboard | M01, M02, M03, M04 | Platform Admin, Yayasan, Kepala Sekolah, Guru | Executive Academic Cockpit | Yes (Admin, Guru) |
| 2 | `portals` | Portal & AI Merdeka | M21, M22, M29, M38 | Siswa, Orang Tua, Guru, BK | Dossier & Chat / Feed | Yes (Siswa, Ortu) |
| 3 | `students` | Buku Induk Siswa | M05, M37, M40 | Admin, Kepala Sekolah, Guru | Dense Data Table & Drawer | Yes (Kepala Sekolah) |
| 4 | `timetables` | Jadwal Pelajaran | M06, M42 | Guru, Siswa, Admin | Interactive Timetable Matrix | Yes (Siswa) |
| 5 | `attendance` | Presensi Digital | M07, M14 | Guru, Admin, Kepala Sekolah | Rapid Session Check-In Matrix | Yes (Guru) |
| 6 | `lms` | LMS E-Learning | M09, M23 | Guru, Siswa | Course & Submission Feed | Yes (Siswa) |
| 7 | `cbt` | Ujian Online CBT | M10, M49 | Guru, Siswa | Focused Proctored Runner | Yes (Siswa) |
| 8 | `grading` | Rapor Digital | M08, M27 | Guru, Kepala Sekolah, Ortu | Gradebook & Publishing Ledger | Yes (Ortu) |
| 9 | `canteen_wallet` | Kantin & Dompet | M12, M13 | Siswa, Ortu, Petugas Kantin, Admin | POS Terminal & Digital Pass | Yes (Siswa, Ortu) |
| 10 | `finance` | Keuangan & SPP | M11, M34 | Yayasan, Bendahara, Kepala Sekolah, Ortu | Financial Ledger & Pay Gateway | Yes (Ortu, Bendahara) |
| 11 | `hr_payroll` | SDM & Payroll | M16, M28 | Yayasan, Kepala Sekolah, HR | Staff Ledger & Payroll Slip | Drawer / Desktop |
| 12 | `library` | Pustaka & Aset | M17, M18 | Pustakawan, Siswa, Guru, Sarpras | Catalog Grid & Circulation Desk | Drawer / Desktop |
| 13 | `counseling_safety` | BK, UKS & Safety | M19, M20, M35, M36 | Guru BK, Dokter UKS, Kepala Sekolah | Confidential Case Ledger | Drawer / Desktop |
| 14 | `facilities` | Sarpras & RAPBS | M26, M39, M42 | Sarpras, Bendahara, Yayasan | Facility Map & Budget Ledger | Drawer / Desktop |
| 15 | `ppdb` | Admisi PPDB | M15, M31 | Admin Admisi, Kepala Sekolah, Ortu | Kanban Funnel & Registration | Drawer / Desktop |
| 16 | `website` | CMS Web Sekolah | M24, M25 | Admin Web, Hubungan Masyarakat | Website Builder & Live Preview | Drawer / Desktop |
| 17 | `modules` | 50 Modul Master | M01 - M50 | All Roles (Auditing) | Interactive Master Registry | Drawer / Desktop |
| 18 | `audit` | Audit & Penetrasi | M01, M47, UU PDP | Platform Admin, DPO, Auditor | Cryptographic Audit Log Feed | Drawer / Desktop |

---

## 3. Role-Based Experience Architecture

| Role | Default Landing Tab | Mobile Bottom Nav (5 items) | Special UI Adaptations |
|------|--------------------|----------------------------|------------------------|
| `PLATFORM_SUPER_ADMIN` | `overview` | Dashboard, Portal, Siswa, Modul, Lainnya | Global Tenant Switcher, Cross-tenant bypass test |
| `YAYASAN_ADMIN` | `overview` | Dashboard, Keuangan, Sarpras, SDM, Lainnya | Foundation Multi-school Unit Aggregator (SD, SMP, SMA) |
| `SCHOOL_PRINCIPAL` | `overview` | Dashboard, Siswa, Keuangan, Rapor, Lainnya | Institutional Executive Digest, Rapor Approval action |
| `HOMEROOM_TEACHER` | `attendance` | Presensi, Jadwal, LMS, Rapor, Lainnya | Fast QR / Matrix Check-In, Grading Assessment Entry |
| `STUDENT` | `timetables` | Jadwal, LMS, CBT, Kantin, Portal | Student ID Card, Virtual Balance, Exam Countdown |
| `PARENT_GUARDIAN` | `finance` | Tagihan SPP, Rapor, Presensi, BK, Portal | Ward Switcher, Direct Virtual Account / QRIS Pay |
| `BENDAHARA / KASIR` | `finance` | Keuangan, Kantin POS, Dompet, Donasi, Lainnya | Rapid Transaction Barcode, POS Numpad, Cash Reconciliation |
| `PETUGAS_PERPUSTAKAAN`| `library` | Pustaka, Sirkulasi, Denda, Aset, Lainnya | ISBN Scanner, Return Date Flagging |
| `GURU_BK / KONSELOR` | `counseling_safety` | Kasus BK, Safety Haven, Presensi, Siswa, Lainnya | Strictly Redacted Confidentiality Seals (UU PDP) |

---

## 4. Design System Tokens & Modern Academic Theme Specs

### 4.1 Color Palettes
- **Warm Light Mode (`theme: light`)**:
  - Surface Background: `#FDFBF7` (Warm Academic Paper)
  - Card Surface: `#FFFFFF`
  - Subdued Surface: `#F5F2EB`
  - Borders: `#E6E1D8`
  - High-Contrast Text: `#1C1917` (Stone 900)
  - Muted Text: `#78716C` (Stone 500)
  - Academic Navy: `#1E293B` (Slate 800) / Indigo `#312E81`
  - Academic Gold/Amber: `#B45309` (Amber 700)
- **Academic Dark Mode (`theme: dark`)**:
  - Surface Background: `#0C0F14` (Deep Night Slate)
  - Card Surface: `#151B24` (Subtle Ink Navy)
  - Subdued Surface: `#1B2433`
  - Borders: `#232E3E`
  - High-Contrast Text: `#F1F5F9` (Slate 100)
  - Muted Text: `#94A3B8` (Slate 400)
  - Accent Primary: `#6366F1` (Indigo 500)
  - Accent Warm: `#F59E0B` (Amber 500)

### 4.2 Semantic State Indicators
- **Success / Paid / Present**: `#059669` (Emerald 600) / Dark: `#10B981`
- **Critical / Overdue / Absent / Bullying Alert**: `#DC2626` (Red 600) / Dark: `#EF4444`
- **Warning / Unpaid / Investigating**: `#D97706` (Amber 600) / Dark: `#F59E0B`
- **Neutral / Draft / Archived**: `#64748B` (Slate 500) / Dark: `#94A3B8`

### 4.3 Typography Scale
- Primary Font: `'Plus Jakarta Sans', system-ui, -apple-system, sans-serif`
- Code & Tabular Data: `'JetBrains Mono', monospace` with `.tabular-nums`
- Display Titles: Bold 20–24px, -0.02em tracking
- Section Subheads: Semibold 14–16px, 0.05em uppercase category eyebrow
- Body: 14px, 1.5 line height
- Micro-badges: 11px font, 500 weight, 6px padding horizontal, subtle border

---

## 5. Responsive Viewport Matrix

| Viewport | Target Device | Navigation Strategy | Page Layout | Key Touch Targets |
|----------|---------------|---------------------|-------------|-------------------|
| **390px** | iPhone 14/15/16 | 5-item Bottom Bar + Sheet | Single column stacked cards, swipe horizontal tabs | $\ge 44\text{px} \times 44\text{px}$ |
| **768px** | iPad Mini / Portrait | Drawer Nav + Icon bar | 2-column balanced grid, compact tables | $\ge 44\text{px}$ |
| **1024px**| iPad Pro / Small Laptop | Collapsible Sidebar (mini/expanded) | 3-column dashboard, full data tables | Mouse / Touch hybrid |
| **1440px**| Desktop / iMac | Full 260px Sidebar + Topbar | Dense 4-column metric cockpit + contextual side drawer | Precision pointers |

---

## 6. Progressive Web App (PWA) Standards (M49)
1. **Manifest File**: `manifest.webmanifest` with `id: "/"`, `display: "standalone"`, `theme_color: "#1e1b4b"`, `background_color: "#fdfbf7"`, icons 192x192, 512x512, maskable 512x512.
2. **Service Worker**: Cache-first for Google Fonts, network-first with stale-while-revalidate for assets, offline fallback status badge.
3. **In-App Prompt**: `PWAInstallPrompt` notifying users when installable, detecting standalone mode, and explaining iOS Add-to-Home-Screen instructions.
4. **Offline Resilience (M49)**: Banner indicating connection status (`Online` vs `Offline Modus Belajar`) with auto-reconnect sync.

---

## 7. Accessibility (WCAG 2.2 AA) Checklist
- [x] Text color contrast ratio $\ge 4.5:1$ against surface across light & dark modes.
- [x] Large text contrast $\ge 3:1$.
- [x] All interactive buttons have visible focus rings (`focus-visible:ring-2`).
- [x] Touch target dimensions $\ge 44\text{px} \times 44\text{px}$ on mobile viewports.
- [x] Semantic HTML landmarks (`<header>`, `<aside>`, `<main>`, `<nav>`, `<footer>`).
- [x] Screen-reader accessible labels on icon-only buttons (`aria-label`).
- [x] Modals trap focus and allow `Esc` key dismissal.

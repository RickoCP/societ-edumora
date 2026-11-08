# EDUMORA SECURITY, PRIVACY & DATA GOVERNANCE SPECIFICATION

> **Compliance Framework:** Indonesian Personal Data Protection Law (UU PDP No. 27/2022), OWASP API Security Top 10, WCAG 2.2 AA

---

## 1. Sensitive Data Classification

| Classification Tier | Data Types | Access Controls | Retention / Erasure |
|---|---|---|---|
| **Tier 1: Highly Sensitive / Protected** | Minor's biometric data, counseling notes (BK), medical conditions (UKS), child safeguarding incidents | Strictly scoped to certified counselor or medical officer; zero public export; encrypted fields | Retention limited to enrolled duration + statutory archival; explicit consent required |
| **Tier 2: Confidential Financial & Identity** | NIK, parent bank accounts, salary slips, student wallet PIN, transaction ledgers | Role-scoped to finance/HR officers; masked in UI (e.g., `320101******0001`); immutable audit logs | 10 years financial compliance |
| **Tier 3: Internal Academic** | Grades, report cards, attendance logs, lesson plans, class rosters | Assigned homeroom teachers, subject teachers, and verified parents of linked children | Academic lifecycle + permanent alumni ledger |
| **Tier 4: Approved Public Information** | Published school website pages, approved extracurricular gallery, general announcements | Publicly readable through certified static/SSR cache | Managed via CMS lifecycle (Draft -> Review -> Published) |

---

## 2. Child Protection & Privacy by Design
1. **Parental Consent:** Processing of data for students under statutory majority age requires verified guardian linkage.
2. **AI Safeguards:** Student personal data (PII) is masked/redacted before passing to server-side AI evaluation pipelines.
3. **Audit Immutability:** Any read access to counseling cases or write access to financial ledgers generates an immutable audit record.

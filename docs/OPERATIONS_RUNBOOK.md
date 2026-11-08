# EDUMORA OPERATIONS & INCIDENT RUNBOOK

> **Standard Operating Procedures for Local Development, Staging, and Production Deployments**

---

## 1. Environment Configurations

| Environment Variable | Description | Default / Example |
|---|---|---|
| `PORT` | HTTP Server Port | `3000` |
| `NODE_ENV` | Runtime environment | `development` |
| `DATABASE_URL` | PostgreSQL connection string | `postgres://edumora:secret@localhost:5432/edumora_db` |
| `JWT_SECRET` | Session signature secret | Min 32 chars alphanumeric |
| `APP_URL` | Hosted application URL | Auto-injected in AI Studio / Cloud Run |

---

## 2. Backup & Disaster Recovery Procedures
1. **Periodic Snapshot:** Database backups executed every 6 hours with 30-day encrypted retention.
2. **Point-In-Time Recovery (PITR):** Recovery target objective (RTO) < 15 minutes; Recovery point objective (RPO) < 5 minutes.
3. **Tenant Export:** Dedicated administrative tool to export a tenant's entire database into compliant encrypted ZIP archive prior to offboarding.

---

## 3. Incident Severity Levels & Runbook Response

### Level 1: Tenant Isolation Breach
- **Action:** Immediately revoke active sessions for affected tenants; isolate tenant network routes; trigger forensic audit of `audit_logs` table.

### Level 2: Financial Webhook or Payment Failure
- **Action:** Inspect dead-letter queue; verify signature against payment provider; re-drive idempotent transactions via admin console.

### Level 3: Attendance Morning Peak Latency
- **Action:** Enable client-side local caching and offline attendance sync queue; queue background parent notification broadcasts.

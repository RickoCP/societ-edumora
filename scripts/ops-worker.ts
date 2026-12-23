import 'dotenv/config';
import { Pool } from 'pg';
import { db } from '../src/server/db.ts';
import { readRelational, writeRelational, hasRelational, enterControlScope } from '../src/server/storage/relational.ts';
import { assertDedicatedCell } from '../src/server/storage/dedicated-cell.ts';
import { emailConfigured, unseal } from '../src/server/identity.ts';
import { applyProviderStatus, providerStatus } from '../src/server/saas.ts';
import { deliverNotification, notificationConfig } from '../src/server/notifications.ts';
import { finalizeExpiredExams } from '../src/server/cbt.ts';
import { canteenPaymentConfigured, reconcileCanteen, createCanteenCheckout } from '../src/server/canteen-payments.ts';
import { workMovePayments } from '../src/server/move-payments.ts';
import { refreshNextTraffic } from '../src/server/move-intelligence.ts';
import { purgeExpiredMedia } from '../src/server/media.ts';
import { ensurePlatformSettings } from '../src/server/platform-control.ts';

const url = process.env.DATABASE_URL;
if (!url || process.env.EDUMORA_STORAGE_MODE !== 'relational') throw Error('Relational storage required for ops worker');
const pool = new Pool({ connectionString: url, max: 2, connectionTimeoutMillis: 5000 });
let stopping = false;
process.on('SIGTERM', () => { stopping = true; });
process.on('SIGINT', () => { stopping = true; });

function loadIntoDb(snapshot: Record<string, any[]>) {
  for (const [k, v] of Object.entries(snapshot)) {
    if (Array.isArray((db as any)[k])) (db as any)[k] = structuredClone(v);
  }
}

function captureDb(): Record<string, any[]> {
  return Object.fromEntries(Object.entries(db).filter(([, v]) => Array.isArray(v))) as Record<string, any[]>;
}

async function withGlobalLock<T>(fn: (before: Record<string, any[]>) => Promise<{ result: T; write?: boolean }>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query("SET LOCAL lock_timeout='15s'");
    await client.query('SELECT pg_advisory_xact_lock(82733001)');
    await enterControlScope(client);
    await assertDedicatedCell(client);
    if (!await hasRelational(client)) throw Error('Initialize application schema first');
    const before = await readRelational(client);
    loadIntoDb(before);
    const { result, write = true } = await fn(before);
    if (write) {
      await writeRelational(client, before, captureDb());
      await client.query('COMMIT');
    } else {
      await client.query('ROLLBACK');
    }
    return result;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

async function tick() {
  const now = Date.now();
  let tickError: string | undefined;

  // Phase A (short DB lock): pure-DB housekeeping + claim due external jobs
  const claimed = await withGlobalLock(async () => {
    finalizeExpiredExams(now);
    db.moveDeviceEvents = db.moveDeviceEvents.filter(e => e.at > now - 7 * 86400000);
    db.moveOfflineReceipts = db.moveOfflineReceipts.filter(e => Date.parse(e.createdAt) > now - 7 * 86400000);
    db.moveTrafficEstimates = db.moveTrafficEstimates.filter(e => e.updatedAt > now - 10 * 60000 && db.shuttleTrips.some(t => t.id === e.tripId && t.status === 'ACTIVE'));
    for (const sub of db.subscriptions) {
      if (['ACTIVE', 'TRIAL'].includes(sub.status) && Date.parse(sub.periodEnd) <= now) sub.status = 'PAST_DUE';
    }
    db.persistedSessions = db.persistedSessions.filter(s => s.expiresAt > now);
    db.identityChallenges = db.identityChallenges.filter(c => c.expiresAt > now && !c.usedAt);

    const emailJob = emailConfigured()
      ? db.emailJobs.find(j => j.status === 'QUEUED' && j.nextAttemptAt <= now) || null
      : null;
    const emailPayload = emailJob ? (() => { try { return JSON.parse(unseal(emailJob.encryptedPayload)); } catch { return null; } })() : null;

    const notification = db.broadcastOutbox.find(b => b.deliveryMode === 'GATEWAY' && b.status === 'QUEUED' && (b.nextAttemptAt || 0) <= now && notificationConfig(b.channel)) || null;

    const invoice = process.env.MIDTRANS_SERVER_KEY
      ? db.saasInvoices
          .filter(i => i.status === 'PENDING' || (i.status === 'PAID' && now - Date.parse(i.paidAt || i.createdAt) < 7 * 86400000))
          .filter(i => !i.lastReconciledAt || now - Date.parse(i.lastReconciledAt) > 300000)
          .sort((a, b) => (a.lastReconciledAt || '').localeCompare(b.lastReconciledAt || ''))[0] || null
      : null;

    const canteenOrder = canteenPaymentConfigured()
      ? db.canteenPayments
          .filter(o => o.status === 'PENDING' || (o.status === 'PAID' && now - Date.parse(o.paidAt || o.createdAt) < 7 * 86400000))
          .filter(o => !o.checkedAt || now - Date.parse(o.checkedAt) > 60000)
          .sort((a, b) => (a.checkedAt || '').localeCompare(b.checkedAt || ''))[0] || null
      : null;

    return {
      result: {
        emailJob: emailJob ? { id: emailJob.id, recipient: emailJob.recipient, template: emailJob.template, payload: emailPayload } : null,
        notification: notification ? structuredClone(notification) : null,
        invoice: invoice ? structuredClone(invoice) : null,
        canteenOrder: canteenOrder ? structuredClone(canteenOrder) : null,
      },
      write: true,
    };
  });

  // Phase B (UNLOCKED — zero DB lock held during slow external HTTP calls!)
  let emailSent: boolean | null = null;
  if (claimed.emailJob) {
    try {
      if (!claimed.emailJob.payload) throw Error('Unseal failed');
      const r = await fetch(process.env.EDUMORA_EMAIL_WEBHOOK_URL!, {
        method: 'POST',
        redirect: 'error',
        headers: {
          Authorization: 'Bearer ' + process.env.EDUMORA_EMAIL_WEBHOOK_SECRET,
          'Content-Type': 'application/json',
          'Idempotency-Key': claimed.emailJob.id,
        },
        body: JSON.stringify({ recipient: claimed.emailJob.recipient, template: claimed.emailJob.template, ...claimed.emailJob.payload }),
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) throw Error('Email provider rejected');
      emailSent = true;
    } catch {
      emailSent = false;
    }
  }

  let notificationResult: typeof claimed.notification = null;
  if (claimed.notification) {
    notificationResult = structuredClone(claimed.notification);
    try {
      await deliverNotification(notificationResult, now);
    } catch {
      tickError = 'Notification delivery failed';
    }
  }

  let invoiceProviderData: Record<string, string> | null = null;
  let invoiceChecked = false;
  if (claimed.invoice) {
    invoiceChecked = true;
    try {
      invoiceProviderData = await providerStatus(claimed.invoice);
    } catch {
      invoiceProviderData = null;
    }
  }

  let canteenMutated: typeof claimed.canteenOrder = null;
  if (claimed.canteenOrder) {
    canteenMutated = structuredClone(claimed.canteenOrder);
    try {
      if (canteenMutated.checkoutState === 'CREATING') await createCanteenCheckout(canteenMutated);
      else await reconcileCanteen(canteenMutated);
    } catch {
      // checkedAt updated in commit phase
    }
    canteenMutated.checkedAt = new Date(now).toISOString();
  }

  // Phase C (short DB lock): commit completed results, run remaining worker hooks, & record heartbeat
  await withGlobalLock(async () => {
    if (claimed.emailJob && emailSent !== null) {
      const liveJob = db.emailJobs.find(j => j.id === claimed.emailJob!.id);
      if (liveJob && liveJob.status === 'QUEUED') {
        if (emailSent) {
          liveJob.status = 'SENT';
          liveJob.encryptedPayload = '';
        } else {
          liveJob.attempts++;
          liveJob.status = liveJob.attempts >= 5 ? 'FAILED' : 'QUEUED';
          liveJob.nextAttemptAt = now + Math.min(3600000, 60000 * 2 ** liveJob.attempts);
        }
      }
    }

    if (notificationResult) {
      const liveNotif = db.broadcastOutbox.find(b => b.id === notificationResult!.id);
      if (liveNotif && liveNotif.status === 'QUEUED') {
        Object.assign(liveNotif, {
          status: notificationResult.status,
          attempts: notificationResult.attempts,
          nextAttemptAt: notificationResult.nextAttemptAt,
        });
      }
    }

    if (claimed.invoice && invoiceChecked) {
      const liveInv = db.saasInvoices.find(i => i.id === claimed.invoice!.id);
      if (liveInv) {
        if (invoiceProviderData) applyProviderStatus(liveInv, invoiceProviderData);
        else liveInv.lastReconciledAt = new Date(now).toISOString();
      }
    }

    if (canteenMutated) {
      const liveOrder = db.canteenPayments.find(o => o.id === canteenMutated!.id);
      if (liveOrder && (liveOrder.status === 'PENDING' || liveOrder.status === 'PAID')) {
        Object.assign(liveOrder, {
          status: canteenMutated.status,
          checkoutState: canteenMutated.checkoutState,
          paymentUrl: canteenMutated.paymentUrl,
          providerStatus: canteenMutated.providerStatus,
          paidAt: canteenMutated.paidAt,
          checkedAt: canteenMutated.checkedAt,
        });
      }
    }

    try { await workMovePayments(now); } catch { tickError = tickError || 'Move payments worker error'; }
    try { await refreshNextTraffic(now); } catch { console.warn('Move traffic provider unavailable'); }
    if (process.env.EDUMORA_MEDIA_PURGE === 'true') {
      try { await purgeExpiredMedia(now); } catch { console.error('Media retention attempt failed'); tickError = tickError || 'Media purge error'; }
    }

    const settings = ensurePlatformSettings();
    settings.workerLastTickAt = new Date().toISOString();
    settings.workerLastStatus = tickError ? 'WARNING' : 'OK';
    settings.workerLastError = tickError;
    settings.updatedAt = settings.workerLastTickAt;

    return { result: undefined, write: true };
  });
}

try {
  do {
    try {
      await tick();
    } catch (e) {
      console.error('Operations tick failed:', e instanceof Error ? e.name : 'unknown');
      try {
        await withGlobalLock(async () => {
          const settings = ensurePlatformSettings();
          settings.workerLastTickAt = new Date().toISOString();
          settings.workerLastStatus = 'ERROR';
          settings.workerLastError = e instanceof Error ? e.name : 'unknown';
          settings.updatedAt = settings.workerLastTickAt;
          return { result: undefined, write: true };
        });
      } catch {
        // ignore heartbeat write error if DB is down
      }
      if (process.argv.includes('--once')) throw e;
    }
    if (process.argv.includes('--once') || stopping) break;
    await new Promise(r => setTimeout(r, 15000));
  } while (!stopping);
} finally {
  await pool.end();
}

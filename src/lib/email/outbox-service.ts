import { randomUUID } from 'node:crypto';
import {
  assertDurablePersistenceReady,
  isPostgresConfigured,
  withPgTransaction,
  type PgQueryable,
} from './pg-pool';
import { sendTransactionalEmail } from './email-service';
import type { EmailTemplateId } from './email-types';
import { maskEmail } from './email-validators';
import { BoundedExpiryStore } from '../util/bounded-expiry-store';

export type OutboxStatus =
  | 'PENDING'
  | 'PROCESSING'
  | 'RETRY_PENDING'
  | 'DELIVERED'
  | 'FAILED_FINAL';

export interface OutboxRecord {
  id: string;
  eventType: string;
  templateId: EmailTemplateId;
  recipientMasked: string;
  recipientTarget: string;
  payload: Record<string, string | number | boolean | undefined>;
  idempotencyKey: string;
  status: OutboxStatus;
  attempts: number;
  maxAttempts: number;
  nextRetryAt: number | null;
  claimedBy: string | null;
  claimedAt: number | null;
  providerMessageId: string | null;
  lastErrorCode: string | null;
  createdAt: number;
  updatedAt: number;
}

const MAX_IN_MEMORY_OUTBOX_RECORDS = 10_000;
const TERMINAL_RECORD_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const memoryOutbox = new BoundedExpiryStore<OutboxRecord>({
  maxEntries: MAX_IN_MEMORY_OUTBOX_RECORDS,
});
const DEFAULT_LEASE_MS = 60 * 1000;

export async function enqueueOutboxNotification(
  params: {
    eventType: string;
    templateId: EmailTemplateId;
    to: string;
    idempotencyKey: string;
    data: Record<string, string | number | boolean | undefined>;
    maxAttempts?: number;
    nowMs?: number;
  },
  txClient?: PgQueryable
): Promise<{ id: string; deduplicated: boolean }> {
  assertDurablePersistenceReady();
  const now = params.nowMs ?? Date.now();
  const id = randomUUID();
  const masked = maskEmail(params.to);
  const maxAttempts = params.maxAttempts ?? 5;

  if (isPostgresConfigured()) {
    const run = async (client: PgQueryable) => {
      const res = await client.query<{ id: string }>(
        `INSERT INTO notification_outbox
          (id, event_type, template_id, recipient_masked, recipient_target, payload_json, idempotency_key, status, attempts, max_attempts, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'PENDING', 0, $8, $9, $9)
         ON CONFLICT (idempotency_key) DO NOTHING
         RETURNING id`,
        [
          id,
          params.eventType,
          params.templateId,
          masked,
          params.to.trim(),
          JSON.stringify(params.data),
          params.idempotencyKey,
          maxAttempts,
          new Date(now).toISOString(),
        ]
      );
      if (res.rows[0]) {
        return { id: res.rows[0].id, deduplicated: false };
      }
      return { id, deduplicated: true };
    };

    if (txClient) return run(txClient);
    return withPgTransaction(run);
  }

  for (const row of memoryOutbox.values()) {
    if (row.idempotencyKey === params.idempotencyKey) {
      return { id: row.id, deduplicated: true };
    }
  }

  memoryOutbox.set(id, {
    id,
    eventType: params.eventType,
    templateId: params.templateId,
    recipientMasked: masked,
    recipientTarget: params.to.trim(),
    payload: params.data,
    idempotencyKey: params.idempotencyKey,
    status: 'PENDING',
    attempts: 0,
    maxAttempts,
    nextRetryAt: null,
    claimedBy: null,
    claimedAt: null,
    providerMessageId: null,
    lastErrorCode: null,
    createdAt: now,
    updatedAt: now,
  });
  return { id, deduplicated: false };
}

export async function processNotificationOutboxBatch(params?: {
  workerId?: string;
  limit?: number;
  leaseMs?: number;
  nowMs?: number;
}): Promise<{
  claimed: number;
  delivered: number;
  retryScheduled: number;
  failedFinal: number;
}> {
  assertDurablePersistenceReady();
  const workerId = params?.workerId || `worker-${process.pid}`;
  const limit = params?.limit ?? 10;
  const leaseMs = params?.leaseMs ?? DEFAULT_LEASE_MS;
  const now = params?.nowMs ?? Date.now();
  const nowIso = new Date(now).toISOString();
  const staleBeforeIso = new Date(now - leaseMs).toISOString();

  let claimedRows: OutboxRecord[] = [];

  if (isPostgresConfigured()) {
    claimedRows = await withPgTransaction(async (client) => {
      const sel = await client.query<{
        id: string;
        event_type: string;
        template_id: string;
        recipient_masked: string;
        recipient_target: string;
        payload_json: string;
        idempotency_key: string;
        status: OutboxStatus;
        attempts: number;
        max_attempts: number;
        next_retry_at: string | null;
        claimed_by: string | null;
        claimed_at: string | null;
        provider_message_id: string | null;
        last_error_code: string | null;
        created_at: string;
        updated_at: string;
      }>(
        `SELECT * FROM notification_outbox
         WHERE (status IN ('PENDING', 'RETRY_PENDING') AND (next_retry_at IS NULL OR next_retry_at <= $1))
            OR (status = 'PROCESSING' AND claimed_at < $2)
         ORDER BY created_at ASC
         LIMIT $3
         FOR UPDATE SKIP LOCKED`,
        [nowIso, staleBeforeIso, limit]
      );

      const results: OutboxRecord[] = [];
      for (const row of sel.rows) {
        await client.query(
          `UPDATE notification_outbox
           SET status = 'PROCESSING', claimed_by = $1, claimed_at = $2, updated_at = $2
           WHERE id = $3`,
          [workerId, nowIso, row.id]
        );
        results.push({
          id: row.id,
          eventType: row.event_type,
          templateId: row.template_id as EmailTemplateId,
          recipientMasked: row.recipient_masked,
          recipientTarget: row.recipient_target,
          payload: JSON.parse(row.payload_json) as Record<string, string | number | boolean | undefined>,
          idempotencyKey: row.idempotency_key,
          status: 'PROCESSING',
          attempts: row.attempts,
          maxAttempts: row.max_attempts,
          nextRetryAt: row.next_retry_at ? new Date(row.next_retry_at).getTime() : null,
          claimedBy: workerId,
          claimedAt: now,
          providerMessageId: row.provider_message_id,
          lastErrorCode: row.last_error_code,
          createdAt: new Date(row.created_at).getTime(),
          updatedAt: now,
        });
      }
      return results;
    });
  } else {
    for (const row of memoryOutbox.values()) {
      if (claimedRows.length >= limit) break;
      const duePending =
        (row.status === 'PENDING' || row.status === 'RETRY_PENDING') &&
        (row.nextRetryAt === null || row.nextRetryAt <= now);
      const staleProcessing =
        row.status === 'PROCESSING' && row.claimedAt !== null && row.claimedAt < now - leaseMs;
      if (duePending || staleProcessing) {
        row.status = 'PROCESSING';
        row.claimedBy = workerId;
        row.claimedAt = now;
        row.updatedAt = now;
        claimedRows.push(row);
      }
    }
  }

  let delivered = 0;
  let retryScheduled = 0;
  let failedFinal = 0;

  for (const item of claimedRows) {
    const nextAttempt = item.attempts + 1;
    let sendResult: { ok: boolean; status: string; messageId?: string; errorCode?: string };
    try {
      sendResult = await sendTransactionalEmail({
        templateId: item.templateId,
        to: item.recipientTarget,
        idempotencyKey: item.idempotencyKey,
        data: item.payload,
      });
    } catch {
      sendResult = { ok: false, status: 'FAILED', errorCode: 'PROVIDER_EXCEPTION' };
    }

    const doneNow = Date.now();
    const doneIso = new Date(doneNow).toISOString();
    const expectedClaimIso = item.claimedAt ? new Date(item.claimedAt).toISOString() : null;

    if (sendResult.ok) {
      if (isPostgresConfigured()) {
        const updated = await withPgTransaction(async (client) => {
          const res = await client.query(
            `UPDATE notification_outbox
             SET status = 'DELIVERED', attempts = $1, provider_message_id = $2, claimed_by = NULL, claimed_at = NULL, last_error_code = NULL, updated_at = $3
             WHERE id = $4 AND status = 'PROCESSING' AND claimed_by = $5 AND claimed_at = $6`,
            [nextAttempt, sendResult.messageId ?? null, doneIso, item.id, workerId, expectedClaimIso]
          );
          return (res.rowCount ?? 0) === 1;
        });
        if (updated) delivered += 1;
      } else if (item.status === 'PROCESSING' && item.claimedBy === workerId) {
        delivered += 1;
        item.status = 'DELIVERED';
        item.attempts = nextAttempt;
        item.providerMessageId = sendResult.messageId ?? null;
        item.claimedBy = null;
        item.claimedAt = null;
        item.lastErrorCode = null;
        item.updatedAt = doneNow;
        memoryOutbox.set(item.id, item, doneNow + TERMINAL_RECORD_TTL_MS);
      }
    } else if (nextAttempt >= item.maxAttempts) {
      if (isPostgresConfigured()) {
        const updated = await withPgTransaction(async (client) => {
          const res = await client.query(
            `UPDATE notification_outbox
             SET status = 'FAILED_FINAL', attempts = $1, last_error_code = $2, claimed_by = NULL, claimed_at = NULL, updated_at = $3
             WHERE id = $4 AND status = 'PROCESSING' AND claimed_by = $5 AND claimed_at = $6`,
            [nextAttempt, sendResult.errorCode ?? 'DELIVERY_FAILED', doneIso, item.id, workerId, expectedClaimIso]
          );
          return (res.rowCount ?? 0) === 1;
        });
        if (updated) failedFinal += 1;
      } else if (item.status === 'PROCESSING' && item.claimedBy === workerId) {
        failedFinal += 1;
        item.status = 'FAILED_FINAL';
        item.attempts = nextAttempt;
        item.lastErrorCode = sendResult.errorCode ?? 'DELIVERY_FAILED';
        item.claimedBy = null;
        item.claimedAt = null;
        item.updatedAt = doneNow;
        memoryOutbox.set(item.id, item, doneNow + TERMINAL_RECORD_TTL_MS);
      }
    } else {
      const backoffMs = Math.min(300_000, 1000 * Math.pow(2, nextAttempt));
      const nextRetryMs = doneNow + backoffMs;
      if (isPostgresConfigured()) {
        const updated = await withPgTransaction(async (client) => {
          const res = await client.query(
            `UPDATE notification_outbox
             SET status = 'RETRY_PENDING', attempts = $1, next_retry_at = $2, last_error_code = $3, claimed_by = NULL, claimed_at = NULL, updated_at = $4
             WHERE id = $5 AND status = 'PROCESSING' AND claimed_by = $6 AND claimed_at = $7`,
            [nextAttempt, new Date(nextRetryMs).toISOString(), sendResult.errorCode ?? 'RETRYABLE_FAILURE', doneIso, item.id, workerId, expectedClaimIso]
          );
          return (res.rowCount ?? 0) === 1;
        });
        if (updated) retryScheduled += 1;
      } else if (item.status === 'PROCESSING' && item.claimedBy === workerId) {
        retryScheduled += 1;
        item.status = 'RETRY_PENDING';
        item.attempts = nextAttempt;
        item.nextRetryAt = nextRetryMs;
        item.lastErrorCode = sendResult.errorCode ?? 'RETRYABLE_FAILURE';
        item.claimedBy = null;
        item.claimedAt = null;
        item.updatedAt = doneNow;
      }
    }
  }

  return {
    claimed: claimedRows.length,
    delivered,
    retryScheduled,
    failedFinal,
  };
}

export function getInMemoryOutboxSnapshot(): OutboxRecord[] {
  return Array.from(memoryOutbox.values());
}

export function clearOutboxStoreForTest() {
  memoryOutbox.clear();
}

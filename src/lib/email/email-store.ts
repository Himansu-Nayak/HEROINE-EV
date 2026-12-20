import type { EmailAuditRecord, EmailDeliveryStatus, EmailTemplateId } from './email-types';
import { maskEmail } from './email-validators';
import { assertDurablePersistenceReady, isPostgresConfigured, pgQuery, withPgTransaction } from './pg-pool';
import { BoundedExpiryStore } from '../util/bounded-expiry-store';

const MAX_RECORDS = 500;
const records: EmailAuditRecord[] = [];
const idempotencyIndex = new Map<string, EmailAuditRecord>();
const providerMsgIndex = new Map<string, EmailAuditRecord>();
const WEBHOOK_EVENT_TTL_MS = 24 * 60 * 60 * 1000;
const processedWebhookIds = new BoundedExpiryStore<true>({
  maxEntries: MAX_RECORDS * 10,
  defaultTtlMs: WEBHOOK_EVENT_TTL_MS,
});

function mapPgRow(row: Record<string, unknown>): EmailAuditRecord {
  return {
    id: String(row.id),
    requestId: String(row.request_id),
    templateId: String(row.template_id) as EmailTemplateId,
    recipientMasked: String(row.recipient_masked),
    status: String(row.status) as EmailDeliveryStatus,
    providerMessageId: row.provider_message_id ? String(row.provider_message_id) : undefined,
    idempotencyKey: row.idempotency_key ? String(row.idempotency_key) : undefined,
    errorCode: row.error_code ? String(row.error_code) : undefined,
    createdAt: new Date(String(row.created_at)).toISOString(),
    updatedAt: new Date(String(row.updated_at)).toISOString(),
  };
}

export async function recordEmailEvent(params: {
  requestId: string;
  templateId: EmailTemplateId;
  to: string;
  status: EmailDeliveryStatus;
  providerMessageId?: string;
  idempotencyKey?: string;
  errorCode?: string;
}): Promise<EmailAuditRecord> {
  const now = new Date().toISOString();
  const id = `em_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const masked = maskEmail(params.to);
  assertDurablePersistenceReady();

  if (isPostgresConfigured()) {
    const res = await pgQuery(
      `INSERT INTO email_idempotency_records
        (id, request_id, template_id, recipient_masked, status, provider_message_id, idempotency_key, error_code, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       ON CONFLICT (idempotency_key) DO NOTHING
       RETURNING *`,
      [
        id,
        params.requestId,
        params.templateId,
        masked,
        params.status,
        params.providerMessageId ?? null,
        params.idempotencyKey ?? null,
        params.errorCode ?? null,
        now,
        now,
      ]
    );
    if (res.rows[0]) {
      return mapPgRow(res.rows[0]);
    }
    if (params.idempotencyKey) {
      const existing = await findByIdempotencyKey(params.idempotencyKey);
      if (existing) return existing;
    }
  }

  const record: EmailAuditRecord = {
    id,
    requestId: params.requestId,
    templateId: params.templateId,
    recipientMasked: masked,
    status: params.status,
    providerMessageId: params.providerMessageId,
    idempotencyKey: params.idempotencyKey,
    errorCode: params.errorCode,
    createdAt: now,
    updatedAt: now,
  };

  records.unshift(record);
  if (records.length > MAX_RECORDS) {
    const removed = records.pop();
    if (
      removed?.idempotencyKey &&
      idempotencyIndex.get(removed.idempotencyKey)?.id === removed.id
    ) {
      idempotencyIndex.delete(removed.idempotencyKey);
    }
    if (
      removed?.providerMessageId &&
      providerMsgIndex.get(removed.providerMessageId)?.id === removed.id
    ) {
      providerMsgIndex.delete(removed.providerMessageId);
    }
  }
  if (params.idempotencyKey) idempotencyIndex.set(params.idempotencyKey, record);
  if (params.providerMessageId) providerMsgIndex.set(params.providerMessageId, record);
  return record;
}

export async function findByIdempotencyKey(key: string): Promise<EmailAuditRecord | undefined> {
  if (isPostgresConfigured()) {
    const res = await pgQuery('SELECT * FROM email_idempotency_records WHERE idempotency_key = $1', [
      key,
    ]);
    return res.rows[0] ? mapPgRow(res.rows[0]) : undefined;
  }
  return idempotencyIndex.get(key);
}

export async function applyWebhookEvent(params: {
  svixId: string;
  eventType?: string;
  providerMessageId: string;
  status: EmailDeliveryStatus;
}): Promise<{ duplicate: boolean; matched: boolean; record?: EmailAuditRecord }> {
  assertDurablePersistenceReady();
  if (isPostgresConfigured()) {
    return withPgTransaction(async (client) => {
      const now = new Date().toISOString();
      const ins = await client.query(
        `INSERT INTO resend_webhook_events (svix_id, event_type, provider_message_id, processed_at)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (svix_id) DO NOTHING
         RETURNING svix_id`,
        [params.svixId, params.eventType || params.status, params.providerMessageId, now]
      );
      if (ins.rowCount === 0) {
        return { duplicate: true, matched: false };
      }

      const upd = await client.query(
        `UPDATE email_idempotency_records
         SET status = $1, updated_at = $2
         WHERE provider_message_id = $3
         RETURNING *`,
        [params.status, now, params.providerMessageId]
      );
      if (!upd.rows[0]) {
        return { duplicate: false, matched: false };
      }
      return { duplicate: false, matched: true, record: mapPgRow(upd.rows[0]) };
    });
  }

  if (processedWebhookIds.has(params.svixId)) {
    return { duplicate: true, matched: false };
  }
  processedWebhookIds.set(params.svixId, true);

  const existing = providerMsgIndex.get(params.providerMessageId);
  if (!existing) {
    return { duplicate: false, matched: false };
  }
  existing.status = params.status;
  existing.updatedAt = new Date().toISOString();
  return { duplicate: false, matched: true, record: existing };
}

export async function getEmailObservabilitySnapshot() {
  const counts: Record<EmailDeliveryStatus, number> = {
    QUEUED: 0,
    SENT: 0,
    DELIVERED: 0,
    BOUNCED: 0,
    COMPLAINED: 0,
    FAILED: 0,
  };

  if (isPostgresConfigured()) {
    const agg = await pgQuery<{ status: EmailDeliveryStatus; cnt: string }>(
      'SELECT status, COUNT(*)::text AS cnt FROM email_idempotency_records GROUP BY status'
    );
    let total = 0;
    for (const r of agg.rows) {
      const c = Number(r.cnt || 0);
      if (r.status in counts) counts[r.status] = c;
      total += c;
    }
    const recent = await pgQuery(
      'SELECT * FROM email_idempotency_records ORDER BY created_at DESC LIMIT 50'
    );
    return {
      persistenceMode: 'postgresql' as const,
      totalEvents: total,
      counts,
      recentEvents: recent.rows.map(mapPgRow),
    };
  }

  for (const r of records) {
    counts[r.status] += 1;
  }
  return {
    persistenceMode: 'in-memory-fallback' as const,
    totalEvents: records.length,
    counts,
    recentEvents: records.slice(0, 50),
  };
}

export function clearEmailStoreForTest() {
  records.length = 0;
  idempotencyIndex.clear();
  providerMsgIndex.clear();
  processedWebhookIds.clear();
}

import type { EmailAuditRecord, EmailDeliveryStatus, EmailTemplateId } from './email-types';
import { maskEmail } from './email-validators';

const MAX_RECORDS = 500;
const records: EmailAuditRecord[] = [];
const idempotencyIndex = new Map<string, EmailAuditRecord>();
const providerMsgIndex = new Map<string, EmailAuditRecord>();
const processedWebhookIds = new Set<string>();

export function recordEmailEvent(params: {
  requestId: string;
  templateId: EmailTemplateId;
  to: string;
  status: EmailDeliveryStatus;
  providerMessageId?: string;
  idempotencyKey?: string;
  errorCode?: string;
}): EmailAuditRecord {
  const now = new Date().toISOString();
  const record: EmailAuditRecord = {
    id: `em_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    requestId: params.requestId,
    templateId: params.templateId,
    recipientMasked: maskEmail(params.to),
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
    if (removed?.idempotencyKey) idempotencyIndex.delete(removed.idempotencyKey);
    if (removed?.providerMessageId) providerMsgIndex.delete(removed.providerMessageId);
  }
  if (params.idempotencyKey) idempotencyIndex.set(params.idempotencyKey, record);
  if (params.providerMessageId) providerMsgIndex.set(params.providerMessageId, record);
  return record;
}

export function findByIdempotencyKey(key: string): EmailAuditRecord | undefined {
  return idempotencyIndex.get(key);
}

export function applyWebhookEvent(params: {
  svixId: string;
  providerMessageId: string;
  status: EmailDeliveryStatus;
}): { duplicate: boolean; matched: boolean; record?: EmailAuditRecord } {
  if (processedWebhookIds.has(params.svixId)) {
    return { duplicate: true, matched: false };
  }
  processedWebhookIds.add(params.svixId);
  if (processedWebhookIds.size > MAX_RECORDS * 2) {
    const first = processedWebhookIds.values().next().value;
    if (first) processedWebhookIds.delete(first);
  }

  const existing = providerMsgIndex.get(params.providerMessageId);
  if (!existing) {
    return { duplicate: false, matched: false };
  }
  existing.status = params.status;
  existing.updatedAt = new Date().toISOString();
  return { duplicate: false, matched: true, record: existing };
}

export function getEmailObservabilitySnapshot() {
  const counts: Record<EmailDeliveryStatus, number> = {
    QUEUED: 0,
    SENT: 0,
    DELIVERED: 0,
    BOUNCED: 0,
    COMPLAINED: 0,
    FAILED: 0,
  };
  for (const r of records) {
    counts[r.status] += 1;
  }
  return {
    persistenceMode: 'in-memory-process' as const,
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

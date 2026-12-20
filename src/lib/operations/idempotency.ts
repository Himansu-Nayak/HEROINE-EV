import { createHash, randomUUID } from 'node:crypto';
import {
  assertDurablePersistenceReady,
  isPostgresConfigured,
  pgQuery,
  withPgTransaction,
} from '../email/pg-pool';
import { BoundedExpiryStore } from '../util/bounded-expiry-store';

export type IdempotencyStatus = 'PROCESSING' | 'COMPLETED' | 'FAILED_RETRYABLE';

export interface IdempotencyRecord {
  id: string;
  callerScope: string;
  operationType: string;
  idempotencyKey: string;
  requestFingerprint: string;
  status: IdempotencyStatus;
  responseStatus: number | null;
  responseBody: Record<string, unknown> | null;
  referenceId: string | null;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
}

export type IdempotencyAcquireResult =
  | { outcome: 'ACQUIRED'; recordId: string }
  | {
      outcome: 'REPLAY';
      responseStatus: number;
      responseBody: Record<string, unknown>;
      referenceId: string | null;
    }
  | { outcome: 'CONFLICT_MISMATCH'; error: string }
  | { outcome: 'IN_PROGRESS'; error: string };

const MAX_MEMORY_IDEMPOTENCY_RECORDS = 10_000;
const memoryIdempotency = new BoundedExpiryStore<IdempotencyRecord>({
  maxEntries: MAX_MEMORY_IDEMPOTENCY_RECORDS,
});
const DEFAULT_TTL_MS = 24 * 60 * 60 * 1000;
const DEFAULT_LEASE_MS = 30 * 1000;

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(canonicalize);
  }
  if (value && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      const v = (value as Record<string, unknown>)[key];
      if (v !== undefined) sorted[key] = canonicalize(v);
    }
    return sorted;
  }
  return value;
}

export function computeRequestFingerprint(payload: unknown): string {
  return createHash('sha256')
    .update(JSON.stringify(canonicalize(payload)))
    .digest('hex');
}

function makeMemoryKey(callerScope: string, operationType: string, idempotencyKey: string): string {
  return `${callerScope.toLowerCase()}::${operationType.toUpperCase()}::${idempotencyKey}`;
}

export async function acquireIdempotencyLock(params: {
  callerScope: string;
  operationType: string;
  idempotencyKey: string;
  requestPayload: unknown;
  ttlMs?: number;
  lockLeaseMs?: number;
  nowMs?: number;
}): Promise<IdempotencyAcquireResult> {
  assertDurablePersistenceReady();
  const now = params.nowMs ?? Date.now();
  const ttlMs = params.ttlMs ?? DEFAULT_TTL_MS;
  const leaseMs = params.lockLeaseMs ?? DEFAULT_LEASE_MS;
  const fingerprint = computeRequestFingerprint(params.requestPayload);
  const scope = params.callerScope.trim().toLowerCase();
  const op = params.operationType.trim().toUpperCase();
  const key = params.idempotencyKey.trim();

  if (isPostgresConfigured()) {
    const newId = randomUUID();
    const nowIso = new Date(now).toISOString();
    const expiresIso = new Date(now + ttlMs).toISOString();

    return withPgTransaction(async (client) => {
      const ins = await client.query<{ id: string }>(
        `INSERT INTO api_idempotency_records
          (id, caller_scope, operation_type, idempotency_key, request_fingerprint, status, created_at, updated_at, expires_at)
         VALUES ($1, $2, $3, $4, $5, 'PROCESSING', $6, $6, $7)
         ON CONFLICT (caller_scope, operation_type, idempotency_key) DO NOTHING
         RETURNING id`,
        [newId, scope, op, key, fingerprint, nowIso, expiresIso]
      );
      if (ins.rows[0]) {
        return { outcome: 'ACQUIRED', recordId: ins.rows[0].id };
      }

      const existingRes = await client.query<{
        id: string;
        request_fingerprint: string;
        status: IdempotencyStatus;
        response_status: number | null;
        response_body_json: string | null;
        reference_id: string | null;
        updated_at: string;
        expires_at: string;
      }>(
        `SELECT id, request_fingerprint, status, response_status, response_body_json, reference_id, updated_at, expires_at
         FROM api_idempotency_records
         WHERE caller_scope = $1 AND operation_type = $2 AND idempotency_key = $3
         FOR UPDATE`,
        [scope, op, key]
      );

      const row = existingRes.rows[0];
      if (!row) {
        return { outcome: 'IN_PROGRESS', error: 'Idempotency record locked or unavailable' };
      }

      const isExpired = now > new Date(row.expires_at).getTime();
      if (isExpired) {
        await client.query(
          `UPDATE api_idempotency_records
           SET request_fingerprint = $1, status = 'PROCESSING', response_status = NULL, response_body_json = NULL, reference_id = NULL, updated_at = $2, expires_at = $3
           WHERE id = $4`,
          [fingerprint, nowIso, expiresIso, row.id]
        );
        return { outcome: 'ACQUIRED', recordId: row.id };
      }

      if (row.request_fingerprint !== fingerprint) {
        return {
          outcome: 'CONFLICT_MISMATCH',
          error: 'Idempotency-Key reused with a different request payload.',
        };
      }

      if (row.status === 'COMPLETED' && row.response_body_json) {
        return {
          outcome: 'REPLAY',
          responseStatus: row.response_status ?? 200,
          responseBody: JSON.parse(row.response_body_json) as Record<string, unknown>,
          referenceId: row.reference_id,
        };
      }

      const leaseExpired = now - new Date(row.updated_at).getTime() >= leaseMs;
      if (row.status === 'FAILED_RETRYABLE' || (row.status === 'PROCESSING' && leaseExpired)) {
        await client.query(
          `UPDATE api_idempotency_records SET status = 'PROCESSING', updated_at = $1 WHERE id = $2`,
          [nowIso, row.id]
        );
        return { outcome: 'ACQUIRED', recordId: row.id };
      }

      return {
        outcome: 'IN_PROGRESS',
        error: 'A request with this Idempotency-Key is currently being processed.',
      };
    });
  }

  const memKey = makeMemoryKey(scope, op, key);
  const existing = memoryIdempotency.get(memKey);
  if (!existing || now > existing.expiresAt) {
    const id = randomUUID();
    memoryIdempotency.set(memKey, {
      id,
      callerScope: scope,
      operationType: op,
      idempotencyKey: key,
      requestFingerprint: fingerprint,
      status: 'PROCESSING',
      responseStatus: null,
      responseBody: null,
      referenceId: null,
      createdAt: now,
      updatedAt: now,
      expiresAt: now + ttlMs,
    });
    return { outcome: 'ACQUIRED', recordId: id };
  }

  if (existing.requestFingerprint !== fingerprint) {
    return {
      outcome: 'CONFLICT_MISMATCH',
      error: 'Idempotency-Key reused with a different request payload.',
    };
  }

  if (existing.status === 'COMPLETED' && existing.responseBody) {
    return {
      outcome: 'REPLAY',
      responseStatus: existing.responseStatus ?? 200,
      responseBody: existing.responseBody,
      referenceId: existing.referenceId,
    };
  }

  if (existing.status === 'FAILED_RETRYABLE' || now - existing.updatedAt >= leaseMs) {
    existing.status = 'PROCESSING';
    existing.updatedAt = now;
    return { outcome: 'ACQUIRED', recordId: existing.id };
  }

  return {
    outcome: 'IN_PROGRESS',
    error: 'A request with this Idempotency-Key is currently being processed.',
  };
}

export async function completeIdempotencyRecord(params: {
  recordId: string;
  responseStatus: number;
  responseBody: Record<string, unknown>;
  referenceId?: string;
  nowMs?: number;
}): Promise<void> {
  const now = params.nowMs ?? Date.now();
  if (isPostgresConfigured()) {
    await pgQuery(
      `UPDATE api_idempotency_records
       SET status = 'COMPLETED', response_status = $1, response_body_json = $2, reference_id = $3, updated_at = $4
       WHERE id = $5`,
      [
        params.responseStatus,
        JSON.stringify(params.responseBody),
        params.referenceId ?? null,
        new Date(now).toISOString(),
        params.recordId,
      ]
    );
    return;
  }

  for (const rec of memoryIdempotency.values()) {
    if (rec.id === params.recordId) {
      rec.status = 'COMPLETED';
      rec.responseStatus = params.responseStatus;
      rec.responseBody = params.responseBody;
      rec.referenceId = params.referenceId ?? null;
      rec.updatedAt = now;
      break;
    }
  }
}

export async function failIdempotencyRecord(params: {
  recordId: string;
  nowMs?: number;
}): Promise<void> {
  const now = params.nowMs ?? Date.now();
  if (isPostgresConfigured()) {
    await pgQuery(
      `UPDATE api_idempotency_records SET status = 'FAILED_RETRYABLE', updated_at = $1 WHERE id = $2`,
      [new Date(now).toISOString(), params.recordId]
    );
    return;
  }

  for (const rec of memoryIdempotency.values()) {
    if (rec.id === params.recordId) {
      rec.status = 'FAILED_RETRYABLE';
      rec.updatedAt = now;
      break;
    }
  }
}

export function clearIdempotencyStoreForTest() {
  memoryIdempotency.clear();
}

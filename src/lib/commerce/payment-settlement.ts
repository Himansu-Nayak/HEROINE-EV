import { createHash, randomUUID } from 'node:crypto';
import {
  assertDurablePersistenceReady,
  isPostgresConfigured,
  withPgTransaction,
} from '../email/pg-pool';
import { BoundedExpiryStore } from '../util/bounded-expiry-store';
import type { ReconciliationDiscrepancyType } from './reconciliation';
import {
  canTransitionOrderStatus,
  canTransitionPaymentStatus,
  type OrderStatus,
  type PaymentStatus,
} from './state-machine';

export type PaymentWebhookProvider = 'razorpay' | 'cashfree';
export type PaymentWebhookKind = 'CAPTURED' | 'FAILED' | 'UNKNOWN';

export interface NormalizedPaymentWebhookEvent {
  provider: PaymentWebhookProvider;
  eventId: string;
  eventType: string;
  kind: PaymentWebhookKind;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  amountInr: number | null;
  currency: string | null;
  failureReason: string | null;
}

export interface SettlementPaymentState {
  id: string;
  paymentRef: string;
  provider: string;
  providerOrderId: string | null;
  providerPaymentId: string | null;
  amountInr: number;
  currency: string;
  status: PaymentStatus;
  version: number;
}

export interface SettlementOrderState {
  id: string;
  orderRef: string;
  status: OrderStatus;
  currency: string;
  totalPayableInr: number | null;
  version: number;
}

export type SettlementDecision =
  | {
      action: 'SETTLE_CAPTURE';
      bindProviderPaymentId: string;
    }
  | {
      action: 'MARK_FAILED';
      bindProviderPaymentId: string;
      nextOrderStatus: OrderStatus;
    }
  | { action: 'ALREADY_SETTLED' }
  | { action: 'ALREADY_FAILED' }
  | { action: 'IGNORE_LATE_FAILURE' }
  | {
      action: 'DISCREPANCY';
      discrepancyType: ReconciliationDiscrepancyType;
      summary: string;
    };

export type PaymentSettlementOutcome =
  | 'SETTLED'
  | 'ALREADY_SETTLED'
  | 'PAYMENT_FAILED'
  | 'ALREADY_FAILED'
  | 'IGNORE_LATE_FAILURE'
  | 'IGNORED'
  | 'DUPLICATE'
  | 'REJECTED'
  | 'DISCREPANCY';

export interface PaymentSettlementResult {
  outcome: PaymentSettlementOutcome;
  provider: string;
  eventId: string;
  kind: PaymentWebhookKind;
  paymentId?: string;
  paymentRef?: string;
  orderId?: string;
  orderRef?: string;
  discrepancyType?: ReconciliationDiscrepancyType;
  summary?: string;
  reason?: string;
  requiresManualReview?: boolean;
}

interface RawRecord {
  [key: string]: unknown;
}

function asRecord(value: unknown): RawRecord | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as RawRecord)
    : null;
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const text = String(value).trim();
  return text.length > 0 ? text : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

/**
 * Parses a provider webhook payload into a strict internal representation.
 * Returns null when the raw body is not valid JSON.
 */
export function normalizePaymentWebhookEvent(
  provider: PaymentWebhookProvider,
  rawBody: string,
  fallbackEventId: string
): NormalizedPaymentWebhookEvent | null {
  let parsed: RawRecord;
  try {
    const decoded = JSON.parse(rawBody) as unknown;
    const record = asRecord(decoded);
    if (!record) return null;
    parsed = record;
  } catch {
    return null;
  }

  if (provider === 'razorpay') {
    const eventType = asNonEmptyString(parsed.event) || 'unknown';
    const payload = asRecord(parsed.payload);
    const paymentWrapper = asRecord(payload?.payment);
    const entity = asRecord(paymentWrapper?.entity);
    const kind: PaymentWebhookKind =
      eventType === 'payment.captured' || eventType === 'order.paid'
        ? 'CAPTURED'
        : eventType === 'payment.failed'
          ? 'FAILED'
          : 'UNKNOWN';
    const amountRaw = asNumber(entity?.amount);
    // Razorpay reports amounts in the smallest currency unit (paise).
    const amountInr = amountRaw === null ? null : amountRaw / 100;
    return {
      provider,
      eventId: asNonEmptyString(fallbackEventId) || asNonEmptyString(parsed.id) || '',
      eventType,
      kind,
      providerOrderId: asNonEmptyString(entity?.order_id),
      providerPaymentId: asNonEmptyString(entity?.id),
      amountInr,
      currency: asNonEmptyString(entity?.currency)?.toUpperCase() || null,
      failureReason:
        asNonEmptyString(entity?.error_description) ||
        asNonEmptyString(entity?.error_reason) ||
        null,
    };
  }

  const eventType = asNonEmptyString(parsed.type) || asNonEmptyString(parsed.event) || 'unknown';
  const data = asRecord(parsed.data);
  const order = asRecord(data?.order);
  const payment = asRecord(data?.payment);
  const normalizedType = eventType.toUpperCase();
  const kind: PaymentWebhookKind =
    normalizedType.includes('PAYMENT_SUCCESS') || normalizedType.includes('PAYMENT_CAPTURED')
      ? 'CAPTURED'
      : normalizedType.includes('PAYMENT_FAILED') || normalizedType.includes('PAYMENT_DECLINED')
        ? 'FAILED'
        : 'UNKNOWN';
  const amountRaw = asNumber(payment?.payment_amount) ?? asNumber(order?.order_amount);
  return {
    provider,
    eventId: asNonEmptyString(fallbackEventId) || asNonEmptyString(parsed.id) || '',
    eventType,
    kind,
    providerOrderId: asNonEmptyString(order?.order_id) || asNonEmptyString(data?.order_id),
    providerPaymentId:
      asNonEmptyString(payment?.cf_payment_id) || asNonEmptyString(payment?.payment_id),
    amountInr: amountRaw,
    currency:
      (asNonEmptyString(payment?.payment_currency) ||
        asNonEmptyString(order?.order_currency))?.toUpperCase() || null,
    failureReason:
      asNonEmptyString(payment?.payment_message) || asNonEmptyString(data?.message) || null,
  };
}

export function validateNormalizedPaymentEvent(
  event: NormalizedPaymentWebhookEvent
): string[] {
  const errors: string[] = [];
  if (!event.eventId || event.eventId.length > 128) {
    errors.push('eventId is required and must be at most 128 characters');
  }
  if (!event.eventType || event.eventType.length > 80) {
    errors.push('eventType is required and must be at most 80 characters');
  }
  if (event.kind === 'UNKNOWN') return errors;
  if (!event.providerOrderId || event.providerOrderId.length > 128) {
    errors.push('providerOrderId is required and must be at most 128 characters');
  }
  if (!event.providerPaymentId || event.providerPaymentId.length > 128) {
    errors.push('providerPaymentId is required and must be at most 128 characters');
  }
  if (
    event.amountInr === null ||
    !Number.isFinite(event.amountInr) ||
    !Number.isInteger(event.amountInr) ||
    event.amountInr <= 0
  ) {
    errors.push('amountInr must be a positive whole INR amount');
  }
  if (event.currency !== 'INR') {
    errors.push('currency must be INR');
  }
  return errors;
}

function discrepancy(
  discrepancyType: ReconciliationDiscrepancyType,
  summary: string
): SettlementDecision {
  return { action: 'DISCREPANCY', discrepancyType, summary };
}

/**
 * Pure settlement decision function. It never mutates state and enforces:
 * - provider/payment/order identity mapping
 * - exact amount and currency matching
 * - legal state-machine transitions
 * - idempotent duplicates and out-of-order/late provider events
 */
export function decidePaymentSettlement(
  event: NormalizedPaymentWebhookEvent,
  payment: SettlementPaymentState,
  order: SettlementOrderState
): SettlementDecision {
  if (payment.provider !== event.provider) {
    return discrepancy(
      'PAYMENT_MAPPING_MISMATCH',
      `Webhook provider ${event.provider} does not match payment provider ${payment.provider}.`
    );
  }
  if (
    event.providerOrderId &&
    payment.providerOrderId &&
    payment.providerOrderId !== event.providerOrderId
  ) {
    return discrepancy(
      'PAYMENT_MAPPING_MISMATCH',
      `Provider order ${event.providerOrderId} does not match stored provider order ${payment.providerOrderId}.`
    );
  }
  if (
    event.providerPaymentId &&
    payment.providerPaymentId &&
    payment.providerPaymentId !== event.providerPaymentId
  ) {
    return discrepancy(
      'PAYMENT_MAPPING_MISMATCH',
      `Provider payment ${event.providerPaymentId} does not match stored provider payment ${payment.providerPaymentId}.`
    );
  }
  if (
    event.currency !== 'INR' ||
    payment.currency.toUpperCase() !== 'INR' ||
    order.currency.toUpperCase() !== 'INR'
  ) {
    return discrepancy(
      'CURRENCY_MISMATCH',
      `Currency mismatch: event=${event.currency ?? 'missing'}, payment=${payment.currency}, order=${order.currency}.`
    );
  }
  if (order.totalPayableInr === null || !Number.isInteger(order.totalPayableInr)) {
    return discrepancy(
      'AMOUNT_MISMATCH',
      `Order ${order.orderRef} has no confirmed payable amount; online settlement is blocked.`
    );
  }
  if (
    event.amountInr === null ||
    event.amountInr !== payment.amountInr ||
    event.amountInr !== order.totalPayableInr
  ) {
    return discrepancy(
      'AMOUNT_MISMATCH',
      `Amount mismatch for order ${order.orderRef}: event=${event.amountInr ?? 'missing'}, payment=${payment.amountInr}, order=${order.totalPayableInr}.`
    );
  }

  if (event.kind === 'UNKNOWN') {
    return discrepancy('NONE', 'Unknown event kind cannot settle a payment.');
  }

  if (event.kind === 'CAPTURED') {
    if (payment.status === 'SUCCESS' && order.status === 'CONFIRMED') {
      return { action: 'ALREADY_SETTLED' };
    }
    if (
      payment.status === 'FAILED' ||
      payment.status === 'CANCELLED' ||
      payment.status === 'EXPIRED'
    ) {
      return discrepancy(
        'DELAYED_PAYMENT',
        `Late capture received after payment reached terminal status ${payment.status} on order ${order.orderRef}.`
      );
    }
    if (order.status === 'CONFIRMED') {
      return discrepancy(
        'DUPLICATE_PAYMENT',
        `Capture received for order ${order.orderRef} that is already confirmed by another payment.`
      );
    }
    if (
      order.status === 'CANCELLED' ||
      order.status === 'EXPIRED' ||
      order.status === 'REFUND_PENDING' ||
      order.status === 'PARTIALLY_REFUNDED' ||
      order.status === 'REFUNDED'
    ) {
      return discrepancy(
        'DELAYED_PAYMENT',
        `Capture received for order ${order.orderRef} after order reached terminal status ${order.status}.`
      );
    }
    if (
      !canTransitionPaymentStatus(payment.status, 'SUCCESS') ||
      !canTransitionOrderStatus(order.status, 'CONFIRMED')
    ) {
      return discrepancy(
        'DELAYED_PAYMENT',
        `Capture rejected: illegal state transition payment ${payment.status} -> SUCCESS / order ${order.status} -> CONFIRMED.`
      );
    }
    return {
      action: 'SETTLE_CAPTURE',
      bindProviderPaymentId: event.providerPaymentId || '',
    };
  }

  // FAILED event
  if (payment.status === 'SUCCESS' || order.status === 'CONFIRMED') {
    return { action: 'IGNORE_LATE_FAILURE' };
  }
  if (
    payment.status === 'FAILED' ||
    payment.status === 'CANCELLED' ||
    payment.status === 'EXPIRED' ||
    payment.status === 'REFUND_PENDING' ||
    payment.status === 'PARTIALLY_REFUNDED' ||
    payment.status === 'REFUNDED'
  ) {
    return { action: 'ALREADY_FAILED' };
  }
  if (!canTransitionPaymentStatus(payment.status, 'FAILED')) {
    return { action: 'ALREADY_FAILED' };
  }
  const nextOrderStatus: OrderStatus =
    order.status === 'PAYMENT_INITIATED' && canTransitionOrderStatus(order.status, 'HOLD_PENDING')
      ? 'HOLD_PENDING'
      : order.status;
  return {
    action: 'MARK_FAILED',
    bindProviderPaymentId: event.providerPaymentId || '',
    nextOrderStatus,
  };
}

function payloadHashFor(rawBody: string | undefined, event: NormalizedPaymentWebhookEvent): string {
  return createHash('sha256')
    .update(rawBody ?? JSON.stringify(event))
    .digest('hex');
}

interface MemoryPayment extends SettlementPaymentState {
  orderId: string;
}

const MEMORY_EVENT_TTL_MS = 24 * 60 * 60 * 1000;
const memoryWebhookEvents = new BoundedExpiryStore<true>({
  maxEntries: 10_000,
  defaultTtlMs: MEMORY_EVENT_TTL_MS,
});
const memoryOrders = new BoundedExpiryStore<SettlementOrderState>({ maxEntries: 5000 });
const memoryPayments = new BoundedExpiryStore<MemoryPayment>({ maxEntries: 5000 });
const memoryReconciliations: Array<{
  id: string;
  orderId: string;
  paymentId: string | null;
  discrepancyType: ReconciliationDiscrepancyType;
  resolutionStatus: string;
  summary: string;
  createdAt: number;
}> = [];
const MAX_MEMORY_RECONCILIATIONS = 1000;

export function seedMemoryPaymentForTest(params: {
  order: SettlementOrderState;
  payment: Omit<SettlementPaymentState, 'version'> & { version?: number };
}): void {
  memoryOrders.set(params.order.id, { ...params.order });
  memoryPayments.set(params.payment.id, {
    ...params.payment,
    version: params.payment.version ?? 0,
    orderId: params.order.id,
  });
}

export function getMemoryCommerceSnapshotForTest() {
  return {
    orders: memoryOrders.values().map((o) => ({ ...o })),
    payments: memoryPayments.values().map((p) => ({ ...p })),
    reconciliations: memoryReconciliations.map((r) => ({ ...r })),
    webhookEventCount: memoryWebhookEvents.size,
  };
}

export function clearPaymentSettlementMemoryForTest(): void {
  memoryWebhookEvents.clear();
  memoryOrders.clear();
  memoryPayments.clear();
  memoryReconciliations.length = 0;
}

function pushMemoryReconciliation(params: {
  orderId: string;
  paymentId: string | null;
  discrepancyType: ReconciliationDiscrepancyType;
  summary: string;
  nowMs: number;
}) {
  memoryReconciliations.push({
    id: randomUUID(),
    orderId: params.orderId,
    paymentId: params.paymentId,
    discrepancyType: params.discrepancyType,
    resolutionStatus: 'OPEN',
    summary: params.summary.slice(0, 500),
    createdAt: params.nowMs,
  });
  if (memoryReconciliations.length > MAX_MEMORY_RECONCILIATIONS) {
    memoryReconciliations.splice(0, memoryReconciliations.length - MAX_MEMORY_RECONCILIATIONS);
  }
}

function truncateSummary(summary: string): string {
  return summary.length > 500 ? `${summary.slice(0, 497)}...` : summary;
}

/**
 * Atomically settles a verified payment webhook event.
 *
 * PostgreSQL path (production): runs event idempotency insert, payment/order
 * locking, validation, state transition, audit history, reconciliation and
 * event status update in a single transaction. Any failure rolls back.
 *
 * In-memory path: only allowed when production PostgreSQL requirement is not
 * triggered (development/test) or when a mock PG executor is configured.
 */
export async function settleVerifiedPaymentEvent(
  event: NormalizedPaymentWebhookEvent,
  options: { rawBody?: string; nowMs?: number } = {}
): Promise<PaymentSettlementResult> {
  assertDurablePersistenceReady();
  const nowMs = options.nowMs ?? Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const payloadHash = payloadHashFor(options.rawBody, event);
  const base = {
    provider: event.provider,
    eventId: event.eventId,
    kind: event.kind,
  };

  if (isPostgresConfigured()) {
    return withPgTransaction(async (client) => {
      const ins = await client.query<{ id: string }>(
        `INSERT INTO payment_webhook_events
          (id, provider, event_id, event_type, signature_verified, raw_payload_hash, processing_status, received_at, processed_at)
         VALUES ($1, $2, $3, $4, TRUE, $5, 'RECEIVED', $6, NULL)
         ON CONFLICT (provider, event_id) DO NOTHING
         RETURNING id`,
        [randomUUID(), event.provider, event.eventId, event.eventType, payloadHash, nowIso]
      );
      if ((ins.rowCount ?? 0) === 0) {
        return { ...base, outcome: 'DUPLICATE' };
      }

      const markEvent = async (status: string) => {
        await client.query(
          `UPDATE payment_webhook_events
           SET processing_status = $1, processed_at = $2
           WHERE provider = $3 AND event_id = $4`,
          [status, nowIso, event.provider, event.eventId]
        );
      };

      if (event.kind === 'UNKNOWN') {
        await markEvent('IGNORED');
        return { ...base, outcome: 'IGNORED' };
      }

      const payRes = await client.query<{
        payment_id: string;
        payment_ref: string;
        provider: string;
        provider_order_id: string | null;
        provider_payment_id: string | null;
        amount_inr: string | number;
        payment_currency: string;
        payment_status: PaymentStatus;
        payment_version: string | number;
        order_id: string;
        order_ref: string;
        order_status: OrderStatus;
        order_currency: string;
        total_payable_inr: string | number | null;
        order_version: string | number;
      }>(
        `SELECT p.id AS payment_id, p.payment_ref, p.provider, p.provider_order_id, p.provider_payment_id,
                p.amount_inr, p.currency AS payment_currency, p.status AS payment_status, p.version AS payment_version,
                o.id AS order_id, o.order_ref, o.status AS order_status, o.currency AS order_currency,
                o.total_payable_inr, o.version AS order_version
         FROM payments p
         JOIN vehicle_orders o ON o.id = p.order_id
         WHERE p.provider = $1 AND p.provider_order_id = $2
         ORDER BY p.created_at ASC
         LIMIT 2
         FOR UPDATE OF p, o`,
        [event.provider, event.providerOrderId]
      );

      if (payRes.rows.length === 0) {
        await markEvent('REJECTED_UNKNOWN_PAYMENT');
        return {
          ...base,
          outcome: 'REJECTED',
          reason: 'No matching payment/order mapping for provider order id',
        };
      }

      const row = payRes.rows[0];
      const payment: SettlementPaymentState = {
        id: row.payment_id,
        paymentRef: row.payment_ref,
        provider: row.provider,
        providerOrderId: row.provider_order_id,
        providerPaymentId: row.provider_payment_id,
        amountInr: Number(row.amount_inr),
        currency: row.payment_currency,
        status: row.payment_status,
        version: Number(row.payment_version),
      };
      const order: SettlementOrderState = {
        id: row.order_id,
        orderRef: row.order_ref,
        status: row.order_status,
        currency: row.order_currency,
        totalPayableInr:
          row.total_payable_inr === null ? null : Number(row.total_payable_inr),
        version: Number(row.order_version),
      };

      if (payRes.rows.length > 1) {
        const summary = truncateSummary(
          `Multiple payment rows match provider order ${event.providerOrderId}; manual payment mapping review required.`
        );
        await client.query(
          `INSERT INTO payment_reconciliation_records
            (id, order_id, payment_id, discrepancy_type, resolution_status, summary, created_at)
           VALUES ($1, $2, $3, 'DUPLICATE_PAYMENT', 'OPEN', $4, $5)`,
          [randomUUID(), order.id, payment.id, summary, nowIso]
        );
        await markEvent('REQUIRES_REVIEW');
        return {
          ...base,
          outcome: 'DISCREPANCY',
          paymentId: payment.id,
          paymentRef: payment.paymentRef,
          orderId: order.id,
          orderRef: order.orderRef,
          discrepancyType: 'DUPLICATE_PAYMENT',
          summary,
          requiresManualReview: true,
        };
      }

      const decision = decidePaymentSettlement(event, payment, order);
      const orderContext = {
        paymentId: payment.id,
        paymentRef: payment.paymentRef,
        orderId: order.id,
        orderRef: order.orderRef,
      };

      if (decision.action === 'ALREADY_SETTLED') {
        await markEvent('DUPLICATE_SETTLED');
        return { ...base, ...orderContext, outcome: 'ALREADY_SETTLED' };
      }
      if (decision.action === 'ALREADY_FAILED') {
        await markEvent('DUPLICATE_FAILED');
        return { ...base, ...orderContext, outcome: 'ALREADY_FAILED' };
      }
      if (decision.action === 'IGNORE_LATE_FAILURE') {
        await markEvent('IGNORED_LATE_FAILURE');
        return { ...base, ...orderContext, outcome: 'IGNORE_LATE_FAILURE' };
      }
      if (decision.action === 'DISCREPANCY') {
        const summary = truncateSummary(decision.summary);
        await client.query(
          `INSERT INTO payment_reconciliation_records
            (id, order_id, payment_id, discrepancy_type, resolution_status, summary, created_at)
           VALUES ($1, $2, $3, $4, 'OPEN', $5, $6)`,
          [
            randomUUID(),
            order.id,
            payment.id,
            decision.discrepancyType,
            summary,
            nowIso,
          ]
        );
        await markEvent('REQUIRES_REVIEW');
        return {
          ...base,
          ...orderContext,
          outcome: 'DISCREPANCY',
          discrepancyType: decision.discrepancyType,
          summary,
          requiresManualReview: true,
        };
      }

      if (decision.action === 'SETTLE_CAPTURE') {
        const payUpd = await client.query<{ version: string | number }>(
          `UPDATE payments
           SET status = 'SUCCESS',
               provider_payment_id = COALESCE(provider_payment_id, $1),
               version = version + 1,
               updated_at = $2
           WHERE id = $3 AND version = $4
           RETURNING version`,
          [decision.bindProviderPaymentId, nowIso, payment.id, payment.version]
        );
        if ((payUpd.rowCount ?? 0) !== 1) {
          throw new Error(`Concurrent payment update detected for payment ${payment.id}`);
        }
        const ordUpd = await client.query<{ version: string | number }>(
          `UPDATE vehicle_orders
           SET status = 'CONFIRMED', version = version + 1, updated_at = $1
           WHERE id = $2 AND version = $3
           RETURNING version`,
          [nowIso, order.id, order.version]
        );
        if ((ordUpd.rowCount ?? 0) !== 1) {
          throw new Error(`Concurrent order update detected for order ${order.id}`);
        }
        await client.query(
          `INSERT INTO order_status_history
            (id, order_id, from_status, to_status, actor_user_id, reason, created_at)
           VALUES ($1, $2, $3, 'CONFIRMED', NULL, $4, $5)`,
          [
            randomUUID(),
            order.id,
            order.status,
            `Verified ${event.provider} payment webhook ${event.eventId}`.slice(0, 300),
            nowIso,
          ]
        );
        await markEvent('SETTLED');
        return {
          ...base,
          ...orderContext,
          outcome: 'SETTLED',
          summary: `Payment captured and order ${order.orderRef} confirmed.`,
        };
      }

      // MARK_FAILED
      const payUpd = await client.query<{ version: string | number }>(
        `UPDATE payments
         SET status = 'FAILED',
             provider_payment_id = COALESCE(provider_payment_id, $1),
             version = version + 1,
             updated_at = $2
         WHERE id = $3 AND version = $4
         RETURNING version`,
        [decision.bindProviderPaymentId, nowIso, payment.id, payment.version]
      );
      if ((payUpd.rowCount ?? 0) !== 1) {
        throw new Error(`Concurrent payment update detected for payment ${payment.id}`);
      }
      if (decision.nextOrderStatus !== order.status) {
        const ordUpd = await client.query<{ version: string | number }>(
          `UPDATE vehicle_orders
           SET status = $1, version = version + 1, updated_at = $2
           WHERE id = $3 AND version = $4
           RETURNING version`,
          [decision.nextOrderStatus, nowIso, order.id, order.version]
        );
        if ((ordUpd.rowCount ?? 0) !== 1) {
          throw new Error(`Concurrent order update detected for order ${order.id}`);
        }
        await client.query(
          `INSERT INTO order_status_history
            (id, order_id, from_status, to_status, actor_user_id, reason, created_at)
           VALUES ($1, $2, $3, $4, NULL, $5, $6)`,
          [
            randomUUID(),
            order.id,
            order.status,
            decision.nextOrderStatus,
            `Verified ${event.provider} payment failure webhook ${event.eventId}`.slice(0, 300),
            nowIso,
          ]
        );
      }
      await markEvent('PAYMENT_FAILED');
      return {
        ...base,
        ...orderContext,
        outcome: 'PAYMENT_FAILED',
        summary: event.failureReason || 'Payment reported as failed by gateway.',
      };
    });
  }

  // In-memory fallback (development/test only; production requires PostgreSQL).
  const eventKey = `${event.provider}::${event.eventId}`;
  if (memoryWebhookEvents.has(eventKey)) {
    return { ...base, outcome: 'DUPLICATE' };
  }
  memoryWebhookEvents.set(eventKey, true, nowMs + MEMORY_EVENT_TTL_MS);

  if (event.kind === 'UNKNOWN') {
    return { ...base, outcome: 'IGNORED' };
  }

  const payment = memoryPayments.values().find(
    (p) => p.provider === event.provider && p.providerOrderId === event.providerOrderId
  );
  if (!payment) {
    return {
      ...base,
      outcome: 'REJECTED',
      reason: 'No matching payment/order mapping for provider order id',
    };
  }
  const order = memoryOrders.get(payment.orderId);
  if (!order) {
    return {
      ...base,
      outcome: 'REJECTED',
      reason: 'Payment references a missing order',
    };
  }

  const decision = decidePaymentSettlement(event, payment, order);
  const context = {
    paymentId: payment.id,
    paymentRef: payment.paymentRef,
    orderId: order.id,
    orderRef: order.orderRef,
  };

  if (decision.action === 'ALREADY_SETTLED') {
    return { ...base, ...context, outcome: 'ALREADY_SETTLED' };
  }
  if (decision.action === 'ALREADY_FAILED') {
    return { ...base, ...context, outcome: 'ALREADY_FAILED' };
  }
  if (decision.action === 'IGNORE_LATE_FAILURE') {
    return { ...base, ...context, outcome: 'IGNORE_LATE_FAILURE' };
  }
  if (decision.action === 'DISCREPANCY') {
    const summary = truncateSummary(decision.summary);
    pushMemoryReconciliation({
      orderId: order.id,
      paymentId: payment.id,
      discrepancyType: decision.discrepancyType,
      summary,
      nowMs,
    });
    return {
      ...base,
      ...context,
      outcome: 'DISCREPANCY',
      discrepancyType: decision.discrepancyType,
      summary,
      requiresManualReview: true,
    };
  }

  if (decision.action === 'SETTLE_CAPTURE') {
    payment.status = 'SUCCESS';
    payment.providerPaymentId = payment.providerPaymentId ?? decision.bindProviderPaymentId;
    payment.version += 1;
    memoryPayments.set(payment.id, payment);
    order.status = 'CONFIRMED';
    order.version += 1;
    memoryOrders.set(order.id, order);
    return {
      ...base,
      ...context,
      outcome: 'SETTLED',
      summary: `Payment captured and order ${order.orderRef} confirmed.`,
    };
  }

  payment.status = 'FAILED';
  payment.providerPaymentId = payment.providerPaymentId ?? decision.bindProviderPaymentId;
  payment.version += 1;
  memoryPayments.set(payment.id, payment);
  if (decision.nextOrderStatus !== order.status) {
    order.status = decision.nextOrderStatus;
    order.version += 1;
    memoryOrders.set(order.id, order);
  }
  return {
    ...base,
    ...context,
    outcome: 'PAYMENT_FAILED',
    summary: event.failureReason || 'Payment reported as failed by gateway.',
  };
}

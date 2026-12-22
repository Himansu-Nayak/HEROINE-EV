import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { assertDisposablePostgres } from './helpers/disposable-postgres-guard.mjs';

// Run identity must be verified before temporary compilation, cleanup SQL, or DB tests.
await assertDisposablePostgres();

const outDir = fs.mkdtempSync(path.join(process.cwd(), '.tmp-p26-pg-'));
execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  [
    'tsc',
    'src/lib/email/email-types.ts',
    'src/lib/email/email-errors.ts',
    'src/lib/email/email-config.ts',
    'src/lib/email/email-validators/index.ts',
    'src/lib/email/pg-pool.ts',
    'src/lib/email/email-store.ts',
    'src/lib/email/resend-client.ts',
    'src/lib/email/email-templates/layout.ts',
    'src/lib/email/email-templates/index.ts',
    'src/lib/email/email-service.ts',
    'src/lib/email/otp-service.ts',
    'src/lib/email/outbox-service.ts',
    'src/lib/operations/idempotency.ts',
    'src/lib/operations/service-routing.ts',
    'src/lib/operations/durable-workflows.ts',
    'src/lib/commerce/state-machine.ts',
    'src/lib/commerce/reconciliation.ts',
    'src/lib/commerce/payment-settlement.ts',
    '--rootDir',
    'src',
    '--outDir',
    outDir,
    '--module',
    'commonjs',
    '--target',
    'es2022',
    '--moduleResolution',
    'node',
    '--esModuleInterop',
    '--skipLibCheck',
  ],
  { stdio: 'pipe', shell: true }
);

const require = createRequire(import.meta.url);
const pgPool = require(path.join(outDir, 'lib/email/pg-pool.js'));
const otpService = require(path.join(outDir, 'lib/email/otp-service.js'));
const idempotency = require(path.join(outDir, 'lib/operations/idempotency.js'));
const workflows = require(path.join(outDir, 'lib/operations/durable-workflows.js'));
const outbox = require(path.join(outDir, 'lib/email/outbox-service.js'));
const resendClient = require(path.join(outDir, 'lib/email/resend-client.js'));
const settlement = require(path.join(outDir, 'lib/commerce/payment-settlement.js'));

process.env.OTP_HASH_SECRET =
  process.env.OTP_HASH_SECRET || 'phase26_local_test_secret_min_32_characters_long';
process.env.RESEND_API_KEY = 're_test_mock_key';
process.env.RESEND_FROM_EMAIL = 'Heroine-EV <noreply@heroineev.com>';

resendClient.setMockResendTransport({
  send: async () => ({ id: 're_pg17_mock', error: null }),
});

async function cleanupPgTestData() {
  await pgPool.pgQuery('DELETE FROM payment_reconciliation_records');
  await pgPool.pgQuery('DELETE FROM order_status_history');
  await pgPool.pgQuery('DELETE FROM payment_webhook_events');
  await pgPool.pgQuery('DELETE FROM payments');
  await pgPool.pgQuery('DELETE FROM vehicle_orders');
  await pgPool.pgQuery('DELETE FROM otp_verification_grants');
  await pgPool.pgQuery('DELETE FROM api_idempotency_records');
  await pgPool.pgQuery('DELETE FROM api_reservation_holds');
  await pgPool.pgQuery('DELETE FROM api_test_ride_bookings');
  await pgPool.pgQuery('DELETE FROM api_service_tickets');
  await pgPool.pgQuery('DELETE FROM workflow_audit_history');
  await pgPool.pgQuery('DELETE FROM notification_outbox');
  await pgPool.pgQuery('DELETE FROM email_idempotency_records');
}

async function seedPgPaymentOrder({
  orderRef,
  paymentRef,
  providerOrderId,
  provider = 'razorpay',
  status = 'INITIATED',
  orderStatus = 'PAYMENT_INITIATED',
  amountInr = 139900,
  currency = 'INR',
  totalPayableInr = 139900,
} = {}) {
  const orderId = randomUUID();
  const paymentId = randomUUID();
  const now = new Date().toISOString();
  await pgPool.pgQuery(
    `INSERT INTO vehicle_orders
      (id, order_ref, config_ref, status, currency, pricing_complete, quotation_required,
       subtotal_inr, tax_inr, total_payable_inr, version, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, TRUE, FALSE, $6, 0, $7, 0, $8, $8)`,
    [orderId, orderRef, `CFG-${orderRef}`, orderStatus, currency, amountInr, totalPayableInr, now]
  );
  await pgPool.pgQuery(
    `INSERT INTO payments
      (id, payment_ref, order_id, provider, provider_order_id, provider_payment_id,
       amount_inr, currency, status, version, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, NULL, $6, $7, $8, 0, $9, $9)`,
    [paymentId, paymentRef, orderId, provider, providerOrderId, amountInr, currency, status, now]
  );
  return { orderId, paymentId };
}

after(async () => {
  await cleanupPgTestData().catch(() => undefined);
  await pgPool.closePgPool().catch(() => undefined);
  fs.rmSync(outDir, { recursive: true, force: true });
});

test('Real PostgreSQL 17: OTP grant single-use, restart replay block, concurrent reservations, idempotency, and outbox SKIP LOCKED', async () => {
  await cleanupPgTestData();
  assert.equal(pgPool.isPostgresConfigured(), true);

  // 1. Durable OTP grant + concurrent consumption + restart simulation
  const token = await otpService.issueDurableOtpVerificationToken({
    email: 'pgtest@odisha-ev.in',
    purpose: 'RESERVATION',
    ttlMs: 120_000,
  });

  // Simulate restart of in-memory maps before consumption
  otpService.clearOtpStoreForTest();

  const [g1, g2] = await Promise.all([
    otpService.consumeOtpVerificationToken({
      token,
      email: 'pgtest@odisha-ev.in',
      purpose: 'RESERVATION',
      operation: 'RESERVATION_SUBMIT',
    }),
    otpService.consumeOtpVerificationToken({
      token,
      email: 'pgtest@odisha-ev.in',
      purpose: 'RESERVATION',
      operation: 'RESERVATION_SUBMIT',
    }),
  ]);
  assert.equal([g1.valid, g2.valid].filter(Boolean).length, 1);

  // Replay after restart still blocked by PostgreSQL
  otpService.clearOtpStoreForTest();
  const replayGrant = await otpService.consumeOtpVerificationToken({
    token,
    email: 'pgtest@odisha-ev.in',
    purpose: 'RESERVATION',
    operation: 'RESERVATION_SUBMIT',
  });
  assert.equal(replayGrant.valid, false);

  // 2. Concurrent reservation holds for same customer + config -> PostgreSQL unique constraint allows exactly 1
  const [r1, r2] = await Promise.all([
    workflows.createDurableReservationHold({
      email: 'pgtest@odisha-ev.in',
      fullName: 'PG Tester',
      city: 'Cuttack',
      vehicleSlug: 'pulse-s',
      variantId: 'pulse-s-std',
      colorwaySlug: 'architectural-onyx',
      configRef: 'CFG-PG-1',
      verifiedBasePriceInr: 134999,
      quotationRequired: false,
    }),
    workflows.createDurableReservationHold({
      email: 'pgtest@odisha-ev.in',
      fullName: 'PG Tester',
      city: 'Cuttack',
      vehicleSlug: 'pulse-s',
      variantId: 'pulse-s-std',
      colorwaySlug: 'architectural-onyx',
      configRef: 'CFG-PG-1',
      verifiedBasePriceInr: 134999,
      quotationRequired: false,
    }),
  ]);
  assert.equal([r1.ok, r2.ok].filter(Boolean).length, 1);

  const resCount = await pgPool.pgQuery('SELECT COUNT(*)::int AS cnt FROM api_reservation_holds');
  assert.equal(resCount.rows[0].cnt, 1);
  const auditCount = await pgPool.pgQuery('SELECT COUNT(*)::int AS cnt FROM workflow_audit_history');
  assert.equal(auditCount.rows[0].cnt, 1);
  const outboxCount = await pgPool.pgQuery('SELECT COUNT(*)::int AS cnt FROM notification_outbox');
  assert.equal(outboxCount.rows[0].cnt, 1);

  // 3. Concurrent outbox worker batch claim (FOR UPDATE SKIP LOCKED) -> only 1 worker claims & delivers
  const [w1, w2] = await Promise.all([
    outbox.processNotificationOutboxBatch({ workerId: 'pg-worker-1', limit: 5 }),
    outbox.processNotificationOutboxBatch({ workerId: 'pg-worker-2', limit: 5 }),
  ]);
  assert.equal(w1.delivered + w2.delivered, 1);

  // 4. Durable idempotency across simulated restart
  const lock = await idempotency.acquireIdempotencyLock({
    callerScope: 'pgtest@odisha-ev.in',
    operationType: 'RESERVATION',
    idempotencyKey: 'pg-idem-1',
    requestPayload: { modelId: 'pulse-s' },
  });
  assert.equal(lock.outcome, 'ACQUIRED');
  await idempotency.completeIdempotencyRecord({
    recordId: lock.recordId,
    responseStatus: 200,
    responseBody: { ok: true, reservationId: 'RES-PG-OK' },
    referenceId: 'RES-PG-OK',
  });
  idempotency.clearIdempotencyStoreForTest();
  const replayIdem = await idempotency.acquireIdempotencyLock({
    callerScope: 'pgtest@odisha-ev.in',
    operationType: 'RESERVATION',
    idempotencyKey: 'pg-idem-1',
    requestPayload: { modelId: 'pulse-s' },
  });
  assert.equal(replayIdem.outcome, 'REPLAY');
  assert.equal(replayIdem.referenceId, 'RES-PG-OK');
});

test('Real PostgreSQL 17: payment webhook settlement is atomic, idempotent, concurrency-safe, and reconciles mismatches', async () => {
  await cleanupPgTestData();

  const baseEvent = {
    provider: 'razorpay',
    eventId: 'evt-pg-capture-1',
    eventType: 'payment.captured',
    kind: 'CAPTURED',
    providerOrderId: 'order_pg_rzp_1',
    providerPaymentId: 'pay_pg_rzp_1',
    amountInr: 139900,
    currency: 'INR',
    failureReason: null,
  };

  // 1. Two different verified capture events race for the same payment/order:
  // exactly one settles, the other observes the committed state and is idempotent.
  const first = await seedPgPaymentOrder({
    orderRef: 'ORD-PG-CAPTURE-1',
    paymentRef: 'PAY-PG-CAPTURE-1',
    providerOrderId: 'order_pg_rzp_1',
  });
  const [s1, s2] = await Promise.all([
    settlement.settleVerifiedPaymentEvent(baseEvent),
    settlement.settleVerifiedPaymentEvent({
      ...baseEvent,
      eventId: 'evt-pg-capture-2',
      providerPaymentId: 'pay_pg_rzp_1',
    }),
  ]);
  assert.equal([s1.outcome, s2.outcome].filter((o) => o === 'SETTLED').length, 1);
  assert.equal(
    [s1.outcome, s2.outcome].filter((o) => o === 'ALREADY_SETTLED').length,
    1
  );

  const orderRow = await pgPool.pgQuery(
    'SELECT status, version FROM vehicle_orders WHERE id = $1',
    [first.orderId]
  );
  assert.equal(orderRow.rows[0].status, 'CONFIRMED');
  assert.equal(Number(orderRow.rows[0].version), 1);
  const paymentRow = await pgPool.pgQuery(
    'SELECT status, provider_payment_id, version FROM payments WHERE id = $1',
    [first.paymentId]
  );
  assert.equal(paymentRow.rows[0].status, 'SUCCESS');
  assert.equal(paymentRow.rows[0].provider_payment_id, 'pay_pg_rzp_1');
  assert.equal(Number(paymentRow.rows[0].version), 1);
  const history = await pgPool.pgQuery(
    'SELECT from_status, to_status FROM order_status_history WHERE order_id = $1',
    [first.orderId]
  );
  assert.deepEqual(history.rows, [{ from_status: 'PAYMENT_INITIATED', to_status: 'CONFIRMED' }]);

  // Same provider event id replayed -> duplicate, no second state transition.
  const duplicate = await settlement.settleVerifiedPaymentEvent(baseEvent);
  assert.equal(duplicate.outcome, 'DUPLICATE');
  const eventCount = await pgPool.pgQuery(
    'SELECT COUNT(*)::int AS cnt FROM payment_webhook_events WHERE provider = $1',
    ['razorpay']
  );
  assert.equal(eventCount.rows[0].cnt, 2);

  // 2. Amount mismatch writes a reconciliation record and never confirms the order.
  const mismatch = await seedPgPaymentOrder({
    orderRef: 'ORD-PG-MISMATCH-1',
    paymentRef: 'PAY-PG-MISMATCH-1',
    providerOrderId: 'order_pg_rzp_mismatch',
  });
  const mismatchResult = await settlement.settleVerifiedPaymentEvent({
    ...baseEvent,
    eventId: 'evt-pg-mismatch-1',
    providerOrderId: 'order_pg_rzp_mismatch',
    amountInr: 100000,
  });
  assert.equal(mismatchResult.outcome, 'DISCREPANCY');
  assert.equal(mismatchResult.discrepancyType, 'AMOUNT_MISMATCH');
  const mismatchOrder = await pgPool.pgQuery(
    'SELECT status FROM vehicle_orders WHERE id = $1',
    [mismatch.orderId]
  );
  assert.equal(mismatchOrder.rows[0].status, 'PAYMENT_INITIATED');
  const recon = await pgPool.pgQuery(
    `SELECT discrepancy_type, resolution_status FROM payment_reconciliation_records
     WHERE order_id = $1`,
    [mismatch.orderId]
  );
  assert.deepEqual(recon.rows, [
    { discrepancy_type: 'AMOUNT_MISMATCH', resolution_status: 'OPEN' },
  ]);
  const mismatchEvent = await pgPool.pgQuery(
    `SELECT processing_status FROM payment_webhook_events
     WHERE provider = 'razorpay' AND event_id = 'evt-pg-mismatch-1'`
  );
  assert.equal(mismatchEvent.rows[0].processing_status, 'REQUIRES_REVIEW');

  // 3. Unknown provider order is rejected and recorded without touching payments.
  const unknownResult = await settlement.settleVerifiedPaymentEvent({
    ...baseEvent,
    eventId: 'evt-pg-unknown-1',
    providerOrderId: 'order_pg_does_not_exist',
  });
  assert.equal(unknownResult.outcome, 'REJECTED');
  const unknownEvent = await pgPool.pgQuery(
    `SELECT processing_status FROM payment_webhook_events
     WHERE provider = 'razorpay' AND event_id = 'evt-pg-unknown-1'`
  );
  assert.equal(unknownEvent.rows[0].processing_status, 'REJECTED_UNKNOWN_PAYMENT');

  // 4. Failure followed by a late capture is rejected; late failure after success is ignored.
  const late = await seedPgPaymentOrder({
    orderRef: 'ORD-PG-LATE-1',
    paymentRef: 'PAY-PG-LATE-1',
    providerOrderId: 'order_pg_rzp_late',
  });
  const failureResult = await settlement.settleVerifiedPaymentEvent({
    ...baseEvent,
    eventId: 'evt-pg-failed-1',
    eventType: 'payment.failed',
    kind: 'FAILED',
    providerOrderId: 'order_pg_rzp_late',
    providerPaymentId: 'pay_pg_rzp_late',
    failureReason: 'Insufficient funds',
  });
  assert.equal(failureResult.outcome, 'PAYMENT_FAILED');
  const failedOrder = await pgPool.pgQuery(
    'SELECT status FROM vehicle_orders WHERE id = $1',
    [late.orderId]
  );
  assert.equal(failedOrder.rows[0].status, 'HOLD_PENDING');

  const lateCapture = await settlement.settleVerifiedPaymentEvent({
    ...baseEvent,
    eventId: 'evt-pg-late-capture-1',
    providerOrderId: 'order_pg_rzp_late',
    providerPaymentId: 'pay_pg_rzp_late',
  });
  assert.equal(lateCapture.outcome, 'DISCREPANCY');
  assert.equal(lateCapture.discrepancyType, 'DELAYED_PAYMENT');
  const stillFailed = await pgPool.pgQuery(
    'SELECT status FROM payments WHERE id = $1',
    [late.paymentId]
  );
  assert.equal(stillFailed.rows[0].status, 'FAILED');
});

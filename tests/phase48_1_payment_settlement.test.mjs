import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { NextRequest } from 'next/server.js';
import {
  compileTypeScript,
  installCompiledAliasResolver,
} from './helpers/compile-ts.mjs';

const outDir = fs.mkdtempSync(path.join(process.cwd(), '.tmp-p48-1-payments-'));
const restoreAliasResolver = installCompiledAliasResolver(outDir);
const originalFetch = globalThis.fetch;

compileTypeScript(
  [
    'src/app/api/commerce/webhooks/payment/route.ts',
    'src/lib/commerce/payment-settlement.ts',
  ],
  outDir
);

const require = createRequire(import.meta.url);
const settlement = require(path.join(outDir, 'lib/commerce/payment-settlement.js'));
const pgPool = require(path.join(outDir, 'lib/email/pg-pool.js'));
const webhookRoute = require(path.join(outDir, 'app/api/commerce/webhooks/payment/route.js'));

const RAZORPAY_SECRET = 'whsec_phase48_1_test_secret';
const CASHFREE_SECRET = 'cf_phase48_1_test_secret';
const ENV_KEYS = [
  'NODE_ENV',
  'DATABASE_URL',
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USERNAME',
  'DB_PASSWORD',
  'RAZORPAY_WEBHOOK_SECRET',
  'CASHFREE_SECRET_KEY',
];
const savedEnv = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));

function resetEnv() {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) delete process.env[key];
    else process.env[key] = savedEnv[key];
  }
  delete process.env.DATABASE_URL;
  delete process.env.DB_HOST;
  delete process.env.DB_PORT;
  delete process.env.DB_NAME;
  delete process.env.DB_USERNAME;
  delete process.env.DB_PASSWORD;
  process.env.NODE_ENV = 'test';
  process.env.RAZORPAY_WEBHOOK_SECRET = RAZORPAY_SECRET;
  process.env.CASHFREE_SECRET_KEY = CASHFREE_SECRET;
  globalThis.fetch = originalFetch;
  pgPool.setMockPgExecutor(null);
  settlement.clearPaymentSettlementMemoryForTest();
}

function seedRazorpay(overrides = {}) {
  settlement.seedMemoryPaymentForTest({
    order: {
      id: 'order-1',
      orderRef: 'ORD-1',
      status: 'PAYMENT_INITIATED',
      currency: 'INR',
      totalPayableInr: 139900,
      version: 0,
      ...(overrides.order || {}),
    },
    payment: {
      id: 'payment-1',
      paymentRef: 'PAY-1',
      provider: 'razorpay',
      providerOrderId: 'order_rzp_1',
      providerPaymentId: null,
      amountInr: 139900,
      currency: 'INR',
      status: 'INITIATED',
      version: 0,
      ...(overrides.payment || {}),
    },
  });
}

function razorpayPayload({
  event = 'payment.captured',
  eventId = 'evt_rzp_1',
  paymentId = 'pay_rzp_1',
  providerOrderId = 'order_rzp_1',
  amountPaise = 13990000,
  currency = 'INR',
  errorDescription = null,
} = {}) {
  return JSON.stringify({
    id: eventId,
    event,
    payload: {
      payment: {
        entity: {
          id: paymentId,
          order_id: providerOrderId,
          amount: amountPaise,
          currency,
          error_description: errorDescription,
        },
      },
    },
  });
}

function signRazorpay(rawBody) {
  return createHmac('sha256', RAZORPAY_SECRET).update(rawBody).digest('hex');
}

function razorpayRequest(rawBody, { signature = signRazorpay(rawBody), eventId = 'evt_rzp_1' } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (signature !== null) headers['x-razorpay-signature'] = signature;
  if (eventId !== null) headers['x-razorpay-event-id'] = eventId;
  return new NextRequest('http://localhost/api/commerce/webhooks/payment', {
    method: 'POST',
    headers,
    body: rawBody,
  });
}

function cashfreePayload({
  eventId = 'evt_cf_1',
  type = 'PAYMENT_SUCCESS',
  providerOrderId = 'cf_order_1',
  providerPaymentId = 'cf_pay_1',
  amountInr = 139900,
  currency = 'INR',
} = {}) {
  return JSON.stringify({
    id: eventId,
    type,
    data: {
      order: {
        order_id: providerOrderId,
        order_amount: amountInr,
        order_currency: currency,
      },
      payment: {
        cf_payment_id: providerPaymentId,
        payment_amount: amountInr,
        payment_currency: currency,
      },
    },
  });
}

function cashfreeRequest(rawBody, timestampMs = Date.now()) {
  const signature = createHmac('sha256', CASHFREE_SECRET)
    .update(`${timestampMs}${rawBody}`)
    .digest('base64');
  return new NextRequest('http://localhost/api/commerce/webhooks/payment', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-webhook-signature': signature,
      'x-webhook-timestamp': String(timestampMs),
    },
    body: rawBody,
  });
}

after(() => {
  resetEnv();
  restoreAliasResolver();
  fs.rmSync(outDir, { recursive: true, force: true });
});

test('Razorpay verified capture settles once, then duplicate/late events are idempotent', async () => {
  resetEnv();
  seedRazorpay();

  const rawBody = razorpayPayload();
  const first = await webhookRoute.POST(razorpayRequest(rawBody));
  assert.equal(first.status, 200);
  const firstJson = await first.json();
  assert.equal(firstJson.ok, true);
  assert.equal(firstJson.outcome, 'SETTLED');
  assert.equal(firstJson.duplicate, false);
  assert.equal(firstJson.orderRef, 'ORD-1');

  let snapshot = settlement.getMemoryCommerceSnapshotForTest();
  assert.equal(snapshot.orders[0].status, 'CONFIRMED');
  assert.equal(snapshot.payments[0].status, 'SUCCESS');
  assert.equal(snapshot.payments[0].providerPaymentId, 'pay_rzp_1');
  assert.equal(snapshot.webhookEventCount, 1);

  const replay = await webhookRoute.POST(razorpayRequest(rawBody));
  assert.equal(replay.status, 200);
  const replayJson = await replay.json();
  assert.equal(replayJson.outcome, 'DUPLICATE');
  assert.equal(replayJson.duplicate, true);
  snapshot = settlement.getMemoryCommerceSnapshotForTest();
  assert.equal(snapshot.webhookEventCount, 1);

  // A different provider event for an already-settled payment must not double-settle.
  const lateBody = razorpayPayload({ eventId: 'evt_rzp_2' });
  const late = await webhookRoute.POST(razorpayRequest(lateBody, { eventId: 'evt_rzp_2' }));
  assert.equal(late.status, 200);
  const lateJson = await late.json();
  assert.equal(lateJson.outcome, 'ALREADY_SETTLED');
  assert.equal(lateJson.duplicate, true);
  snapshot = settlement.getMemoryCommerceSnapshotForTest();
  assert.equal(snapshot.orders[0].status, 'CONFIRMED');
  assert.equal(snapshot.payments[0].status, 'SUCCESS');
});

test('Webhook authentication fails closed for forged/missing signatures and missing configuration', async () => {
  resetEnv();
  seedRazorpay();
  const rawBody = razorpayPayload();

  const forged = await webhookRoute.POST(razorpayRequest(rawBody, { signature: '0'.repeat(64) }));
  assert.equal(forged.status, 401);

  const missing = await webhookRoute.POST(
    new NextRequest('http://localhost/api/commerce/webhooks/payment', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: rawBody,
    })
  );
  assert.equal(missing.status, 401);

  const unconfigured = await webhookRoute.POST(
    razorpayRequest(rawBody, { signature: null, eventId: 'evt_rzp_missing_secret' })
  );
  assert.equal(unconfigured.status, 401, 'missing signature headers must fail before config lookup');

  delete process.env.RAZORPAY_WEBHOOK_SECRET;
  const noSecret = await webhookRoute.POST(razorpayRequest(rawBody));
  assert.equal(noSecret.status, 503);
  process.env.RAZORPAY_WEBHOOK_SECRET = RAZORPAY_SECRET;

  const malformedBody = '{"not-json"';
  const malformed = await webhookRoute.POST(
    razorpayRequest(malformedBody, {
      signature: signRazorpay(malformedBody),
      eventId: 'evt_rzp_malformed',
    })
  );
  assert.equal(malformed.status, 400);

  const missingFieldsBody = JSON.stringify({ id: 'evt_rzp_bad', event: 'payment.captured' });
  const missingFields = await webhookRoute.POST(
    razorpayRequest(missingFieldsBody, {
      signature: signRazorpay(missingFieldsBody),
      eventId: 'evt_rzp_bad',
    })
  );
  assert.equal(missingFields.status, 422);

  const snapshot = settlement.getMemoryCommerceSnapshotForTest();
  assert.equal(snapshot.webhookEventCount, 0);
  assert.equal(snapshot.orders[0].status, 'PAYMENT_INITIATED');
});

test('Payment settlement rejects amount, currency, provider, and unknown-order mismatches without confirming orders', async () => {
  resetEnv();
  seedRazorpay();

  const wrongAmountBody = razorpayPayload({ amountPaise: 10000000, eventId: 'evt_amount' });
  const wrongAmount = await webhookRoute.POST(
    razorpayRequest(wrongAmountBody, { eventId: 'evt_amount' })
  );
  assert.equal(wrongAmount.status, 409);
  const wrongAmountJson = await wrongAmount.json();
  assert.equal(wrongAmountJson.discrepancyType, 'AMOUNT_MISMATCH');
  assert.equal(wrongAmountJson.requiresManualReview, true);
  let snapshot = settlement.getMemoryCommerceSnapshotForTest();
  assert.equal(snapshot.orders[0].status, 'PAYMENT_INITIATED');
  assert.equal(snapshot.payments[0].status, 'INITIATED');
  assert.equal(snapshot.reconciliations.length, 1);

  const wrongCurrencyBody = razorpayPayload({ currency: 'USD', eventId: 'evt_currency' });
  const wrongCurrency = await webhookRoute.POST(
    razorpayRequest(wrongCurrencyBody, { eventId: 'evt_currency' })
  );
  assert.equal(wrongCurrency.status, 422, 'non-INR currency is rejected during validation');

  settlement.clearPaymentSettlementMemoryForTest();
  seedRazorpay({ payment: { provider: 'cashfree' } });
  const wrongProviderBody = razorpayPayload({ eventId: 'evt_provider' });
  const wrongProvider = await webhookRoute.POST(
    razorpayRequest(wrongProviderBody, { eventId: 'evt_provider' })
  );
  assert.equal(wrongProvider.status, 422, 'provider mismatch cannot resolve a payment mapping');
  const wrongProviderJson = await wrongProvider.json();
  assert.equal(wrongProviderJson.outcome, 'REJECTED');
  snapshot = settlement.getMemoryCommerceSnapshotForTest();
  assert.equal(snapshot.orders[0].status, 'PAYMENT_INITIATED');
  assert.equal(snapshot.reconciliations.length, 0);

  // The pure decision engine flags provider/mapping mismatch when evaluated directly.
  const directDecision = settlement.decidePaymentSettlement(
    {
      provider: 'razorpay',
      eventId: 'evt_direct_mapping',
      eventType: 'payment.captured',
      kind: 'CAPTURED',
      providerOrderId: 'order_rzp_1',
      providerPaymentId: 'pay_rzp_1',
      amountInr: 139900,
      currency: 'INR',
      failureReason: null,
    },
    {
      id: 'payment-1',
      paymentRef: 'PAY-1',
      provider: 'cashfree',
      providerOrderId: 'order_rzp_1',
      providerPaymentId: null,
      amountInr: 139900,
      currency: 'INR',
      status: 'INITIATED',
      version: 0,
    },
    {
      id: 'order-1',
      orderRef: 'ORD-1',
      status: 'PAYMENT_INITIATED',
      currency: 'INR',
      totalPayableInr: 139900,
      version: 0,
    }
  );
  assert.equal(directDecision.action, 'DISCREPANCY');
  assert.equal(directDecision.discrepancyType, 'PAYMENT_MAPPING_MISMATCH');

  settlement.clearPaymentSettlementMemoryForTest();
  seedRazorpay();
  const unknownOrderBody = razorpayPayload({
    providerOrderId: 'order_unknown',
    eventId: 'evt_unknown',
  });
  const unknownOrder = await webhookRoute.POST(
    razorpayRequest(unknownOrderBody, { eventId: 'evt_unknown' })
  );
  assert.equal(unknownOrder.status, 422);
  const unknownOrderJson = await unknownOrder.json();
  assert.equal(unknownOrderJson.outcome, 'REJECTED');

  snapshot = settlement.getMemoryCommerceSnapshotForTest();
  assert.equal(snapshot.orders[0].status, 'PAYMENT_INITIATED');
  assert.equal(snapshot.payments[0].status, 'INITIATED');
  assert.equal(snapshot.reconciliations.length, 0);
});

test('Out-of-order failure and late-success events follow the payment state machine', async () => {
  resetEnv();
  seedRazorpay();

  const failureBody = razorpayPayload({
    event: 'payment.failed',
    eventId: 'evt_failed',
    errorDescription: 'Insufficient funds',
  });
  const failed = await webhookRoute.POST(
    razorpayRequest(failureBody, { eventId: 'evt_failed' })
  );
  assert.equal(failed.status, 200);
  const failedJson = await failed.json();
  assert.equal(failedJson.outcome, 'PAYMENT_FAILED');
  let snapshot = settlement.getMemoryCommerceSnapshotForTest();
  assert.equal(snapshot.payments[0].status, 'FAILED');
  assert.equal(snapshot.orders[0].status, 'HOLD_PENDING');

  const lateCaptureBody = razorpayPayload({ eventId: 'evt_late_capture' });
  const lateCapture = await webhookRoute.POST(
    razorpayRequest(lateCaptureBody, { eventId: 'evt_late_capture' })
  );
  assert.equal(lateCapture.status, 409);
  const lateCaptureJson = await lateCapture.json();
  assert.equal(lateCaptureJson.discrepancyType, 'DELAYED_PAYMENT');
  snapshot = settlement.getMemoryCommerceSnapshotForTest();
  assert.equal(snapshot.orders[0].status, 'HOLD_PENDING');
  assert.equal(snapshot.payments[0].status, 'FAILED');

  settlement.clearPaymentSettlementMemoryForTest();
  seedRazorpay({
    order: { status: 'CONFIRMED' },
    payment: { status: 'SUCCESS', providerPaymentId: 'pay_rzp_1' },
  });
  const lateFailureBody = razorpayPayload({
    event: 'payment.failed',
    eventId: 'evt_late_failure',
  });
  const lateFailure = await webhookRoute.POST(
    razorpayRequest(lateFailureBody, { eventId: 'evt_late_failure' })
  );
  assert.equal(lateFailure.status, 200);
  const lateFailureJson = await lateFailure.json();
  assert.equal(lateFailureJson.outcome, 'IGNORE_LATE_FAILURE');
  snapshot = settlement.getMemoryCommerceSnapshotForTest();
  assert.equal(snapshot.orders[0].status, 'CONFIRMED');
  assert.equal(snapshot.payments[0].status, 'SUCCESS');
});

test('Cashfree signed capture settles and stale timestamps are rejected', async () => {
  resetEnv();
  settlement.seedMemoryPaymentForTest({
    order: {
      id: 'order-cf-1',
      orderRef: 'ORD-CF-1',
      status: 'PAYMENT_INITIATED',
      currency: 'INR',
      totalPayableInr: 139900,
      version: 0,
    },
    payment: {
      id: 'payment-cf-1',
      paymentRef: 'PAY-CF-1',
      provider: 'cashfree',
      providerOrderId: 'cf_order_1',
      providerPaymentId: null,
      amountInr: 139900,
      currency: 'INR',
      status: 'INITIATED',
      version: 0,
    },
  });

  const rawBody = cashfreePayload();
  const settled = await webhookRoute.POST(cashfreeRequest(rawBody));
  assert.equal(settled.status, 200);
  const settledJson = await settled.json();
  assert.equal(settledJson.outcome, 'SETTLED');
  const snapshot = settlement.getMemoryCommerceSnapshotForTest();
  assert.equal(snapshot.orders[0].status, 'CONFIRMED');
  assert.equal(snapshot.payments[0].status, 'SUCCESS');

  settlement.clearPaymentSettlementMemoryForTest();
  const stale = await webhookRoute.POST(cashfreeRequest(rawBody, Date.now() - 600_000));
  assert.equal(stale.status, 401);
  const staleJson = await stale.json();
  assert.match(staleJson.error, /300s replay window/);
});

test('Payment normalizer and validator enforce mapping fields, INR, whole amounts, and event kinds', () => {
  assert.equal(settlement.normalizePaymentWebhookEvent('razorpay', 'not-json', 'fallback'), null);
  const razorpay = settlement.normalizePaymentWebhookEvent(
    'razorpay',
    razorpayPayload(),
    ''
  );
  assert.equal(razorpay.kind, 'CAPTURED');
  assert.equal(razorpay.amountInr, 139900);
  assert.equal(razorpay.currency, 'INR');
  assert.deepEqual(settlement.validateNormalizedPaymentEvent(razorpay), []);

  const unknown = settlement.normalizePaymentWebhookEvent(
    'razorpay',
    JSON.stringify({ id: 'evt_unknown_kind', event: 'payment.authorized' }),
    ''
  );
  assert.equal(unknown.kind, 'UNKNOWN');
  assert.deepEqual(settlement.validateNormalizedPaymentEvent(unknown), []);

  const missing = settlement.normalizePaymentWebhookEvent(
    'razorpay',
    JSON.stringify({ id: 'evt_missing', event: 'payment.captured' }),
    ''
  );
  const missingErrors = settlement.validateNormalizedPaymentEvent(missing);
  assert.ok(missingErrors.some((e) => e.includes('providerOrderId')));
  assert.ok(missingErrors.some((e) => e.includes('providerPaymentId')));
  assert.ok(missingErrors.some((e) => e.includes('amountInr')));

  const fractional = settlement.normalizePaymentWebhookEvent(
    'razorpay',
    razorpayPayload({ amountPaise: 13990050 }),
    ''
  );
  assert.ok(
    settlement
      .validateNormalizedPaymentEvent(fractional)
      .some((e) => e.includes('whole INR amount'))
  );

  const cashfree = settlement.normalizePaymentWebhookEvent(
    'cashfree',
    cashfreePayload(),
    ''
  );
  assert.equal(cashfree.kind, 'CAPTURED');
  assert.equal(cashfree.amountInr, 139900);
  assert.deepEqual(settlement.validateNormalizedPaymentEvent(cashfree), []);

  const badCurrency = settlement.normalizePaymentWebhookEvent(
    'razorpay',
    razorpayPayload({ currency: 'USD' }),
    ''
  );
  assert.ok(
    settlement
      .validateNormalizedPaymentEvent(badCurrency)
      .some((e) => e.includes('currency must be INR'))
  );
});

test('Production without PostgreSQL fails closed and never mutates payment state', async () => {
  resetEnv();
  process.env.NODE_ENV = 'production';
  seedRazorpay();
  const rawBody = razorpayPayload();
  const response = await webhookRoute.POST(razorpayRequest(rawBody));
  assert.equal(response.status, 503);
  const json = await response.json();
  assert.equal(json.ok, false);
  const snapshot = settlement.getMemoryCommerceSnapshotForTest();
  assert.equal(snapshot.orders[0].status, 'PAYMENT_INITIATED');
  assert.equal(snapshot.payments[0].status, 'INITIATED');
  assert.equal(snapshot.webhookEventCount, 0);
});

test('PostgreSQL settlement path is transactional, row-locks payment/order, and rolls back on concurrent update', async () => {
  resetEnv();
  const queries = [];
  let rolledBack = false;
  let committed = false;
  const paymentRow = {
    payment_id: 'payment-pg-1',
    payment_ref: 'PAY-PG-1',
    provider: 'razorpay',
    provider_order_id: 'order_rzp_1',
    provider_payment_id: null,
    amount_inr: '139900',
    payment_currency: 'INR',
    payment_status: 'INITIATED',
    payment_version: '0',
    order_id: 'order-pg-1',
    order_ref: 'ORD-PG-1',
    order_status: 'PAYMENT_INITIATED',
    order_currency: 'INR',
    total_payable_inr: '139900',
    order_version: '0',
  };
  pgPool.setMockPgExecutor({
    isConfigured: () => true,
    withTransaction: async (fn) => {
      try {
        const result = await fn({
          query: async (text, values) => {
            queries.push({ text, values });
            if (text.includes('INSERT INTO payment_webhook_events')) {
              return { rowCount: 1, rows: [{ id: 'event-row' }] };
            }
            if (text.includes('FROM payments p')) {
              return { rowCount: 1, rows: [paymentRow] };
            }
            if (text.includes('UPDATE payments')) {
              return { rowCount: 1, rows: [{ version: '1' }] };
            }
            if (text.includes('UPDATE vehicle_orders')) {
              return { rowCount: 0, rows: [] };
            }
            if (text.includes('INSERT INTO order_status_history')) {
              return { rowCount: 1, rows: [] };
            }
            if (text.includes('UPDATE payment_webhook_events')) {
              return { rowCount: 1, rows: [] };
            }
            throw new Error(`Unexpected SQL in test: ${text}`);
          },
        });
        committed = true;
        return result;
      } catch (error) {
        rolledBack = true;
        throw error;
      }
    },
    query: async () => {
      throw new Error('pgQuery must not be used by settlement');
    },
  });

  const event = settlement.normalizePaymentWebhookEvent(
    'razorpay',
    razorpayPayload(),
    ''
  );
  await assert.rejects(
    () => settlement.settleVerifiedPaymentEvent(event, { rawBody: razorpayPayload() }),
    /Concurrent order update detected/
  );
  assert.equal(committed, false);
  assert.equal(rolledBack, true);
  const insert = queries.find((q) => q.text.includes('INSERT INTO payment_webhook_events'));
  assert.ok(insert);
  const select = queries.find((q) => q.text.includes('FROM payments p'));
  assert.ok(select);
  assert.ok(select.text.includes('FOR UPDATE OF p, o'));
  assert.ok(select.text.includes('LIMIT 2'));
  assert.ok(queries.some((q) => q.text.includes('UPDATE payments')));
  assert.ok(queries.some((q) => q.text.includes('UPDATE vehicle_orders')));
});

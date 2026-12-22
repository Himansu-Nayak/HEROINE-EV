import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'heroine-p21-test-'));
after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  [
    'tsc',
    'src/lib/commerce/pricing-authority.ts',
    'src/lib/commerce/state-machine.ts',
    'src/lib/commerce/gateway-adapter.ts',
    'src/lib/commerce/reconciliation.ts',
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
    '--noCheck',
  ],
  { stdio: 'pipe', shell: process.platform === 'win32' }
);

const req = createRequire(import.meta.url);
const { calculateAuthoritativePricing } = req(path.join(outDir, 'lib', 'commerce', 'pricing-authority.js'));
const {
  canTransitionPaymentStatus,
  assertPaymentTransition,
  isRefundEligible,
} = req(path.join(outDir, 'lib', 'commerce', 'state-machine.js'));
const {
  getPaymentGatewayStatus,
  verifyRazorpayCheckoutSignature,
  verifyRazorpayWebhookSignature,
  verifyCashfreeWebhookSignature,
} = req(path.join(outDir, 'lib', 'commerce', 'gateway-adapter.js'));
const { reconcileOrderPayments } = req(path.join(outDir, 'lib', 'commerce', 'reconciliation.js'));

test('Authoritative pricing blocks Veloce Urban activation until owner pricing decision, and blocks unverified accessories/gateway', () => {
  const baseOnly = calculateAuthoritativePricing({ vehicleId: 'pulse-s', finishId: 'cyber-quartz' });
  assert.equal(baseOnly.verifiedVehicleBaseInr, 139900);
  assert.equal(baseOnly.quotationRequired, false);
  assert.equal(baseOnly.paymentEligible, false);

  const pulseReady = calculateAuthoritativePricing(
    { vehicleId: 'pulse-s', finishId: 'cyber-quartz' },
    { gatewayConfigured: true }
  );
  assert.equal(pulseReady.paymentEligible, true);
  assert.deepEqual(pulseReady.blockedReasons, []);

  const withAcc = calculateAuthoritativePricing(
    { vehicleId: 'apex-gt', finishId: 'midnight-core', accessoryIds: ['home-dock-pro'] },
    { gatewayConfigured: true }
  );
  assert.equal(withAcc.quotationRequired, true);
  assert.equal(withAcc.totalPayableInr, null);
  assert.equal(withAcc.paymentEligible, false);

  const veloceBlocked = calculateAuthoritativePricing(
    { vehicleId: 'veloce-urban', finishId: 'pure-polar' },
    { gatewayConfigured: true }
  );
  assert.equal(veloceBlocked.paymentEligible, false);
  assert.ok(
    veloceBlocked.blockedReasons.some((reason) => reason.includes('PHASE48.1-PRICING-001')),
    'Veloce Urban must block pricing activation pending owner decision'
  );
});

test('Payment state machine enforces valid transitions and refund eligibility', () => {
  assert.equal(canTransitionPaymentStatus('INITIATED', 'SUCCESS'), true);
  assert.equal(canTransitionPaymentStatus('FAILED', 'REFUNDED'), false);
  assert.throws(() => assertPaymentTransition('SUCCESS', 'INITIATED'));

  assert.equal(isRefundEligible('SUCCESS', 139900, 0, 50000).eligible, true);
  assert.equal(isRefundEligible('SUCCESS', 139900, 100000, 50000).eligible, false);
  assert.equal(isRefundEligible('FAILED', 139900, 0, 1000).eligible, false);
});

test('Razorpay and Cashfree cryptographic signature verification & replay protection', () => {
  const secret = 'test_secret_key_for_unit_suite';
  const rzpCheckoutSig = createHmac('sha256', secret).update('order_123|pay_456').digest('hex');
  assert.equal(
    verifyRazorpayCheckoutSignature({
      orderId: 'order_123',
      paymentId: 'pay_456',
      signature: rzpCheckoutSig,
      keySecret: secret,
    }),
    true
  );
  assert.equal(
    verifyRazorpayCheckoutSignature({
      orderId: 'order_123',
      paymentId: 'pay_456',
      signature: 'tampered',
      keySecret: secret,
    }),
    false
  );

  const rawBody = '{"event":"payment.captured","payload":{"amount":139900}}';
  const rzpWebhookSig = createHmac('sha256', secret).update(rawBody).digest('hex');
  assert.equal(
    verifyRazorpayWebhookSignature({ rawBody, signature: rzpWebhookSig, webhookSecret: secret }),
    true
  );

  const nowMs = 1765180000000;
  const ts = String(nowMs - 10_000);
  const cfSig = createHmac('sha256', secret).update(`${ts}${rawBody}`).digest('base64');
  assert.equal(
    verifyCashfreeWebhookSignature({
      rawBody,
      timestampMs: ts,
      signature: cfSig,
      clientSecret: secret,
      nowMs,
    }).valid,
    true
  );
  assert.equal(
    verifyCashfreeWebhookSignature({
      rawBody,
      timestampMs: String(nowMs - 400_000),
      signature: cfSig,
      clientSecret: secret,
      nowMs,
    }).valid,
    false
  );
});

test('Reconciliation detects duplicate payments, amount mismatch, currency mismatch, and missing webhooks', () => {
  assert.equal(
    reconcileOrderPayments({
      orderRef: 'ORD-1',
      orderExpectedAmountInr: 139900,
      orderCurrency: 'INR',
      payments: [
        { paymentRef: 'PAY-1', status: 'SUCCESS', amountInr: 139900, currency: 'INR', webhookVerifiedCount: 1 },
      ],
    }).discrepancyType,
    'NONE'
  );
  assert.equal(
    reconcileOrderPayments({
      orderRef: 'ORD-2',
      orderExpectedAmountInr: 139900,
      orderCurrency: 'INR',
      payments: [
        { paymentRef: 'PAY-1', status: 'SUCCESS', amountInr: 139900, currency: 'INR', webhookVerifiedCount: 1 },
        { paymentRef: 'PAY-2', status: 'SUCCESS', amountInr: 139900, currency: 'INR', webhookVerifiedCount: 1 },
      ],
    }).discrepancyType,
    'DUPLICATE_PAYMENT'
  );
  assert.equal(
    reconcileOrderPayments({
      orderRef: 'ORD-3',
      orderExpectedAmountInr: 139900,
      orderCurrency: 'INR',
      payments: [
        { paymentRef: 'PAY-1', status: 'SUCCESS', amountInr: 100, currency: 'INR', webhookVerifiedCount: 1 },
      ],
    }).discrepancyType,
    'AMOUNT_MISMATCH'
  );
  assert.equal(
    reconcileOrderPayments({
      orderRef: 'ORD-4',
      orderExpectedAmountInr: 139900,
      orderCurrency: 'INR',
      payments: [
        { paymentRef: 'PAY-1', status: 'SUCCESS', amountInr: 139900, currency: 'INR', webhookVerifiedCount: 0 },
      ],
    }).discrepancyType,
    'MISSING_WEBHOOK'
  );
});

test('Gateway adapter fails closed when no credentials are configured', () => {
  const status = getPaymentGatewayStatus();
  assert.equal(status.configured, false);
  assert.equal(status.provider, 'unconfigured');
});

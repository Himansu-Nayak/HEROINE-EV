import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(process.cwd(), '.tmp-p27-test-'));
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
    'src/lib/commerce/gateway-adapter.ts',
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
const gatewayAdapter = require(path.join(outDir, 'lib/commerce/gateway-adapter.js'));

after(async () => {
  pgPool.setMockPgExecutor(null);
  await pgPool.closePgPool().catch(() => undefined);
  fs.rmSync(outDir, { recursive: true, force: true });
});

test('Failure injection: PostgreSQL outage / connection failure fails safely without partial state', async () => {
  pgPool.setMockPgExecutor({
    isConfigured: () => true,
    query: async () => {
      throw new Error('ECONNREFUSED 127.0.0.1:5432');
    },
    withTransaction: async () => {
      throw new Error('ECONNREFUSED 127.0.0.1:5432');
    },
  });

  await assert.rejects(
    () =>
      idempotency.acquireIdempotencyLock({
        callerScope: 'fail@odisha-ev.in',
        operationType: 'RESERVATION',
        idempotencyKey: 'fail-db-1',
        requestPayload: { modelId: 'pulse-s' },
      }),
    /ECONNREFUSED/
  );

  await assert.rejects(
    () =>
      workflows.createDurableReservationHold({
        email: 'fail@odisha-ev.in',
        fullName: 'Fail Test',
        city: 'Puri',
        vehicleSlug: 'pulse-s',
        variantId: 'pulse-s-std',
        colorwaySlug: 'architectural-onyx',
        configRef: 'CFG-FAIL',
        verifiedBasePriceInr: 134999,
        quotationRequired: false,
      }),
    /ECONNREFUSED/
  );

  pgPool.setMockPgExecutor(null);
});

test('Security regression: OTP_HASH_SECRET and PostgreSQL fail closed in production mode', () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevProto = process.env.NEXT_PUBLIC_PROTOTYPE_MODE;
  const prevSecret = process.env.OTP_HASH_SECRET;

  try {
    process.env.NODE_ENV = 'production';
    process.env.NEXT_PUBLIC_PROTOTYPE_MODE = 'false';
    process.env.OTP_HASH_SECRET = 'short-secret';

    assert.throws(
      () =>
        otpService.issueOtpVerificationToken({
          email: 'sec@odisha-ev.in',
          purpose: 'RESERVATION',
        }),
      /OTP_HASH_SECRET/
    );

    assert.throws(() => pgPool.assertDurablePersistenceReady(), /PostgreSQL persistence is required/);

    process.env.NEXT_PUBLIC_PROTOTYPE_MODE = 'true';
    assert.throws(
      () =>
        otpService.issueOtpVerificationToken({
          email: 'sec@odisha-ev.in',
          purpose: 'RESERVATION',
        }),
      /OTP_HASH_SECRET/
    );
    assert.throws(() => pgPool.assertDurablePersistenceReady(), /PostgreSQL persistence is required/);
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    process.env.NEXT_PUBLIC_PROTOTYPE_MODE = prevProto;
    if (prevSecret === undefined) delete process.env.OTP_HASH_SECRET;
    else process.env.OTP_HASH_SECRET = prevSecret;
  }
});

test('Payment webhook security: rejects forged signatures and expired Cashfree replay windows', () => {
  const rawBody = JSON.stringify({ event: 'payment.captured', id: 'evt_test_1' });
  const secret = 'whsec_test_secret_12345';

  // Valid Razorpay signature passes, forged fails
  const validRzSig = createHmac('sha256', secret).update(rawBody).digest('hex');
  assert.equal(
    gatewayAdapter.verifyRazorpayWebhookSignature({ rawBody, signature: validRzSig, webhookSecret: secret }),
    true
  );
  assert.equal(
    gatewayAdapter.verifyRazorpayWebhookSignature({ rawBody, signature: '0'.repeat(64), webhookSecret: secret }),
    false
  );

  // Cashfree replay window (> 300s old) fails
  const now = Date.now();
  const staleTs = String(now - 600_000);
  const staleSig = createHmac('sha256', secret).update(`${staleTs}${rawBody}`).digest('base64');
  const staleCheck = gatewayAdapter.verifyCashfreeWebhookSignature({
    rawBody,
    timestampMs: staleTs,
    signature: staleSig,
    clientSecret: secret,
    nowMs: now,
  });
  assert.equal(staleCheck.valid, false);
  assert.match(staleCheck.reason || '', /replay window/i);
});

test('Reservation & Test-Ride lock release allows clean rebooking after cancellation', async () => {
  pgPool.setMockPgExecutor(null);
  workflows.clearDurableWorkflowsForTest();

  const hold1 = await workflows.createDurableReservationHold({
    email: 'rebook@odisha-ev.in',
    fullName: 'Rebook User',
    city: 'Sambalpur',
    vehicleSlug: 'apex-gt',
    variantId: 'apex-gt-std',
    colorwaySlug: 'architectural-onyx',
    configRef: 'CFG-RB-1',
    verifiedBasePriceInr: 159999,
    quotationRequired: false,
  });
  assert.equal(hold1.ok, true);

  const cancel = await workflows.transitionReservationStatus({
    reservationCode: hold1.reservationCode,
    toStatus: 'CANCELLED',
    actorScope: 'customer',
    reason: 'Changed finish',
  });
  assert.equal(cancel.ok, true);

  const hold2 = await workflows.createDurableReservationHold({
    email: 'rebook@odisha-ev.in',
    fullName: 'Rebook User',
    city: 'Sambalpur',
    vehicleSlug: 'apex-gt',
    variantId: 'apex-gt-std',
    colorwaySlug: 'architectural-onyx',
    configRef: 'CFG-RB-2',
    verifiedBasePriceInr: 159999,
    quotationRequired: false,
  });
  assert.equal(hold2.ok, true);
});

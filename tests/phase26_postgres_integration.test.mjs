import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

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

process.env.DB_HOST = process.env.DB_HOST || '127.0.0.1';
process.env.DB_PORT = process.env.DB_PORT || '5432';
process.env.DB_NAME = process.env.DB_NAME || 'HEROINE-EV_TEST';
process.env.DB_USERNAME = process.env.DB_USERNAME || 'postgres';
process.env.DB_PASSWORD = process.env.DB_PASSWORD || 'postgres';
process.env.OTP_HASH_SECRET =
  process.env.OTP_HASH_SECRET || 'phase26_local_test_secret_min_32_characters_long';
process.env.RESEND_API_KEY = 're_test_mock_key';
process.env.RESEND_FROM_EMAIL = 'Heroine-EV <noreply@heroineev.com>';

resendClient.setMockResendTransport({
  send: async () => ({ id: 're_pg17_mock', error: null }),
});

async function cleanupPgTestData() {
  await pgPool.pgQuery('DELETE FROM otp_verification_grants');
  await pgPool.pgQuery('DELETE FROM api_idempotency_records');
  await pgPool.pgQuery('DELETE FROM api_reservation_holds');
  await pgPool.pgQuery('DELETE FROM api_test_ride_bookings');
  await pgPool.pgQuery('DELETE FROM api_service_tickets');
  await pgPool.pgQuery('DELETE FROM workflow_audit_history');
  await pgPool.pgQuery('DELETE FROM notification_outbox');
  await pgPool.pgQuery('DELETE FROM email_idempotency_records');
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
      operation: 'RES-PG-1',
    }),
    otpService.consumeOtpVerificationToken({
      token,
      email: 'pgtest@odisha-ev.in',
      purpose: 'RESERVATION',
      operation: 'RES-PG-2',
    }),
  ]);
  assert.equal([g1.valid, g2.valid].filter(Boolean).length, 1);

  // Replay after restart still blocked by PostgreSQL
  otpService.clearOtpStoreForTest();
  const replayGrant = await otpService.consumeOtpVerificationToken({
    token,
    email: 'pgtest@odisha-ev.in',
    purpose: 'RESERVATION',
    operation: 'RES-PG-3',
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

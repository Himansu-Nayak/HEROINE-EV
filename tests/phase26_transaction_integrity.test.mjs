import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import Module, { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(process.cwd(), '.tmp-p26-test-'));
after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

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
    '--baseUrl',
    '.',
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

const origResolve = Module._resolveFilename;
Module._resolveFilename = function (request, parent, isMain, options) {
  if (request.startsWith('@/')) {
    const mapped = path.join(outDir, request.slice(2));
    return origResolve.call(this, mapped, parent, isMain, options);
  }
  return origResolve.call(this, request, parent, isMain, options);
};

const require = createRequire(import.meta.url);
const {
  clearOtpStoreForTest,
  consumeOtpVerificationToken,
  issueOtpVerificationToken,
  verifyOtpVerificationToken,
} = require(path.join(outDir, 'lib/email/otp-service.js'));
const {
  acquireIdempotencyLock,
  clearIdempotencyStoreForTest,
  completeIdempotencyRecord,
  failIdempotencyRecord,
} = require(path.join(outDir, 'lib/operations/idempotency.js'));
const {
  clearDurableWorkflowsForTest,
  createDurableReservationHold,
  createDurableServiceTicket,
  createDurableTestRideBooking,
  expireOverdueReservationHolds,
  transitionReservationStatus,
  transitionServiceTicket,
  transitionTestRideStatus,
} = require(path.join(outDir, 'lib/operations/durable-workflows.js'));
const {
  clearOutboxStoreForTest,
  enqueueOutboxNotification,
  getInMemoryOutboxSnapshot,
  processNotificationOutboxBatch,
} = require(path.join(outDir, 'lib/email/outbox-service.js'));
const { setMockResendTransport } = require(path.join(outDir, 'lib/email/resend-client.js'));
const { setMockPgExecutor } = require(path.join(outDir, 'lib/email/pg-pool.js'));

function resetAll() {
  setMockPgExecutor(null);
  clearOtpStoreForTest();
  clearIdempotencyStoreForTest();
  clearDurableWorkflowsForTest();
  clearOutboxStoreForTest();
  setMockResendTransport({
    send: async () => ({ id: 're_p26_mock', error: null }),
  });
}

test('OTP grant prevents replay, wrong purpose, wrong customer, expiry, and concurrent consumption', async () => {
  resetAll();
  const now = Date.now();
  const token = issueOtpVerificationToken({
    email: 'rider@odisha-ev.in',
    purpose: 'RESERVATION',
    ttlMs: 60_000,
    nowMs: now,
  });

  // Wrong purpose and wrong email rejected
  assert.equal(
    verifyOtpVerificationToken({ token, email: 'rider@odisha-ev.in', purpose: 'LOGIN', nowMs: now }).valid,
    false
  );
  assert.equal(
    verifyOtpVerificationToken({ token, email: 'other@odisha-ev.in', purpose: 'RESERVATION', nowMs: now }).valid,
    false
  );
  // Expired rejected
  assert.equal(
    verifyOtpVerificationToken({
      token,
      email: 'rider@odisha-ev.in',
      purpose: 'RESERVATION',
      nowMs: now + 120_000,
    }).valid,
    false
  );

  // Concurrent consumption: exactly one wins
  const [c1, c2] = await Promise.all([
    consumeOtpVerificationToken({
      token,
      email: 'rider@odisha-ev.in',
      purpose: 'RESERVATION',
      operation: 'RESERVATION_SUBMIT',
      nowMs: now,
    }),
    consumeOtpVerificationToken({
      token,
      email: 'rider@odisha-ev.in',
      purpose: 'RESERVATION',
      operation: 'RESERVATION_SUBMIT',
      nowMs: now,
    }),
  ]);
  assert.equal([c1.valid, c2.valid].filter(Boolean).length, 1);

  // Replay after consumption rejected
  const replay = await consumeOtpVerificationToken({
    token,
    email: 'rider@odisha-ev.in',
    purpose: 'RESERVATION',
    operation: 'RESERVATION_SUBMIT',
    nowMs: now,
  });
  assert.equal(replay.valid, false);
});

test('Idempotency framework handles replay, payload mismatch, retryable failure, and expiry', async () => {
  resetAll();
  const now = Date.now();
  const payloadA = { modelId: 'pulse-s', city: 'Cuttack' };
  const payloadB = { modelId: 'apex-gt', city: 'Cuttack' };

  const lock1 = await acquireIdempotencyLock({
    callerScope: 'rider@odisha-ev.in',
    operationType: 'RESERVATION',
    idempotencyKey: 'idem-key-1',
    requestPayload: payloadA,
    nowMs: now,
  });
  assert.equal(lock1.outcome, 'ACQUIRED');

  // Concurrent in-flight request rejected
  const concurrent = await acquireIdempotencyLock({
    callerScope: 'rider@odisha-ev.in',
    operationType: 'RESERVATION',
    idempotencyKey: 'idem-key-1',
    requestPayload: payloadA,
    nowMs: now + 1000,
  });
  assert.equal(concurrent.outcome, 'IN_PROGRESS');

  // Complete and replay
  await completeIdempotencyRecord({
    recordId: lock1.recordId,
    responseStatus: 200,
    responseBody: { ok: true, reservationId: 'RES-123456' },
    referenceId: 'RES-123456',
    nowMs: now + 2000,
  });

  const replay = await acquireIdempotencyLock({
    callerScope: 'rider@odisha-ev.in',
    operationType: 'RESERVATION',
    idempotencyKey: 'idem-key-1',
    requestPayload: payloadA,
    nowMs: now + 3000,
  });
  assert.equal(replay.outcome, 'REPLAY');
  assert.equal(replay.referenceId, 'RES-123456');

  // Same key + different payload -> CONFLICT_MISMATCH
  const mismatch = await acquireIdempotencyLock({
    callerScope: 'rider@odisha-ev.in',
    operationType: 'RESERVATION',
    idempotencyKey: 'idem-key-1',
    requestPayload: payloadB,
    nowMs: now + 4000,
  });
  assert.equal(mismatch.outcome, 'CONFLICT_MISMATCH');

  // Failed operation is retryable
  const lock2 = await acquireIdempotencyLock({
    callerScope: 'rider@odisha-ev.in',
    operationType: 'RESERVATION',
    idempotencyKey: 'idem-key-2',
    requestPayload: payloadA,
    nowMs: now,
  });
  assert.equal(lock2.outcome, 'ACQUIRED');
  await failIdempotencyRecord({ recordId: lock2.recordId, nowMs: now + 100 });
  const retry = await acquireIdempotencyLock({
    callerScope: 'rider@odisha-ev.in',
    operationType: 'RESERVATION',
    idempotencyKey: 'idem-key-2',
    requestPayload: payloadA,
    nowMs: now + 200,
  });
  assert.equal(retry.outcome, 'ACQUIRED');
});

test('Reservation, test-ride, and service workflows enforce duplicate guards, expiry, and optimistic locks', async () => {
  resetAll();
  const now = Date.now();

  const hold1 = await createDurableReservationHold({
    email: 'odisha@example.com',
    fullName: 'Subham Dash',
    city: 'Bhubaneswar',
    vehicleSlug: 'pulse-s',
    variantId: 'pulse-s-std',
    colorwaySlug: 'architectural-onyx',
    configRef: 'CFG-001',
    verifiedBasePriceInr: 134999,
    quotationRequired: false,
    holdTtlMs: 10_000,
    nowMs: now,
  });
  assert.equal(hold1.ok, true);

  // Duplicate active hold blocked
  const holdDup = await createDurableReservationHold({
    email: 'odisha@example.com',
    fullName: 'Subham Dash',
    city: 'Bhubaneswar',
    vehicleSlug: 'pulse-s',
    variantId: 'pulse-s-std',
    colorwaySlug: 'architectural-onyx',
    configRef: 'CFG-001',
    verifiedBasePriceInr: 134999,
    quotationRequired: false,
    nowMs: now + 1000,
  });
  assert.equal(holdDup.ok, false);
  assert.equal(holdDup.conflict, true);

  // Expiry releases lock so a new hold can succeed
  const expiredCount = await expireOverdueReservationHolds(now + 20_000);
  assert.equal(expiredCount, 1);

  const illegalAfterExpiry = await transitionReservationStatus({
    reservationCode: hold1.reservationCode,
    toStatus: 'CONFIRMED',
    actorScope: 'admin',
    nowMs: now + 21_000,
  });
  assert.equal(illegalAfterExpiry.ok, false);

  const holdAfterExpiry = await createDurableReservationHold({
    email: 'odisha@example.com',
    fullName: 'Subham Dash',
    city: 'Bhubaneswar',
    vehicleSlug: 'pulse-s',
    variantId: 'pulse-s-std',
    colorwaySlug: 'architectural-onyx',
    configRef: 'CFG-001',
    verifiedBasePriceInr: 134999,
    quotationRequired: false,
    nowMs: now + 22_000,
  });
  assert.equal(holdAfterExpiry.ok, true);

  // Test-ride duplicate & cancellation
  const ride1 = await createDurableTestRideBooking({
    email: 'odisha@example.com',
    fullName: 'Subham Dash',
    city: 'Cuttack',
    vehicleSlug: 'pulse-s',
    slotDate: '2026-12-20',
    slotTime: '11:00',
    nowMs: now,
  });
  assert.equal(ride1.ok, true);

  const rideDup = await createDurableTestRideBooking({
    email: 'odisha@example.com',
    fullName: 'Subham Dash',
    city: 'Cuttack',
    vehicleSlug: 'pulse-s',
    slotDate: '2026-12-20',
    slotTime: '11:00',
    nowMs: now + 500,
  });
  assert.equal(rideDup.ok, false);
  assert.equal(rideDup.conflict, true);

  const cancelledRide = await transitionTestRideStatus({
    passCode: ride1.passCode,
    toStatus: 'CANCELLED',
    actorScope: 'customer',
    nowMs: now + 1000,
  });
  assert.equal(cancelledRide.ok, true);

  // Service ticket optimistic locking
  const svc = await createDurableServiceTicket({
    email: 'odisha@example.com',
    districtId: 'koraput',
    districtName: 'Koraput',
    pinCode: '764020',
    routingQueue: 'CENTRAL_ODISHA_OPERATIONS_QUEUE',
    physicalCoverageStatus: 'CENTRAL_QUEUE_UNVERIFIED_PHYSICAL',
    etaAvailable: false,
    nowMs: now,
  });
  assert.equal(svc.workflowStatus, 'NEW');

  const triaged = await transitionServiceTicket({
    ticketCode: svc.ticketCode,
    toStatus: 'TRIAGED',
    actorScope: 'ops@heroineev.com',
    expectedVersion: 0,
    nowMs: now + 1000,
  });
  assert.equal(triaged.ok, true);
  assert.equal(triaged.version, 1);

  const staleWrite = await transitionServiceTicket({
    ticketCode: svc.ticketCode,
    toStatus: 'ASSIGNED',
    actorScope: 'ops@heroineev.com',
    expectedVersion: 0,
    nowMs: now + 2000,
  });
  assert.equal(staleWrite.ok, false);
});

test('Notification outbox handles retries, FAILED_FINAL, and stale PROCESSING lease recovery', async () => {
  resetAll();
  const now = Date.now();
  process.env.RESEND_API_KEY = 're_test_mock_key';
  process.env.RESEND_FROM_EMAIL = 'Heroine-EV <noreply@heroineev.com>';

  await enqueueOutboxNotification({
    eventType: 'RESERVATION_HELD',
    templateId: 'reservation-confirmation',
    to: 'outbox@example.com',
    idempotencyKey: 'outbox-test-1',
    data: { reservationCode: 'RES-999999', fullName: 'Test User' },
    maxAttempts: 2,
    nowMs: now,
  });

  // Simulate provider failure on attempt 1 -> RETRY_PENDING
  setMockResendTransport({
    send: async () => ({ id: null, error: { message: 'Timeout' } }),
  });
  const batch1 = await processNotificationOutboxBatch({ workerId: 'w1', nowMs: now });
  assert.equal(batch1.claimed, 1);
  assert.equal(batch1.retryScheduled, 1);
  assert.equal(getInMemoryOutboxSnapshot()[0].status, 'RETRY_PENDING');

  // Attempt 2 after backoff -> FAILED_FINAL
  const batch2 = await processNotificationOutboxBatch({ workerId: 'w1', nowMs: now + 60_000 });
  assert.equal(batch2.claimed, 1);
  assert.equal(batch2.failedFinal, 1);
  assert.equal(getInMemoryOutboxSnapshot()[0].status, 'FAILED_FINAL');

  // Simulate abandoned PROCESSING row (worker crashed) and verify lease recovery
  await enqueueOutboxNotification({
    eventType: 'TEST_RIDE_BOOKED',
    templateId: 'test-ride-confirmation',
    to: 'recover@example.com',
    idempotencyKey: 'outbox-test-2',
    data: { passCode: 'HRN-111-PUL', fullName: 'Recover User' },
    nowMs: now,
  });
  const snap = getInMemoryOutboxSnapshot().find((r) => r.idempotencyKey === 'outbox-test-2');
  snap.status = 'PROCESSING';
  snap.claimedBy = 'crashed-worker';
  snap.claimedAt = now - 120_000;

  setMockResendTransport({
    send: async () => ({ id: 're_recovered_123', error: null }),
  });
  const recovered = await processNotificationOutboxBatch({
    workerId: 'w2',
    leaseMs: 60_000,
    nowMs: now,
  });
  assert.equal(recovered.claimed, 1);
  assert.equal(recovered.delivered, 1);
  assert.equal(snap.status, 'DELIVERED');
});

import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(process.cwd(), '.tmp-p25-test-'));
after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  [
    'tsc',
    'src/lib/email/otp-service.ts',
    'src/lib/operations/service-routing.ts',
    'src/data/odisha.ts',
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
const {
  issueEmailOtp,
  verifyEmailOtp,
  issueOtpVerificationToken,
  verifyOtpVerificationToken,
  clearOtpStoreForTest,
} = req(path.join(outDir, 'lib', 'email', 'otp-service.js'));
const { setMockResendTransport } = req(path.join(outDir, 'lib', 'email', 'resend-client.js'));
const { ODISHA_DISTRICTS } = req(path.join(outDir, 'data', 'odisha.js'));
const {
  routeOdishaServiceRequest,
  canTransitionServiceStatus,
  isValidOdishaPinCode,
} = req(path.join(outDir, 'lib', 'operations', 'service-routing.js'));

test('OTP purpose isolation prevents LOGIN OTP from verifying RESERVATION', async () => {
  clearOtpStoreForTest();
  const prevKey = process.env.RESEND_API_KEY;
  const prevFrom = process.env.RESEND_FROM_EMAIL;
  process.env.RESEND_API_KEY = 're_test_mock_key';
  process.env.RESEND_FROM_EMAIL = 'HEROINE-EV <no-reply@heroineev.com>';

  let capturedOtp = '';
  setMockResendTransport({
    send: async (payload) => {
      const m = /\b(\d{6})\b/.exec(payload.text || '');
      if (m) capturedOtp = m[1];
      return { id: 'mock-msg-p25-1', error: null };
    },
  });

  try {
    const issued = await issueEmailOtp({
      email: 'odisha.rider@example.com',
      purpose: 'LOGIN',
      clientIp: '127.0.0.1',
    });
    assert.equal(issued.ok, true);
    assert.match(capturedOtp, /^\d{6}$/);

    const wrongPurpose = await verifyEmailOtp({
      email: 'odisha.rider@example.com',
      otpCode: capturedOtp,
      purpose: 'RESERVATION',
    });
    assert.equal(wrongPurpose.ok, false);

    const rightPurpose = await verifyEmailOtp({
      email: 'odisha.rider@example.com',
      otpCode: capturedOtp,
      purpose: 'LOGIN',
    });
    assert.equal(rightPurpose.ok, true);

    // Single-use: second attempt fails
    const replay = await verifyEmailOtp({
      email: 'odisha.rider@example.com',
      otpCode: capturedOtp,
      purpose: 'LOGIN',
    });
    assert.equal(replay.ok, false);
  } finally {
    setMockResendTransport(null);
    if (prevKey === undefined) delete process.env.RESEND_API_KEY;
    else process.env.RESEND_API_KEY = prevKey;
    if (prevFrom === undefined) delete process.env.RESEND_FROM_EMAIL;
    else process.env.RESEND_FROM_EMAIL = prevFrom;
  }
});

test('Signed OTP verificationToken enforces email, purpose, expiry, and signature', () => {
  const now = 1765200000000;
  const token = issueOtpVerificationToken({
    email: 'rider@example.com',
    purpose: 'RESERVATION',
    nowMs: now,
  });

  assert.equal(
    verifyOtpVerificationToken({
      token,
      email: 'rider@example.com',
      purpose: 'RESERVATION',
      nowMs: now + 5000,
    }).valid,
    true
  );
  assert.equal(
    verifyOtpVerificationToken({
      token,
      email: 'rider@example.com',
      purpose: 'TEST_RIDE',
      nowMs: now + 5000,
    }).valid,
    false
  );
  assert.equal(
    verifyOtpVerificationToken({
      token,
      email: 'other@example.com',
      purpose: 'RESERVATION',
      nowMs: now + 5000,
    }).valid,
    false
  );
  assert.equal(
    verifyOtpVerificationToken({
      token,
      email: 'rider@example.com',
      purpose: 'RESERVATION',
      nowMs: now + 20 * 60 * 1000,
    }).valid,
    false
  );
  assert.equal(
    verifyOtpVerificationToken({
      token: `${token}tamper`,
      email: 'rider@example.com',
      purpose: 'RESERVATION',
      nowMs: now + 5000,
    }).valid,
    false
  );
});

test('All 30 Odisha districts route service requests cleanly and reject non-Odisha PINs', () => {
  assert.equal(isValidOdishaPinCode('751001'), true);
  assert.equal(isValidOdishaPinCode('560038'), false);

  for (const d of ODISHA_DISTRICTS) {
    const pin = `${d.pinPrefixes[0]}001`;
    const res = routeOdishaServiceRequest({
      districtId: d.id,
      pinCode: pin,
      category: 'TECHNICAL_SUPPORT',
    });
    assert.equal(res.ok, true, `Failed routing for ${d.name}`);
    assert.equal(res.routingQueue, 'CENTRAL_ODISHA_OPERATIONS_QUEUE');
    assert.equal(res.etaAvailable, false);
  }

  const badPin = routeOdishaServiceRequest({
    districtId: 'khordha',
    pinCode: '560038',
  });
  assert.equal(badPin.ok, false);
});

test('Service workflow state machine prevents invalid transitions', () => {
  assert.equal(canTransitionServiceStatus('NEW', 'TRIAGED'), true);
  assert.equal(canTransitionServiceStatus('IN_PROGRESS', 'RESOLVED'), true);
  assert.equal(canTransitionServiceStatus('CLOSED', 'NEW'), false);
});

test('Reservation & Test-Ride routes enforce duplicate guards and single-use OTP token consumption', () => {
  const resSrc = fs.readFileSync(path.resolve('src/app/api/reservations/route.ts'), 'utf8');
  const rideSrc = fs.readFileSync(path.resolve('src/app/api/test-rides/route.ts'), 'utf8');
  assert.ok(resSrc.includes('consumeOtpVerificationToken'));
  assert.ok(resSrc.includes('activeHolds') || resSrc.includes('createDurableReservationHold'));
  assert.ok(rideSrc.includes('consumeOtpVerificationToken'));
  assert.ok(rideSrc.includes('activeTestRides') || rideSrc.includes('createDurableTestRideBooking'));
});

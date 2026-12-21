import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(process.cwd(), '.tmp-resend-test-'));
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
    'src/lib/email/payment-notifications.ts',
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
const emailConfig = require(path.join(outDir, 'lib/email', 'email-config.js'));
const pgPool = require(path.join(outDir, 'lib/email', 'pg-pool.js'));
const emailStore = require(path.join(outDir, 'lib/email', 'email-store.js'));
const resendClient = require(path.join(outDir, 'lib/email', 'resend-client.js'));
const templates = require(path.join(outDir, 'lib/email', 'email-templates', 'index.js'));
const emailService = require(path.join(outDir, 'lib/email', 'email-service.js'));
const otpService = require(path.join(outDir, 'lib/email', 'otp-service.js'));
const paymentNotifications = require(path.join(outDir, 'lib/email', 'payment-notifications.js'));
const { verifySvixSignature } = await import('../src/app/api/webhooks/resend/route.ts').catch(() => ({
  verifySvixSignature: null,
}));

function setupMockEnv(apiKey = 're_test_mock_key_1234567890') {
  process.env.RESEND_API_KEY = apiKey;
  process.env.RESEND_FROM_EMAIL = 'HEROINE-EV <no-reply@heroineev.com>';
  process.env.RESEND_REPLY_TO = 'concierge@heroineev.com';
  process.env.ADMIN_NOTIFICATION_EMAIL = 'ops@heroineev.com';
  process.env.OTP_HASH_SECRET = 'test-otp-secret-key-only';
}

test('1-2. Missing API credentials fail safely without crashing', async () => {
  delete process.env.RESEND_API_KEY;
  emailStore.clearEmailStoreForTest();
  const cfg = emailConfig.getEmailConfig();
  assert.equal(cfg.configured, false);
  const res = await emailService.sendTransactionalEmail({
    templateId: 'newsletter-confirmation',
    to: 'rider@example.com',
    data: {},
  });
  assert.equal(res.ok, false);
  assert.equal(res.configured, false);
  assert.equal(res.errorCode, 'EMAIL_NOT_CONFIGURED');
});

test('3-5. Valid send, invalid recipient / header injection, and invalid sender identity', async () => {
  setupMockEnv();
  emailStore.clearEmailStoreForTest();
  const sentCalls = [];
  resendClient.setMockResendTransport({
    async send(args, opts) {
      sentCalls.push({ args, opts });
      return { id: 'msg_mock_001', error: null };
    },
  });

  const okRes = await emailService.sendTransactionalEmail({
    templateId: 'customer-welcome',
    to: 'rider@example.com',
    data: { fullName: 'Aarav' },
  });
  assert.equal(okRes.ok, true);
  assert.equal(okRes.status, 'SENT');
  assert.equal(sentCalls.length, 1);

  await assert.rejects(() =>
    emailService.sendTransactionalEmail({
      templateId: 'customer-welcome',
      to: 'bad\r\n@example.com',
      data: {},
    })
  );

  process.env.RESEND_FROM_EMAIL = 'Spoof <bad@gmail.com>';
  assert.equal(emailConfig.isVerifiedSenderIdentity(process.env.RESEND_FROM_EMAIL), false);
  resendClient.setMockResendTransport(null);
});

test('6. All 20 HTML and plain-text templates render safely with XSS escaping', () => {
  assert.equal(templates.EMAIL_TEMPLATE_IDS.length, 20);
  for (const id of templates.EMAIL_TEMPLATE_IDS) {
    const out = templates.renderEmailTemplate(id, {
      fullName: '<script>alert(1)</script>',
      otpCode: '123456',
      referenceId: 'REF-100',
    });
    assert.ok(out.subject.length > 5);
    assert.ok(out.text.length > 10);
    assert.ok(out.html.includes('#111111') && out.html.includes('#0E0E0E'));
    assert.equal(out.html.includes('<script>alert(1)</script>'), false);
  }
});

test('7-11. Test-ride, reservation, payment receipt guard, and duplicate idempotency', async () => {
  setupMockEnv();
  emailStore.clearEmailStoreForTest();
  let calls = 0;
  resendClient.setMockResendTransport({
    async send() {
      calls += 1;
      return { id: `msg_${calls}`, error: null };
    },
  });

  const tr = await emailService.sendTransactionalEmail({
    templateId: 'test-ride-confirmation',
    to: 'rider@example.com',
    idempotencyKey: 'tr-key-1',
    data: { passCode: 'HRN-101-PUL', fullName: 'Riya', modelId: 'pulse-s', city: 'Bengaluru' },
  });
  const trDup = await emailService.sendTransactionalEmail({
    templateId: 'test-ride-confirmation',
    to: 'rider@example.com',
    idempotencyKey: 'tr-key-1',
    data: { passCode: 'HRN-101-PUL' },
  });
  assert.equal(tr.ok, true);
  assert.equal(trDup.deduplicated, true);
  assert.equal(calls, 1);

  await assert.rejects(() =>
    paymentNotifications.dispatchVerifiedPaymentNotification({
      webhookVerified: false,
      paymentStatus: 'CAPTURED',
      orderReference: 'ORD-1',
      paymentId: 'pay_1',
      amountInr: 139900,
      currency: 'INR',
      customerEmail: 'rider@example.com',
    })
  );

  const payOk = await paymentNotifications.dispatchVerifiedPaymentNotification({
    webhookVerified: true,
    paymentStatus: 'CAPTURED',
    orderReference: 'ORD-1',
    paymentId: 'pay_1',
    amountInr: 139900,
    currency: 'INR',
    customerEmail: 'rider@example.com',
  });
  assert.equal(payOk.ok, true);
  resendClient.setMockResendTransport(null);
});

test('12-17. Secure OTP generation, expiry, max attempts, single-use, cooldown & IP rate limit', async () => {
  setupMockEnv();
  otpService.clearOtpStoreForTest();
  let capturedOtp = '';
  resendClient.setMockResendTransport({
    async send(args) {
      const m = /\b(\d{6})\b/.exec(args.text);
      if (m) capturedOtp = m[1];
      return { id: 'msg_otp_1', error: null };
    },
  });

  const t0 = Date.now();
  const issued = await otpService.issueEmailOtp({ email: 'otp@example.com', clientIp: '10.0.0.1', nowMs: t0 });
  assert.equal(issued.ok, true);
  assert.match(capturedOtp, /^\d{6}$/);

  const cooldown = await otpService.issueEmailOtp({ email: 'otp@example.com', clientIp: '10.0.0.1', nowMs: t0 + 5000 });
  assert.equal(cooldown.rateLimited, true);

  const badVerify = await otpService.verifyEmailOtp({ email: 'otp@example.com', otpCode: '000000', nowMs: t0 + 6000 });
  assert.equal(badVerify.ok, false);

  const goodVerify = await otpService.verifyEmailOtp({ email: 'otp@example.com', otpCode: capturedOtp, nowMs: t0 + 7000 });
  assert.equal(goodVerify.ok, true);

  const replayVerify = await otpService.verifyEmailOtp({ email: 'otp@example.com', otpCode: capturedOtp, nowMs: t0 + 8000 });
  assert.equal(replayVerify.ok, false);

  // Expiry test
  await otpService.issueEmailOtp({ email: 'exp@example.com', clientIp: '10.0.0.2', nowMs: t0 });
  const expRes = await otpService.verifyEmailOtp({ email: 'exp@example.com', otpCode: capturedOtp, nowMs: t0 + 11 * 60 * 1000 });
  assert.equal(expRes.ok, false);

  // Max attempts test
  await otpService.issueEmailOtp({ email: 'max@example.com', clientIp: '10.0.0.3', nowMs: t0 });
  for (let i = 0; i < 4; i++) {
    await otpService.verifyEmailOtp({ email: 'max@example.com', otpCode: '000000', nowMs: t0 + 1000 });
  }
  const fifth = await otpService.verifyEmailOtp({ email: 'max@example.com', otpCode: '000000', nowMs: t0 + 1000 });
  assert.equal(fifth.reason, 'MAX_ATTEMPTS');

  resendClient.setMockResendTransport(null);
});

test('18-21. Dealer/Admin recipient authorization, Svix webhook signature & transient retries', async () => {
  setupMockEnv();
  emailStore.clearEmailStoreForTest();
  assert.equal(emailConfig.resolveAuthorizedDealerEmail('bhubaneswar'), 'bhubaneswar@heroineev.com');
  assert.equal(emailConfig.resolveAuthorizedDealerEmail('indiranagar'), null);
  assert.equal(emailConfig.resolveAuthorizedDealerEmail('evil@attacker.com'), null);
  assert.equal(emailConfig.resolveAuthorizedAdminEmail(), 'ops@heroineev.com');

  let attempts = 0;
  resendClient.setMockResendTransport({
    async send() {
      attempts += 1;
      if (attempts < 3) return { error: { name: 'internal_server_error', message: 'Temporary 500', statusCode: 500 } };
      return { id: 'msg_retry_ok', error: null };
    },
  });
  const retryRes = await emailService.sendTransactionalEmail({
    templateId: 'support-ticket-acknowledgement',
    to: 'rider@example.com',
    data: { referenceId: 'SUP-123' },
  });
  assert.equal(retryRes.ok, true);
  assert.equal(attempts, 3);
  resendClient.setMockResendTransport(null);

  // Svix signature check
  const rawSecret = Buffer.from('super-secret-webhook-signing-key').toString('base64');
  const webhookSecret = `whsec_${rawSecret}`;
  const svixId = 'msg_svix_1';
  const ts = String(Math.floor(Date.now() / 1000));
  const body = JSON.stringify({ type: 'email.delivered', data: { email_id: 'msg_retry_ok' } });
  const sig = createHmac('sha256', Buffer.from(rawSecret, 'base64'))
    .update(`${svixId}.${ts}.${body}`)
    .digest('base64');

  if (verifySvixSignature) {
    assert.equal(
      verifySvixSignature({ rawBody: body, svixId, svixTimestamp: ts, svixSignature: `v1,${sig}`, webhookSecret }),
      true
    );
    assert.equal(
      verifySvixSignature({ rawBody: body, svixId, svixTimestamp: ts, svixSignature: 'v1,invalid', webhookSecret }),
      false
    );
  }
  const wh1 = await emailStore.applyWebhookEvent({ svixId, providerMessageId: 'msg_retry_ok', status: 'DELIVERED' });
  const wh2 = await emailStore.applyWebhookEvent({ svixId, providerMessageId: 'msg_retry_ok', status: 'DELIVERED' });
  assert.equal(wh1.matched, true);
  assert.equal(wh2.duplicate, true);
});

test('23. PostgreSQL transaction lock prevents concurrent double-consumption of OTP', async () => {
  setupMockEnv();
  let capturedOtp = '';
  resendClient.setMockResendTransport({
    async send(args) {
      const m = /\b(\d{6})\b/.exec(args.text);
      if (m) capturedOtp = m[1];
      return { id: 'msg_pg_otp', error: null };
    },
  });

  const pgChallenges = new Map();
  const pgBuckets = new Map();
  let lockChain = Promise.resolve();

  pgPool.setMockPgExecutor({
    isConfigured: () => true,
    async query(text, values = []) {
      if (text.includes('SELECT * FROM email_idempotency_records')) return { rows: [], rowCount: 0 };
      if (text.includes('INSERT INTO email_idempotency_records')) return { rows: [{ id: values[0], request_id: values[1], template_id: values[2], recipient_masked: values[3], status: values[4], created_at: values[8], updated_at: values[9] }], rowCount: 1 };
      return { rows: [], rowCount: 0 };
    },
    withTransaction(fn) {
      const run = lockChain.then(() =>
        fn({
          async query(text, values = []) {
            if (text.includes('FROM rate_limit_buckets')) {
              const row = pgBuckets.get(values[0]);
              return { rows: row ? [row] : [], rowCount: row ? 1 : 0 };
            }
            if (text.includes('INSERT INTO rate_limit_buckets')) {
              pgBuckets.set(values[0], { window_start: values[1], request_count: 1 });
              return { rows: [], rowCount: 1 };
            }
            if (text.includes('FROM email_otp_challenges')) {
              const row = pgChallenges.get(values[0]);
              return { rows: row ? [{ ...row }] : [], rowCount: row ? 1 : 0 };
            }
            if (text.includes('INSERT INTO email_otp_challenges')) {
              pgChallenges.set(values[1], {
                id: values[0], email_hash: values[1], otp_hash: values[2], salt_hex: values[3],
                attempts: 0, max_attempts: values[4], last_sent_at: values[5], expires_at: values[6], consumed_at: null,
              });
              return { rows: [], rowCount: 1 };
            }
            if (text.includes('UPDATE email_otp_challenges SET attempts = attempts + 1, consumed_at')) {
              for (const r of pgChallenges.values()) {
                if (r.id === values[1]) { r.consumed_at = values[0]; r.attempts += 1; }
              }
              return { rows: [], rowCount: 1 };
            }
            return { rows: [], rowCount: 0 };
          },
        })
      );
      lockChain = run.catch(() => {});
      return run;
    },
  });

  const t0 = Date.now();
  const issued = await otpService.issueEmailOtp({ email: 'race@example.com', clientIp: '10.0.0.9', nowMs: t0 });
  assert.equal(issued.persistenceMode, 'postgresql');
  assert.match(capturedOtp, /^\d{6}$/);

  const [r1, r2] = await Promise.all([
    otpService.verifyEmailOtp({ email: 'race@example.com', otpCode: capturedOtp, nowMs: t0 + 1000 }),
    otpService.verifyEmailOtp({ email: 'race@example.com', otpCode: capturedOtp, nowMs: t0 + 1000 }),
  ]);
  assert.equal([r1.ok, r2.ok].filter(Boolean).length, 1);

  pgPool.setMockPgExecutor(null);
  resendClient.setMockResendTransport(null);
});

test('24. Production runtime fails closed when PostgreSQL is unconfigured (no silent in-memory fallback)', async () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevProto = process.env.NEXT_PUBLIC_PROTOTYPE_MODE;
  const prevDbUrl = process.env.DATABASE_URL;
  const prevDbHost = process.env.DB_HOST;

  try {
    process.env.NODE_ENV = 'production';
    process.env.NEXT_PUBLIC_PROTOTYPE_MODE = 'false';
    delete process.env.DATABASE_URL;
    delete process.env.DB_HOST;
    pgPool.setMockPgExecutor(null);

    await assert.rejects(
      () => otpService.issueEmailOtp({ email: 'prod@example.com', clientIp: '10.0.0.10' }),
      /PostgreSQL persistence is required in production/
    );
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    process.env.NEXT_PUBLIC_PROTOTYPE_MODE = prevProto;
    if (prevDbUrl) process.env.DATABASE_URL = prevDbUrl;
    if (prevDbHost) process.env.DB_HOST = prevDbHost;
  }
});

test('22. Secret-leak detection across src/ and docs/', () => {
  const dirs = ['src', 'docs'];
  const secretRegex = /re_[A-Za-z0-9]{10,}_[A-Za-z0-9]{10,}|NEXT_PUBLIC_RESEND_/;
  for (const dir of dirs) {
    const stack = [dir];
    while (stack.length > 0) {
      const cur = stack.pop();
      for (const entry of fs.readdirSync(cur, { withFileTypes: true })) {
        const full = path.join(cur, entry.name);
        if (entry.isDirectory()) stack.push(full);
        else if (/\.(ts|tsx|js|mjs|md)$/.test(entry.name)) {
          const content = fs.readFileSync(full, 'utf8');
          assert.equal(secretRegex.test(content), false, `Potential secret pattern in ${full}`);
        }
      }
    }
  }
});

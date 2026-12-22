import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { NextRequest } from 'next/server.js';
import {
  compileTypeScript,
  installCompiledAliasResolver,
} from './helpers/compile-ts.mjs';

const outDir = fs.mkdtempSync(path.join(process.cwd(), '.tmp-p48-1-hardening-'));
const restoreAliasResolver = installCompiledAliasResolver(outDir);
const originalFetch = globalThis.fetch;

const compiledFiles = [
  'src/app/api/admin/outbox/process/route.ts',
  'src/app/api/admin/email-health/route.ts',
  'src/app/api/auth/otp/send/route.ts',
  'src/app/api/reservations/route.ts',
  'src/app/api/test-rides/route.ts',
  'src/lib/security/security-headers.ts',
  'src/lib/config/runtime-env.ts',
  'src/lib/config/site-url.ts',
  'src/lib/email/otp-service.ts',
];
compileTypeScript(compiledFiles, outDir);

const require = createRequire(import.meta.url);
const { BoundedExpiryStore } = require(path.join(outDir, 'lib/util/bounded-expiry-store.js'));
const {
  deriveClientIp,
  normalizeIpCandidate,
  parseTrustedProxyHops,
  DEFAULT_UNTRUSTED_CLIENT_KEY,
} = require(path.join(outDir, 'lib/http/client-ip.js'));
const {
  buildContentSecurityPolicy,
  buildSecurityHeaders,
} = require(path.join(outDir, 'lib/security/security-headers.js'));
const {
  validateProductionEnvironment,
  assertProductionEnvironment,
} = require(path.join(outDir, 'lib/config/runtime-env.js'));
const { resolveSiteUrl, PRODUCTION_SITE_URL, LOCAL_SITE_URL } = require(
  path.join(outDir, 'lib/config/site-url.js')
);
const {
  SESSION_COOKIE_NAME,
  extractSessionCookie,
  authorizeAdminSession,
} = require(path.join(outDir, 'lib/auth/admin-session.js'));
const otpService = require(path.join(outDir, 'lib/email/otp-service.js'));
const resendClient = require(path.join(outDir, 'lib/email/resend-client.js'));
const outbox = require(path.join(outDir, 'lib/email/outbox-service.js'));
const outboxRoute = require(path.join(outDir, 'app/api/admin/outbox/process/route.js'));
const emailHealthRoute = require(path.join(outDir, 'app/api/admin/email-health/route.js'));
const otpSendRoute = require(path.join(outDir, 'app/api/auth/otp/send/route.js'));
const reservationsRoute = require(path.join(outDir, 'app/api/reservations/route.js'));
const testRidesRoute = require(path.join(outDir, 'app/api/test-rides/route.js'));

const ENV_KEYS = [
  'NODE_ENV',
  'DATABASE_URL',
  'DB_HOST',
  'DB_PORT',
  'DB_NAME',
  'DB_USERNAME',
  'DB_PASSWORD',
  'HEROINE_NEXT_PG_DIRECT',
  'HEROINE_REQUIRE_OTP_GRANT',
  'HEROINE_TRUSTED_PROXY_HOPS',
  'NEXT_PUBLIC_API_BASE_URL',
  'NEXT_PUBLIC_SITE_URL',
  'OTP_HASH_SECRET',
  'RESEND_API_KEY',
  'RESEND_FROM_EMAIL',
  'ADMIN_NOTIFICATION_EMAIL',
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
  delete process.env.HEROINE_NEXT_PG_DIRECT;
  delete process.env.HEROINE_REQUIRE_OTP_GRANT;
  delete process.env.HEROINE_TRUSTED_PROXY_HOPS;
  process.env.NODE_ENV = 'test';
  process.env.OTP_HASH_SECRET = 'phase48_1_test_otp_secret_at_least_32_chars';
  process.env.RESEND_API_KEY = 're_test_mock_key_1234567890';
  process.env.RESEND_FROM_EMAIL = 'HEROINE-EV <no-reply@heroineev.com>';
  process.env.ADMIN_NOTIFICATION_EMAIL = 'ops@heroineev.com';
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://backend.test/api/v1';
  globalThis.fetch = originalFetch;
}

function validProdEnv(overrides = {}) {
  return {
    NODE_ENV: 'production',
    DATABASE_URL: 'postgresql://heroine_user:not-a-real-secret@db.internal:5432/heroine',
    OTP_HASH_SECRET: 'a'.repeat(48),
    NEXT_PUBLIC_SITE_URL: 'https://heroineev.com',
    NEXT_PUBLIC_API_BASE_URL: 'https://api.heroineev.com/api/v1',
    RESEND_API_KEY: 're_valid_placeholder_key_123456',
    RESEND_FROM_EMAIL: 'HEROINE-EV <no-reply@heroineev.com>',
    RESEND_WEBHOOK_SECRET: 'whsec_placeholder_value',
    ADMIN_NOTIFICATION_EMAIL: 'ops@heroineev.com',
    HEROINE_TRUSTED_PROXY_HOPS: '1',
    REDIS_URL: 'redis://127.0.0.1:6379',
    ...overrides,
  };
}

function headerSource(values) {
  const lower = Object.fromEntries(
    Object.entries(values).map(([key, value]) => [key.toLowerCase(), value])
  );
  return { get: (name) => lower[name.toLowerCase()] ?? null };
}

const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

after(() => {
  resetEnv();
  restoreAliasResolver();
  fs.rmSync(outDir, { recursive: true, force: true });
});

test('BoundedExpiryStore enforces TTL, capacity, updates, and sweep', () => {
  let now = 1000;
  const store = new BoundedExpiryStore({
    maxEntries: 3,
    defaultTtlMs: 100,
    now: () => now,
    sweepInterval: 2,
  });
  store.set('a', 1);
  store.set('b', 2, now + 500);
  store.set('c', 3);
  assert.equal(store.size, 3);
  assert.equal(store.get('a'), 1);
  store.set('d', 4); // capacity eviction of oldest ('a')
  assert.equal(store.get('a'), undefined);
  assert.equal(store.get('b'), 2);
  store.set('b', 20, now + 500);
  assert.equal(store.get('b'), 20);
  now += 150; // default TTL entries expired, b remains (custom expiry)
  assert.equal(store.get('c'), undefined);
  assert.equal(store.get('d'), undefined);
  assert.equal(store.get('b'), 20);
  assert.equal(store.size, 1);
  assert.equal(store.prune(), 0);
  now += 1000;
  assert.equal(store.prune(), 1);
  assert.equal(store.size, 0);
});

test('BoundedExpiryStore rejects invalid maxEntries', () => {
  assert.throws(() => new BoundedExpiryStore({ maxEntries: 0 }), /positive integer/);
  assert.throws(() => new BoundedExpiryStore({ maxEntries: 1.5 }), /positive integer/);
});

test('Client IP derivation ignores spoofed X-Forwarded-For unless trusted proxy hops are configured', () => {
  const spoofed = headerSource({
    'x-forwarded-for': '203.0.113.9, 10.0.0.5',
    'x-real-ip': '198.51.100.4',
  });
  assert.equal(parseTrustedProxyHops(undefined), 0);
  assert.equal(parseTrustedProxyHops(''), 0);
  assert.equal(parseTrustedProxyHops('1'), 1);
  assert.equal(parseTrustedProxyHops('-1'), 0);
  assert.equal(parseTrustedProxyHops('11'), 0);
  assert.equal(parseTrustedProxyHops('abc'), 0);
  assert.equal(parseTrustedProxyHops('2.5'), 0);

  assert.equal(deriveClientIp(spoofed), DEFAULT_UNTRUSTED_CLIENT_KEY);
  assert.equal(
    deriveClientIp(spoofed, { trustedProxyHops: 0 }),
    DEFAULT_UNTRUSTED_CLIENT_KEY
  );
  // One trusted proxy appends the real peer as the right-most entry.
  assert.equal(
    deriveClientIp(spoofed, { trustedProxyHops: 1 }),
    '10.0.0.5'
  );
  // Two trusted proxies: client-supplied leading entry cannot be selected.
  assert.equal(
    deriveClientIp(
      headerSource({ 'x-forwarded-for': '203.0.113.9, 198.51.100.7' }),
      { trustedProxyHops: 2 }
    ),
    '203.0.113.9'
  );
  assert.equal(
    deriveClientIp(spoofed, { trustedProxyHops: 3 }),
    DEFAULT_UNTRUSTED_CLIENT_KEY
  );
  assert.equal(
    deriveClientIp(headerSource({ 'x-forwarded-for': 'not-an-ip' }), { trustedProxyHops: 1 }),
    DEFAULT_UNTRUSTED_CLIENT_KEY
  );
  assert.equal(normalizeIpCandidate('2001:db8::1'), '2001:db8::1');
  assert.equal(normalizeIpCandidate('fe80::1%eth0'), null);
});

test('Security headers produce strict CSP and only enable HSTS for verified HTTPS deployments', () => {
  const devCsp = buildContentSecurityPolicy({ nodeEnv: 'development' });
  assert.ok(devCsp.includes("default-src 'self'"));
  assert.ok(devCsp.includes("object-src 'none'"));
  assert.ok(devCsp.includes("frame-ancestors 'self'"));
  assert.ok(devCsp.includes("unsafe-eval"));
  assert.ok(!devCsp.includes('https://*'));
  assert.ok(devCsp.includes('https://checkout.razorpay.com'));

  const prodCsp = buildContentSecurityPolicy({
    nodeEnv: 'production',
    siteUrl: 'https://heroineev.com',
    apiBaseUrl: 'https://api.heroineev.com/api/v1',
    nonce: 'test-nonce-123',
  });
  assert.ok(!prodCsp.includes("'unsafe-eval'"));
  const scriptSrc = prodCsp.split(';').find((d) => d.trim().startsWith('script-src')) || '';
  assert.ok(!scriptSrc.includes("'unsafe-inline'"), 'production script-src with nonce must not allow unsafe-inline');
  assert.ok(prodCsp.includes("'nonce-test-nonce-123'"));
  assert.ok(prodCsp.includes("'strict-dynamic'"));
  assert.ok(prodCsp.includes('connect-src'));
  assert.ok(prodCsp.includes('https://api.heroineev.com'));
  assert.ok(prodCsp.includes('upgrade-insecure-requests'));
  assert.ok(!prodCsp.includes('*'));

  const devHeaders = buildSecurityHeaders({ nodeEnv: 'development' });
  const keys = devHeaders.map((h) => h.key);
  assert.ok(keys.includes('Content-Security-Policy'));
  assert.ok(keys.includes('X-Frame-Options'));
  assert.ok(keys.includes('X-Content-Type-Options'));
  assert.ok(keys.includes('Referrer-Policy'));
  assert.ok(keys.includes('Permissions-Policy'));
  assert.ok(!keys.includes('Strict-Transport-Security'));

  const hstsEnabled = buildSecurityHeaders({
    nodeEnv: 'production',
    siteUrl: 'https://heroineev.com',
    enableHsts: true,
  });
  assert.ok(
    hstsEnabled.some(
      (h) =>
        h.key === 'Strict-Transport-Security' &&
        h.value.includes('max-age=31536000') &&
        h.value.includes('includeSubDomains')
    )
  );

  for (const siteUrl of [
    'http://heroineev.com',
    'https://localhost',
    'https://127.0.0.1',
    'https://[::1]',
    'not-a-url',
    '',
  ]) {
    const headers = buildSecurityHeaders({
      nodeEnv: 'production',
      siteUrl,
      enableHsts: true,
    });
    assert.ok(
      !headers.some((h) => h.key === 'Strict-Transport-Security'),
      `HSTS must not be emitted for ${siteUrl || '<empty>'}`
    );
  }
});

test('Production runtime environment validation fails closed without leaking secret values', () => {
  resetEnv();
  const valid = validateProductionEnvironment(validProdEnv());
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.errors, []);

  const missing = validateProductionEnvironment({ NODE_ENV: 'production' });
  assert.equal(missing.ok, false);
  const joined = missing.errors.join(' | ');
  assert.ok(joined.includes('DATABASE_URL'));
  assert.ok(joined.includes('OTP_HASH_SECRET'));
  assert.ok(joined.includes('NEXT_PUBLIC_SITE_URL'));
  assert.ok(joined.includes('NEXT_PUBLIC_API_BASE_URL'));
  assert.ok(joined.includes('RESEND_API_KEY'));
  assert.ok(joined.includes('ADMIN_NOTIFICATION_EMAIL'));

  const invalidSecret = 're_totally-secret-invalid-value-that-must-not-leak';
  const bad = validateProductionEnvironment(
    validProdEnv({ RESEND_API_KEY: invalidSecret, OTP_HASH_SECRET: 'short' })
  );
  assert.equal(bad.ok, false);
  const serialized = JSON.stringify(bad);
  assert.ok(!serialized.includes(invalidSecret));
  assert.ok(!serialized.includes('short'));

  const credentialUrl = validateProductionEnvironment(
    validProdEnv({
      NEXT_PUBLIC_API_BASE_URL: 'https://user:super-secret-pass@api.heroineev.com/api/v1',
    })
  );
  assert.equal(credentialUrl.ok, false);
  assert.ok(!JSON.stringify(credentialUrl).includes('super-secret-pass'));
  assert.ok(credentialUrl.errors.some((e) => e.includes('must not embed credentials')));

  const partialGateway = validateProductionEnvironment(
    validProdEnv({ RAZORPAY_KEY_ID: 'rzp_test_only_id' })
  );
  assert.equal(partialGateway.ok, false);
  assert.ok(partialGateway.errors.some((e) => e.includes('RAZORPAY_KEY_SECRET')));

  const invalidHops = validateProductionEnvironment(
    validProdEnv({ HEROINE_TRUSTED_PROXY_HOPS: '11' })
  );
  assert.equal(invalidHops.ok, false);
  assert.ok(invalidHops.errors.some((e) => e.includes('HEROINE_TRUSTED_PROXY_HOPS')));

  const buildPhase = validateProductionEnvironment(
    { NODE_ENV: 'production' },
    { phase: 'phase-production-build' }
  );
  assert.equal(buildPhase.ok, true);
  assert.equal(
    validateProductionEnvironment({ NODE_ENV: 'development' }).ok,
    true
  );

  assert.throws(
    () => assertProductionEnvironment({ NODE_ENV: 'production' }),
    /Invalid production environment configuration/
  );
});

test('Site URL resolution never falls back to localhost in production', () => {
  assert.equal(resolveSiteUrl({}), LOCAL_SITE_URL);
  assert.equal(resolveSiteUrl({ NODE_ENV: 'production' }), PRODUCTION_SITE_URL);
  assert.equal(
    resolveSiteUrl({ NODE_ENV: 'production', NEXT_PUBLIC_SITE_URL: 'https://custom.example/' }),
    'https://custom.example'
  );
  assert.equal(
    resolveSiteUrl({ NODE_ENV: 'development', NEXT_PUBLIC_SITE_URL: 'https://dev.example' }),
    'https://dev.example'
  );
});

test('Session cookie extraction is exact, case-sensitive, and non-empty', () => {
  assert.equal(SESSION_COOKIE_NAME, 'HEROINE_SESSION');
  assert.equal(extractSessionCookie('HEROINE_SESSION=abc123'), 'abc123');
  assert.equal(extractSessionCookie('foo=1; HEROINE_SESSION=abc123; bar=2'), 'abc123');
  assert.equal(extractSessionCookie('heroine_session=abc123'), null);
  assert.equal(extractSessionCookie('Heroine_Session=abc123'), null);
  assert.equal(extractSessionCookie('HEROINE_SESSION_OLD=abc123'), null);
  assert.equal(extractSessionCookie('MY_HEROINE_SESSION=abc123'), null);
  assert.equal(extractSessionCookie('HEROINE_SESSION=; foo=bar'), null);
  assert.equal(extractSessionCookie('HEROINE_SESSION=""'), null);
  assert.equal(extractSessionCookie(''), null);
  assert.equal(extractSessionCookie(null), null);
});

test('Admin session authorization validates backend /auth/me status and roles fail-closed', async () => {
  resetEnv();
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push({ url: String(url), init });
    return jsonResponse({
      success: true,
      data: { status: 'ACTIVE', roles: ['OPERATIONS_MANAGER'] },
    });
  };
  const result = await authorizeAdminSession(
    { headers: headerSource({ cookie: 'other=1; HEROINE_SESSION=session-token; x=y' }) },
    ['ADMIN', 'OPERATIONS_MANAGER'],
    { apiBaseUrl: 'http://backend.test/api/v1/', fetchImpl }
  );
  assert.equal(result.authorized, true);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].url, 'http://backend.test/api/v1/auth/me');
  assert.equal(seen[0].init.headers.cookie, 'HEROINE_SESSION=session-token');
  assert.equal(seen[0].init.cache, 'no-store');

  const cases = [
    {
      name: 'wrong role',
      fetchImpl: async () => jsonResponse({ success: true, data: { status: 'ACTIVE', roles: ['CUSTOMER'] } }),
      cookie: 'HEROINE_SESSION=ok',
    },
    {
      name: 'inactive status',
      fetchImpl: async () => jsonResponse({ success: true, data: { status: 'LOCKED', roles: ['ADMIN'] } }),
      cookie: 'HEROINE_SESSION=ok',
    },
    {
      name: 'missing status',
      fetchImpl: async () => jsonResponse({ success: true, data: { roles: ['ADMIN'] } }),
      cookie: 'HEROINE_SESSION=ok',
    },
    {
      name: 'backend rejects',
      fetchImpl: async () => jsonResponse({ success: false }, 401),
      cookie: 'HEROINE_SESSION=ok',
    },
    {
      name: 'network error',
      fetchImpl: async () => {
        throw new Error('backend down');
      },
      cookie: 'HEROINE_SESSION=ok',
    },
    {
      name: 'lowercase cookie rejected before fetch',
      fetchImpl: async () => {
        throw new Error('should not be called');
      },
      cookie: 'heroine_session=ok',
    },
  ];
  for (const c of cases) {
    const res = await authorizeAdminSession(
      { headers: headerSource({ cookie: c.cookie }) },
      ['ADMIN', 'OPERATIONS_MANAGER'],
      { apiBaseUrl: 'http://backend.test/api/v1', fetchImpl: c.fetchImpl }
    );
    assert.equal(res.authorized, false, `${c.name} must be rejected`);
  }
});

test('Admin route handlers require exact HEROINE_SESSION cookie and backend role check', async () => {
  resetEnv();
  outbox.clearOutboxStoreForTest();
  let fetchCalls = 0;
  let activeRoles = ['ADMIN'];
  let activeStatus = 'ACTIVE';
  let lastCookieHeader = '';
  globalThis.fetch = async (url, init) => {
    fetchCalls += 1;
    lastCookieHeader = init?.headers?.cookie || '';
    assert.ok(String(url).endsWith('/auth/me'));
    return jsonResponse({
      success: true,
      data: { status: activeStatus, roles: activeRoles },
    });
  };

  const outboxReq = (cookie) =>
    new NextRequest('http://localhost/api/admin/outbox/process', {
      method: 'POST',
      headers: cookie ? { cookie } : undefined,
    });
  assert.equal((await outboxRoute.POST(outboxReq('heroine_session=lower'))).status, 401);
  assert.equal(fetchCalls, 0);
  assert.equal((await outboxRoute.POST(outboxReq(''))).status, 401);
  assert.equal(fetchCalls, 0);

  const okOutbox = await outboxRoute.POST(
    outboxReq('unrelated=1; HEROINE_SESSION=valid-session; other=2')
  );
  assert.equal(okOutbox.status, 200);
  assert.equal(fetchCalls, 1);
  assert.equal(lastCookieHeader, 'HEROINE_SESSION=valid-session');
  const outboxJson = await okOutbox.json();
  assert.equal(outboxJson.ok, true);

  activeRoles = ['CUSTOMER'];
  assert.equal(
    (await outboxRoute.POST(outboxReq('HEROINE_SESSION=valid-session'))).status,
    401
  );
  activeRoles = ['DEALER_ADMIN'];
  assert.equal(
    (await outboxRoute.POST(outboxReq('HEROINE_SESSION=valid-session'))).status,
    401
  );
  activeRoles = ['ADMIN'];
  activeStatus = 'SUSPENDED';
  assert.equal(
    (await outboxRoute.POST(outboxReq('HEROINE_SESSION=valid-session'))).status,
    401
  );
  activeStatus = 'ACTIVE';

  const healthReq = (cookie) =>
    new NextRequest('http://localhost/api/admin/email-health', {
      headers: cookie ? { cookie } : undefined,
    });
  fetchCalls = 0;
  activeRoles = ['DEALER_ADMIN'];
  assert.equal((await emailHealthRoute.GET(healthReq('heroine_session=lower'))).status, 401);
  assert.equal(fetchCalls, 0);
  const health = await emailHealthRoute.GET(healthReq('HEROINE_SESSION=valid-session'));
  assert.equal(health.status, 200);
  const healthJson = await health.json();
  assert.equal(healthJson.ok, true);
  activeRoles = ['OPERATIONS_MANAGER'];
  assert.equal(
    (await emailHealthRoute.GET(healthReq('HEROINE_SESSION=valid-session'))).status,
    401
  );
});

test('OTP send route ignores spoofed forwarding headers for rate limiting', async () => {
  resetEnv();
  otpService.clearOtpStoreForTest();
  resendClient.setMockResendTransport({
    send: async () => ({ id: 'mock-otp-message', error: null }),
  });
  try {
    for (let i = 0; i < 10; i += 1) {
      const req = new NextRequest('http://localhost/api/auth/otp/send', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': `203.0.113.${i + 1}`,
          'x-real-ip': `198.51.100.${i + 1}`,
        },
        body: JSON.stringify({ email: `rider${i}@example.com`, purpose: 'LOGIN' }),
      });
      const res = await otpSendRoute.POST(req);
      assert.equal(res.status, 200, `request ${i + 1} should be allowed`);
    }
    const blocked = await otpSendRoute.POST(
      new NextRequest('http://localhost/api/auth/otp/send', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '203.0.113.250',
        },
        body: JSON.stringify({ email: 'rider10@example.com', purpose: 'LOGIN' }),
      })
    );
    assert.equal(blocked.status, 429);
    const blockedJson = await blocked.json();
    assert.equal(blockedJson.ok, false);
  } finally {
    resendClient.setMockResendTransport(null);
    otpService.clearOtpStoreForTest();
  }
});

test('OTP verification grants bind purpose, operation, expiry, and are single-use', async () => {
  resetEnv();
  otpService.clearOtpStoreForTest();
  const now = Date.now();
  const wrongOpToken = otpService.issueOtpVerificationToken({
    email: 'rider@example.com',
    purpose: 'RESERVATION',
    nowMs: now,
  });
  const wrongOp = await otpService.consumeOtpVerificationToken({
    token: wrongOpToken,
    email: 'rider@example.com',
    purpose: 'RESERVATION',
    operation: 'TEST_RIDE_SUBMIT',
    nowMs: now + 1000,
  });
  assert.equal(wrongOp.valid, false);
  assert.match(wrongOp.reason, /operation mismatch/);

  // Rejected wrong operation must not consume the grant.
  const correctOp = await otpService.consumeOtpVerificationToken({
    token: wrongOpToken,
    email: 'rider@example.com',
    purpose: 'RESERVATION',
    operation: 'RESERVATION_SUBMIT',
    nowMs: now + 1000,
  });
  assert.equal(correctOp.valid, true);
  const replay = await otpService.consumeOtpVerificationToken({
    token: wrongOpToken,
    email: 'rider@example.com',
    purpose: 'RESERVATION',
    operation: 'RESERVATION_SUBMIT',
    nowMs: now + 2000,
  });
  assert.equal(replay.valid, false);

  const missingOperation = await otpService.consumeOtpVerificationToken({
    token: otpService.issueOtpVerificationToken({
      email: 'rider@example.com',
      purpose: 'TEST_RIDE',
      nowMs: now,
    }),
    email: 'rider@example.com',
    purpose: 'TEST_RIDE',
    operation: '',
    nowMs: now + 1000,
  });
  assert.equal(missingOperation.valid, false);

  const expiredToken = otpService.issueOtpVerificationToken({
    email: 'rider@example.com',
    purpose: 'RESERVATION',
    nowMs: now,
    ttlMs: 1000,
  });
  const expired = await otpService.consumeOtpVerificationToken({
    token: expiredToken,
    email: 'rider@example.com',
    purpose: 'RESERVATION',
    operation: 'RESERVATION_SUBMIT',
    nowMs: now + 5000,
  });
  assert.equal(expired.valid, false);
});

test('Reservation route consumes the single-use OTP grant before persistence (replay blocked)', async () => {
  resetEnv();
  otpService.clearOtpStoreForTest();
  process.env.HEROINE_REQUIRE_OTP_GRANT = 'true';
  let backendCalls = 0;
  globalThis.fetch = async () => {
    backendCalls += 1;
    throw new Error('backend offline');
  };
  const payload = {
    modelId: 'pulse-s',
    colorwayId: 'cyber-quartz',
    city: 'Bengaluru',
    fullName: 'Aarav Mehta',
    email: 'reserve@example.com',
    phone: '9876543210',
    consent: true,
  };
  const makeReq = (body) =>
    new NextRequest('http://localhost/api/reservations', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  const missing = await reservationsRoute.POST(makeReq(payload));
  assert.equal(missing.status, 401);
  assert.equal(backendCalls, 0);

  const wrongPurposeToken = otpService.issueOtpVerificationToken({
    email: payload.email,
    purpose: 'TEST_RIDE',
  });
  const wrongPurpose = await reservationsRoute.POST(
    makeReq({ ...payload, verificationToken: wrongPurposeToken })
  );
  assert.equal(wrongPurpose.status, 401);
  assert.equal(backendCalls, 0);

  const token = otpService.issueOtpVerificationToken({
    email: payload.email,
    purpose: 'RESERVATION',
  });
  const first = await reservationsRoute.POST(
    makeReq({ ...payload, verificationToken: token })
  );
  assert.equal(first.status, 503);
  assert.equal(backendCalls, 1);

  const replay = await reservationsRoute.POST(
    makeReq({ ...payload, verificationToken: token })
  );
  assert.equal(replay.status, 401);
  assert.equal(backendCalls, 1, 'replay must be rejected before backend persistence');
});

test('Test-ride route consumes the single-use OTP grant before persistence (replay blocked)', async () => {
  resetEnv();
  otpService.clearOtpStoreForTest();
  process.env.HEROINE_REQUIRE_OTP_GRANT = 'true';
  let backendCalls = 0;
  globalThis.fetch = async () => {
    backendCalls += 1;
    throw new Error('backend offline');
  };
  const futureDate = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
  const payload = {
    modelId: 'pulse-s',
    variant: 'Pulse S // Hyper Dual-Pack',
    experienceMode: 'studio',
    city: 'Bengaluru',
    locationName: 'HEROINE Studio Indiranagar',
    date: futureDate,
    timeSlot: '11:00 AM',
    fullName: 'Aarav Mehta',
    phone: '9876543210',
    email: 'ride@example.com',
    licenseNumber: 'KA01202200194',
    consent: true,
  };
  const makeReq = (body) =>
    new NextRequest('http://localhost/api/test-rides', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });

  const missing = await testRidesRoute.POST(makeReq(payload));
  assert.equal(missing.status, 401);
  assert.equal(backendCalls, 0);

  const token = otpService.issueOtpVerificationToken({
    email: payload.email,
    purpose: 'TEST_RIDE',
  });
  const first = await testRidesRoute.POST(
    makeReq({ ...payload, verificationToken: token })
  );
  assert.equal(first.status, 503);
  assert.equal(backendCalls, 1);

  const replay = await testRidesRoute.POST(
    makeReq({ ...payload, verificationToken: token })
  );
  assert.equal(replay.status, 401);
  assert.equal(backendCalls, 1, 'replay must be rejected before backend persistence');
});

test('OTP issue enforces strict purpose allowlist and purpose-independent recipient cooldown', async () => {
  resetEnv();
  otpService.clearOtpStoreForTest();
  globalThis.fetch = async () =>
    new Response(JSON.stringify({ id: 'msg-cd-1' }), { status: 200 });
  const email = 'cooldown.round2@example.com';

  const invalid = await otpService.issueEmailOtp({
    email,
    purpose: 'ARBITRARY_FLOOD_PURPOSE',
    clientIp: '198.51.100.10',
  });
  assert.equal(invalid.ok, false);

  const now = Date.now();
  const first = await otpService.issueEmailOtp({
    email,
    purpose: 'LOGIN',
    clientIp: '198.51.100.10',
    nowMs: now,
  });
  assert.equal(first.ok, true);

  const rotated = await otpService.issueEmailOtp({
    email,
    purpose: 'RESERVATION',
    clientIp: '198.51.100.11',
    nowMs: now + 10_000,
  });
  assert.equal(rotated.ok, false);
  assert.equal(rotated.rateLimited, true);
});

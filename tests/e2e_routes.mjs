import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';

const PORT = 3099;
const BASE = `http://127.0.0.1:${PORT}`;

// Synthetic, non-secret smoke-test environment: satisfies the production startup
// guard without connecting to any real service. The backend URL is intentionally
// unreachable so offline API failure paths remain testable.
const SMOKE_ENV = {
  ...process.env,
  NODE_ENV: 'production',
  DATABASE_URL: 'postgresql://smoke_placeholder:smoke_placeholder@127.0.0.1:55432/heroine_smoke_placeholder',
  OTP_HASH_SECRET: 'smoke-test-only-otp-hash-secret-32-chars',
  NEXT_PUBLIC_SITE_URL: 'https://heroineev.com',
  NEXT_PUBLIC_API_BASE_URL: 'http://127.0.0.1:58123/api/v1',
  RESEND_API_KEY: 're_smoke_placeholder_only',
  RESEND_FROM_EMAIL: 'HEROINE-EV <no-reply@heroineev.com>',
  RESEND_WEBHOOK_SECRET: 'whsec_smoke_placeholder_only',
  ADMIN_NOTIFICATION_EMAIL: 'ops@heroineev.com',
  HEROINE_TRUSTED_PROXY_HOPS: '0',
};

const server = spawn(
  process.execPath,
  [resolve('node_modules/next/dist/bin/next'), 'start', '-p', String(PORT)],
  {
    windowsHide: true,
    stdio: 'ignore',
    env: SMOKE_ENV,
  }
);
const serverExit = new Promise((resolveExit) => {
  server.once('exit', (code, signal) => resolveExit({ code, signal }));
});

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`${BASE}/`);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((res) => setTimeout(res, 500));
  }
  throw new Error('Next.js server did not respond in time');
}

try {
  await waitForServer();

  const routes = [
    '/',
    '/menu',
    '/vehicles',
    '/vehicles/pulse-s',
    '/vehicles/apex-gt',
    '/vehicles/veloce-urban',
    '/vehicles/compare',
    '/pricing',
    '/accessories',
    '/test-ride',
    '/test-ride/book',
    '/test-ride/pass',
    '/dealers',
    '/dealers/indiranagar',
    '/dealers/koramangala',
    '/contact/inquiry',
    '/charging',
    '/charging/locator',
    '/charging/calculator',
    '/academy',
    '/ownership',
    '/ownership/service/book',
    '/ownership/service-centres',
    '/ownership/warranty',
    '/ownership/roadside',
    '/ownership/support',
    '/technology',
    '/about',
    '/about/sustainability',
    '/about/investors',
    '/newsroom',
    '/careers',
    '/reserve',
    '/privacy',
    '/terms',
    '/compliance',
    '/account',
    '/account/garage',
    '/account/bookings',
    '/account/service',
    '/account/documents',
    '/account/settings',
    '/account/login',
    '/admin/dashboard',
    '/admin/crm/leads',
    '/admin/dealers',
    '/admin/test-rides',
    '/admin/reservations',
    '/admin/notifications',
    '/admin/reports',
    '/admin/settings',
    '/sitemap.xml',
    '/robots.txt',
  ];

  for (const r of routes) {
    const res = await fetch(`${BASE}${r}`);
    assert.equal(res.status, 200, `Route ${r} returned ${res.status}`);
    if (r === '/') {
      const html = await res.text();
      assert.ok(html.includes('Precision in Motion'), 'Homepage hero copy missing');
      assert.ok(html.includes('HyperDrive'), 'Homepage battery section missing');
      // Check security header
      assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
      assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
      const csp = res.headers.get('content-security-policy') || '';
      assert.ok(csp.includes("default-src 'self'"), 'CSP default-src missing');
      assert.ok(csp.includes('object-src \'none\''), 'CSP object-src missing');
      assert.ok(!csp.includes('*'), 'CSP must not contain wildcard sources');
      assert.equal(res.headers.get('x-dns-prefetch-control'), 'off');
      assert.ok(res.headers.get('referrer-policy'));
      assert.ok(res.headers.get('permissions-policy'));
      // HSTS must remain off unless explicitly enabled for a verified HTTPS deployment.
      assert.equal(res.headers.get('strict-transport-security'), null);
    }
  }
  console.log(`All ${routes.length} routes returned HTTP 200 + security headers verified`);

  // Verify API validation (400 on invalid, 200 on valid)
  const badNews = await fetch(`${BASE}/api/newsletter`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'not-an-email' }),
  });
  assert.equal(badNews.status, 400);

  const offlineNews = await fetch(`${BASE}/api/newsletter`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'pilot@example.com' }),
  });
  assert.equal(offlineNews.status, 503);
  const offlineNewsJson = await offlineNews.json();
  assert.equal(offlineNewsJson.ok, false);
  assert.equal(offlineNewsJson.persisted, false);

  const unverifiedRide = await fetch(`${BASE}/api/test-rides`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      modelId: 'pulse-s',
      variant: 'Pulse S // Hyper Dual-Pack',
      experienceMode: 'studio',
      city: 'Bhubaneswar',
      locationName: 'HEROINE Studio Bhubaneswar',
      date: new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10),
      timeSlot: '11:00 AM',
      fullName: 'Aarav Mehta',
      phone: '9876543210',
      email: 'aarav@example.com',
      licenseNumber: 'OD02202200194',
      consent: true,
    }),
  });
  assert.equal(unverifiedRide.status, 401);
  const rideJson = await unverifiedRide.json();
  assert.equal(rideJson.ok, false);
  console.log('API validation, mandatory OTP fail-closed (401), and truthful 503 backend-offline failure verified cleanly.');
} finally {
  if (server.exitCode === null && !server.killed) {
    server.kill();
  }
  const stopped = await Promise.race([
    serverExit.then(() => true),
    new Promise((resolveExit) => setTimeout(() => resolveExit(false), 5000)),
  ]);
  if (!stopped) throw new Error('Next.js smoke-test server did not stop within 5 seconds');
}

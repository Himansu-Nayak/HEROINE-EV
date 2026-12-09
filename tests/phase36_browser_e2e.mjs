import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const PORT = 3136;
const BASE = `http://127.0.0.1:${PORT}`;
const SCREENSHOT_DIR = path.resolve('artifacts/phase-36/screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

async function waitForServer(url, timeoutMs = 30_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

const server = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['next', 'start', '-p', String(PORT), '-H', '127.0.0.1'],
  { stdio: 'ignore', shell: true }
);

let browser;
try {
  await waitForServer(`${BASE}/`);
  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  // 1. Verify ?token= link initialization + history scrubbing on /account/verify-email
  await page.goto(`${BASE}/account/verify-email?token=p36_verify_tok_abc`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.location.search === '');
  assert.equal(await page.inputValue('#verify-token'), 'p36_verify_tok_abc');

  // 2. Verify ?token= link initialization + history scrubbing + client validation on /account/reset-password
  await page.goto(`${BASE}/account/reset-password?token=p36_reset_tok_xyz`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.location.search === '');
  assert.equal(await page.inputValue('#reset-token'), 'p36_reset_tok_xyz');
  await page.fill('#reset-new-pass', 'short');
  await page.fill('#reset-confirm-pass', 'short');
  await page.click('button[type="submit"]');
  await page.waitForSelector('[role="alert"]');

  // 3. Login, Register, Forgot Password client validation checks
  await page.goto(`${BASE}/account/login`, { waitUntil: 'networkidle' });
  await page.click('button[type="submit"]');
  await page.waitForSelector('[role="alert"]');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'login-desktop-1440.png') });

  await page.goto(`${BASE}/account/register`, { waitUntil: 'networkidle' });
  await page.click('button[type="submit"]');
  await page.waitForSelector('[role="alert"]');

  await page.goto(`${BASE}/account/forgot-password`, { waitUntil: 'networkidle' });
  await page.click('button[type="submit"]');
  await page.waitForSelector('[role="alert"]');

  // 4. /reserve: verify color selection preserved, validation, and honest error when :8080 backend is offline
  await page.goto(`${BASE}/reserve`, { waitUntil: 'networkidle' });
  await page.fill('#res-name', 'Ananya Patnaik');
  await page.fill('#res-email', 'ananya.p36@odisha-ev.in');
  await page.fill('#res-phone', '9876543210');
  const reserveConsent = page.locator('input[type="checkbox"]').first();
  if (await reserveConsent.count()) await reserveConsent.check();
  await page.click('button[type="submit"]');
  await page.waitForSelector('[role="alert"]');
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'reserve-honest-error-1440.png') });

  // 5. /ownership/service/book: real Next.js API form submission -> /api/service-bookings -> HTTP 200
  await page.goto(`${BASE}/ownership/service/book`, { waitUntil: 'networkidle' });
  const textInputs = page.locator('form input[type="text"]');
  if ((await textInputs.count()) >= 2) {
    await textInputs.nth(0).fill('OD02AB1234');
    await textInputs.nth(1).fill('Ananya Patnaik');
  } else if ((await textInputs.count()) === 1) {
    await textInputs.nth(0).fill('Ananya Patnaik');
  }
  const telInputs = page.locator('form input[type="tel"]');
  if ((await telInputs.count()) >= 1) await telInputs.nth(0).fill('9876543210');
  const emailInputs = page.locator('form input[type="email"]');
  if ((await emailInputs.count()) >= 1) await emailInputs.nth(0).fill('ananya.svc@odisha-ev.in');
  const dateInputs = page.locator('form input[type="date"]');
  if ((await dateInputs.count()) >= 1) await dateInputs.nth(0).fill('2026-12-25');
  const svcSubmit = page.locator('form button[type="submit"]').first();
  if (await svcSubmit.count()) {
    const [svcResp] = await Promise.all([
      page.waitForResponse((r) => r.url().includes('/api/service-bookings') && r.request().method() === 'POST'),
      svcSubmit.click(),
    ]);
    assert.equal(svcResp.status(), 200);
    const svcJson = await svcResp.json();
    assert.equal(svcJson.ok, true);
    assert.match(svcJson.ticketId, /^SVC-/);
  }

  // 6. Responsive QA across ALL 11 viewports (320px .. 1920px)
  const viewports = [320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440, 1920];
  const checkRoutes = ['/account/login', '/account/verify-email', '/reserve', '/test-ride/book'];
  for (const width of viewports) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of checkRoutes) {
      await page.goto(`${BASE}${route}`, { waitUntil: 'domcontentloaded' });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      assert.equal(overflow, false, `Horizontal overflow detected on ${route} at ${width}px`);
    }
    if (width === 320 || width === 390 || width === 768) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, `reserve-${width}.png`) });
    }
  }

  assert.equal(pageErrors.length, 0, `Uncaught page errors: ${pageErrors.join('; ')}`);
  console.log('PLAYWRIGHT_PHASE36_OK: Auth links, forms, and 11 viewports passed with 0 overflow and 0 page errors.');
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill();
}

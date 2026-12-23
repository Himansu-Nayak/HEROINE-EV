import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = process.env.PW_BASE_URL || 'http://127.0.0.1:3099';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  const pageErrors = [];

  try {
    // 1. Desktop (1440x900)
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktopCtx.newPage();
    page.on('pageerror', (err) => pageErrors.push(`desktop: ${err.message}`));

    await page.goto(`${BASE_URL}/`, { waitUntil: 'load' });
    const h1Text = (await page.locator('h1').first().textContent()) || '';
    const bodyText = (await page.locator('body').innerText()) || '';
    assert.ok(
      bodyText.toUpperCase().includes('ODISHA') && bodyText.toUpperCase().includes('POWERED BY ELECTRIC'),
      `Homepage must display Odisha brand headline; h1="${h1Text.slice(0, 120)}" url="${page.url()}"`
    );
    const overflowDesktop = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    assert.equal(overflowDesktop, false, 'Homepage must not overflow horizontally at 1440px');
    results.push('desktop-home: PASS');

    // 2. Deleted static /dealers/indiranagar route matches dynamic /dealers/[slug] and shows no Bengaluru studio
    const indiranagarRes = await page.goto(`${BASE_URL}/dealers/indiranagar`, { waitUntil: 'networkidle' }).catch(() => null);
    const indText = (await page.locator('body').innerText()).toUpperCase();
    assert.ok(
      indiranagarRes?.status() === 404 ||
        indText.includes('REGISTRY ENTRY NOT FOUND') ||
        indText.includes('UNABLE TO LOAD'),
      `/dealers/indiranagar must not render a Bengaluru studio (status=${indiranagarRes?.status()})`
    );
    assert.ok(!indText.includes('100 FEET ROAD') && !indText.includes('BENGALURU'), 'Must not contain Bengaluru studio text');
    results.push('indiranagar-no-bengaluru-studio: PASS');

    // 3. Key consumer & admin routes render without crash
    for (const route of ['/vehicles', '/charging/locator', '/dealers', '/test-ride/book', '/account/login', '/admin/users', '/admin/vehicles', '/admin/inventory', '/admin/erp/inventory/vehicles', '/admin/test-rides']) {
      const res = await page.goto(`${BASE_URL}${route}`, { waitUntil: 'domcontentloaded' });
      assert.equal(res?.status(), 200, `${route} must return HTTP 200`);
      const text = await page.textContent('body');
      assert.ok(text && text.trim().length > 40, `${route} must render content`);
      results.push(`route-${route}: PASS`);
    }

    // 4. Admin routes gate unauthenticated visitor
    for (const adminRoute of ['/admin/users', '/admin/vehicles', '/admin/inventory']) {
      await page.goto(`${BASE_URL}${adminRoute}`, { waitUntil: 'networkidle' }).catch(() => {});
      const adminText = await page.textContent('body');
      assert.ok(
        adminText?.includes('Staff Sign-In Required') || adminText?.includes('Sign In'),
        `${adminRoute} must gate unauthenticated users`
      );
      results.push(`auth-gate-${adminRoute}: PASS`);
    }

    // 5. Login page has OTP panel & password inputs
    await page.goto(`${BASE_URL}/account/login`, { waitUntil: 'domcontentloaded' });
    await page.locator('#login-email').waitFor({ state: 'visible', timeout: 15000 });
    await page.locator('#otp-identifier').waitFor({ state: 'visible', timeout: 15000 });
    results.push('login-otp-ui: PASS');

    // 6. Tablet viewport (768x1024) no horizontal overflow on homepage
    const tabletCtx = await browser.newContext({ viewport: { width: 768, height: 1024 } });
    const tabletPage = await tabletCtx.newPage();
    tabletPage.on('pageerror', (err) => pageErrors.push(`tablet: ${err.message}`));
    await tabletPage.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    const overflowTablet = await tabletPage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    assert.equal(overflowTablet, false, 'Homepage must not overflow horizontally at 768px');
    results.push('tablet-home-no-overflow: PASS');

    // 7. Mobile viewport (390x844) no horizontal overflow on homepage
    const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileCtx.newPage();
    mobilePage.on('pageerror', (err) => pageErrors.push(`mobile: ${err.message}`));
    await mobilePage.goto(`${BASE_URL}/`, { waitUntil: 'domcontentloaded' });
    const overflowMobile = await mobilePage.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    assert.equal(overflowMobile, false, 'Homepage must not overflow horizontally at 390px');
    results.push('mobile-home-no-overflow: PASS');

    assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join('; ')}`);
    console.log(`PLAYWRIGHT ACCEPTANCE PASSED (${results.length} checks):`);
    for (const r of results) console.log(`  - ${r}`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('PLAYWRIGHT ACCEPTANCE FAILED:', err);
  process.exit(1);
});

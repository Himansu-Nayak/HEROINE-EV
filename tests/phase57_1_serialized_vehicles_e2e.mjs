import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = process.env.PW_BASE_URL || 'http://127.0.0.1:3099';
const ADMIN_EMAIL = process.env.PW_ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.PW_ADMIN_PASSWORD || '';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const pageErrors = [];
  const results = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on('pageerror', (err) => pageErrors.push(`pageerror: ${err.message}`));

    if (ADMIN_EMAIL && ADMIN_PASSWORD) {
      await page.goto(`${BASE_URL}/account/login`, { waitUntil: 'networkidle' });
      await page.fill('#login-email', ADMIN_EMAIL);
      await page.fill('#login-password', ADMIN_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL(/\/(admin|dealer|distributor|account)/, { timeout: 15000 });

      await page.goto(`${BASE_URL}/admin/erp/inventory/vehicles`, { waitUntil: 'networkidle' });
      await page.waitForSelector('h1:has-text("Serialized Vehicle Inventory")');

      // Open Register form & submit
      await page.click('button:has-text("+ Register Vehicle Unit")');
      const testVin = `PW-VIN-${Date.now()}`;
      await page.fill('input[placeholder="VIN / Chassis Number *"]', testVin);
      await page.fill('input[placeholder="Motor Serial *"]', `PW-MTR-${Date.now()}`);
      await page.fill('input[placeholder="Battery Serial *"]', `PW-BAT-${Date.now()}`);
      await page.click('button:has-text("Register Scooter Unit")');

      await page.waitForSelector(`text=${testVin}`, { timeout: 10000 });
      const rowText = await page.locator(`tr:has-text("${testVin}")`).innerText();
      assert.ok(rowText.includes('QC_PENDING') && rowText.includes('PENDING'), 'New unit must start in QC_PENDING / PENDING');

      // Search by VIN & open detail drawer
      await page.fill('input[placeholder="Search VIN, asset, motor, battery..."]', testVin);
      await page.waitForTimeout(400);
      await page.click(`tr:has-text("${testVin}") button:has-text("Inspect / Move")`);

      // Release QC -> AVAILABLE
      await page.click('button:has-text("Release QC")');
      await page.waitForSelector('text=Quality action RELEASE applied', { timeout: 10000 });

      // Swap battery
      await page.selectOption('select:has(option[value="BATTERY"])', 'BATTERY');
      await page.fill('input[placeholder="New Serial *"]', `PW-BAT-SWAP-${Date.now()}`);
      await page.fill('input[placeholder="Replacement reason *"]', 'Playwright battery swap');
      await page.click('button:has-text("Record Component Swap")');
      await page.waitForSelector('text=BATTERY swapped', { timeout: 10000 });
      results.push('playwright-authenticated-serialized-crud: PASS');
    } else {
      // Unauthenticated gate & responsive layout checks
      for (const vp of [
        { name: 'desktop', width: 1440, height: 900 },
        { name: 'tablet', width: 768, height: 1024 },
        { name: 'mobile', width: 390, height: 844 },
      ]) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        const res = await page.goto(`${BASE_URL}/admin/erp/inventory/vehicles`, { waitUntil: 'networkidle' });
        assert.equal(res?.status(), 200);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        assert.equal(overflow, false, `${vp.name} must not overflow horizontally`);
        results.push(`${vp.name}-vehicles-route: PASS`);
      }
    }

    assert.equal(pageErrors.length, 0, `Uncaught page errors: ${pageErrors.join(' | ')}`);
    console.log(JSON.stringify({ ok: true, results }));
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

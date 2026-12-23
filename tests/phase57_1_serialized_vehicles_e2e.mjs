import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = process.env.PW_BASE_URL || 'http://127.0.0.1:3099';
const ADMIN_EMAIL = process.env.PW_ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.PW_ADMIN_PASSWORD || '';
const TARGET_WAREHOUSE = process.env.PW_TARGET_WAREHOUSE || 'WH-E2E-DST';
const SOURCE_WAREHOUSE = process.env.PW_SOURCE_WAREHOUSE || 'WH-E2E-SRC';

async function run() {
  assert.ok(ADMIN_EMAIL && ADMIN_PASSWORD, 'PW_ADMIN_EMAIL and PW_ADMIN_PASSWORD must be provided (never silently skip)');

  const browser = await chromium.launch({ headless: true });
  const pageErrors = [];
  const results = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on('pageerror', (err) => pageErrors.push(`pageerror: ${err.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error('[browser console.error]', msg.text());
    });

    try {
    // 1. Login as ephemeral INVENTORY_MANAGER
    await page.goto(`${BASE_URL}/account/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#login-email', { timeout: 20000 });
    await page.fill('#login-email', ADMIN_EMAIL);
    await page.fill('#login-password', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => !url.pathname.startsWith('/account/login'), { timeout: 20000 });
    results.push('login: PASS');

    // 2. Open /admin/erp/inventory/vehicles
    await page.goto(`${BASE_URL}/admin/erp/inventory/vehicles`, { waitUntil: 'networkidle' });
    await page.waitForSelector('h1:has-text("Serialized Vehicle Inventory")', { timeout: 15000 });

    // 3. Register a vehicle & verify QC_PENDING / PENDING
    await page.click('button:has-text("+ Register Vehicle Unit")');
    const ts = Date.now();
    const testVin = `PW-VIN-${ts}`;
    await page.fill('input[placeholder="VIN / Chassis Number *"]', testVin);
    await page.fill('input[placeholder="Motor Serial *"]', `PW-MTR-${ts}`);
    await page.fill('input[placeholder="Battery Serial *"]', `PW-BAT-${ts}`);
    await page.selectOption('select[aria-label="Warehouse"]', SOURCE_WAREHOUSE);
    await page.click('button:has-text("Register Scooter Unit")');

    await page.waitForSelector(`text=${testVin}`, { timeout: 15000 });
    const rowText = await page.locator(`tr:has-text("${testVin}")`).innerText();
    assert.ok(rowText.includes('QC_PENDING') && rowText.includes('PENDING'), `Expected QC_PENDING/PENDING, got: ${rowText}`);
    results.push('register-qc-pending: PASS');

    // 4. Search by VIN & open detail drawer
    await page.fill('input[placeholder="Search VIN, asset, motor, battery..."]', testVin);
    await page.waitForTimeout(500);
    await page.click(`tr:has-text("${testVin}") button:has-text("Inspect / Move")`);
    await page.waitForSelector('h3:has-text("Warehouse Transfer")', { timeout: 10000 });

    // 5. Place QC Hold -> Release QC
    await page.click('button:has-text("Place QC Hold")');
    await page.waitForSelector('text=Quality action HOLD applied', { timeout: 10000 });
    await page.click('button:has-text("Release QC")');
    await page.waitForSelector('text=Quality action RELEASE applied', { timeout: 10000 });
    results.push('qc-hold-and-release: PASS');

    // 6. Warehouse transfer
    await page.selectOption('form:has-text("Warehouse Transfer") select', TARGET_WAREHOUSE);
    await page.fill('input[placeholder="Transfer notes *"]', 'Playwright CI transfer');
    await page.click('button:has-text("Transfer Unit")');
    await page.waitForSelector(`text=Transferred ${testVin} to ${TARGET_WAREHOUSE}`, { timeout: 10000 });
    results.push('warehouse-transfer: PASS');

    // 7. Repeated swap A -> B -> A & verify component history + timeline + BALANCED reconciliation
    await page.selectOption('form:has-text("Swap Fitted Component") select', 'BATTERY');
    await page.fill('input[placeholder="New Serial *"]', `PW-BAT-SWAP-${ts}`);
    await page.fill('input[placeholder="Replacement reason *"]', 'Playwright battery swap B');
    await page.click('button:has-text("Record Component Swap")');
    await page.waitForSelector(`text=BATTERY swapped on ${testVin}`, { timeout: 10000 });
    await page.waitForSelector('text=REPLACED', { timeout: 10000 });
    await page.waitForSelector('text=COMPONENT_SWAPPED', { timeout: 10000 });
    await page.selectOption('form:has-text("Swap Fitted Component") select', 'BATTERY');
    await page.fill('input[placeholder="New Serial *"]', `PW-BAT-${ts}`);
    await page.fill('input[placeholder="Replacement reason *"]', 'Playwright battery restore A');
    await page.click('button:has-text("Record Component Swap")');
    await page.waitForSelector(`text=BATTERY swapped on ${testVin}`, { timeout: 10000 });
    const detailText = await page.locator('body').innerText();
    assert.ok(detailText.includes('REPLACED') && detailText.includes('COMPONENT_SWAPPED'), 'Component & movement history must be visible');
    assert.ok(detailText.includes('BALANCED'), 'Reconciliation status must be BALANCED');
    results.push('swap-history-reconcile: PASS');

    // 7b. Fail QC -> verify Release QC rejection -> bucket-aware DAMAGED transfer back to source
    await page.fill('input[placeholder="Inspection reason / notes"]', 'Playwright QC fail check');
    await page.click('button:has-text("Fail QC")');
    await page.waitForSelector('text=Quality action FAIL applied', { timeout: 10000 });
    await page.click('button:has-text("Release QC")');
    await page.waitForSelector('[role="alert"]:has-text("FAILED quality unit cannot be released directly to AVAILABLE")', { timeout: 10000 });
    await page.selectOption('form:has-text("Warehouse Transfer") select', SOURCE_WAREHOUSE);
    await page.fill('input[placeholder="Transfer notes *"]', 'Playwright damaged bucket transfer');
    await page.click('button:has-text("Transfer Unit")');
    await page.waitForSelector(`text=Transferred ${testVin} to ${SOURCE_WAREHOUSE}`, { timeout: 10000 });
    const postDamagedText = await page.locator('body').innerText();
    assert.ok(postDamagedText.includes('BALANCED'), 'Reconciliation status must remain BALANCED after DAMAGED transfer');
    results.push('qc-fail-release-reject-and-damaged-transfer: PASS');

    // 8. Verify desktop, tablet, and mobile viewports with authenticated session
    for (const vp of [
      { name: 'desktop', width: 1440, height: 900 },
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 390, height: 844 },
    ]) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.waitForTimeout(200);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      assert.equal(overflow, false, `${vp.name} viewport must not overflow horizontally`);
      results.push(`viewport-${vp.name}: PASS`);
    }

    assert.equal(pageErrors.length, 0, `Uncaught page errors: ${pageErrors.join(' | ')}`);
    console.log(JSON.stringify({ ok: true, results }));
    } catch (innerErr) {
      const url = page.url();
      const bodySnippet = await page.locator('body').innerText().catch(() => '<unavailable>');
      console.error('E2E_DIAGNOSTIC:', { url, bodySnippet: bodySnippet.slice(0, 500) });
      throw innerErr;
    }
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

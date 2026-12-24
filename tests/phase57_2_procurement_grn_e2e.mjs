import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = process.env.PW_BASE_URL || 'http://127.0.0.1:3099';
const ADMIN_EMAIL = process.env.PW_ADMIN_EMAIL || '';
const ADMIN_PASSWORD = process.env.PW_ADMIN_PASSWORD || '';

async function run() {
  assert.ok(ADMIN_EMAIL && ADMIN_PASSWORD, 'PW_ADMIN_EMAIL and PW_ADMIN_PASSWORD must be provided');
  const browser = await chromium.launch({ headless: true });
  const pageErrors = [];
  const results = [];

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on('pageerror', (err) => pageErrors.push(`pageerror: ${err.message}`));

    // 1. Login
    await page.goto(`${BASE_URL}/account/login`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#login-email', { timeout: 20000 });
    await page.fill('#login-email', ADMIN_EMAIL);
    await page.fill('#login-password', ADMIN_PASSWORD);
    await page.click('button[type="submit"]');
    await page.waitForURL((url) => !url.pathname.startsWith('/account/login'), { timeout: 20000 });
    results.push('login: PASS');

    // 2. Open /admin/erp/procurement
    await page.goto(`${BASE_URL}/admin/erp/procurement`, { waitUntil: 'networkidle' });
    await page.waitForSelector('h1:has-text("Procurement, GRN & GRNI Control")', { timeout: 15000 });

    const ts = Date.now();
    // 3. Register supplier & create Draft PO (qty 2) -> Approve PO
    await page.fill('input[placeholder="Supplier Code *"]', `SUP-PW-${ts}`);
    await page.fill('input[placeholder="Legal Supplier Name *"]', `Playwright Supplier ${ts}`);
    await page.click('button:has-text("Add Supplier")');
    await page.waitForSelector(`text=Added supplier SUP-PW-${ts}`, { timeout: 10000 });

    await page.selectOption('select[aria-label="PO Supplier"]', `SUP-PW-${ts}`);
    await page.fill('input[aria-label="PO Quantity"]', '2');
    await page.click('button:has-text("Create Draft PO")');
    await page.waitForSelector('text=Created Purchase Order', { timeout: 10000 });
    await page.click('button:has-text("Approve PO")');
    await page.waitForSelector('text=APPROVED', { timeout: 10000 });
    results.push('supplier-po-approve: PASS');

    // 4. Receive Partial GRN (1 of 2) with serialized VIN/Motor/Battery -> QC Pass
    await page.fill('input[placeholder="Challan Number *"]', `CH-PW-${ts}`);
    await page.fill('input[aria-label="GRN Receive Qty"]', '1');
    await page.fill('input[placeholder="Unit 1 VIN *"]', `PW572-VIN-${ts}`);
    await page.fill('input[placeholder="Unit 1 Motor Serial *"]', `PW572-MTR-${ts}`);
    await page.fill('input[placeholder="Unit 1 Battery Serial *"]', `PW572-BAT-${ts}`);
    await page.click('button:has-text("Submit GRN")');
    await page.waitForSelector('text=QC_IN_PROGRESS', { timeout: 10000 });
    await page.click('button:has-text("QC Pass")');
    await page.waitForSelector('text=QC PASS recorded', { timeout: 10000 });
    results.push('partial-grn-qc-pass: PASS');

    // 5. Register Supplier Invoice (qty 1) -> MATCHED -> Approve & Clear GRNI
    await page.fill('input[placeholder="Supplier Invoice # *"]', `SINV-PW-${ts}`);
    await page.fill('input[aria-label="Invoice Qty"]', '1');
    await page.click('button:has-text("Match & Register Invoice")');
    await page.waitForSelector('text=MATCHED', { timeout: 10000 });
    await page.click('button:has-text("Approve & Clear GRNI")');
    await page.waitForSelector('text=POSTED', { timeout: 10000 });
    const bodyText = await page.locator('body').innerText();
    assert.ok(bodyText.includes('BALANCED'), 'Procurement reconciliation must be BALANCED');
    results.push('three-way-match-grni-clear: PASS');

    // 6. Desktop, Tablet, Mobile viewport checks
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
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

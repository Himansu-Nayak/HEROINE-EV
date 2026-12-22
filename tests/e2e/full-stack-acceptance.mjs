import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const FRONTEND_URL = process.env.E2E_FRONTEND_URL;
const BACKEND_URL = process.env.E2E_BACKEND_URL;
const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD;
const RUN_ID = process.env.E2E_RUN_ID || 'local';

assert.ok(FRONTEND_URL && BACKEND_URL && ADMIN_EMAIL && ADMIN_PASSWORD, 'Missing required E2E_* env vars');

async function apiJson(path, { method = 'GET', body, cookie } = {}) {
  const headers = { 'X-Requested-With': 'HEROINE-EV' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (cookie) headers.Cookie = cookie;
  const res = await fetch(`${BACKEND_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { res, json };
}

async function run() {
  const browser = await chromium.launch({ headless: true });
  const results = [];
  const pageErrors = [];
  const uniqueSlug = `e2e-${RUN_ID.slice(-8).toLowerCase()}`;

  try {
    // 1. Real Next.js production server responsive & route checks
    const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await desktopCtx.newPage();
    page.on('pageerror', (err) => pageErrors.push(`desktop: ${err.message}`));

    await page.goto(`${FRONTEND_URL}/`, { waitUntil: 'load' });
    const homeText = (await page.locator('body').innerText()).toUpperCase();
    assert.ok(homeText.includes('ODISHA') && homeText.includes('POWERED BY ELECTRIC'), 'Homepage Odisha headline missing');
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1),
      false,
      'Desktop horizontal overflow detected'
    );
    results.push('browser-desktop-home: PASS');

    for (const r of ['/vehicles', '/charging/locator', '/dealers', '/test-ride/book', '/account/login', '/admin/vehicles', '/admin/inventory', '/admin/test-rides', '/admin/users']) {
      const resp = await page.goto(`${FRONTEND_URL}${r}`, { waitUntil: 'domcontentloaded' });
      assert.equal(resp?.status(), 200, `${r} must return 200`);
    }
    results.push('browser-routes-200: PASS');

    // Tablet & Mobile overflow checks
    for (const vp of [
      { name: 'tablet', width: 768, height: 1024 },
      { name: 'mobile', width: 390, height: 844 },
    ]) {
      const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const p = await ctx.newPage();
      p.on('pageerror', (err) => pageErrors.push(`${vp.name}: ${err.message}`));
      await p.goto(`${FRONTEND_URL}/`, { waitUntil: 'domcontentloaded' });
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1),
        false,
        `${vp.name} horizontal overflow detected`
      );
      await ctx.close();
      results.push(`browser-${vp.name}-no-overflow: PASS`);
    }

    // Deleted /dealers/indiranagar shows no Bengaluru studio
    await page.goto(`${FRONTEND_URL}/dealers/indiranagar`, { waitUntil: 'networkidle' }).catch(() => {});
    const indText = (await page.locator('body').innerText()).toUpperCase();
    assert.ok(!indText.includes('100 FEET ROAD') && !indText.includes('BENGALURU'), 'Must not render Bengaluru studio');
    results.push('browser-indiranagar-removed: PASS');

    // Unauthenticated gate on /admin/vehicles
    await page.goto(`${FRONTEND_URL}/admin/vehicles`, { waitUntil: 'networkidle' }).catch(() => {});
    const gateText = (await page.locator('body').innerText()).toUpperCase();
    assert.ok(gateText.includes('STAFF SIGN-IN REQUIRED') || gateText.includes('SIGN IN'), '/admin/vehicles must gate unauthenticated visitor');
    results.push('browser-admin-auth-gate: PASS');

    // 2. Live Spring Boot Auth (HttpOnly HEROINE_SESSION) -> /me
    const anonVeh = await apiJson('/api/v1/admin/vehicles');
    assert.equal(anonVeh.res.status, 401, 'Anonymous admin vehicle list must be 401');

    const loginRes = await apiJson('/api/v1/auth/login', {
      method: 'POST',
      body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
    });
    assert.equal(loginRes.res.status, 200, `Admin login failed: ${loginRes.res.status}`);
    const setCookie = loginRes.res.headers.get('set-cookie') || '';
    assert.ok(setCookie.includes('HEROINE_SESSION=') && /httponly/i.test(setCookie), 'Expected HttpOnly HEROINE_SESSION cookie');
    const cookiePair = setCookie.split(';')[0];

    const meRes = await apiJson('/api/v1/auth/me', { cookie: cookiePair });
    assert.equal(meRes.res.status, 200, '/auth/me must return 200 with session cookie');
    assert.equal(meRes.json?.data?.email, ADMIN_EMAIL);
    results.push('backend-auth-httponly-session: PASS');

    // 3. Live Vehicle CRUD + Public Catalogue Propagation on PostgreSQL 17.8
    const createVeh = await apiJson('/api/v1/admin/vehicles', {
      method: 'POST',
      cookie: cookiePair,
      body: {
        slug: uniqueSlug,
        name: `HEROINE E2E ${uniqueSlug}`,
        category: 'Urban',
        tagline: 'Full-stack E2E verification vehicle',
        basePriceInr: 118000,
        rangeKm: 138,
        topSpeedKmh: 78,
        sprint040: '3.3s',
      },
    });
    assert.equal(createVeh.res.status, 201, `Create vehicle failed: ${createVeh.res.status}`);
    const vehicleId = createVeh.json.data.id;

    const dupVeh = await apiJson('/api/v1/admin/vehicles', {
      method: 'POST',
      cookie: cookiePair,
      body: {
        slug: uniqueSlug,
        name: 'Duplicate',
        category: 'Urban',
        tagline: 'Should fail',
        basePriceInr: 118000,
        rangeKm: 138,
        topSpeedKmh: 78,
        sprint040: '3.3s',
      },
    });
    assert.equal(dupVeh.res.status, 409, 'Duplicate slug must return 409');

    const pubVeh = await apiJson(`/api/v1/vehicles/${uniqueSlug}`);
    assert.equal(pubVeh.res.status, 200, 'Created active vehicle must be public');

    const updVeh = await apiJson(`/api/v1/admin/vehicles/${vehicleId}`, {
      method: 'PUT',
      cookie: cookiePair,
      body: {
        name: `HEROINE E2E ${uniqueSlug} Updated`,
        category: 'Urban',
        tagline: 'Updated via full-stack E2E',
        basePriceInr: 122500,
        rangeKm: 145,
        topSpeedKmh: 82,
        sprint040: '3.1s',
      },
    });
    assert.equal(updVeh.res.status, 200);
    assert.equal(updVeh.json.data.basePriceInr, 122500);

    const deactVeh = await apiJson(`/api/v1/admin/vehicles/${vehicleId}/status`, {
      method: 'PATCH',
      cookie: cookiePair,
      body: { active: false },
    });
    assert.equal(deactVeh.res.status, 200);
    assert.equal((await apiJson(`/api/v1/vehicles/${uniqueSlug}`)).res.status, 404, 'Inactive vehicle must return 404 publicly');

    const reactVeh = await apiJson(`/api/v1/admin/vehicles/${vehicleId}/status`, {
      method: 'PATCH',
      cookie: cookiePair,
      body: { active: true },
    });
    assert.equal(reactVeh.res.status, 200);
    assert.equal((await apiJson(`/api/v1/vehicles/${uniqueSlug}`)).res.status, 200, 'Reactivated vehicle must be public');
    results.push('fullstack-vehicle-lifecycle-pg17: PASS');

    // 4. Live Inventory CRUD + Movements + Validation on PostgreSQL 17.8
    const dealersRes = await apiJson('/api/v1/admin/dealers', { cookie: cookiePair });
    assert.equal(dealersRes.res.status, 200);
    assert.ok(Array.isArray(dealersRes.json.data) && dealersRes.json.data.length > 0, 'Expected test dealers');
    const dealerId = dealersRes.json.data[0].id;

    const createInv = await apiJson('/api/v1/admin/inventory', {
      method: 'POST',
      cookie: cookiePair,
      body: { dealerId, vehicleId, colorwaySlug: 'pearl-white', availableQty: 4, reason: 'E2E initial seed' },
    });
    assert.equal(createInv.res.status, 201, `Create inventory failed: ${createInv.res.status}`);
    const invId = createInv.json.data.id;

    const dupInv = await apiJson('/api/v1/admin/inventory', {
      method: 'POST',
      cookie: cookiePair,
      body: { dealerId, vehicleId, colorwaySlug: 'pearl-white', availableQty: 1, reason: 'Dup' },
    });
    assert.equal(dupInv.res.status, 409, 'Duplicate inventory slot must return 409');

    const negInv = await apiJson(`/api/v1/admin/inventory/${invId}/adjust`, {
      method: 'POST',
      cookie: cookiePair,
      body: { deltaAvailable: -20, reason: 'Should reject negative' },
    });
    assert.equal(negInv.res.status, 400, 'Negative inventory adjustment must return 400');

    const adjInv = await apiJson(`/api/v1/admin/inventory/${invId}/adjust`, {
      method: 'POST',
      cookie: cookiePair,
      body: { deltaAvailable: 5, reason: 'E2E shipment received' },
    });
    assert.equal(adjInv.res.status, 200);
    assert.equal(adjInv.json.data.availableQty, 9);

    const moves = await apiJson(`/api/v1/admin/inventory/${invId}/movements`, { cookie: cookiePair });
    assert.equal(moves.res.status, 200);
    assert.equal(moves.json.data.length, 2, 'Expected 2 immutable inventory movement rows');
    results.push('fullstack-inventory-lifecycle-pg17: PASS');

    // 5. Booking Admin Paged Endpoint
    const rides = await apiJson('/api/v1/admin/test-rides/paged?page=0&size=15', { cookie: cookiePair });
    assert.equal(rides.res.status, 200);
    results.push('fullstack-booking-admin-api: PASS');

    // 6. Logout & Session Revocation
    const logoutRes = await apiJson('/api/v1/auth/logout', { method: 'POST', cookie: cookiePair });
    assert.equal(logoutRes.res.status, 200);
    assert.equal((await apiJson('/api/v1/auth/me', { cookie: cookiePair })).res.status, 401, 'Revoked session must return 401');
    assert.equal((await apiJson('/api/v1/admin/vehicles', { cookie: cookiePair })).res.status, 401, 'Revoked session must not access admin');
    results.push('backend-logout-revocation: PASS');

    assert.equal(pageErrors.length, 0, `Unexpected browser errors: ${pageErrors.join('; ')}`);
    console.log(`FULL-STACK ACCEPTANCE PASSED (${results.length} checks, slug=${uniqueSlug}):`);
    for (const r of results) console.log(`  - ${r}`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('FULL-STACK ACCEPTANCE FAILED:', err);
  process.exit(1);
});

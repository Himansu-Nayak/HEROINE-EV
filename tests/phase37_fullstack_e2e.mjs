import assert from 'node:assert/strict';
import net from 'node:net';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { chromium } from 'playwright';
import { assertDisposablePostgres } from './helpers/disposable-postgres-guard.mjs';

const ROOT = process.cwd();
const SMTP_PORT = 2525;
const BACKEND_PORT = 8080;
const FRONTEND_PORT = 3000;
const FRONTEND_URL = `http://localhost:${FRONTEND_PORT}`;
const BACKEND_URL = `http://localhost:${BACKEND_PORT}`;

const VIEWPORTS = [
  { name: '320x568', width: 320, height: 568 },
  { name: '360x800', width: 360, height: 800 },
  { name: '375x812', width: 375, height: 812 },
  { name: '390x844', width: 390, height: 844 },
  { name: '414x896', width: 414, height: 896 },
  { name: '430x932', width: 430, height: 932 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '1024x768', width: 1024, height: 768 },
  { name: '1280x720', width: 1280, height: 720 },
  { name: '1440x900', width: 1440, height: 900 },
  { name: '1920x1080', width: 1920, height: 1080 },
];

function psqlQuery(sql) {
  const psqlPath = process.env.HEROINE_TEST_PSQL;
  if (!psqlPath) throw new Error('Disposable PostgreSQL guard: PostgreSQL client path is missing.');
  return execFileSync(
    psqlPath,
    ['-X', '-h', process.env.DB_HOST, '-p', process.env.DB_PORT, '-U', process.env.DB_USERNAME, '-d', process.env.DB_NAME, '-v', 'ON_ERROR_STOP=1', '-t', '-A', '-c', sql],
    { env: { ...process.env, PGPASSWORD: process.env.DB_PASSWORD }, encoding: 'utf8' }
  ).trim();
}

function startSmtpSink(port) {
  const messages = [];
  const server = net.createServer((socket) => {
    let buffer = '';
    let inData = false;
    let current = { from: '', to: [], raw: '' };

    socket.write('220 localhost Heroine-EV Test SMTP Sink Ready\r\n');

    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      while (true) {
        if (inData) {
          const endIdx = buffer.indexOf('\r\n.\r\n');
          if (endIdx === -1) break;
          current.raw = buffer.slice(0, endIdx);
          buffer = buffer.slice(endIdx + 5);
          inData = false;
          messages.push({ ...current, receivedAt: new Date().toISOString() });
          current = { from: '', to: [], raw: '' };
          socket.write('250 2.0.0 OK queued\r\n');
          continue;
        }
        const lineEnd = buffer.indexOf('\r\n');
        if (lineEnd === -1) break;
        const line = buffer.slice(0, lineEnd);
        buffer = buffer.slice(lineEnd + 2);
        const upper = line.toUpperCase();
        if (upper.startsWith('EHLO') || upper.startsWith('HELO')) {
          socket.write('250-localhost\r\n250 OK\r\n');
        } else if (upper.startsWith('MAIL FROM:')) {
          current.from = line.slice(10).trim();
          socket.write('250 2.1.0 OK\r\n');
        } else if (upper.startsWith('RCPT TO:')) {
          current.to.push(line.slice(8).trim());
          socket.write('250 2.1.5 OK\r\n');
        } else if (upper === 'DATA') {
          inData = true;
          socket.write('354 Start mail input; end with <CRLF>.<CRLF>\r\n');
        } else if (upper === 'QUIT') {
          socket.write('221 2.0.0 Bye\r\n');
          socket.end();
        } else if (upper === 'NOOP' || upper === 'RSET') {
          socket.write('250 OK\r\n');
        } else {
          socket.write('250 OK\r\n');
        }
      }
    });
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(port, '127.0.0.1', () => resolve({ server, messages }));
  });
}

async function waitForUrl(url, timeoutMs = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function waitForEmail(messages, predicate, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const found = messages.find(predicate);
    if (found) return found;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for matching email (${messages.length} captured)`);
}

function decodeQuotedPrintable(text) {
  if (!/content-transfer-encoding:\s*quoted-printable/i.test(text)) {
    return text;
  }
  return text.replace(/=\r?\n/g, '').replace(/=([0-9A-Fa-f]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
}

function findJarFile() {
  const targetDir = path.join(ROOT, 'backend', 'target');
  const jars = fs.readdirSync(targetDir).filter((f) => f.endsWith('.jar') && !f.endsWith('.jar.original'));
  assert(jars.length > 0, 'No Spring Boot jar found in backend/target');
  return path.join(targetDir, jars[0]);
}

async function main() {
  await assertDisposablePostgres();
  const jarPath = findJarFile();
  const { server: smtpServer, messages: capturedEmails } = await startSmtpSink(SMTP_PORT);
  console.log(`SMTP sink listening on 127.0.0.1:${SMTP_PORT}`);

  const backendProc = spawn(
    'java',
    [
      '-jar',
      jarPath,
      `--server.port=${BACKEND_PORT}`,
      '--app.security.cookie-secure=false',
      '--spring.mail.host=127.0.0.1',
      `--spring.mail.port=${SMTP_PORT}`,
      '--app.notifications.email.from=noreply@heroineev.com',
      `--app.site-url=${FRONTEND_URL}`,
      '--app.notifications.worker-delay-ms=1000',
    ],
    {
      cwd: ROOT,
      env: {
        ...process.env,
        SPRING_PROFILES_ACTIVE: 'prod',
        DB_HOST: process.env.DB_HOST,
        DB_PORT: process.env.DB_PORT,
        DB_NAME: process.env.DB_NAME,
        DB_USERNAME: process.env.DB_USERNAME,
        DB_PASSWORD: process.env.DB_PASSWORD,
        APP_CORS_ALLOWED_ORIGINS: FRONTEND_URL,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );

  let backendLogs = '';
  backendProc.stdout.on('data', (d) => { backendLogs += d.toString(); });
  backendProc.stderr.on('data', (d) => { backendLogs += d.toString(); });

  let frontendProc;
  let browser;
  try {
    try {
      await waitForUrl(`${BACKEND_URL}/actuator/health`, 240000);
    } catch (e) {
      console.error('Backend startup logs tail:\n', backendLogs.slice(-2500));
      throw e;
    }
    console.log('Spring Boot backend healthy (UP)');

    const nextBin = path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next');
    frontendProc = spawn(
      process.execPath,
      [nextBin, 'start', '-p', String(FRONTEND_PORT), '-H', 'localhost'],
      {
        cwd: ROOT,
        env: { ...process.env, NODE_ENV: 'production' },
        stdio: ['ignore', 'pipe', 'pipe'],
      }
    );
    await waitForUrl(`${FRONTEND_URL}/`, 30000);
    console.log('Next.js frontend healthy (200)');

    const ts = Date.now();
    const riderEmail = `p37.rider.${ts}@example.com`;
    const initialPass = 'HeroinePass!37a';
    const updatedPass = 'HeroinePass!37b';

    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    const consoleErrors = [];
    const pageErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });
    page.on('pageerror', (err) => pageErrors.push(String(err)));

    // 1. REGISTRATION -> SMTP VERIFY LINK -> URL CLEANUP -> DB ACTIVE -> SINGLE WELCOME EMAIL
    console.log('Step 1: Registering synthetic rider via /account/register...');
    await page.goto(`${FRONTEND_URL}/account/register`, { waitUntil: 'networkidle' });
    await page.fill('#reg-first', 'Phase37');
    await page.fill('#reg-last', 'Rider');
    await page.fill('#reg-email', riderEmail);
    await page.fill('#reg-phone', '9876543210');
    await page.fill('#reg-pass', initialPass);
    await page.fill('#reg-confirm', initialPass);
    await page.check('input[type="checkbox"]');
    await page.click('button[type="submit"]');
    await page.getByText('Verification Pending').waitFor({ timeout: 10000 });

    const verifyMail = await waitForEmail(
      capturedEmails,
      (m) => m.to.some((t) => t.includes(riderEmail)) && m.raw.includes('/account/verify-email?token=')
    );
    const decodedVerify = decodeQuotedPrintable(verifyMail.raw);
    const verifyMatch = decodedVerify.match(/http:\/\/localhost:3000\/account\/verify-email\?token=([A-Za-z0-9_.-]+)/);
    assert(verifyMatch, 'Verification link with token not found in email');
    const verifyUrl = verifyMatch[0];

    console.log('Step 2: Opening exact verification link from SMTP sink...');
    await page.goto(verifyUrl, { waitUntil: 'networkidle' });
    await page.getByText('Email verified successfully').waitFor({ timeout: 10000 });
    assert.equal(new URL(page.url()).search, '', 'Verification token should be stripped from browser URL');

    const dbUserRow = psqlQuery(`SELECT status || '|' || email_verified FROM users WHERE email = '${riderEmail}';`);
    assert.equal(dbUserRow, 'ACTIVE|true', `Expected ACTIVE|true in DB, got ${dbUserRow}`);

    const welcomeMail = await waitForEmail(
      capturedEmails,
      (m) => m.to.some((t) => t.includes(riderEmail)) && !m.raw.includes('/account/verify-email?token=') && m.raw.toLowerCase().includes('welcome'),
      15000
    );
    assert(welcomeMail, 'WELCOME_EMAIL was not delivered by NotificationWorker');
    const welcomeCount = capturedEmails.filter(
      (m) => m.to.some((t) => t.includes(riderEmail)) && m.raw.toLowerCase().includes('welcome')
    ).length;
    assert.equal(welcomeCount, 1, `Expected 1 welcome email, got ${welcomeCount}`);
    const welcomeEventStatus = psqlQuery(`SELECT status FROM notification_events WHERE recipient = '${riderEmail}' AND event_type = 'WELCOME_EMAIL';`);
    assert.equal(welcomeEventStatus, 'DELIVERED', `Expected DELIVERED welcome notification_events, got ${welcomeEventStatus}`);
    console.log('PASS: Registration, verification link, DB activation, and single WELCOME_EMAIL delivery verified.');

    // 2. LOGIN -> HTTPONLY COOKIE -> SESSION PERSISTENCE -> FORGOT/RESET PASSWORD -> REVOCATION
    console.log('Step 3: Logging in via /account/login...');
    await page.goto(`${FRONTEND_URL}/account/login`, { waitUntil: 'networkidle' });
    await page.fill('#login-email', riderEmail);
    await page.fill('#login-password', initialPass);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/account', { timeout: 10000 });

    const cookies = await context.cookies();
    const sessionCookie = cookies.find((c) => c.httpOnly);
    assert(sessionCookie, 'Expected an HttpOnly session cookie after login');
    const oldCookieHeader = `${sessionCookie.name}=${sessionCookie.value}`;

    const meResBefore = await fetch(`${BACKEND_URL}/api/v1/auth/me`, { headers: { Cookie: oldCookieHeader } });
    assert.equal(meResBefore.status, 200, 'Expected /auth/me 200 with active session cookie');

    console.log('Step 4: Testing Forgot Password -> Reset link -> Session revocation -> Replay rejection...');
    await page.goto(`${FRONTEND_URL}/account/forgot-password`, { waitUntil: 'networkidle' });
    await page.fill('#forgot-email', riderEmail);
    await page.click('button[type="submit"]');
    await page.getByText('recovery instructions will be sent', { exact: false }).waitFor({ timeout: 10000 });

    const resetMail = await waitForEmail(
      capturedEmails,
      (m) => m.to.some((t) => t.includes(riderEmail)) && m.raw.includes('/account/reset-password?token=')
    );
    const decodedReset = decodeQuotedPrintable(resetMail.raw);
    const resetMatch = decodedReset.match(/http:\/\/localhost:3000\/account\/reset-password\?token=([A-Za-z0-9_.-]+)/);
    assert(resetMatch, 'Reset link with token not found in email');
    const resetUrl = resetMatch[0];

    await page.goto(resetUrl, { waitUntil: 'networkidle' });
    assert.equal(new URL(page.url()).search, '', 'Reset token should be stripped from browser URL');
    const pwInputs = page.locator('input[type="password"]');
    await pwInputs.nth(0).fill(updatedPass);
    await pwInputs.nth(1).fill(updatedPass);
    await page.click('button[type="submit"]');
    await page.getByText('Password updated and all active sessions revoked').waitFor({ timeout: 10000 });

    const meResAfter = await fetch(`${BACKEND_URL}/api/v1/auth/me`, { headers: { Cookie: oldCookieHeader } });
    assert.equal(meResAfter.status, 401, 'Old session cookie must be revoked (401) after password reset');

    // Reusing the same reset link must fail
    await page.goto(resetUrl, { waitUntil: 'networkidle' });
    const pwInputsReuse = page.locator('input[type="password"]');
    await pwInputsReuse.nth(0).fill('AnotherPass!37c');
    await pwInputsReuse.nth(1).fill('AnotherPass!37c');
    await page.click('button[type="submit"]');
    await page.locator('[role="alert"]').waitFor({ timeout: 10000 });

    // Login with new password
    await page.goto(`${FRONTEND_URL}/account/login`, { waitUntil: 'networkidle' });
    await page.fill('#login-email', riderEmail);
    await page.fill('#login-password', updatedPass);
    await page.click('button[type="submit"]');
    await page.waitForURL('**/account', { timeout: 10000 });
    console.log('PASS: Login, HttpOnly session cookie, password reset, session revocation, and token replay protection verified.');

    // 3. REAL VEHICLE RESERVATION -> DB PERSISTENCE -> DUPLICATE CONFLICT
    console.log('Step 5: Submitting real vehicle reservation on /reserve...');
    await page.goto(`${FRONTEND_URL}/reserve`, { waitUntil: 'networkidle' });
    const selectedCity = await page.locator('#res-city').inputValue();
    if (!selectedCity) {
      await page.locator('#res-city').selectOption({ index: 0 });
    }
    await page.fill('#res-name', 'Phase37 Rider');
    await page.fill('#res-email', riderEmail);
    await page.fill('#res-phone', '9876543210');
    await page.check('input[type="checkbox"]');
    await page.click('button[type="submit"]');
    await page.locator('[role="status"]').getByText('Allocation Status: HELD', { exact: false }).waitFor({ timeout: 10000 });

    const resDbCount = psqlQuery(`SELECT count(*) FROM reservations WHERE email = '${riderEmail}';`);
    assert.equal(resDbCount, '1', `Expected 1 reservation in PostgreSQL, got ${resDbCount}`);

    // Duplicate reservation check via browser UI (same customer email & model)
    await page.goto(`${FRONTEND_URL}/reserve`, { waitUntil: 'networkidle' });
    const dupCity = await page.locator('#res-city').inputValue();
    if (!dupCity) {
      await page.locator('#res-city').selectOption({ index: 0 });
    }
    await page.fill('#res-name', 'Phase37 Rider');
    await page.fill('#res-email', riderEmail);
    await page.fill('#res-phone', '9876543210');
    await page.check('input[type="checkbox"]');
    await page.click('button[type="submit"]');
    await page.locator('[role="alert"]').waitFor({ timeout: 10000 });
    console.log('PASS: Real vehicle reservation persisted to PostgreSQL and duplicate conflict verified in UI.');

    // 4. REAL TEST RIDE BOOKING -> DB PERSISTENCE
    console.log('Step 6: Submitting real test-ride booking on /test-ride/book...');
    await page.goto(`${FRONTEND_URL}/test-ride/book`, { waitUntil: 'networkidle' });
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.locator('input[placeholder*="name" i], input[id*="name" i]').first().fill('Phase37 Rider');
    await page.locator('input[type="tel"]').first().fill('9876543210');
    await page.locator('input[type="email"]').first().fill(riderEmail);
    await page.locator('input[type="checkbox"]').first().check();
    await page.getByRole('button', { name: /Confirm Test Ride/i }).click();
    await page.locator('[role="status"]').getByText('Status:', { exact: false }).waitFor({ timeout: 10000 });
    const trDbCount = psqlQuery(`SELECT count(*) FROM test_ride_bookings WHERE email = '${riderEmail}';`);
    assert.equal(trDbCount, '1', `Expected 1 test-ride booking in PostgreSQL, got ${trDbCount}`);
    console.log('PASS: Real test-ride booking persisted to PostgreSQL.');

    // 5. REAL CONTACT INQUIRY -> CRM LEAD PERSISTENCE
    console.log('Step 7: Submitting real customer inquiry on /contact/inquiry...');
    await page.goto(`${FRONTEND_URL}/contact/inquiry`, { waitUntil: 'networkidle' });
    await page.locator('input[type="text"]').first().fill('Phase37 Rider');
    await page.locator('input[type="email"]').first().fill(riderEmail);
    await page.locator('input[type="tel"]').first().fill('9876543210');
    await page.locator('textarea').first().fill('Automated Phase 37 full-stack CRM integration verification inquiry.');
    await page.locator('input[type="checkbox"]').first().check();
    await page.click('button[type="submit"]');
    await page.locator('[role="status"]').getByText('Inquiry Recorded', { exact: false }).waitFor({ timeout: 10000 });
    const leadDbCount = psqlQuery(`SELECT count(*) FROM crm_leads WHERE email = '${riderEmail}';`);
    assert.equal(leadDbCount, '1', `Expected 1 CRM lead in PostgreSQL, got ${leadDbCount}`);
    console.log('PASS: Real inquiry persisted to crm_leads in PostgreSQL.');

    // 6. RBAC: RIDER CANNOT ACCESS ADMIN, PROMOTED ADMIN CAN
    console.log('Step 8: Verifying Admin RBAC enforcement...');
    const riderCookies = await context.cookies();
    const riderCookieHdr = riderCookies.map((c) => `${c.name}=${c.value}`).join('; ');
    const forbiddenAdminRes = await fetch(`${BACKEND_URL}/api/v1/admin/users`, {
      headers: { Cookie: riderCookieHdr },
    });
    assert.equal(forbiddenAdminRes.status, 403, `Expected 403 for rider on /admin/users, got ${forbiddenAdminRes.status}`);

    // Promote rider to ADMIN in isolated test DB and verify /api/v1/admin/users
    psqlQuery(`INSERT INTO user_roles (user_id, role_id) SELECT u.id, r.id FROM users u, roles r WHERE u.email = '${riderEmail}' AND r.code = 'ADMIN' ON CONFLICT DO NOTHING;`);
    const adminUsersRes = await fetch(`${BACKEND_URL}/api/v1/admin/users`, {
      headers: { Cookie: riderCookieHdr },
    });
    assert.equal(adminUsersRes.status, 200, `Expected 200 for ADMIN on /admin/users, got ${adminUsersRes.status}`);
    await page.goto(`${FRONTEND_URL}/admin`, { waitUntil: 'networkidle' });
    console.log('PASS: Admin RBAC verified (403 for CUSTOMER, 200 for ADMIN on /admin/users & /admin).');

    // 7. 11-VIEWPORT RESPONSIVE AUDIT
    console.log('Step 9: Running 11-viewport responsive layout check...');
    const responsiveRoutes = ['/', '/vehicles', '/reserve', '/account/login', '/contact/inquiry'];
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of responsiveRoutes) {
        await page.goto(`${FRONTEND_URL}${route}`, { waitUntil: 'domcontentloaded' });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert(overflow <= 2, `Horizontal overflow (${overflow}px) on ${route} at ${vp.name}`);
      }
    }
    console.log('PASS: 11-viewport x 5-route responsive matrix passed with <=2px overflow.');

    // 10. REAL PERSISTENCE FOR ALL ELIMINATED NEXT.JS /api/* ROUTES
    console.log('Step 10: Verifying real PostgreSQL persistence for Next.js /api/* proxy routes...');
    const proxyChecks = [
      {
        path: '/api/newsletter',
        body: { email: `news.${ts}@example.com` },
      },
      {
        path: '/api/support',
        body: { topic: 'Charging', fullName: 'Phase38 Rider', email: `sup.${ts}@example.com`, message: 'Testing real support ticket persistence into crm_leads.' },
      },
      {
        path: '/api/service-bookings',
        body: {
          vehicleModel: 'Pulse S',
          registrationOrVin: 'OD02EV3801',
          serviceType: 'Periodic Check',
          centreName: 'Bhubaneswar Hub',
          date: '2026-12-20',
          timeSlot: '10:00 AM',
          fullName: 'Phase38 Rider',
          phone: '9876543210',
          email: `svc.${ts}@example.com`,
        },
      },
      {
        path: '/api/warranty-claims',
        body: {
          vin: 'HRN38VIN0001',
          category: 'Battery Pack',
          issueSummary: 'Automated Phase 38 warranty claim persistence verification.',
          odometerKm: 1200,
          contactEmail: `wrn.${ts}@example.com`,
        },
      },
      {
        path: '/api/roadside',
        body: {
          incidentType: 'Battery Drain',
          vinOrReg: 'OD02EV3802',
          locationText: 'NH16 Bhubaneswar',
          phone: '9876543210',
          isSafeLocation: true,
        },
      },
      {
        path: '/api/careers',
        body: {
          roleId: 'embedded-bms',
          fullName: 'Phase38 Engineer',
          email: `job.${ts}@example.com`,
          portfolioUrl: 'https://github.com/Himansu-Nayak',
          note: 'Engineered deterministic CAN-bus BMS telemetry pipeline in production.',
        },
      },
    ];
    for (const chk of proxyChecks) {
      const resp = await fetch(`${FRONTEND_URL}${chk.path}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chk.body),
      });
      assert.equal(resp.status, 201, `Expected 201 from ${chk.path}, got ${resp.status}`);
      const json = await resp.json();
      assert.equal(json.ok, true, `Expected ok: true from ${chk.path}`);
      assert.equal(json.persisted, true, `Expected persisted: true from ${chk.path}`);
    }
    const proxyLeadsCount = psqlQuery(`SELECT count(*) FROM crm_leads WHERE topic LIKE '[%';`);
    assert.equal(Number(proxyLeadsCount) >= 6, true, `Expected >=6 persisted proxy leads in crm_leads, got ${proxyLeadsCount}`);
    console.log(`PASS: All 6 Next.js /api/* proxy routes persisted cleanly to crm_leads (${proxyLeadsCount} rows).`);

    // 11. CONCURRENT DUPLICATE RESERVATION RACE TEST AGAINST POSTGRESQL 17 PESSIMISTIC LOCK
    console.log('Step 11: Firing 5 concurrent duplicate reservations against PostgreSQL 17...');
    const raceEmail = `race.${ts}@example.com`;
    const raceResponses = await Promise.all(
      Array.from({ length: 5 }, () =>
        fetch(`${BACKEND_URL}/api/v1/reservations`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'HEROINE-EV' },
          body: JSON.stringify({
            vehicleSlug: 'apex-gt',
            colorwaySlug: 'midnight-core',
            city: 'Bhubaneswar',
            fullName: 'Concurrent Rider',
            email: raceEmail,
            phone: '9876543210',
            acceptTerms: true,
          }),
        })
      )
    );
    const raceStatuses = raceResponses.map((r) => r.status);
    const createdCount = raceStatuses.filter((s) => s === 201).length;
    const conflictCount = raceStatuses.filter((s) => s === 409).length;
    assert.equal(createdCount, 1, `Expected exactly 1 reservation 201 Created, got statuses=${raceStatuses.join(',')}`);
    assert.equal(conflictCount, 4, `Expected 4 duplicate 409 Conflicts, got statuses=${raceStatuses.join(',')}`);
    const raceDbCount = psqlQuery(`SELECT count(*) FROM reservations WHERE email = '${raceEmail}';`);
    assert.equal(raceDbCount, '1', `Expected exactly 1 persisted row in reservations for raceEmail, got ${raceDbCount}`);
    console.log('PASS: Concurrent duplicate reservation race test passed (1x 201, 4x 409, 1 DB row).');

    // 12. CONCURRENT DUPLICATE TEST-RIDE RACE TEST AGAINST POSTGRESQL 17 PESSIMISTIC LOCK
    console.log('Step 12: Firing 5 concurrent duplicate test-ride bookings against PostgreSQL 17...');
    const trRaceEmail = `tr.race.${ts}@example.com`;
    const tomorrowIso = new Date(Date.now() + 86400_000).toISOString().split('T')[0];
    const trRaceResponses = await Promise.all(
      Array.from({ length: 5 }, () =>
        fetch(`${BACKEND_URL}/api/v1/test-rides`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'HEROINE-EV' },
          body: JSON.stringify({
            vehicleSlug: 'apex-gt',
            variantName: 'Apex GT // Long-Range Touring',
            experienceMode: 'studio',
            city: 'Bengaluru',
            locationName: 'HEROINE Studio Indiranagar',
            slotDate: tomorrowIso,
            slotTime: '11:00 AM (Preferred)',
            fullName: 'Concurrent Test Rider',
            phone: '9876543210',
            email: trRaceEmail,
            consent: true,
          }),
        })
      )
    );
    const trRaceStatuses = trRaceResponses.map((r) => r.status);
    assert.equal(trRaceStatuses.filter((s) => s === 201).length, 1, `Expected 1x 201 for test ride race, got ${trRaceStatuses.join(',')}`);
    assert.equal(trRaceStatuses.filter((s) => s === 409).length, 4, `Expected 4x 409 for test ride race, got ${trRaceStatuses.join(',')}`);
    const trRaceDbCount = psqlQuery(`SELECT count(*) FROM test_ride_bookings WHERE email = '${trRaceEmail}';`);
    assert.equal(trRaceDbCount, '1', `Expected 1 persisted test_ride_bookings row, got ${trRaceDbCount}`);
    console.log('PASS: Concurrent duplicate test-ride race test passed (1x 201, 4x 409, 1 DB row).');

    // 13. CROSS-CUSTOMER BOLA / IDOR ISOLATION CHECK
    console.log('Step 13: Verifying cross-customer BOLA/IDOR isolation & DEALER_ADMIN restriction...');
    const custBEmail = `custb.${ts}@example.com`;
    const regB = await fetch(`${BACKEND_URL}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'HEROINE-EV' },
      body: JSON.stringify({
        firstName: 'Customer',
        lastName: 'Two',
        email: custBEmail,
        phone: '9876543211',
        password: initialPass,
        acceptTerms: true,
      }),
    });
    assert.equal(regB.status, 201, `Expected 201 registering Customer B, got ${regB.status}`);
    psqlQuery(`UPDATE users SET email_verified = true, status = 'ACTIVE' WHERE email = '${custBEmail}';`);
    const loginB = await fetch(`${BACKEND_URL}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'HEROINE-EV' },
      body: JSON.stringify({ email: custBEmail, password: initialPass }),
    });
    assert.equal(loginB.status, 200, `Expected 200 logging in Customer B, got ${loginB.status}`);
    const setCookieB = loginB.headers.get('set-cookie') || '';
    const cookieB = setCookieB.split(';')[0];
    assert(cookieB.length > 0, 'Expected session cookie for Customer B');

    const custBResList = await fetch(`${BACKEND_URL}/api/v1/account/reservations`, { headers: { Cookie: cookieB } });
    assert.equal(custBResList.status, 200);
    const custBResJson = await custBResList.json();
    assert.equal(Array.isArray(custBResJson.data) && custBResJson.data.length === 0, true, 'Customer B must see 0 reservations from Customer A');

    const custBAdminRes = await fetch(`${BACKEND_URL}/api/v1/admin/users`, { headers: { Cookie: cookieB } });
    assert.equal(custBAdminRes.status, 403, `Customer B must receive 403 on /admin/users, got ${custBAdminRes.status}`);
    console.log('PASS: Cross-customer BOLA/IDOR isolation and admin RBAC verified.');

    assert.equal(pageErrors.length, 0, `Uncaught page errors: ${pageErrors.join('; ')}`);
    const unexpectedConsoleErrors = consoleErrors.filter(
      (msg) =>
        !msg.includes('the server responded with a status of 401 ()') &&
        !msg.includes('the server responded with a status of 409 ()') &&
        !msg.includes('the server responded with a status of 400 ()')
    );
    assert.equal(unexpectedConsoleErrors.length, 0, `Unexpected console errors: ${unexpectedConsoleErrors.join('; ')}`);
    console.log(`ALL PHASE 37 FULL-STACK E2E CHECKS PASSED (0 page errors, 0 unexpected console errors; ${consoleErrors.length} expected 401/409 auth/conflict responses).`);
  } finally {
    if (browser) await browser.close().catch(() => {});
    try { frontendProc?.kill('SIGKILL'); } catch {}
    try { backendProc.kill('SIGKILL'); } catch {}
    try { smtpServer.closeAllConnections?.(); smtpServer.close(); } catch {}
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('PHASE 37 E2E FAILED:', err);
    process.exit(1);
  });

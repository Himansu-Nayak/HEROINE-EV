import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(process.cwd(), '.tmp-p24-test-'));
after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  [
    'tsc',
    'src/data/odisha.ts',
    'src/lib/auth/sms-otp-adapter.ts',
    'src/lib/i18n/odisha-locales.ts',
    'src/lib/email/email-templates/layout.ts',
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
    '--noCheck',
  ],
  { stdio: 'pipe', shell: process.platform === 'win32' }
);

const req = createRequire(import.meta.url);
const {
  ODISHA_DISTRICTS,
  ODISHA_CHARGING_SUMMARY,
} = req(path.join(outDir, 'data', 'odisha.js'));
const {
  normalizeIndianMobileToE164,
  getSmsOtpProviderStatus,
  buildDltOtpSmsBody,
  sendDltSmsOtp,
} = req(path.join(outDir, 'lib', 'auth', 'sms-otp-adapter.js'));
const { ODISHA_UI_COPY } = req(path.join(outDir, 'lib', 'i18n', 'odisha-locales.js'));
const { renderHeroineEmailHtml } = req(path.join(outDir, 'lib', 'email', 'email-templates', 'layout.js'));

test('All 30 official Odisha districts are present with unique IDs and digital coverage', () => {
  assert.equal(ODISHA_DISTRICTS.length, 30);
  const ids = new Set(ODISHA_DISTRICTS.map((d) => d.id));
  assert.equal(ids.size, 30);
  for (const d of ODISHA_DISTRICTS) {
    assert.equal(d.digitalServiceStatus, 'DIGITAL_SERVICE_AVAILABLE');
    assert.ok(d.odiaName.length > 0);
  }
});

test('Odisha charging summary preserves PIB Dec 2025 source and counts', () => {
  assert.equal(ODISHA_CHARGING_SUMMARY.totalInstalledStations, 606);
  assert.equal(ODISHA_CHARGING_SUMMARY.fastChargers + ODISHA_CHARGING_SUMMARY.slowChargers, 606);
  assert.equal(ODISHA_CHARGING_SUMMARY.reportedDate, '2025-12-16');
});

test('Indian +91 E.164 phone normalization and DLT SMS adapter fail closed', async () => {
  assert.equal(normalizeIndianMobileToE164('9876543210'), '+919876543210');
  assert.equal(normalizeIndianMobileToE164('09876543210'), '+919876543210');
  assert.equal(normalizeIndianMobileToE164('+91 98765-43210'), '+919876543210');
  assert.equal(normalizeIndianMobileToE164('12345'), null);

  const status = getSmsOtpProviderStatus();
  assert.equal(status.configured, false);

  const body = buildDltOtpSmsBody({ otp: '123456', purpose: 'RESERVATION' });
  assert.ok(body.includes('HEROINE-EV'));
  assert.ok(body.includes('Kampa Infra and Renewable Energy Developer Private Limited'));

  const res = await sendDltSmsOtp({ phone: '9876543210', otp: '123456', purpose: 'LOGIN' });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'SMS_PROVIDER_NOT_CONFIGURED');
});

test('Branded email layout includes Heroine-EV and Kampa Infra logos and corporate footer', () => {
  const html = renderHeroineEmailHtml({
    eyebrow: 'OTP Verification',
    title: 'Your Heroine-EV verification code',
    bodyHtml: '<p>Code: 123456</p>',
  });
  assert.ok(html.includes('heroine-ev-logo.png'));
  assert.ok(html.includes('kampa-infra-logo.png'));
  assert.ok(html.includes('Kampa Infra and Renewable Energy Developer Private Limited'));
});

test('English and Odia UI copy provides non-blocking roadside notice', () => {
  assert.ok(ODISHA_UI_COPY.en.roadsideBanner.includes('never blocked by OTP'));
  assert.ok(ODISHA_UI_COPY.or.loginHeading.includes('HEROINE-EV'));
});

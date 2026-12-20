import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(process.cwd(), '.tmp-p49-test-'));
after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  [
    'tsc',
    'src/data/odisha-network.ts',
    'src/data/odisha.ts',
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
  ODISHA_VERIFIED_NETWORK,
  ODISHA_NETWORK_BRAND,
  ODISHA_NETWORK_DISCLOSURE,
  ODISHA_NETWORK_CLAIMS,
} = req(path.join(outDir, 'odisha-network.js'));
const {
  ODISHA_DISTRICTS,
  ODISHA_CHARGING_DISCOVERY,
  ODISHA_CHARGING_SUMMARY,
} = req(path.join(outDir, 'odisha.js'));

test('Phase 49 brand and network truth model is centralized and honest', () => {
  assert.equal(ODISHA_NETWORK_BRAND.stateLine, 'ODISHA. POWERED BY ELECTRIC.');
  assert.ok(ODISHA_NETWORK_BRAND.networkLine.includes('400+ EV Stations'));
  assert.equal(ODISHA_VERIFIED_NETWORK.reportedStatewideInstalledStations, 606);
  assert.equal(
    ODISHA_VERIFIED_NETWORK.reportedFastChargers + ODISHA_VERIFIED_NETWORK.reportedSlowChargers,
    606
  );
  assert.equal(ODISHA_VERIFIED_NETWORK.heroineEvOwnedVerified, 0);
  assert.equal(ODISHA_VERIFIED_NETWORK.heroineEvOperatedVerified, 0);
  assert.equal(ODISHA_VERIFIED_NETWORK.partnerStationsVerified, 0);
  assert.equal(ODISHA_VERIFIED_NETWORK.plannedStationsVerified, 0);
  assert.equal(ODISHA_VERIFIED_NETWORK.underDevelopmentStationsVerified, 0);
  assert.equal(ODISHA_VERIFIED_NETWORK.districtsTotal, 30);
  assert.equal(ODISHA_VERIFIED_NETWORK.districtsWithDigitalServiceCoverage, 30);
  assert.equal(ODISHA_VERIFIED_NETWORK.liveOcppTelemetryIntegrated, false);
  assert.equal(ODISHA_VERIFIED_NETWORK.coordinatesVerified, false);
  assert.ok(ODISHA_NETWORK_DISCLOSURE.includes('PRID=2204635'));
  assert.ok(ODISHA_NETWORK_DISCLOSURE.includes('does not claim ownership'));
  assert.equal(ODISHA_NETWORK_CLAIMS.length, 1);
  assert.ok(ODISHA_NETWORK_CLAIMS[0].qualifier.includes('not all are owned'));
});

test('Odisha legacy summary keeps source and adds verified-category zeros', () => {
  assert.equal(ODISHA_CHARGING_SUMMARY.totalInstalledStations, 606);
  assert.equal(ODISHA_CHARGING_SUMMARY.heroineEvOwnedStationsVerified, 0);
  assert.equal(ODISHA_CHARGING_SUMMARY.heroineEvOperatedStationsVerified, 0);
  assert.equal(ODISHA_CHARGING_SUMMARY.partnerStationsVerified, 0);
  assert.equal(ODISHA_CHARGING_SUMMARY.plannedStationsVerified, 0);
});

test('District discovery contains no fabricated coordinates or per-district counts', () => {
  assert.equal(ODISHA_DISTRICTS.length, 30);
  assert.equal(ODISHA_CHARGING_DISCOVERY.length, 30);
  for (const node of ODISHA_CHARGING_DISCOVERY) {
    assert.equal(node.coordinates, null);
    assert.equal(node.stationCount, null);
    assert.equal(node.ownedByHeroineEv, false);
    assert.equal(node.liveTelemetryVerified, false);
  }
});

test('Customer-facing source files contain Odisha brand and remove fabricated claims', () => {
  const home = fs.readFileSync(path.join('src', 'app', '(consumer)', 'page.tsx'), 'utf8');
  assert.ok(home.includes('ODISHA_NETWORK_BRAND.stateLine'));
  assert.ok(home.includes('ODISHA_NETWORK_BRAND.networkLine'));
  assert.ok(!home.includes('2,412'));
  assert.ok(!home.includes('1,240 Swaps'));
  assert.ok(!home.includes('AUTOCAR'));
  assert.ok(!home.includes('TOPGEAR'));
  assert.ok(!home.includes('EV TIMES'));
  assert.ok(!home.includes('68 Studios'));
  assert.ok(home.includes('Precision in Motion'));

  const ecosystem = fs.readFileSync(path.join('src', 'data', 'ecosystem.ts'), 'utf8');
  assert.ok(!ecosystem.includes('Indiranagar'));
  assert.ok(!ecosystem.includes('Bengaluru'));
  assert.ok(!ecosystem.includes('Bandra'));
  assert.ok(!ecosystem.includes('Gurugram'));

  const locator = fs.readFileSync(
    path.join('src', 'app', '(consumer)', 'charging', 'locator', 'page.tsx'),
    'utf8'
  );
  assert.ok(!locator.includes('Demo Node'));
  assert.ok(!locator.includes('Reserve Battery Swap'));
  assert.ok(locator.includes('ODISHA_CHARGING_DISCOVERY'));

  const dealers = fs.readFileSync(path.join('src', 'app', '(consumer)', 'dealers', 'page.tsx'), 'utf8');
  assert.ok(!dealers.includes('STUDIO_COORDS'));
  assert.ok(!dealers.includes('Indiranagar, Koramangala'));
  assert.ok(dealers.includes('No verified Odisha network locations'));
});

test('Sitemap includes Odisha coverage and excludes unverified flagship route', () => {
  const sitemap = fs.readFileSync(path.join('src', 'app', 'sitemap.ts'), 'utf8');
  assert.ok(sitemap.includes("'/charging/coverage'"));
  assert.ok(!sitemap.includes("'/dealers/indiranagar'"));
});

import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'heroine-cfg-test-'));
after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  [
    'tsc',
    'src/lib/configurator/engine.ts',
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
  CONFIGURATOR_VEHICLES,
  buildConfigurationSummary,
  computeConfigRef,
  getDefaultConfiguration,
  isAccessoryCompatible,
  parseConfigFromSearchParams,
  serializeConfigToSearchParams,
  validateAndNormalizeConfiguration,
} = req(path.join(outDir, 'lib', 'configurator', 'engine.js'));

test('Default configuration selects verified Pulse S model and base price', () => {
  const def = getDefaultConfiguration();
  const summary = buildConfigurationSummary(def);
  assert.equal(summary.facts.vehicle.id, 'pulse-s');
  assert.equal(summary.facts.verifiedBasePriceInr, 139900);
  assert.equal(summary.unverified.quotationRequired, false);
  assert.match(summary.configRef, /^HRN-CFG-[0-9A-F]{8}$/);
});

test('All 3 vehicle models preserve verified prices and finishes', () => {
  const expected = {
    'pulse-s': 139900,
    'apex-gt': 159900,
    'veloce-urban': 119900,
  };
  for (const v of CONFIGURATOR_VEHICLES) {
    assert.equal(v.priceInr, expected[v.id]);
    assert.ok(v.finishes.length === 3);
  }
});

test('Accessory compatibility blocks touring-top-box on veloce-urban', () => {
  assert.equal(isAccessoryCompatible('touring-top-box', 'pulse-s'), true);
  assert.equal(isAccessoryCompatible('touring-top-box', 'apex-gt'), true);
  assert.equal(isAccessoryCompatible('touring-top-box', 'veloce-urban'), false);

  const normalized = validateAndNormalizeConfiguration({
    vehicleId: 'veloce-urban',
    finishId: 'pure-polar',
    accessoryIds: ['touring-top-box', 'smart-nfc-key-fob'],
  });
  assert.equal(normalized.isValid, false);
  assert.deepEqual(normalized.configuration.accessoryIds, ['smart-nfc-key-fob']);
  assert.ok(normalized.warnings.some((w) => w.includes('not compatible')));
});

test('Incomplete accessory pricing triggers quotationRequired without fabricating totals', () => {
  const summary = buildConfigurationSummary({
    vehicleId: 'apex-gt',
    finishId: 'midnight-core',
    accessoryIds: ['home-dock-pro'],
  });
  assert.equal(summary.facts.verifiedBasePriceInr, 159900);
  assert.equal(summary.facts.verifiedAccessoryPriceInr, 0);
  assert.equal(summary.unverified.accessoriesPricingIncomplete, true);
  assert.equal(summary.unverified.quotationRequired, true);
});

test('Invalid vehicle and finish IDs normalize safely without throwing', () => {
  const normalized = validateAndNormalizeConfiguration({
    vehicleId: 'non-existent-model',
    finishId: 'fake-neon-gold',
    accessoryIds: ['fake-acc', 'home-dock-pro', 'home-dock-pro'],
  });
  assert.equal(normalized.isValid, false);
  assert.equal(normalized.configuration.vehicleId, 'pulse-s');
  assert.equal(normalized.configuration.finishId, 'cyber-quartz');
  assert.deepEqual(normalized.configuration.accessoryIds, ['home-dock-pro']);
});

test('Shareable URL round-trip preserves valid selections and configRef', () => {
  const cfg = {
    vehicleId: 'apex-gt',
    variantId: 'apex-gt-standard',
    finishId: 'hyper-crimson',
    accessoryIds: ['home-dock-pro', 'touring-top-box'],
  };
  const params = serializeConfigToSearchParams(cfg);
  const parsed = parseConfigFromSearchParams(params);
  assert.equal(parsed.isValid, true);
  assert.deepEqual(parsed.configuration, cfg);
  assert.equal(params.get('config'), computeConfigRef(cfg));
});

test('Reservation API revalidates configuration server-side', () => {
  const routeSrc = fs.readFileSync(
    path.resolve('src/app/api/reservations/route.ts'),
    'utf8'
  );
  assert.ok(routeSrc.includes('buildConfigurationSummary'));
  assert.ok(routeSrc.includes('verifiedBasePriceInr'));
});

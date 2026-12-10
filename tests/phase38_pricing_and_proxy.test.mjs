import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  reconcileVehiclePricing,
  getAuthoritativeCatalogAudit,
} from '../src/lib/pricing/authoritative-catalog.ts';

const ROOT = process.cwd();

test('authoritative catalog reconciles Pulse S and Apex GT and flags Veloce Urban mismatch', () => {
  const pulse = reconcileVehiclePricing('pulse-s');
  assert.equal(pulse.exShowroomInr, 139900);
  assert.equal(pulse.pricingAuthorityStatus, 'VERIFIED_MATCH');
  assert.equal(pulse.onRoadStatus, 'QUOTATION_REQUIRED');
  assert.equal(pulse.onRoadInr, null);

  const apex = reconcileVehiclePricing('apex-gt');
  assert.equal(apex.exShowroomInr, 159900);
  assert.equal(apex.pricingAuthorityStatus, 'VERIFIED_MATCH');

  const veloce = reconcileVehiclePricing('veloce-urban');
  assert.equal(veloce.exShowroomInr, 114900);
  assert.equal(veloce.pricingAuthorityStatus, 'PENDING_OWNER_CONFIRMATION');
  assert.ok(veloce.discrepancyNote?.includes('114900'));
  assert.ok(veloce.discrepancyNote?.includes('119900'));

  const audit = getAuthoritativeCatalogAudit();
  assert.equal(audit.length, 3);
});

test('no Next.js API route contains prototypeMode: true', () => {
  const apiDir = path.join(ROOT, 'src', 'app', 'api');
  const routeFiles = fs
    .readdirSync(apiDir, { recursive: true })
    .filter((f) => String(f).endsWith('route.ts'));
  assert.equal(routeFiles.length, 8);
  for (const rel of routeFiles) {
    const content = fs.readFileSync(path.join(apiDir, String(rel)), 'utf8');
    assert.equal(
      content.includes('prototypeMode'),
      false,
      `Prototype flag still present in src/app/api/${rel}`
    );
  }
});

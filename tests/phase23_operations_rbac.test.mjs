import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'heroine-p23-test-'));
after(() => {
  fs.rmSync(outDir, { recursive: true, force: true });
});

execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  [
    'tsc',
    'src/lib/operations/rbac.ts',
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
  hasPermission,
  canAccessDealerRecord,
  canAccessCustomerRecord,
  canManuallyMarkReservationPaid,
  maskEmail,
  maskPhone,
} = req(path.join(outDir, 'rbac.js'));

test('Enterprise RBAC enforces least privilege across roles', () => {
  assert.equal(hasPermission(['CUSTOMER'], 'CRM_READ'), false);
  assert.equal(hasPermission(['AUDITOR'], 'AUDIT_READ'), true);
  assert.equal(hasPermission(['AUDITOR'], 'CRM_WRITE'), false);
  assert.equal(hasPermission(['DEALER_SALES_EXECUTIVE'], 'INVENTORY_ADJUST'), false);
  assert.equal(hasPermission(['DEALER_OWNER'], 'INVENTORY_ADJUST'), true);
  assert.equal(hasPermission(['SERVICE_ADVISOR'], 'SERVICE_WRITE'), true);
  assert.equal(hasPermission(['SERVICE_ADVISOR'], 'DEALER_MANAGE'), false);
});

test('Dealer isolation blocks cross-dealer access while allowing global admin scope', () => {
  const dealerA = { userId: 'u-1', roles: ['DEALER_OWNER'], dealerId: 'dealer-indiranagar' };
  assert.equal(canAccessDealerRecord(dealerA, 'dealer-indiranagar'), true);
  assert.equal(canAccessDealerRecord(dealerA, 'dealer-koramangala'), false);
  assert.equal(canAccessDealerRecord(dealerA, null), false);

  const globalOps = { userId: 'u-2', roles: ['OPERATIONS_MANAGER'], dealerId: null };
  assert.equal(canAccessDealerRecord(globalOps, 'dealer-koramangala'), true);
});

test('Customer ownership prevents cross-account IDOR', () => {
  const customer = { userId: 'cust-1', roles: ['CUSTOMER'] };
  assert.equal(canAccessCustomerRecord(customer, 'cust-1'), true);
  assert.equal(canAccessCustomerRecord(customer, 'cust-2'), false);
});

test('Manual payment status override is always forbidden and PII masking works', () => {
  assert.equal(canManuallyMarkReservationPaid(), false);
  assert.equal(maskEmail('rider@heroineev.com'), 'r***@heroineev.com');
  assert.equal(maskPhone('+91 98765 43210'), '******3210');
});

test('Flyway V12 defines dealer_users, vehicle_inventory, inventory_movements, and service_requests', () => {
  const sql = fs.readFileSync(
    path.resolve('backend/src/main/resources/db/migration/V12__phase23_operations_inventory_service.sql'),
    'utf8'
  );
  assert.ok(sql.includes('CREATE TABLE dealer_users'));
  assert.ok(sql.includes('CREATE TABLE vehicle_inventory'));
  assert.ok(sql.includes('CREATE TABLE inventory_movements'));
  assert.ok(sql.includes('CREATE TABLE service_requests'));
  assert.ok(sql.includes('chk_inventory_non_negative'));
});

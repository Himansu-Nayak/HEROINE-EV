import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'heroine-p19-test-'));
execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  [
    'tsc',
    'src/lib/api/configuration.ts',
    'src/lib/api/errors.ts',
    'src/lib/api/types.ts',
    'src/lib/api/client.ts',
    'src/lib/api/endpoints/admin.ts',
    'src/lib/api/endpoints/account.ts',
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
  ],
  { stdio: 'pipe', shell: process.platform === 'win32' }
);

const require = createRequire(import.meta.url);
const {
  fetchAdminNotificationMetrics,
  fetchAdminNotificationsPaged,
} = require(path.join(outDir, 'endpoints', 'admin.js'));
const {
  fetchCustomerPreferences,
  updateCustomerPreferences,
} = require(path.join(outDir, 'endpoints', 'account.js'));

function mockFetchOnce(status, payload) {
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    mockFetchOnce.lastCall = { url, init };
    return new Response(JSON.stringify(payload), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  return () => {
    globalThis.fetch = original;
  };
}

test('Phase 19 notification metrics, channel filter, and customer preferences endpoints', async () => {
  const r1 = mockFetchOnce(200, {
    success: true,
    data: { metrics: { pendingQueueSize: 2 }, providerConfigured: { EMAIL: false, WHATSAPP: false, SMS: false } },
  });
  try {
    const m = await fetchAdminNotificationMetrics();
    assert.equal(m.metrics.pendingQueueSize, 2);
    assert.equal(m.providerConfigured.EMAIL, false);
  } finally {
    r1();
  }

  const r2 = mockFetchOnce(200, {
    success: true,
    data: { items: [], page: 0, size: 15, totalItems: 0, totalPages: 0 },
  });
  try {
    await fetchAdminNotificationsPaged({ status: 'NOT_CONFIGURED', channel: 'EMAIL', page: 0, size: 15 });
    assert.ok(mockFetchOnce.lastCall.url.includes('channel=EMAIL'));
  } finally {
    r2();
  }

  const r3 = mockFetchOnce(200, {
    success: true,
    data: { emailUpdates: true, whatsappUpdates: false, smsUpdates: false, essentialTransactional: true },
  });
  try {
    const p = await fetchCustomerPreferences();
    assert.equal(p.essentialTransactional, true);
  } finally {
    r3();
  }

  const r4 = mockFetchOnce(200, {
    success: true,
    data: { emailUpdates: true, whatsappUpdates: true, smsUpdates: false, essentialTransactional: true },
  });
  try {
    const p = await updateCustomerPreferences({ emailUpdates: true, whatsappUpdates: true, smsUpdates: false });
    assert.equal(p.whatsappUpdates, true);
  } finally {
    r4();
  }
});

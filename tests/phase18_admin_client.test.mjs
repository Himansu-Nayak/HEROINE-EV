import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'heroine-admin-test-'));
execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  [
    'tsc',
    'src/lib/api/configuration.ts',
    'src/lib/api/errors.ts',
    'src/lib/api/types.ts',
    'src/lib/api/client.ts',
    'src/lib/api/endpoints/admin.ts',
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
  fetchAdminDashboardSummary,
  fetchAdminLeadsPaged,
  assignAdminLead,
  addAdminLeadNote,
  updateAdminDealerStatus,
  expireOverdueReservations,
  retryAdminNotification,
} = require(path.join(outDir, 'endpoints', 'admin.js'));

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

test('admin API client hits expected endpoints and parses paginated responses', async () => {
  const r1 = mockFetchOnce(200, {
    success: true,
    data: { totalLeads: 5, activeDealers: 4, recentAuditLogs: [] },
  });
  try {
    const summary = await fetchAdminDashboardSummary();
    assert.equal(summary.totalLeads, 5);
    assert.ok(mockFetchOnce.lastCall.url.endsWith('/admin/dashboard/summary'));
  } finally {
    r1();
  }

  const r2 = mockFetchOnce(200, {
    success: true,
    data: { items: [{ id: 'l1', status: 'NEW' }], page: 0, size: 15, totalItems: 1, totalPages: 1 },
  });
  try {
    const page = await fetchAdminLeadsPaged({ status: 'NEW', q: 'vikram', page: 0, size: 15 });
    assert.equal(page.items.length, 1);
    assert.ok(mockFetchOnce.lastCall.url.includes('/admin/leads/paged?'));
  } finally {
    r2();
  }

  const r3 = mockFetchOnce(200, { success: true, data: { id: 'l1', assignedToUserId: 'u1' } });
  try {
    const lead = await assignAdminLead('l1', 'u1');
    assert.equal(lead.assignedToUserId, 'u1');
  } finally {
    r3();
  }

  const r4 = mockFetchOnce(201, { success: true, data: { id: 'n1', noteType: 'CALL' } });
  try {
    const note = await addAdminLeadNote('l1', 'CALL', 'Called customer');
    assert.equal(note.noteType, 'CALL');
  } finally {
    r4();
  }

  const r5 = mockFetchOnce(200, { success: true, data: { id: 'd1', active: false } });
  try {
    const dealer = await updateAdminDealerStatus('d1', false);
    assert.equal(dealer.active, false);
  } finally {
    r5();
  }

  const r6 = mockFetchOnce(200, { success: true, data: { expiredCount: 2 } });
  try {
    const exp = await expireOverdueReservations();
    assert.equal(exp.expiredCount, 2);
  } finally {
    r6();
  }

  const r7 = mockFetchOnce(200, { success: true, data: { id: 'ev1', status: 'PENDING', attemptCount: 1 } });
  try {
    const ev = await retryAdminNotification('ev1');
    assert.equal(ev.attemptCount, 1);
  } finally {
    r7();
  }
});

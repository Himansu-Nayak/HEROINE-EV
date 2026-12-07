import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'heroine-biz-test-'));
execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  [
    'tsc',
    'src/lib/api/configuration.ts',
    'src/lib/api/errors.ts',
    'src/lib/api/types.ts',
    'src/lib/api/client.ts',
    'src/lib/api/endpoints/business.ts',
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
  fetchDealers,
  fetchDealerBySlug,
  submitInquiry,
  createTestRide,
  fetchTestRideByPassCode,
  createReservation,
} = require(path.join(outDir, 'endpoints', 'business.js'));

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

test('fetchDealers and fetchDealerBySlug hit expected endpoints', async () => {
  const restore1 = mockFetchOnce(200, {
    success: true,
    data: [{ id: '1', slug: 'indiranagar', name: 'Studio', city: 'Bengaluru', address: '100 Ft Rd', operatingHours: '10-8', flagship: true }],
  });
  try {
    const list = await fetchDealers('Bengaluru');
    assert.equal(list.length, 1);
    assert.ok(mockFetchOnce.lastCall.url.endsWith('/dealers?city=Bengaluru'));
  } finally {
    restore1();
  }

  const restore2 = mockFetchOnce(200, {
    success: true,
    data: { id: '1', slug: 'indiranagar', name: 'Studio', city: 'Bengaluru', address: '100 Ft Rd', operatingHours: '10-8', flagship: true },
  });
  try {
    const dealer = await fetchDealerBySlug('indiranagar');
    assert.equal(dealer.slug, 'indiranagar');
    assert.ok(mockFetchOnce.lastCall.url.endsWith('/dealers/indiranagar'));
  } finally {
    restore2();
  }
});

test('submitInquiry, createTestRide, fetchTestRideByPassCode, and createReservation parse backend responses', async () => {
  const r1 = mockFetchOnce(201, {
    success: true,
    data: { leadId: 'lead-1', status: 'NEW', createdAt: '2026-12-01T10:00:00Z' },
  });
  try {
    const res = await submitInquiry({
      topic: 'Vehicle Inquiry',
      fullName: 'Aarav Mehta',
      email: 'aarav@example.com',
      message: 'Need details on Pulse S delivery.',
    });
    assert.equal(res.leadId, 'lead-1');
    assert.equal(res.status, 'NEW');
  } finally {
    r1();
  }

  const r2 = mockFetchOnce(201, {
    success: true,
    data: {
      id: 'tr-1',
      passCode: 'HRN-1001-PUL',
      vehicleSlug: 'pulse-s',
      vehicleName: 'HEROINE Pulse S',
      variantName: 'Pulse S // Hyper Dual-Pack',
      experienceMode: 'studio',
      city: 'Bengaluru',
      locationName: 'HEROINE Space Indiranagar',
      slotDate: '2026-12-10',
      slotTime: '11:00 AM (Preferred)',
      fullName: 'Aarav Mehta',
      status: 'SCHEDULED',
      createdAt: '2026-12-01T10:00:00Z',
    },
  });
  try {
    const tr = await createTestRide({
      vehicleSlug: 'pulse-s',
      variantName: 'Pulse S // Hyper Dual-Pack',
      experienceMode: 'studio',
      city: 'Bengaluru',
      locationName: 'HEROINE Space Indiranagar',
      dealerSlug: 'indiranagar',
      slotDate: '2026-12-10',
      slotTime: '11:00 AM (Preferred)',
      fullName: 'Aarav Mehta',
      phone: '9876543210',
      email: 'aarav@example.com',
    });
    assert.equal(tr.passCode, 'HRN-1001-PUL');
  } finally {
    r2();
  }

  const r3 = mockFetchOnce(200, {
    success: true,
    data: { passCode: 'HRN-1001-PUL', status: 'SCHEDULED' },
  });
  try {
    const pass = await fetchTestRideByPassCode('HRN-1001-PUL');
    assert.equal(pass.passCode, 'HRN-1001-PUL');
  } finally {
    r3();
  }

  const r4 = mockFetchOnce(201, {
    success: true,
    data: {
      id: 'res-1',
      reservationCode: 'RES-123456',
      vehicleSlug: 'pulse-s',
      vehicleName: 'HEROINE Pulse S',
      colorwaySlug: 'obsidian-matte',
      city: 'Bengaluru',
      fullName: 'Aarav Mehta',
      status: 'HELD',
      createdAt: '2026-12-01T10:00:00Z',
    },
  });
  try {
    const res = await createReservation({
      vehicleSlug: 'pulse-s',
      colorwaySlug: 'obsidian-matte',
      city: 'Bengaluru',
      fullName: 'Aarav Mehta',
      email: 'aarav@example.com',
      phone: '9876543210',
    });
    assert.equal(res.reservationCode, 'RES-123456');
    assert.equal(res.status, 'HELD');
  } finally {
    r4();
  }
});

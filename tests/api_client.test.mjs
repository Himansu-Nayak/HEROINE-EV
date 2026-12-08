import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'heroine-api-test-'));
execFileSync(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  [
    'tsc',
    'src/lib/api/configuration.ts',
    'src/lib/api/errors.ts',
    'src/lib/api/types.ts',
    'src/lib/api/client.ts',
    'src/lib/api/endpoints/vehicles.ts',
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
const { getApiBaseUrl, DEFAULT_API_BASE_URL } = require(path.join(outDir, 'configuration.js'));
const { apiRequest } = require(path.join(outDir, 'client.js'));
const { ApiClientError } = require(path.join(outDir, 'errors.js'));

test('getApiBaseUrl falls back to default and strips trailing slashes', () => {
  const prev = process.env.NEXT_PUBLIC_API_BASE_URL;
  delete process.env.NEXT_PUBLIC_API_BASE_URL;
  assert.equal(getApiBaseUrl(), DEFAULT_API_BASE_URL);

  process.env.NEXT_PUBLIC_API_BASE_URL = 'https://api.heroine-ev.local/api/v1///';
  assert.equal(getApiBaseUrl(), 'https://api.heroine-ev.local/api/v1');

  if (prev === undefined) delete process.env.NEXT_PUBLIC_API_BASE_URL;
  else process.env.NEXT_PUBLIC_API_BASE_URL = prev;
});

test('apiRequest parses success envelope and forwards X-Request-ID', async () => {
  const origFetch = globalThis.fetch;
  let capturedHeaders = null;
  globalThis.fetch = async (_url, init) => {
    capturedHeaders = init?.headers;
    return new Response(
      JSON.stringify({
        success: true,
        data: [{ slug: 'pulse-s', name: 'Pulse S' }],
        message: 'Success',
        timestamp: new Date().toISOString(),
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };
  try {
    const data = await apiRequest('/vehicles');
    assert.equal(data.length, 1);
    assert.equal(data[0].slug, 'pulse-s');
    assert.ok(capturedHeaders['X-Request-ID']);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('apiRequest maps standardized backend error to ApiClientError', async () => {
  const origFetch = globalThis.fetch;
  globalThis.fetch = async () =>
    new Response(
      JSON.stringify({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Vehicle not found', details: [] },
        timestamp: new Date().toISOString(),
      }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    );
  try {
    await assert.rejects(
      () => apiRequest('/vehicles/unknown'),
      (err) => err instanceof ApiClientError && err.status === 404 && err.code === 'NOT_FOUND'
    );
  } finally {
    globalThis.fetch = origFetch;
  }
});

test('apiRequest handles invalid JSON, network errors, and timeouts', async () => {
  const origFetch = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response('<html>502</html>', { status: 502 });
    await assert.rejects(
      () => apiRequest('/vehicles'),
      (err) => err instanceof ApiClientError && err.code === 'INVALID_RESPONSE' && err.status === 502
    );

    globalThis.fetch = async () => {
      throw new Error('ECONNREFUSED');
    };
    await assert.rejects(
      () => apiRequest('/vehicles'),
      (err) => err instanceof ApiClientError && err.code === 'NETWORK_ERROR'
    );

    globalThis.fetch = async (_url, init) =>
      new Promise((_res, rej) => {
        init.signal.addEventListener('abort', () => {
          const e = new Error('Aborted');
          e.name = 'AbortError';
          rej(e);
        });
      });
    await assert.rejects(
      () => apiRequest('/vehicles', { timeoutMs: 30 }),
      (err) => err instanceof ApiClientError && err.code === 'TIMEOUT' && err.status === 408
    );
  } finally {
    globalThis.fetch = origFetch;
  }
});

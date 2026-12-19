import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { validateDisposablePostgresConfig } from './helpers/disposable-postgres-guard.mjs';

function validConfig() {
  const runId = `p48-${new Date().toISOString().replace(/[-:TZ.]/g, '').slice(0, 14)}-${randomUUID().replaceAll('-', '')}`;
  const ownerRoot = path.join(os.tmpdir(), `heroine-phase48-${runId}`);
  fs.mkdirSync(ownerRoot);
  const ownerMarker = path.join(ownerRoot, 'phase48-owner.json');
  const dataDirectory = path.join(ownerRoot, 'data');
  fs.writeFileSync(ownerMarker, JSON.stringify({
    phase: '48.0.1', runId, database: 'h48_012345abcdef', host: '127.0.0.1', port: 55437, dataDirectory,
  }));
  return {
    ownerRoot,
    env: {
      HEROINE_TEST_MODE: 'disposable-postgres', HEROINE_TEST_RUN_ID: runId,
      HEROINE_TEST_DB_NAME: 'h48_012345abcdef', HEROINE_TEST_DB_HOST: '127.0.0.1',
      HEROINE_TEST_DB_PORT: '55437', HEROINE_TEST_PGDATA: dataDirectory,
      HEROINE_TEST_OWNER_MARKER: ownerMarker,
      HEROINE_TEST_PSQL: process.platform === 'win32' ? 'C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe' : '/usr/bin/psql',
      DB_HOST: '127.0.0.1', DB_PORT: '55437', DB_NAME: 'h48_012345abcdef',
      DB_USERNAME: 'test_owner', DB_PASSWORD: 'test-only-placeholder',
    },
  };
}

test('accepts only an explicit marked Phase 48 disposable target', () => {
  const c = validConfig();
  try { assert.equal(validateDisposablePostgresConfig(c.env).database, 'h48_012345abcdef'); }
  finally { fs.rmSync(c.ownerRoot, { recursive: true, force: true }); }
});

for (const [name, change] of [
  ['missing opt-in flag', (env) => { delete env.HEROINE_TEST_MODE; }],
  ['missing run identity', (env) => { delete env.HEROINE_TEST_RUN_ID; }],
  ['legacy incident database', (env) => { env.HEROINE_TEST_DB_NAME = 'HEROINE-EV_TEST'; }],
  ['default PostgreSQL port', (env) => { env.DB_PORT = env.HEROINE_TEST_DB_PORT = '5432'; }],
  ['non-loopback target', (env) => { env.DB_HOST = env.HEROINE_TEST_DB_HOST = 'localhost'; }],
  ['connection-string override', (env) => { env.DATABASE_URL = 'configured'; }],
  ['libpq host override', (env) => { env.PGHOST = '127.0.0.1'; }],
  ['missing ownership marker', (env) => { env.HEROINE_TEST_OWNER_MARKER = path.join(os.tmpdir(), 'missing-phase48-marker.json'); }],
]) {
  test(`rejects ${name} without opening a database connection`, () => {
    const c = validConfig();
    try {
      change(c.env);
      assert.throws(() => validateDisposablePostgresConfig(c.env), /Disposable PostgreSQL guard:/);
    } finally { fs.rmSync(c.ownerRoot, { recursive: true, force: true }); }
  });
}

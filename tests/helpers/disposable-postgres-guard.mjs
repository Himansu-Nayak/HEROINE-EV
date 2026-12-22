import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const FORBIDDEN_TARGETS = new Set(['heroine-ev_test', 'heroine_ev_test', 'heroine-ev', 'heroine_ev', 'heroine_ev_db']);
const OVERRIDE_KEYS = [
  'DATABASE_URL', 'PGHOST', 'PGPORT', 'PGDATABASE', 'PGUSER', 'PGPASSWORD',
  'PGSERVICE', 'PGSERVICEFILE', 'PGSSLMODE', 'PGOPTIONS', 'SPRING_DATASOURCE_URL',
];

function normalized(value) {
  return path.normalize(String(value).replaceAll('/', path.sep)).toLowerCase();
}

function required(env, key) {
  const value = env[key]?.trim();
  if (!value) throw new Error(`Disposable PostgreSQL guard: required ${key} is missing.`);
  return value;
}

export function validateDisposablePostgresConfig(env = process.env) {
  if (env.HEROINE_TEST_MODE !== 'disposable-postgres') {
    throw new Error('Disposable PostgreSQL guard: HEROINE_TEST_MODE must be disposable-postgres.');
  }
  for (const key of OVERRIDE_KEYS) {
    if (env[key]?.trim()) throw new Error(`Disposable PostgreSQL guard: unexpected ${key} override is set.`);
  }

  const runId = required(env, 'HEROINE_TEST_RUN_ID');
  if (!/^p48-[0-9]{14}-[a-f0-9]{32}$/.test(runId)) {
    throw new Error('Disposable PostgreSQL guard: test-run identifier has an invalid format.');
  }
  const database = required(env, 'HEROINE_TEST_DB_NAME');
  if (!/^h48_[a-f0-9]{12}$/.test(database) || FORBIDDEN_TARGETS.has(database.toLowerCase())) {
    throw new Error('Disposable PostgreSQL guard: database name is not an approved Phase 48 disposable name.');
  }
  const host = required(env, 'DB_HOST');
  if (host !== '127.0.0.1' || env.HEROINE_TEST_DB_HOST !== host) {
    throw new Error('Disposable PostgreSQL guard: host must exactly match the isolated loopback target.');
  }
  const portText = required(env, 'DB_PORT');
  const port = Number(portText);
  if (!Number.isInteger(port) || port < 1024 || port > 65535 || port === 5432 || env.HEROINE_TEST_DB_PORT !== portText) {
    throw new Error('Disposable PostgreSQL guard: port must exactly match the dedicated non-default test port.');
  }
  if (required(env, 'DB_NAME') !== database) {
    throw new Error('Disposable PostgreSQL guard: DB_NAME does not match the expected disposable database.');
  }
  const username = required(env, 'DB_USERNAME');
  const password = required(env, 'DB_PASSWORD');
  const dataDirectory = required(env, 'HEROINE_TEST_PGDATA');
  if (!path.isAbsolute(dataDirectory)) {
    throw new Error('Disposable PostgreSQL guard: expected PostgreSQL data directory must be absolute.');
  }
  const ownerMarker = required(env, 'HEROINE_TEST_OWNER_MARKER');
  const expectedRoot = path.join(os.tmpdir(), `heroine-phase48-${runId}`);
  if (normalized(path.dirname(ownerMarker)) !== normalized(expectedRoot)) {
    throw new Error('Disposable PostgreSQL guard: ownership marker is outside this run temporary directory.');
  }
  if (!fs.existsSync(ownerMarker)) {
    throw new Error('Disposable PostgreSQL guard: current run ownership marker is missing.');
  }
  let marker;
  try {
    marker = JSON.parse(fs.readFileSync(ownerMarker, 'utf8'));
  } catch {
    throw new Error('Disposable PostgreSQL guard: ownership marker is unreadable.');
  }
  if (
    marker.phase !== '48.0.1' || marker.runId !== runId || marker.database !== database ||
    marker.host !== host || Number(marker.port) !== port || normalized(marker.dataDirectory) !== normalized(dataDirectory)
  ) {
    throw new Error('Disposable PostgreSQL guard: ownership marker does not match this test run.');
  }
  if (!env.HEROINE_TEST_PSQL || !path.isAbsolute(env.HEROINE_TEST_PSQL)) {
    throw new Error('Disposable PostgreSQL guard: absolute PostgreSQL client path is required.');
  }
  return { runId, database, host, port, username, password, dataDirectory, ownerMarker };
}

export async function assertDisposablePostgres(env = process.env) {
  const config = validateDisposablePostgresConfig(env);
  const { Client } = await import('pg');
  const client = new Client({
    host: config.host, port: config.port, database: config.database,
    user: config.username, password: config.password, ssl: false,
    connectionTimeoutMillis: 5000, application_name: `heroine-phase48-${config.runId}`,
  });
  try {
    await client.connect();
    const result = await client.query(`
      SELECT current_database() AS database_name, current_user AS database_user,
             host(inet_server_addr())::text AS server_address, inet_server_port() AS server_port,
             current_setting('data_directory') AS data_directory,
             current_setting('server_version_num')::integer AS server_version_num,
             current_setting('server_encoding') AS server_encoding,
             current_setting('client_encoding') AS client_encoding,
             run_id, data_directory AS marked_data_directory, database_name AS marked_database
        FROM phase48_guard.phase48_test_identity WHERE singleton = true
    `);
    const identity = result.rows[0];
    if (!identity) throw new Error('Disposable PostgreSQL guard: database run marker row is absent.');
    if (
      identity.database_name !== config.database || identity.marked_database !== config.database ||
      identity.server_address !== '127.0.0.1' || Number(identity.server_port) !== config.port ||
      normalized(identity.data_directory) !== normalized(config.dataDirectory) ||
      normalized(identity.marked_data_directory) !== normalized(config.dataDirectory) ||
      identity.run_id !== config.runId || Number(identity.server_version_num) < 170000 ||
      Number(identity.server_version_num) >= 180000 || identity.server_encoding !== 'UTF8' ||
      identity.client_encoding !== 'UTF8'
    ) {
      const mismatches = [
        identity.database_name !== config.database ? 'database' : null,
        identity.marked_database !== config.database ? 'marked_database' : null,
        identity.server_address !== '127.0.0.1' ? 'server_address' : null,
        Number(identity.server_port) !== config.port ? 'server_port' : null,
        normalized(identity.data_directory) !== normalized(config.dataDirectory) ? 'data_directory' : null,
        normalized(identity.marked_data_directory) !== normalized(config.dataDirectory) ? 'marked_data_directory' : null,
        identity.run_id !== config.runId ? 'run_id' : null,
        Number(identity.server_version_num) < 170000 || Number(identity.server_version_num) >= 180000 ? 'server_version' : null,
        identity.server_encoding !== 'UTF8' ? 'server_encoding' : null,
        identity.client_encoding !== 'UTF8' ? 'client_encoding' : null,
      ].filter(Boolean);
      throw new Error(
        `Disposable PostgreSQL guard: connected server identity does not match the current isolated run (${mismatches.join(', ')}).`
      );
    }
    return {
      database: identity.database_name, user: identity.database_user,
      address: identity.server_address, port: Number(identity.server_port),
      dataDirectory: identity.data_directory, serverVersion: identity.server_version_num,
      serverEncoding: identity.server_encoding, clientEncoding: identity.client_encoding, runId: identity.run_id,
    };
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Disposable PostgreSQL guard:')) throw error;
    throw new Error('Disposable PostgreSQL guard: unable to establish the marked database identity.', { cause: error });
  } finally {
    await client.end().catch(() => undefined);
  }
}

import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';
import { EmailConfigError } from './email-errors';

export interface PgQueryable {
  query<R extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[]
  ): Promise<QueryResult<R>>;
}

export interface PgExecutor {
  isConfigured(): boolean;
  withTransaction<T>(fn: (client: PgQueryable) => Promise<T>): Promise<T>;
  query<R extends QueryResultRow = QueryResultRow>(
    text: string,
    values?: unknown[]
  ): Promise<QueryResult<R>>;
}

let pool: Pool | null = null;
let mockExecutor: PgExecutor | null = null;

export function setMockPgExecutor(executor: PgExecutor | null) {
  mockExecutor = executor;
}

export async function closePgPool(): Promise<void> {
  if (pool) {
    const p = pool;
    pool = null;
    await p.end();
  }
}

export function isPostgresConfigured(): boolean {
  if (mockExecutor) return mockExecutor.isConfigured();
  if (process.env.DATABASE_URL?.trim()) return true;
  return Boolean(
    process.env.DB_HOST?.trim() &&
      process.env.DB_NAME?.trim() &&
      process.env.DB_USERNAME?.trim() &&
      process.env.DB_PASSWORD?.trim()
  );
}

export function assertDurablePersistenceReady(): void {
  const isProdRuntime =
    process.env.NODE_ENV === 'production' &&
    process.env.NEXT_PUBLIC_PROTOTYPE_MODE === 'false';
  if (isProdRuntime && !isPostgresConfigured()) {
    throw new EmailConfigError(
      'PostgreSQL persistence is required in production (NEXT_PUBLIC_PROTOTYPE_MODE=false); in-memory fallback is disabled'
    );
  }
}

function getPool(): Pool {
  if (pool) return pool;
  const sslEnabled =
    process.env.DB_SSL === 'true' || process.env.PGSSLMODE === 'require';
  const ssl = sslEnabled ? { rejectUnauthorized: true } : undefined;
  const connStr = process.env.DATABASE_URL?.trim();
  if (connStr) {
    pool = new Pool({
      connectionString: connStr,
      ssl,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      statement_timeout: 10_000,
    });
    pool.on('error', (err) => {
      console.error('[pg-pool] idle client error:', err.message);
    });
    return pool;
  }
  pool = new Pool({
    host: process.env.DB_HOST?.trim() || '127.0.0.1',
    port: Number(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME?.trim() || 'heroine_ev_db',
    user: process.env.DB_USERNAME?.trim(),
    password: process.env.DB_PASSWORD?.trim(),
    ssl,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
  });
  pool.on('error', (err) => {
    console.error('[pg-pool] idle client error:', err.message);
  });
  return pool;
}

export async function pgQuery<R extends QueryResultRow = QueryResultRow>(
  text: string,
  values?: unknown[]
): Promise<QueryResult<R>> {
  if (mockExecutor) return mockExecutor.query<R>(text, values);
  return getPool().query<R>(text, values);
}

export async function withPgTransaction<T>(
  fn: (client: PgQueryable) => Promise<T>
): Promise<T> {
  if (mockExecutor) return mockExecutor.withTransaction(fn);
  const client: PoolClient = await getPool().connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

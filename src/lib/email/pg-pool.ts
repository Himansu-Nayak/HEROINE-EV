import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';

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

function getPool(): Pool {
  if (pool) return pool;
  const connStr = process.env.DATABASE_URL?.trim();
  if (connStr) {
    pool = new Pool({ connectionString: connStr, max: 10, idleTimeoutMillis: 30_000 });
    return pool;
  }
  pool = new Pool({
    host: process.env.DB_HOST?.trim() || '127.0.0.1',
    port: Number(process.env.DB_PORT || '5432'),
    database: process.env.DB_NAME?.trim() || 'heroine_ev_db',
    user: process.env.DB_USERNAME?.trim(),
    password: process.env.DB_PASSWORD?.trim(),
    max: 10,
    idleTimeoutMillis: 30_000,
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

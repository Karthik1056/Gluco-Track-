import pg from 'pg';
import { env } from './env.js';

const { Pool, types } = pg;

// Keep PostgreSQL DATE values (OID 1082) as raw 'YYYY-MM-DD' strings
// so calendar dates never shift across timezones in JavaScript Date objects.
types.setTypeParser(1082, (val) => val);

// Keep BIGINT (OID 20) safe when within JS safe integer range
types.setTypeParser(20, (val) => (val === null ? null : Number(val)));

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  max: 15,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

export function query(text, params) {
  return pool.query(text, params);
}

export async function withClient(fn) {
  const client = await pool.connect();
  try {
    return await fn(client);
  } finally {
    client.release();
  }
}

export async function closePool() {
  await pool.end();
}

import pg from 'pg';
import { query, closePool } from '../../src/config/db.js';
import { runMigrations } from '../../src/db/migrate.js';
import { env } from '../../src/config/env.js';

export async function ensureTestDatabase() {
  const url = new URL(env.DATABASE_URL);
  const dbName = url.pathname.replace(/^\//, '');

  // Connect to default 'postgres' DB to ensure glucotrack_test exists
  url.pathname = '/postgres';
  const adminClient = new pg.Client({ connectionString: url.toString() });
  await adminClient.connect();
  try {
    const res = await adminClient.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [dbName],
    );
    if (res.rowCount === 0) {
      await adminClient.query(`CREATE DATABASE "${dbName.replaceAll('"', '""')}"`);
    }
  } finally {
    await adminClient.end();
  }

  await runMigrations();
}

export async function resetTables() {
  await query('TRUNCATE TABLE doctor_patients, readings, users RESTART IDENTITY CASCADE');
}

export async function teardownTestDb() {
  await closePool();
}

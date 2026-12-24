import request from 'supertest';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { query } from '../src/config/db.js';
import { ensureTestDatabase, resetTables, teardownTestDb } from './helpers/testDb.js';

const app = createApp();

describe('Auth API', () => {
  beforeAll(async () => {
    await ensureTestDatabase();
  });

  beforeEach(async () => {
    await resetTables();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  it('registers a patient with bcrypt-hashed password and ignores client role escalation', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      name: 'Alice Patient',
      email: 'Alice@Example.com',
      password: 'Password@123',
      role: 'doctor',
    });

    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('alice@example.com');
    expect(res.body.data.user.role).toBe('patient');
    expect(res.body.data.user.password_hash).toBeUndefined();

    const dbRes = await query('SELECT password_hash, role FROM users WHERE email = $1', [
      'alice@example.com',
    ]);
    expect(dbRes.rows[0].role).toBe('patient');
    expect(dbRes.rows[0].password_hash).toMatch(/^\$2[aby]\$/);
    expect(dbRes.rows[0].password_hash).not.toBe('Password@123');
  });

  it('rejects duplicate email registration case-insensitively with 409', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'Password@123',
    });

    const dup = await request(app).post('/api/v1/auth/register').send({
      name: 'Bob Two',
      email: 'BOB@example.com',
      password: 'Password@123',
    });

    expect(dup.status).toBe(409);
  });

  it('logs in with valid credentials and rejects wrong password with generic 401', async () => {
    await request(app).post('/api/v1/auth/register').send({
      name: 'Cara',
      email: 'cara@example.com',
      password: 'Password@123',
    });

    const ok = await request(app).post('/api/v1/auth/login').send({
      email: 'cara@example.com',
      password: 'Password@123',
    });
    expect(ok.status).toBe(200);
    expect(ok.body.data.token).toBeTruthy();

    const bad = await request(app).post('/api/v1/auth/login').send({
      email: 'cara@example.com',
      password: 'WrongPassword',
    });
    expect(bad.status).toBe(401);
    expect(bad.body.error.message).toBe('Invalid email or password.');
  });

  it('protects /auth/me with Bearer token', async () => {
    const noToken = await request(app).get('/api/v1/auth/me');
    expect(noToken.status).toBe(401);

    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Dan',
      email: 'dan@example.com',
      password: 'Password@123',
    });

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${reg.body.data.token}`);
    expect(me.status).toBe(200);
    expect(me.body.data.user.email).toBe('dan@example.com');
  });
});

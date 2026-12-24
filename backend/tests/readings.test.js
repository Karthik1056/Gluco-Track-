import request from 'supertest';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { addDays, getTodayInTimezone } from '../src/utils/dateUtils.js';
import { ensureTestDatabase, resetTables, teardownTestDb } from './helpers/testDb.js';

const app = createApp();
const today = getTodayInTimezone('Asia/Kolkata');
const yesterday = addDays(today, -1);
const tomorrow = addDays(today, 1);

async function registerAndLogin(name, email) {
  const res = await request(app).post('/api/v1/auth/register').send({
    name,
    email,
    password: 'Password@123',
  });
  return res.body.data.token;
}

describe('Readings API', () => {
  beforeAll(async () => {
    await ensureTestDatabase();
  });

  beforeEach(async () => {
    await resetTables();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  it('validates all required rules with exact messages', async () => {
    const token = await registerAndLogin('Alice', 'alice@example.com');

    // Required value
    const missing = await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'morning_fasting', value: '' });
    expect(missing.status).toBe(422);
    expect(missing.body.error.message).toBe('Please enter a glucose value.');

    // Out of range & decimal values
    for (const badVal of [39, 601, 120.5, 'abc']) {
      const res = await request(app)
        .post('/api/v1/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot: 'morning_fasting', value: badVal });
      expect(res.status).toBe(422);
      expect(res.body.error.message).toBe('Value must be between 40 and 600 mg/dl.');
    }

    // Future date
    const future = await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: tomorrow, slot: 'morning_fasting', value: 110 });
    expect(future.status).toBe(422);
    expect(future.body.error.message).toBe('Date cannot be in the future.');

    // Boundary values 40 and 600 succeed
    const low = await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'morning_fasting', value: 40 });
    expect(low.status).toBe(201);

    const high = await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'after_lunch', value: 600 });
    expect(high.status).toBe(201);

    // Duplicate slot when day has < 4 readings
    const dup = await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'after_lunch', value: 140 });
    expect(dup.status).toBe(409);
    expect(dup.body.error.message).toBe('You already have an After lunch reading for this date.');

    // Fill remaining 2 slots -> 4 total
    await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'after_breakfast', value: 130 });
    await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'after_dinner', value: 120 });

    // Precedence: 5th reading on full day returns max-4 message
    const fifth = await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'after_lunch', value: 145 });
    expect(fifth.status).toBe(409);
    expect(fifth.body.error.message).toBe('You can add only 4 readings per day.');
  });

  it('supports editing without self-collision and deleting readings', async () => {
    const token = await registerAndLogin('Alice', 'alice@example.com');

    const created = await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'morning_fasting', value: 95 });
    const id = created.body.data.id;

    // Same slot/date edit succeeds
    const updated = await request(app)
      .put(`/api/v1/readings/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ date: today, slot: 'morning_fasting', value: 102 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.value).toBe(102);

    const del = await request(app)
      .delete(`/api/v1/readings/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(204);

    const after = await request(app)
      .get(`/api/v1/readings/${id}`)
      .set('Authorization', `Bearer ${token}`);
    expect(after.status).toBe(404);
  });

  it('isolates readings across users (404 on cross-user access)', async () => {
    const tokenA = await registerAndLogin('Alice', 'alice@example.com');
    const tokenB = await registerAndLogin('Bob', 'bob@example.com');

    const created = await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: today, slot: 'morning_fasting', value: 105 });
    const id = created.body.data.id;

    const listB = await request(app)
      .get('/api/v1/readings')
      .set('Authorization', `Bearer ${tokenB}`);
    expect(listB.status).toBe(200);
    expect(listB.body.data).toHaveLength(0);

    expect(
      (await request(app).get(`/api/v1/readings/${id}`).set('Authorization', `Bearer ${tokenB}`))
        .status,
    ).toBe(404);
    expect(
      (
        await request(app)
          .put(`/api/v1/readings/${id}`)
          .set('Authorization', `Bearer ${tokenB}`)
          .send({ date: today, slot: 'morning_fasting', value: 120 })
      ).status,
    ).toBe(404);
    expect(
      (await request(app).delete(`/api/v1/readings/${id}`).set('Authorization', `Bearer ${tokenB}`))
        .status,
    ).toBe(404);
  });

  it('paginates and filters readings correctly', async () => {
    const token = await registerAndLogin('Alice', 'alice@example.com');

    // Create 5 readings across 2 days
    for (const slot of ['morning_fasting', 'after_breakfast', 'after_lunch']) {
      await request(app)
        .post('/api/v1/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: today, slot, value: 110 });
    }
    for (const slot of ['morning_fasting', 'after_dinner']) {
      await request(app)
        .post('/api/v1/readings')
        .set('Authorization', `Bearer ${token}`)
        .send({ date: yesterday, slot, value: 125 });
    }

    const page1 = await request(app)
      .get('/api/v1/readings?page=1&limit=2')
      .set('Authorization', `Bearer ${token}`);
    expect(page1.status).toBe(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.meta).toEqual({
      page: 1,
      limit: 2,
      total: 5,
      totalPages: 3,
    });

    const filtered = await request(app)
      .get(`/api/v1/readings?slot=morning_fasting&date=${yesterday}`)
      .set('Authorization', `Bearer ${token}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.data[0].value).toBe(125);
  });
});

import request from 'supertest';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { ensureTestDatabase, resetTables, teardownTestDb } from './helpers/testDb.js';

const app = createApp();

async function registerAndLogin(name, email) {
  const res = await request(app).post('/api/v1/auth/register').send({
    name,
    email,
    password: 'Password@123',
  });
  return res.body.data.token;
}

describe('Reports & Trend API', () => {
  beforeAll(async () => {
    await ensureTestDatabase();
  });

  beforeEach(async () => {
    await resetTables();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  it('computes Daily, MTD, and Previous Month stats with 1-decimal rounding and slot order', async () => {
    const tokenA = await registerAndLogin('Alice', 'alice@example.com');
    const tokenB = await registerAndLogin('Bob', 'bob@example.com');

    // Daily (2026-10-15): 100, 101, 101 -> avg 100.7
    await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'after_dinner', value: 101 });
    await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'morning_fasting', value: 100 });
    await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-15', slot: 'after_lunch', value: 101 });

    // Earlier in Oct (included in MTD, excluded from Daily)
    await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-01', slot: 'morning_fasting', value: 140 });

    // Later in Oct (excluded from MTD for 2026-10-15)
    await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-10-20', slot: 'morning_fasting', value: 250 });

    // Previous month (Sep 2026)
    await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-09-01', slot: 'morning_fasting', value: 90 });
    await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ date: '2026-09-30', slot: 'after_lunch', value: 150 });

    // User B reading on same day must NOT leak into User A's report
    await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ date: '2026-10-15', slot: 'morning_fasting', value: 500 });

    const res = await request(app)
      .get('/api/v1/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${tokenA}`);

    expect(res.status).toBe(200);
    const { daily, monthToDate, monthly } = res.body.data;

    expect(daily.count).toBe(3);
    expect(daily.highest).toBe(101);
    expect(daily.lowest).toBe(100);
    expect(daily.average).toBe(100.7);
    expect(daily.readings.map((r) => r.slot)).toEqual([
      'morning_fasting',
      'after_lunch',
      'after_dinner',
    ]);

    expect(monthToDate.startDate).toBe('2026-10-01');
    expect(monthToDate.endDate).toBe('2026-10-15');
    expect(monthToDate.count).toBe(4);
    expect(monthToDate.highest).toBe(140);
    expect(monthToDate.lowest).toBe(100);
    expect(monthToDate.average).toBe(110.5);

    expect(monthly.startDate).toBe('2026-09-01');
    expect(monthly.endDate).toBe('2026-09-30');
    expect(monthly.count).toBe(2);
    expect(monthly.highest).toBe(150);
    expect(monthly.lowest).toBe(90);
    expect(monthly.average).toBe(120);

    // Trend chart data
    const trend = await request(app)
      .get('/api/v1/reports/trend?month=2026-10')
      .set('Authorization', `Bearer ${tokenA}`);
    expect(trend.status).toBe(200);
    expect(trend.body.data.points).toHaveLength(3);
    expect(trend.body.data.points[1]).toMatchObject({
      date: '2026-10-15',
      average: 100.7,
      morning_fasting: 100,
      after_breakfast: null,
      after_lunch: 101,
      after_dinner: 101,
    });
  });

  it('returns null stats and empty array when there are no readings', async () => {
    const token = await registerAndLogin('Empty', 'empty@example.com');
    const res = await request(app)
      .get('/api/v1/reports?date=2026-10-15')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.daily).toEqual({
      startDate: '2026-10-15',
      endDate: '2026-10-15',
      count: 0,
      levels: { low: 0, inRange: 0, high: 0 },
      highest: null,
      lowest: null,
      average: null,
      readings: [],
    });
  });
});

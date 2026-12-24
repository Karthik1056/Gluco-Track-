import bcrypt from 'bcrypt';
import request from 'supertest';
import { beforeAll, beforeEach, afterAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { query } from '../src/config/db.js';
import { ensureTestDatabase, resetTables, teardownTestDb } from './helpers/testDb.js';

const app = createApp();

async function createDoctor(email = 'doc@glucotrack.local', password = 'Password@123') {
  const hash = await bcrypt.hash(password, 10);
  await query(
    `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, 'doctor')`,
    ['Dr. Test', email, hash],
  );
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  return res.body.data.token;
}

async function createPatient(name, email) {
  const res = await request(app).post('/api/v1/auth/register').send({
    name,
    email,
    password: 'Password@123',
  });
  return res.body.data;
}

describe('Doctor Role & RBAC API', () => {
  beforeAll(async () => {
    await ensureTestDatabase();
  });

  beforeEach(async () => {
    await resetTables();
  });

  afterAll(async () => {
    await teardownTestDb();
  });

  it('enforces RBAC between patients and doctors', async () => {
    const doctorToken = await createDoctor();
    const patient = await createPatient('Ananya', 'ananya@example.com');

    // Patient blocked from doctor routes
    expect(
      (
        await request(app)
          .get('/api/v1/doctor/patients')
          .set('Authorization', `Bearer ${patient.token}`)
      ).status,
    ).toBe(403);

    // Doctor blocked from patient-only reading/report endpoints
    expect(
      (
        await request(app)
          .get('/api/v1/readings')
          .set('Authorization', `Bearer ${doctorToken}`)
      ).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .get('/api/v1/reports')
          .set('Authorization', `Bearer ${doctorToken}`)
      ).status,
    ).toBe(403);
  });

  it('handles assign-by-email, isolation (403), report access, and unassign', async () => {
    const doctorToken = await createDoctor();
    await createDoctor('doc2@glucotrack.local');
    const patient = await createPatient('Meera', 'meera@example.com');

    await request(app)
      .post('/api/v1/readings')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({ date: '2026-10-15', slot: 'morning_fasting', value: 98 });

    // Unassigned -> 403
    expect(
      (
        await request(app)
          .get(`/api/v1/doctor/patients/${patient.user.id}/reports?date=2026-10-15`)
          .set('Authorization', `Bearer ${doctorToken}`)
      ).status,
    ).toBe(403);

    // Assigning non-existent or doctor email -> 404
    expect(
      (
        await request(app)
          .post('/api/v1/doctor/patients')
          .set('Authorization', `Bearer ${doctorToken}`)
          .send({ email: 'nobody@example.com' })
      ).status,
    ).toBe(404);
    expect(
      (
        await request(app)
          .post('/api/v1/doctor/patients')
          .set('Authorization', `Bearer ${doctorToken}`)
          .send({ email: 'doc2@glucotrack.local' })
      ).status,
    ).toBe(404);

    // Assign patient -> 201
    const assigned = await request(app)
      .post('/api/v1/doctor/patients')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ email: 'MEERA@example.com' });
    expect(assigned.status).toBe(201);
    expect(assigned.body.data.totalReadings).toBe(1);

    // Duplicate assign -> 409
    expect(
      (
        await request(app)
          .post('/api/v1/doctor/patients')
          .set('Authorization', `Bearer ${doctorToken}`)
          .send({ email: 'meera@example.com' })
      ).status,
    ).toBe(409);

    // Assigned doctor can read reports & trend
    const rep = await request(app)
      .get(`/api/v1/doctor/patients/${patient.user.id}/reports?date=2026-10-15`)
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(rep.status).toBe(200);
    expect(rep.body.data.daily.average).toBe(98);

    const trend = await request(app)
      .get(`/api/v1/doctor/patients/${patient.user.id}/trend?month=2026-10`)
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(trend.status).toBe(200);
    expect(trend.body.data.points).toHaveLength(1);

    // Unassign -> 204, then reports return 403 again
    expect(
      (
        await request(app)
          .delete(`/api/v1/doctor/patients/${patient.user.id}`)
          .set('Authorization', `Bearer ${doctorToken}`)
      ).status,
    ).toBe(204);

    expect(
      (
        await request(app)
          .get(`/api/v1/doctor/patients/${patient.user.id}/reports?date=2026-10-15`)
          .set('Authorization', `Bearer ${doctorToken}`)
      ).status,
    ).toBe(403);
  });

  it('lists database patient accounts available for assignment', async () => {
    const doctorToken = await createDoctor();
    const assigned = await createPatient('Assigned Patient', 'assigned@example.com');
    const available = await createPatient('Available Patient', 'available@example.com');

    await request(app)
      .post('/api/v1/doctor/patients')
      .set('Authorization', `Bearer ${doctorToken}`)
      .send({ email: assigned.user.email });

    const response = await request(app)
      .get('/api/v1/doctor/available-patients')
      .set('Authorization', `Bearer ${doctorToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([
      expect.objectContaining({ id: available.user.id, name: 'Available Patient', email: 'available@example.com' }),
    ]);
  });
});

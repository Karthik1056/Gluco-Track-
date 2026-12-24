import bcrypt from 'bcrypt';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { query, closePool } from '../config/db.js';
import { env } from '../config/env.js';
import { getTodayInTimezone, addDays } from '../utils/dateUtils.js';
import { SLOT_KEYS } from '../utils/slots.js';

const BCRYPT_ROUNDS = 10;

async function upsertUser({ name, email, password, role }) {
  const normalized = email.trim().toLowerCase();
  const existing = await query('SELECT id, role FROM users WHERE lower(email) = $1', [normalized]);
  if (existing.rowCount > 0) {
    return existing.rows[0].id;
  }
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id`,
    [name, normalized, passwordHash, role],
  );
  return rows[0].id;
}

async function seedReading(userId, date, slot, value) {
  await query(
    `INSERT INTO readings (user_id, reading_date, slot, value_mg_dl)
     VALUES ($1, $2::date, $3, $4)
     ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
    [userId, date, slot, value],
  );
}

// Deterministic pseudo-random helper so seeds are reproducible
function seededValue(base, spread, seed) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  const frac = x - Math.floor(x);
  return Math.max(40, Math.min(600, Math.round(base + (frac - 0.5) * spread)));
}

export async function runSeed() {
  const doctorId = await upsertUser({
    name: 'Dr. Priya Nair',
    email: 'doctor@glucotrack.local',
    password: 'Doctor@123',
    role: 'doctor',
  });

  const ananyaId = await upsertUser({
    name: 'Ananya Sharma',
    email: 'ananya@glucotrack.local',
    password: 'Patient@123',
    role: 'patient',
  });

  const rohanId = await upsertUser({
    name: 'Rohan Verma',
    email: 'rohan@glucotrack.local',
    password: 'Patient@123',
    role: 'patient',
  });

  // Unassigned patient so evaluators can test 403 isolation & assign-by-email
  const meeraId = await upsertUser({
    name: 'Meera Iyer',
    email: 'meera@glucotrack.local',
    password: 'Patient@123',
    role: 'patient',
  });

  // Link Ananya and Rohan to Dr. Priya (leave Meera unassigned initially)
  for (const patientId of [ananyaId, rohanId]) {
    await query(
      `INSERT INTO doctor_patients (doctor_id, patient_id)
       VALUES ($1, $2)
       ON CONFLICT (doctor_id, patient_id) DO NOTHING`,
      [doctorId, patientId],
    );
  }

  const today = getTodayInTimezone(env.APP_TIMEZONE);

  // Ananya: 45 days of realistic readings spanning current & previous month
  const baseBySlot = {
    morning_fasting: [98, 28],
    after_breakfast: [148, 55],
    after_lunch: [140, 50],
    after_dinner: [128, 45],
  };

  for (let offset = 1; offset <= 45; offset++) {
    const date = addDays(today, -offset);
    for (let s = 0; s < SLOT_KEYS.length; s++) {
      // Leave a few partial days realistic
      if (offset % 7 === 0 && s === 2) continue;
      if (offset % 11 === 0 && s === 3) continue;
      const slot = SLOT_KEYS[s];
      const [base, spread] = baseBySlot[slot];
      const val = seededValue(base, spread, offset * 10 + s);
      await seedReading(ananyaId, date, slot, val);
    }
  }
  // Today: leave After dinner open so patient can immediately test adding a reading
  await seedReading(ananyaId, today, 'morning_fasting', 96);
  await seedReading(ananyaId, today, 'after_breakfast', 142);
  await seedReading(ananyaId, today, 'after_lunch', 131);

  // Rohan: 12 recent days with slightly higher post-meal readings
  for (let offset = 0; offset < 12; offset++) {
    const date = addDays(today, -offset);
    await seedReading(rohanId, date, 'morning_fasting', seededValue(112, 30, 500 + offset));
    await seedReading(rohanId, date, 'after_breakfast', seededValue(178, 55, 600 + offset));
    if (offset % 2 === 0) {
      await seedReading(rohanId, date, 'after_dinner', seededValue(162, 48, 700 + offset));
    }
  }

  // Meera: a few readings so post-assignment doctor views show data immediately
  for (let offset = 0; offset < 6; offset++) {
    const date = addDays(today, -offset);
    await seedReading(meeraId, date, 'morning_fasting', seededValue(92, 18, 900 + offset));
    await seedReading(meeraId, date, 'after_lunch', seededValue(126, 26, 950 + offset));
  }

  console.log('Seed complete.');
  console.log('  Doctor:    doctor@glucotrack.local / Doctor@123');
  console.log('  Patient 1: ananya@glucotrack.local / Patient@123 (assigned)');
  console.log('  Patient 2: rohan@glucotrack.local  / Patient@123 (assigned)');
  console.log('  Patient 3: meera@glucotrack.local  / Patient@123 (unassigned)');
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  runSeed()
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exitCode = 1;
    })
    .finally(() => closePool());
}

import { query } from '../../config/db.js';
import { conflict, forbidden, notFound } from '../../utils/errors.js';
import { getUserReports, getUserMonthlyTrend } from '../reports/reports.service.js';

function formatPatient(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    assignedAt: row.assigned_at,
    totalReadings: row.total_readings ?? 0,
    latestReadingDate: row.latest_reading_date ?? null,
    latestValue: row.latest_value ?? null,
  };
}

export async function listAssignedPatients(doctorId) {
  const { rows } = await query(
    `SELECT
       u.id,
       u.name,
       u.email,
       dp.assigned_at,
       COUNT(r.id)::int AS total_readings,
       to_char(MAX(r.reading_date), 'YYYY-MM-DD') AS latest_reading_date,
       (
         SELECT r2.value_mg_dl
         FROM readings r2
         WHERE r2.user_id = u.id
         ORDER BY r2.reading_date DESC, r2.id DESC
         LIMIT 1
       )::int AS latest_value
     FROM doctor_patients dp
     JOIN users u ON u.id = dp.patient_id
     LEFT JOIN readings r ON r.user_id = u.id
     WHERE dp.doctor_id = $1
     GROUP BY u.id, u.name, u.email, dp.assigned_at
     ORDER BY u.name ASC`,
    [doctorId],
  );
  return rows.map(formatPatient);
}

export async function listAvailablePatients(doctorId) {
  const { rows } = await query(
    `SELECT u.id, u.name, u.email
     FROM users u
     WHERE u.role = 'patient'
       AND NOT EXISTS (
         SELECT 1
         FROM doctor_patients dp
         WHERE dp.doctor_id = $1 AND dp.patient_id = u.id
       )
     ORDER BY u.name ASC`,
    [doctorId],
  );
  return rows;
}

export async function assignPatientByEmail(doctorId, email) {
  const normalizedEmail = email.trim().toLowerCase();

  const patientRes = await query(
    `SELECT id, name, email, role FROM users WHERE lower(email) = $1`,
    [normalizedEmail],
  );
  if (patientRes.rowCount === 0 || patientRes.rows[0].role !== 'patient') {
    throw notFound('No patient account found with this email.', 'PATIENT_NOT_FOUND');
  }

  const patient = patientRes.rows[0];

  const existing = await query(
    `SELECT 1 FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2`,
    [doctorId, patient.id],
  );
  if (existing.rowCount > 0) {
    throw conflict('This patient is already assigned to you.', 'ALREADY_ASSIGNED');
  }

  await query(
    `INSERT INTO doctor_patients (doctor_id, patient_id) VALUES ($1, $2)`,
    [doctorId, patient.id],
  );

  const patients = await listAssignedPatients(doctorId);
  return patients.find((p) => p.id === patient.id);
}

export async function unassignPatient(doctorId, patientId) {
  const { rowCount } = await query(
    `DELETE FROM doctor_patients WHERE doctor_id = $1 AND patient_id = $2`,
    [doctorId, patientId],
  );
  if (rowCount === 0) {
    throw notFound('Patient assignment not found.', 'ASSIGNMENT_NOT_FOUND');
  }
}

async function assertPatientAssigned(doctorId, patientId) {
  const { rows } = await query(
    `SELECT u.id, u.name, u.email
     FROM doctor_patients dp
     JOIN users u ON u.id = dp.patient_id
     WHERE dp.doctor_id = $1 AND dp.patient_id = $2`,
    [doctorId, patientId],
  );
  if (rows.length === 0) {
    throw forbidden('You are not assigned to view this patient.');
  }
  return rows[0];
}

export async function getAssignedPatientReports(doctorId, patientId, date) {
  const patient = await assertPatientAssigned(doctorId, patientId);
  const reports = await getUserReports(patientId, date);
  return { patient, ...reports };
}

export async function getAssignedPatientTrend(doctorId, patientId, month) {
  const patient = await assertPatientAssigned(doctorId, patientId);
  const trend = await getUserMonthlyTrend(patientId, month);
  return { patient, ...trend };
}

import {
  listAssignedPatients,
  listAvailablePatients,
  assignPatientByEmail,
  unassignPatient,
  getAssignedPatientReports,
  getAssignedPatientTrend,
} from './doctor.service.js';

export async function listPatients(req, res) {
  const patients = await listAssignedPatients(req.user.id);
  return res.status(200).json({ data: patients });
}

export async function listAssignablePatients(req, res) {
  const patients = await listAvailablePatients(req.user.id);
  return res.status(200).json({ data: patients });
}

export async function assignPatient(req, res) {
  const patient = await assignPatientByEmail(req.user.id, req.validated.body.email);
  return res.status(201).json({ data: patient });
}

export async function removePatient(req, res) {
  await unassignPatient(req.user.id, req.validated.params.patientId);
  return res.status(204).send();
}

export async function getPatientReports(req, res) {
  const data = await getAssignedPatientReports(
    req.user.id,
    req.validated.params.patientId,
    req.validated.query.date,
  );
  return res.status(200).json({ data });
}

export async function getPatientTrend(req, res) {
  const data = await getAssignedPatientTrend(
    req.user.id,
    req.validated.params.patientId,
    req.validated.query.month,
  );
  return res.status(200).json({ data });
}

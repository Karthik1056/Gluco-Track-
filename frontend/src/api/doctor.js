import { apiRequest } from '@/api/client';

export function listPatientsApi() {
  return apiRequest('/doctor/patients');
}

export function listAvailablePatientsApi() {
  return apiRequest('/doctor/available-patients');
}

export function assignPatientApi(email) {
  return apiRequest('/doctor/patients', { method: 'POST', body: { email } });
}

export function unassignPatientApi(patientId) {
  return apiRequest(`/doctor/patients/${patientId}`, { method: 'DELETE' });
}

export function getPatientReportsApi(patientId, date) {
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  return apiRequest(`/doctor/patients/${patientId}/reports${qs}`);
}

export function getPatientTrendApi(patientId, month) {
  const qs = month ? `?month=${encodeURIComponent(month)}` : '';
  return apiRequest(`/doctor/patients/${patientId}/trend${qs}`);
}

import { apiRequest } from '@/api/client';

export function listReadingsApi(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      qs.set(k, String(v));
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  return apiRequest(`/readings${suffix}`);
}

export function createReadingApi(payload) {
  return apiRequest('/readings', { method: 'POST', body: payload });
}

export function updateReadingApi(id, payload) {
  return apiRequest(`/readings/${id}`, { method: 'PUT', body: payload });
}

export function deleteReadingApi(id) {
  return apiRequest(`/readings/${id}`, { method: 'DELETE' });
}

import { apiRequest } from '@/api/client';

export function getReportsApi(date) {
  const qs = date ? `?date=${encodeURIComponent(date)}` : '';
  return apiRequest(`/reports${qs}`);
}

export function getTrendApi(month) {
  const qs = month ? `?month=${encodeURIComponent(month)}` : '';
  return apiRequest(`/reports/trend${qs}`);
}

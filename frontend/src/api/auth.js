import { apiRequest } from '@/api/client';

export function registerApi(payload) {
  return apiRequest('/auth/register', { method: 'POST', body: payload });
}

export function loginApi(payload) {
  return apiRequest('/auth/login', { method: 'POST', body: payload });
}

export function meApi(token) {
  return apiRequest('/auth/me', { token });
}

export function logoutApi() {
  return apiRequest('/auth/logout', { method: 'POST' }).catch(() => null);
}

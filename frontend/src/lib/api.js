const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const TOKEN_KEY = 'pw_auth_token';

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function apiRequest(path, options = {}) {
  const token = getToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new Error('Could not reach the server. Please make sure the backend is running.');
  }

  let data = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!response.ok) {
    const err = new Error(data?.error || `Request failed (${response.status})`);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  // Public
  getHealth: () => apiRequest('/api/health'),
  getStats: () => apiRequest('/api/stats'),
  getStates: () => apiRequest('/api/states'),
  getPotholes: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.state && params.state !== 'All') qs.set('state', params.state);
    if (params.status && params.status !== 'All') qs.set('status', params.status);
    if (params.search) qs.set('search', params.search);
    if (params.limit) qs.set('limit', String(params.limit));
    const query = qs.toString();
    return apiRequest(`/api/potholes${query ? `?${query}` : ''}`);
  },
  submitContact: (payload) =>
    apiRequest('/api/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  // Auth
  register: (payload) =>
    apiRequest('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  me: () => apiRequest('/api/auth/me'),

  // User dashboard
  getCars: () => apiRequest('/api/cars'),
  addCar: (payload) =>
    apiRequest('/api/cars', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMyPotholes: () => apiRequest('/api/cars/potholes'),

  // Admin
  getContactMessages: () => apiRequest('/api/contact'),
  getAdminUsers: () => apiRequest('/api/admin/users'),
  updateUserRole: (id, role) =>
    apiRequest(`/api/admin/users/${id}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
  updatePotholeStatus: (id, status) =>
    apiRequest(`/api/potholes/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deletePothole: (id) =>
    apiRequest(`/api/potholes/${id}`, {
      method: 'DELETE',
    }),
  addTestPothole: () =>
    apiRequest('/api/admin/test-pothole', {
      method: 'POST',
    }),
};

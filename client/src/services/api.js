import axios from 'axios';

const BASE_URL = import.meta.env.DEV ? '' : '';

const api = axios.create({
  baseURL: `${BASE_URL}/api`,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor — attach auth token if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('venueiq_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor — normalize errors
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message = err.response?.data?.error || err.message || 'Network error';
    console.error('[API Error]', err.config?.url, message);
    return Promise.reject(new Error(message));
  }
);

export default api;

// ── API Methods ────────────────────────────────────────────────
export const chatAPI = {
  /**
   * Stream a chat message — returns a ReadableStream via fetch (SSE).
   */
  stream: async (message, history = [], language = 'en') => {
    const token = localStorage.getItem('venueiq_token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch('/api/chat', {
      method: 'POST',
      headers,
      body: JSON.stringify({ message, history, language }),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || 'Chat request failed');
    }

    return response;
  },
};

export const crowdAPI = {
  getAll: () => api.get('/crowd').then((r) => r.data),
  getZone: (id) => api.get(`/crowd/${id}`).then((r) => r.data),
  updateZone: (id, density, password) =>
    api.patch(`/crowd/${id}`, { density }, { headers: { 'x-admin-password': password } }).then((r) => r.data),
};

export const routingAPI = {
  getRoute: (from, to) => api.post('/route', { from, to }).then((r) => r.data),
  getZones: () => api.get('/route/zones').then((r) => r.data),
};

export const alertsAPI = {
  getAll: () => api.get('/alerts').then((r) => r.data),
  push: (data, password) =>
    api.post('/alerts', data, { headers: { 'x-admin-password': password } }).then((r) => r.data),
};

export const waitTimesAPI = {
  getAll: () => api.get('/waittimes').then((r) => r.data),
  getBest: (type) => api.get(`/waittimes/best/${type}`).then((r) => r.data),
  getSurge: () => api.get('/waittimes/surge').then((r) => r.data),
};

export const lostFoundAPI = {
  getAll: () => api.get('/lostfound').then((r) => r.data),
  search: (description) => api.post('/lostfound/search', { description }).then((r) => r.data),
  report: (data) => api.post('/lostfound', data).then((r) => r.data),
};

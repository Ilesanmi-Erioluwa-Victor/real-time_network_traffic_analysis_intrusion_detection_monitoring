import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '';

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.hash = '#/login';
    }
    return Promise.reject(err);
  }
);

export function login(email, password) {
  return api.post('/api/auth/login', { email, password }).then(r => r.data);
}

export function register(name, email, password, role) {
  return api.post('/api/auth/register', { name, email, password, role }).then(r => r.data);
}

export function getFlows(params) {
  return api.get('/api/flows', { params }).then(r => r.data);
}

export function getAlerts(params) {
  return api.get('/api/alerts', { params }).then(r => r.data);
}

export function acknowledgeAlert(id) {
  return api.patch(`/api/alerts/${id}/acknowledge`).then(r => r.data);
}

export function resolveAlert(id, note) {
  return api.patch(`/api/alerts/${id}/resolve`, { note }).then(r => r.data);
}

export function markFalsePositive(id, note) {
  return api.patch(`/api/alerts/${id}/false-positive`, { note }).then(r => r.data);
}

export function getBlacklist() {
  return api.get('/api/blacklist').then(r => r.data);
}

export function addToBlacklist(ipAddress, reason) {
  return api.post('/api/blacklist', { ipAddress, reason }).then(r => r.data);
}

export function removeFromBlacklist(id) {
  return api.delete(`/api/blacklist/${id}`).then(r => r.data);
}

export function getWhitelist() {
  return api.get('/api/whitelist').then(r => r.data);
}

export function addToWhitelist(ipAddress, reason) {
  return api.post('/api/whitelist', { ipAddress, reason }).then(r => r.data);
}

export function removeFromWhitelist(id) {
  return api.delete(`/api/whitelist/${id}`).then(r => r.data);
}

export function getTopTalkers(range = 60) {
  return api.get('/api/dashboard/top-talkers', { params: { range } }).then(r => r.data);
}

export function getIngestionHealth() {
  return api.get('/api/dashboard/ingestion-health').then(r => r.data);
}

export function getAlertSummary() {
  return api.get('/api/dashboard/alert-summary').then(r => r.data);
}

export function getAuditLogs() {
  return api.get('/api/audit-logs').then(r => r.data);
}

export function seedDemoData() {
  const key = import.meta.env.VITE_INGESTION_KEY || 'dev-ingestion-key';
  return api.post('/api/demo/seed', {}, { headers: { 'X-Ingestion-Key': key } }).then(r => r.data);
}

export default api;

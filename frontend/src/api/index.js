import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' }
});

// Assets
export const assetsAPI = {
  list: (params) => api.get('/assets', { params }),
  get: (id) => api.get(`/assets/${id}`),
  create: (data) => api.post('/assets', data),
  update: (id, data) => api.put(`/assets/${id}`, data),
  delete: (id) => api.delete(`/assets/${id}`),
  changeStatus: (id, data) => api.patch(`/assets/${id}/status`, data),
  getQR: (id) => api.get(`/assets/${id}/qr`),
  getHistory: (id) => api.get(`/assets/${id}/history`),
};

// Employees
export const employeesAPI = {
  list: () => api.get('/employees'),
  get: (id) => api.get(`/employees/${id}`),
  create: (data) => api.post('/employees', data),
  delete: (id) => api.delete(`/employees/${id}`),
};

// Assignments
export const assignmentsAPI = {
  list: (activeOnly = true) => api.get('/assignments', { params: { active_only: activeOnly } }),
  assign: (data) => api.post('/assignments', data),
  returnAsset: (id, data) => api.post(`/assignments/${id}/return`, data),
};

// Analytics
export const analyticsAPI = {
  stats: () => api.get('/analytics/stats'),
  history: (params) => api.get('/analytics/history', { params }),
  aging: () => api.get('/analytics/aging'),
};

// AI
export const aiAPI = {
  recommendCategory: (data) => api.post('/ai/recommend-category', data),
  riskAnalysis: (data) => api.post('/ai/risk-analysis', data),
};

export default api;

import { createReadiness } from './utils/readiness.js';

const origin = (import.meta.env.VITE_API_ORIGIN || '').trim().replace(/\/+$/, '');
const API_BASE = origin + '/api';
const TOKEN_KEY = 'briefready_auth_token';

export function getAuthToken() {
  try {
    return window.localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setAuthToken(token) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(path, options = {}) {
  const token = getAuthToken();
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`API returned an unexpected response (HTTP ${res.status}). Check the API URL and retry.`);
  }

  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = data.code;
    err.blockers = data.blockers;
    throw err;
  }
  return data;
}

// Public & Health
export const readiness = createReadiness(API_BASE + '/health?scope=analysis');
export const fetchSamples = () => request('/samples');
export const fetchRules = () => request('/rules');
export const fetchPublicPortfolio = () => request('/public/portfolio');
export const fetchPublicSettings = () => request('/public/settings');
export const submitContactMessage = (payload) =>
  request('/public/contact', { method: 'POST', body: JSON.stringify(payload) });

// No-login core flow
export const analyseRequest = (text, projectType = 'auto', signal) =>
  request('/analyse', { method: 'POST', signal, body: JSON.stringify({ text, projectType }) });
export const verifyDraft = (brief) =>
  request('/verify', { method: 'POST', body: JSON.stringify({ brief }) });
export const applyAnswers = (brief, replies) =>
  request('/apply-answers', { method: 'POST', body: JSON.stringify({ brief, replies }) });
export const generatePublicSpec = (brief, clientAgreedSummary) =>
  request('/specification', { method: 'POST', body: JSON.stringify({ brief, clientAgreedSummary }) });
export const regenerateUml = (payload) =>
  request('/uml', { method: 'POST', body: JSON.stringify(payload) });

export async function exportPublicSrs(payload, filenameFallback) {
  const res = await fetch(`${API_BASE}/export/srs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || 'Could not export SRS document.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filenameFallback || `BriefReady-SRS.${payload.format || 'pdf'}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Auth
export const registerCustomer = (payload) =>
  request('/auth/register', { method: 'POST', body: JSON.stringify(payload) });
export const loginCustomer = (payload) =>
  request('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
export const loginDeveloper = (payload) =>
  request('/auth/developer-login', { method: 'POST', body: JSON.stringify(payload) });
export const logoutUser = () => request('/auth/logout', { method: 'POST' });
export const fetchCurrentUser = () => request('/auth/me');

// Projects (Authenticated)
export const listProjects = (status = 'all') =>
  request(`/projects${status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : ''}`);
export const createProject = (payload) =>
  request('/projects', { method: 'POST', body: JSON.stringify(payload) });
export const getProjectDetail = (id) => request(`/projects/${id}`);
export const reanalyseProject = (id) => request(`/projects/${id}/analyse`, { method: 'POST' });
export const updateProjectStatus = (id, current_status) =>
  request(`/projects/${id}/status`, { method: 'PATCH', body: JSON.stringify({ current_status }) });
export const addRequirement = (projectId, payload) =>
  request(`/projects/${projectId}/requirements`, { method: 'POST', body: JSON.stringify(payload) });
export const updateRequirement = (projectId, reqId, payload) =>
  request(`/projects/${projectId}/requirements/${reqId}`, { method: 'PATCH', body: JSON.stringify(payload) });
export const deleteRequirement = (projectId, reqId) =>
  request(`/projects/${projectId}/requirements/${reqId}`, { method: 'DELETE' });
export const confirmAllRequirements = (projectId) =>
  request(`/projects/${projectId}/confirm-all`, { method: 'POST' });
export const addQuestion = (projectId, payload) =>
  request(`/projects/${projectId}/questions`, { method: 'POST', body: JSON.stringify(payload) });
export const submitQuestionResponse = (projectId, qId, response_text) =>
  request(`/projects/${projectId}/questions/${qId}/responses`, {
    method: 'POST',
    body: JSON.stringify({ response_text }),
  });
export const updateDeliverable = (projectId, delId, payload) =>
  request(`/projects/${projectId}/deliverables/${delId}`, { method: 'PATCH', body: JSON.stringify(payload) });
export const saveProjectBrief = (projectId, payload) =>
  request(`/projects/${projectId}/brief`, { method: 'PUT', body: JSON.stringify(payload) });
export const generateProjectSrs = (projectId) =>
  request(`/projects/${projectId}/srs/generate`, { method: 'POST' });
export const saveProjectSrs = (projectId, srsId, payload) =>
  request(`/projects/${projectId}/srs/${srsId}`, { method: 'PUT', body: JSON.stringify(payload) });

export async function downloadSrsExport(projectId, srsId, format, filenameFallback) {
  const token = getAuthToken();
  const res = await fetch(`${API_BASE}/projects/${projectId}/srs/${srsId}/export?format=${format}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error('Could not export SRS document.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filenameFallback || `BriefReady-SRS.${format}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Admin (Developer Role)
export const adminListCustomers = () => request('/admin/customers');
export const adminListMessages = () => request('/admin/contact-messages');
export const adminUpdateMessageStatus = (id, status) =>
  request(`/admin/contact-messages/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
export const adminListPortfolio = () => request('/admin/portfolio');
export const adminCreatePortfolio = (payload) =>
  request('/admin/portfolio', { method: 'POST', body: JSON.stringify(payload) });
export const adminUpdatePortfolio = (id, payload) =>
  request(`/admin/portfolio/${id}`, { method: 'PUT', body: JSON.stringify(payload) });
export const adminDeletePortfolio = (id) =>
  request(`/admin/portfolio/${id}`, { method: 'DELETE' });
export const adminUpdateSettings = (payload) =>
  request('/admin/settings', { method: 'PUT', body: JSON.stringify(payload) });

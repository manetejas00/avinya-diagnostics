import axios from 'axios';

export const TOKEN_KEY = 'tpl_auth_token';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL || '/api',
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    // A successful mutation can change data that is already cached by GET requests
    // (for example appointment status and can_cancel after cancelling). Drop the
    // short-lived read cache so the next reload()/render fetches fresh server state.
    const method = String(response.config?.method || 'get').toLowerCase();
    if (method !== 'get') {
      cacheGet.clear();
      pendingGet.clear();
    }
    return response;
  },
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    if (status === 401 && !url.includes('/auth/login') && !url.includes('/auth/register')) {
      window.dispatchEvent(new CustomEvent('tpl:unauthorized'));
    }
    return Promise.reject(error);
  }
);

// ---------------------------------------------------------------------------
// GET deduplication, short-TTL caching and bounded retry (exponential backoff
// with jitter) for idempotent GET requests. Non-GET requests and blob
// downloads bypass this path.
// ---------------------------------------------------------------------------
const GET_CACHE_TTL = 30000;
const pendingGet = new Map();
const cacheGet = new Map();

function getCacheKey(url, params) {
  if (!params) return url;
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.append(key, String(value));
  });
  const qs = search.toString();
  return qs ? `${url}?${qs}` : url;
}

async function fetchGetWithRetry(url, config) {
  let lastError;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await api.get(url, config);
    } catch (error) {
      lastError = error;
      if (attempt < 2 && (error?.code === 'ECONNABORTED' || error?.message === 'Network Error')) {
        const delay = 500 * Math.pow(2, attempt) + Math.floor(Math.random() * 200);
        await new Promise((resolve) => setTimeout(resolve, delay));
      } else {
        break;
      }
    }
  }
  throw lastError;
}

export async function get(url, config = {}) {
  const key = getCacheKey(url, config.params);
  const cached = cacheGet.get(key);
  if (cached && cached.expires > Date.now()) return cached.promise;
  if (pendingGet.has(key)) return pendingGet.get(key);

  const promise = fetchGetWithRetry(url, config)
    .then((response) => {
      cacheGet.set(key, { promise: response, expires: Date.now() + GET_CACHE_TTL });
      return response;
    })
    .finally(() => {
      pendingGet.delete(key);
    });

  pendingGet.set(key, promise);
  return promise;
}

export function getErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.code === 'ECONNABORTED') return 'The request timed out. Please try again.';
  if (error?.message === 'Network Error') return 'Unable to reach the server. Please check your connection.';
  return error?.message || fallback;
}

export function getFieldErrors(error) {
  return error?.response?.data?.errors || {};
}

export async function downloadFile(url, fallbackName, params = {}) {
  const response = await api.get(url, { responseType: 'blob', params });
  const disposition = response.headers['content-disposition'] || '';
  let filename = fallbackName;
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  if (match && match[1]) filename = match[1];
  const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

export function formatCurrency(value) {
  const num = Number(value || 0);
  return `â‚¹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDate(value, opts = {}) {
  if (!value) return 'â€”';
  const d = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...opts,
  });
}

export function formatDateTime(value) {
  if (!value) return 'â€”';
  const d = new Date(String(value).replace(' ', 'T'));
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatTime(value) {
  if (!value) return 'â€”';
  const [h, m] = String(value).split(':');
  const hour = Number(h);
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  return `${h12}:${m || '00'} ${suffix}`;
}

export function todayISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function toLabel(value) {
  if (!value) return 'â€”';
  return String(value)
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default api;

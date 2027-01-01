import axios from 'axios';

import { refreshAccessToken } from '@/infrastructure/http/apiClient';
import { DEFAULT_CLOUD_GATEWAY_ORIGIN } from '@/infrastructure/http/endpoints';

export const resolvePortalBaseUrl = (): string => {
  if (typeof window !== 'undefined') {
    // When served from Docker port 3200 or local domain, use relative /api/v1 to utilize Nginx reverse proxy
    if (window.location.port === '3200' || window.location.hostname?.endsWith('.local')) {
      return '/api/v1';
    }

    if (import.meta.env.DEV) {
      const override = localStorage.getItem('API_GATEWAY_URL')?.trim() || localStorage.getItem('API_BASE_URL')?.trim();
      if (override) {
        const clean = override.replace(/\/+$/, '');
        return clean.endsWith('/api') ? `${clean}/v1` : clean.endsWith('/api/v1') ? clean : `${clean}/v1`;
      }
    }
  }

  let envUrl = (import.meta.env.VITE_API_GATEWAY_URL || import.meta.env.VITE_API_BASE_URL || '').trim();
  if (!envUrl || envUrl.includes('api-gateway') || envUrl.includes('trycloudflare.com')) {
    envUrl = `${DEFAULT_CLOUD_GATEWAY_ORIGIN}/api/v1`;
  }

  const cleanUrl = envUrl.replace(/\/+$/, '');
  if (cleanUrl.startsWith('http://') || cleanUrl.startsWith('https://')) {
    try {
      const parsed = new URL(cleanUrl);
      if (parsed.pathname === '' || parsed.pathname === '/') {
        return `${cleanUrl}/api/v1`;
      }
      if (cleanUrl.endsWith('/api')) {
        return `${cleanUrl}/v1`;
      }
    } catch {
      if (!cleanUrl.endsWith('/api/v1')) {
        return cleanUrl.endsWith('/api') ? `${cleanUrl}/v1` : `${cleanUrl}/api/v1`;
      }
    }
  } else {
    if (cleanUrl === '/api') {
      return '/api/v1';
    }
  }
  return cleanUrl.endsWith('/api') ? `${cleanUrl}/v1` : cleanUrl;
};

export const API_BASE_URL = resolvePortalBaseUrl();

export const portalClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'ngrok-skip-browser-warning': 'true',
  },
});

const GUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

portalClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('authToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (!config.headers['X-Tenant-Id']) {
    try {
      const rawUser = localStorage.getItem('user');
      if (rawUser) {
        const u = JSON.parse(rawUser);
        const candidate = [u.tenantId, u.storeId].find(
          (v): v is string =>
            typeof v === 'string' &&
            GUID_REGEX.test(v.trim()) &&
            v.trim() !== '00000000-0000-0000-0000-000000000000'
        );
        if (candidate) {
          config.headers['X-Tenant-Id'] = candidate.trim();
        }
      }
    } catch {
      // Ignore malformed user cache
    }
  }
  return config;
});

portalClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config as (typeof error.config & { _retried?: boolean }) | undefined;
    const status = error?.response?.status;
    const url = config?.url || '';

    if (status !== 401 || config?._retried || url.includes('/auth/')) {
      return Promise.reject(error);
    }

    const refreshToken = localStorage.getItem('refreshToken');
    if (!refreshToken) {
      return Promise.reject(error);
    }

    if (config) {
      config._retried = true;
    }

    try {
      const session = await refreshAccessToken(refreshToken);
      localStorage.setItem('authToken', session.accessToken);
      if (session.refreshToken) {
        localStorage.setItem('refreshToken', session.refreshToken);
      }
      if (config?.headers) {
        config.headers.Authorization = `Bearer ${session.accessToken}`;
      }
      return portalClient(config || {});
    } catch {
      return Promise.reject(error);
    }
  }
);


export const resolveEffectiveStoreId = (storeId?: string | null): string => {
  if (storeId && storeId.trim() !== '' && storeId !== '00000000-0000-0000-0000-000000000000') {
    return storeId.trim();
  }
  try {
    const stored = localStorage.getItem('user');
    if (stored) {
      const u = JSON.parse(stored);
      if (u.storeId && typeof u.storeId === 'string' && u.storeId.trim() !== '' && u.storeId !== '00000000-0000-0000-0000-000000000000') {
        return u.storeId.trim();
      }
      if (u.tenantId && typeof u.tenantId === 'string' && u.tenantId.trim() !== '' && u.tenantId !== '00000000-0000-0000-0000-000000000000') {
        return u.tenantId.trim();
      }
    }
  } catch {
    // Ignore localStorage parse failure
  }
  return '11111111-1111-1111-1111-111111111111';
};

export const extractErrorMessage = (err: any, defaultMsg: string): string => {
  if (err?.response?.data) {
    const d = err.response.data;
    if (typeof d === 'string' && d.trim()) return d;
    if (d.message && typeof d.message === 'string') return d.message;
    if (d.errors && typeof d.errors === 'object') {
      const keys = Object.keys(d.errors);
      if (keys.length > 0) {
        const firstErr = d.errors[keys[0]];
        if (Array.isArray(firstErr) && firstErr.length > 0) return `${keys[0]}: ${firstErr[0]}`;
        if (typeof firstErr === 'string') return `${keys[0]}: ${firstErr}`;
      }
    }
    if (d.title && typeof d.title === 'string') return d.title;
  }
  return err?.message || defaultMsg;
};

import axios, { type InternalAxiosRequestConfig } from 'axios';

import { clearTokens, getAccessToken, getRefreshToken, saveTokens } from '@/auth/secure-storage';
import type { TokenPair } from './auth.api';

type AuthRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

const authEndpoints = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'];
let refreshPromise: Promise<TokenPair> | null = null;
let authExpiredHandler: (() => void) | null = null;

export const apiClient = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  timeout: 8000,
});

export function setAuthExpiredHandler(handler: (() => void) | null): void {
  authExpiredHandler = handler;
}

async function requestNewTokens(): Promise<TokenPair> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) throw new Error('No hay un refresh token guardado');

  const { data } = await axios.post<TokenPair>(
    '/auth/refresh',
    { refreshToken },
    { baseURL: apiClient.defaults.baseURL, timeout: apiClient.defaults.timeout },
  );
  await saveTokens(data);
  return data;
}

export function refreshTokens(): Promise<TokenPair> {
  if (!refreshPromise) {
    refreshPromise = requestNewTokens()
      .catch(async (error: unknown) => {
        try {
          await clearTokens();
        } finally {
          authExpiredHandler?.();
        }
        throw error;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

apiClient.interceptors.request.use(async (config) => {
  if (!authEndpoints.some((endpoint) => config.url?.endsWith(endpoint))) {
    const accessToken = await getAccessToken();
    if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) throw error;

    const config = error.config as AuthRequestConfig | undefined;
    if (
      !config ||
      error.response?.status !== 401 ||
      config._retry ||
      authEndpoints.some((endpoint) => config.url?.endsWith(endpoint))
    ) {
      throw error;
    }

    config._retry = true;
    await refreshTokens();
    return apiClient(config);
  },
);

import axios, {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
} from 'axios';
import * as SecureStore from 'expo-secure-store';

import { apiClient, setAuthExpiredHandler } from '@/api/client';

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

let accessToken: string | null;
let refreshToken: string | null;
let attempts: Map<string, number>;
let refreshRequest: jest.SpyInstance;

function unauthorizedAdapter(): AxiosAdapter {
  return async (config) => {
    const url = config.url ?? '';
    const attempt = (attempts.get(url) ?? 0) + 1;
    attempts.set(url, attempt);

    if (attempt === 1) {
      const response = {
        data: { error: { message: 'Access token expirado' } },
        status: 401,
        statusText: 'Unauthorized',
        headers: {},
        config,
      } as AxiosResponse;
      throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, undefined, response);
    }

    return {
      data: { ok: true },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    };
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  accessToken = 'expired-access';
  refreshToken = 'old-refresh';
  attempts = new Map();
  apiClient.defaults.baseURL = 'http://localhost:3000/api/v1';
  apiClient.defaults.adapter = unauthorizedAdapter();

  jest.mocked(SecureStore.getItemAsync).mockImplementation(async (key) => {
    return key === 'access_token' ? accessToken : refreshToken;
  });
  jest.mocked(SecureStore.setItemAsync).mockImplementation(async (key, value) => {
    if (key === 'access_token') accessToken = value;
    if (key === 'refresh_token') refreshToken = value;
  });
  jest.mocked(SecureStore.deleteItemAsync).mockImplementation(async (key) => {
    if (key === 'access_token') accessToken = null;
    if (key === 'refresh_token') refreshToken = null;
  });

  refreshRequest = jest.spyOn(axios, 'post').mockResolvedValue({
    data: { accessToken: 'fresh-access', refreshToken: 'fresh-refresh' },
  } as never);
});

afterEach(() => {
  jest.restoreAllMocks();
  apiClient.defaults.adapter = undefined;
  setAuthExpiredHandler(null);
});

test('agrupa 401 concurrentes en un refresh y reintenta cada solicitud', async () => {
  const [first, second] = await Promise.all([
    apiClient.get('/private/first'),
    apiClient.get('/private/second'),
  ]);

  expect(first.data).toEqual({ ok: true });
  expect(second.data).toEqual({ ok: true });
  expect(refreshRequest).toHaveBeenCalledTimes(1);
  expect(attempts.get('/private/first')).toBe(2);
  expect(attempts.get('/private/second')).toBe(2);
  expect(accessToken).toBe('fresh-access');
  expect(refreshToken).toBe('fresh-refresh');
});

test('si falla el refresh borra tokens y notifica el cierre local', async () => {
  const onAuthExpired = jest.fn();
  setAuthExpiredHandler(onAuthExpired);
  refreshRequest.mockRejectedValueOnce(new Error('API no disponible'));

  await expect(apiClient.get('/private/data')).rejects.toThrow('API no disponible');

  expect(accessToken).toBeNull();
  expect(refreshToken).toBeNull();
  expect(onAuthExpired).toHaveBeenCalledTimes(1);
});

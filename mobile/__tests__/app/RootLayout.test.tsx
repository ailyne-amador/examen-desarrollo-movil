import { render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';

import { getCurrentUser } from '@/api/auth.api';
import { refreshTokens } from '@/api/client';
import RootLayout from '@/app/_layout';

jest.mock('expo-router', () => {
  const React = require('react');
  const { Text } = require('react-native');

  function MockStack({ children }: { children: ReactNode }) {
    return React.createElement(React.Fragment, null, children);
  }

  function Protected({ guard, children }: { guard: boolean; children: ReactNode }) {
    return guard ? React.createElement(React.Fragment, null, children) : null;
  }

  function Screen({ name }: { name: string }) {
    return React.createElement(Text, null, name);
  }

  return { Stack: Object.assign(MockStack, { Protected, Screen }) };
});

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
  deleteItemAsync: jest.fn(),
}));

jest.mock('@/api/auth.api', () => ({
  getCurrentUser: jest.fn(),
  login: jest.fn(),
  logout: jest.fn(),
  register: jest.fn(),
}));

jest.mock('@/api/client', () => ({
  refreshTokens: jest.fn(),
  setAuthExpiredHandler: jest.fn(),
}));

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(SecureStore.getItemAsync).mockResolvedValue('stored-refresh');
  jest.mocked(SecureStore.deleteItemAsync).mockResolvedValue(undefined);
  jest.mocked(refreshTokens).mockResolvedValue({
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
  });
  jest.mocked(getCurrentUser).mockResolvedValue({
    id: 'user-1',
    email: 'ana@correo.com',
    name: 'Ana',
  });
});

test('una restauración fallida redirige a iniciar sesión', async () => {
  jest.mocked(refreshTokens).mockRejectedValueOnce(new Error('Refresh inválido'));
  const { findByText } = await render(<RootLayout />);

  expect(await findByText('(auth)')).toBeTruthy();
  expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('access_token');
  expect(SecureStore.deleteItemAsync).toHaveBeenCalledWith('refresh_token');
});

test('una sesión restaurada permite todas las rutas autenticadas de eventos', async () => {
  const { findByText } = await render(<RootLayout />);

  expect(await findByText('index')).toBeTruthy();
  expect(await findByText('events/new')).toBeTruthy();
  expect(await findByText('events/[id]')).toBeTruthy();
  expect(await findByText('events/[id]/edit')).toBeTruthy();
});

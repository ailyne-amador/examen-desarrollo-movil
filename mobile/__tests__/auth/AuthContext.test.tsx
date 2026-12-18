import { fireEvent, render, waitFor } from '@testing-library/react-native';
import { Pressable, Text, View } from 'react-native';
import { useState } from 'react';
import * as SecureStore from 'expo-secure-store';

import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
  type AuthResult,
} from '@/api/auth.api';
import { refreshTokens } from '@/api/client';
import { AuthProvider, useAuth } from '@/auth/AuthContext';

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

const authResult: AuthResult = {
  user: { id: 'user-1', email: 'ana@correo.com', name: 'Ana' },
  accessToken: 'access-token',
  refreshToken: 'refresh-token',
};

let secureValues: Map<string, string>;

function AuthProbe() {
  const { status, user, login, logout } = useAuth();
  const [logoutResult, setLogoutResult] = useState('');

  return (
    <View>
      <Text>{`${status}:${user?.email ?? 'none'}`}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sign in test"
        onPress={() => void login({ email: 'ana@correo.com', password: 'clave-segura-1' })}
      >
        <Text>Sign in</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sign out test"
        onPress={() => void logout().then((result) => setLogoutResult(String(result)))}
      >
        <Text>Sign out</Text>
      </Pressable>
      <Text>{logoutResult}</Text>
    </View>
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  secureValues = new Map();
  jest.mocked(SecureStore.getItemAsync).mockImplementation(async (key) => {
    return secureValues.get(key) ?? null;
  });
  jest.mocked(SecureStore.setItemAsync).mockImplementation(async (key, value) => {
    secureValues.set(key, value);
  });
  jest.mocked(SecureStore.deleteItemAsync).mockImplementation(async (key) => {
    secureValues.delete(key);
  });
  jest.mocked(refreshTokens).mockResolvedValue({
    accessToken: 'refreshed-access',
    refreshToken: 'refreshed-refresh',
  });
  jest.mocked(getCurrentUser).mockResolvedValue(authResult.user);
});

test('restaura la sesión con refresh token y consulta el usuario actual', async () => {
  secureValues.set('refresh_token', 'stored-refresh');
  const { findByText } = await render(
    <AuthProvider>
      <AuthProbe />
    </AuthProvider>,
  );

  expect(await findByText('authenticated:ana@correo.com')).toBeTruthy();
  expect(refreshTokens).toHaveBeenCalledTimes(1);
  expect(getCurrentUser).toHaveBeenCalledTimes(1);
});

test('guarda los tokens al autenticar y elimina la sesión aunque falle logout remoto', async () => {
  jest.mocked(loginRequest).mockResolvedValue(authResult);
  jest.mocked(logoutRequest).mockRejectedValueOnce(new Error('API no disponible'));
  const { findByText, getByRole } = await render(
    <AuthProvider>
      <AuthProbe />
    </AuthProvider>,
  );

  expect(await findByText('unauthenticated:none')).toBeTruthy();
  await fireEvent.press(getByRole('button', { name: 'Sign in test' }));
  expect(await findByText('authenticated:ana@correo.com')).toBeTruthy();
  expect(secureValues.get('access_token')).toBe('access-token');
  expect(secureValues.get('refresh_token')).toBe('refresh-token');

  await fireEvent.press(getByRole('button', { name: 'Sign out test' }));
  await waitFor(() => expect(secureValues.size).toBe(0));
  expect(await findByText('unauthenticated:none')).toBeTruthy();
  expect(await findByText('false')).toBeTruthy();
  expect(registerRequest).not.toHaveBeenCalled();
});

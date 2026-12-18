import { render } from '@testing-library/react-native';

import { apiClient } from '@/api/client';
import HomeScreen from '@/app/index';
import { useAuth } from '@/auth/AuthContext';

jest.mock('@/auth/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const getRequest = jest.spyOn(apiClient, 'get');

beforeEach(() => {
  getRequest.mockReset();
  apiClient.defaults.baseURL = 'http://localhost:3000/api/v1';
  jest.mocked(useAuth).mockReturnValue({
    status: 'authenticated',
    user: { id: 'user-1', email: 'ana@correo.com', name: 'Ana' },
    login: jest.fn(),
    register: jest.fn(),
    logout: jest.fn().mockResolvedValue(true),
  });
});

afterAll(() => {
  getRequest.mockRestore();
});

test('muestra la conexión cuando /health responde ok', async () => {
  getRequest.mockResolvedValueOnce({ data: { status: 'ok' } } as never);

  const { findByText } = await render(<HomeScreen />);

  expect(await findByText('✓ API conectada')).toBeTruthy();
  expect(getRequest).toHaveBeenCalledWith('/health');
});

test('muestra un error comprensible si la API no está disponible', async () => {
  getRequest.mockRejectedValueOnce(new Error('Network unavailable'));

  const { findByText } = await render(<HomeScreen />);

  expect(await findByText(/No se pudo conectar con la API/)).toBeTruthy();
});

test('indica cómo configurar la URL si falta baseURL', async () => {
  apiClient.defaults.baseURL = undefined;

  const { findByText } = await render(<HomeScreen />);

  expect(await findByText(/Configura EXPO_PUBLIC_API_URL/)).toBeTruthy();
  expect(getRequest).not.toHaveBeenCalled();
});

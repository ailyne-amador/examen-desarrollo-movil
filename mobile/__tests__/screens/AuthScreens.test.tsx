import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { getAuthErrorMessage } from '@/api/auth.api';
import { useAuth } from '@/auth/AuthContext';
import LoginScreen from '@/app/(auth)/login';
import RegisterScreen from '@/app/(auth)/register';

jest.mock('expo-router', () => ({
  Link: ({ children }: { children: unknown }) => children,
}));

jest.mock('@/auth/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/api/auth.api', () => ({
  getAuthErrorMessage: jest.fn(),
}));

const login = jest.fn();
const register = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useAuth).mockReturnValue({
    status: 'unauthenticated',
    user: null,
    login,
    register,
    logout: jest.fn(),
  });
  jest.mocked(getAuthErrorMessage).mockReturnValue('No se pudo completar la solicitud.');
});

test('login muestra errores accesibles antes de enviar datos inválidos', async () => {
  const { findByText, getByRole } = await render(<LoginScreen />);

  await fireEvent.press(getByRole('button', { name: 'Iniciar sesión' }));

  expect(await findByText(/El correo es obligatorio/)).toBeTruthy();
  expect(await findByText(/La contraseña debe tener al menos 8 caracteres/)).toBeTruthy();
  expect(login).not.toHaveBeenCalled();
});

test('registro normaliza el correo y envía los datos validados', async () => {
  register.mockResolvedValueOnce(undefined);
  const { getByLabelText, getByRole } = await render(<RegisterScreen />);

  await fireEvent.changeText(getByLabelText('Nombre (obligatorio)'), ' Ana Pérez ');
  await fireEvent.changeText(getByLabelText('Correo electrónico (obligatorio)'), ' ANA@correo.com ');
  await fireEvent.changeText(getByLabelText('Contraseña (obligatorio)'), 'clave-segura-1');
  await fireEvent.press(getByRole('button', { name: 'Crear cuenta' }));

  await waitFor(() => {
    expect(register).toHaveBeenCalledWith({
      name: 'Ana Pérez',
      email: 'ana@correo.com',
      password: 'clave-segura-1',
    });
  });
});

test('login anuncia el error devuelto por la API', async () => {
  login.mockRejectedValueOnce(new Error('Credenciales incorrectas'));
  jest.mocked(getAuthErrorMessage).mockReturnValue('Credenciales incorrectas');
  const { findByRole, getByLabelText, getByRole } = await render(<LoginScreen />);

  await fireEvent.changeText(getByLabelText('Correo electrónico (obligatorio)'), 'ana@correo.com');
  await fireEvent.changeText(getByLabelText('Contraseña (obligatorio)'), 'clave-segura-1');
  await fireEvent.press(getByRole('button', { name: 'Iniciar sesión' }));

  expect(await findByRole('alert')).toBeTruthy();
});

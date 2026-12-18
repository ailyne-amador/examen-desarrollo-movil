import axios from 'axios';

import type { LoginInput, RegisterInput } from '@/schemas/auth';
import { apiClient } from './client';

export type PublicUser = {
  id: string;
  email: string;
  name: string;
};

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
};

export type AuthResult = TokenPair & {
  user: PublicUser;
};

type ApiErrorResponse = {
  error?: {
    message?: string;
  };
};

export async function login(input: LoginInput): Promise<AuthResult> {
  const { data } = await apiClient.post<AuthResult>('/auth/login', input);
  return data;
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const { data } = await apiClient.post<AuthResult>('/auth/register', input);
  return data;
}

export async function getCurrentUser(): Promise<PublicUser> {
  const { data } = await apiClient.get<{ user: PublicUser }>('/auth/me');
  return data.user;
}

export async function logout(refreshToken: string): Promise<void> {
  await apiClient.post('/auth/logout', { refreshToken });
}

export function getAuthErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    const message = error.response?.data?.error?.message;
    if (message) return message;
    if (!error.response) return 'No se pudo conectar con el servidor. Inténtalo de nuevo.';
  }

  return 'No se pudo completar la solicitud. Inténtalo de nuevo.';
}

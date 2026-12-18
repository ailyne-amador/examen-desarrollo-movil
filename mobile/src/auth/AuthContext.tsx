import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';

import {
  getCurrentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
  type AuthResult,
  type PublicUser,
} from '@/api/auth.api';
import { refreshTokens, setAuthExpiredHandler } from '@/api/client';
import type { LoginInput, RegisterInput } from '@/schemas/auth';
import { clearTokens, getRefreshToken, saveTokens } from './secure-storage';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

type AuthContextValue = {
  status: AuthStatus;
  user: PublicUser | null;
  login: (input: LoginInput) => Promise<void>;
  register: (input: RegisterInput) => Promise<void>;
  logout: () => Promise<boolean>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: PropsWithChildren) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [user, setUser] = useState<PublicUser | null>(null);

  useEffect(() => {
    let active = true;

    setAuthExpiredHandler(() => {
      if (!active) return;
      setUser(null);
      setStatus('unauthenticated');
    });

    const restoreSession = async () => {
      try {
        if (!(await getRefreshToken())) return;
        await refreshTokens();
        const restoredUser = await getCurrentUser();
        if (active) {
          setUser(restoredUser);
          setStatus('authenticated');
        }
      } catch {
        try {
          await clearTokens();
        } catch {
          // A storage failure must not keep the app on the loading screen.
        }
      } finally {
        if (active) {
          setStatus((current) =>
            current === 'authenticated' ? current : 'unauthenticated',
          );
        }
      }
    };

    void restoreSession();

    return () => {
      active = false;
      setAuthExpiredHandler(null);
    };
  }, []);

  const authenticate = async (result: AuthResult) => {
    await saveTokens(result);
    setUser(result.user);
    setStatus('authenticated');
  };

  const login = async (input: LoginInput) => {
    await authenticate(await loginRequest(input));
  };

  const register = async (input: RegisterInput) => {
    await authenticate(await registerRequest(input));
  };

  const logout = async (): Promise<boolean> => {
    setUser(null);
    setStatus('unauthenticated');

    let revoked = false;
    try {
      const refreshToken = await getRefreshToken();
      if (!refreshToken) {
        revoked = true;
      } else {
        await logoutRequest(refreshToken);
        revoked = true;
      }
    } catch {
      // Local logout still completes when the server cannot be reached.
    }

    try {
      await clearTokens();
    } catch {
      return false;
    }

    return revoked;
  };

  return (
    <AuthContext.Provider value={{ status, user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return context;
}

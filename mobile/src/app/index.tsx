import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text } from 'react-native';

import { apiClient } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { colors, spacing } from '@/theme';

type ConnectionStatus = 'checking' | 'connected' | 'error';

export default function HomeScreen() {
  const { logout } = useAuth();
  const [status, setStatus] = useState<ConnectionStatus>('checking');
  const [error, setError] = useState('');

  const fetchApiStatus = useCallback(async () => {
    if (!apiClient.defaults.baseURL) {
      return {
        status: 'error' as const,
        error: 'Configura EXPO_PUBLIC_API_URL en mobile/.env usando mobile/.env.example.',
      };
    }

    try {
      const { data } = await apiClient.get<{ status?: string }>('/health');
      if (data?.status !== 'ok') {
        return { status: 'error' as const, error: 'La API no confirmó el estado esperado.' };
      }

      return { status: 'connected' as const, error: '' };
    } catch {
      return {
        status: 'error' as const,
        error: 'No se pudo conectar con la API. Verifica que el backend esté activo.',
      };
    }
  }, []);

  const handleLogout = async () => {
    const revoked = await logout();
    if (!revoked) {
      Alert.alert(
        'Sesión cerrada',
        'No se pudo confirmar la revocación en el servidor. El token remoto podría seguir activo hasta que expire.',
      );
    }
  };

  const checkApi = useCallback(async () => {
    setStatus('checking');
    setError('');
    const result = await fetchApiStatus();
    setStatus(result.status);
    setError(result.error);
  }, [fetchApiStatus]);

  useEffect(() => {
    let active = true;
    void fetchApiStatus().then((result) => {
      if (!active) return;
      setStatus(result.status);
      setError(result.error);
    });
    return () => {
      active = false;
    };
  }, [fetchApiStatus]);

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.title}>
        Eventos
      </Text>
      <Text style={styles.subtitle}>Conexión con la API</Text>

      {status === 'checking' && <Loading message="Comprobando conexión con la API" />}
      {status === 'connected' && (
        <Text accessibilityLiveRegion="polite" style={styles.success}>
          ✓ API conectada
        </Text>
      )}
      {status === 'error' && <ErrorText message={error} />}

      <Button
        label="Comprobar conexión"
        onPress={() => void checkApi()}
        busy={status === 'checking'}
      />
      <Button label="Cerrar sesión" onPress={() => void handleLogout()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '700',
  },
  subtitle: {
    marginBottom: spacing.medium,
    color: colors.secondaryText,
    fontSize: 18,
  },
  success: {
    color: colors.success,
    fontSize: 18,
    fontWeight: '600',
  },
});

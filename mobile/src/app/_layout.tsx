import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';

import { AuthProvider, useAuth } from '@/auth/AuthContext';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { colors } from '@/theme';

const queryClient = new QueryClient();

function AppNavigator() {
  const { status } = useAuth();

  if (status === 'loading') {
    return (
      <Screen>
        <Loading message="Restaurando sesión" />
      </Screen>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text, fontSize: 18, fontWeight: '700' },
      }}
    >
      <Stack.Protected guard={status === 'authenticated'}>
        <Stack.Screen name="index" />
        <Stack.Screen name="events/new" />
        <Stack.Screen name="events/[id]" />
        <Stack.Screen name="events/[id]/edit" />
      </Stack.Protected>
      <Stack.Protected guard={status === 'unauthenticated'}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <AppNavigator />
      </AuthProvider>
    </QueryClientProvider>
  );
}

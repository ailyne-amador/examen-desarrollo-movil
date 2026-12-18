import { router } from 'expo-router';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/auth/AuthContext';
import { EventCard } from '@/components/EventCard';
import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { useEvents } from '@/hooks/useEvents';
import { colors, spacing, typography } from '@/theme';

export default function EventListScreen() {
  const { logout } = useAuth();
  const {
    data,
    isPending,
    isError,
    refetch,
    hasNextPage,
    fetchNextPage,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    isRefetchError,
    isRefetching,
  } = useEvents();
  const events = data?.pages.flatMap((page) => page.events) ?? [];

  const handleLogout = async () => {
    const revoked = await logout();
    if (!revoked) {
      Alert.alert(
        'Sesión cerrada',
        'No se pudo confirmar la revocación en el servidor. El token remoto podría seguir activo hasta que expire.',
      );
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>
          Mis eventos
        </Text>
        <Button
          label="Cerrar sesión"
          variant="secondary"
          compact
          onPress={() => void handleLogout()}
        />
      </View>
      <View style={styles.content}>
        {isPending ? (
          <Loading message="Cargando eventos" />
        ) : isError && !data ? (
          <View style={styles.errorState}>
            <ErrorText message="No se pudieron cargar los eventos. Inténtalo de nuevo." />
            <Button label="Reintentar" onPress={() => void refetch()} />
          </View>
        ) : (
          <FlatList
            testID="events-list"
            style={styles.list}
            contentContainerStyle={styles.listContent}
            data={events}
            keyExtractor={(event) => event.id}
            renderItem={({ item, index }) => (
              <EventCard
                event={item}
                position={index + 1}
                onPress={() =>
                  router.navigate({ pathname: '/events/[id]', params: { id: item.id } })
                }
              />
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            ListEmptyComponent={<Text style={styles.empty}>Aún no tienes eventos</Text>}
            ListFooterComponent={
              isFetchingNextPage ? (
                <Loading message="Cargando más eventos" />
              ) : isFetchNextPageError || isRefetchError ? (
                <View style={styles.footerError}>
                  <ErrorText message="No se pudieron cargar los eventos. Inténtalo de nuevo." />
                  <Button
                    label="Reintentar"
                    onPress={() =>
                      void (isFetchNextPageError ? fetchNextPage() : refetch())
                    }
                  />
                </View>
              ) : undefined
            }
            onEndReached={() => {
              if (hasNextPage && !isFetching) void fetchNextPage();
            }}
            onEndReachedThreshold={0.5}
            onRefresh={() => void refetch()}
            refreshing={isRefetching && !isFetchingNextPage}
          />
        )}
      </View>
      <Button label="Crear evento" onPress={() => router.navigate('/events/new')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    ...typography.display,
    flexShrink: 1,
    color: colors.text,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.small,
    marginBottom: spacing.medium,
  },
  content: {
    flex: 1,
    marginBottom: spacing.medium,
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 1,
    paddingBottom: spacing.medium,
  },
  separator: {
    height: spacing.medium,
  },
  empty: {
    marginTop: spacing.large,
    color: colors.secondaryText,
    fontSize: 16,
    textAlign: 'center',
  },
  errorState: {
    flex: 1,
    justifyContent: 'center',
    gap: spacing.medium,
  },
  footerError: {
    gap: spacing.small,
    paddingVertical: spacing.medium,
  },
});

import axios from 'axios';
import type { ReactNode } from 'react';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useQueryClient } from '@tanstack/react-query';

import { deleteEvent } from '@/api/events.api';
import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { useEvent } from '@/hooks/useEvent';
import { colors, radii, spacing, typography } from '@/theme';
import { openMap } from '@/utils/open-map';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const eventId = id ?? '';
  const queryClient = useQueryClient();
  const { data: event, isPending, isError, error, refetch } = useEvent(eventId);

  const handleOpenMap = async () => {
    if (!event) return;

    const opened = await openMap(event.latitude, event.longitude, event.address);
    if (!opened) {
      Alert.alert(
        'No se pudo abrir el mapa',
        'No hay una aplicación disponible para mostrar esta ubicación.',
      );
    }
  };

  let content: ReactNode;
  if (
    !eventId ||
    (isError && axios.isAxiosError(error) && error.response?.status === 404)
  ) {
    content = <ErrorText message="No se encontró el evento." />;
  } else if (isPending) {
    content = <Loading message="Cargando detalle del evento" />;
  } else if (isError && !event) {
    content = (
      <View style={styles.errorState}>
        <ErrorText message="No se pudo cargar el evento. Inténtalo de nuevo." />
        <Button label="Reintentar" onPress={() => void refetch()} />
      </View>
    );
  } else if (event) {
    const handleDelete = async () => {
      try {
        await deleteEvent(event.id);
        await queryClient.invalidateQueries({ queryKey: ['events'] });
        Alert.alert('Evento eliminado', 'El evento se eliminó correctamente.', [
          { text: 'Aceptar', onPress: () => router.back() },
        ]);
      } catch {
        Alert.alert('No se pudo eliminar el evento', 'Inténtalo de nuevo.');
      }
    };

    content = (
      <View style={styles.details}>
        <Text accessibilityRole="header" style={styles.name}>
          {event.name}
        </Text>
        <View style={styles.field}>
          <Text style={styles.label}>Fecha y hora</Text>
          <Text style={styles.value}>
            {new Date(event.eventDate).toLocaleString('es-ES', {
              dateStyle: 'long',
              timeStyle: 'short',
            })}
          </Text>
        </View>
        {event.description ? (
          <View style={styles.field}>
            <Text style={styles.label}>Descripción</Text>
            <Text style={styles.value}>{event.description}</Text>
          </View>
        ) : null}
        <View style={styles.field}>
          <Text style={styles.label}>Dirección</Text>
          <Pressable
            accessible
            accessibilityRole="button"
            accessibilityLabel={event.address}
            accessibilityHint="Abre la ubicación en la aplicación de mapas"
            onPress={() => void handleOpenMap()}
            style={styles.addressButton}
          >
            <Text accessible={false} style={styles.value}>
              {event.address}
            </Text>
          </Pressable>
        </View>
        <Button
          label="Editar evento"
          onPress={() =>
            router.navigate({
              pathname: '/events/[id]/edit',
              params: { id: event.id },
            })
          }
        />
        <Button
          label="🗑️ Eliminar evento"
          variant="secondary"
          accessibilityLabel="Eliminar evento"
          accessibilityHint="Solicita confirmación antes de eliminar el evento"
          onPress={() =>
            Alert.alert(
              'Eliminar evento',
              `¿Eliminar «${event.name}»? Esta acción no se puede deshacer.`,
              [
                { text: 'Cancelar', style: 'cancel' },
                {
                  text: 'Eliminar',
                  style: 'destructive',
                  onPress: () => void handleDelete(),
                },
              ],
            )
          }
        />
      </View>
    );
  } else {
    content = <ErrorText message="No se encontró el evento." />;
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Detalle del evento' }} />
      <Screen>
        <ScrollView contentContainerStyle={styles.content}>{content}</ScrollView>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: spacing.large,
    paddingBottom: spacing.large,
  },
  details: {
    gap: spacing.large,
  },
  errorState: {
    gap: spacing.medium,
  },
  name: {
    ...typography.title,
    color: colors.text,
  },
  field: {
    gap: spacing.small,
  },
  label: {
    color: colors.secondaryText,
    fontSize: 14,
    fontWeight: '600',
  },
  value: {
    ...typography.body,
    color: colors.text,
  },
  addressButton: {
    minHeight: 48,
    justifyContent: 'center',
    padding: spacing.medium,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.control,
    backgroundColor: colors.surface,
  },
});

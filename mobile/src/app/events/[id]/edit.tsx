import axios from 'axios';
import type { ReactNode } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { updateEvent, type EventWriteInput } from '@/api/events.api';
import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { EventForm } from '@/components/EventForm';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { useEvent } from '@/hooks/useEvent';
import { spacing } from '@/theme';

export default function EditEventScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const eventId = id ?? '';
  const queryClient = useQueryClient();
  const { data: event, isPending, isError, error, refetch } = useEvent(eventId);

  let content: ReactNode;
  if (
    !eventId ||
    (isError && axios.isAxiosError(error) && error.response?.status === 404)
  ) {
    content = (
      <Screen>
        <ErrorText message="No se encontró el evento." />
      </Screen>
    );
  } else if (isPending) {
    content = (
      <Screen>
        <Loading message="Cargando evento para editar" />
      </Screen>
    );
  } else if (isError && !event) {
    content = (
      <Screen>
        <View style={styles.errorState}>
          <ErrorText message="No se pudo cargar el evento. Inténtalo de nuevo." />
          <Button label="Reintentar" onPress={() => void refetch()} />
        </View>
      </Screen>
    );
  } else if (event) {
    const handleSubmit = async (input: EventWriteInput) => {
      await updateEvent(event.id, input);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['events'] }),
        queryClient.invalidateQueries({ queryKey: ['event'] }),
      ]);
      Alert.alert('Evento actualizado', 'Los cambios se guardaron correctamente.', [
        { text: 'Aceptar', onPress: () => router.back() },
      ]);
    };

    content = (
      <EventForm
        key={event.id}
        title="Editar evento"
        submitLabel="Guardar cambios"
        initialEvent={event}
        onSubmit={handleSubmit}
      />
    );
  } else {
    content = (
      <Screen>
        <ErrorText message="No se encontró el evento." />
      </Screen>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Editar evento' }} />
      {content}
    </>
  );
}

const styles = StyleSheet.create({
  errorState: {
    gap: spacing.medium,
  },
});

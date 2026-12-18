import { Alert } from 'react-native';
import { router, Stack } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';

import { createEvent, type EventWriteInput } from '@/api/events.api';
import { EventForm } from '@/components/EventForm';

export default function NewEventScreen() {
  const queryClient = useQueryClient();

  const handleSubmit = async (input: EventWriteInput) => {
    await createEvent(input);
    await queryClient.invalidateQueries({ queryKey: ['events'] });
    Alert.alert('Evento creado', 'El evento se guardó correctamente.', [
      { text: 'Aceptar', onPress: () => router.back() },
    ]);
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: 'Crear evento' }} />
      <EventForm title="Crear evento" submitLabel="Crear evento" onSubmit={handleSubmit} />
    </>
  );
}

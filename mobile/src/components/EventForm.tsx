import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';

import type { EventDetails, EventWriteInput } from '@/api/events.api';
import { AddressSearch } from '@/components/AddressSearch';
import { DateTimeField } from '@/components/DateTimeField';
import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import {
  eventFormSchema,
  type EventFormInput,
  type EventFormOutput,
} from '@/schemas/event';
import { colors, radii, spacing, typography } from '@/theme';

type EventFormProps = {
  title: string;
  submitLabel: string;
  initialEvent?: EventDetails;
  onSubmit: (input: EventWriteInput) => Promise<void>;
};

export function EventForm({
  title,
  submitLabel,
  initialEvent,
  onSubmit,
}: EventFormProps) {
  const [saveError, setSaveError] = useState('');
  const {
    control,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm<EventFormInput, undefined, EventFormOutput>({
    resolver: zodResolver(eventFormSchema),
    defaultValues: {
      name: initialEvent?.name ?? '',
      description: initialEvent?.description ?? '',
      eventDate: initialEvent ? new Date(initialEvent.eventDate) : null,
      location: null,
    },
  });

  const save = async (values: EventFormOutput) => {
    setSaveError('');
    const location = values.location;
    const eventDate = values.eventDate;

    try {
      await onSubmit({
        name: values.name,
        description: values.description.trim() || null,
        address: location.displayName,
        latitude: location.latitude,
        longitude: location.longitude,
        osmType: location.osmType,
        osmId: location.osmId,
        eventDate: eventDate.toISOString(),
      });
    } catch {
      setSaveError('No se pudo guardar el evento. Inténtalo de nuevo.');
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>

        <Controller
          control={control}
          name="name"
          render={({ field, fieldState }) => (
            <>
              <TextField
                label="Nombre (obligatorio)"
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                accessibilityHint={fieldState.error?.message}
                maxLength={120}
                editable={!isSubmitting}
              />
              {fieldState.error?.message ? (
                <ErrorText message={fieldState.error.message} />
              ) : null}
            </>
          )}
        />

        <Controller
          control={control}
          name="description"
          render={({ field, fieldState }) => (
            <>
              <TextField
                label="Descripción (opcional)"
                value={field.value}
                onBlur={field.onBlur}
                onChangeText={field.onChange}
                accessibilityHint={fieldState.error?.message}
                maxLength={2000}
                multiline
                textAlignVertical="top"
                style={styles.description}
                editable={!isSubmitting}
              />
              {fieldState.error?.message ? (
                <ErrorText message={fieldState.error.message} />
              ) : null}
            </>
          )}
        />

        <Controller
          control={control}
          name="location"
          render={({ field, fieldState }) => (
            <>
              <AddressSearch
                initialQuery={initialEvent?.address}
                selected={field.value}
                onSelectionChange={field.onChange}
                disabled={isSubmitting}
              />
              {fieldState.error?.message ? (
                <ErrorText message={fieldState.error.message} />
              ) : null}
            </>
          )}
        />

        <Controller
          control={control}
          name="eventDate"
          render={({ field, fieldState }) => (
            <>
              <DateTimeField
                label="Fecha y hora (obligatorio)"
                value={field.value}
                onChange={field.onChange}
                disabled={isSubmitting}
              />
              {fieldState.error?.message ? (
                <ErrorText message={fieldState.error.message} />
              ) : null}
            </>
          )}
        />

        {saveError ? <ErrorText message={saveError} /> : null}
        <Button
          label={submitLabel}
          onPress={() => void handleSubmit(save)()}
          busy={isSubmitting}
        />
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    gap: spacing.medium,
    paddingVertical: spacing.large,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  description: {
    minHeight: 96,
    paddingTop: spacing.medium,
    borderRadius: radii.control,
  },
});

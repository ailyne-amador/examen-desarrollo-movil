import { useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';

import { Button } from '@/components/ui/Button';
import { ErrorText } from '@/components/ui/ErrorText';
import { colors, spacing, typography } from '@/theme';

type PickerMode = 'date' | 'time';

type DateTimeFieldProps = {
  label: string;
  value: Date | null;
  onChange: (value: Date) => void;
  disabled?: boolean;
};

function withDate(current: Date, selectedDate: Date): Date {
  const value = new Date(current);
  value.setFullYear(
    selectedDate.getFullYear(),
    selectedDate.getMonth(),
    selectedDate.getDate(),
  );
  return value;
}

function withTime(current: Date, selectedTime: Date): Date {
  const value = new Date(current);
  value.setHours(selectedTime.getHours(), selectedTime.getMinutes(), 0, 0);
  return value;
}

export function DateTimeField({
  label,
  value,
  onChange,
  disabled = false,
}: DateTimeFieldProps) {
  const [pickerMode, setPickerMode] = useState<PickerMode | null>(null);
  const [draftDate, setDraftDate] = useState(value ?? new Date());
  const [pickerError, setPickerError] = useState('');

  const openPicker = () => {
    setPickerError('');
    const currentDate = value ?? new Date();

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: currentDate,
        mode: 'date',
        onValueChange: (_event, selectedDate) => {
          const date = withDate(currentDate, selectedDate);
          DateTimePickerAndroid.open({
            value: date,
            mode: 'time',
            is24Hour: true,
            onValueChange: (_timeEvent, selectedTime) =>
              onChange(withTime(date, selectedTime)),
            onError: () =>
              setPickerError(
                'No se pudo abrir el selector de fecha y hora. Inténtalo de nuevo.',
              ),
          });
        },
        onError: () =>
          setPickerError(
            'No se pudo abrir el selector de fecha y hora. Inténtalo de nuevo.',
          ),
      });
      return;
    }

    setDraftDate(currentDate);
    setPickerMode('date');
  };

  const formattedDate = value?.toLocaleString('es-ES', {
    dateStyle: 'long',
    timeStyle: 'short',
  });

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <Text accessibilityLiveRegion="polite" style={styles.value}>
        {formattedDate ?? 'Fecha y hora sin seleccionar'}
      </Text>
      <Button
        label={value ? 'Cambiar fecha y hora' : 'Seleccionar fecha y hora'}
        accessibilityHint="Abre el selector; primero se elige la fecha y luego la hora"
        onPress={openPicker}
        disabled={disabled}
      />
      {pickerError ? <ErrorText message={pickerError} /> : null}
      {Platform.OS !== 'android' && pickerMode ? (
        <View style={styles.picker}>
          <Text style={styles.stepLabel}>
            {pickerMode === 'date' ? 'Selecciona la fecha' : 'Selecciona la hora'}
          </Text>
          <DateTimePicker
            value={draftDate}
            mode={pickerMode}
            display="spinner"
            locale="es-ES"
            disabled={disabled}
            onValueChange={(_event, selectedDate) => setDraftDate(selectedDate)}
          />
          {pickerMode === 'date' ? (
            <Button
              label="Continuar a la hora"
              onPress={() => setPickerMode('time')}
              disabled={disabled}
            />
          ) : (
            <Button
              label="Confirmar fecha y hora"
              onPress={() => {
                onChange(draftDate);
                setPickerMode(null);
              }}
              disabled={disabled}
            />
          )}
            <Button
              label="Cancelar selección"
              variant="secondary"
              onPress={() => setPickerMode(null)}
            disabled={disabled}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.small,
  },
  label: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  value: {
    color: colors.secondaryText,
    fontSize: 16,
  },
  picker: {
    gap: spacing.small,
  },
  stepLabel: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
});

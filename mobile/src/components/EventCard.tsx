import { Pressable, StyleSheet, Text } from 'react-native';

import type { EventSummary } from '@/api/events.api';
import { colors, spacing } from '@/theme';

type EventCardProps = {
  event: EventSummary;
  position: number;
  onPress?: () => void;
};

export function EventCard({ event, position, onPress }: EventCardProps) {
  const date = new Date(event.eventDate).toLocaleString('es-ES', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  return (
    <Pressable
      accessible
      accessibilityRole="button"
      accessibilityLabel={`Evento ${event.name}, ${date}, ${event.address}, posición ${position}`}
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={[styles.card, !onPress && styles.disabled]}
    >
      <Text accessible={false} style={styles.name}>
        {event.name}
      </Text>
      <Text accessible={false} style={styles.date}>
        {date}
      </Text>
      <Text accessible={false} numberOfLines={2} style={styles.address}>
        {event.address}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 48,
    gap: spacing.small,
    padding: spacing.medium,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  disabled: {
    opacity: 0.6,
  },
  name: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '600',
  },
  date: {
    color: colors.secondaryText,
    fontSize: 14,
  },
  address: {
    color: colors.secondaryText,
    fontSize: 14,
  },
});

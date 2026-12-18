import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { EventSummary } from '@/api/events.api';
import { colors, radii, spacing, typography } from '@/theme';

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
      <View style={styles.dateBadge}>
        <Text accessible={false} style={styles.date}>
          {date}
        </Text>
      </View>
      <Text accessible={false} style={styles.name}>
        {event.name}
      </Text>
      <Text accessible={false} numberOfLines={2} style={styles.address}>
        {event.address}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 72,
    gap: spacing.small,
    padding: spacing.medium,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.card,
    borderTopLeftRadius: radii.tag,
    backgroundColor: colors.surface,
  },
  disabled: {
    opacity: 0.6,
  },
  dateBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.small,
    paddingVertical: 4,
    borderRadius: radii.tag,
    backgroundColor: colors.secondarySurface,
  },
  name: {
    ...typography.cardTitle,
    color: colors.text,
  },
  date: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  address: {
    color: colors.secondaryText,
    fontSize: 14,
  },
});

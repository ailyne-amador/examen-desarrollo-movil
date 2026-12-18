import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, spacing } from '@/theme';

type ButtonProps = {
  label: string;
  onPress?: () => void;
  disabled?: boolean;
  busy?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

export function Button({
  label,
  onPress,
  disabled = false,
  busy = false,
  accessibilityLabel,
  accessibilityHint,
}: ButtonProps) {
  const unavailable = disabled || busy || !onPress;

  return (
    <Pressable
      accessible
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: unavailable, busy }}
      android_ripple={{ color: colors.primaryPressed }}
      disabled={unavailable}
      onPress={onPress}
      style={[styles.button, unavailable && styles.disabled]}
    >
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    minWidth: 48,
    width: '100%',
    paddingHorizontal: spacing.medium,
    paddingVertical: spacing.small,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: colors.primary,
  },
  disabled: {
    opacity: 0.6,
  },
  label: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});

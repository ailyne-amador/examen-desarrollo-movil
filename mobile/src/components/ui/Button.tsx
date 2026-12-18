import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, radii, spacing } from '@/theme';

type ButtonProps = {
  label: string;
  variant?: 'primary' | 'secondary';
  compact?: boolean;
  onPress?: () => void;
  disabled?: boolean;
  busy?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

export function Button({
  label,
  variant = 'primary',
  compact = false,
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
      android_ripple={{
        color: variant === 'secondary' ? colors.secondaryPressed : colors.primaryPressed,
      }}
      disabled={unavailable}
      onPress={onPress}
      style={[
        styles.button,
        compact && styles.compact,
        variant === 'secondary' && styles.secondary,
        unavailable && styles.disabled,
      ]}
    >
      <Text
        style={[
          styles.label,
          compact && styles.compactLabel,
          variant === 'secondary' && styles.secondaryLabel,
          unavailable && styles.disabledLabel,
        ]}
      >
        {label}
      </Text>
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
    borderRadius: radii.control,
    backgroundColor: colors.primary,
  },
  compact: {
    width: 'auto',
    paddingHorizontal: spacing.small,
  },
  compactLabel: {
    fontSize: 14,
  },
  secondary: {
    backgroundColor: colors.secondarySurface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryLabel: {
    color: colors.primary,
  },
  disabled: {
    backgroundColor: colors.disabledSurface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  disabledLabel: {
    color: colors.text,
  },
  label: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});

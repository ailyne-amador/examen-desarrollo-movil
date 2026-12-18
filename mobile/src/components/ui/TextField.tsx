import { StyleSheet, Text, TextInput, type TextInputProps } from 'react-native';

import { colors, spacing } from '@/theme';

type TextFieldProps = Omit<TextInputProps, 'accessibilityLabel'> & {
  label: string;
};

export function TextField({
  label,
  style,
  placeholderTextColor,
  ...inputProps
}: TextFieldProps) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        {...inputProps}
        accessibilityLabel={label}
        placeholderTextColor={placeholderTextColor ?? colors.secondaryText}
        style={[styles.input, style]}
      />
    </>
  );
}

const styles = StyleSheet.create({
  label: {
    marginBottom: spacing.small,
    color: colors.text,
    fontSize: 16,
    fontWeight: '600',
  },
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.medium,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.surface,
    color: colors.text,
    fontSize: 16,
  },
});

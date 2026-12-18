import { StyleSheet, Text } from 'react-native';

import { colors } from '@/theme';

type ErrorTextProps = {
  message: string;
};

export function ErrorText({ message }: ErrorTextProps) {
  return (
    <Text
      accessibilityRole="alert"
      accessibilityLabel={message}
      accessibilityLiveRegion="polite"
      style={styles.error}
    >
      ⚠ {message}
    </Text>
  );
}

const styles = StyleSheet.create({
  error: {
    color: colors.error,
    fontSize: 16,
  },
});

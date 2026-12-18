import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/theme';

type LoadingProps = {
  message: string;
};

export function Loading({ message }: LoadingProps) {
  return (
    <View style={styles.container}>
      <ActivityIndicator
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        color={colors.primary}
      />
      <Text accessibilityLiveRegion="polite" style={styles.message}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.small,
  },
  message: {
    color: colors.text,
    fontSize: 16,
  },
});

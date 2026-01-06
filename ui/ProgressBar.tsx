import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';

type ProgressBarProps = {
  value: number;
  label?: string;
  style?: StyleProp<ViewStyle>;
};

export function ProgressBar({ value, label, style }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(1, value));
  return (
    <View style={[styles.container, style]}>
      {label ? <ThemedText style={styles.label}>{label}</ThemedText> : null}
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${clamped * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.xs,
  },
  label: {
    color: theme.colors.mutedText,
  },
  track: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: theme.colors.accentTeal,
  },
});

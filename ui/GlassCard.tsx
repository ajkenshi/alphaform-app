import { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';

import { theme } from '@/ui/theme';

type GlassCardVariant = 'default' | 'elevated';

type GlassCardProps = {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  variant?: GlassCardVariant;
};

export function GlassCard({ children, style, variant = 'default' }: GlassCardProps) {
  return (
    <View style={[styles.shell, variant === 'elevated' ? styles.elevated : null, style]}>
      <BlurView intensity={22} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={styles.overlay} />
      <View style={styles.content}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: theme.radii.md,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.glass,
  },
  elevated: {
    ...theme.shadow.soft,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.glass,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
});

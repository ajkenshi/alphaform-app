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
    borderRadius: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: theme.colors.glassStrong,
  },
  elevated: {
    shadowColor: '#000000',
    shadowOpacity: 0.38,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.glassStrong,
  },
  content: {
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
  },
});

import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { theme } from '@/ui/theme';

type PillVariant = 'neutral' | 'active' | 'outline' | 'danger';

type PillProps = {
  children: ReactNode;
  variant?: PillVariant;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
};

export function Pill({ children, variant = 'neutral', style, onPress }: PillProps) {
  const containerStyle = [
    styles.base,
    variantStyles[variant],
    variant === 'active' ? theme.shadow.glow : null,
    style,
  ];
  if (onPress) {
    return (
      <Pressable style={containerStyle} onPress={onPress}>
        {children}
      </Pressable>
    );
  }
  return <View style={containerStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const variantStyles: Record<PillVariant, ViewStyle> = {
  neutral: {
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
  },
  active: {
    borderColor: theme.colors.accentBlue,
    backgroundColor: theme.colors.accentBlueSoft,
  },
  outline: {
    borderColor: theme.colors.border,
    backgroundColor: 'transparent',
  },
  danger: {
    borderColor: theme.colors.danger,
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
  },
};

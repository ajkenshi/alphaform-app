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
    paddingVertical: theme.spacing.xs + 1,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

const variantStyles: Record<PillVariant, ViewStyle> = {
  neutral: {
    borderColor: 'rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(20, 27, 60, 0.8)',
  },
  active: {
    borderColor: 'rgba(124, 255, 196, 0.55)',
    backgroundColor: 'rgba(124, 255, 196, 0.12)',
  },
  outline: {
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'transparent',
  },
  danger: {
    borderColor: 'rgba(255, 75, 106, 0.5)',
    backgroundColor: 'rgba(255, 75, 106, 0.12)',
  },
};

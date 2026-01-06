import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';

import { theme } from '@/ui/theme';

type IconButtonVariant = 'ghost' | 'glass' | 'danger';

type IconButtonProps = {
  icon: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  variant?: IconButtonVariant;
  active?: boolean;
};

export function IconButton({
  icon,
  onPress,
  style,
  variant = 'ghost',
  active = false,
}: IconButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.base,
        variantStyles[variant],
        active ? theme.shadow.glow : null,
        style,
      ]}>
      {icon}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: 40,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
});

const variantStyles: Record<IconButtonVariant, ViewStyle> = {
  ghost: {
    borderColor: 'transparent',
    backgroundColor: 'transparent',
  },
  glass: {
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.glass,
    ...theme.shadow.chip,
  },
  danger: {
    borderColor: theme.colors.danger,
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
  },
};

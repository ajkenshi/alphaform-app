import { ActivityIndicator, Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';

type PrimaryButtonProps = {
  title: string;
  onPress?: () => void;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function PrimaryButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  style,
}: PrimaryButtonProps) {
  const isDisabled = disabled || loading;
  return (
    <Pressable onPress={onPress} disabled={isDisabled} style={[styles.shell, style]}>
      <LinearGradient
        colors={[theme.colors.accentBlue, theme.colors.accentTeal]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gradient, isDisabled ? styles.disabled : null]}>
        {loading ? (
          <ActivityIndicator color={theme.colors.textOnAccent} />
        ) : (
          <ThemedText style={styles.text}>{title}</ThemedText>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shell: {
    borderRadius: theme.radii.md,
    overflow: 'hidden',
    ...theme.shadow.glow,
  },
  gradient: {
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    color: theme.colors.textOnAccent,
    fontFamily: 'Outfit-SemiBold',
    fontSize: 13,
  },
});

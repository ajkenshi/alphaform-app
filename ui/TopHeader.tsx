import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';

type TopHeaderProps = {
  currentUserName?: string | null;
  onUserPress?: () => void;
  onNewPress?: () => void;
  onMenuPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function TopHeader({
  currentUserName,
  onUserPress,
  onNewPress,
  onMenuPress,
  style,
}: TopHeaderProps) {
  const newDisabled = !onNewPress;

  return (
    <View style={[styles.container, style]}>
      <View style={styles.brandRow}>
        <View style={styles.brandLeft}>
          <ThemedText style={styles.brandTitle}>ALPHAFORM</ThemedText>
        </View>
        {onMenuPress ? (
          <Pressable style={styles.menuButton} onPress={onMenuPress}>
            <Ionicons name="menu" size={18} color={theme.colors.text} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: theme.spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandTitle: {
    fontFamily: 'Outfit-Bold',
    fontSize: 16,
    letterSpacing: 2.4,
    color: theme.colors.text,
  },
  menuButton: {
    width: 34,
    height: 34,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: 'rgba(11, 16, 36, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

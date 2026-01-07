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

      <View style={styles.actionRow}>
        <Pressable style={styles.userSelector} onPress={onUserPress}>
          <ThemedText style={styles.userText}>
            {currentUserName || 'Select user'}
          </ThemedText>
          <Ionicons name="chevron-down" size={16} color={theme.colors.mutedText} />
        </Pressable>
        <Pressable
          style={[styles.newButton, newDisabled ? styles.newButtonDisabled : null]}
          onPress={onNewPress}
          disabled={newDisabled}
        >
          <ThemedText style={styles.newText}>+ NEW</ThemedText>
        </Pressable>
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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  userSelector: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: 'rgba(10, 14, 35, 0.72)',
  },
  userText: {
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
    fontSize: 13,
  },
  newButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(124, 255, 196, 0.7)',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: 'rgba(8, 14, 32, 0.85)',
  },
  newButtonDisabled: {
    opacity: 0.4,
  },
  newText: {
    color: theme.colors.accentTeal,
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12,
    letterSpacing: 0.6,
  },
});

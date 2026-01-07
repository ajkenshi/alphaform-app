import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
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
      <Pressable style={styles.userButton} onPress={onUserPress}>
        <Ionicons name="person-circle-outline" size={20} color={theme.colors.text} />
        <ThemedText style={styles.userText}>
          {currentUserName || 'Select user'}
        </ThemedText>
        <Ionicons name="chevron-down" size={16} color={theme.colors.mutedText} />
      </Pressable>

      <View style={styles.actions}>
        <Pressable
          style={[styles.newButton, newDisabled ? styles.newButtonDisabled : null]}
          onPress={onNewPress}
          disabled={newDisabled}
        >
          <Ionicons name="add" size={16} color={theme.colors.textOnAccent} />
          <ThemedText style={styles.newText}>NEW</ThemedText>
        </Pressable>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  userButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: theme.colors.glass,
  },
  userText: {
    color: theme.colors.text,
  },
  newButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: theme.colors.accentBlue,
  },
  newButtonDisabled: {
    opacity: 0.5,
  },
  newText: {
    color: theme.colors.textOnAccent,
    fontFamily: 'Outfit-SemiBold',
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  menuButton: {
    width: 36,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(6, 10, 30, 0.96)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import { Pressable, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';

type TopHeaderProps = {
  currentUserName?: string | null;
  onUserPress?: () => void;
  onNewPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function TopHeader({ currentUserName, onUserPress, onNewPress, style }: TopHeaderProps) {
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

      <Pressable style={[styles.newButton, newDisabled ? styles.newButtonDisabled : null]} onPress={onNewPress} disabled={newDisabled}>
        <Ionicons name="add" size={16} color={theme.colors.textOnAccent} />
        <ThemedText style={styles.newText}>NEW</ThemedText>
      </Pressable>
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
  },
});

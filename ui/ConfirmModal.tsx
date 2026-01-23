import { Modal, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { GlassCard } from '@/ui/GlassCard';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { theme } from '@/ui/theme';

type ConfirmModalProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  iconName?: keyof typeof Ionicons.glyphMap;
};

export function ConfirmModal({
  visible,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
  iconName,
}: ConfirmModalProps) {
  const isDanger = /remove|delete/i.test(confirmText);
  const { width } = useWindowDimensions();
  const isCompact = width < 360;

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.overlay} onPress={onCancel}>
        <View style={styles.center}>
          <GlassCard variant="elevated" style={styles.card}>
            {iconName ? (
              <View style={styles.iconCircle}>
                <Ionicons name={iconName} size={22} color={theme.colors.accentTeal} />
              </View>
            ) : null}
            <ThemedText type="subtitle">{title}</ThemedText>
            <ThemedText style={styles.message}>{message}</ThemedText>
            <View style={[styles.actions, isCompact ? styles.actionsCompact : null]}>
              <Pressable style={styles.secondaryButton} onPress={onCancel}>
                <ThemedText style={styles.secondaryButtonText}>{cancelText}</ThemedText>
              </Pressable>
              {isDanger ? (
                <Pressable style={styles.dangerButton} onPress={onConfirm}>
                  <ThemedText style={styles.dangerButtonText}>{confirmText}</ThemedText>
                </Pressable>
              ) : (
                <PrimaryButton
                  title={confirmText}
                  onPress={onConfirm}
                  style={[styles.primaryButton, isCompact ? styles.primaryButtonCompact : null]}
                />
              )}
            </View>
          </GlassCard>
        </View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  center: {
    width: '100%',
  },
  card: {
    gap: theme.spacing.md,
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(34,160,160,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(34,160,160,0.35)',
  },
  message: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'stretch',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  actionsCompact: {
    flexDirection: 'column',
  },
  primaryButton: {
    flex: 1,
    borderRadius: 999,
    minHeight: 44,
  },
  primaryButtonCompact: {
    width: '100%',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing.md - 2,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: 'rgba(12, 18, 40, 0.7)',
    flex: 1,
  },
  secondaryButtonText: {
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
    color: theme.colors.text,
  },
  dangerButton: {
    borderWidth: 1,
    borderColor: 'rgba(255, 75, 106, 0.6)',
    borderRadius: 999,
    minHeight: 44,
    paddingVertical: theme.spacing.md - 2,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: 'rgba(70, 12, 24, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  dangerButtonText: {
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
    color: theme.colors.danger,
  },
});

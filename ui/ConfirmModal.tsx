import { Modal, Pressable, StyleSheet, View } from 'react-native';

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
};

export function ConfirmModal({
  visible,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const isDanger = /remove|delete/i.test(confirmText);

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onCancel}>
      <Pressable style={styles.overlay} onPress={onCancel}>
        <View style={styles.center}>
          <GlassCard variant="elevated" style={styles.card}>
            <ThemedText type="subtitle">{title}</ThemedText>
            <ThemedText style={styles.message}>{message}</ThemedText>
            <View style={styles.actions}>
              <Pressable style={styles.secondaryButton} onPress={onCancel}>
                <ThemedText style={styles.secondaryButtonText}>{cancelText}</ThemedText>
              </Pressable>
              {isDanger ? (
                <Pressable style={styles.dangerButton} onPress={onConfirm}>
                  <ThemedText style={styles.dangerButtonText}>{confirmText}</ThemedText>
                </Pressable>
              ) : (
                <PrimaryButton title={confirmText} onPress={onConfirm} />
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
  message: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingVertical: theme.spacing.xs + 4,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: 'rgba(12, 18, 40, 0.7)',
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
    paddingVertical: theme.spacing.xs + 4,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: 'rgba(70, 12, 24, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerButtonText: {
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
    color: theme.colors.danger,
  },
});

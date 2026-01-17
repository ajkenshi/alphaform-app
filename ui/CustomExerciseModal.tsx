import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { GlassCard } from '@/ui/GlassCard';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { Pill } from '@/ui/Pill';
import { theme } from '@/ui/theme';

type CustomExerciseModalProps = {
  visible: boolean;
  title: string;
  groupLabel: string;
  initialName?: string;
  confirmText?: string;
  onSubmit: (name: string) => void;
  onClose: () => void;
};

export function CustomExerciseModal({
  visible,
  title,
  groupLabel,
  initialName = '',
  confirmText = 'Save',
  onSubmit,
  onClose,
}: CustomExerciseModalProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setName(initialName);
      setError('');
    }
  }, [visible, initialName]);

  const handleSubmit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter an exercise name.');
      return;
    }
    onSubmit(trimmed);
  };

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <View style={styles.center}>
          <GlassCard variant="elevated" style={styles.card}>
            <View style={styles.header}>
              <View style={styles.headerText}>
                <ThemedText type="subtitle">{title}</ThemedText>
                <ThemedText style={styles.mutedText}>
                  This stays linked to {groupLabel} exercises.
                </ThemedText>
              </View>
              <Pill variant="neutral" style={styles.groupPill}>
                <ThemedText style={styles.groupText}>{groupLabel}</ThemedText>
              </Pill>
            </View>

            <View style={styles.inputBlock}>
              <ThemedText style={styles.label}>Exercise name</ThemedText>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={(value) => {
                  setName(value);
                  if (error) setError('');
                }}
                placeholder="e.g. Cable Fly (Low)"
                placeholderTextColor={theme.colors.mutedText}
                autoCapitalize="words"
                maxLength={80}
              />
              {error ? <ThemedText style={styles.errorText}>{error}</ThemedText> : null}
            </View>

            <View style={styles.actions}>
              <Pressable style={styles.secondaryButton} onPress={onClose}>
                <ThemedText style={styles.secondaryButtonText}>Cancel</ThemedText>
              </Pressable>
              <PrimaryButton title={confirmText} onPress={handleSubmit} style={styles.primaryButton} />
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  groupPill: {
    backgroundColor: 'rgba(20, 27, 60, 0.85)',
  },
  groupText: {
    color: theme.colors.text,
    fontSize: 11,
    fontFamily: 'Outfit-Medium',
  },
  mutedText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
  },
  inputBlock: {
    gap: theme.spacing.xs,
  },
  label: {
    color: theme.colors.mutedText,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm + 2,
    backgroundColor: 'rgba(10, 14, 35, 0.7)',
    color: theme.colors.text,
  },
  errorText: {
    color: theme.colors.danger,
    fontSize: 12,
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
  primaryButton: {
    flex: 1,
    borderRadius: 999,
    minHeight: 44,
  },
});

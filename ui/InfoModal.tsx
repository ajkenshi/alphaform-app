import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { GlassCard } from '@/ui/GlassCard';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { theme } from '@/ui/theme';

type InfoModalProps = {
  visible: boolean;
  title: string;
  message: string;
  onClose: () => void;
};

export function InfoModal({ visible, title, message, onClose }: InfoModalProps) {
  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <View style={styles.center}>
          <GlassCard variant="elevated" style={styles.card}>
            <ThemedText type="subtitle">{title}</ThemedText>
            <ThemedText style={styles.message}>{message}</ThemedText>
            <PrimaryButton title="OK" onPress={onClose} />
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
});

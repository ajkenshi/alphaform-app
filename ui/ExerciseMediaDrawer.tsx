import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';

import type { ExerciseMedia } from '@/core/exerciseMedia';
import { MEDIA_ENABLED } from '@/core/exerciseMedia';
import { ThemedText } from '@/components/themed-text';
import { theme } from './theme';
import { Pill } from './Pill';

type Props = {
  visible: boolean;
  exerciseName: string;
  groupLabel?: string;
  media?: ExerciseMedia | null;
  onClose: () => void;
  onToggleFavorite?: () => void;
  isFavorite?: boolean;
};

export function ExerciseMediaDrawer({
  visible,
  exerciseName,
  groupLabel,
  media,
  onClose,
  onToggleFavorite,
  isFavorite,
}: Props) {
  if (!MEDIA_ENABLED) return null;
  const tips = media?.tips?.length ? media.tips : null;
  const imageSource =
    media?.gif && (typeof media.gif === 'number' ? media.gif : { uri: media.gif });

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.header}>
          <View style={styles.titleBlock}>
            <ThemedText type="subtitle">{exerciseName}</ThemedText>
            {groupLabel ? <ThemedText style={styles.groupText}>{groupLabel}</ThemedText> : null}
          </View>
          <View style={styles.actions}>
            {onToggleFavorite ? (
              <Pressable style={styles.iconButton} onPress={onToggleFavorite}>
                <Ionicons
                  name={isFavorite ? 'bookmark' : 'bookmark-outline'}
                  size={18}
                  color={theme.colors.accentTeal}
                />
              </Pressable>
            ) : null}
            <Pressable style={styles.iconButton} onPress={onClose}>
              <Ionicons name="close" size={18} color={theme.colors.text} />
            </Pressable>
          </View>
        </View>

        <View style={styles.mediaShell}>
          {imageSource ? (
            <Image source={imageSource} style={styles.media} contentFit="contain" cachePolicy="memory-disk" />
          ) : (
            <View style={styles.placeholder}>
              <Ionicons name="image-outline" size={28} color={theme.colors.mutedText} />
              <ThemedText style={styles.placeholderText}>No media yet</ThemedText>
            </View>
          )}
          {media?.focus ? (
            <Pill variant="outline" style={styles.focusPill}>
              <ThemedText style={styles.focusText}>{media.focus}</ThemedText>
            </Pill>
          ) : null}
        </View>

        {tips ? (
          <View style={styles.tipList}>
            <ThemedText type="defaultSemiBold">Technique tips</ThemedText>
            {tips.map((tip, idx) => (
              <View key={`${idx}-${tip}`} style={styles.tipRow}>
                <Ionicons name="sparkles-outline" size={14} color={theme.colors.accentTeal} />
                <ThemedText style={styles.tipText}>{tip}</ThemedText>
              </View>
            ))}
          </View>
        ) : (
          <ThemedText style={styles.mutedText}>
            Add a GIF or tips to this movement to view form cues.
          </ThemedText>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    backgroundColor: 'rgba(10, 12, 28, 0.96)',
    borderTopWidth: 1,
    borderColor: 'rgba(90,118,255,0.3)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  titleBlock: {
    flex: 1,
    gap: theme.spacing.xs / 2,
  },
  groupText: {
    color: theme.colors.mutedText,
    fontSize: 12,
  },
  actions: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(90, 118, 255, 0.4)',
    backgroundColor: 'rgba(24, 30, 60, 0.8)',
  },
  mediaShell: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(90,118,255,0.25)',
    backgroundColor: 'rgba(14,18,40,0.9)',
  },
  media: {
    width: '100%',
    height: 220,
    borderRadius: 14,
  },
  placeholder: {
    height: 220,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
  },
  placeholderText: {
    color: theme.colors.mutedText,
  },
  focusPill: {
    position: 'absolute',
    left: theme.spacing.sm,
    bottom: theme.spacing.sm,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderColor: 'rgba(90,118,255,0.5)',
  },
  focusText: {
    color: theme.colors.text,
    fontSize: 12,
  },
  tipList: {
    gap: theme.spacing.xs,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  tipText: {
    color: theme.colors.text,
    flex: 1,
  },
  mutedText: {
    color: theme.colors.mutedText,
  },
});

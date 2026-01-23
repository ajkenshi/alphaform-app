import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import type { Units, Workset, WorksetCardio } from '@/core/models';
import { getExerciseNameForUser } from '@/core/exerciseLibrary';
import { getExerciseMedia, MEDIA_ENABLED } from '@/core/exerciseMedia';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { formatDateDisplay } from '@/core/date';
import { formatCardioDistance, formatDurationMinutes } from '@/core/cardio';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { ConfirmModal } from '@/ui/ConfirmModal';
import { ExerciseMediaDrawer } from '@/ui/ExerciseMediaDrawer';

type GroupedWorksets = Record<string, Record<string, Workset[]>>;

export default function WorkoutDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string }>();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const deleteWorkoutLog = useAppStore((state) => state.deleteWorkoutLog);
  const toggleFavoriteExercise = useAppStore((state) => state.toggleFavoriteExercise);
  const settings = useAppStore((state) => state.data.settings);
  const user = useCurrentUser();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [mediaPreview, setMediaPreview] = useState<{
    id?: string;
    name: string;
    groupKey?: string;
  } | null>(null);

  const date = typeof params.date === 'string' ? params.date : '';
  const favoriteExerciseIds = MEDIA_ENABLED ? user?.favoriteExerciseIds ?? [] : [];

  const log = useMemo(() => {
    if (!user || !date) return null;
    return user.logs.find((entry) => entry.date === date) || null;
  }, [user, date]);

  const grouped = useMemo(() => {
    if (!log?.worksets) return {};
    return log.worksets.reduce<GroupedWorksets>((acc, workset) => {
      const groupKey = workset.group || 'other';
      const exerciseKey = workset.exerciseId || workset.exercise;
      if (!acc[groupKey]) acc[groupKey] = {};
      if (!acc[groupKey][exerciseKey]) acc[groupKey][exerciseKey] = [];
      acc[groupKey][exerciseKey].push(workset);
      return acc;
    }, {});
  }, [log]);

  const handleDelete = () => {
    if (!date) return;
    setConfirmDelete(true);
  };

  const handleOpenMedia = (exerciseId?: string, fallbackName?: string, groupKey?: string) => {
    if (!MEDIA_ENABLED || (!exerciseId && !fallbackName)) return;
    const label =
      (exerciseId && getExerciseNameForUser(exerciseId, user?.customExercises)) ||
      fallbackName ||
      exerciseId ||
      'Exercise';
    setMediaPreview({ id: exerciseId, name: label, groupKey });
  };

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Loading workout...</ThemedText>
      </Screen>
    );
  }

  if (!log) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Workout not found.</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      scroll
    >
      <View style={styles.topRow}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <ThemedText style={styles.backButtonText}>Back</ThemedText>
        </Pressable>
      </View>

      <GlassCard variant="elevated">
        <View style={styles.headerRow}>
          <View>
            <ThemedText type="title">{log.name || 'Workout'}</ThemedText>
            <ThemedText style={styles.mutedText}>{formatDateDisplay(log.date, settings)}</ThemedText>
          </View>
          <View style={styles.sessionBadge}>
            <ThemedText style={styles.badgeText}>Session</ThemedText>
          </View>
        </View>
        <ThemedText style={styles.mutedText}>
          Body weight:{' '}
          {typeof log.bodyWeight === 'number'
            ? formatWeight(log.bodyWeight, settings)
            : '-'}
        </ThemedText>
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Worksets</ThemedText>
        {Object.entries(grouped).map(([group, exercises]) => (
          <View key={group} style={styles.groupCard}>
            <ThemedText type="defaultSemiBold">{formatLabel(group)}</ThemedText>
            {Object.entries(exercises).map(([exerciseId, sets]) => (
              <Pressable
                key={exerciseId}
                style={styles.exerciseBlock}
                onPress={
                  MEDIA_ENABLED
                    ? () =>
                        handleOpenMedia(
                          exerciseId,
                          sets[0]?.exercise || exerciseId,
                          sets[0]?.group || group,
                        )
                    : undefined
                }
              >
                <View style={styles.exerciseHeader}>
                  <ThemedText style={styles.mutedText}>
                    {sets[0]?.exercise || exerciseId}
                  </ThemedText>
                  {MEDIA_ENABLED && exerciseId && favoriteExerciseIds.includes(exerciseId) ? (
                    <Ionicons name="bookmark" size={14} color={theme.colors.accentTeal} />
                  ) : null}
                </View>
                {sets.map((set, index) => (
                  <ThemedText key={`${exerciseId}-${index}`} style={styles.setLine}>
                    {set.type === 'cardio'
                      ? formatCardioLine(set as WorksetCardio, settings)
                      : `${set.reps} reps - ${formatWeight(set.weight, settings)}`}
                  </ThemedText>
                ))}
              </Pressable>
            ))}
          </View>
        ))}
      </GlassCard>

      <GlassCard>
        <View style={styles.actionRow}>
          <Pressable
            style={styles.iconButton}
            onPress={() => router.push({ pathname: '/workout/edit', params: { date } })}
            accessibilityLabel="Edit workout"
          >
            <Ionicons name="pencil-outline" size={18} color={theme.colors.accentTeal} />
          </Pressable>
          <Pressable
            style={[styles.iconButton, styles.iconButtonDanger]}
            onPress={handleDelete}
            accessibilityLabel="Delete workout"
          >
            <Ionicons name="trash-outline" size={18} color={theme.colors.danger} />
          </Pressable>
        </View>
      </GlassCard>
      <ConfirmModal
        visible={confirmDelete}
        title="Delete workout?"
        message="This will remove the workout log."
        confirmText="Delete"
        onConfirm={async () => {
          await deleteWorkoutLog(date);
          setConfirmDelete(false);
          router.replace({ pathname: '/(tabs)/workouts' });
        }}
        onCancel={() => setConfirmDelete(false)}
      />
      {MEDIA_ENABLED ? (
        <ExerciseMediaDrawer
          visible={Boolean(mediaPreview)}
          exerciseName={mediaPreview?.name ?? ''}
          groupLabel={mediaPreview?.groupKey ? formatLabel(mediaPreview.groupKey) : undefined}
          media={mediaPreview?.id ? getExerciseMedia(mediaPreview.id) : null}
          isFavorite={mediaPreview?.id ? favoriteExerciseIds.includes(mediaPreview.id) : false}
          onToggleFavorite={
            mediaPreview?.id
              ? () => {
                  const id = mediaPreview.id;
                  if (id) toggleFavoriteExercise(id);
                }
              : undefined
          }
          onClose={() => setMediaPreview(null)}
        />
      ) : null}
    </Screen>
  );
}

function formatLabel(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatWeight(value: number, settings: { units: Units; weightPrecision: number }): string {
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  if (settings.units === 'metric') {
    return `${(value * 0.45359237).toFixed(precision)} kg`;
  }
  return `${value.toFixed(precision)} lbs`;
}

function formatCardioLine(set: WorksetCardio, settings: { units: Units }): string {
  const durationLabel = formatDurationMinutes(set.durationMinutes);
  const distance =
    typeof set.distance === 'number' && set.distance > 0
      ? ` - ${formatCardioDistance(set.distance, set.exerciseId, settings.units)}`
      : '';
  return `${durationLabel}${distance}`;
}

const styles = StyleSheet.create({
  topRow: {
    alignItems: 'flex-end',
    marginBottom: theme.spacing.sm,
  },
  backButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
  backButtonText: {
    color: theme.colors.mutedText,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  sessionBadge: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 1,
    backgroundColor: 'rgba(20, 27, 60, 0.9)',
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  groupCard: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
  exerciseBlock: {
    gap: theme.spacing.xs,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  setLine: {
    color: theme.colors.mutedText,
  },
  iconButton: {
    borderWidth: 1,
    borderColor: 'rgba(124, 255, 196, 0.35)',
    borderRadius: 999,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 14, 35, 0.65)',
  },
  iconButtonDanger: {
    borderColor: 'rgba(255, 75, 106, 0.6)',
    backgroundColor: 'rgba(255, 75, 106, 0.12)',
  },
  mutedText: {
    color: theme.colors.mutedText,
  },
});

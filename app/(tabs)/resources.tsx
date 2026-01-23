import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { EXERCISE_LIBRARY } from '@/core/exerciseLibrary';
import { getExerciseMedia, MEDIA_ENABLED } from '@/core/exerciseMedia';
import type { CustomExercise } from '@/core/models';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { PickerSheet } from '@/ui/PickerSheet';
import { ConfirmModal } from '@/ui/ConfirmModal';
import { InfoModal } from '@/ui/InfoModal';
import { CustomExerciseModal } from '@/ui/CustomExerciseModal';
import { ExerciseMediaDrawer } from '@/ui/ExerciseMediaDrawer';

type CustomExerciseModalState = {
  mode: 'create' | 'edit';
  groupKey: string;
  exerciseId?: string;
  initialName?: string;
};

export default function ResourcesScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const addCustomExercise = useAppStore((state) => state.addCustomExercise);
  const updateCustomExercise = useAppStore((state) => state.updateCustomExercise);
  const deleteCustomExercise = useAppStore((state) => state.deleteCustomExercise);
  const toggleFavoriteExercise = useAppStore((state) => state.toggleFavoriteExercise);
  const user = useCurrentUser();
  const customExercises = useMemo(() => user?.customExercises ?? [], [user?.customExercises]);
  const favoriteIds = useMemo(() => user?.favoriteExerciseIds ?? [], [user?.favoriteExerciseIds]);

  const [groupPickerOpen, setGroupPickerOpen] = useState(false);
  const [customModal, setCustomModal] = useState<CustomExerciseModalState | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<CustomExercise | null>(null);
  const [info, setInfo] = useState<{ title: string; message: string } | null>(null);
  const [preview, setPreview] = useState<{ id: string; name: string; groupKey: string } | null>(
    null,
  );

  const groupKeys = useMemo(() => {
    const keys = Object.keys(EXERCISE_LIBRARY);
    return GROUP_ORDER.filter((key) => keys.includes(key));
  }, []);

  const groupedExercises = useMemo(() => {
    return groupKeys
      .map((groupKey) => {
        const items = customExercises
          .filter((exercise) => exercise.groupKey === groupKey)
          .sort((a, b) => a.name.localeCompare(b.name));
        return { groupKey, label: labelFromGroupKey(groupKey), items };
      })
      .filter((group) => group.items.length > 0);
  }, [customExercises, groupKeys]);

  const favoriteCustoms = useMemo(
    () =>
      MEDIA_ENABLED
        ? customExercises.filter((item) => favoriteIds.includes(item.id))
        : [],
    [customExercises, favoriteIds],
  );

  const handleSubmit = async (name: string) => {
    if (!customModal) return;
    if (!user) {
      setInfo({ title: 'No user', message: 'Create a user before adding exercises.' });
      return;
    }
    const groupKey = customModal.groupKey;
    const existing = findExistingCustomExercise(
      customExercises,
      name,
      groupKey,
      customModal.exerciseId,
    );
    if (existing) {
      setInfo({ title: 'Already exists', message: 'Use a different exercise name.' });
      return;
    }

    if (customModal.mode === 'create') {
      const created = await addCustomExercise({ groupKey, name });
      if (!created) {
        setInfo({ title: 'Unable to save', message: 'Try again with a different name.' });
        return;
      }
      setInfo({ title: 'Added', message: 'Custom exercise saved.' });
    } else if (customModal.exerciseId) {
      await updateCustomExercise(customModal.exerciseId, { name });
      setInfo({ title: 'Updated', message: 'Custom exercise updated.' });
    }
    setCustomModal(null);
  };

  if (!hydrated || loading) {
    return (
      <Screen scroll={false}>
        <ThemedText type="subtitle">Loading resources...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      scroll
    >
      <ThemedText type="title">Resources</ThemedText>
      <ThemedText style={styles.mutedText}>
        Manage your exercise library and custom movements.
      </ThemedText>

      <View style={styles.resourcesShell}>
        <GlassCard style={styles.libraryCard}>
          <View style={styles.headerRow}>
            <View style={styles.headerText}>
              <ThemedText type="subtitle">Exercise Library</ThemedText>
              <ThemedText style={styles.mutedText}>
                Build a personalized library for quick workout setup.
              </ThemedText>
            </View>
            <Pill variant="neutral" style={styles.badgeSoft}>
              <ThemedText style={styles.badgeText}>
                {customExercises.length} custom
              </ThemedText>
            </Pill>
          </View>

          {MEDIA_ENABLED && favoriteCustoms.length ? (
            <View style={styles.favoriteRow}>
              <ThemedText style={styles.mutedText}>Favorites</ThemedText>
              <View style={styles.favoriteList}>
                {favoriteCustoms.map((exercise) => (
                  <Pressable
                    key={exercise.id}
                    style={styles.favoriteChip}
                    onPress={() => setPreview(exercise)}
                  >
                    <Ionicons name="bookmark" size={14} color={theme.colors.accentTeal} />
                    <ThemedText style={styles.favoriteText}>{exercise.name}</ThemedText>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.actionRow}>
            <Pressable style={styles.primaryAction} onPress={() => setGroupPickerOpen(true)}>
              <Ionicons name="add" size={18} color={theme.colors.textOnAccent} />
              <ThemedText style={styles.primaryActionText}>Add custom exercise</ThemedText>
            </Pressable>
          </View>

          {groupedExercises.length ? (
            groupedExercises.map((group) => (
              <View key={group.groupKey} style={styles.groupSection}>
                <ThemedText style={styles.groupLabel}>{group.label}</ThemedText>
                {group.items.map((exercise) => (
                  <Pressable
                    key={exercise.id}
                    style={styles.exerciseRow}
                    onPress={() => MEDIA_ENABLED && setPreview(exercise)}
                  >
                    <View style={styles.exerciseInfo}>
                      <ThemedText style={styles.exerciseName}>{exercise.name}</ThemedText>
                      <View style={styles.exerciseMetaRow}>
                        <ThemedText style={styles.exerciseMeta}>Custom exercise</ThemedText>
                        {MEDIA_ENABLED && favoriteIds.includes(exercise.id) ? (
                          <Pill variant="outline" style={styles.favoriteBadge}>
                            <ThemedText style={styles.favoriteBadgeText}>Pinned</ThemedText>
                          </Pill>
                        ) : null}
                      </View>
                    </View>
                    <View style={styles.exerciseActions}>
                      <Pressable
                        style={styles.iconButton}
                        onPress={() =>
                          setCustomModal({
                            mode: 'edit',
                            groupKey: exercise.groupKey,
                            exerciseId: exercise.id,
                            initialName: exercise.name,
                          })
                        }
                      >
                        <Ionicons name="create-outline" size={16} color={theme.colors.text} />
                      </Pressable>
                      <Pressable
                        style={[styles.iconButton, styles.iconButtonDanger]}
                        onPress={() => setConfirmDelete(exercise)}
                      >
                        <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
                      </Pressable>
                    </View>
                  </Pressable>
                ))}
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <ThemedText style={styles.mutedText}>No custom exercises yet.</ThemedText>
              <ThemedText style={styles.mutedText}>
                Add one here or from the workout builder.
              </ThemedText>
            </View>
          )}
        </GlassCard>

        <GlassCard style={styles.tipCard}>
          <ThemedText type="defaultSemiBold">Tips</ThemedText>
          <View style={styles.tipList}>
            <ThemedText style={styles.mutedText}>
              Save unique movements for faster workout building.
            </ThemedText>
            <ThemedText style={styles.mutedText}>
              Custom exercises show up under their muscle group.
            </ThemedText>
          </View>
        </GlassCard>
      </View>

      <PickerSheet
        visible={groupPickerOpen}
        title="Select muscle group"
        items={groupKeys.map((group) => ({
          label: labelFromGroupKey(group),
          value: group,
        }))}
        selectedValue={customModal?.groupKey}
        onSelect={(value) => {
          setGroupPickerOpen(false);
          setCustomModal({ mode: 'create', groupKey: value });
        }}
        onClose={() => setGroupPickerOpen(false)}
      />

      <CustomExerciseModal
        visible={Boolean(customModal)}
        title={customModal?.mode === 'edit' ? 'Edit custom exercise' : 'Add custom exercise'}
        groupLabel={
          customModal ? labelFromGroupKey(customModal.groupKey) : 'Custom'
        }
        initialName={customModal?.initialName ?? ''}
        confirmText={customModal?.mode === 'edit' ? 'Save' : 'Add'}
        onClose={() => setCustomModal(null)}
        onSubmit={handleSubmit}
      />

      <ConfirmModal
        visible={Boolean(confirmDelete)}
        title="Delete custom exercise?"
        message="This removes it from the library. Previous workouts stay unchanged."
        confirmText="Delete"
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          await deleteCustomExercise(confirmDelete.id);
          setConfirmDelete(null);
          setInfo({ title: 'Deleted', message: 'Custom exercise removed.' });
        }}
      />

      <InfoModal
        visible={Boolean(info)}
        title={info?.title ?? ''}
        message={info?.message ?? ''}
        onClose={() => setInfo(null)}
      />

      {MEDIA_ENABLED ? (
        <ExerciseMediaDrawer
          visible={Boolean(preview)}
          exerciseName={preview?.name ?? ''}
          groupLabel={preview ? labelFromGroupKey(preview.groupKey) : undefined}
          media={preview ? getExerciseMedia(preview.id) : null}
          isFavorite={preview ? favoriteIds.includes(preview.id) : false}
          onToggleFavorite={
            preview && user
              ? () => {
                  void toggleFavoriteExercise(preview.id);
                }
              : undefined
          }
          onClose={() => setPreview(null)}
        />
      ) : null}
    </Screen>
  );
}

const GROUP_ORDER = ['chest', 'triceps', 'back', 'biceps', 'shoulders', 'legs', 'cardio'] as const;

function labelFromGroupKey(key: string): string {
  if (key === 'cardio') return 'Cardio';
  return key.charAt(0).toUpperCase() + key.slice(1);
}

function findExistingCustomExercise(
  customExercises: CustomExercise[],
  name: string,
  groupKey: string,
  excludeId?: string,
): CustomExercise | undefined {
  const needle = name.trim().toLowerCase();
  return customExercises.find(
    (exercise) =>
      exercise.groupKey === groupKey &&
      exercise.id !== excludeId &&
      exercise.name.trim().toLowerCase() === needle,
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  resourcesShell: {
    gap: theme.spacing.lg,
    marginTop: theme.spacing.md,
  },
  libraryCard: {
    gap: theme.spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  headerText: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  badgeSoft: {
    backgroundColor: 'rgba(20, 27, 60, 0.9)',
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  actionRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  primaryAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    borderRadius: 999,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: theme.colors.accentBlue,
  },
  primaryActionText: {
    color: theme.colors.textOnAccent,
    fontSize: 13,
    fontFamily: 'Outfit-SemiBold',
  },
  favoriteRow: {
    gap: theme.spacing.xs,
  },
  favoriteList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  favoriteChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.xs / 1.5,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: 999,
    backgroundColor: 'rgba(20, 27, 60, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(90,118,255,0.35)',
  },
  favoriteText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  groupSection: {
    marginTop: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  groupLabel: {
    fontSize: 12,
    color: theme.colors.mutedText,
    fontFamily: 'Outfit-Medium',
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(90, 118, 255, 0.2)',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
  exerciseInfo: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  exerciseName: {
    fontSize: 13,
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
  },
  exerciseMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  exerciseMeta: {
    fontSize: 11,
    color: theme.colors.textSecondary,
  },
  favoriteBadge: {
    borderColor: 'rgba(90,118,255,0.4)',
  },
  favoriteBadgeText: {
    color: theme.colors.accentTeal,
    fontSize: 11,
    fontFamily: 'Outfit-Medium',
  },
  exerciseActions: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderWidth: 1,
    borderColor: 'rgba(90, 118, 255, 0.4)',
    borderRadius: theme.radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30, 38, 70, 0.7)',
  },
  iconButtonDanger: {
    borderColor: 'rgba(255, 75, 106, 0.6)',
    backgroundColor: 'rgba(45, 10, 20, 0.7)',
  },
  emptyState: {
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.sm,
  },
  tipCard: {
    gap: theme.spacing.sm,
  },
  tipList: {
    gap: theme.spacing.xs,
  },
});

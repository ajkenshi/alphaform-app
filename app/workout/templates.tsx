import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { DEFAULT_WORKOUT_TEMPLATES, getAllWorkoutTemplates } from '@/core/workoutTemplates';

export default function WorkoutTemplatesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const user = useCurrentUser();
  const showEditBadge = params?.mode === 'edit';

  const defaultTemplateIds = useMemo(
    () => new Set(DEFAULT_WORKOUT_TEMPLATES.map((template) => template.id)),
    [],
  );
  const templates = useMemo(() => {
    const list = getAllWorkoutTemplates(user);
    return [...list].sort((a, b) => {
      const aDefault = defaultTemplateIds.has(a.id);
      const bDefault = defaultTemplateIds.has(b.id);
      if (aDefault !== bDefault) return aDefault ? -1 : 1;
      return (a.createdAt || '').localeCompare(b.createdAt || '');
    });
  }, [defaultTemplateIds, user]);

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Loading templates...</ThemedText>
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
            <ThemedText type="title">Workout Templates</ThemedText>
            <ThemedText style={styles.mutedText}>Pick a routine to start fast.</ThemedText>
          </View>
          <View style={styles.headerBadges}>
            <View style={styles.templateBadge}>
              <ThemedText style={styles.badgeText}>Templates</ThemedText>
            </View>
            {showEditBadge ? (
              <Pill variant="outline" style={styles.editBadge}>
                <ThemedText style={styles.editBadgeText}>Edit</ThemedText>
              </Pill>
            ) : null}
          </View>
        </View>
        {!user ? (
          <ThemedText style={styles.mutedText}>Create a user first.</ThemedText>
        ) : templates.length === 0 ? (
          <ThemedText style={styles.mutedText}>No templates yet.</ThemedText>
        ) : (
          templates.map((template) => {
            const isDefault = defaultTemplateIds.has(template.id);
            const preview = template.worksets.slice(0, 4);
            const remaining = template.worksets.length - preview.length;
            return (
              <View key={template.id} style={styles.templateCard}>
                <View style={styles.templateHeader}>
                  <View>
                    <ThemedText type="defaultSemiBold">{template.name}</ThemedText>
                    <ThemedText style={styles.mutedText}>
                      {template.worksets.length} exercises
                    </ThemedText>
                  </View>
                  <Pill variant={isDefault ? 'outline' : 'neutral'} style={styles.templateBadgePill}>
                    <ThemedText style={styles.badgeText}>{isDefault ? 'Default' : 'Custom'}</ThemedText>
                  </Pill>
                </View>
                <View style={styles.previewCard}>
                  {preview.length === 0 ? (
                    <ThemedText style={styles.mutedText}>No exercises listed yet.</ThemedText>
                  ) : (
                    preview.map((workset) => (
                      <ThemedText key={workset.exerciseId} style={styles.previewItem}>
                        {workset.exercise}
                      </ThemedText>
                    ))
                  )}
                  {remaining > 0 ? (
                    <ThemedText style={styles.mutedText}>+{remaining} more</ThemedText>
                  ) : null}
                </View>
                <View style={styles.buttonRow}>
                  <Pressable
                    style={styles.secondaryButton}
                    onPress={() =>
                      router.replace({ pathname: '/workout/new', params: { templateId: template.id } })
                    }
                  >
                    <ThemedText style={styles.secondaryButtonText}>Use template</ThemedText>
                  </Pressable>
                  <Pressable
                    style={styles.neutralButton}
                    onPress={() =>
                      router.push({
                        pathname: '/workout/new',
                        params: { templateId: template.id, editTemplateId: template.id },
                      })
                    }
                  >
                    <ThemedText style={styles.neutralButtonText}>Edit</ThemedText>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}
      </GlassCard>
    </Screen>
  );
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
  headerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  templateBadge: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 1,
    backgroundColor: 'rgba(20, 27, 60, 0.9)',
  },
  editBadge: {
    borderColor: 'rgba(124, 255, 196, 0.4)',
    backgroundColor: 'rgba(10, 14, 35, 0.5)',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  editBadgeText: {
    color: theme.colors.accentTeal,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  templateCard: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
  templateHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  templateBadgePill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  previewCard: {
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: theme.spacing.sm,
    gap: theme.spacing.xs,
    backgroundColor: 'rgba(10, 14, 35, 0.6)',
  },
  previewItem: {
    color: theme.colors.text,
    fontSize: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(124, 255, 196, 0.35)',
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
    backgroundColor: 'rgba(10, 14, 35, 0.65)',
  },
  secondaryButtonText: {
    color: theme.colors.accentTeal,
    fontFamily: 'Outfit-Medium',
  },
  neutralButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
    backgroundColor: 'rgba(10, 14, 35, 0.45)',
  },
  neutralButtonText: {
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
  },
  mutedText: {
    color: theme.colors.mutedText,
  },
});

import { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';

export default function WorkoutTemplatesScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const user = useCurrentUser();

  const templates = useMemo(() => {
    if (!user?.workoutTemplates) return [];
    return [...user.workoutTemplates].sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
  }, [user]);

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
          <ThemedText style={styles.backButtonText}>? Back</ThemedText>
        </Pressable>
      </View>

      <GlassCard variant="elevated">
        <View style={styles.headerRow}>
          <View>
            <ThemedText type="title">Workout Templates</ThemedText>
            <ThemedText style={styles.mutedText}>Pick a routine to start fast.</ThemedText>
          </View>
          <View style={styles.templateBadge}>
            <ThemedText style={styles.badgeText}>Templates</ThemedText>
          </View>
        </View>
        {!user ? (
          <ThemedText style={styles.mutedText}>Create a user first.</ThemedText>
        ) : templates.length === 0 ? (
          <ThemedText style={styles.mutedText}>No templates yet.</ThemedText>
        ) : (
          templates.map((template) => (
            <View key={template.id} style={styles.templateCard}>
              <ThemedText type="defaultSemiBold">{template.name}</ThemedText>
              <ThemedText style={styles.mutedText}>{template.worksets.length} worksets</ThemedText>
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
                  onPress={() => router.replace({ pathname: '/workout/templates' })}
                >
                  <ThemedText style={styles.neutralButtonText}>My Templates</ThemedText>
                </Pressable>
              </View>
            </View>
          ))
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
  templateBadge: {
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
  templateCard: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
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

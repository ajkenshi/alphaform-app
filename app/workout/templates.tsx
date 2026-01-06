import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';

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
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading templates...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Workout Templates</ThemedText>
      {!user ? (
        <ThemedText>Create a user first.</ThemedText>
      ) : templates.length === 0 ? (
        <ThemedText>No templates yet.</ThemedText>
      ) : (
        templates.map((template) => (
          <View key={template.id} style={styles.card}>
            <ThemedText type="defaultSemiBold">{template.name}</ThemedText>
            <ThemedText>{template.worksets.length} worksets</ThemedText>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => router.replace({ pathname: '/workout/new', params: { templateId: template.id } })}>
              <ThemedText style={styles.secondaryButtonText}>Use Template</ThemedText>
            </Pressable>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  card: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: theme.colors.accentBlue,
  },
});

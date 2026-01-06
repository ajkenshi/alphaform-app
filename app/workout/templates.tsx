import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';

export default function WorkoutTemplatesScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const { user } = useCurrentUser();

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
    padding: 16,
    gap: 12,
  },
  card: {
    borderWidth: 1,
    borderColor: '#e3e3e3',
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#c7c7c7',
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#0a7ea4',
  },
});

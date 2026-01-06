import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Href } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { formatDateDisplay, sortByDateDesc } from '@/core/date';

export default function WorkoutsScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const createUser = useAppStore((state) => state.createUser);
  const settings = useAppStore((state) => state.data.settings);
  const { user: currentUser } = useCurrentUser();

  const logs = useMemo(() => {
    if (!currentUser?.logs) return [];
    return sortByDateDesc(currentUser.logs);
  }, [currentUser]);

  if (!hydrated || loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading workouts...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Workouts</ThemedText>
      <View style={styles.headerRow}>
        <ThemedText type="subtitle">
          {currentUser ? `Current user: ${currentUser.name}` : 'No user selected'}
        </ThemedText>
        {!currentUser ? (
          <Pressable style={styles.secondaryButton} onPress={() => void createUser('AJ')}>
            <ThemedText style={styles.secondaryButtonText}>Create User</ThemedText>
          </Pressable>
        ) : null}
      </View>

      <Pressable
        style={styles.primaryButton}
        onPress={() => router.push('/workout/new' as Href)}>
        <ThemedText style={styles.primaryButtonText}>New Workout</ThemedText>
      </Pressable>

      <View style={styles.section}>
        <ThemedText type="subtitle">Workout logs</ThemedText>
        {!currentUser ? (
          <ThemedText>Add a user to see workouts.</ThemedText>
        ) : logs.length === 0 ? (
          <ThemedText>No workouts yet.</ThemedText>
        ) : (
          logs.map((log) => (
            <Pressable
              key={`${log.date}-${log.name}`}
              style={styles.card}
              onPress={() =>
                router.push({ pathname: '/workout/[date]', params: { date: log.date } } as Href)
              }>
              <ThemedText type="defaultSemiBold">
                {formatDateDisplay(log.date, settings)}
              </ThemedText>
              <ThemedText>{log.name || 'Workout'}</ThemedText>
              <ThemedText>{log.worksets.length} sets</ThemedText>
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#0a7ea4',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#c7c7c7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  secondaryButtonText: {
    color: '#0a7ea4',
  },
  section: {
    marginTop: 12,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  card: {
    borderWidth: 1,
    borderColor: '#e3e3e3',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
});

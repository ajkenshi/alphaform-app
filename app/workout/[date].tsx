import { useMemo } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import type { Workset } from '@/core/models';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { formatDateDisplay } from '@/core/date';

type GroupedWorksets = Record<string, Record<string, Workset[]>>;

export default function WorkoutDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string }>();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const deleteWorkoutLog = useAppStore((state) => state.deleteWorkoutLog);
  const settings = useAppStore((state) => state.data.settings);
  const { user } = useCurrentUser();

  const date = typeof params.date === 'string' ? params.date : '';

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
    Alert.alert('Delete workout?', 'This will remove the workout log.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteWorkoutLog(date);
          router.replace({ pathname: '/(tabs)/workouts' });
        },
      },
    ]);
  };

  if (!hydrated || loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading workout...</ThemedText>
      </ThemedView>
    );
  }

  if (!log) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Workout not found.</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">{log.name || 'Workout'}</ThemedText>
      <ThemedText type="subtitle">{formatDateDisplay(log.date, settings)}</ThemedText>
      <ThemedText>
        Body weight:{' '}
        {typeof log.bodyWeight === 'number'
          ? formatWeight(log.bodyWeight, settings)
          : '—'}
      </ThemedText>

      <View style={styles.section}>
        <ThemedText type="subtitle">Worksets</ThemedText>
        {Object.entries(grouped).map(([group, exercises]) => (
          <View key={group} style={styles.card}>
            <ThemedText type="defaultSemiBold">{formatLabel(group)}</ThemedText>
            {Object.entries(exercises).map(([exerciseId, sets]) => (
              <View key={exerciseId} style={styles.exerciseBlock}>
                <ThemedText>{sets[0]?.exercise || exerciseId}</ThemedText>
                {sets.map((set, index) => (
                  <ThemedText key={`${exerciseId}-${index}`} style={styles.setLine}>
                    {set.type === 'cardio'
                      ? `${set.durationMinutes} min${set.distance ? ` - ${formatDistance(set.distance, settings)}` : ''}`
                      : `${set.reps} reps - ${formatWeight(set.weight, settings)}`}
                  </ThemedText>
                ))}
              </View>
            ))}
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.push({ pathname: '/workout/edit', params: { date } })}>
          <ThemedText style={styles.secondaryButtonText}>Edit Workout</ThemedText>
        </Pressable>
        <Pressable style={styles.dangerButton} onPress={handleDelete}>
          <ThemedText style={styles.dangerText}>Delete Workout</ThemedText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

function formatLabel(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatWeight(value: number, settings: { units: string; weightPrecision: number }): string {
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  if (settings.units === 'metric') {
    return `${(value * 0.45359237).toFixed(precision)} kg`;
  }
  return `${value.toFixed(precision)} lbs`;
}

function formatDistance(value: number, settings: { units: string }): string {
  if (settings.units === 'metric') {
    return `${value.toFixed(1)} km`;
  }
  return `${value.toFixed(1)} mi`;
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
  },
  section: {
    marginTop: 12,
    gap: 8,
  },
  card: {
    borderWidth: 1,
    borderColor: '#e3e3e3',
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  exerciseBlock: {
    gap: 4,
  },
  setLine: {
    color: '#6b6b6b',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#c7c7c7',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#0a7ea4',
  },
  dangerButton: {
    borderWidth: 1,
    borderColor: '#b00020',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  dangerText: {
    color: '#b00020',
  },
});

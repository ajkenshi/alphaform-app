import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { getMeasurementTrends, getPRs, getTopExercises, getWorkoutStats } from '@/core/analytics';

export default function ProgressScreen() {
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const { user: currentUser } = useCurrentUser();
  const settings = useAppStore((state) => state.data.settings);

  const summary = useMemo(() => {
    const stats = getWorkoutStats(currentUser);
    const topExercises = getTopExercises(currentUser);
    const prs = getPRs(currentUser).slice(0, 5);
    const trends = getMeasurementTrends(currentUser);

    return {
      stats,
      topExercises,
      prs,
      trends,
    };
  }, [currentUser]);

  if (!hydrated || loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading progress...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Progress</ThemedText>
      <ThemedText type="subtitle">Workout totals</ThemedText>
      <View style={styles.card}>
        <ThemedText>All time workouts: {summary.stats.totalWorkouts}</ThemedText>
        <ThemedText>Last 7 days: {summary.stats.workoutsLast7}</ThemedText>
        <ThemedText>Last 30 days: {summary.stats.workoutsLast30}</ThemedText>
      </View>

      <ThemedText type="subtitle">Training volume (last 30 days)</ThemedText>
      <View style={styles.card}>
        <ThemedText>Strength sets: {summary.stats.strengthSetsLast30}</ThemedText>
        <ThemedText>Cardio minutes: {summary.stats.cardioMinutesLast30}</ThemedText>
      </View>

      <ThemedText type="subtitle">Training volume (last 7 days)</ThemedText>
      <View style={styles.card}>
        <ThemedText>Strength sets: {summary.stats.strengthSetsLast7}</ThemedText>
        <ThemedText>Cardio minutes: {summary.stats.cardioMinutesLast7}</ThemedText>
      </View>

      <ThemedText type="subtitle">Top exercises</ThemedText>
      <View style={styles.card}>
        {summary.topExercises.length === 0 ? (
          <ThemedText>No exercises logged yet.</ThemedText>
        ) : (
          summary.topExercises.map((exercise) => (
            <ThemedText key={exercise.exerciseId}>
              {exercise.name} · {exercise.count} sets
            </ThemedText>
          ))
        )}
      </View>

      <ThemedText type="subtitle">PR candidates</ThemedText>
      <View style={styles.card}>
        {summary.prs.length === 0 ? (
          <ThemedText>No strength PRs yet.</ThemedText>
        ) : (
          summary.prs.map((entry) => (
            <ThemedText key={entry.exerciseId}>
              {entry.name} · {formatWeight(entry.maxWeight, settings)}
            </ThemedText>
          ))
        )}
      </View>

      <ThemedText type="subtitle">Measurement trends (last 30 days)</ThemedText>
      <View style={styles.card}>
        <ThemedText>
          Weight change: {formatTrend(summary.trends.weightChange30, settings, 'weight')}
        </ThemedText>
        <ThemedText>
          Waist change: {formatTrend(summary.trends.waistChange30, settings, 'waist')}
        </ThemedText>
      </View>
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
});

function formatTrend(
  trend: { delta: number } | null,
  settings: { units: string; measurementUnit: string; weightPrecision: number },
  key: 'weight' | 'waist',
): string {
  if (!trend) return '-';
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  const sign = trend.delta >= 0 ? '+' : '';
  if (key === 'weight') {
    const value = settings.units === 'metric' ? trend.delta * 0.45359237 : trend.delta;
    const unit = settings.units === 'metric' ? 'kg' : 'lbs';
    return `${sign}${value.toFixed(precision)} ${unit}`;
  }
  const value = settings.measurementUnit === 'cm' ? trend.delta * 2.54 : trend.delta;
  const unit = settings.measurementUnit === 'cm' ? 'cm' : 'in';
  return `${sign}${value.toFixed(precision)} ${unit}`;
}

function formatWeight(value: number, settings: { units: string; weightPrecision: number }): string {
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  if (settings.units === 'metric') {
    return `${(value * 0.45359237).toFixed(precision)} kg`;
  }
  return `${value.toFixed(precision)} lbs`;
}

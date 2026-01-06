import { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore } from '@/state/useAppStore';

export default function ProgressScreen() {
  const initialized = useAppStore((state) => state.initialized);
  const ensureCurrentUser = useAppStore((state) => state.ensureCurrentUser);
  const currentUser = useAppStore((state) => state.getCurrentUser());

  useEffect(() => {
    if (!initialized) return;
    void ensureCurrentUser();
  }, [initialized, ensureCurrentUser]);

  const summary = useMemo(() => {
    const logs = currentUser?.logs || [];
    const measurements = currentUser?.measurementLogs || [];
    const latestWorkout = logs.length ? logs[logs.length - 1] : null;
    const latestMeasurement = measurements.length ? measurements[measurements.length - 1] : null;

    return {
      workouts: logs.length,
      measurements: measurements.length,
      latestWorkoutDate: latestWorkout?.date || '-',
      latestMeasurementDate: latestMeasurement?.date || '-',
    };
  }, [currentUser]);

  if (!initialized) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading progress...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Progress</ThemedText>
      <ThemedText type="subtitle">Snapshot</ThemedText>
      <View style={styles.card}>
        <ThemedText>Workouts logged: {summary.workouts}</ThemedText>
        <ThemedText>Measurements logged: {summary.measurements}</ThemedText>
        <ThemedText>Latest workout: {summary.latestWorkoutDate}</ThemedText>
        <ThemedText>Latest measurement: {summary.latestMeasurementDate}</ThemedText>
      </View>
      <ThemedText type="subtitle">Charts coming soon</ThemedText>
      <ThemedText>
        This tab is ready for progress charts once the data model is stable.
      </ThemedText>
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

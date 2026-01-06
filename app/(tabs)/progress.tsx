import { useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';

export default function ProgressScreen() {
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const { user: currentUser } = useCurrentUser();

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
      <ThemedText type="subtitle">Snapshot</ThemedText>
      <View style={styles.card}>
        <ThemedText>Workouts logged: {summary.workouts}</ThemedText>
        <ThemedText>Last workout date: {summary.latestWorkoutDate}</ThemedText>
        <ThemedText>Measurements logged: {summary.measurements}</ThemedText>
        <ThemedText>Last measurement date: {summary.latestMeasurementDate}</ThemedText>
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

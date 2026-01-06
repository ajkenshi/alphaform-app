import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { EXERCISE_LIBRARY, getExerciseName } from '@/core/exerciseLibrary';
import type { Workset } from '@/core/models';
import { normalizeWorkoutLog } from '@/core/validation';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';

function getTodayString(): string {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function WorkoutsScreen() {
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const addWorkoutLog = useAppStore((state) => state.addWorkoutLog);
  const { user: currentUser } = useCurrentUser();

  const [date, setDate] = useState(getTodayString);
  const [name, setName] = useState('');
  const [groupKey, setGroupKey] = useState('');
  const [exerciseId, setExerciseId] = useState('');
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [distance, setDistance] = useState('');
  const [message, setMessage] = useState('');

  const groupOptions = useMemo(() => {
    return Object.entries(EXERCISE_LIBRARY)
      .map(([key]) => ({ key, label: labelFromGroupKey(key) }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, []);

  const exerciseOptions = useMemo(() => {
    if (!groupKey || !EXERCISE_LIBRARY[groupKey]) return [];
    return EXERCISE_LIBRARY[groupKey]
      .map((ex) => ({ id: ex.id, name: ex.name }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [groupKey]);

  const logs = useMemo(() => {
    if (!currentUser?.logs) return [];
    return [...currentUser.logs].sort((a, b) => (a.date > b.date ? -1 : 1));
  }, [currentUser]);

  const isCardio = groupKey === 'cardio';

  const resetForm = () => {
    setName('');
    setGroupKey('');
    setExerciseId('');
    setReps('');
    setWeight('');
    setDurationMinutes('');
    setDistance('');
    setDate(getTodayString());
  };

  const handleSave = async () => {
    setMessage('');
    if (!date || !groupKey || !exerciseId) {
      setMessage('Select a date, group, and exercise.');
      return;
    }

    let workset: Partial<Workset>;
    const exerciseName = getExerciseName(exerciseId) ?? exerciseId;
    if (isCardio) {
      workset = {
        type: 'cardio',
        group: 'cardio',
        exerciseId,
        exercise: exerciseName,
        durationMinutes: durationMinutes ? Number(durationMinutes) : undefined,
        distance: distance ? Number(distance) : null,
      };
    } else {
      workset = {
        type: 'strength',
        group: groupKey,
        exerciseId,
        exercise: exerciseName,
        reps: reps ? Number(reps) : undefined,
        repsPerSet: reps ? Number(reps) : undefined,
        weight: weight ? Number(weight) : undefined,
      };
    }

    const normalized = normalizeWorkoutLog(
      {
        date,
        name,
        bodyWeight: undefined,
        worksets: [workset],
      },
    );

    if (!normalized.worksets.length) {
      setMessage('Workout log is incomplete.');
      return;
    }

    await addWorkoutLog(normalized);
    setMessage('Workout saved.');
    resetForm();
  };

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
      <ThemedText type="subtitle">New workout log</ThemedText>

      <TextInput
        style={styles.input}
        value={date}
        onChangeText={setDate}
        placeholder="YYYY-MM-DD"
        autoCapitalize="none"
      />
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Workout name (optional)"
      />

      <ThemedText type="defaultSemiBold">Muscle group</ThemedText>
      <View style={styles.chipRow}>
        {groupOptions.map((group) => (
          <Pressable
            key={group.key}
            onPress={() => {
              setGroupKey(group.key);
              setExerciseId('');
            }}
            style={[
              styles.chip,
              groupKey === group.key ? styles.chipActive : null,
            ]}>
            <ThemedText>{group.label}</ThemedText>
          </Pressable>
        ))}
      </View>

      <ThemedText type="defaultSemiBold">Exercise</ThemedText>
      <View style={styles.chipRow}>
        {exerciseOptions.map((ex) => (
          <Pressable
            key={ex.id}
            onPress={() => setExerciseId(ex.id)}
            style={[
              styles.chip,
              exerciseId === ex.id ? styles.chipActive : null,
            ]}>
            <ThemedText>{ex.name}</ThemedText>
          </Pressable>
        ))}
      </View>

      {isCardio ? (
        <>
          <TextInput
            style={styles.input}
            value={durationMinutes}
            onChangeText={setDurationMinutes}
            placeholder="Minutes"
            keyboardType="numeric"
          />
          <TextInput
            style={styles.input}
            value={distance}
            onChangeText={setDistance}
            placeholder="Distance (optional)"
            keyboardType="numeric"
          />
        </>
      ) : (
        <>
          <TextInput
            style={styles.input}
            value={reps}
            onChangeText={setReps}
            placeholder="Reps"
            keyboardType="numeric"
          />
          <TextInput
            style={styles.input}
            value={weight}
            onChangeText={setWeight}
            placeholder="Weight"
            keyboardType="numeric"
          />
        </>
      )}

      <Pressable onPress={handleSave} style={styles.primaryButton}>
        <ThemedText style={styles.primaryButtonText}>Save workout</ThemedText>
      </Pressable>
      {message ? <ThemedText>{message}</ThemedText> : null}

      <View style={styles.section}>
        <ThemedText type="subtitle">Recent workouts</ThemedText>
        {logs.length === 0 ? (
          <ThemedText>No workouts yet.</ThemedText>
        ) : (
          logs.map((log) => (
            <View key={`${log.date}-${log.name}`} style={styles.card}>
              <ThemedText type="defaultSemiBold">{log.date}</ThemedText>
              <ThemedText>{log.name || 'Workout'}</ThemedText>
              <ThemedText>{log.worksets.length} sets</ThemedText>
            </View>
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
  input: {
    borderWidth: 1,
    borderColor: '#c7c7c7',
    borderRadius: 10,
    padding: 10,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: '#c7c7c7',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: {
    borderColor: '#0a7ea4',
    backgroundColor: 'rgba(10, 126, 164, 0.15)',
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
  section: {
    marginTop: 12,
    gap: 8,
  },
  card: {
    borderWidth: 1,
    borderColor: '#e3e3e3',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
});

function labelFromGroupKey(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

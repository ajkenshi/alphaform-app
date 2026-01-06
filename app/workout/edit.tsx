import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import type { Workset } from '@/core/models';
import { normalizeWorkoutLog, normalizeWorkset } from '@/core/validation';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';

export default function EditWorkoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string }>();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const updateWorkoutLog = useAppStore((state) => state.updateWorkoutLog);
  const settings = useAppStore((state) => state.data.settings);
  const user = useCurrentUser();

  const originalDate = typeof params.date === 'string' ? params.date : '';

  const currentLog = useMemo(() => {
    if (!user || !originalDate) return null;
    return user.logs.find((entry) => entry.date === originalDate) || null;
  }, [user, originalDate]);

  const [date, setDate] = useState(originalDate);
  const [name, setName] = useState('');
  const [bodyWeight, setBodyWeight] = useState('');
  const [type, setType] = useState<'strength' | 'cardio'>('strength');
  const [groupKey, setGroupKey] = useState('');
  const [exerciseId, setExerciseId] = useState('');
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [distance, setDistance] = useState('');
  const [worksets, setWorksets] = useState<Workset[]>([]);
  const [message, setMessage] = useState('');
  const weightUnit = settings.units === 'metric' ? 'kg' : 'lbs';
  const distanceUnit = settings.units === 'metric' ? 'km' : 'mi';

  useEffect(() => {
    if (!currentLog) return;
    setDate(currentLog.date);
    setName(currentLog.name || '');
    setBodyWeight(
      typeof currentLog.bodyWeight === 'number' ? String(currentLog.bodyWeight) : '',
    );
    setWorksets(currentLog.worksets || []);
  }, [currentLog]);

  const handleAddWorkset = () => {
    setMessage('');
    if (!groupKey || !exerciseId) {
      setMessage('Select a group and exercise.');
      return;
    }
    const workset: Partial<Workset> =
      type === 'cardio'
        ? {
            type: 'cardio',
            group: 'cardio',
            exerciseId,
            exercise: exerciseId,
            durationMinutes: durationMinutes ? Number(durationMinutes) : undefined,
            distance: distance ? Number(distance) : null,
          }
        : {
            type: 'strength',
            group: groupKey,
            exerciseId,
            exercise: exerciseId,
            reps: reps ? Number(reps) : undefined,
            repsPerSet: reps ? Number(reps) : undefined,
            weight: weight ? Number(weight) : undefined,
          };
    const normalized = normalizeWorkset(workset);
    setWorksets((prev) => [...prev, normalized]);
    setReps('');
    setWeight('');
    setDurationMinutes('');
    setDistance('');
  };

  const handleRemoveWorkset = (index: number) => {
    setWorksets((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = async () => {
    setMessage('');
    if (!currentLog) return;
    const normalized = normalizeWorkoutLog({
      date,
      name,
      bodyWeight: bodyWeight ? Number(bodyWeight) : null,
      worksets,
    });
    if (!normalized.worksets.length) {
      setMessage('Add at least one workset.');
      return;
    }
    await updateWorkoutLog(originalDate, normalized);
    router.replace({ pathname: '/workout/[date]', params: { date: normalized.date } });
  };

  if (!hydrated || loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading workout...</ThemedText>
      </ThemedView>
    );
  }

  if (!currentLog) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Workout not found.</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Edit Workout</ThemedText>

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
        placeholder="Workout name"
      />
      <TextInput
        style={styles.input}
        value={bodyWeight}
        onChangeText={setBodyWeight}
        placeholder="Body weight"
        keyboardType="numeric"
      />

      <ThemedText type="defaultSemiBold">Add workset</ThemedText>
      <View style={styles.chipRow}>
        {['strength', 'cardio'].map((value) => (
          <Pressable
            key={value}
            onPress={() => setType(value as 'strength' | 'cardio')}
            style={[styles.chip, type === value ? styles.chipActive : null]}>
            <ThemedText>{value}</ThemedText>
          </Pressable>
        ))}
      </View>
      <TextInput
        style={styles.input}
        value={groupKey}
        onChangeText={setGroupKey}
        placeholder="Group"
      />
      <TextInput
        style={styles.input}
        value={exerciseId}
        onChangeText={setExerciseId}
        placeholder="Exercise ID"
      />
      {type === 'cardio' ? (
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
            placeholder={`Distance (${distanceUnit})`}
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
            placeholder={`Weight (${weightUnit})`}
            keyboardType="numeric"
          />
        </>
      )}
      <Pressable style={styles.secondaryButton} onPress={handleAddWorkset}>
        <ThemedText style={styles.secondaryButtonText}>Add Workset</ThemedText>
      </Pressable>

      <View style={styles.section}>
        <ThemedText type="subtitle">Worksets</ThemedText>
        {worksets.length === 0 ? (
          <ThemedText>No worksets added.</ThemedText>
        ) : (
          worksets.map((workset, index) => (
            <View key={`${workset.exerciseId}-${index}`} style={styles.card}>
              <ThemedText type="defaultSemiBold">{workset.exercise}</ThemedText>
              <ThemedText>
                {workset.type === 'cardio'
                  ? `${workset.durationMinutes} min${workset.distance ? ` - ${workset.distance} distance` : ''}`
                  : `${workset.reps} reps - ${workset.weight} weight`}
              </ThemedText>
              <Pressable onPress={() => handleRemoveWorkset(index)}>
                <ThemedText style={styles.dangerText}>Remove</ThemedText>
              </Pressable>
            </View>
          ))
        )}
      </View>

      {message ? <ThemedText>{message}</ThemedText> : null}
      <Pressable style={styles.primaryButton} onPress={handleSave}>
        <ThemedText style={styles.primaryButtonText}>Save Changes</ThemedText>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm + 2,
    color: theme.colors.text,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
  },
  chipActive: {
    borderColor: theme.colors.accentBlue,
    backgroundColor: theme.colors.accentBlueSoft,
  },
  primaryButton: {
    backgroundColor: theme.colors.accentBlue,
    paddingVertical: theme.spacing.md,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: theme.colors.textOnAccent,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.sm + 2,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: theme.colors.accentBlue,
  },
  section: {
    marginTop: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  card: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  dangerText: {
    color: theme.colors.danger,
  },
});

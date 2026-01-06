import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { getExerciseName } from '@/core/exerciseLibrary';
import type { WorkoutTemplate, Workset } from '@/core/models';
import { normalizeWorkoutLog, normalizeWorkset } from '@/core/validation';
import { todayISO } from '@/core/date';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { generateId } from '@/core/ids';

export default function NewWorkoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    exerciseId?: string;
    exerciseName?: string;
    group?: string;
    templateId?: string;
  }>();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const addWorkoutLog = useAppStore((state) => state.addWorkoutLog);
  const updateCurrentUser = useAppStore((state) => state.updateCurrentUser);
  const settings = useAppStore((state) => state.data.settings);
  const { user } = useCurrentUser();

  const [date, setDate] = useState(todayISO);
  const [name, setName] = useState('');
  const [type, setType] = useState<'strength' | 'cardio'>('strength');
  const [groupKey, setGroupKey] = useState('');
  const [exerciseId, setExerciseId] = useState('');
  const [sets, setSets] = useState('1');
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [distance, setDistance] = useState('');
  const [message, setMessage] = useState('');
  const [worksets, setWorksets] = useState<Workset[]>([]);
  const [templateName, setTemplateName] = useState('');
  const weightUnit = settings.units === 'metric' ? 'kg' : 'lbs';
  const distanceUnit = settings.units === 'metric' ? 'km' : 'mi';

  useEffect(() => {
    if (!params) return;
    const nextGroup = params.group ? String(params.group) : '';
    const nextExerciseId = params.exerciseId ? String(params.exerciseId) : '';
    if (nextGroup) setGroupKey(nextGroup);
    if (nextExerciseId) setExerciseId(nextExerciseId);
  }, [params.group, params.exerciseId]);

  useEffect(() => {
    if (!user || !params?.templateId) return;
    const templateId = String(params.templateId);
    const template = (user.workoutTemplates || []).find((item) => item.id === templateId);
    if (!template) return;
    setWorksets(template.worksets || []);
    setName(template.name || '');
  }, [user, params.templateId]);

  const selectedExerciseName = useMemo(() => {
    if (!exerciseId) return '';
    return getExerciseName(exerciseId) ?? exerciseId;
  }, [exerciseId]);

  const handleAddWorkset = () => {
    setMessage('');
    if (!groupKey || !exerciseId) {
      setMessage('Select a group and exercise.');
      return;
    }
    const exerciseName = getExerciseName(exerciseId) ?? exerciseId;

    let workset: Partial<Workset>;
    if (type === 'cardio') {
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
        sets: sets ? Number(sets) : 1,
        reps: reps ? Number(reps) : undefined,
        repsPerSet: reps ? Number(reps) : undefined,
        weight: weight ? Number(weight) : undefined,
      };
    }

    const normalizedWorkset = normalizeWorkset(workset);
    setWorksets((prev) => [...prev, normalizedWorkset]);
    setReps('');
    setWeight('');
    setDurationMinutes('');
    setDistance('');
  };

  const handleSave = async () => {
    setMessage('');
    if (!user) {
      setMessage('Create a user first.');
      return;
    }
    if (!worksets.length) {
      setMessage('Add at least one workset.');
      return;
    }
    const normalized = normalizeWorkoutLog({
      date,
      name,
      worksets,
    });
    if (!normalized.worksets.length) {
      setMessage('Workout is incomplete.');
      return;
    }
    await addWorkoutLog(normalized);
    router.replace({ pathname: '/(tabs)/workouts' });
  };

  const handleSaveTemplate = async () => {
    setMessage('');
    if (!user) {
      setMessage('Create a user first.');
      return;
    }
    if (!templateName.trim()) {
      setMessage('Enter a template name.');
      return;
    }
    if (!worksets.length) {
      setMessage('Add at least one workset.');
      return;
    }
    const template: WorkoutTemplate = {
      id: generateId('template'),
      name: templateName.trim(),
      worksets: worksets.map((ws) => ({ ...ws })),
      createdAt: new Date().toISOString(),
    };
    const existing = user.workoutTemplates || [];
    await updateCurrentUser({ workoutTemplates: [...existing, template] });
    setTemplateName('');
    setMessage('Template saved.');
  };

  if (!hydrated || loading) {
    return (
      <View style={styles.container}>
        <ThemedText type="subtitle">Loading...</ThemedText>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">New Workout</ThemedText>
      <ThemedText type="subtitle">{user ? user.name : 'No user selected'}</ThemedText>

      <Pressable style={styles.secondaryButton} onPress={() => router.push('/workout/templates' as const)}>
        <ThemedText style={styles.secondaryButtonText}>Use Template</ThemedText>
      </Pressable>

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

      <ThemedText type="defaultSemiBold">Type</ThemedText>
      <View style={styles.chipRow}>
        {['strength', 'cardio'].map((value) => (
          <Pressable
            key={value}
            onPress={() => {
              setType(value as 'strength' | 'cardio');
              setGroupKey(value === 'cardio' ? 'cardio' : '');
              setExerciseId('');
            }}
            style={[styles.chip, type === value ? styles.chipActive : null]}>
            <ThemedText>{value}</ThemedText>
          </Pressable>
        ))}
      </View>

      <ThemedText type="defaultSemiBold">Exercise</ThemedText>
      <View style={styles.selectionCard}>
        <ThemedText>{groupKey ? `Group: ${labelFromGroupKey(groupKey)}` : 'Group: None'}</ThemedText>
        <ThemedText>{selectedExerciseName ? `Exercise: ${selectedExerciseName}` : 'Exercise: None'}</ThemedText>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.push({ pathname: '/workout/pick-exercise', params: { type } })}>
          <ThemedText style={styles.secondaryButtonText}>Pick Exercise</ThemedText>
        </Pressable>
      </View>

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
            placeholder={`Distance (${distanceUnit}, optional)`}
            keyboardType="numeric"
          />
        </>
      ) : (
        <>
          <TextInput
            style={styles.input}
            value={sets}
            onChangeText={setSets}
            placeholder="Sets"
            keyboardType="numeric"
          />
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
      {message ? <ThemedText>{message}</ThemedText> : null}

      <View style={styles.section}>
        <ThemedText type="subtitle">Worksets</ThemedText>
        {worksets.length === 0 ? (
          <ThemedText>No worksets added.</ThemedText>
        ) : (
          worksets.map((workset, index) => (
            <View key={`${workset.exerciseId}-${index}`} style={styles.card}>
              <ThemedText type="defaultSemiBold">{workset.exercise}</ThemedText>
              {workset.type === 'cardio' ? (
                <ThemedText>
                  {workset.durationMinutes} min
                  {workset.distance ? ` - ${workset.distance} distance` : ''}
                </ThemedText>
              ) : (
                <ThemedText>
                  {workset.reps} reps - {workset.weight} weight
                </ThemedText>
              )}
            </View>
          ))
        )}
      </View>

      <Pressable style={styles.primaryButton} onPress={handleSave}>
        <ThemedText style={styles.primaryButtonText}>Save Workout</ThemedText>
      </Pressable>

      <View style={styles.section}>
        <ThemedText type="subtitle">Save as template</ThemedText>
        <TextInput
          style={styles.input}
          value={templateName}
          onChangeText={setTemplateName}
          placeholder="Template name"
        />
        <Pressable style={styles.secondaryButton} onPress={handleSaveTemplate}>
          <ThemedText style={styles.secondaryButtonText}>Save Template</ThemedText>
        </Pressable>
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
  selectionCard: {
    borderWidth: 1,
    borderColor: '#e3e3e3',
    borderRadius: 12,
    padding: 12,
    gap: 8,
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
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#0a7ea4',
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

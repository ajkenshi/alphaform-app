import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import type { Workset } from '@/core/models';
import { EXERCISE_LIBRARY } from '@/core/exerciseLibrary';
import { normalizeWorkoutLog, normalizeWorkset } from '@/core/validation';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { PickerSheet } from '@/ui/PickerSheet';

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
  const [sets, setSets] = useState('1');
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('');
  const [distance, setDistance] = useState('');
  const [worksets, setWorksets] = useState<Workset[]>([]);
  const [message, setMessage] = useState('');
  const weightUnit = settings.units === 'metric' ? 'kg' : 'lbs';
  const distanceUnit = settings.units === 'metric' ? 'km' : 'mi';
  const groupKeys = useMemo(() => Object.keys(EXERCISE_LIBRARY).sort((a, b) => a.localeCompare(b)), []);
  const [pickerState, setPickerState] = useState<PickerState | null>(null);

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
            sets: sets ? Number(sets) : 1,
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
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Loading workout...</ThemedText>
      </Screen>
    );
  }

  if (!currentLog) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Workout not found.</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      scroll
    >
      <View style={styles.topRow}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <ThemedText style={styles.backButtonText}>? Back</ThemedText>
        </Pressable>
      </View>

      <GlassCard variant="elevated">
        <View style={styles.headerRow}>
          <View>
            <ThemedText type="title">Edit Workout</ThemedText>
            <ThemedText style={styles.mutedText}>{user ? user.name : 'No user selected'}</ThemedText>
          </View>
          <Pill variant="neutral" style={styles.sessionBadge}>
            <ThemedText style={styles.badgeText}>Editing session</ThemedText>
          </Pill>
        </View>

        <ThemedText style={styles.label}>Date</ThemedText>
        <TextInput
          style={styles.input}
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={theme.colors.mutedText}
          autoCapitalize="none"
        />
        <ThemedText style={styles.label}>Workout name (optional)</ThemedText>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Workout name"
          placeholderTextColor={theme.colors.mutedText}
        />
        <ThemedText style={styles.label}>Body weight</ThemedText>
        <TextInput
          style={styles.input}
          value={bodyWeight}
          onChangeText={setBodyWeight}
          placeholder="Body weight"
          placeholderTextColor={theme.colors.mutedText}
          keyboardType="numeric"
        />

        <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>Sets of the day</ThemedText>
        <ThemedText style={styles.label}>Type</ThemedText>
        <View style={styles.chipRow}>
          {['strength', 'cardio'].map((value) => (
            <Pressable
              key={value}
              onPress={() => {
                setType(value as 'strength' | 'cardio');
                if (value === 'cardio') {
                  setGroupKey('cardio');
                }
              }}
            >
              <Pill variant={type === value ? 'active' : 'outline'} style={styles.chip}>
                <ThemedText style={styles.chipText}>{value}</ThemedText>
              </Pill>
            </Pressable>
          ))}
        </View>
        <ThemedText style={styles.label}>Exercise</ThemedText>
        <View style={styles.pickerRow}>
          <Pressable
            style={styles.pickerField}
            onPress={() =>
              setPickerState({
                kind: 'group',
                title: 'Muscle Group',
                items: groupKeys.map((group) => ({
                  label: labelFromGroupKey(group),
                  value: group,
                })),
                selectedValue: groupKey,
                searchable: true,
              })
            }
          >
            <ThemedText style={styles.pickerText}>
              {groupKey ? labelFromGroupKey(groupKey) : 'Muscle Group'}
            </ThemedText>
          </Pressable>
          <Pressable
            style={[styles.pickerField, !groupKey ? styles.pickerFieldDisabled : null]}
            onPress={() => {
              if (!groupKey) return;
              setPickerState({
                kind: 'exercise',
                title: 'Exercise',
                items: (EXERCISE_LIBRARY[groupKey] || []).map((exercise) => ({
                  label: exercise.name,
                  value: exercise.id,
                })),
                selectedValue: exerciseId,
                searchable: true,
              });
            }}
          >
            <ThemedText style={styles.pickerText}>
              {exerciseId ? exerciseId : 'Exercise'}
            </ThemedText>
          </Pressable>
        </View>
        {type === 'cardio' ? (
          <>
            <ThemedText style={styles.label}>Duration</ThemedText>
            <TextInput
              style={styles.input}
              value={durationMinutes}
              onChangeText={setDurationMinutes}
              placeholder="Minutes"
              placeholderTextColor={theme.colors.mutedText}
              keyboardType="numeric"
            />
            <ThemedText style={styles.label}>Distance</ThemedText>
            <TextInput
              style={styles.input}
              value={distance}
              onChangeText={setDistance}
              placeholder={`Distance (${distanceUnit})`}
              placeholderTextColor={theme.colors.mutedText}
              keyboardType="numeric"
            />
          </>
        ) : (
          <>
            <ThemedText style={styles.label}>Sets</ThemedText>
            <TextInput
              style={styles.input}
              value={sets}
              onChangeText={setSets}
              placeholder="Sets"
              placeholderTextColor={theme.colors.mutedText}
              keyboardType="numeric"
            />
            <ThemedText style={styles.label}>Reps</ThemedText>
            <TextInput
              style={styles.input}
              value={reps}
              onChangeText={setReps}
              placeholder="Reps"
              placeholderTextColor={theme.colors.mutedText}
              keyboardType="numeric"
            />
            <ThemedText style={styles.label}>Weight</ThemedText>
            <TextInput
              style={styles.input}
              value={weight}
              onChangeText={setWeight}
              placeholder={`Weight (${weightUnit})`}
              placeholderTextColor={theme.colors.mutedText}
              keyboardType="numeric"
            />
          </>
        )}
        <Pressable style={styles.addWorksetButton} onPress={handleAddWorkset}>
          <ThemedText style={styles.addWorksetText}>+ Add set</ThemedText>
        </Pressable>
        {message ? <ThemedText style={styles.messageText}>{message}</ThemedText> : null}
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Worksets</ThemedText>
        {worksets.length === 0 ? (
          <ThemedText style={styles.mutedText}>No worksets added.</ThemedText>
        ) : (
          worksets.map((workset, index) => (
            <View key={`${workset.exerciseId}-${index}`} style={styles.worksetRow}>
              <ThemedText type="defaultSemiBold">{workset.exercise}</ThemedText>
              <ThemedText style={styles.mutedText}>
                {workset.type === 'cardio'
                  ? `${workset.durationMinutes} min${workset.distance ? ` - ${workset.distance} ${distanceUnit}` : ''}`
                  : `${workset.reps} reps - ${workset.weight} ${weightUnit}`}
              </ThemedText>
              <Pressable onPress={() => handleRemoveWorkset(index)}>
                <ThemedText style={styles.dangerText}>Remove</ThemedText>
              </Pressable>
            </View>
          ))
        )}
      </GlassCard>

      <PrimaryButton title="Save Changes" onPress={handleSave} />

      <PickerSheet
        visible={Boolean(pickerState)}
        title={pickerState?.title ?? ''}
        items={pickerState?.items ?? []}
        selectedValue={pickerState?.selectedValue}
        searchable={pickerState?.searchable}
        onClose={() => setPickerState(null)}
        onSelect={(value) => {
          if (!pickerState) return;
          if (pickerState.kind === 'group') {
            setGroupKey(value);
            setExerciseId('');
            setType(value === 'cardio' ? 'cardio' : 'strength');
          } else {
            setExerciseId(value);
          }
          setPickerState(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    alignItems: 'flex-end',
    marginBottom: theme.spacing.sm,
  },
  backButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
  backButtonText: {
    color: theme.colors.mutedText,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  sessionBadge: {
    backgroundColor: 'rgba(20, 27, 60, 0.9)',
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm + 2,
    backgroundColor: 'rgba(10, 14, 35, 0.7)',
    color: theme.colors.text,
  },
  label: {
    color: theme.colors.mutedText,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  sectionTitle: {
    marginTop: theme.spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  chip: {
    paddingHorizontal: theme.spacing.sm,
  },
  chipText: {
    textTransform: 'capitalize',
  },
  pickerRow: {
    gap: theme.spacing.sm,
  },
  pickerField: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    backgroundColor: 'rgba(10, 14, 35, 0.7)',
    overflow: 'hidden',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    justifyContent: 'center',
  },
  pickerFieldDisabled: {
    opacity: 0.55,
  },
  pickerText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  addWorksetButton: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(90, 111, 180, 0.65)',
    borderRadius: 999,
    paddingVertical: theme.spacing.sm + 2,
    alignItems: 'center',
    backgroundColor: 'rgba(11, 20, 40, 0.55)',
  },
  addWorksetText: {
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
    fontSize: 12,
  },
  worksetRow: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
  mutedText: {
    color: theme.colors.mutedText,
  },
  messageText: {
    color: theme.colors.accentTeal,
  },
  dangerText: {
    color: theme.colors.danger,
  },
});

function labelFromGroupKey(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

type PickerState = {
  kind: 'group' | 'exercise';
  title: string;
  items: Array<{ label: string; value: string }>;
  selectedValue?: string;
  searchable?: boolean;
};

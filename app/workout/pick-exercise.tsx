import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { EXERCISE_LIBRARY } from '@/core/exerciseLibrary';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { theme } from '@/ui/theme';

export default function PickExerciseScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ type?: string }>();
  const type = params.type === 'cardio' ? 'cardio' : 'strength';

  const [groupKey, setGroupKey] = useState('');
  const [search, setSearch] = useState('');

  const groups = useMemo(() => {
    const keys = Object.keys(EXERCISE_LIBRARY);
    const filtered = type === 'cardio'
      ? keys.filter((key) => key === 'cardio')
      : keys.filter((key) => key !== 'cardio');
    return filtered.sort((a, b) => a.localeCompare(b));
  }, [type]);

  useEffect(() => {
    if (type === 'cardio' && groups.length) {
      setGroupKey('cardio');
    }
  }, [type, groups]);

  const exercises = useMemo(() => {
    if (!groupKey || !EXERCISE_LIBRARY[groupKey]) return [];
    const raw = EXERCISE_LIBRARY[groupKey];
    const needle = search.trim().toLowerCase();
    return raw.filter((exercise) => exercise.name.toLowerCase().includes(needle));
  }, [groupKey, search]);

  const handleSelect = (exerciseId: string) => {
    router.replace({
      pathname: '/workout/new',
      params: { group: groupKey, exerciseId },
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Pick Exercise</ThemedText>
      <ThemedText type="subtitle">Choose a group</ThemedText>
      <View style={styles.chipRow}>
        {groups.map((key) => (
          <Pressable
            key={key}
            onPress={() => setGroupKey(key)}
            style={[styles.chip, groupKey === key ? styles.chipActive : null]}>
            <ThemedText>{labelFromGroupKey(key)}</ThemedText>
          </Pressable>
        ))}
      </View>

      <TextInput
        style={styles.input}
        value={search}
        onChangeText={setSearch}
        placeholder="Search exercises"
      />

      {!groupKey ? (
        <ThemedView style={styles.emptyCard}>
          <ThemedText>Select a group to see exercises.</ThemedText>
        </ThemedView>
      ) : exercises.length === 0 ? (
        <ThemedView style={styles.emptyCard}>
          <ThemedText>No matches.</ThemedText>
        </ThemedView>
      ) : (
        exercises.map((exercise) => (
          <Pressable
            key={exercise.id}
            style={styles.exerciseRow}
            onPress={() => handleSelect(exercise.id)}>
            <ThemedText>{exercise.name}</ThemedText>
          </Pressable>
        ))
      )}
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
  exerciseRow: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
  },
  emptyCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
  },
});

function labelFromGroupKey(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

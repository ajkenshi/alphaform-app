import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { sanitizeText, toNumberSafe } from '@/core/validation';
import { useAppStore } from '@/state/useAppStore';
import { theme } from '@/ui/theme';

export default function OnboardingScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const createUser = useAppStore((state) => state.createUser);
  const userCount = useAppStore((state) => Object.keys(state.data.users || {}).length);

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [startWeight, setStartWeight] = useState('');
  const [goalWeight, setGoalWeight] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!hydrated || loading) return;
    if (userCount > 0) {
      router.replace({ pathname: '/(tabs)/workouts' });
    }
  }, [hydrated, loading, userCount, router]);

  const handleCreate = async () => {
    setMessage('');
    const cleanName = sanitizeText(name, 50);
    const parsedAge = toNumberSafe(age, { min: 5, max: 120, allowZero: false });
    const parsedFeet = toNumberSafe(heightFeet, { min: 2, max: 9, allowZero: false });
    const parsedInches = toNumberSafe(heightInches, { min: 0, max: 11, allowZero: true });
    const parsedStart = toNumberSafe(startWeight, { min: 1, max: 2000, allowZero: false });
    const parsedGoal = toNumberSafe(goalWeight, { min: 1, max: 2000, allowZero: false });

    if (!cleanName) {
      setMessage('Name is required.');
      return;
    }
    if (parsedAge === null) {
      setMessage('Enter a valid age.');
      return;
    }
    if (parsedFeet === null || parsedInches === null) {
      setMessage('Enter a valid height.');
      return;
    }
    if (parsedStart === null || parsedGoal === null) {
      setMessage('Enter valid start and goal weights.');
      return;
    }

    await createUser(cleanName, {
      age: parsedAge,
      heightFeet: parsedFeet,
      heightInches: parsedInches,
      startWeight: parsedStart,
      goalWeight: parsedGoal,
    });
    router.replace({ pathname: '/(tabs)/workouts' });
  };

  if (!hydrated || loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Welcome to AlphaForm</ThemedText>
      <ThemedText type="subtitle">Create your profile</ThemedText>

      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder="Name"
      />
      <TextInput
        style={styles.input}
        value={age}
        onChangeText={setAge}
        placeholder="Age"
        keyboardType="numeric"
      />
      <View style={styles.row}>
        <TextInput
          style={[styles.input, styles.halfInput]}
          value={heightFeet}
          onChangeText={setHeightFeet}
          placeholder="Height (ft)"
          keyboardType="numeric"
        />
        <TextInput
          style={[styles.input, styles.halfInput]}
          value={heightInches}
          onChangeText={setHeightInches}
          placeholder="Height (in)"
          keyboardType="numeric"
        />
      </View>
      <TextInput
        style={styles.input}
        value={startWeight}
        onChangeText={setStartWeight}
        placeholder="Start weight"
        keyboardType="numeric"
      />
      <TextInput
        style={styles.input}
        value={goalWeight}
        onChangeText={setGoalWeight}
        placeholder="Goal weight"
        keyboardType="numeric"
      />

      <Pressable style={styles.primaryButton} onPress={handleCreate}>
        <ThemedText style={styles.primaryButtonText}>Create Profile</ThemedText>
      </Pressable>
      {message ? <ThemedText>{message}</ThemedText> : null}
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
  row: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  halfInput: {
    flex: 1,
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
});

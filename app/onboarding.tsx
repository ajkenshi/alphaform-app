import { useEffect, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { sanitizeText, toNumberSafe } from '@/core/validation';
import { useAppStore } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { PrimaryButton } from '@/ui/PrimaryButton';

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
      <Screen currentUserName={null} scroll={false}>
        <ThemedText type="subtitle">Loading...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen currentUserName={null} scroll>
      <GlassCard variant="elevated">
        <ThemedText type="title">Welcome to AlphaForm</ThemedText>
        <ThemedText type="subtitle">Create your profile</ThemedText>

        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Name"
          placeholderTextColor={theme.colors.mutedText}
        />
        <TextInput
          style={styles.input}
          value={age}
          onChangeText={setAge}
          placeholder="Age"
          placeholderTextColor={theme.colors.mutedText}
          keyboardType="numeric"
        />
        <View style={styles.row}>
          <TextInput
            style={[styles.input, styles.halfInput]}
            value={heightFeet}
            onChangeText={setHeightFeet}
            placeholder="Height (ft)"
            placeholderTextColor={theme.colors.mutedText}
            keyboardType="numeric"
          />
          <TextInput
            style={[styles.input, styles.halfInput]}
            value={heightInches}
            onChangeText={setHeightInches}
            placeholder="Height (in)"
            placeholderTextColor={theme.colors.mutedText}
            keyboardType="numeric"
          />
        </View>
        <TextInput
          style={styles.input}
          value={startWeight}
          onChangeText={setStartWeight}
          placeholder="Start weight"
          placeholderTextColor={theme.colors.mutedText}
          keyboardType="numeric"
        />
        <TextInput
          style={styles.input}
          value={goalWeight}
          onChangeText={setGoalWeight}
          placeholder="Goal weight"
          placeholderTextColor={theme.colors.mutedText}
          keyboardType="numeric"
        />

        <PrimaryButton title="Create Profile" onPress={handleCreate} />
        {message ? <ThemedText style={styles.messageText}>{message}</ThemedText> : null}
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm + 2,
    backgroundColor: 'rgba(10, 14, 35, 0.7)',
    color: theme.colors.text,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  halfInput: {
    flex: 1,
  },
  messageText: {
    color: theme.colors.accentTeal,
  },
});

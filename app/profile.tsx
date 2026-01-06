import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { sanitizeText, toNumberSafe } from '@/core/validation';
import { useAppStore, useCurrentUser, useCurrentUserId } from '@/state/useAppStore';
import { theme } from '@/ui/theme';

export default function ProfileScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const updateCurrentUser = useAppStore((state) => state.updateCurrentUser);
  const deleteUser = useAppStore((state) => state.deleteUser);
  const user = useCurrentUser();
  const userId = useCurrentUserId();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [startWeight, setStartWeight] = useState('');
  const [goalWeight, setGoalWeight] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setAge(user.age !== null && user.age !== undefined ? String(user.age) : '');
    setHeightFeet(user.heightFeet !== null && user.heightFeet !== undefined ? String(user.heightFeet) : '');
    setHeightInches(
      user.heightInches !== null && user.heightInches !== undefined ? String(user.heightInches) : '',
    );
    setStartWeight(
      user.startWeight !== null && user.startWeight !== undefined ? String(user.startWeight) : '',
    );
    setGoalWeight(
      user.goalWeight !== null && user.goalWeight !== undefined ? String(user.goalWeight) : '',
    );
  }, [user]);

  const handleSave = async () => {
    setMessage('');
    if (!user) return;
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

    await updateCurrentUser({
      name: cleanName,
      age: parsedAge,
      heightFeet: parsedFeet,
      heightInches: parsedInches,
      startWeight: parsedStart,
      goalWeight: parsedGoal,
    });
    setMessage('Profile updated.');
  };

  const handleDelete = async () => {
    if (!userId) return;
    await deleteUser(userId);
    router.replace({ pathname: '/onboarding' });
  };

  if (!hydrated || loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading...</ThemedText>
      </ThemedView>
    );
  }

  if (!user) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">No user selected.</ThemedText>
        <Pressable style={styles.secondaryButton} onPress={() => router.replace({ pathname: '/onboarding' })}>
          <ThemedText style={styles.secondaryButtonText}>Go to onboarding</ThemedText>
        </Pressable>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Profile</ThemedText>
      <ThemedText type="subtitle">Edit your details</ThemedText>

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

      <Pressable style={styles.primaryButton} onPress={handleSave}>
        <ThemedText style={styles.primaryButtonText}>Save Profile</ThemedText>
      </Pressable>
      {message ? <ThemedText>{message}</ThemedText> : null}

      <View style={styles.section}>
        <ThemedText type="subtitle">Danger Zone</ThemedText>
        <Pressable style={styles.dangerButton} onPress={handleDelete}>
          <ThemedText style={styles.dangerText}>Delete User</ThemedText>
        </Pressable>
      </View>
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
  dangerButton: {
    borderWidth: 1,
    borderColor: theme.colors.danger,
    paddingVertical: theme.spacing.sm + 2,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
  },
  dangerText: {
    color: theme.colors.danger,
  },
});

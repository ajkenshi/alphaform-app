import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { sanitizeText, toNumberSafe } from '@/core/validation';
import { useAppStore, useCurrentUser, useCurrentUserId } from '@/state/useAppStore';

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
    padding: 16,
    gap: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: '#c7c7c7',
    borderRadius: 10,
    padding: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfInput: {
    flex: 1,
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
  dangerButton: {
    borderWidth: 1,
    borderColor: '#b00020',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  dangerText: {
    color: '#b00020',
  },
});

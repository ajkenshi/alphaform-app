import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { sanitizeText, toNumberSafe } from '@/core/validation';
import { useAppStore, useCurrentUser, useCurrentUserId } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { PickerSheet } from '@/ui/PickerSheet';

export default function ProfileScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const updateCurrentUser = useAppStore((state) => state.updateCurrentUser);
  const deleteUser = useAppStore((state) => state.deleteUser);
  const settings = useAppStore((state) => state.data.settings);
  const user = useCurrentUser();
  const userId = useCurrentUserId();

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [goalWeight, setGoalWeight] = useState('');
  const [message, setMessage] = useState('');
  const [gender, setGender] = useState('other');
  const [activePicker, setActivePicker] = useState<'gender' | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const weightUnit = settings.units === 'metric' ? 'kg' : 'lbs';

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setAge(user.age !== null && user.age !== undefined ? String(user.age) : '');
    setHeightFeet(user.heightFeet !== null && user.heightFeet !== undefined ? String(user.heightFeet) : '');
    setHeightInches(
      user.heightInches !== null && user.heightInches !== undefined ? String(user.heightInches) : '',
    );
    setGoalWeight(
      user.goalWeight !== null && user.goalWeight !== undefined ? String(user.goalWeight) : '',
    );
    setGender(user.gender ? user.gender.toString() : 'other');
  }, [user]);

  useEffect(() => {
    if (!message) return undefined;
    const timeout = setTimeout(() => setMessage(''), 2500);
    return () => clearTimeout(timeout);
  }, [message]);

  const handleSave = async () => {
    setMessage('');
    if (!user) return;
    const cleanName = sanitizeText(name, 50);
    const parsedAge = toNumberSafe(age, { min: 5, max: 120, allowZero: false });
    const parsedFeet = toNumberSafe(heightFeet, { min: 2, max: 9, allowZero: false });
    const parsedInches = toNumberSafe(heightInches, { min: 0, max: 11, allowZero: true });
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
    if (parsedGoal === null) {
      setMessage('Enter a valid goal weight.');
      return;
    }

    await updateCurrentUser({
      name: cleanName,
      age: parsedAge,
      heightFeet: parsedFeet,
      heightInches: parsedInches,
      goalWeight: parsedGoal,
      gender,
    });
    setMessage('Profile updated.');
    setIsEditing(false);
  };

  const handleDelete = async () => {
    if (!userId) return;
    await deleteUser(userId);
    router.replace({ pathname: '/onboarding' });
  };

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Loading...</ThemedText>
      </Screen>
    );
  }

  if (!user) {
    return (
      <Screen currentUserName={null} scroll={false}>
        <ThemedText type="subtitle">No user selected.</ThemedText>
        <Pressable style={styles.secondaryButton} onPress={() => router.replace({ pathname: '/onboarding' })}>
          <ThemedText style={styles.secondaryButtonText}>Go to onboarding</ThemedText>
        </Pressable>
      </Screen>
    );
  }

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push('/profile')}
      scroll
    >
      <GlassCard variant="elevated">
        <ThemedText type="title">Profile</ThemedText>
        <ThemedText type="subtitle">
          {isEditing ? 'Edit your details' : 'Your details'}
        </ThemedText>

        {isEditing ? (
          <>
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
            <View style={styles.row}>
              <Pressable
                style={[styles.input, styles.halfInput, styles.selectField]}
                onPress={() => setActivePicker('gender')}
              >
                <ThemedText style={styles.selectValue}>
                  {gender === 'male' ? 'Male' : gender === 'female' ? 'Female' : 'Other'}
                </ThemedText>
                <Ionicons name="chevron-down" size={16} color={theme.colors.mutedText} />
              </Pressable>
            </View>
            <TextInput
              style={styles.input}
              value={goalWeight}
              onChangeText={setGoalWeight}
              placeholder={`Goal weight (${weightUnit})`}
              placeholderTextColor={theme.colors.mutedText}
              keyboardType="numeric"
            />
            <PrimaryButton title="Save Profile" onPress={handleSave} />
          </>
        ) : (
          <View style={styles.detailList}>
            <View style={styles.detailRow}>
              <ThemedText style={styles.detailLabel}>Name</ThemedText>
              <ThemedText style={styles.detailValue}>{user.name || '-'}</ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText style={styles.detailLabel}>Age</ThemedText>
              <ThemedText style={styles.detailValue}>
                {user.age !== null && user.age !== undefined ? `${user.age} years` : '-'}
              </ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText style={styles.detailLabel}>Height</ThemedText>
              <ThemedText style={styles.detailValue}>
                {formatHeight(user, settings.measurementUnit)}
              </ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText style={styles.detailLabel}>Gender</ThemedText>
              <ThemedText style={styles.detailValue}>
                {gender === 'male' ? 'Male' : gender === 'female' ? 'Female' : 'Other'}
              </ThemedText>
            </View>
            <View style={styles.detailRow}>
              <ThemedText style={styles.detailLabel}>Goal weight</ThemedText>
              <ThemedText style={styles.detailValue}>
                {goalWeight ? `${goalWeight} ${weightUnit}` : '-'}
              </ThemedText>
            </View>
            <PrimaryButton title="Edit Profile" onPress={() => setIsEditing(true)} />
          </View>
        )}
        {message ? <ThemedText style={styles.messageText}>{message}</ThemedText> : null}
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Danger Zone</ThemedText>
        <Pressable
          style={[styles.iconButton, styles.iconButtonDanger]}
          onPress={handleDelete}
          accessibilityLabel="Delete user"
        >
          <Ionicons name="trash-outline" size={18} color={theme.colors.danger} />
        </Pressable>
      </GlassCard>

      {isEditing ? (
        <PickerSheet
          visible={activePicker === 'gender'}
          title="Gender"
          items={[
            { label: 'Male', value: 'male' },
            { label: 'Female', value: 'female' },
            { label: 'Other', value: 'other' },
          ]}
          selectedValue={gender}
          onSelect={(value) => setGender(value)}
          onClose={() => setActivePicker(null)}
        />
      ) : null}
    </Screen>
  );
}

function formatHeight(
  user: { heightFeet?: number | null; heightInches?: number | null } | null,
  measurementUnit: 'in' | 'cm' | string,
): string {
  if (!user) return '-';
  const feet = typeof user.heightFeet === 'number' ? user.heightFeet : null;
  const inches = typeof user.heightInches === 'number' ? user.heightInches : null;

  // If metric display is selected, convert stored imperial height to centimeters.
  if (measurementUnit === 'cm' && (feet !== null || inches !== null)) {
    const totalInches = (feet ?? 0) * 12 + (inches ?? 0);
    const cm = totalInches * 2.54;
    return `${cm.toFixed(1)} cm`;
  }

  // Default / imperial display.
  if (feet !== null && inches !== null) return `${feet}' ${inches}"`;
  if (inches !== null) return `${inches}"`;
  return '-';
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
  selectField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectValue: {
    color: theme.colors.text,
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
  messageText: {
    color: theme.colors.accentTeal,
  },
  detailList: {
    gap: theme.spacing.sm,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  detailLabel: {
    color: theme.colors.mutedText,
    fontSize: 12,
  },
  detailValue: {
    color: theme.colors.text,
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
  },
  iconButton: {
    borderWidth: 1,
    borderColor: 'rgba(124, 255, 196, 0.35)',
    borderRadius: 999,
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 14, 35, 0.65)',
    alignSelf: 'flex-start',
  },
  iconButtonDanger: {
    borderColor: 'rgba(255, 75, 106, 0.6)',
    backgroundColor: 'rgba(255, 75, 106, 0.12)',
  },
});

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { sanitizeText, toNumberSafe } from '@/core/validation';
import { useAppStore } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { Pill } from '@/ui/Pill';

type Units = 'imperial' | 'metric';
type GoalMode = 'lose' | 'gain';
type Gender = 'male' | 'female' | 'other';

type Step = 0 | 1 | 2;

export default function OnboardingScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const createUser = useAppStore((state) => state.createUser);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const userCount = useAppStore((state) => Object.keys(state.data.users || {}).length);

  const [step, setStep] = useState<Step>(0);
  const [message, setMessage] = useState('');

  const [displayName, setDisplayName] = useState('');
  const [gender, setGender] = useState<Gender>('male');
  const [age, setAge] = useState('');

  const [goalMode, setGoalMode] = useState<GoalMode>('lose');
  const [units, setUnits] = useState<Units>('imperial');
  const [heightFeet, setHeightFeet] = useState('');
  const [heightInches, setHeightInches] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [currentWeight, setCurrentWeight] = useState('');
  const [goalWeight, setGoalWeight] = useState('');
  const [goalFocus, setGoalFocus] = useState<'fat_loss' | 'muscle_gain'>('fat_loss');

  useEffect(() => {
    if (!hydrated || loading) return;
    if (userCount > 0) {
      router.replace({ pathname: '/(tabs)/dashboard' });
    }
  }, [hydrated, loading, userCount, router]);

  const weightLabel = units === 'metric' ? 'kg' : 'lbs';
  const heightLabel = units === 'metric' ? 'cm' : 'ft / in';

  const handleAuthContinue = () => {
    setMessage('');
    setStep(1);
  };

  const handleDisplayNameChange = (value: string) => {
    const cleaned = value.replace(/[^A-Za-z\s]/g, '');
    setDisplayName(cleaned);
  };

  const handleAgeChange = (value: string) => {
    const numeric = value.replace(/\D/g, '');
    setAge(numeric);
  };

  const handleNumericChange = (value: string) => value.replace(/[^\d.]/g, '');
  const handleIntegerChange = (value: string) => value.replace(/\D/g, '');

  const handleBasicsNext = () => {
    setMessage('');
    const cleanName = sanitizeText(displayName, 50);
    const parsedAge = toNumberSafe(age, { min: 5, max: 120, allowZero: false });
    if (!cleanName) {
      setMessage('Display name is required.');
      return;
    }
    if (parsedAge === null) {
      setMessage('Enter a valid age.');
      return;
    }
    setStep(2);
  };

  const handleCreate = async () => {
    setMessage('');
    const cleanName = sanitizeText(displayName, 50);
    const parsedAge = toNumberSafe(age, { min: 5, max: 120, allowZero: false });
    const parsedWeight = toNumberSafe(currentWeight, { min: 1, max: 2000, allowZero: false });
    const parsedGoalWeight = toNumberSafe(goalWeight, { min: 1, max: 2000, allowZero: false });

    if (!cleanName) {
      setMessage('Display name is required.');
      return;
    }
    if (parsedAge === null) {
      setMessage('Enter a valid age.');
      return;
    }
    if (parsedWeight === null) {
      setMessage('Enter a valid current weight.');
      return;
    }
    if (parsedGoalWeight === null) {
      setMessage('Enter a valid goal weight.');
      return;
    }

    let parsedFeet: number | null = null;
    let parsedInches: number | null = null;

    if (units === 'metric') {
      const parsedCm = toNumberSafe(heightCm, { min: 80, max: 250, allowZero: false });
      if (parsedCm === null) {
        setMessage('Enter a valid height in cm.');
        return;
      }
      const totalInches = parsedCm / 2.54;
      parsedFeet = Math.floor(totalInches / 12);
      parsedInches = Math.round(totalInches - parsedFeet * 12);
    } else {
      parsedFeet = toNumberSafe(heightFeet, { min: 2, max: 9, allowZero: false });
      parsedInches = toNumberSafe(heightInches, { min: 0, max: 11, allowZero: true });
      if (parsedFeet === null || parsedInches === null) {
        setMessage('Enter a valid height.');
        return;
      }
    }
    await updateSettings({
      units,
      measurementUnit: units === 'metric' ? 'cm' : 'in',
    });
    await createUser(cleanName, {
      age: parsedAge,
      gender,
      goalMode,
      goalType: goalFocus,
      units,
      heightFeet: parsedFeet,
      heightInches: parsedInches,
      startWeight: parsedWeight,
      goalWeight: parsedGoalWeight,
      bodyFat: undefined,
    });
    router.replace({ pathname: '/(tabs)/dashboard' });
  };

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={null} scroll={false} showMenu={false}>
        <ThemedText type="subtitle">Loading...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen currentUserName={null} scroll showMenu={false}>
      <GlassCard variant="elevated" style={styles.heroCard}>
        <View style={styles.heroHeader}>
          <View>
            <ThemedText style={styles.heroKicker}>WELCOME TO ALPHAFORM</ThemedText>
            <ThemedText type="title">Your journey starts here</ThemedText>
            <ThemedText style={styles.mutedText}>
              Local-first, offline-ready, built to help you stay consistent.
            </ThemedText>
          </View>
          <Pill variant="neutral" style={styles.heroPill}>
            <Ionicons name="shield-checkmark-outline" size={14} color={theme.colors.textOnAccent} />
            <ThemedText style={styles.heroPillText}>Data stays on device</ThemedText>
          </Pill>
        </View>
        <View style={styles.heroBullets}>
          <View style={styles.heroBullet}>
            <Ionicons name="flash-outline" size={16} color={theme.colors.accentTeal} />
            <ThemedText style={styles.mutedText}>Fast setup, no account required.</ThemedText>
          </View>
          <View style={styles.heroBullet}>
            <Ionicons name="barbell-outline" size={16} color={theme.colors.accentBlue} />
            <ThemedText style={styles.mutedText}>Track strength, habits, and progress.</ThemedText>
          </View>
          <View style={styles.heroBullet}>
            <Ionicons name="leaf-outline" size={16} color={theme.colors.accentTeal} />
            <ThemedText style={styles.mutedText}>Built by someone who trains daily.</ThemedText>
          </View>
        </View>
      </GlassCard>

      <GlassCard variant="elevated">
        <ThemedText type="title">Welcome to ALPHAFORM</ThemedText>
        <ThemedText type="subtitle">Let&apos;s set up your profile in a few steps.</ThemedText>
        <View style={styles.stepRow}>
          {['Access', 'Basics', 'Goals'].map((label, index) => (
            <Pill
              key={label}
              variant={step === index ? 'active' : 'neutral'}
              style={styles.stepPill}
            >
              <ThemedText style={step === index ? styles.stepTextActive : styles.stepText}>
                {label}
              </ThemedText>
            </Pill>
          ))}
        </View>

          {step === 0 ? (
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>Get started</ThemedText>
              <ThemedText style={styles.mutedText}>
                Local-first onboarding. No accounts needed - just set your basics to begin.
              </ThemedText>
              <PrimaryButton title="Get started" onPress={handleAuthContinue} />
            </View>
          ) : null}

        {step === 1 ? (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Basics</ThemedText>
            <ThemedText style={styles.label}>Display name</ThemedText>
            <TextInput
              style={styles.input}
              value={displayName}
              onChangeText={handleDisplayNameChange}
              placeholder="Display name"
              placeholderTextColor={theme.colors.mutedText}
            />
            <ThemedText style={styles.label}>Gender</ThemedText>
            <SegmentedControl
              value={gender}
              options={[
                { label: 'Male', value: 'male' },
                { label: 'Female', value: 'female' },
                { label: 'Other', value: 'other' },
              ]}
              onChange={setGender}
            />
            <ThemedText style={styles.label}>Age</ThemedText>
            <TextInput
              style={styles.input}
              value={age}
              onChangeText={handleAgeChange}
              placeholder="Age"
              placeholderTextColor={theme.colors.mutedText}
              keyboardType="numeric"
            />
            <ThemedText style={styles.label}>Unit</ThemedText>
            <SegmentedControl
              value={units}
              options={[
                { label: 'Imperial', value: 'imperial' },
                { label: 'Metric', value: 'metric' },
              ]}
              onChange={setUnits}
            />
            <View style={styles.buttonRow}>
              <Pressable style={styles.secondaryButton} onPress={() => setStep(0)}>
                <ThemedText style={styles.secondaryButtonText}>Back</ThemedText>
              </Pressable>
              <PrimaryButton title="Next" onPress={handleBasicsNext} style={styles.primaryButton} />
            </View>
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>Your goals</ThemedText>
            <ThemedText style={styles.label}>Direction</ThemedText>
            <SegmentedControl
              value={goalMode}
              options={[
                { label: 'Lose weight', value: 'lose' },
                { label: 'Gain weight', value: 'gain' },
              ]}
              onChange={setGoalMode}
            />
            <ThemedText style={styles.label}>Focus</ThemedText>
            <SegmentedControl
              value={goalFocus}
              options={[
                { label: 'Fat loss', value: 'fat_loss' },
                { label: 'Muscle gain', value: 'muscle_gain' },
              ]}
              onChange={(value) => setGoalFocus(value as 'fat_loss' | 'muscle_gain')}
            />
            <ThemedText style={styles.label}>Height</ThemedText>
            {units === 'metric' ? (
              <TextInput
                style={styles.input}
                value={heightCm}
                onChangeText={(value) => setHeightCm(handleIntegerChange(value))}
                placeholder={`Height (${heightLabel})`}
                placeholderTextColor={theme.colors.mutedText}
                keyboardType="numeric"
              />
            ) : (
              <View style={styles.row}>
                <TextInput
                  style={[styles.input, styles.halfInput]}
                  value={heightFeet}
                  onChangeText={(value) => setHeightFeet(handleIntegerChange(value))}
                  placeholder="Height (ft)"
                  placeholderTextColor={theme.colors.mutedText}
                  keyboardType="numeric"
                />
                <TextInput
                  style={[styles.input, styles.halfInput]}
                  value={heightInches}
                  onChangeText={(value) => setHeightInches(handleIntegerChange(value))}
                  placeholder="Height (in)"
                  placeholderTextColor={theme.colors.mutedText}
                  keyboardType="numeric"
                />
              </View>
            )}
            <ThemedText style={styles.label}>Current weight</ThemedText>
            <TextInput
              style={styles.input}
              value={currentWeight}
              onChangeText={(value) => setCurrentWeight(handleNumericChange(value))}
              placeholder={`Current weight (${weightLabel})`}
              placeholderTextColor={theme.colors.mutedText}
              keyboardType="numeric"
            />
            <ThemedText style={styles.label}>Goal weight</ThemedText>
            <TextInput
              style={styles.input}
              value={goalWeight}
              onChangeText={(value) => setGoalWeight(handleNumericChange(value))}
              placeholder={`Goal weight (${weightLabel})`}
              placeholderTextColor={theme.colors.mutedText}
              keyboardType="numeric"
            />
            <View style={styles.buttonRow}>
              <Pressable style={styles.secondaryButton} onPress={() => setStep(1)}>
                <ThemedText style={styles.secondaryButtonText}>Back</ThemedText>
              </Pressable>
            <PrimaryButton
              title="Next"
              onPress={handleCreate}
              style={styles.primaryButton}
            />
            </View>
          </View>
        ) : null}

        {message ? <ThemedText style={styles.messageText}>{message}</ThemedText> : null}
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stepRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    marginTop: theme.spacing.sm,
  },
  stepPill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  stepText: {
    fontSize: 12,
    color: theme.colors.mutedText,
  },
  stepTextActive: {
    fontSize: 12,
    color: theme.colors.textOnAccent,
    fontFamily: 'Outfit-Medium',
  },
  heroCard: {
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  heroKicker: {
    color: theme.colors.accentTeal,
    fontSize: 12,
    letterSpacing: 1,
    fontFamily: 'Outfit-Medium',
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    backgroundColor: 'rgba(20,27,60,0.8)',
    borderColor: 'rgba(124,255,196,0.4)',
  },
  heroPillText: {
    color: theme.colors.textOnAccent,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  heroBullets: {
    gap: theme.spacing.xs,
  },
  heroBullet: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  section: {
    gap: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  sectionTitle: {
    fontSize: 14,
    fontFamily: 'Outfit-SemiBold',
    color: theme.colors.text,
  },
  mutedText: {
    color: theme.colors.mutedText,
    fontSize: 13,
  },
  label: {
    color: theme.colors.mutedText,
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
  row: {
    flexDirection: 'row',
    gap: theme.spacing.md,
  },
  halfInput: {
    flex: 1,
  },
  messageText: {
    color: theme.colors.accentTeal,
    marginTop: theme.spacing.sm,
  },
  authButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: 'rgba(12, 18, 40, 0.75)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
  },
  authText: {
    fontSize: 14,
    fontFamily: 'Outfit-Medium',
    color: theme.colors.text,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    justifyContent: 'space-between',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingVertical: theme.spacing.xs + 4,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: 'rgba(12, 18, 40, 0.7)',
    minWidth: 90,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
    color: theme.colors.text,
  },
  primaryButton: {
    minWidth: 110,
  },
});

import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import type { MeasurementLog } from '@/core/models';
import { normalizeMeasurementEntry, sanitizeText } from '@/core/validation';
import { sortByDateDesc, todayISO } from '@/core/date';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { PrimaryButton } from '@/ui/PrimaryButton';

export default function MeasurementNewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string }>();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const upsertMeasurement = useAppStore((state) => state.upsertMeasurement);
  const updateMeasurement = useAppStore((state) => state.updateMeasurement);
  const deleteMeasurement = useAppStore((state) => state.deleteMeasurement);
  const settings = useAppStore((state) => state.data.settings);
  const user = useCurrentUser();

  const measurementUnit = settings.measurementUnit === 'cm' ? 'cm' : 'in';
  const weightUnit = settings.units === 'metric' ? 'kg' : 'lbs';
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  const originalDate = typeof params.date === 'string' ? params.date : '';

  const [date, setDate] = useState(originalDate || todayISO());
  const [fields, setFields] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  const existingEntry = useMemo(() => {
    if (!user || !originalDate) return null;
    return user.measurementLogs.find((entry) => entry.date === originalDate) || null;
  }, [user, originalDate]);

  useEffect(() => {
    if (!existingEntry) return;
    setDate(existingEntry.date);
    const entries = sortByDateDesc([existingEntry]);
    const entry = entries[0];
    const nextFields: Record<string, string> = {};
    const keys = ['chest', 'arms', 'waist', 'hips', 'thighs', 'calves', 'neck'];
    keys.forEach((key) => {
      const val = entry[key as keyof MeasurementLog];
      if (typeof val === 'number') {
        nextFields[key] =
          measurementUnit === 'cm' ? String((val * 2.54).toFixed(precision)) : String(val);
      }
    });
    if (typeof entry.weight === 'number') {
      nextFields.weight =
        settings.units === 'metric'
          ? String((entry.weight * 0.45359237).toFixed(precision))
          : String(entry.weight);
    }
    setFields(nextFields);
  }, [existingEntry, measurementUnit, precision, settings.units]);

  const updateField = (key: string, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const toNumber = (value: string): number | null => {
    const num = parseFloat(value);
    return Number.isNaN(num) ? null : num;
  };

  const handleSave = async () => {
    setMessage('');
    if (!date) {
      setMessage('Enter a date.');
      return;
    }

    const entry: MeasurementLog = { date };
    const mutableEntry = entry as MeasurementLog & Record<string, number | undefined>;
    const keys = ['chest', 'arms', 'waist', 'hips', 'thighs', 'calves', 'neck', 'weight'];
    let hasValue = false;

    keys.forEach((key) => {
      const val = toNumber(fields[key] || '');
      if (val === null) return;
      if (key === 'weight') {
        entry.weight = settings.units === 'metric' ? val / 0.45359237 : val;
      } else if (settings.measurementUnit === 'cm') {
        mutableEntry[key] = val / 2.54;
      } else {
        mutableEntry[key] = val;
      }
      hasValue = true;
    });

    if (!hasValue) {
      setMessage('Add at least one measurement.');
      return;
    }

    const normalized = normalizeMeasurementEntry(entry);
    if (originalDate) {
      await updateMeasurement(originalDate, normalized);
    } else {
      await upsertMeasurement(normalized);
    }
    setMessage('Measurements saved.');
    router.replace('/measurements/history' as const);
  };

  const handleDelete = async () => {
    if (!originalDate) return;
    await deleteMeasurement(originalDate);
    router.replace('/measurements/history' as const);
  };

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Loading measurements...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      scroll
    >
      <GlassCard variant="elevated">
        <ThemedText type="title">{originalDate ? 'Edit Measurements' : 'New Measurements'}</ThemedText>
        <ThemedText type="subtitle">{user ? user.name : 'No user selected'}</ThemedText>

        <TextInput
          style={styles.input}
          value={date}
          editable={!originalDate}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={theme.colors.mutedText}
          autoCapitalize="none"
        />

        <View style={styles.grid}>
          {[
            { key: 'chest', label: `Chest (${measurementUnit})` },
            { key: 'arms', label: `Arms (${measurementUnit})` },
            { key: 'waist', label: `Waist (${measurementUnit})` },
            { key: 'hips', label: `Hips (${measurementUnit})` },
            { key: 'thighs', label: `Thighs (${measurementUnit})` },
            { key: 'calves', label: `Calves (${measurementUnit})` },
            { key: 'neck', label: `Neck (${measurementUnit})` },
            { key: 'weight', label: `Weight (${weightUnit})` },
          ].map((field) => (
            <View key={field.key} style={styles.field}>
              <ThemedText type="defaultSemiBold">{sanitizeText(field.label, 50)}</ThemedText>
              <TextInput
                style={styles.input}
                value={fields[field.key] || ''}
                onChangeText={(value) => updateField(field.key, value)}
                placeholder={field.label}
                placeholderTextColor={theme.colors.mutedText}
                keyboardType="numeric"
              />
            </View>
          ))}
        </View>

        <PrimaryButton title="Save Measurements" onPress={handleSave} />
        {message ? <ThemedText style={styles.messageText}>{message}</ThemedText> : null}
      </GlassCard>

      {originalDate ? (
        <GlassCard>
          <Pressable
            onPress={handleDelete}
            style={[styles.iconButton, styles.iconButtonDanger]}
            accessibilityLabel="Delete entry"
          >
            <Ionicons name="trash-outline" size={18} color={theme.colors.danger} />
          </Pressable>
        </GlassCard>
      ) : null}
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
  grid: {
    gap: theme.spacing.md,
  },
  field: {
    gap: theme.spacing.sm,
  },
  messageText: {
    color: theme.colors.accentTeal,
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

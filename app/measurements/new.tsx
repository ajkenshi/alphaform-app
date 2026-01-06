import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import type { MeasurementLog } from '@/core/models';
import { normalizeMeasurementEntry, sanitizeText } from '@/core/validation';
import { sortByDateDesc, todayISO } from '@/core/date';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';

export default function MeasurementNewScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ date?: string }>();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const upsertMeasurement = useAppStore((state) => state.upsertMeasurement);
  const updateMeasurement = useAppStore((state) => state.updateMeasurement);
  const deleteMeasurement = useAppStore((state) => state.deleteMeasurement);
  const settings = useAppStore((state) => state.data.settings);
  const { user } = useCurrentUser();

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
  }, [existingEntry, measurementUnit, settings.units]);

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
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading measurements...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">{originalDate ? 'Edit Measurements' : 'New Measurements'}</ThemedText>
      <ThemedText type="subtitle">{user ? user.name : 'No user selected'}</ThemedText>

      <TextInput
        style={styles.input}
        value={date}
        editable={!originalDate}
        onChangeText={setDate}
        placeholder="YYYY-MM-DD"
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
              keyboardType="numeric"
            />
          </View>
        ))}
      </View>

      <Pressable onPress={handleSave} style={styles.primaryButton}>
        <ThemedText style={styles.primaryButtonText}>Save Measurements</ThemedText>
      </Pressable>
      {message ? <ThemedText>{message}</ThemedText> : null}

      {originalDate ? (
        <Pressable onPress={handleDelete} style={styles.dangerButton}>
          <ThemedText style={styles.dangerText}>Delete Entry</ThemedText>
        </Pressable>
      ) : null}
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
  grid: {
    gap: 12,
  },
  field: {
    gap: 6,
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

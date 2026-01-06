import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import type { MeasurementEntry } from '@/core/types';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore } from '@/state/useAppStore';

function getTodayString(): string {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export default function MeasurementsScreen() {
  const initialized = useAppStore((state) => state.initialized);
  const ensureCurrentUser = useAppStore((state) => state.ensureCurrentUser);
  const upsertMeasurement = useAppStore((state) => state.upsertMeasurement);
  const deleteMeasurement = useAppStore((state) => state.deleteMeasurement);
  const currentUser = useAppStore((state) => state.getCurrentUser());
  const settings = useAppStore((state) => state.data.settings);

  const [date, setDate] = useState(getTodayString);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!initialized) return;
    void ensureCurrentUser();
  }, [initialized, ensureCurrentUser]);

  const measurementUnit = settings.measurementUnit === 'cm' ? 'cm' : 'in';
  const weightUnit = settings.units === 'metric' ? 'kg' : 'lbs';

  const entries = useMemo(() => {
    if (!currentUser?.measurementLogs) return [];
    return [...currentUser.measurementLogs].sort((a, b) => (a.date > b.date ? -1 : 1));
  }, [currentUser]);

  const updateField = (key: string, value: string) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const resetForm = () => {
    setDate(getTodayString());
    setFields({});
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

    const entry: MeasurementEntry = { date };
    const keys = ['chest', 'arms', 'waist', 'hips', 'thighs', 'calves', 'neck', 'weight'];
    let hasValue = false;

    keys.forEach((key) => {
      const val = toNumber(fields[key] || '');
      if (val === null) return;
      if (key === 'weight') {
        entry.weight = settings.units === 'metric' ? val / 0.45359237 : val;
      } else if (settings.measurementUnit === 'cm') {
        (entry as Record<string, number>)[key] = val / 2.54;
      } else {
        (entry as Record<string, number>)[key] = val;
      }
      hasValue = true;
    });

    if (!hasValue) {
      setMessage('Add at least one measurement.');
      return;
    }

    await upsertMeasurement(entry);
    setMessage('Measurements saved.');
    resetForm();
  };

  if (!initialized) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading measurements...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Measurements</ThemedText>
      <ThemedText type="subtitle">New entry</ThemedText>

      <TextInput
        style={styles.input}
        value={date}
        onChangeText={setDate}
        placeholder="YYYY-MM-DD"
        autoCapitalize="none"
      />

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
        <TextInput
          key={field.key}
          style={styles.input}
          value={fields[field.key] || ''}
          onChangeText={(value) => updateField(field.key, value)}
          placeholder={field.label}
          keyboardType="numeric"
        />
      ))}

      <Pressable onPress={handleSave} style={styles.primaryButton}>
        <ThemedText style={styles.primaryButtonText}>Save measurements</ThemedText>
      </Pressable>
      {message ? <ThemedText>{message}</ThemedText> : null}

      <View style={styles.section}>
        <ThemedText type="subtitle">Recent measurements</ThemedText>
        {entries.length === 0 ? (
          <ThemedText>No measurements yet.</ThemedText>
        ) : (
          entries.map((entry) => (
            <View key={entry.date} style={styles.card}>
              <ThemedText type="defaultSemiBold">{entry.date}</ThemedText>
              <ThemedText numberOfLines={2}>
                {formatMeasurementSummary(entry, settings.measurementUnit, settings.units)}
              </ThemedText>
              <Pressable onPress={() => deleteMeasurement(entry.date)} style={styles.linkButton}>
                <ThemedText style={styles.linkText}>Delete</ThemedText>
              </Pressable>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function formatMeasurementSummary(
  entry: MeasurementEntry,
  measurementUnit: 'in' | 'cm',
  units: 'imperial' | 'metric',
): string {
  const parts: string[] = [];
  const factor = measurementUnit === 'cm' ? 2.54 : 1;
  const keys: Array<keyof MeasurementEntry> = [
    'chest',
    'arms',
    'waist',
    'hips',
    'thighs',
    'calves',
    'neck',
  ];

  keys.forEach((key) => {
    const val = entry[key];
    if (typeof val !== 'number' || Number.isNaN(val)) return;
    parts.push(`${key}: ${(val * factor).toFixed(1)} ${measurementUnit}`);
  });

  if (typeof entry.weight === 'number') {
    const weight = units === 'metric' ? entry.weight * 0.45359237 : entry.weight;
    parts.push(`weight: ${weight.toFixed(1)} ${units === 'metric' ? 'kg' : 'lbs'}`);
  }

  return parts.length ? parts.join(' | ') : 'No values';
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
  primaryButton: {
    backgroundColor: '#0a7ea4',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
  },
  section: {
    marginTop: 12,
    gap: 8,
  },
  card: {
    borderWidth: 1,
    borderColor: '#e3e3e3',
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  linkButton: {
    alignSelf: 'flex-start',
  },
  linkText: {
    color: '#b00020',
  },
});

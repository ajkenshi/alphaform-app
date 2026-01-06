import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import type { MeasurementLog } from '@/core/models';
import { sortByDateDesc, todayISO } from '@/core/date';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';

type RangeKey = '7' | '30' | '90';

export default function MeasurementHistoryScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const settings = useAppStore((state) => state.data.settings);
  const user = useCurrentUser();
  const [range, setRange] = useState<RangeKey>('30');

  const entries = useMemo(() => {
    if (!user?.measurementLogs) return [];
    const sorted = sortByDateDesc(user.measurementLogs);
    const cutoff = getCutoffDate(range);
    return sorted.filter((entry) => entry.date >= cutoff);
  }, [user, range]);

  const trend = useMemo(() => {
    if (entries.length < 2) return null;
    const latest = entries[0];
    const previous = entries[1];
    const keys: Array<keyof MeasurementLog> = ['weight', 'waist', 'chest'];
    for (const key of keys) {
      const latestVal = latest[key];
      const prevVal = previous[key];
      if (typeof latestVal === 'number' && typeof prevVal === 'number') {
        return { key, latest: latestVal, previous: prevVal, delta: latestVal - prevVal };
      }
    }
    return null;
  }, [entries]);

  if (!hydrated || loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading history...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Measurement History</ThemedText>
      <ThemedText type="subtitle">{user ? user.name : 'No user selected'}</ThemedText>

      <View style={styles.chipRow}>
        {(['7', '30', '90'] as RangeKey[]).map((key) => (
          <Pressable
            key={key}
            onPress={() => setRange(key)}
            style={[styles.chip, range === key ? styles.chipActive : null]}>
            <ThemedText>Last {key} days</ThemedText>
          </Pressable>
        ))}
      </View>

      {trend ? (
        <View style={styles.card}>
          <ThemedText type="defaultSemiBold">Trend</ThemedText>
          <ThemedText>
            {formatKey(trend.key)}: {formatValue(trend.latest, trend.key, settings)} (
            {formatDelta(trend.delta, trend.key, settings)})
          </ThemedText>
        </View>
      ) : (
        <ThemedText>No trend available yet.</ThemedText>
      )}

      <View style={styles.section}>
        <ThemedText type="subtitle">Entries</ThemedText>
        {entries.length === 0 ? (
          <ThemedText>No entries in this range.</ThemedText>
        ) : (
          entries.map((entry) => (
            <Pressable
              key={entry.date}
              style={styles.card}
              onPress={() => router.push({ pathname: '/measurements/new', params: { date: entry.date } })}>
              <ThemedText type="defaultSemiBold">{entry.date}</ThemedText>
              <ThemedText numberOfLines={2}>
                {formatSummary(entry, settings)}
              </ThemedText>
            </Pressable>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function getCutoffDate(range: RangeKey): string {
  const today = todayISO();
  const [y, m, d] = today.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const days = range === '7' ? 7 : range === '30' ? 30 : 90;
  date.setDate(date.getDate() - days);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function formatKey(key: keyof MeasurementLog): string {
  return key.charAt(0).toUpperCase() + key.slice(1);
}

function formatValue(
  value: number,
  key: keyof MeasurementLog,
  settings: { units: string; measurementUnit: string; weightPrecision: number },
): string {
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  if (key === 'weight') {
    return settings.units === 'metric'
      ? `${(value * 0.45359237).toFixed(precision)} kg`
      : `${value.toFixed(precision)} lbs`;
  }
  return settings.measurementUnit === 'cm'
    ? `${(value * 2.54).toFixed(precision)} cm`
    : `${value.toFixed(precision)} in`;
}

function formatDelta(
  delta: number,
  key: keyof MeasurementLog,
  settings: { units: string; measurementUnit: string; weightPrecision: number },
): string {
  const sign = delta >= 0 ? '+' : '';
  return `${sign}${formatValue(Math.abs(delta), key, settings)}`;
}

function formatSummary(
  entry: MeasurementLog,
  settings: { units: string; measurementUnit: string; weightPrecision: number },
): string {
  const parts: string[] = [];
  if (typeof entry.weight === 'number') {
    parts.push(formatValue(entry.weight, 'weight', settings));
  }
  if (typeof entry.waist === 'number') {
    parts.push(`Waist ${formatValue(entry.waist, 'waist', settings)}`);
  }
  if (typeof entry.chest === 'number') {
    parts.push(`Chest ${formatValue(entry.chest, 'chest', settings)}`);
  }
  return parts.length ? parts.join(' · ') : 'No values';
}

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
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
  card: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  section: {
    marginTop: theme.spacing.md,
    gap: theme.spacing.sm,
  },
});

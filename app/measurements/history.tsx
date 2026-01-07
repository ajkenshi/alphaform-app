import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import type { MeasurementLog } from '@/core/models';
import { sortByDateDesc, todayISO } from '@/core/date';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { PickerSheet } from '@/ui/PickerSheet';

type RangeKey = '7' | '30' | '90';

export default function MeasurementHistoryScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const settings = useAppStore((state) => state.data.settings);
  const user = useCurrentUser();
  const [range, setRange] = useState<RangeKey>('30');
  const [pickerVisible, setPickerVisible] = useState(false);

  const rangeOptions = useMemo(
    () => [
      { label: 'Last 7 days', value: '7' },
      { label: 'Last 30 days', value: '30' },
      { label: 'Last 90 days', value: '90' },
    ],
    [],
  );

  const selectedRangeLabel =
    rangeOptions.find((option) => option.value === range)?.label ?? 'Last 30 days';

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
    const keys: (keyof MeasurementLog)[] = ['weight', 'waist', 'chest'];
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
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Loading history...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      onNewPress={() => router.push('/measurements/new' as const)}
      scroll
    >
      <ThemedText type="title">Measurement History</ThemedText>
      <ThemedText type="subtitle">{user ? user.name : 'No user selected'}</ThemedText>

      <Pressable style={styles.rangeSelectButton} onPress={() => setPickerVisible(true)}>
        <Pill variant="outline" style={styles.rangePill}>
          <ThemedText style={styles.rangeText}>{selectedRangeLabel}</ThemedText>
        </Pill>
      </Pressable>

      <GlassCard>
        <ThemedText type="defaultSemiBold">Trend</ThemedText>
        {trend ? (
          <ThemedText>
            {formatKey(trend.key)}: {formatValue(trend.latest, trend.key, settings)} (
            {formatDelta(trend.delta, trend.key, settings)})
          </ThemedText>
        ) : (
          <ThemedText style={styles.mutedText}>No trend available yet.</ThemedText>
        )}
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Entries</ThemedText>
        {entries.length === 0 ? (
          <ThemedText style={styles.mutedText}>No entries in this range.</ThemedText>
        ) : (
          entries.map((entry) => (
            <Pressable
              key={entry.date}
              style={styles.entryCard}
              onPress={() =>
                router.push({ pathname: '/measurements/new', params: { date: entry.date } })
              }
            >
              <ThemedText type="defaultSemiBold">{entry.date}</ThemedText>
              <ThemedText numberOfLines={2} style={styles.mutedText}>
                {formatSummary(entry, settings)}
              </ThemedText>
            </Pressable>
          ))
        )}
      </GlassCard>

      <PickerSheet
        visible={pickerVisible}
        title="Range"
        items={rangeOptions}
        selectedValue={range}
        onClose={() => setPickerVisible(false)}
        onSelect={(value) => {
          setRange(value as RangeKey);
          setPickerVisible(false);
        }}
      />
    </Screen>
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
  return parts.length ? parts.join(' - ') : 'No values';
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  rangeSelectButton: {
    alignSelf: 'flex-start',
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  rangePill: {
    paddingHorizontal: theme.spacing.lg,
  },
  rangeText: {
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
    fontSize: 12,
  },
  entryCard: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
});

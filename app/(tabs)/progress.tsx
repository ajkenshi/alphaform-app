import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { getMeasurementTrends, getPRs, getTopExercises, getWorkoutStats } from '@/core/analytics';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { Pill } from '@/ui/Pill';

export default function ProgressScreen() {
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const currentUser = useCurrentUser();
  const settings = useAppStore((state) => state.data.settings);
  const router = useRouter();
  const [category, setCategory] = useState<'composition' | 'weight' | 'measurements'>('composition');
  const [metric, setMetric] = useState<'performance' | 'cardio'>('performance');
  const [range, setRange] = useState<'1M' | '3M' | '6M' | '1Y' | 'All'>('3M');
  const [weightDate, setWeightDate] = useState('06/01/2026');
  const [weightValue, setWeightValue] = useState('');

  const summary = useMemo(() => {
    const stats = getWorkoutStats(currentUser);
    const topExercises = getTopExercises(currentUser);
    const prs = getPRs(currentUser).slice(0, 5);
    const trends = getMeasurementTrends(currentUser);

    return {
      stats,
      topExercises,
      prs,
      trends,
    };
  }, [currentUser]);

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={currentUser?.name} scroll={false}>
        <ThemedText type="subtitle">Loading progress...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      currentUserName={currentUser?.name}
      onUserPress={() => router.push(currentUser ? '/profile' : '/onboarding')}
      onNewPress={() => router.push('/workout/new' as const)}>
      <ThemedText type="title">Progress</ThemedText>
      <ThemedText style={styles.mutedText}>
        View your weight and measurements in an immersive view.
      </ThemedText>

      <SegmentedControl
        value={category}
        onChange={setCategory}
        options={[
          { label: 'Body Composition', value: 'composition' },
          { label: 'Weight', value: 'weight' },
          { label: 'Measurements', value: 'measurements' },
        ]}
      />

      <SegmentedControl
        value={metric}
        onChange={setMetric}
        options={[
          { label: 'Performance', value: 'performance' },
          { label: 'Cardio', value: 'cardio' },
        ]}
      />

      <SegmentedControl
        value={range}
        onChange={setRange}
        options={[
          { label: '1M', value: '1M' },
          { label: '3M', value: '3M' },
          { label: '6M', value: '6M' },
          { label: '1Y', value: '1Y' },
          { label: 'All', value: 'All' },
        ]}
      />

      <GlassCard variant="elevated">
        <View style={styles.cardHeader}>
          <ThemedText type="subtitle">Weight Log</ThemedText>
          <Pill variant="outline">
            <ThemedText style={styles.pillText}>Edit / add</ThemedText>
          </Pill>
        </View>
        <ThemedText style={styles.mutedText}>Date</ThemedText>
        <TextInput
          value={weightDate}
          onChangeText={setWeightDate}
          placeholder="MM/DD/YYYY"
          style={styles.input}
        />
        <ThemedText style={styles.mutedText}>Weight</ThemedText>
        <View style={styles.weightRow}>
          <TextInput
            value={weightValue}
            onChangeText={setWeightValue}
            placeholder="0.0"
            keyboardType="numeric"
            style={[styles.input, styles.weightInput]}
          />
          <ThemedText style={styles.unitText}>{settings.units === 'metric' ? 'kg' : 'lbs'}</ThemedText>
        </View>
        <PrimaryButton title="Save body fat" onPress={() => {}} />
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeader}>
          <View>
            <ThemedText type="defaultSemiBold">Current</ThemedText>
            <ThemedText style={styles.weightHero}>{formatWeight(getLatestWeight(currentUser), settings)}</ThemedText>
            <ThemedText style={styles.mutedText}>
              {formatTrend(summary.trends.weightChange30, settings, 'weight')}
            </ThemedText>
          </View>
          <Pill variant="outline">
            <ThemedText style={styles.pillText}>Weight</ThemedText>
          </Pill>
        </View>
        <View style={styles.placeholderChart} />
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  pillText: {
    color: theme.colors.text,
    fontSize: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm + 2,
    color: theme.colors.text,
  },
  weightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  weightInput: {
    flex: 1,
  },
  unitText: {
    color: theme.colors.mutedText,
  },
  weightHero: {
    fontSize: 26,
    fontWeight: '700',
  },
  placeholderChart: {
    height: 160,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
});

function formatTrend(
  trend: { delta: number } | null,
  settings: { units: string; measurementUnit: string; weightPrecision: number },
  key: 'weight' | 'waist',
): string {
  if (!trend) return '-';
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  const sign = trend.delta >= 0 ? '+' : '';
  if (key === 'weight') {
    const value = settings.units === 'metric' ? trend.delta * 0.45359237 : trend.delta;
    const unit = settings.units === 'metric' ? 'kg' : 'lbs';
    return `${sign}${value.toFixed(precision)} ${unit}`;
  }
  const value = settings.measurementUnit === 'cm' ? trend.delta * 2.54 : trend.delta;
  const unit = settings.measurementUnit === 'cm' ? 'cm' : 'in';
  return `${sign}${value.toFixed(precision)} ${unit}`;
}

function formatWeight(value: number, settings: { units: string; weightPrecision: number }): string {
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  if (settings.units === 'metric') {
    return `${(value * 0.45359237).toFixed(precision)} kg`;
  }
  return `${value.toFixed(precision)} lbs`;
}

function getLatestWeight(
  user: ReturnType<typeof useCurrentUser>,
): number {
  if (!user?.measurementLogs?.length) return 0;
  const sorted = [...user.measurementLogs].sort((a, b) => (a.date > b.date ? 1 : -1));
  const latest = sorted.reverse().find((entry) => typeof entry.weight === 'number');
  return typeof latest?.weight === 'number' ? latest.weight : 0;
}

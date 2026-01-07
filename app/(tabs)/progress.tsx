import { useMemo, useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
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

      <View style={styles.progressShell}>
        <View style={styles.progressSwitch}>
          <View style={styles.switchGroup}>
            <SegmentedControl
              value={category}
              onChange={setCategory}
              options={[
                { label: 'Body Composition', value: 'composition' },
                { label: 'Weight', value: 'weight' },
                { label: 'Measurements', value: 'measurements' },
              ]}
            />
          </View>
          <View style={styles.switchGroup}>
            <SegmentedControl
              value={metric}
              onChange={setMetric}
              options={[
                { label: 'Performance', value: 'performance' },
                { label: 'Cardio', value: 'cardio' },
              ]}
            />
          </View>
        </View>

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
          style={styles.rangeRow}
        />

        <GlassCard variant="elevated">
          <View style={styles.cardHeaderInline}>
            <ThemedText type="subtitle">Weight Log</ThemedText>
            <Pill variant="neutral" style={styles.badgeSoft}>
              <ThemedText style={styles.badgeText}>Edit / add</ThemedText>
            </Pill>
          </View>
          <View style={styles.formRow}>
            <ThemedText style={styles.mutedText}>Date</ThemedText>
            <TextInput
              value={weightDate}
              onChangeText={setWeightDate}
              placeholder="MM/DD/YYYY"
              placeholderTextColor={theme.colors.mutedText}
              style={styles.input}
            />
          </View>
          <View style={styles.formRow}>
            <ThemedText style={styles.mutedText}>Weight</ThemedText>
            <View style={styles.weightRow}>
              <TextInput
                value={weightValue}
                onChangeText={setWeightValue}
                placeholder="0.0"
                placeholderTextColor={theme.colors.mutedText}
                keyboardType="numeric"
                style={[styles.input, styles.weightInput]}
              />
              <ThemedText style={styles.unitText}>{settings.units === 'metric' ? 'kg' : 'lbs'}</ThemedText>
            </View>
          </View>
          <PrimaryButton title="Save body fat" onPress={() => {}} />
        </GlassCard>

        <GlassCard>
          <View style={styles.cardHeaderInline}>
            <View>
              <ThemedText type="defaultSemiBold">Current</ThemedText>
              <ThemedText style={styles.weightHero}>
                {formatWeight(getLatestWeight(currentUser), settings)}
              </ThemedText>
              <ThemedText style={styles.mutedText}>
                {formatTrend(summary.trends.weightChange30, settings, 'weight')}
              </ThemedText>
            </View>
            <Pill variant="neutral" style={styles.badgeSoft}>
              <ThemedText style={styles.badgeText}>Weight</ThemedText>
            </Pill>
          </View>
          <View style={styles.placeholderChart} />
        </GlassCard>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  progressShell: {
    gap: theme.spacing.md,
  },
  progressSwitch: {
    gap: theme.spacing.sm,
  },
  switchGroup: {
    gap: theme.spacing.xs,
  },
  rangeRow: {
    marginBottom: theme.spacing.xs,
  },
  cardHeaderInline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  badgeSoft: {
    backgroundColor: 'rgba(20, 27, 60, 0.9)',
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  formRow: {
    gap: theme.spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(61, 79, 150, 0.9)',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    color: theme.colors.text,
    backgroundColor: 'rgba(6, 11, 28, 0.96)',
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
    fontSize: 28,
    fontWeight: '700',
  },
  placeholderChart: {
    height: 160,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: 'rgba(80, 100, 180, 0.35)',
    backgroundColor: 'rgba(10, 14, 30, 0.45)',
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

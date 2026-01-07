import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import type { MeasurementLog, User } from '@/core/models';
import { formatDateDisplay, sortByDateDesc } from '@/core/date';
import { getPRs } from '@/core/analytics';
import { getAllExercises } from '@/core/exerciseLibrary';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { Pill } from '@/ui/Pill';
import { PickerSheet } from '@/ui/PickerSheet';
import { ConfirmModal } from '@/ui/ConfirmModal';

type ModeKey = 'composition' | 'measurements' | 'performance' | 'cardio';
type CompositionKey = 'weight' | 'bodyfat';
type MeasurementKey = 'chest' | 'arms' | 'waist' | 'hips' | 'thighs' | 'calves';
type RangeKey = '1M' | '3M' | '6M' | '1Y' | 'All';
type FilterKey =
  | 'all'
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'legs'
  | 'full';

export default function ProgressScreen() {
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const currentUser = useCurrentUser();
  const settings = useAppStore((state) => state.data.settings);
  const deleteMeasurement = useAppStore((state) => state.deleteMeasurement);
  const router = useRouter();
  const [mode, setMode] = useState<ModeKey>('composition');
  const [compositionKey, setCompositionKey] = useState<CompositionKey>('weight');
  const [measurementKey, setMeasurementKey] = useState<MeasurementKey>('chest');
  const [range, setRange] = useState<RangeKey>('3M');
  const [compositionPickerOpen, setCompositionPickerOpen] = useState(false);
  const [measurementPickerOpen, setMeasurementPickerOpen] = useState(false);
  const [filterPickerOpen, setFilterPickerOpen] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [search, setSearch] = useState('');
  const [confirmDeleteDate, setConfirmDeleteDate] = useState<string | null>(null);
  const [confirmEditDate, setConfirmEditDate] = useState<string | null>(null);
  const pendingEntry = useMemo(() => {
    if (!confirmEditDate) return null;
    const series = mode === 'measurements' ? measurementSeries : compositionSeries;
    return series.find((entry) => entry.date === confirmEditDate) ?? null;
  }, [confirmEditDate, mode, measurementSeries, compositionSeries]);

  const exerciseGroupMap = useMemo(() => {
    const map = new Map<string, string>();
    getAllExercises().forEach((exercise) => map.set(exercise.id, exercise.group));
    return map;
  }, []);

  const entries = useMemo(() => {
    if (!currentUser?.measurementLogs?.length) return [];
    const sorted = sortByDateDesc(currentUser.measurementLogs);
    const filtered = filterByRange(sorted, range);
    return filtered;
  }, [currentUser, range]);

  const compositionSeries = useMemo(() => {
    if (compositionKey === 'weight') {
      return entries
        .filter((entry) => typeof entry.weight === 'number')
        .map((entry) => ({ date: entry.date, value: entry.weight as number }));
    }
    return entries
      .map((entry) => {
        const bf = computeBodyFat(entry, currentUser);
        if (typeof bf !== 'number') return null;
        return { date: entry.date, value: bf };
      })
      .filter(Boolean) as { date: string; value: number }[];
  }, [entries, compositionKey, currentUser]);

  const measurementSeries = useMemo(() => {
    return entries
      .filter((entry) => typeof entry[measurementKey] === 'number')
      .map((entry) => ({ date: entry.date, value: entry[measurementKey] as number }));
  }, [entries, measurementKey]);

  const stats = useMemo(() => {
    const series = mode === 'measurements' ? measurementSeries : compositionSeries;
    return computeStats(series);
  }, [mode, measurementSeries, compositionSeries]);

  const recentEntries = useMemo(() => {
    if (mode === 'measurements') {
      return measurementSeries.slice(0, 6);
    }
    return compositionSeries.slice(0, 6);
  }, [mode, measurementSeries, compositionSeries]);

  const prs = useMemo(() => {
    const all = getPRs(currentUser);
    return all
      .filter((entry) => {
        if (filter === 'all' || filter === 'full') return true;
        const group = exerciseGroupMap.get(entry.exerciseId);
        return group === filter;
      })
      .filter((entry) => entry.name.toLowerCase().includes(search.trim().toLowerCase()))
      .slice(0, 25);
  }, [currentUser, filter, search, exerciseGroupMap]);

  const topPR = prs[0] ?? null;
  const newestPR = topPR;
  const cardio = useMemo(
    () => getCardioSummary(currentUser, settings, (date) => formatDateDisplay(date, settings)),
    [currentUser, settings],
  );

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
      onNewPress={() => router.push('/workout/new' as const)}
    >
      <ThemedText type="title">Progress</ThemedText>
      <ThemedText style={styles.mutedText}>
        View your weight and measurements in an immersive view.
      </ThemedText>

      <View style={styles.progressShell}>
        <View style={styles.progressSwitch}>
          <SegmentedControl
            value={mode}
            onChange={(next) => setMode(next as ModeKey)}
            options={[
              { label: 'Body Composition', value: 'composition' },
              { label: 'Measurements', value: 'measurements' },
              { label: 'Performance', value: 'performance' },
              { label: 'Cardio', value: 'cardio' },
            ]}
          />
        </View>

        {mode === 'composition' ? (
          <Pressable style={styles.selectRow} onPress={() => setCompositionPickerOpen(true)}>
            <ThemedText style={styles.selectText}>
              {compositionKey === 'weight' ? 'Weight' : 'Body fat'}
            </ThemedText>
            <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
          </Pressable>
        ) : null}

        {mode === 'measurements' ? (
          <Pressable style={styles.selectRow} onPress={() => setMeasurementPickerOpen(true)}>
            <ThemedText style={styles.selectText}>{labelFromKey(measurementKey)}</ThemedText>
            <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
          </Pressable>
        ) : null}

        {mode !== 'performance' && mode !== 'cardio' ? (
          <SegmentedControl
            value={range}
            onChange={(next) => setRange(next as RangeKey)}
            options={[
              { label: '1M', value: '1M' },
              { label: '3M', value: '3M' },
              { label: '6M', value: '6M' },
              { label: '1Y', value: '1Y' },
              { label: 'All', value: 'All' },
            ]}
            style={styles.rangeRow}
          />
        ) : null}

        {mode === 'composition' || mode === 'measurements' ? (
          <>
            <View style={styles.statsGrid}>
              <GlassCard style={styles.statCard}>
                <ThemedText style={styles.statLabel}>Highest</ThemedText>
                <ThemedText style={styles.statValue}>
                  {formatValue(stats.max, settings, compositionKey, measurementKey, mode)}
                </ThemedText>
              </GlassCard>
              <GlassCard style={styles.statCard}>
                <ThemedText style={styles.statLabel}>Lowest</ThemedText>
                <ThemedText style={styles.statValue}>
                  {formatValue(stats.min, settings, compositionKey, measurementKey, mode)}
                </ThemedText>
              </GlassCard>
              <GlassCard style={styles.statCard}>
                <ThemedText style={styles.statLabel}>Average</ThemedText>
                <ThemedText style={styles.statValue}>
                  {formatValue(stats.avg, settings, compositionKey, measurementKey, mode)}
                </ThemedText>
              </GlassCard>
            </View>

            <GlassCard>
              <View style={styles.cardHeaderInline}>
                <ThemedText type="defaultSemiBold">Recent entries</ThemedText>
                <Pill variant="neutral" style={styles.badgeSoft}>
                  <ThemedText style={styles.badgeText}>{recentEntries.length}</ThemedText>
                </Pill>
              </View>
              {recentEntries.length === 0 ? (
                <ThemedText style={styles.mutedText}>No entries yet.</ThemedText>
              ) : (
                recentEntries.map((entry) => (
                  <View key={entry.date} style={styles.entryRow}>
                    <View style={styles.entryContent}>
                      <ThemedText type="defaultSemiBold">
                        {formatValue(entry.value, settings, compositionKey, measurementKey, mode)}
                      </ThemedText>
                      <ThemedText style={styles.mutedText}>
                        {formatDateDisplay(entry.date, settings)}
                      </ThemedText>
                    </View>
                    <View style={styles.entryActions}>
                      <Pressable
                        style={styles.entryButton}
                        onPress={() => setConfirmEditDate(entry.date)}
                      >
                        <ThemedText style={styles.entryButtonText}>Edit</ThemedText>
                      </Pressable>
                      <Pressable
                        style={[styles.entryButton, styles.entryButtonDanger]}
                        onPress={() => setConfirmDeleteDate(entry.date)}
                      >
                        <ThemedText style={styles.entryButtonDangerText}>Delete</ThemedText>
                      </Pressable>
                    </View>
                  </View>
                ))
              )}
            </GlassCard>
          </>
        ) : null}

        {mode === 'performance' ? (
          <GlassCard>
            <View style={styles.cardHeaderInline}>
              <ThemedText type="subtitle">Performance records</ThemedText>
              <Pill variant="neutral" style={styles.badgeSoft}>
                <ThemedText style={styles.badgeText}>Personal bests</ThemedText>
              </Pill>
            </View>

            <View style={styles.performanceControls}>
              <Pressable style={styles.selectRow} onPress={() => setFilterPickerOpen(true)}>
                <ThemedText style={styles.selectText}>
                  {filter === 'all' ? 'All exercises' : filterLabel(filter)}
                </ThemedText>
                <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
              </Pressable>
              <TextInput
                style={styles.searchInput}
                placeholder="Search exercise"
                placeholderTextColor={theme.colors.mutedText}
                value={search}
                onChangeText={setSearch}
              />
            </View>

            <View style={styles.performanceTop}>
              <GlassCard style={styles.performanceTopCard}>
                <ThemedText style={styles.statLabel}>Top PRs</ThemedText>
                <ThemedText style={styles.statValue}>
                  {topPR ? `${topPR.name} - ${formatWeight(topPR.maxWeight, settings)}` : '-'}
                </ThemedText>
              </GlassCard>
              <GlassCard style={styles.performanceTopCard}>
                <ThemedText style={styles.statLabel}>Newest PR</ThemedText>
                <ThemedText style={styles.statValue}>
                  {newestPR ? newestPR.name : '-'}
                </ThemedText>
              </GlassCard>
            </View>

            <View style={styles.tableHeader}>
              <ThemedText style={styles.tableHeaderText}>Exercise</ThemedText>
              <ThemedText style={styles.tableHeaderText}>Best weight</ThemedText>
            </View>
            <View style={styles.tableBody}>
              {prs.length === 0 ? (
                <ThemedText style={styles.mutedText}>No PRs yet.</ThemedText>
              ) : (
                prs.map((entry) => (
                  <View key={entry.exerciseId} style={styles.tableRow}>
                    <ThemedText style={styles.tableText}>{entry.name}</ThemedText>
                    <ThemedText style={styles.tableText}>
                      {formatWeight(entry.maxWeight, settings)}
                    </ThemedText>
                  </View>
                ))
              )}
            </View>
          </GlassCard>
        ) : null}

        {mode === 'cardio' ? (
          <GlassCard>
            <View style={styles.cardHeaderInline}>
              <ThemedText type="subtitle">Cardio performance</ThemedText>
              <Pill variant="neutral" style={styles.badgeSoft}>
                <ThemedText style={styles.badgeText}>Stamina</ThemedText>
              </Pill>
            </View>

            <View style={styles.cardioSummaryCard}>
              <View style={styles.cardHeaderInline}>
                <View>
                  <ThemedText type="defaultSemiBold">Cardio summary</ThemedText>
                  <ThemedText style={styles.mutedText}>Last 4 weeks</ThemedText>
                </View>
                <Pill variant="neutral" style={styles.badgeSoft}>
                  <ThemedText style={styles.badgeText}>Stamina</ThemedText>
                </Pill>
              </View>

              <View style={styles.cardioGrid}>
                <View style={styles.cardioStat}>
                  <ThemedText style={styles.statLabel}>Sessions</ThemedText>
                  <ThemedText style={styles.statValue}>{cardio.sessions}</ThemedText>
                </View>
                <View style={styles.cardioStat}>
                  <ThemedText style={styles.statLabel}>Minutes</ThemedText>
                  <ThemedText style={styles.statValue}>{cardio.minutesText}</ThemedText>
                </View>
                <View style={styles.cardioStat}>
                  <ThemedText style={styles.statLabel}>Distance</ThemedText>
                  <ThemedText style={styles.statValue}>{cardio.distanceText}</ThemedText>
                </View>
                <View style={styles.cardioStat}>
                  <ThemedText style={styles.statLabel}>Best session</ThemedText>
                  <ThemedText style={styles.statValue}>{cardio.bestSessionText}</ThemedText>
                </View>
                <View style={styles.cardioStat}>
                  <ThemedText style={styles.statLabel}>Last session</ThemedText>
                  <ThemedText style={styles.statValue}>{cardio.latestText}</ThemedText>
                </View>
                <View style={styles.cardioStat}>
                  <ThemedText style={styles.statLabel}>Consistency</ThemedText>
                  <ThemedText style={styles.statValue}>{cardio.consistencyText}</ThemedText>
                </View>
              </View>
            </View>

            <View style={styles.cardioTable}>
              <View style={styles.tableHeader}>
                <ThemedText style={styles.tableHeaderText}>Metric</ThemedText>
                <ThemedText style={styles.tableHeaderText}>Best</ThemedText>
                <ThemedText style={styles.tableHeaderText}>Details</ThemedText>
              </View>
              <View style={styles.tableBody}>
                {cardio.rows.map((row) => (
                  <View key={row.metric} style={styles.tableRow}>
                    <ThemedText style={styles.tableText}>{row.metric}</ThemedText>
                    <ThemedText style={styles.tableText}>{row.best}</ThemedText>
                    <ThemedText style={styles.tableText}>{row.details}</ThemedText>
                  </View>
                ))}
              </View>
            </View>
          </GlassCard>
        ) : null}
      </View>

      <PickerSheet
        visible={compositionPickerOpen}
        title="Body composition"
        items={[
          { label: 'Weight', value: 'weight' },
          { label: 'Body fat', value: 'bodyfat' },
        ]}
        selectedValue={compositionKey}
        onSelect={(value) => {
          setCompositionKey(value as CompositionKey);
          setCompositionPickerOpen(false);
        }}
        onClose={() => setCompositionPickerOpen(false)}
      />
      <PickerSheet
        visible={measurementPickerOpen}
        title="Measurements"
        items={[
          { label: 'Chest', value: 'chest' },
          { label: 'Arms', value: 'arms' },
          { label: 'Waist', value: 'waist' },
          { label: 'Hips', value: 'hips' },
          { label: 'Thighs', value: 'thighs' },
          { label: 'Calves', value: 'calves' },
        ]}
        selectedValue={measurementKey}
        onSelect={(value) => {
          setMeasurementKey(value as MeasurementKey);
          setMeasurementPickerOpen(false);
        }}
        onClose={() => setMeasurementPickerOpen(false)}
      />
      <PickerSheet
        visible={filterPickerOpen}
        title="Filter"
        items={[
          { label: 'All exercises', value: 'all' },
          { label: 'Chest', value: 'chest' },
          { label: 'Back', value: 'back' },
          { label: 'Shoulders', value: 'shoulders' },
          { label: 'Biceps', value: 'biceps' },
          { label: 'Triceps', value: 'triceps' },
          { label: 'Legs', value: 'legs' },
          { label: 'Full body', value: 'full' },
        ]}
        selectedValue={filter}
        onSelect={(value) => {
          setFilter(value as FilterKey);
          setFilterPickerOpen(false);
        }}
        onClose={() => setFilterPickerOpen(false)}
      />

      <ConfirmModal
        visible={Boolean(confirmDeleteDate)}
        title="Delete entry?"
        message="This entry will be removed from your measurements."
        confirmText="Delete"
        onCancel={() => setConfirmDeleteDate(null)}
        onConfirm={async () => {
          if (confirmDeleteDate) {
            await deleteMeasurement(confirmDeleteDate);
          }
          setConfirmDeleteDate(null);
        }}
      />
      <ConfirmModal
        visible={Boolean(confirmEditDate)}
        title="Edit entry?"
        message={
          pendingEntry
            ? `${formatValue(
                pendingEntry.value,
                settings,
                compositionKey,
                measurementKey,
                mode,
              )} · ${formatDateDisplay(pendingEntry.date, settings)}`
            : 'Open this measurement entry for editing.'
        }
        confirmText="Edit"
        onCancel={() => setConfirmEditDate(null)}
        onConfirm={() => {
          if (confirmEditDate) {
            router.push({ pathname: '/measurements/new', params: { date: confirmEditDate } });
          }
          setConfirmEditDate(null);
        }}
      />
    </Screen>
  );
}

function filterByRange(entries: MeasurementLog[], range: RangeKey): MeasurementLog[] {
  if (range === 'All') return entries;
  const days = range === '1M' ? 30 : range === '3M' ? 90 : range === '6M' ? 180 : 365;
  const cutoff = daysAgoISO(days);
  return entries.filter((entry) => entry.date >= cutoff);
}

function daysAgoISO(days: number): string {
  const now = new Date();
  now.setDate(now.getDate() - days);
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function computeStats(series: { value: number }[]) {
  if (!series.length) {
    return { min: null, max: null, avg: null };
  }
  const values = series.map((entry) => entry.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
  return { min, max, avg };
}

function formatValue(
  value: number | null,
  settings: { units: string; measurementUnit: string; weightPrecision: number },
  compositionKey: CompositionKey,
  measurementKey: MeasurementKey,
  mode: ModeKey,
): string {
  if (value === null || Number.isNaN(value)) return '-';
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  if (mode === 'composition' && compositionKey === 'bodyfat') {
    return `${value.toFixed(1)}%`;
  }
  if (mode === 'measurements' || (mode === 'composition' && compositionKey !== 'bodyfat')) {
    if (mode === 'measurements' && measurementKey) {
      const unit = settings.measurementUnit === 'cm' ? 'cm' : 'in';
      const adjusted = settings.measurementUnit === 'cm' ? value * 2.54 : value;
      return `${adjusted.toFixed(precision)} ${unit}`;
    }
    const unit = settings.units === 'metric' ? 'kg' : 'lbs';
    const adjusted = settings.units === 'metric' ? value * 0.45359237 : value;
    return `${adjusted.toFixed(precision)} ${unit}`;
  }
  return `${value.toFixed(precision)}`;
}

function formatWeight(value: number, settings: { units: string; weightPrecision: number }): string {
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  if (settings.units === 'metric') {
    return `${(value * 0.45359237).toFixed(precision)} kg`;
  }
  return `${value.toFixed(precision)} lbs`;
}

function computeBodyFat(entry: MeasurementLog, user: User | null): number | null {
  if (!user) return null;
  const gender = (user.gender || '').toLowerCase();
  if (typeof user.heightFeet !== 'number' || typeof user.heightInches !== 'number') return null;
  const heightIn = user.heightFeet * 12 + user.heightInches;
  const waist = entry.waist;
  const neck = entry.neck;
  const hips = entry.hips;
  if (!heightIn || typeof waist !== 'number' || typeof neck !== 'number') return null;
  if (gender.startsWith('f') || gender === 'female') {
    if (typeof hips !== 'number') return null;
    if (waist + hips - neck <= 0) return null;
    return (
      163.205 * Math.log10(waist + hips - neck) - 97.684 * Math.log10(heightIn) - 78.387
    );
  }
  if (waist - neck <= 0) return null;
  return 86.01 * Math.log10(waist - neck) - 70.041 * Math.log10(heightIn) + 36.76;
}

function labelFromKey(key: string): string {
  return key.charAt(0).toUpperCase() + key.slice(1);
}

function filterLabel(key: FilterKey): string {
  if (key === 'full') return 'Full body';
  return labelFromKey(key);
}

type CardioRow = { metric: string; best: string; details: string };

function getCardioSummary(
  user: User | null,
  settings: { units: string },
  formatDate: (date: string) => string,
): {
  sessions: number;
  minutesText: string;
  distanceText: string;
  bestSessionText: string;
  latestText: string;
  consistencyText: string;
  rows: CardioRow[];
} {
  const logs = Array.isArray(user?.logs) ? user.logs : [];
  const distanceUnit = settings.units === 'metric' ? 'km' : 'mi';
  const sorted = [...logs].sort((a, b) => (a.date > b.date ? 1 : -1));
  const anchorDate = sorted.length ? sorted[sorted.length - 1].date : null;
  const anchor = anchorDate ? new Date(anchorDate) : new Date();
  const cutoff = new Date(anchor);
  cutoff.setDate(cutoff.getDate() - 28);

  let sessions = 0;
  let totalMinutes = 0;
  let totalDistance = 0;
  let bestMinutes = 0;
  let bestDistance = 0;
  let latestDate = '';
  let latestMinutes = 0;
  let latestDistance = 0;
  let bestPace: number | null = null;
  let bestPaceLabel = '';
  let bestPaceDate = '';
  let longestLabel = '';
  let longestDate = '';
  const weeks = new Set<string>();

  sorted.forEach((log) => {
    const logDate = new Date(log.date);
    if (logDate < cutoff) return;
    const worksets = Array.isArray(log.worksets) ? log.worksets : [];
    let logMinutes = 0;
    let logDistance = 0;
    worksets.forEach((set) => {
      if (set.type !== 'cardio') return;
      const minutes = Number(set.durationMinutes) || 0;
      const distance = Number(set.distance) || 0;
      if (minutes <= 0) return;
      const label = set.exercise || 'Cardio';
      if (distance > 0) {
        const pace = minutes / distance;
        if (bestPace === null || pace < bestPace) {
          bestPace = pace;
          bestPaceLabel = label;
          bestPaceDate = log.date;
        }
      }
      logMinutes += minutes;
      totalMinutes += minutes;
      if (distance > 0) {
        logDistance += distance;
        totalDistance += distance;
      }
    });
    if (logMinutes > 0) {
      sessions += 1;
      weeks.add(getWeekKey(logDate));
      if (logMinutes > bestMinutes) {
        bestMinutes = logMinutes;
        bestDistance = logDistance;
        longestLabel = worksets.find((set) => set.type === 'cardio')?.exercise || 'Cardio';
        longestDate = log.date;
      }
      if (!latestDate || log.date > latestDate) {
        latestDate = log.date;
        latestMinutes = logMinutes;
        latestDistance = logDistance;
      }
    }
  });

  const minutesText = sessions ? `${Math.round(totalMinutes)} min` : '-';
  const distanceText = totalDistance > 0 ? `${totalDistance.toFixed(1)} ${distanceUnit}` : '-';
  const bestSessionText =
    bestMinutes > 0
      ? `${Math.round(bestMinutes)} min${bestDistance > 0 ? ` · ${bestDistance.toFixed(1)} ${distanceUnit}` : ''}`
      : '-';
  const latestText = latestDate
    ? `${formatDate(latestDate)} · ${Math.round(latestMinutes)} min${
        latestDistance > 0 ? ` · ${latestDistance.toFixed(1)} ${distanceUnit}` : ''
      }`
    : '-';
  const consistencyText = `${weeks.size}/4 weeks`;

  const previousCutoff = new Date(cutoff);
  previousCutoff.setDate(previousCutoff.getDate() - 28);
  const minutesPrev = sorted.reduce((sum, log) => {
    const logDate = new Date(log.date);
    if (logDate < previousCutoff || logDate >= cutoff) return sum;
    const worksets = Array.isArray(log.worksets) ? log.worksets : [];
    return (
      sum +
      worksets.reduce((inner, set) => {
        if (set.type !== 'cardio') return inner;
        const minutes = Number(set.durationMinutes) || 0;
        return inner + (minutes > 0 ? minutes : 0);
      }, 0)
    );
  }, 0);
  const delta = totalMinutes - minutesPrev;
  const deltaPct = minutesPrev > 0 ? Math.round((delta / minutesPrev) * 100) : 100;
  const trend = `${delta >= 0 ? '+' : ''}${deltaPct}% (${Math.round(totalMinutes)} min vs ${Math.round(
    minutesPrev,
  )} min)`;

  const paceText =
    bestPace === null ? '-' : `${bestPace.toFixed(1)} min/${distanceUnit}`;
  const paceDetail =
    bestPace === null
      ? 'Add distance to calculate pace.'
      : `${bestPaceLabel} · ${formatDate(bestPaceDate)}`;
  const longestBest =
    bestMinutes > 0
      ? `${Math.round(bestMinutes)} min${bestDistance > 0 ? ` · ${bestDistance.toFixed(1)} ${distanceUnit}` : ''}`
      : '-';
  const longestDetail = longestLabel ? `${longestLabel} · ${formatDate(longestDate)}` : '-';

  return {
    sessions,
    minutesText,
    distanceText,
    bestSessionText,
    latestText,
    consistencyText,
    rows: [
      { metric: 'Best pace', best: paceText, details: paceDetail },
      { metric: 'Longest session', best: longestBest, details: longestDetail },
      { metric: 'Weekly trend', best: trend, details: 'Last 4 weeks vs previous 4 weeks.' },
    ],
  };
}

function getWeekKey(date: Date): string {
  const temp = new Date(date.getTime());
  temp.setHours(0, 0, 0, 0);
  temp.setDate(temp.getDate() + 3 - ((temp.getDay() + 6) % 7));
  const week1 = new Date(temp.getFullYear(), 0, 4);
  const diff = temp.getTime() - week1.getTime();
  const week = 1 + Math.round(diff / 604800000);
  return `${temp.getFullYear()}-W${week}`;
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
  rangeRow: {
    marginBottom: theme.spacing.xs,
  },
  selectRow: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: 'rgba(10, 16, 36, 0.8)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  selectText: {
    color: theme.colors.text,
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  statCard: {
    flexGrow: 1,
    flexBasis: '45%',
    paddingVertical: theme.spacing.md,
  },
  statLabel: {
    color: theme.colors.mutedText,
    fontSize: 12,
  },
  statValue: {
    fontSize: 16,
    fontFamily: 'Outfit-SemiBold',
    color: theme.colors.text,
    marginTop: theme.spacing.xs,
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
  entryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    paddingVertical: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.08)',
  },
  entryContent: {
    gap: theme.spacing.xs,
  },
  entryActions: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
  },
  entryButton: {
    borderWidth: 1,
    borderColor: 'rgba(90, 118, 255, 0.4)',
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.xs + 2,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: 'rgba(30, 38, 70, 0.7)',
  },
  entryButtonText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  entryButtonDanger: {
    borderColor: 'rgba(255, 75, 106, 0.6)',
    backgroundColor: 'rgba(45, 10, 20, 0.7)',
  },
  entryButtonDangerText: {
    color: theme.colors.danger,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  performanceControls: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: 'rgba(61, 79, 150, 0.9)',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    color: theme.colors.text,
    backgroundColor: 'rgba(6, 11, 28, 0.96)',
  },
  performanceTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
    marginTop: theme.spacing.md,
  },
  performanceTopCard: {
    flexGrow: 1,
    flexBasis: '45%',
    paddingVertical: theme.spacing.md,
  },
  tableHeader: {
    marginTop: theme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tableHeaderText: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    textTransform: 'uppercase',
  },
  tableBody: {
    marginTop: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
  tableText: {
    color: theme.colors.text,
    fontSize: 12,
  },
  cardioSummaryCard: {
    marginTop: theme.spacing.sm,
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: 'rgba(80, 110, 200, 0.25)',
    backgroundColor: 'rgba(10, 16, 34, 0.9)',
    gap: theme.spacing.md,
  },
  cardioGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  cardioStat: {
    flexGrow: 1,
    flexBasis: '45%',
    borderWidth: 1,
    borderColor: 'rgba(80, 110, 200, 0.2)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    backgroundColor: 'rgba(12, 18, 38, 0.9)',
    gap: theme.spacing.xs,
  },
  cardioTable: {
    marginTop: theme.spacing.md,
  },
});

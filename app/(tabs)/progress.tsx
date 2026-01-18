import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import type { MeasurementLog, Units, User } from '@/core/models';
import { formatDateDisplay, sortByDateDesc, todayISO } from '@/core/date';
import { getPRs } from '@/core/analytics';
import { formatCardioDistance, formatDurationMinutes, shouldCountDistance } from '@/core/cardio';
import { getAllExercisesForUser } from '@/core/exerciseLibrary';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { IconSegmentedControl } from '@/ui/IconSegmentedControl';
import { Pill } from '@/ui/Pill';
import { PickerSheet } from '@/ui/PickerSheet';
import { ConfirmModal } from '@/ui/ConfirmModal';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { InfoModal } from '@/ui/InfoModal';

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
  const upsertMeasurement = useAppStore((state) => state.upsertMeasurement);
  const updateCurrentUser = useAppStore((state) => state.updateCurrentUser);
  const router = useRouter();
  const [mode, setMode] = useState<ModeKey>('composition');
  const [compositionKey, setCompositionKey] = useState<CompositionKey>('weight');
  const [measurementKey, setMeasurementKey] = useState<MeasurementKey>('chest');
  const [range, setRange] = useState<RangeKey>('3M');
  const [measurementPickerOpen, setMeasurementPickerOpen] = useState(false);
  const [filterPickerOpen, setFilterPickerOpen] = useState(false);
  const [filter, setFilter] = useState<FilterKey>('all');
  const [search, setSearch] = useState('');
  const [confirmDeleteDate, setConfirmDeleteDate] = useState<string | null>(null);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [datePickerTarget, setDatePickerTarget] = useState<
    'composition' | 'measurement' | 'editComposition' | 'editMeasurement' | null
  >(null);
  const [datePickerView, setDatePickerView] = useState(() => new Date());
  const [compositionDate, setCompositionDate] = useState(todayISO());
  const [weightInput, setWeightInput] = useState('');
  const [waistInput, setWaistInput] = useState('');
  const [neckInput, setNeckInput] = useState('');
  const [hipsInput, setHipsInput] = useState('');
  const [measurementDate, setMeasurementDate] = useState(todayISO());
  const [measurementInputs, setMeasurementInputs] = useState({
    chest: '',
    arms: '',
    waist: '',
    hips: '',
    thighs: '',
    calves: '',
  });
  const [info, setInfo] = useState<{ title: string; message: string } | null>(null);
  const [editComposition, setEditComposition] = useState<{
    date: string;
    weight: string;
    waist: string;
    neck: string;
    hips: string;
  } | null>(null);
  const [editMeasurements, setEditMeasurements] = useState<{
    date: string;
    values: Record<MeasurementKey, string>;
  } | null>(null);

  const exerciseGroupMap = useMemo(() => {
    const map = new Map<string, string>();
    getAllExercisesForUser(currentUser?.customExercises).forEach((exercise) =>
      map.set(exercise.id, exercise.group),
    );
    return map;
  }, [currentUser?.customExercises]);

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
        const bf = computeBodyFat(entry, currentUser, settings);
        if (typeof bf !== 'number') return null;
        return { date: entry.date, value: bf };
      })
      .filter(Boolean) as { date: string; value: number }[];
  }, [entries, compositionKey, currentUser, settings]);

  const measurementSeries = useMemo(() => {
    return entries
      .filter((entry) => typeof entry[measurementKey] === 'number')
      .map((entry) => ({ date: entry.date, value: entry[measurementKey] as number }));
  }, [entries, measurementKey]);

  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  const toDisplayWeight = (value: number) =>
    settings.units === 'metric' ? value * 0.45359237 : value;
  const toDisplayMeasure = (value: number) =>
    settings.measurementUnit === 'cm' ? value * 2.54 : value;
  const toStorageWeight = (value: number) =>
    settings.units === 'metric' ? value / 0.45359237 : value;
  const toStorageMeasure = (value: number) =>
    settings.measurementUnit === 'cm' ? value / 2.54 : value;
  const formatInput = (value: number | undefined | null) =>
    typeof value === 'number' && !Number.isNaN(value) ? value.toFixed(precision) : '';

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
  const trendSeries = useMemo(() => {
    const series = mode === 'measurements' ? measurementSeries : compositionSeries;
    const sorted = [...series].sort((a, b) => (a.date > b.date ? 1 : -1));
    return sorted;
  }, [mode, measurementSeries, compositionSeries]);
  const currentWeightLabel = formatCurrentWeight(currentUser, settings);
  const calendarCells = useMemo(
    () => buildCalendarGrid(datePickerView.getFullYear(), datePickerView.getMonth()),
    [datePickerView],
  );

  const openDatePicker = (
    target: 'composition' | 'measurement' | 'editComposition' | 'editMeasurement',
    currentDate: string | undefined,
  ) => {
    setDatePickerTarget(target);
    const parsed = parseISODate(currentDate);
    setDatePickerView(parsed ?? new Date());
    setDatePickerOpen(true);
  };

  const selectedDate =
    datePickerTarget === 'composition'
      ? compositionDate
      : datePickerTarget === 'measurement'
        ? measurementDate
        : datePickerTarget === 'editComposition'
          ? editComposition?.date
          : datePickerTarget === 'editMeasurement'
            ? editMeasurements?.date
            : undefined;

  const applyPickedDate = (dateStr: string) => {
    switch (datePickerTarget) {
      case 'composition':
        setCompositionDate(dateStr);
        break;
      case 'measurement':
        setMeasurementDate(dateStr);
        break;
      case 'editComposition':
        setEditComposition((prev) => (prev ? { ...prev, date: dateStr } : prev));
        break;
      case 'editMeasurement':
        setEditMeasurements((prev) => (prev ? { ...prev, date: dateStr } : prev));
        break;
      default:
        break;
    }
    setDatePickerOpen(false);
    setDatePickerTarget(null);
  };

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
          <IconSegmentedControl
            value={mode}
            onChange={(next) => setMode(next as ModeKey)}
            options={[
              { label: 'Body', value: 'composition', icon: 'body-outline' },
              { label: 'Measure', value: 'measurements', icon: 'analytics-outline' },
              { label: 'Strength', value: 'performance', icon: 'barbell-outline' },
              { label: 'Cardio', value: 'cardio', icon: 'heart-outline' },
            ]}
          />
        </View>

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
            <GlassCard>
              <View style={styles.cardHeaderInline}>
                <ThemedText type="defaultSemiBold">
                  {mode === 'composition' ? 'Body composition log' : 'Measurement log'}
                </ThemedText>
                <Pill variant="neutral" style={styles.badgeSoft}>
                  <ThemedText style={styles.badgeText}>Edit / add</ThemedText>
                </Pill>
              </View>

              {mode === 'composition' ? (
                <View style={styles.formStack}>
                  <SegmentedControl
                    value={compositionKey}
                    onChange={(next) => setCompositionKey(next as CompositionKey)}
                    options={[
                      { label: 'Weight', value: 'weight' },
                      { label: 'Body fat', value: 'bodyfat' },
                    ]}
                    style={styles.segmentedInline}
                  />
                  <View style={styles.inputGroup}>
                    <ThemedText style={styles.inputLabel}>Date</ThemedText>
                    <Pressable
                      style={styles.inputPressable}
                      onPress={() => openDatePicker('composition', compositionDate)}
                    >
                      <ThemedText style={styles.inputText}>
                        {compositionDate || 'YYYY-MM-DD'}
                      </ThemedText>
                      <Ionicons name="calendar-outline" size={16} color={theme.colors.mutedText} />
                    </Pressable>
                  </View>
                  {compositionKey === 'weight' ? (
                    <View style={styles.inputGroup}>
                      <ThemedText style={styles.inputLabel}>Weight</ThemedText>
                      <View style={styles.inputWithUnit}>
                        <TextInput
                          style={[styles.input, styles.inputField]}
                          value={weightInput}
                          onChangeText={setWeightInput}
                          placeholder={settings.units === 'metric' ? 'kg' : 'lbs'}
                          placeholderTextColor={theme.colors.mutedText}
                          keyboardType="decimal-pad"
                        />
                        <ThemedText style={styles.unitText}>
                          {settings.units === 'metric' ? 'kg' : 'lbs'}
                        </ThemedText>
                      </View>
                    </View>
                  ) : (
                    <>
                      <View style={styles.inputGroup}>
                        <ThemedText style={styles.inputLabel}>Current weight</ThemedText>
                        <View style={styles.inputPressable}>
                          <ThemedText style={styles.inputText}>
                            {currentWeightLabel}
                          </ThemedText>
                        </View>
                      </View>
                      <View style={styles.inputRow}>
                        <View style={styles.inputGroup}>
                          <ThemedText style={styles.inputLabel}>Waist</ThemedText>
                          <View style={styles.inputWithUnit}>
                            <TextInput
                              style={[styles.input, styles.inputField]}
                              value={waistInput}
                              onChangeText={setWaistInput}
                              placeholder={settings.measurementUnit === 'cm' ? 'cm' : 'in'}
                              placeholderTextColor={theme.colors.mutedText}
                              keyboardType="decimal-pad"
                            />
                            <ThemedText style={styles.unitText}>
                              {settings.measurementUnit === 'cm' ? 'cm' : 'in'}
                            </ThemedText>
                          </View>
                        </View>
                        <View style={styles.inputGroup}>
                          <ThemedText style={styles.inputLabel}>Neck</ThemedText>
                          <View style={styles.inputWithUnit}>
                            <TextInput
                              style={[styles.input, styles.inputField]}
                              value={neckInput}
                              onChangeText={setNeckInput}
                              placeholder={settings.measurementUnit === 'cm' ? 'cm' : 'in'}
                              placeholderTextColor={theme.colors.mutedText}
                              keyboardType="decimal-pad"
                            />
                            <ThemedText style={styles.unitText}>
                              {settings.measurementUnit === 'cm' ? 'cm' : 'in'}
                            </ThemedText>
                          </View>
                        </View>
                      </View>
                      <View style={styles.inputGroup}>
                        <ThemedText style={styles.inputLabel}>Hips (required for female)</ThemedText>
                        <View style={styles.inputWithUnit}>
                          <TextInput
                            style={[styles.input, styles.inputField]}
                            value={hipsInput}
                            onChangeText={setHipsInput}
                            placeholder={settings.measurementUnit === 'cm' ? 'cm' : 'in'}
                            placeholderTextColor={theme.colors.mutedText}
                            keyboardType="decimal-pad"
                          />
                          <ThemedText style={styles.unitText}>
                            {settings.measurementUnit === 'cm' ? 'cm' : 'in'}
                          </ThemedText>
                        </View>
                      </View>
                    </>
                  )}
                  <PrimaryButton
                    title="Save entry"
                    onPress={async () => {
                      if (!currentUser) return;
                      const date = compositionDate.trim();
                      if (!date) {
                        setInfo({ title: 'Missing date', message: 'Enter a date first.' });
                        return;
                      }
                      const toNumber = (val: string) => {
                        const parsed = Number.parseFloat(val);
                        return Number.isNaN(parsed) ? null : parsed;
                      };
                      const weightVal = toNumber(weightInput);
                      const waist = toNumber(waistInput);
                      const neck = toNumber(neckInput);
                      const hips = toNumber(hipsInput);
                      const isFemale = (currentUser.gender || '').toLowerCase().startsWith('f');

                      if (compositionKey === 'weight') {
                        if (weightVal === null) {
                          setInfo({
                            title: 'Missing weight',
                            message: 'Enter a weight value.',
                          });
                          return;
                        }
                        await upsertMeasurement({ date, weight: toStorageWeight(weightVal) });
                        setWeightInput('');
                        setInfo({ title: 'Saved', message: 'Weight saved.' });
                        return;
                      }

                      if (waist === null || neck === null) {
                        setInfo({
                          title: 'Missing measurements',
                          message: 'Enter at least waist and neck.',
                        });
                        return;
                      }
                      if (isFemale && hips === null) {
                        setInfo({
                          title: 'Hips required',
                          message: 'Hips measurement is required for female.',
                        });
                        return;
                      }

                      const payload: MeasurementLog = { date };
                      const currentWeight = getCurrentWeight(currentUser);
                      if (typeof currentWeight === 'number') {
                        payload.weight = currentWeight;
                      }
                      payload.waist = toStorageMeasure(waist);
                      payload.neck = toStorageMeasure(neck);
                      if (hips !== null) payload.hips = toStorageMeasure(hips);
                      await upsertMeasurement(payload);
                      const computedBf = computeBodyFat(payload, currentUser, settings);
                      if (typeof computedBf === 'number') {
                        await updateCurrentUser({ bodyFat: computedBf });
                        setInfo({ title: 'Saved', message: 'Body fat entry saved.' });
                      } else {
                        setInfo({
                          title: 'Saved',
                          message: 'Entry saved. Add height to profile to compute body fat.',
                        });
                      }
                      setWaistInput('');
                      setNeckInput('');
                      setHipsInput('');
                    }}
                  />
                </View>
              ) : (
                <View style={styles.formStack}>
                  <View style={styles.inputGroup}>
                    <ThemedText style={styles.inputLabel}>Date</ThemedText>
                    <Pressable
                      style={styles.inputPressable}
                      onPress={() => openDatePicker('measurement', measurementDate)}
                    >
                      <ThemedText style={styles.inputText}>
                        {measurementDate || 'YYYY-MM-DD'}
                      </ThemedText>
                      <Ionicons name="calendar-outline" size={16} color={theme.colors.mutedText} />
                    </Pressable>
                  </View>
                  <View style={styles.inputGrid}>
                    <View style={styles.inputGroup}>
                      <ThemedText style={styles.inputLabel}>
                        {labelFromKey(measurementKey)}
                      </ThemedText>
                      <View style={styles.inputWithUnit}>
                        <TextInput
                          style={[styles.input, styles.inputField]}
                          value={measurementInputs[measurementKey]}
                          onChangeText={(value) =>
                            setMeasurementInputs((prev) => ({ ...prev, [measurementKey]: value }))
                          }
                          placeholder={settings.measurementUnit === 'cm' ? 'cm' : 'in'}
                          placeholderTextColor={theme.colors.mutedText}
                          keyboardType="decimal-pad"
                        />
                        <ThemedText style={styles.unitText}>
                          {settings.measurementUnit === 'cm' ? 'cm' : 'in'}
                        </ThemedText>
                      </View>
                    </View>
                  </View>
                  <PrimaryButton
                    title="Save measurements"
                    onPress={async () => {
                      if (!currentUser) return;
                      const date = measurementDate.trim();
                      if (!date) {
                        setInfo({ title: 'Missing date', message: 'Enter a date first.' });
                        return;
                      }
                      const toNumber = (val: string) => {
                        const parsed = Number.parseFloat(val);
                        return Number.isNaN(parsed) ? null : parsed;
                      };
                      const selectedValue = toNumber(measurementInputs[measurementKey]);
                      if (selectedValue === null) {
                        setInfo({
                          title: 'Missing measurements',
                          message: 'Enter a measurement value.',
                        });
                        return;
                      }
                      await upsertMeasurement({
                        date,
                        [measurementKey]: toStorageMeasure(selectedValue),
                      });
                      setMeasurementInputs((prev) => ({ ...prev, [measurementKey]: '' }));
                      setInfo({ title: 'Saved', message: 'Measurements saved.' });
                    }}
                  />
                </View>
              )}
            </GlassCard>

            {mode === 'composition' ? (
              <GlassCard>
                <View style={styles.cardHeaderInline}>
                  <ThemedText type="defaultSemiBold">Trend</ThemedText>
                  <Pill variant="neutral" style={styles.badgeSoft}>
                    <ThemedText style={styles.badgeText}>
                      {compositionKey === 'weight' ? 'Weight' : 'Body fat'}
                    </ThemedText>
                  </Pill>
                </View>
                {compositionSeries.length === 0 ? (
                  <ThemedText style={styles.mutedText}>No entries yet.</ThemedText>
                ) : (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.chartBars}
                  >
                    {trendSeries.map((entry) => {
                      const values = trendSeries.map((item) => item.value);
                      const max = Math.max(...values, 1);
                      const barHeight = Math.max(8, (entry.value / max) * 120);
                      const displayValue =
                        compositionKey === 'weight'
                          ? toDisplayWeight(entry.value)
                          : entry.value;
                      return (
                        <View key={entry.date} style={styles.chartBarItem}>
                          <View style={styles.chartBarTrack}>
                            <View style={[styles.chartBarFill, { height: barHeight }]} />
                          </View>
                          <ThemedText style={styles.chartValue}>
                            {compositionKey === 'weight'
                              ? displayValue.toFixed(precision)
                              : displayValue.toFixed(1)}
                          </ThemedText>
                          <ThemedText style={styles.chartLabel}>
                            {formatDateDisplay(entry.date, settings)}
                          </ThemedText>
                        </View>
                      );
                    })}
                  </ScrollView>
                )}
              </GlassCard>
            ) : null}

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
                        style={styles.entryIconButton}
                        onPress={() => {
                          if (!currentUser) return;
                          const source = currentUser.measurementLogs.find(
                            (item) => item.date === entry.date,
                          );
                          if (!source) return;
                          if (mode === 'composition') {
                            setEditComposition({
                              date: source.date,
                              weight: formatInput(
                                typeof source.weight === 'number'
                                  ? toDisplayWeight(source.weight)
                                  : undefined,
                              ),
                              waist: formatInput(
                                typeof source.waist === 'number'
                                  ? toDisplayMeasure(source.waist)
                                  : undefined,
                              ),
                              neck: formatInput(
                                typeof source.neck === 'number'
                                  ? toDisplayMeasure(source.neck)
                                  : undefined,
                              ),
                              hips: formatInput(
                                typeof source.hips === 'number'
                                  ? toDisplayMeasure(source.hips)
                                  : undefined,
                              ),
                            });
                          } else if (mode === 'measurements') {
                            const emptyValues: Record<MeasurementKey, string> = {
                              chest: '',
                              arms: '',
                              waist: '',
                              hips: '',
                              thighs: '',
                              calves: '',
                            };
                            const selectedValue = source[measurementKey];
                            setEditMeasurements({
                              date: source.date,
                              values: {
                                ...emptyValues,
                                [measurementKey]: formatInput(
                                  typeof selectedValue === 'number'
                                    ? toDisplayMeasure(selectedValue)
                                    : undefined,
                                ),
                              },
                            });
                          }
                        }}
                      >
                        <Ionicons
                          name="pencil-outline"
                          size={16}
                          color={theme.colors.accentTeal}
                        />
                      </Pressable>
                      <Pressable
                        style={[styles.entryIconButton, styles.entryIconDanger]}
                        onPress={() => setConfirmDeleteDate(entry.date)}
                      >
                        <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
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
                  <ThemedText style={styles.statLabel}>{cardio.distanceLabel}</ThemedText>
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
                  <View key={row.metric} style={styles.cardioRow}>
                    <ThemedText style={[styles.cardioCell, styles.cardioCellMetric]}>
                      {row.metric}
                    </ThemedText>
                    <ThemedText style={[styles.cardioCell, styles.cardioCellBest]}>
                      {row.best}
                    </ThemedText>
                    <ThemedText style={[styles.cardioCell, styles.cardioCellDetails]}>
                      {row.details}
                    </ThemedText>
                  </View>
                ))}
              </View>
            </View>
          </GlassCard>
        ) : null}
      </View>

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
      <InfoModal
        visible={Boolean(info)}
        title={info?.title ?? ''}
        message={info?.message ?? ''}
        onClose={() => setInfo(null)}
      />

      <Modal
        transparent
        visible={datePickerOpen}
        animationType="fade"
        onRequestClose={() => {
          setDatePickerOpen(false);
          setDatePickerTarget(null);
        }}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => {
            setDatePickerOpen(false);
            setDatePickerTarget(null);
          }}
        >
          <Pressable style={styles.modalCenter} onPress={() => {}}>
            <GlassCard variant="elevated" style={styles.modalCard}>
              <View style={styles.datePickerHeader}>
                <Pressable
                  style={styles.navArrow}
                  onPress={() => setDatePickerView(addMonths(datePickerView, -1))}
                >
                  <Ionicons name="chevron-back" size={18} color={theme.colors.textSecondary} />
                </Pressable>
                <ThemedText type="defaultSemiBold">
                  {formatMonthLabel(datePickerView)}
                </ThemedText>
                <Pressable
                  style={styles.navArrow}
                  onPress={() => setDatePickerView(addMonths(datePickerView, 1))}
                >
                  <Ionicons name="chevron-forward" size={18} color={theme.colors.textSecondary} />
                </Pressable>
              </View>
              <View style={styles.weekRow}>
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => (
                  <ThemedText key={label} style={styles.weekLabel}>
                    {label}
                  </ThemedText>
                ))}
              </View>
              <View style={styles.calendarGrid}>
                {calendarCells.map((cell) => {
                  const isSelected = cell.date === selectedDate;
                  return (
                    <Pressable
                      key={cell.key}
                      style={[
                        styles.calendarCell,
                        !cell.date ? styles.calendarCellDisabled : null,
                        isSelected ? styles.calendarCellActive : null,
                      ]}
                      disabled={!cell.date}
                      onPress={() => cell.date && applyPickedDate(cell.date)}
                    >
                      <ThemedText
                        style={[
                          styles.calendarCellText,
                          !cell.date ? styles.calendarCellTextDisabled : null,
                          isSelected ? styles.calendarCellTextActive : null,
                        ]}
                      >
                        {cell.label}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>
            </GlassCard>
          </Pressable>
        </Pressable>
      </Modal>

      <Modal
        transparent
        visible={Boolean(editComposition)}
        animationType="fade"
        onRequestClose={() => setEditComposition(null)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setEditComposition(null)}>
          <View style={styles.modalCenter}>
            <GlassCard variant="elevated" style={styles.modalCard}>
              <ThemedText type="subtitle">
                Edit entry
              </ThemedText>
              {editComposition ? (
                <View style={styles.formStack}>
                  <View style={styles.inputGroup}>
                    <ThemedText style={styles.inputLabel}>Date</ThemedText>
                    <Pressable
                      style={styles.inputPressable}
                      onPress={() => openDatePicker('editComposition', editComposition.date)}
                    >
                      <ThemedText style={styles.inputText}>
                        {editComposition.date || 'YYYY-MM-DD'}
                      </ThemedText>
                      <Ionicons name="calendar-outline" size={16} color={theme.colors.mutedText} />
                    </Pressable>
                  </View>
                  {compositionKey === 'weight' ? (
                    <View style={styles.inputGroup}>
                      <ThemedText style={styles.inputLabel}>Weight</ThemedText>
                      <View style={styles.inputWithUnit}>
                        <TextInput
                          style={[styles.input, styles.inputField]}
                          value={editComposition.weight}
                          onChangeText={(value) =>
                            setEditComposition((prev) => (prev ? { ...prev, weight: value } : prev))
                          }
                          keyboardType="decimal-pad"
                        />
                        <ThemedText style={styles.unitText}>
                          {settings.units === 'metric' ? 'kg' : 'lbs'}
                        </ThemedText>
                      </View>
                    </View>
                  ) : (
                    <>
                      <View style={styles.inputGroup}>
                        <ThemedText style={styles.inputLabel}>Current weight</ThemedText>
                        <View style={styles.inputPressable}>
                          <ThemedText style={styles.inputText}>
                            {currentWeightLabel}
                          </ThemedText>
                        </View>
                      </View>
                      <View style={styles.inputRow}>
                        <View style={styles.inputGroup}>
                          <ThemedText style={styles.inputLabel}>Waist</ThemedText>
                          <View style={styles.inputWithUnit}>
                            <TextInput
                              style={[styles.input, styles.inputField]}
                              value={editComposition.waist}
                              onChangeText={(value) =>
                                setEditComposition((prev) =>
                                  prev ? { ...prev, waist: value } : prev,
                                )
                              }
                              keyboardType="decimal-pad"
                            />
                            <ThemedText style={styles.unitText}>
                              {settings.measurementUnit === 'cm' ? 'cm' : 'in'}
                            </ThemedText>
                          </View>
                        </View>
                        <View style={styles.inputGroup}>
                          <ThemedText style={styles.inputLabel}>Neck</ThemedText>
                          <View style={styles.inputWithUnit}>
                            <TextInput
                              style={[styles.input, styles.inputField]}
                              value={editComposition.neck}
                              onChangeText={(value) =>
                                setEditComposition((prev) =>
                                  prev ? { ...prev, neck: value } : prev,
                                )
                              }
                              keyboardType="decimal-pad"
                            />
                            <ThemedText style={styles.unitText}>
                              {settings.measurementUnit === 'cm' ? 'cm' : 'in'}
                            </ThemedText>
                          </View>
                        </View>
                      </View>
                      <View style={styles.inputGroup}>
                        <ThemedText style={styles.inputLabel}>Hips</ThemedText>
                        <View style={styles.inputWithUnit}>
                          <TextInput
                            style={[styles.input, styles.inputField]}
                            value={editComposition.hips}
                            onChangeText={(value) =>
                              setEditComposition((prev) =>
                                prev ? { ...prev, hips: value } : prev,
                              )
                            }
                            keyboardType="decimal-pad"
                          />
                          <ThemedText style={styles.unitText}>
                            {settings.measurementUnit === 'cm' ? 'cm' : 'in'}
                          </ThemedText>
                        </View>
                      </View>
                    </>
                  )}
                </View>
              ) : null}
              <View style={styles.modalActions}>
                <Pressable
                  style={styles.modalSecondary}
                  onPress={() => setEditComposition(null)}
                >
                  <ThemedText style={styles.modalSecondaryText}>Cancel</ThemedText>
                </Pressable>
                <PrimaryButton
                  title="Save"
                  onPress={async () => {
                    if (!editComposition) return;
                    const date = editComposition.date.trim();
                    if (!date) return;
                    const toNumber = (val: string) => {
                      const parsed = Number.parseFloat(val);
                      return Number.isNaN(parsed) ? null : parsed;
                    };
                    const weightVal = toNumber(editComposition.weight);
                    const waist = toNumber(editComposition.waist);
                    const neck = toNumber(editComposition.neck);
                    const hips = toNumber(editComposition.hips);
                    const isFemale = (currentUser?.gender || '').toLowerCase().startsWith('f');

                    if (compositionKey === 'weight') {
                      if (weightVal === null) return;
                      await upsertMeasurement({ date, weight: toStorageWeight(weightVal) });
                      setEditComposition(null);
                      return;
                    }

                    if (waist === null || neck === null) return;
                    if (isFemale && hips === null) return;

                    const payload: MeasurementLog = { date };
                    const currentWeight = getCurrentWeight(currentUser);
                    if (typeof currentWeight === 'number') {
                      payload.weight = currentWeight;
                    }
                    payload.waist = toStorageMeasure(waist);
                    payload.neck = toStorageMeasure(neck);
                    if (hips !== null) payload.hips = toStorageMeasure(hips);
                    await upsertMeasurement(payload);
                    const computedBf = computeBodyFat(payload, currentUser, settings);
                    if (typeof computedBf === 'number') {
                      await updateCurrentUser({ bodyFat: computedBf });
                    }
                    setEditComposition(null);
                  }}
                />
              </View>
            </GlassCard>
          </View>
        </Pressable>
      </Modal>

      <Modal
        transparent
        visible={Boolean(editMeasurements)}
        animationType="fade"
        onRequestClose={() => setEditMeasurements(null)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setEditMeasurements(null)}>
          <View style={styles.modalCenter}>
            <GlassCard variant="elevated" style={styles.modalCard}>
              <ThemedText type="subtitle">Edit measurements</ThemedText>
              {editMeasurements ? (
                <View style={styles.formStack}>
                  <View style={styles.inputGroup}>
                    <ThemedText style={styles.inputLabel}>Date</ThemedText>
                    <Pressable
                      style={styles.inputPressable}
                      onPress={() => openDatePicker('editMeasurement', editMeasurements.date)}
                    >
                      <ThemedText style={styles.inputText}>
                        {editMeasurements.date || 'YYYY-MM-DD'}
                      </ThemedText>
                      <Ionicons name="calendar-outline" size={16} color={theme.colors.mutedText} />
                    </Pressable>
                  </View>
                  <View style={styles.inputGrid}>
                    <View style={styles.inputGroup}>
                      <ThemedText style={styles.inputLabel}>
                        {labelFromKey(measurementKey)}
                      </ThemedText>
                      <View style={styles.inputWithUnit}>
                        <TextInput
                          style={[styles.input, styles.inputField]}
                          value={editMeasurements.values[measurementKey]}
                          onChangeText={(value) =>
                            setEditMeasurements((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    values: { ...prev.values, [measurementKey]: value },
                                  }
                                : prev,
                            )
                          }
                          keyboardType="decimal-pad"
                        />
                        <ThemedText style={styles.unitText}>
                          {settings.measurementUnit === 'cm' ? 'cm' : 'in'}
                        </ThemedText>
                      </View>
                    </View>
                  </View>
                </View>
              ) : null}
              <View style={styles.modalActions}>
                <Pressable
                  style={styles.modalSecondary}
                  onPress={() => setEditMeasurements(null)}
                >
                  <ThemedText style={styles.modalSecondaryText}>Cancel</ThemedText>
                </Pressable>
                <PrimaryButton
                  title="Save"
                  onPress={async () => {
                    if (!editMeasurements) return;
                    const date = editMeasurements.date.trim();
                    if (!date) return;
                    const toNumber = (val: string) => {
                      const parsed = Number.parseFloat(val);
                      return Number.isNaN(parsed) ? null : parsed;
                    };
                    const values = editMeasurements.values;
                    const selectedValue = toNumber(values[measurementKey]);
                    if (selectedValue === null) return;
                    await upsertMeasurement({
                      date,
                      [measurementKey]: toStorageMeasure(selectedValue),
                    });
                    setEditMeasurements(null);
                  }}
                />
              </View>
            </GlassCard>
          </View>
        </Pressable>
      </Modal>
    </Screen>
  );
}

type CalendarCell = { key: string; label: string; date: string | null };

function buildCalendarGrid(year: number, month: number): CalendarCell[] {
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;
  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i += 1) {
    const dayNumber = i - firstDay + 1;
    if (dayNumber < 1 || dayNumber > daysInMonth) {
      cells.push({ key: `${year}-${month}-${i}`, label: '', date: null });
      continue;
    }
    const date = formatISODate(year, month + 1, dayNumber);
    cells.push({ key: date, label: String(dayNumber), date });
  }
  return cells;
}

function parseISODate(value: string | undefined): Date | null {
  if (!value) return null;
  const parts = value.split('-').map((part) => Number.parseInt(part, 10));
  if (parts.length !== 3) return null;
  const [year, month, day] = parts;
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

function addMonths(date: Date, delta: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + delta, 1);
}

function formatMonthLabel(date: Date): string {
  const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  return `${months[date.getMonth()]} ${date.getFullYear()}`;
}

function formatISODate(year: number, month: number, day: number): string {
  const yyyy = String(year).padStart(4, '0');
  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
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

function computeBodyFat(
  entry: MeasurementLog,
  user: User | null,
  settings: { measurementUnit: string },
): number | null {
  if (!user) return null;
  const gender = (user.gender || '').toLowerCase();
  const feet = typeof user.heightFeet === 'number' ? user.heightFeet : null;
  const inches = typeof user.heightInches === 'number' ? user.heightInches : null;
  const heightIn = feet !== null ? feet * 12 + (inches ?? 0) : inches ?? null;
  if (!heightIn || Number.isNaN(heightIn)) return null;
  const waistIn = entry.waist;
  const neckIn = entry.neck;
  const hipsIn = entry.hips;
  if (!heightIn || typeof waistIn !== 'number' || typeof neckIn !== 'number') return null;

  const useMetric = settings.measurementUnit === 'cm';
  const heightCm = heightIn * 2.54;
  const waistCm = waistIn * 2.54;
  const neckCm = neckIn * 2.54;
  const hipsCm = typeof hipsIn === 'number' ? hipsIn * 2.54 : null;

  if (gender.startsWith('f') || gender === 'female') {
    if (useMetric) {
      if (hipsCm === null) return null;
      const denom =
        1.29579 - 0.35004 * Math.log10(waistCm + hipsCm - neckCm) + 0.221 * Math.log10(heightCm);
      if (denom <= 0) return null;
      return 495 / denom - 450;
    }
    if (typeof hipsIn !== 'number') return null;
    if (waistIn + hipsIn - neckIn <= 0) return null;
    return (
      163.205 * Math.log10(waistIn + hipsIn - neckIn) -
      97.684 * Math.log10(heightIn) -
      78.387
    );
  }
  if (useMetric) {
    if (waistCm - neckCm <= 0) return null;
    const denom =
      1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm);
    if (denom <= 0) return null;
    return 495 / denom - 450;
  }
  if (waistIn - neckIn <= 0) return null;
  return 86.01 * Math.log10(waistIn - neckIn) - 70.041 * Math.log10(heightIn) + 36.76;
}

function getCurrentWeight(user: User | null): number | null {
  if (!user) return null;
  const entries = Array.isArray(user.measurementLogs) ? user.measurementLogs : [];
  const latest = sortByDateDesc(entries).find((entry) => typeof entry.weight === 'number');
  if (latest && typeof latest.weight === 'number') return latest.weight;
  return typeof user.startWeight === 'number' ? user.startWeight : null;
}

function formatCurrentWeight(
  user: User | null,
  settings: { units: string; weightPrecision: number },
): string {
  const weight = getCurrentWeight(user);
  if (typeof weight !== 'number') return '-';
  return formatWeight(weight, settings);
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
  settings: { units: Units },
  formatDate: (date: string) => string,
): {
  sessions: number;
  minutesText: string;
  distanceLabel: string;
  distanceText: string;
  bestSessionText: string;
  latestText: string;
  consistencyText: string;
  rows: CardioRow[];
} {
  const logs = Array.isArray(user?.logs) ? user.logs : [];
  const sorted = [...logs].sort((a, b) => (a.date > b.date ? 1 : -1));
  const anchorDate = sorted.length ? sorted[sorted.length - 1].date : null;
  const anchor = anchorDate ? new Date(anchorDate) : new Date();
  const cutoff = new Date(anchor);
  cutoff.setDate(cutoff.getDate() - 28);

  let sessions = 0;
  let totalMinutes = 0;
  let totalDistance = 0;
  let totalSteps = 0;
  let bestMinutes = 0;
  let bestDistance = 0;
  let bestSteps = 0;
  let latestDate = '';
  let latestMinutes = 0;
  let latestDistance = 0;
  let latestSteps = 0;
  let bestPace = 0;
  let hasBestPace = false;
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
    let logSteps = 0;
    worksets.forEach((set) => {
      if (set.type !== 'cardio') return;
      const minutes = Number(set.durationMinutes) || 0;
      const distance = Number(set.distance) || 0;
      if (minutes <= 0) return;
      const label = set.exercise || 'Cardio';
      if (distance > 0 && shouldCountDistance(set.exerciseId)) {
        const pace = minutes / distance;
        if (!hasBestPace || pace < bestPace) {
          bestPace = pace;
          hasBestPace = true;
          bestPaceLabel = label;
          bestPaceDate = log.date;
        }
      } else if (distance > 0) {
        logSteps += Math.round(distance);
        totalSteps += Math.round(distance);
      }
      logMinutes += minutes;
      totalMinutes += minutes;
      if (distance > 0 && shouldCountDistance(set.exerciseId)) {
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
        bestSteps = logSteps;
        longestLabel = worksets.find((set) => set.type === 'cardio')?.exercise || 'Cardio';
        longestDate = log.date;
      }
      if (!latestDate || log.date > latestDate) {
        latestDate = log.date;
        latestMinutes = logMinutes;
        latestDistance = logDistance;
        latestSteps = logSteps;
      }
    }
  });

  const minutesText = sessions ? formatDurationMinutes(totalMinutes) : '-';
  const distanceLabel = totalDistance > 0 ? 'Distance' : totalSteps > 0 ? 'Steps' : 'Distance';
  const distanceText =
    totalDistance > 0
      ? formatCardioDistance(totalDistance, undefined, settings.units)
      : totalSteps > 0
        ? formatCardioDistance(totalSteps, 'stair_climber', settings.units)
        : '-';
  const bestSessionDistance =
    bestDistance > 0
      ? formatCardioDistance(bestDistance, undefined, settings.units)
      : bestSteps > 0
        ? formatCardioDistance(bestSteps, 'stair_climber', settings.units)
        : '';
  const bestSessionText =
    bestMinutes > 0
      ? `${formatDurationMinutes(bestMinutes)}${bestSessionDistance ? ` - ${bestSessionDistance}` : ''}`
      : '-';
  const latestDistanceText =
    latestDistance > 0
      ? formatCardioDistance(latestDistance, undefined, settings.units)
      : latestSteps > 0
        ? formatCardioDistance(latestSteps, 'stair_climber', settings.units)
        : '';
  const latestText = latestDate
    ? `${formatDate(latestDate)} - ${formatDurationMinutes(latestMinutes)}${
        latestDistanceText ? ` - ${latestDistanceText}` : ''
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
  const trend = `${delta >= 0 ? '+' : ''}${deltaPct}% (${formatDurationMinutes(
    totalMinutes,
  )} vs ${formatDurationMinutes(minutesPrev)})`;

  const distanceUnit = settings.units === 'metric' ? 'km' : 'mi';
  const paceText = hasBestPace ? `${bestPace.toFixed(1)} min/${distanceUnit}` : '-';
  const paceDetail = hasBestPace
    ? `${bestPaceLabel} - ${formatDate(bestPaceDate)}`
    : 'Add distance to calculate pace.';
  const longestBest =
    bestMinutes > 0 ? bestSessionText : '-';
  const longestDetail = longestLabel ? `${longestLabel} - ${formatDate(longestDate)}` : '-';

  return {
    sessions,
    minutesText,
    distanceLabel,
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
  segmentedInline: {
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
  formStack: {
    gap: theme.spacing.sm,
  },
  inputRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  inputGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  inputGroup: {
    flex: 1,
    minWidth: 140,
    gap: theme.spacing.xs,
  },
  inputLabel: {
    color: theme.colors.mutedText,
    fontSize: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(61, 79, 150, 0.9)',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    color: theme.colors.text,
    backgroundColor: 'rgba(6, 11, 28, 0.96)',
    flex: 1,
  },
  inputPressable: {
    borderWidth: 1,
    borderColor: 'rgba(61, 79, 150, 0.9)',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: 'rgba(6, 11, 28, 0.96)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputText: {
    color: theme.colors.text,
    fontSize: 14,
    fontFamily: 'Outfit-Medium',
  },
  inputField: {
    flex: 1,
    paddingRight: theme.spacing.sm,
  },
  inputWithUnit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  unitText: {
    color: theme.colors.mutedText,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
    minWidth: 32,
    textAlign: 'right',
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
  entryIconButton: {
    width: 36,
    height: 36,
    borderWidth: 1,
    borderColor: 'rgba(90, 118, 255, 0.4)',
    borderRadius: theme.radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(30, 38, 70, 0.7)',
  },
  entryIconDanger: {
    borderColor: 'rgba(255, 75, 106, 0.6)',
    backgroundColor: 'rgba(45, 10, 20, 0.7)',
  },
  chartBars: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
    paddingBottom: theme.spacing.xs,
    alignItems: 'flex-end',
  },
  chartBarItem: {
    width: 78,
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  chartBarTrack: {
    width: '100%',
    height: 120,
    borderRadius: 12,
    backgroundColor: 'rgba(8, 12, 26, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(90, 118, 255, 0.2)',
    justifyContent: 'flex-end',
    padding: 4,
  },
  chartBarFill: {
    width: '100%',
    borderRadius: 10,
    backgroundColor: theme.colors.accentBlue,
  },
  chartLabel: {
    fontSize: 10,
    color: theme.colors.mutedText,
    textAlign: 'center',
  },
  chartValue: {
    fontSize: 11,
    color: theme.colors.text,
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
  cardioRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    backgroundColor: 'rgba(12, 18, 38, 0.9)',
  },
  cardioCell: {
    color: theme.colors.text,
    fontSize: 12,
    flexShrink: 1,
  },
  cardioCellMetric: {
    flexBasis: '30%',
    flexGrow: 1,
  },
  cardioCellBest: {
    flexBasis: '25%',
    flexGrow: 1,
    textAlign: 'left',
  },
  cardioCellDetails: {
    flexBasis: '45%',
    flexGrow: 2,
  },
  datePickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  navArrow: {
    width: 32,
    height: 32,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: theme.colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(12, 18, 40, 0.7)',
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.sm,
  },
  weekLabel: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    color: theme.colors.mutedText,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: theme.spacing.sm,
  },
  calendarCell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(90, 118, 255, 0.2)',
    backgroundColor: 'rgba(8, 12, 26, 0.6)',
    marginBottom: theme.spacing.xs,
  },
  calendarCellDisabled: {
    borderColor: 'rgba(90, 118, 255, 0.1)',
    backgroundColor: 'rgba(8, 12, 26, 0.3)',
  },
  calendarCellActive: {
    borderColor: theme.colors.accentTeal,
    backgroundColor: 'rgba(124, 255, 196, 0.12)',
  },
  calendarCellText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  calendarCellTextDisabled: {
    color: 'rgba(245, 247, 255, 0.2)',
  },
  calendarCellTextActive: {
    color: theme.colors.accentTeal,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    padding: theme.spacing.lg,
  },
  modalCenter: {
    width: '100%',
  },
  modalCard: {
    gap: theme.spacing.md,
  },
  modalActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  modalSecondary: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingVertical: theme.spacing.xs + 4,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: 'rgba(12, 18, 40, 0.7)',
  },
  modalSecondaryText: {
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
    color: theme.colors.text,
  },
});










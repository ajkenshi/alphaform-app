import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import type { Units, WorkoutLog, Workset, WorksetCardio } from '@/core/models';
import { getExerciseNameForUser } from '@/core/exerciseLibrary';
import { getExerciseMedia, MEDIA_ENABLED } from '@/core/exerciseMedia';
import { formatDateDisplay, sortByDateDesc } from '@/core/date';
import { formatCardioDistance, formatDurationMinutes } from '@/core/cardio';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { ConfirmModal } from '@/ui/ConfirmModal';
import { StaticTabBar } from '@/ui/StaticTabBar';
import { ExerciseMediaDrawer } from '@/ui/ExerciseMediaDrawer';

type GroupedWorksets = Record<string, Record<string, Workset[]>>;

type MonthBucket = {
  key: string;
  label: string;
  logs: WorkoutLog[];
};

type YearBucket = {
  year: string;
  months: MonthBucket[];
};

const MONTH_LABELS = [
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

export default function WorkoutHistoryScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const deleteWorkoutLog = useAppStore((state) => state.deleteWorkoutLog);
  const toggleFavoriteExercise = useAppStore((state) => state.toggleFavoriteExercise);
  const settings = useAppStore((state) => state.data.settings);
  const user = useCurrentUser();
  const favoriteExerciseIds = MEDIA_ENABLED ? user?.favoriteExerciseIds ?? [] : [];

  const logs = useMemo(() => {
    if (!user?.logs) return [];
    return sortByDateDesc(user.logs);
  }, [user?.logs]);

  const grouped = useMemo<YearBucket[]>(() => {
    const map = new Map<string, Map<string, WorkoutLog[]>>();
    logs.forEach((log) => {
      const year = log.date.slice(0, 4);
      const monthKey = log.date.slice(0, 7);
      if (!map.has(year)) map.set(year, new Map());
      const monthMap = map.get(year);
      if (!monthMap) return;
      if (!monthMap.has(monthKey)) monthMap.set(monthKey, []);
      monthMap.get(monthKey)?.push(log);
    });

    const years = Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([year, monthMap]) => {
        const months = Array.from(monthMap.entries())
          .sort((a, b) => b[0].localeCompare(a[0]))
          .map(([key, monthLogs]) => ({
            key,
            label: formatMonthLabel(key),
            logs: sortByDateDesc(monthLogs),
          }));
        return { year, months };
      });

    return years;
  }, [logs]);

  const [expandedYear, setExpandedYear] = useState<string | null>(null);
  const [expandedMonth, setExpandedMonth] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [confirmDate, setConfirmDate] = useState<string | null>(null);
  const [mediaPreview, setMediaPreview] = useState<{
    id?: string;
    name: string;
    groupKey?: string;
  } | null>(null);

  useEffect(() => {
    if (!logs.length) {
      setExpandedYear(null);
      setExpandedMonth(null);
      setSelectedDate(null);
      return;
    }
    if (!selectedDate || !logs.find((log) => log.date === selectedDate)) {
      const first = logs[0];
      setSelectedDate(first.date);
      setExpandedYear(first.date.slice(0, 4));
      setExpandedMonth(first.date.slice(0, 7));
    }
  }, [logs, selectedDate]);

  const selectedLog = logs.find((log) => log.date === selectedDate) || null;

  const groupedWorksets = useMemo(() => {
    if (!selectedLog?.worksets) return {};
    return selectedLog.worksets.reduce<GroupedWorksets>((acc, workset) => {
      const groupKey = workset.group || 'other';
      const exerciseKey = workset.exerciseId || workset.exercise;
      if (!acc[groupKey]) acc[groupKey] = {};
      if (!acc[groupKey][exerciseKey]) acc[groupKey][exerciseKey] = [];
      acc[groupKey][exerciseKey].push(workset);
      return acc;
    }, {});
  }, [selectedLog]);

  const handleDelete = (date: string) => {
    setConfirmDate(date);
  };

  const handleOpenMedia = (exerciseId?: string, fallbackName?: string, groupKey?: string) => {
    if (!exerciseId && !fallbackName) return;
    if (!MEDIA_ENABLED) return;
    const resolvedName =
      (exerciseId && getExerciseNameForUser(exerciseId, user?.customExercises)) ||
      fallbackName ||
      exerciseId ||
      'Exercise';
    setMediaPreview({ id: exerciseId, name: resolvedName, groupKey });
  };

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
      scroll
      floatingFooter={<StaticTabBar />}
    >
      <View style={styles.topRow}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <ThemedText style={styles.backButtonText}>Back</ThemedText>
        </Pressable>
      </View>

      <GlassCard variant="elevated">
        <View style={styles.headerRow}>
          <View>
            <ThemedText type="title">History</ThemedText>
            <ThemedText style={styles.mutedText}>Routines</ThemedText>
          </View>
          <Pill variant="neutral" style={styles.badgeSoft}>
            <ThemedText style={styles.badgeText}>Routines</ThemedText>
          </Pill>
        </View>

        {!user ? (
          <ThemedText style={styles.mutedText}>Create a user first.</ThemedText>
        ) : !grouped.length ? (
          <ThemedText style={styles.mutedText}>No workouts logged yet.</ThemedText>
        ) : (
          <View style={styles.historyList}>
            {grouped.map((year) => {
              const yearExpanded = expandedYear === year.year;
              return (
                <View key={year.year} style={styles.yearBlock}>
                  <Pressable
                    onPress={() => {
                      setExpandedYear(yearExpanded ? null : year.year);
                      if (!yearExpanded && year.months[0]) {
                        setExpandedMonth(year.months[0].key);
                      }
                    }}
                  >
                    <Pill variant="neutral" style={styles.yearChip}>
                      <ThemedText style={styles.badgeText}>{year.year}</ThemedText>
                    </Pill>
                  </Pressable>

                  {yearExpanded ? (
                    <View style={styles.monthBlock}>
                      {year.months.map((month) => {
                        const monthExpanded = expandedMonth === month.key;
                        return (
                          <View key={month.key} style={styles.monthSection}>
                            <Pressable
                              onPress={() =>
                                setExpandedMonth(monthExpanded ? null : month.key)
                              }
                            >
                              <Pill variant="neutral" style={styles.monthChip}>
                                <ThemedText style={styles.badgeText}>{month.label}</ThemedText>
                              </Pill>
                            </Pressable>

                            {monthExpanded ? (
                              <View style={styles.logList}>
                                {month.logs.map((log) => {
                                  const isSelected = log.date === selectedDate;
                                  return (
                                    <View key={log.date} style={styles.logRow}>
                                      <Pressable
                                        style={[
                                          styles.logButton,
                                          isSelected ? styles.logButtonActive : null,
                                        ]}
                                        onPress={() => setSelectedDate(log.date)}
                                      >
                                        <ThemedText type="defaultSemiBold">
                                          {formatDateDisplay(log.date, settings)} -{' '}
                                          {formatWorkoutTitle(log)}
                                        </ThemedText>
                                        <ThemedText style={styles.mutedText}>
                                          {log.worksets.length} sets -{' '}
                                          {formatWeight(sumVolume(log.worksets), settings)} volume
                                        </ThemedText>
                                      </Pressable>
                                      <View style={styles.rowActions}>
                                        <Pressable
                                          style={styles.iconButton}
                                          onPress={() =>
                                            router.push({
                                              pathname: '/workout/edit',
                                              params: { date: log.date },
                                            })
                                          }
                                          accessibilityLabel="Edit workout"
                                        >
                                          <Ionicons
                                            name="pencil-outline"
                                            size={16}
                                            color={theme.colors.accentTeal}
                                          />
                                        </Pressable>
                                        <Pressable
                                          style={[styles.iconButton, styles.iconButtonDanger]}
                                          onPress={() => handleDelete(log.date)}
                                          accessibilityLabel="Delete workout"
                                        >
                                          <Ionicons
                                            name="trash-outline"
                                            size={16}
                                            color={theme.colors.danger}
                                          />
                                        </Pressable>
                                      </View>
                                    </View>
                                  );
                                })}
                              </View>
                            ) : null}
                          </View>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              );
            })}
          </View>
        )}
      </GlassCard>

      <GlassCard>
        <View style={styles.detailHeader}>
          <ThemedText type="subtitle">History</ThemedText>
          <ThemedText style={styles.mutedText}>
            {selectedLog ? formatDateDisplay(selectedLog.date, settings) : 'Select a workout'}
          </ThemedText>
        </View>
        {!selectedLog ? (
          <ThemedText style={styles.mutedText}>Select a workout to see details.</ThemedText>
        ) : (
          <View style={styles.detailBody}>
            <ThemedText type="defaultSemiBold">
              {formatDateDisplay(selectedLog.date, settings)} - {formatWorkoutTitle(selectedLog)}
            </ThemedText>
            {Object.entries(groupedWorksets).map(([group, exercises]) => (
              <View key={group} style={styles.detailGroup}>
                <ThemedText style={styles.groupLabel}>{formatLabel(group)}</ThemedText>
                {Object.entries(exercises).map(([exerciseId, sets]) => (
                    <Pressable
                      key={exerciseId}
                      style={styles.exerciseBlock}
                      onPress={
                        MEDIA_ENABLED
                          ? () =>
                              handleOpenMedia(
                                exerciseId,
                                sets[0]?.exercise || exerciseId,
                                sets[0]?.group || group,
                              )
                          : undefined
                      }
                    >
                      <View style={styles.exerciseHeader}>
                        <ThemedText type="defaultSemiBold">
                          {sets[0]?.exercise || exerciseId}
                        </ThemedText>
                      {MEDIA_ENABLED && exerciseId && favoriteExerciseIds.includes(exerciseId) ? (
                        <Pill variant="outline" style={styles.favoriteBadge}>
                          <ThemedText style={styles.favoriteBadgeText}>Pinned</ThemedText>
                        </Pill>
                      ) : null}
                    </View>
                    {sets.map((set, index) => {
                      const setIndex = index + 1;
                      return (
                        <ThemedText key={`${exerciseId}-${index}`} style={styles.setLine}>
                          {set.type === 'cardio'
                            ? formatCardioLine(set as WorksetCardio, settings, setIndex)
                            : `${setIndex} reps x ${formatWeight(set.weight, settings)}`}
                        </ThemedText>
                      );
                    })}
                  </Pressable>
                ))}
              </View>
            ))}
          </View>
        )}
      </GlassCard>
      <ConfirmModal
        visible={Boolean(confirmDate)}
        title="Delete workout?"
        message="This will remove the workout log."
        confirmText="Delete"
        onConfirm={async () => {
          if (!confirmDate) return;
          await deleteWorkoutLog(confirmDate);
          setConfirmDate(null);
        }}
        onCancel={() => setConfirmDate(null)}
      />
      {MEDIA_ENABLED ? (
        <ExerciseMediaDrawer
          visible={Boolean(mediaPreview)}
          exerciseName={mediaPreview?.name ?? ''}
          groupLabel={mediaPreview?.groupKey ? formatLabel(mediaPreview.groupKey) : undefined}
          media={mediaPreview?.id ? getExerciseMedia(mediaPreview.id) : null}
          isFavorite={mediaPreview?.id ? favoriteExerciseIds.includes(mediaPreview.id) : false}
          onToggleFavorite={
            mediaPreview?.id
              ? () => {
                  const id = mediaPreview.id;
                  if (id) toggleFavoriteExercise(id);
                }
              : undefined
          }
          onClose={() => setMediaPreview(null)}
        />
      ) : null}
    </Screen>
  );
}

function formatMonthLabel(monthKey: string): string {
  const [, month] = monthKey.split('-');
  const idx = Number(month) - 1;
  const label = MONTH_LABELS[idx] ?? month;
  return `${label} ${monthKey.slice(0, 4)}`;
}

function formatLabel(value: string): string {
  return value
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatWorkoutTitle(log: WorkoutLog): string {
  if (log.name) return log.name;
  const groups = new Set<string>();
  log.worksets.forEach((workset) => {
    if (!workset.group) return;
    groups.add(formatLabel(workset.group));
  });
  return groups.size ? Array.from(groups).join(' - ') : 'Workout';
}

function formatWeight(value: number, settings: { units: Units; weightPrecision: number }): string {
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  if (settings.units === 'metric') {
    return `${(value * 0.45359237).toFixed(precision)} kg`;
  }
  return `${value.toFixed(precision)} lbs`;
}

function formatCardioLine(
  set: WorksetCardio,
  settings: { units: Units },
  setIndex: number,
): string {
  const durationLabel = formatDurationMinutes(set.durationMinutes);
  const distanceValue = typeof set.distance === 'number' ? set.distance : null;
  const distanceLabel =
    distanceValue !== null && distanceValue > 0
      ? formatCardioDistance(distanceValue, set.exerciseId, settings.units)
      : '';
  if (!distanceLabel) {
    return `Set ${setIndex}: ${durationLabel}`;
  }
  return `Set ${setIndex}: ${durationLabel} - ${distanceLabel}`;
}

function sumVolume(worksets: Workset[]): number {
  return worksets.reduce((sum, set) => {
    if (set.type === 'cardio') return sum;
    const reps = typeof set.reps === 'number' ? set.reps : 0;
    const weight = typeof set.weight === 'number' ? set.weight : 0;
    return sum + reps * weight;
  }, 0);
}

const styles = StyleSheet.create({
  topRow: {
    alignItems: 'flex-end',
    marginBottom: theme.spacing.sm,
  },
  backButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
  backButtonText: {
    color: theme.colors.mutedText,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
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
  historyList: {
    marginTop: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  yearBlock: {
    gap: theme.spacing.sm,
  },
  yearChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing.md,
  },
  monthBlock: {
    gap: theme.spacing.sm,
    paddingLeft: theme.spacing.sm,
  },
  monthSection: {
    gap: theme.spacing.sm,
  },
  monthChip: {
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing.md,
  },
  logList: {
    gap: theme.spacing.sm,
    paddingLeft: theme.spacing.sm,
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  logButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm,
    gap: theme.spacing.xs,
    backgroundColor: 'rgba(8, 12, 30, 0.55)',
  },
  logButtonActive: {
    borderColor: theme.colors.accentTeal,
  },
  rowActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  iconButton: {
    borderWidth: 1,
    borderColor: 'rgba(124, 255, 196, 0.35)',
    borderRadius: 999,
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 14, 35, 0.65)',
  },
  iconButtonDanger: {
    borderColor: 'rgba(255, 75, 106, 0.45)',
    backgroundColor: 'rgba(255, 75, 106, 0.1)',
  },
  detailHeader: {
    marginBottom: theme.spacing.sm,
  },
  detailBody: {
    gap: theme.spacing.sm,
  },
  detailGroup: {
    gap: theme.spacing.xs,
  },
  groupLabel: {
    color: theme.colors.mutedText,
    fontSize: 12,
  },
  exerciseBlock: {
    gap: theme.spacing.xs,
    paddingLeft: theme.spacing.sm,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  favoriteBadge: {
    borderColor: 'rgba(90,118,255,0.35)',
    backgroundColor: 'rgba(20,27,60,0.6)',
  },
  favoriteBadgeText: {
    color: theme.colors.accentTeal,
    fontSize: 11,
    fontFamily: 'Outfit-Medium',
  },
  setLine: {
    color: theme.colors.mutedText,
    fontSize: 12,
  },
  mutedText: {
    color: theme.colors.mutedText,
  },
});

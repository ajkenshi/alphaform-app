import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { formatDateDisplay, sortByDateDesc } from '@/core/date';
import { computeStrengthMetrics } from '@/core/strength';
import type { WorksetStrength, WorkoutLog } from '@/core/models';
import { ConfirmModal } from '@/ui/ConfirmModal';

export default function DashboardScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const settings = useAppStore((state) => state.data.settings);
  const user = useCurrentUser();
  const strengthMetrics = computeStrengthMetrics(user);
  const [goalModalVisible, setGoalModalVisible] = useState(false);
  const [goalModalKey, setGoalModalKey] = useState<string | null>(null);
  const measurementCount = Array.isArray(user?.measurementLogs) ? user?.measurementLogs.length : 0;

  const currentWeight = getCurrentWeight(user);

  useEffect(() => {
    const checkGoalReached = async () => {
      if (!user || typeof user.goalWeight !== 'number' || !user.goalMode) return;
      const hasMeasurements = measurementCount > 0;
      if (!hasMeasurements) return;
      const weight = currentWeight;
      if (typeof weight !== 'number') return;
      const reached =
        user.goalMode === 'lose' ? weight <= user.goalWeight : weight >= user.goalWeight;
      if (!reached) return;
      const key = `AF_GOAL_REACHED_${user.id}_${user.goalWeight}`;
      const seen = await AsyncStorage.getItem(key);
      if (!seen) {
        setGoalModalKey(key);
        setGoalModalVisible(true);
      }
    };
    void checkGoalReached();
  }, [user, measurementCount, currentWeight]);

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Loading dashboard...</ThemedText>
      </Screen>
    );
  }

  const recentLogs = user?.logs ? sortByDateDesc(user.logs).slice(0, 5) : [];
  const weightUnit = settings.units === 'metric' ? 'kg' : 'lbs';
  const formattedWeight =
    typeof currentWeight === 'number'
      ? formatWeight(currentWeight, settings)
      : `- ${weightUnit}`;
  const goalWeight =
    typeof user?.goalWeight === 'number' ? formatWeight(user.goalWeight, settings) : `- ${weightUnit}`;
  const { insights, prTimeline } = buildInsights(user, settings);

  const dismissGoalModal = async () => {
    if (goalModalKey) {
      await AsyncStorage.setItem(goalModalKey, '1');
    }
    setGoalModalVisible(false);
  };

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      onNewPress={() => router.push('/workout/new' as const)}
    >
      <ThemedText type="title">Dashboard</ThemedText>

      <GlassCard variant="elevated">
        <View style={styles.cardHeaderInline}>
          <View>
            <ThemedText type="subtitle">Profile</ThemedText>
            <ThemedText style={styles.mutedText}>Quick summary of your character</ThemedText>
          </View>
        </View>

        <View style={styles.profileMain}>
          <View style={styles.profileIdentityChip}>
            <ThemedText type="defaultSemiBold" style={styles.profileName}>
              {user?.name || 'Unnamed'}
            </ThemedText>
            <ThemedText style={styles.profileMeta}>
              {user?.age ? `${user.age} years` : '-'} - {formatHeight(user)}
              </ThemedText>
              <ThemedText style={styles.profileMeta}>
              Body fat:{' '}
                <ThemedText style={styles.mutedText}>
                  {typeof user?.bodyFat === 'number' ? `${user.bodyFat.toFixed(1)}%` : '-'}
                </ThemedText>
              </ThemedText>
          </View>
          <View style={styles.profileWeightChip}>
            <ThemedText style={styles.labelSmall}>Current weight</ThemedText>
            <ThemedText style={styles.profileWeight}>{formattedWeight}</ThemedText>
            <ThemedText style={styles.labelSmall}>Goal: {goalWeight}</ThemedText>
          </View>
        </View>
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeaderInline}>
          <View>
            <ThemedText type="subtitle">Strength score</ThemedText>
          <ThemedText style={styles.mutedText}>How is your overall strength</ThemedText>
          </View>
          <Pill variant="active" style={styles.badgeAccent}>
            <ThemedText style={styles.badgeAccentText}>{strengthMetrics.overall.tier}</ThemedText>
          </Pill>
        </View>
        <ThemedText style={styles.strengthLabel}>
          {strengthMetrics.overall.tier.toUpperCase()} - FULL BODY
        </ThemedText>
        <ThemedText style={styles.mutedText}>
          You are just getting started. Focus on consistency.
        </ThemedText>
        <View style={styles.projectionTrack}>
          <View
            style={[
              styles.projectionHighlight,
              { width: `${strengthMetrics.overall.score}%` },
            ]}
          />
        </View>
        <ThemedText style={styles.accentText}>
          If you keep your current pace you could reach: ADVANCED
        </ThemedText>
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeaderInline}>
          <View>
            <ThemedText type="subtitle">Insights</ThemedText>
            <ThemedText style={styles.mutedText}>Quick trend highlights</ThemedText>
          </View>
          <Pill variant="neutral" style={styles.badgeSoft}>
            <ThemedText style={styles.badgeText}>Last 6 wks</ThemedText>
          </Pill>
        </View>
        {insights.length === 0 ? (
          <ThemedText style={styles.mutedText}>Log more workouts to unlock insights.</ThemedText>
        ) : (
          <View style={styles.insightGrid}>
            {insights.map((insight) => (
              <View key={insight.label} style={styles.insightCard}>
                <Pill variant="active" style={styles.insightBadge}>
                  <ThemedText style={styles.insightBadgeText}>{insight.deltaLabel}</ThemedText>
                </Pill>
                <ThemedText type="defaultSemiBold">{insight.label}</ThemedText>
                <ThemedText style={styles.mutedText}>{insight.detail}</ThemedText>
              </View>
            ))}
          </View>
        )}
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeaderInline}>
          <View>
            <ThemedText type="subtitle">Recent activity</ThemedText>
            <ThemedText style={styles.mutedText}>Your latest workout sessions</ThemedText>
          </View>
          <Pill variant="neutral" style={styles.badgeSoft}>
            <ThemedText style={styles.badgeText}>Timeline</ThemedText>
          </Pill>
        </View>

        {recentLogs.length === 0 ? (
          <ThemedText style={styles.mutedText}>No workouts yet.</ThemedText>
        ) : (
          recentLogs.map((log, index) => {
            const volume = computeWorkoutVolume(log);
            const isLast = index === recentLogs.length - 1;
            return (
              <View key={log.date} style={styles.activityRow}>
                <View style={styles.timelineMarker}>
                  <View
                    style={[
                      styles.activityDot,
                      index === 0 ? styles.activityDotActive : styles.activityDotMuted,
                    ]}
                  />
                  {!isLast ? <View style={styles.timelineLine} /> : null}
                </View>
                <View style={styles.activityContent}>
                  <ThemedText type="defaultSemiBold">
                    {formatDateDisplay(log.date, settings)} - {log.name || 'Workout'}
                  </ThemedText>
                  <ThemedText style={styles.mutedText}>
                    {log.worksets.length} sets - {formatWeight(volume, settings)} volume
                  </ThemedText>
                </View>
              </View>
            );
          })
        )}
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeaderInline}>
          <View>
            <ThemedText type="subtitle">PR timeline</ThemedText>
            <ThemedText style={styles.mutedText}>Personal records as you progress</ThemedText>
          </View>
        </View>
        {prTimeline.length === 0 ? (
          <ThemedText style={styles.mutedText}>No personal records yet—keep logging.</ThemedText>
        ) : (
          prTimeline.slice(0, 5).map((item, index) => {
            const isLast = index === prTimeline.length - 1;
            return (
              <View key={`${item.date}-${item.exercise}`} style={styles.activityRow}>
                <View style={styles.timelineMarker}>
                  <View style={[styles.activityDot, styles.activityDotActive]} />
                  {!isLast ? <View style={styles.timelineLine} /> : null}
                </View>
                <View style={styles.activityContent}>
                  <ThemedText type="defaultSemiBold">
                    {formatDateDisplay(item.date, settings)} — {item.exercise}
                  </ThemedText>
                  <ThemedText style={styles.mutedText}>
                    {item.value} {settings.units === 'metric' ? 'kg est. 1RM' : 'lbs est. 1RM'}
                  </ThemedText>
                </View>
              </View>
            );
          })
        )}
      </GlassCard>
      <ConfirmModal
        visible={goalModalVisible}
        title="Goal unlocked!"
        message="You hit your target weight. Amazing work. Want to lock in a new goal or keep celebrating?"
        confirmText="Set new goal"
        cancelText="Keep celebrating"
        iconName="trophy-outline"
        onCancel={dismissGoalModal}
        onConfirm={async () => {
          await dismissGoalModal();
          router.push('/profile' as const);
        }}
      />
    </Screen>
  );
}

function formatHeight(user: { heightFeet: number | null; heightInches: number | null } | null): string {
  if (!user) return '-';
  const ft = user.heightFeet ?? null;
  const inches = user.heightInches ?? null;
  if (typeof ft === 'number' && typeof inches === 'number') {
    return `${ft}' ${inches}"`;
  }
  return '-';
}

function getCurrentWeight(user: { measurementLogs?: { date: string; weight?: number }[]; startWeight?: number | null } | null): number | null {
  if (!user) return null;
  const entries = Array.isArray(user.measurementLogs) ? user.measurementLogs : [];
  const latest = sortByDateDesc(entries).find((entry) => typeof entry.weight === 'number');
  if (latest && typeof latest.weight === 'number') return latest.weight;
  return typeof user.startWeight === 'number' ? user.startWeight : null;
}

function computeWorkoutVolume(log: { worksets: { type: string; reps?: number; weight?: number }[] }): number {
  return log.worksets.reduce((sum, set) => {
    if (set.type === 'cardio') return sum;
    const reps = typeof set.reps === 'number' ? set.reps : 0;
    const weight = typeof set.weight === 'number' ? set.weight : 0;
    return sum + reps * weight;
  }, 0);
}

function formatWeight(value: number, settings: { units: string; weightPrecision: number }): string {
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  if (settings.units === 'metric') {
    return `${(value * 0.45359237).toFixed(precision)} kg`;
  }
  return `${value.toFixed(precision)} lbs`;
}

function buildInsights(
  user: ReturnType<typeof useCurrentUser>,
  settings: { units: string; weightPrecision: number },
): {
  insights: { label: string; detail: string; deltaLabel: string }[];
  prTimeline: { date: string; exercise: string; value: string }[];
} {
  if (!user || !Array.isArray(user.logs) || user.logs.length === 0) {
    return { insights: [], prTimeline: [] };
  }
  const now = new Date();
  const recentStart = addDays(now, -42);
  const priorStart = addDays(now, -84);
  const recentLogs = user.logs.filter((log) => isWithin(log.date, recentStart, now));
  const priorLogs = user.logs.filter((log) => isWithin(log.date, priorStart, recentStart));
  const bestChestRecent = best1RmForGroup(recentLogs, 'chest');
  const bestChestPrior = best1RmForGroup(priorLogs, 'chest');
  const benchDelta = percentChange(bestChestPrior, bestChestRecent);
  const bestBackRecent = best1RmForGroup(recentLogs, 'back');
  const bestBackPrior = best1RmForGroup(priorLogs, 'back');
  const rowDelta = percentChange(bestBackPrior, bestBackRecent);

  const insights = [];
  if (benchDelta !== null && bestChestRecent > 0) {
    insights.push({
      label: 'Bench 1RM trend',
      detail: `Est. ${formatWeight(bestChestRecent, settings)} now`,
      deltaLabel: deltaLabel(benchDelta),
    });
  }
  if (rowDelta !== null && bestBackRecent > 0) {
    insights.push({
      label: 'Back strength',
      detail: `Est. ${formatWeight(bestBackRecent, settings)} now`,
      deltaLabel: deltaLabel(rowDelta),
    });
  }

  const prTimeline = computePrTimeline(user.logs, settings).slice(0, 5);

  return { insights, prTimeline };
}

function best1RmForGroup(logs: WorkoutLog[], group: WorksetStrength['group']): number {
  let max = 0;
  logs.forEach((log) => {
    log.worksets.forEach((ws) => {
      if (ws.type !== 'strength' || ws.group !== group) return;
      const oneRm = ws.weight * (1 + (ws.reps || 0) / 30);
      if (oneRm > max) max = oneRm;
    });
  });
  return max;
}

function percentChange(prev: number, next: number): number | null {
  if (!prev || prev <= 0) return next > 0 ? 1 : null;
  return (next - prev) / prev;
}

function deltaLabel(delta: number | null): string {
  if (delta === null) return 'New';
  const pct = Math.round(delta * 100);
  if (pct > 0) return `+${pct}%`;
  if (pct < 0) return `${pct}%`;
  return 'Flat';
}

function computePrTimeline(
  logs: WorkoutLog[],
  settings: { units: string; weightPrecision: number },
): { date: string; exercise: string; value: string }[] {
  const sorted = [...logs].sort((a, b) => (a.date > b.date ? 1 : -1));
  const bestByExercise = new Map<string, number>();
  const timeline: { date: string; exercise: string; value: string }[] = [];

  sorted.forEach((log) => {
    log.worksets.forEach((ws) => {
      if (ws.type !== 'strength') return;
      const oneRm = ws.weight * (1 + (ws.reps || 0) / 30);
      const prevBest = bestByExercise.get(ws.exerciseId) ?? 0;
      if (oneRm > prevBest * 1.01) {
        bestByExercise.set(ws.exerciseId, oneRm);
        timeline.push({
          date: log.date,
          exercise: ws.exercise,
          value: formatWeight(oneRm, settings),
        });
      }
    });
  });

  return timeline.reverse();
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function isWithin(dateStr: string, start: Date, end: Date): boolean {
  const date = new Date(dateStr);
  return date >= start && date <= end;
}

const insetShadow = {
  shadowColor: '#000000',
  shadowOpacity: 0.2,
  shadowRadius: 8,
  shadowOffset: { width: 0, height: 4 },
  elevation: 4,
};

const styles = StyleSheet.create({
  cardHeaderInline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  badgeSoft: {
    backgroundColor: 'rgba(20, 27, 60, 0.8)',
  },
  badgeAccent: {
    backgroundColor: 'rgba(124, 255, 196, 0.12)',
    borderColor: 'rgba(124, 255, 196, 0.55)',
  },
  badgeAccentText: {
    color: theme.colors.accentTeal,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  mutedText: {
    color: theme.colors.textSecondary,
  },
  profileMain: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
  },
  profileIdentityChip: {
    flex: 1,
    gap: theme.spacing.xs,
    padding: theme.spacing.md,
    borderRadius: theme.radii.sm,
    backgroundColor: 'rgba(12, 18, 38, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    ...insetShadow,
    overflow: 'hidden',
  },
  profileWeightChip: {
    gap: theme.spacing.xs,
    padding: theme.spacing.md,
    borderRadius: theme.radii.sm,
    backgroundColor: 'rgba(12, 18, 38, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'flex-start',
    ...insetShadow,
    overflow: 'hidden',
  },
  profileName: {
    fontSize: 17,
    fontWeight: '600',
  },
  profileMeta: {
    fontSize: 13,
    color: theme.colors.mutedText,
  },
  labelSmall: {
    fontSize: 12,
    color: theme.colors.mutedText,
  },
  profileWeight: {
    fontSize: 20,
    fontWeight: '600',
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing.sm,
  },
  timelineMarker: {
    width: 16,
    alignItems: 'center',
  },
  timelineLine: {
    width: 2,
    flex: 1,
    marginTop: theme.spacing.xs,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  activityDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    marginTop: theme.spacing.xs,
  },
  activityDotActive: {
    backgroundColor: theme.colors.accentTeal,
  },
  activityDotMuted: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    backgroundColor: 'transparent',
  },
  activityContent: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  insightGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  insightCard: {
    flexBasis: '48%',
    flexGrow: 1,
    minWidth: 180,
    padding: theme.spacing.md,
    borderRadius: theme.radii.sm,
    backgroundColor: 'rgba(12, 18, 38, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    gap: theme.spacing.xs,
    ...insetShadow,
  },
  insightBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 6,
  },
  insightBadgeText: {
    color: theme.colors.textOnAccent,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  projectionTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    overflow: 'hidden',
  },
  projectionHighlight: {
    height: '100%',
    width: '45%',
    backgroundColor: theme.colors.accentTeal,
  },
  accentText: {
    color: theme.colors.accentTeal,
    fontSize: 12,
  },
  strengthLabel: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 1,
    color: theme.colors.text,
    marginTop: theme.spacing.xs,
  },
});




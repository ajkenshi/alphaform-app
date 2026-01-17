import { useMemo } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import type { Workset, WorkoutLog } from '@/core/models';
import { formatCardioDistance } from '@/core/cardio';
import { formatDateDisplay } from '@/core/date';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { PrimaryButton } from '@/ui/PrimaryButton';

export default function WorkoutSummaryScreen() {
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date?: string }>();
  const user = useCurrentUser();
  const settings = useAppStore((state) => state.data.settings);

  const log: WorkoutLog | null = useMemo(() => {
    if (!user || !date) return null;
    return user.logs.find((entry) => entry.date === date) ?? null;
  }, [user, date]);

  const stats = useMemo(() => buildStats(log), [log]);
  const worksets = log?.worksets ?? [];
  const formattedDate = date ? formatDateDisplay(date, settings) : '';

  const handleShare = async () => {
    if (!log) return;
    const message = buildShareText(log, stats, settings.units);
    await Share.share({ message });
  };

  const handleExportCsv = async () => {
    if (!log) return;
    const csv = buildCsv(log);
    await Share.share({
      message: csv,
    });
  };

  if (!log) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <GlassCard>
          <ThemedText type="subtitle">Workout not found</ThemedText>
          <ThemedText style={styles.mutedText}>
            We could not find the saved workout. Go back and try saving again.
          </ThemedText>
          <PrimaryButton title="Back to workouts" onPress={() => router.replace('/(tabs)/workouts')} />
        </GlassCard>
      </Screen>
    );
  }

  return (
    <Screen currentUserName={user?.name} onUserPress={() => router.push(user ? '/profile' : '/onboarding')} scroll>
      <View style={styles.topRow}>
        <Pressable style={styles.secondaryButton} onPress={() => router.replace('/(tabs)/workouts')}>
          <ThemedText style={styles.secondaryButtonText}>Back to workouts</ThemedText>
        </Pressable>
        <Pill variant="neutral">
          <ThemedText style={styles.badgeText}>{formattedDate}</ThemedText>
        </Pill>
      </View>

      <ThemedText type="title">Session summary</ThemedText>
      <ThemedText style={styles.mutedText}>{log.name || 'Untitled workout'}</ThemedText>

      <View style={styles.actionsRow}>
        <PrimaryButton title="Share recap" onPress={handleShare} style={styles.actionButton} />
        <Pressable style={styles.secondaryButton} onPress={handleExportCsv}>
          <ThemedText style={styles.secondaryButtonText}>Export CSV</ThemedText>
        </Pressable>
      </View>

      <GlassCard>
        <ThemedText type="subtitle">Highlights</ThemedText>
        <View style={styles.statsRow}>
          <Stat label="Exercises" value={stats.exercises} />
          <Stat label="Sets" value={stats.sets} />
          <Stat label="Volume" value={stats.volumeLabel} />
          <Stat label="Cardio" value={stats.cardioLabel} />
        </View>

        <View style={styles.sectionHeader}>
          <ThemedText type="defaultSemiBold">Workout detail</ThemedText>
          <ThemedText style={styles.mutedText}>{worksets.length} entries</ThemedText>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll}>
          <View style={styles.groups}>
            {groupWorksets(worksets, settings.units).map((group) => (
              <View key={group.key} style={styles.groupCard}>
                <View style={styles.groupHeader}>
                  <ThemedText type="defaultSemiBold" style={styles.groupTitle}>
                    {group.label}
                  </ThemedText>
                  <Pill variant="neutral">
                    <ThemedText style={styles.badgeText}>{group.items.length} sets</ThemedText>
                  </Pill>
                </View>
                {group.items.map((item, idx) => (
                  <View key={`${item.exercise}-${idx}`} style={styles.setRow}>
                    <View style={styles.setInfo}>
                      <ThemedText style={styles.exerciseText}>{item.exercise}</ThemedText>
                      <ThemedText style={styles.mutedText}>{item.detail}</ThemedText>
                    </View>
                    <ThemedText style={styles.setMeta}>{item.meta}</ThemedText>
                  </View>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      </GlassCard>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.stat}>
      <ThemedText style={styles.mutedText}>{label}</ThemedText>
      <ThemedText type="defaultSemiBold">{value}</ThemedText>
    </View>
  );
}

function buildStats(log: WorkoutLog | null) {
  if (!log) return { exercises: 0, sets: 0, volume: 0, volumeLabel: '-', cardioLabel: '-' };
  const seen = new Set<string>();
  let sets = 0;
  let volume = 0;
  let cardioMinutes = 0;
  (log.worksets || []).forEach((ws) => {
    seen.add(`${ws.group}:${ws.exerciseId}`);
    if (ws.type === 'cardio') {
      cardioMinutes += ws.durationMinutes || 0;
    } else {
      sets += ws.sets || 1;
      const reps = ws.repsPerSet || ws.reps || 0;
      const weight = ws.weight || 0;
      volume += reps * weight * (ws.sets || 1);
    }
  });
  return {
    exercises: seen.size,
    sets,
    volume,
    volumeLabel: volume > 0 ? `${Math.round(volume)} total` : '-',
    cardioLabel: cardioMinutes > 0 ? `${Math.round(cardioMinutes)} min` : '-',
  };
}

function groupWorksets(worksets: Workset[], units: 'imperial' | 'metric') {
  const byGroup = new Map<
    string,
    { key: string; label: string; items: { exercise: string; detail: string; meta: string }[] }
  >();
  worksets.forEach((ws) => {
    const label = ws.group ? ws.group.charAt(0).toUpperCase() + ws.group.slice(1) : 'Other';
    if (!byGroup.has(label)) byGroup.set(label, { key: label, label, items: [] });
    const detail =
      ws.type === 'cardio'
        ? formatCardioDistance(ws.distance ?? 0, ws.exerciseId, units)
        : `${ws.repsPerSet || ws.reps} reps`;
    const meta =
      ws.type === 'cardio'
        ? `${ws.durationMinutes || 0} min`
        : `${ws.sets || 1} x ${(ws.weight || 0).toFixed(1)}${ws.loadType ? ` ${ws.loadType}` : ''}`;
    byGroup.get(label)?.items.push({
      exercise: ws.exercise || 'Exercise',
      detail,
      meta,
    });
  });
  return Array.from(byGroup.values());
}

function buildShareText(
  log: WorkoutLog,
  stats: ReturnType<typeof buildStats>,
  units: 'imperial' | 'metric',
): string {
  const lines = [
    `Workout: ${log.name || 'Session'}`,
    `Date: ${log.date}`,
    `Exercises: ${stats.exercises}`,
    `Sets: ${stats.sets}`,
    `Volume: ${stats.volumeLabel}`,
  ];
  const setLines = (log.worksets || []).map((ws) =>
    ws.type === 'cardio'
      ? `${ws.exercise}: ${ws.durationMinutes || 0} min (${formatCardioDistance(
          ws.distance ?? 0,
          ws.exerciseId,
          units,
        )})`
      : `${ws.exercise}: ${ws.sets || 1} x ${ws.repsPerSet || ws.reps} @ ${ws.weight || 0}`,
  );
  return [...lines, '', ...setLines].join('\n');
}

function buildCsv(log: WorkoutLog): string {
  const header = 'type,group,exercise,sets,reps,weight,loadType,durationMinutes,distance';
  const rows = (log.worksets || []).map((ws) => {
    if (ws.type === 'cardio') {
      return [
        'cardio',
        ws.group,
        ws.exercise,
        ws.sets || 1,
        '',
        '',
        '',
        ws.durationMinutes || '',
        ws.distance ?? '',
      ].join(',');
    }
    return [
      'strength',
      ws.group,
      ws.exercise,
      ws.sets || 1,
      ws.repsPerSet || ws.reps || '',
      ws.weight || '',
      ws.loadType || '',
      '',
      '',
    ].join(',');
  });
  return [header, ...rows].join('\n');
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
  secondaryButtonText: {
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginVertical: theme.spacing.sm,
    flexWrap: 'wrap',
  },
  actionButton: {
    flex: 1,
    minWidth: 180,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  stat: {
    minWidth: 120,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(90,118,255,0.2)',
    backgroundColor: 'rgba(8,12,30,0.6)',
    gap: theme.spacing.xs,
  },
  sectionHeader: {
    marginTop: theme.spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  scroll: {
    marginTop: theme.spacing.sm,
  },
  groups: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  groupCard: {
    width: 280,
    borderWidth: 1,
    borderColor: 'rgba(90,118,255,0.2)',
    backgroundColor: 'rgba(8,12,30,0.6)',
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  groupTitle: {
    textTransform: 'capitalize',
  },
  setRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  setInfo: {
    flex: 1,
    gap: theme.spacing.xs / 2,
  },
  exerciseText: {
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
  },
  setMeta: {
    color: theme.colors.textSecondary,
    fontSize: 12,
  },
});

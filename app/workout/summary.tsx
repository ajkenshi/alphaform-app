import { useMemo, useRef, useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import type { WorkoutLog } from '@/core/models';
import { formatCardioDistance } from '@/core/cardio';
import { formatDateDisplay } from '@/core/date';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { RecapShareCard } from '@/ui/RecapShareCard';
import {
  cleanupTempFiles,
  generateRecapImageAsync,
  saveImageToGalleryAsync,
  shareImageAsync,
} from '@/core/shareUtils';

export default function WorkoutSummaryScreen() {
  const router = useRouter();
  const { date } = useLocalSearchParams<{ date?: string }>();
  const user = useCurrentUser();
  const settings = useAppStore((state) => state.data.settings);
  const summaryRef = useRef<View | null>(null);
  const [sharing, setSharing] = useState(false);
  const [saving, setSaving] = useState(false);

  const log: WorkoutLog | null = useMemo(() => {
    if (!user || !date) return null;
    return user.logs.find((entry) => entry.date === date) ?? null;
  }, [user, date]);

  const stats = useMemo(() => buildStats(log), [log]);
  const formattedDate = date ? formatDateDisplay(date, settings) : '';

  const handleShare = async () => {
    if (!log) return;
    const message = buildShareText(log, stats, settings.units);
    try {
      setSharing(true);
      const uri = await generateRecapImageAsync(summaryRef);
      await shareImageAsync(uri);
    } catch {
      await Share.share({ message });
      Alert.alert('Share recap', 'Shared as text because image sharing was unavailable.');
    } finally {
      setSharing(false);
      // clean temp files
      await cleanupTempFiles();
    }
  };

  const handleSave = async () => {
    if (!log) return;
    try {
      setSaving(true);
      const uri = await generateRecapImageAsync(summaryRef);
      await saveImageToGalleryAsync(uri);
      Alert.alert('Saved', 'Recap image saved to your photos.');
    } catch {
      Alert.alert('Save failed', 'Please allow photo access in settings and try again.');
    } finally {
      setSaving(false);
      await cleanupTempFiles();
    }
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
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      scroll
      showHeader={false}
    >
      <View ref={summaryRef} collapsable={false}>
        <View style={styles.topRow}>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.replace('/(tabs)/workouts')}>
            <ThemedText style={styles.secondaryButtonText}>Back to workouts</ThemedText>
          </Pressable>
          <Pill variant="neutral">
            <ThemedText style={styles.badgeText}>{formattedDate}</ThemedText>
          </Pill>
        </View>

        <RecapShareCard log={log} stats={stats} units={settings.units} />

        <View style={styles.actionsRow}>
          <PrimaryButton
            title={sharing ? 'Preparing…' : 'Share Recap'}
            onPress={handleShare}
            style={styles.actionButton}
            disabled={sharing || saving}
          />
          <Pressable style={styles.secondaryButton} onPress={handleExportCsv}>
            <ThemedText style={styles.secondaryButtonText}>Export CSV</ThemedText>
          </Pressable>
        </View>
        <Pressable
          style={[styles.secondaryButton, styles.saveButton]}
          disabled={saving || sharing}
          onPress={handleSave}>
          <ThemedText style={styles.secondaryButtonText}>
            {saving ? 'Saving…' : 'Save image'}
          </ThemedText>
        </Pressable>

      </View>
    </Screen>
  );
}

function buildStats(log: WorkoutLog | null) {
  if (!log)
    return {
      exercises: 0,
      sets: 0,
      volume: 0,
      volumeLabel: '-',
      cardioLabel: 'No cardio',
      hasCardio: false,
    };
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
    cardioLabel: cardioMinutes > 0 ? `${Math.round(cardioMinutes)} min` : 'No cardio',
    hasCardio: cardioMinutes > 0,
  };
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
  saveButton: {
    alignSelf: 'flex-start',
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

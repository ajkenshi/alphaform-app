import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';
import type { WorkoutLog } from '@/core/models';
import { formatDateDisplay } from '@/core/date';
import { formatCardioDistance } from '@/core/cardio';

type RecapShareCardProps = {
  log: WorkoutLog;
  units: 'imperial' | 'metric';
  stats: { exercises: number; sets: number; volumeLabel: string; cardioLabel: string; hasCardio: boolean };
};

export function RecapShareCard({ log, units, stats }: RecapShareCardProps) {
  const dateLabel = formatDateDisplay(log.date, {
    units,
    dateFormat: 'pretty',
    weightPrecision: 1,
    measurementUnit: units === 'metric' ? 'cm' : 'in',
    reminders: { enabled: false, time: '18:00' },
  } as any);
  const topExercises = (log.worksets || [])
    .filter((ws) => ws.type === 'strength')
    .slice(0, 3)
    .map((ws) => `${ws.exercise} - ${ws.repsPerSet || ws.reps} reps @ ${(ws.weight || 0).toFixed(1)}`);

  const cardioLine = (log.worksets || [])
    .filter((ws) => ws.type === 'cardio')
    .map((ws) => `${ws.exercise}: ${ws.durationMinutes || 0} min ${formatCardioDistance(ws.distance ?? 0, ws.exerciseId, units)}`)
    .join(' | ');

  return (
    <View style={styles.wrap}>
      <LinearGradient
        colors={['#10162f', '#0c1230', '#0a1029']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.header}>
          <View>
            <ThemedText style={styles.brand}>ALPHAFORM</ThemedText>
            <ThemedText type="title" style={styles.title}>
              Session Recap
            </ThemedText>
            <ThemedText style={styles.subtitle}>{log.name || 'Workout'}</ThemedText>
          </View>
          <View style={styles.datePill}>
            <Ionicons name="calendar-outline" size={14} color={theme.colors.textOnAccent} />
            <ThemedText style={styles.dateText}>{dateLabel}</ThemedText>
          </View>
        </View>

        <View style={styles.statsRow}>
          <Stat label="Exercises" value={stats.exercises} />
          <Stat label="Sets" value={stats.sets} />
          <Stat label="Volume" value={stats.volumeLabel} />
          <Stat label="Cardio" value={stats.cardioLabel} />
        </View>

        {topExercises.length ? (
          <View style={styles.section}>
            <ThemedText style={styles.sectionLabel}>Highlights</ThemedText>
            {topExercises.map((line, idx) => (
              <View key={`${line}-${idx}`} style={styles.lineRow}>
                <Ionicons name="sparkles-outline" size={14} color={theme.colors.accentTeal} />
                <ThemedText style={styles.lineText}>{line}</ThemedText>
              </View>
            ))}
            {stats.hasCardio ? (
              cardioLine ? (
                <View style={styles.lineRow}>
                  <Ionicons name="pulse-outline" size={14} color={theme.colors.accentBlue} />
                  <ThemedText style={styles.lineText}>{cardioLine}</ThemedText>
                </View>
              ) : null
            ) : (
              <View style={styles.lineRow}>
                <Ionicons name="pulse-outline" size={14} color={theme.colors.mutedText} />
                <ThemedText style={styles.lineText}>No cardio this session</ThemedText>
              </View>
            )}
          </View>
        ) : null}

        <View style={styles.footer}>
          <ThemedText style={styles.footerBrand}>Alphaform</ThemedText>
          <ThemedText style={styles.footerTag}>Train smarter - Share stronger</ThemedText>
        </View>
      </LinearGradient>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <View style={styles.stat}>
      <ThemedText style={styles.statLabel}>{label}</ThemedText>
      <ThemedText style={styles.statValue}>{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    alignItems: 'center',
  },
  card: {
    width: 320,
    borderRadius: 18,
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: theme.spacing.md,
  },
  brand: {
    letterSpacing: 1.2,
    fontSize: 12,
    color: theme.colors.mutedText,
  },
  title: {
    marginTop: 4,
  },
  subtitle: {
    color: theme.colors.mutedText,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  dateText: {
    color: theme.colors.textOnAccent,
    fontSize: 12,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  stat: {
    flexBasis: '48%',
    padding: theme.spacing.md,
    borderRadius: theme.radii.sm,
    backgroundColor: 'rgba(10,16,36,0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  statLabel: {
    color: theme.colors.mutedText,
    fontSize: 12,
  },
  statValue: {
    color: theme.colors.text,
    fontSize: 16,
    fontFamily: 'Outfit-SemiBold',
  },
  section: {
    gap: theme.spacing.xs,
  },
  sectionLabel: {
    color: theme.colors.text,
    fontSize: 13,
    fontFamily: 'Outfit-SemiBold',
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  lineText: {
    color: theme.colors.text,
    fontSize: 12,
  },
  footer: {
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    paddingTop: theme.spacing.sm,
    gap: 4,
  },
  footerBrand: {
    color: theme.colors.text,
    fontSize: 12,
    letterSpacing: 0.5,
  },
  footerTag: {
    color: theme.colors.mutedText,
    fontSize: 11,
  },
});


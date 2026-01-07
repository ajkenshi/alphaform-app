import { Alert, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { IconButton } from '@/ui/IconButton';
import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';
import { useAppStore, useCurrentUser, useCurrentUserId } from '@/state/useAppStore';
import { formatDateDisplay, sortByDateDesc } from '@/core/date';

export default function DashboardScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const settings = useAppStore((state) => state.data.settings);
  const deleteUser = useAppStore((state) => state.deleteUser);
  const user = useCurrentUser();
  const userId = useCurrentUserId();

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Loading dashboard...</ThemedText>
      </Screen>
    );
  }

  const recentLogs = user?.logs ? sortByDateDesc(user.logs).slice(0, 4) : [];
  const currentWeight = getCurrentWeight(user);
  const weightUnit = settings.units === 'metric' ? 'kg' : 'lbs';
  const formattedWeight =
    typeof currentWeight === 'number'
      ? formatWeight(currentWeight, settings)
      : `- ${weightUnit}`;
  const goalWeight =
    typeof user?.goalWeight === 'number' ? formatWeight(user.goalWeight, settings) : `- ${weightUnit}`;

  const handleDelete = () => {
    if (!userId) return;
    Alert.alert('Delete character?', 'This will remove this character and all logs.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteUser(userId);
          router.replace('/onboarding');
        },
      },
    ]);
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
          <View style={styles.headerActions}>
            <Pill variant="neutral" style={styles.badgeSoft}>
              <ThemedText style={styles.badgeText}>Active character</ThemedText>
            </Pill>
            <IconButton
              variant="danger"
              icon={<Ionicons name="trash-outline" size={16} color={theme.colors.danger} />}
              style={styles.deleteButton}
              onPress={handleDelete}
            />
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
            <ThemedText type="subtitle">Strength score</ThemedText>
            <ThemedText style={styles.mutedText}>How is your overall strength</ThemedText>
          </View>
          <Pill variant="active" style={styles.badgeAccent}>
            <ThemedText style={styles.badgeAccentText}>Beginner</ThemedText>
          </Pill>
        </View>
        <ThemedText style={styles.strengthLabel}>BEGINNER - FULL BODY</ThemedText>
        <ThemedText style={styles.mutedText}>
          You are just getting started. Focus on consistency.
        </ThemedText>
        <View style={styles.projectionTrack}>
          <View style={styles.projectionHighlight} />
        </View>
        <ThemedText style={styles.accentText}>
          If you keep your current pace you could reach: ADVANCED
        </ThemedText>
      </GlassCard>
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginLeft: 'auto',
    marginTop: theme.spacing.xs,
    flexShrink: 0,
  },
  deleteButton: {
    width: 28,
    height: 28,
    borderRadius: 8,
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

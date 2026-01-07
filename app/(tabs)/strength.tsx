import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { ProgressBar } from '@/ui/ProgressBar';

export default function StrengthScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const user = useCurrentUser();

  if (!hydrated || loading) {
    return (
      <Screen scroll={false}>
        <ThemedText type="subtitle">Loading strength...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      onNewPress={() => router.push('/workout/new' as const)}
    >
      <ThemedText type="title">Strength</ThemedText>
      <ThemedText style={styles.mutedText}>
        See your strength by muscle group and long-term projections.
      </ThemedText>

      <GlassCard variant="elevated">
        <View style={styles.cardHeaderInline}>
          <View>
            <ThemedText type="subtitle">Strength score</ThemedText>
            <ThemedText style={styles.mutedText}>Your current strength tier</ThemedText>
          </View>
          <Pill variant="active" style={styles.badgeAccent}>
            <ThemedText style={styles.badgeAccentText}>Beginner</ThemedText>
          </Pill>
        </View>
        <ThemedText style={styles.strengthLabel}>BEGINNER - FULL BODY</ThemedText>
        <ThemedText style={styles.strengthSubtitle}>
          You are just getting started. Focus on consistency.
        </ThemedText>
        <View style={styles.strengthProgressWrapper}>
          <View style={styles.strengthProgressFill} />
        </View>
        <View style={styles.projectionBlock}>
          <ThemedText style={styles.labelSmall}>Projection highlight</ThemedText>
          <ThemedText style={styles.projectionText}>
            If you keep your current pace you could reach: ADVANCED
          </ThemedText>
        </View>
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeaderInline}>
          <ThemedText type="subtitle">Strength map</ThemedText>
          <Pill variant="neutral" style={styles.badgeSoft}>
            <ThemedText style={styles.badgeText}>Muscle groups + stamina</ThemedText>
          </Pill>
        </View>

        <View style={styles.strengthMapGrid}>
          {[
            { name: 'Chest', score: 0.35, label: 'Beginner (19)' },
            { name: 'Triceps', score: 0.4, label: 'Beginner (20)' },
            { name: 'Back', score: 0.55, label: 'Novice (30)' },
            { name: 'Biceps', score: 0.3, label: 'Beginner (15)' },
          ].map((row) => (
            <View key={row.name} style={styles.mapItem}>
              <ThemedText type="defaultSemiBold">{row.name}</ThemedText>
              <ProgressBar value={row.score} />
              <ThemedText style={styles.mapValue}>{row.label}</ThemedText>
            </View>
          ))}
        </View>
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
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
  badgeAccent: {
    backgroundColor: 'rgba(75, 140, 255, 0.18)',
    borderColor: 'rgba(124, 255, 196, 0.6)',
  },
  badgeAccentText: {
    color: theme.colors.accentTeal,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  strengthLabel: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 1,
    color: theme.colors.text,
    marginTop: theme.spacing.xs,
  },
  strengthSubtitle: {
    color: theme.colors.mutedText,
    fontSize: 12,
  },
  strengthProgressWrapper: {
    marginTop: theme.spacing.sm,
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(10, 14, 30, 0.9)',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(60, 76, 140, 0.9)',
  },
  strengthProgressFill: {
    height: '100%',
    width: '45%',
    backgroundColor: theme.colors.accentTeal,
  },
  projectionBlock: {
    marginTop: theme.spacing.sm,
  },
  labelSmall: {
    fontSize: 12,
    color: theme.colors.mutedText,
  },
  projectionText: {
    color: theme.colors.accentTeal,
    fontSize: 12,
  },
  strengthMapGrid: {
    marginTop: theme.spacing.sm,
    gap: theme.spacing.md,
  },
  mapItem: {
    padding: theme.spacing.md,
    borderRadius: theme.radii.md,
    borderWidth: 1,
    borderColor: 'rgba(90, 118, 255, 0.2)',
    backgroundColor: 'rgba(10, 14, 30, 0.85)',
    gap: theme.spacing.sm,
  },
  mapValue: {
    color: theme.colors.accentTeal,
    fontSize: 12,
  },
});

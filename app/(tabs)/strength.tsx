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
        <View style={styles.cardHeader}>
          <View>
            <ThemedText type="subtitle">Strength score</ThemedText>
            <ThemedText style={styles.mutedText}>Your current strength tier</ThemedText>
          </View>
          <Pill variant="active">
            <ThemedText style={styles.pillText}>Beginner</ThemedText>
          </Pill>
        </View>
        <ThemedText type="defaultSemiBold">BEGINNER - FULL BODY</ThemedText>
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

      <GlassCard>
        <View style={styles.cardHeader}>
          <ThemedText type="subtitle">Strength map</ThemedText>
          <Pill variant="outline">
            <ThemedText style={styles.pillText}>Muscle groups + stamina</ThemedText>
          </Pill>
        </View>

        {[
          { name: 'Chest', score: 0.35, label: 'Beginner (19)' },
          { name: 'Triceps', score: 0.4, label: 'Beginner (20)' },
          { name: 'Back', score: 0.55, label: 'Novice (30)' },
          { name: 'Biceps', score: 0.3, label: 'Beginner (15)' },
        ].map((row) => (
          <View key={row.name} style={styles.mapRow}>
            <ThemedText type="defaultSemiBold">{row.name}</ThemedText>
            <ProgressBar value={row.score} />
            <ThemedText style={styles.accentText}>{row.label}</ThemedText>
          </View>
        ))}
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  pillText: {
    color: theme.colors.text,
    fontSize: 12,
  },
  projectionTrack: {
    height: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(148, 163, 184, 0.25)',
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
  mapRow: {
    gap: theme.spacing.sm,
  },
});

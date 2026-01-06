import { useMemo } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { Href } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { PrimaryButton } from '@/ui/PrimaryButton';

export default function WorkoutsScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const createUser = useAppStore((state) => state.createUser);
  const settings = useAppStore((state) => state.data.settings);
  const currentUser = useCurrentUser();

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={currentUser?.name} scroll={false}>
        <ThemedText type="subtitle">Loading workouts...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      currentUserName={currentUser?.name}
      onUserPress={() => router.push(currentUser ? '/profile' : '/onboarding')}
      onNewPress={() => router.push('/workout/new' as Href)}>
      <ThemedText type="title">Workouts</ThemedText>
      <ThemedText style={styles.mutedText}>
        Log your sessions and review your complete workout history.
      </ThemedText>

      {!currentUser ? (
        <GlassCard>
          <ThemedText type="subtitle">Create your character</ThemedText>
          <ThemedText style={styles.mutedText}>
            Add a character to start logging workouts.
          </ThemedText>
          <PrimaryButton title="Create User" onPress={() => void createUser('AJ')} />
        </GlassCard>
      ) : (
        <>
          <GlassCard variant="elevated">
            <View style={styles.cardHeader}>
              <View>
                <ThemedText type="subtitle">Start a workout</ThemedText>
                <ThemedText style={styles.mutedText}>
                  Choose a new session, a template, or open history.
                </ThemedText>
              </View>
              <Pill variant="active">
                <ThemedText style={styles.pillText}>Quick start</ThemedText>
              </Pill>
            </View>

            <View style={styles.innerCard}>
              <ThemedText type="defaultSemiBold">New workout</ThemedText>
              <ThemedText style={styles.mutedText}>Build your session from scratch.</ThemedText>
              <PrimaryButton
                title="Start"
                onPress={() => router.push('/workout/new' as Href)}
              />
            </View>

            <View style={styles.innerCard}>
              <ThemedText type="defaultSemiBold">Template workout</ThemedText>
              <ThemedText style={styles.mutedText}>Load a prebuilt routine.</ThemedText>
              <Pressable
                style={styles.secondaryButton}
                onPress={() => router.push('/workout/templates' as const)}>
                <ThemedText style={styles.secondaryButtonText}>Select a template</ThemedText>
              </Pressable>
              <View style={styles.row}>
                <Pressable
                  style={[styles.secondaryButton, styles.halfButton]}
                  onPress={() => router.push('/workout/templates' as const)}>
                  <ThemedText style={styles.secondaryButtonText}>Use template</ThemedText>
                </Pressable>
                <Pressable
                  style={[styles.secondaryButton, styles.halfButton]}
                  onPress={() => router.push('/workout/templates' as const)}>
                  <ThemedText style={styles.secondaryButtonText}>My Templates</ThemedText>
                </Pressable>
              </View>
            </View>

            <View style={styles.innerCard}>
              <ThemedText type="defaultSemiBold">Schedule training</ThemedText>
              <ThemedText style={styles.mutedText}>
                Plan your week with a repeating workout.
              </ThemedText>
              <Pressable
                style={styles.secondaryButton}
                onPress={() => Alert.alert('Coming soon', 'Scheduling will be available soon.')}>
                <ThemedText style={styles.secondaryButtonText}>Add to schedule</ThemedText>
              </Pressable>
            </View>
          </GlassCard>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  pillText: {
    color: theme.colors.text,
    fontSize: 12,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: theme.colors.accentBlue,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  innerCard: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  halfButton: {
    flex: 1,
  },
});

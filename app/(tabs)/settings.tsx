import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { STORAGE_KEY } from '@/storage/storage';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';

export default function SettingsScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const settings = useAppStore((state) => state.data.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const version = useAppStore((state) => state.data.version);
  const user = useCurrentUser();

  if (!hydrated || loading) {
    return (
      <Screen scroll={false}>
        <ThemedText type="subtitle">Loading settings...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
    >
      <ThemedText type="title">Settings</ThemedText>
      <ThemedText style={styles.mutedText}>App preferences and account tools.</ThemedText>

      <GlassCard>
        <ThemedText type="subtitle">Units</ThemedText>
        <View style={styles.row}>
          {(['imperial', 'metric'] as const).map((unit) => (
            <Pill
              key={unit}
              variant={settings.units === unit ? 'active' : 'outline'}
              onPress={() => updateSettings({ units: unit })}>
              <ThemedText style={styles.pillText}>{unit}</ThemedText>
            </Pill>
          ))}
        </View>
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Measurement Unit</ThemedText>
        <View style={styles.row}>
          {(['in', 'cm'] as const).map((unit) => (
            <Pill
              key={unit}
              variant={settings.measurementUnit === unit ? 'active' : 'outline'}
              onPress={() => updateSettings({ measurementUnit: unit })}>
              <ThemedText style={styles.pillText}>{unit}</ThemedText>
            </Pill>
          ))}
        </View>
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Date Format</ThemedText>
        <View style={styles.row}>
          {(['pretty', 'us', 'eu'] as const).map((fmt) => (
            <Pill
              key={fmt}
              variant={settings.dateFormat === fmt ? 'active' : 'outline'}
              onPress={() => updateSettings({ dateFormat: fmt })}>
              <ThemedText style={styles.pillText}>{fmt}</ThemedText>
            </Pill>
          ))}
        </View>
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Weight Precision</ThemedText>
        <View style={styles.row}>
          {[0, 1, 2].map((precision) => (
            <Pill
              key={precision}
              variant={settings.weightPrecision === precision ? 'active' : 'outline'}
              onPress={() => updateSettings({ weightPrecision: precision })}>
              <ThemedText style={styles.pillText}>{precision}</ThemedText>
            </Pill>
          ))}
        </View>
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Profile</ThemedText>
        <Pressable style={styles.actionButton} onPress={() => router.push('/profile' as const)}>
          <ThemedText style={styles.actionText}>Edit Profile</ThemedText>
        </Pressable>
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Notifications</ThemedText>
        <Pressable
          style={styles.actionButton}
          onPress={() => router.push('/settings/notifications' as const)}>
          <ThemedText style={styles.actionText}>Workout Reminder</ThemedText>
        </Pressable>
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Backup</ThemedText>
        <Pressable
          style={styles.actionButton}
          onPress={() => router.push('/settings/backup' as const)}>
          <ThemedText style={styles.actionText}>Export / Import</ThemedText>
        </Pressable>
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Storage</ThemedText>
        <ThemedText style={styles.mutedText}>Key: {STORAGE_KEY}</ThemedText>
        <ThemedText style={styles.mutedText}>Version: {version}</ThemedText>
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  pillText: {
    color: theme.colors.text,
    fontSize: 12,
  },
  actionButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.sm + 2,
    alignItems: 'center',
  },
  actionText: {
    color: theme.colors.accentBlue,
  },
});

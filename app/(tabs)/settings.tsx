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
      <ThemedText style={styles.mutedText}>
        Configure units, date format, and display preferences.
      </ThemedText>

      <View style={styles.settingsShell}>
        <GlassCard style={styles.settingsCard}>
          <View style={styles.settingsHeader}>
            <View>
              <ThemedText type="subtitle">Core preferences</ThemedText>
              <ThemedText style={styles.mutedText}>
                Customize units and formatting to match your routine.
              </ThemedText>
            </View>
            <Pill variant="neutral" style={styles.badgeSoft}>
              <ThemedText style={styles.badgeText}>Appearance & locale</ThemedText>
            </Pill>
          </View>

          <View style={styles.settingsGrid}>
            <View style={styles.settingsOption}>
              <ThemedText style={styles.optionLabel}>Units</ThemedText>
              <ThemedText style={styles.mutedText}>Weight values across the app.</ThemedText>
              <View style={styles.row}>
                {(['imperial', 'metric'] as const).map((unit) => (
                  <Pill
                    key={unit}
                    variant={settings.units === unit ? 'active' : 'neutral'}
                    onPress={() => updateSettings({ units: unit })}>
                    <ThemedText style={styles.pillText}>{unit}</ThemedText>
                  </Pill>
                ))}
              </View>
            </View>

            <View style={styles.settingsOption}>
              <ThemedText style={styles.optionLabel}>Date format</ThemedText>
              <ThemedText style={styles.mutedText}>How dates appear in logs.</ThemedText>
              <View style={styles.row}>
                {(['pretty', 'us', 'eu'] as const).map((fmt) => (
                  <Pill
                    key={fmt}
                    variant={settings.dateFormat === fmt ? 'active' : 'neutral'}
                    onPress={() => updateSettings({ dateFormat: fmt })}>
                    <ThemedText style={styles.pillText}>{fmt}</ThemedText>
                  </Pill>
                ))}
              </View>
            </View>

            <View style={styles.settingsOption}>
              <ThemedText style={styles.optionLabel}>Weight precision</ThemedText>
              <ThemedText style={styles.mutedText}>Decimals for weight values.</ThemedText>
              <View style={styles.row}>
                {[0, 1, 2].map((precision) => (
                  <Pill
                    key={precision}
                    variant={settings.weightPrecision === precision ? 'active' : 'neutral'}
                    onPress={() => updateSettings({ weightPrecision: precision })}>
                    <ThemedText style={styles.pillText}>{precision}</ThemedText>
                  </Pill>
                ))}
              </View>
            </View>

            <View style={styles.settingsOption}>
              <ThemedText style={styles.optionLabel}>Measurement units</ThemedText>
              <ThemedText style={styles.mutedText}>Body measurements display.</ThemedText>
              <View style={styles.row}>
                {(['in', 'cm'] as const).map((unit) => (
                  <Pill
                    key={unit}
                    variant={settings.measurementUnit === unit ? 'active' : 'neutral'}
                    onPress={() => updateSettings({ measurementUnit: unit })}>
                    <ThemedText style={styles.pillText}>{unit}</ThemedText>
                  </Pill>
                ))}
              </View>
            </View>
          </View>

          <View style={styles.settingsActions}>
            <Pressable style={styles.secondaryButton}>
              <ThemedText style={styles.secondaryButtonText}>Reset to defaults</ThemedText>
            </Pressable>
            <Pressable style={styles.primaryButton}>
              <ThemedText style={styles.primaryButtonText}>Save changes</ThemedText>
            </Pressable>
          </View>

          <View style={styles.settingsActions}>
            <Pressable style={styles.secondaryButton}>
              <ThemedText style={styles.secondaryButtonText}>Repair local data</ThemedText>
            </Pressable>
          </View>
        </GlassCard>

        <View style={styles.settingsAside}>
          <GlassCard style={styles.settingsSummaryCard}>
            <ThemedText type="defaultSemiBold">What changes here</ThemedText>
            <View style={styles.summaryList}>
              <ThemedText style={styles.mutedText}>• Units affect weight + body comp charts.</ThemedText>
              <ThemedText style={styles.mutedText}>• Measurement units apply to body stats.</ThemedText>
              <ThemedText style={styles.mutedText}>• Date format updates history and logs.</ThemedText>
            </View>
          </GlassCard>
          <GlassCard style={styles.settingsSummaryCard}>
            <ThemedText type="defaultSemiBold">Tip</ThemedText>
            <ThemedText style={styles.mutedText}>
              Use metric if you track in kg for consistent progress trends.
            </ThemedText>
          </GlassCard>
          <GlassCard style={styles.settingsSummaryCard}>
            <ThemedText type="defaultSemiBold">Storage</ThemedText>
            <ThemedText style={styles.mutedText}>Key: {STORAGE_KEY}</ThemedText>
            <ThemedText style={styles.mutedText}>Version: {version}</ThemedText>
          </GlassCard>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  pillText: {
    color: theme.colors.text,
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
  },
  settingsShell: {
    gap: theme.spacing.lg,
    marginTop: theme.spacing.md,
  },
  settingsCard: {
    gap: theme.spacing.md,
  },
  settingsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
    alignItems: 'center',
  },
  badgeSoft: {
    backgroundColor: 'rgba(20, 27, 60, 0.9)',
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  settingsGrid: {
    gap: theme.spacing.md,
  },
  settingsOption: {
    backgroundColor: 'rgba(12, 18, 38, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(80, 110, 200, 0.25)',
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    gap: theme.spacing.xs,
  },
  optionLabel: {
    fontSize: 12,
    color: theme.colors.mutedText,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  settingsActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: 'rgba(86, 112, 194, 0.9)',
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: 'rgba(11, 20, 40, 0.8)',
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: theme.colors.text,
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
  },
  primaryButton: {
    borderRadius: 999,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: theme.colors.accentBlue,
  },
  primaryButtonText: {
    color: theme.colors.textOnAccent,
    fontSize: 13,
    fontFamily: 'Outfit-SemiBold',
  },
  settingsAside: {
    gap: theme.spacing.md,
  },
  settingsSummaryCard: {
    padding: theme.spacing.md,
  },
  summaryList: {
    marginTop: theme.spacing.xs,
    gap: theme.spacing.xs,
  },
});

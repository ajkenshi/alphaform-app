import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { STORAGE_KEY } from '@/storage/storage';
import { useAppStore } from '@/state/useAppStore';

export default function SettingsScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const settings = useAppStore((state) => state.data.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const version = useAppStore((state) => state.data.version);

  if (!hydrated || loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading settings...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Settings</ThemedText>

      <View style={styles.section}>
        <ThemedText type="subtitle">Units</ThemedText>
        <View style={styles.chipRow}>
          {['imperial', 'metric'].map((unit) => (
            <Pressable
              key={unit}
              onPress={() => updateSettings({ units: unit as 'imperial' | 'metric' })}
              style={[
                styles.chip,
                settings.units === unit ? styles.chipActive : null,
              ]}>
              <ThemedText>{unit}</ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="subtitle">Measurement Unit</ThemedText>
        <View style={styles.chipRow}>
          {['in', 'cm'].map((unit) => (
            <Pressable
              key={unit}
              onPress={() => updateSettings({ measurementUnit: unit as 'in' | 'cm' })}
              style={[
                styles.chip,
                settings.measurementUnit === unit ? styles.chipActive : null,
              ]}>
              <ThemedText>{unit}</ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="subtitle">Date Format</ThemedText>
        <View style={styles.chipRow}>
          {['pretty', 'us', 'eu'].map((fmt) => (
            <Pressable
              key={fmt}
              onPress={() => updateSettings({ dateFormat: fmt as 'pretty' | 'us' | 'eu' })}
              style={[
                styles.chip,
                settings.dateFormat === fmt ? styles.chipActive : null,
              ]}>
              <ThemedText>{fmt}</ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="subtitle">Weight Precision</ThemedText>
        <View style={styles.chipRow}>
          {[0, 1, 2].map((precision) => (
            <Pressable
              key={precision}
              onPress={() => updateSettings({ weightPrecision: precision })}
              style={[
                styles.chip,
                settings.weightPrecision === precision ? styles.chipActive : null,
              ]}>
              <ThemedText>{precision}</ThemedText>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <ThemedText type="subtitle">Storage</ThemedText>
        <ThemedText>Key: {STORAGE_KEY}</ThemedText>
        <ThemedText>Version: {version}</ThemedText>
      </View>

      <View style={styles.section}>
        <ThemedText type="subtitle">Profile</ThemedText>
        <Pressable style={styles.secondaryButton} onPress={() => router.push('/profile' as const)}>
          <ThemedText style={styles.secondaryButtonText}>Edit Profile</ThemedText>
        </Pressable>
      </View>

      <View style={styles.section}>
        <ThemedText type="subtitle">Notifications</ThemedText>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.push('/settings/notifications' as const)}>
          <ThemedText style={styles.secondaryButtonText}>Workout Reminder</ThemedText>
        </Pressable>
      </View>

      <View style={styles.section}>
        <ThemedText type="subtitle">Backup</ThemedText>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.push('/settings/backup' as const)}>
          <ThemedText style={styles.secondaryButtonText}>Export / Import</ThemedText>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    gap: 12,
  },
  section: {
    gap: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: '#c7c7c7',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  chipActive: {
    borderColor: '#0a7ea4',
    backgroundColor: 'rgba(10, 126, 164, 0.15)',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#c7c7c7',
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#0a7ea4',
  },
});

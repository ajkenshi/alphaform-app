import { ScrollView, StyleSheet, View, Pressable } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';

export default function MeasurementsScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const { user } = useCurrentUser();

  if (!hydrated || loading) {
    return (
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle">Loading measurements...</ThemedText>
      </ThemedView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Measurements</ThemedText>
      <ThemedText type="subtitle">
        {user ? `Current user: ${user.name}` : 'No user selected'}
      </ThemedText>

      <View style={styles.section}>
        <Pressable
          style={styles.primaryButton}
          onPress={() => router.push('/measurements/new' as const)}>
          <ThemedText style={styles.primaryButtonText}>New Measurement</ThemedText>
        </Pressable>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => router.push('/measurements/history' as const)}>
          <ThemedText style={styles.secondaryButtonText}>View History</ThemedText>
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
  primaryButton: {
    backgroundColor: '#0a7ea4',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#c7c7c7',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#0a7ea4',
  },
  section: {
    marginTop: 12,
    gap: 8,
  },
});

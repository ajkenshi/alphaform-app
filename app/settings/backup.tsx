import { useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { PrimaryButton } from '@/ui/PrimaryButton';

export default function BackupScreen() {
  const router = useRouter();
  const exportData = useAppStore((state) => state.exportData);
  const importData = useAppStore((state) => state.importData);
  const user = useCurrentUser();

  const [jsonText, setJsonText] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleExport() {
    setBusy(true);
    try {
      const payload = await exportData();
      setJsonText(payload);
      await Share.share({ message: payload });
    } catch (error) {
      Alert.alert('Export failed', 'Unable to export data.');
    } finally {
      setBusy(false);
    }
  }

  function confirmImport() {
    Alert.alert(
      'Import backup?',
      'This will replace all local data on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Import',
          style: 'destructive',
          onPress: () => {
            void handleImport();
          },
        },
      ],
    );
  }

  async function handleImport() {
    if (!jsonText.trim()) {
      Alert.alert('Import failed', 'Paste backup JSON first.');
      return;
    }
    setBusy(true);
    try {
      await importData(jsonText);
      Alert.alert('Import complete', 'Your data has been restored.');
    } catch (error) {
      Alert.alert('Import failed', 'Invalid or corrupted backup data.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      scroll
    >
      <ThemedText type="title">Backup</ThemedText>
      <ThemedText style={styles.mutedText}>
        Export your data or restore from a backup JSON string.
      </ThemedText>

      <GlassCard>
        <ThemedText type="subtitle">Export</ThemedText>
        <PrimaryButton title="Share Backup" onPress={() => void handleExport()} disabled={busy} />
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Import</ThemedText>
        <TextInput
          value={jsonText}
          onChangeText={setJsonText}
          placeholder="Paste backup JSON here"
          placeholderTextColor={theme.colors.mutedText}
          multiline
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <View style={styles.row}>
          <Pressable style={styles.secondaryButton} onPress={confirmImport} disabled={busy}>
            <ThemedText style={styles.secondaryButtonText}>Import Backup</ThemedText>
          </Pressable>
        </View>
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  input: {
    minHeight: 140,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    textAlignVertical: 'top',
    backgroundColor: 'rgba(10, 14, 35, 0.7)',
    color: theme.colors.text,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: 'rgba(124, 255, 196, 0.35)',
    paddingVertical: theme.spacing.sm + 2,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
    backgroundColor: 'rgba(10, 14, 35, 0.65)',
  },
  secondaryButtonText: {
    color: theme.colors.accentTeal,
    fontFamily: 'Outfit-Medium',
  },
});

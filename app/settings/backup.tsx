import { useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore } from '@/state/useAppStore';
import { theme } from '@/ui/theme';

export default function BackupScreen() {
  const exportData = useAppStore((state) => state.exportData);
  const importData = useAppStore((state) => state.importData);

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
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Backup</ThemedText>
      <ThemedText>Export your data or restore from a backup JSON string.</ThemedText>

      <ThemedView style={styles.card}>
        <ThemedText type="subtitle">Export</ThemedText>
        <Pressable style={styles.primaryButton} onPress={() => void handleExport()} disabled={busy}>
          <ThemedText style={styles.primaryButtonText}>Share Backup</ThemedText>
        </Pressable>
      </ThemedView>

      <ThemedView style={styles.card}>
        <ThemedText type="subtitle">Import</ThemedText>
        <TextInput
          value={jsonText}
          onChangeText={setJsonText}
          placeholder="Paste backup JSON here"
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
      </ThemedView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: theme.spacing.lg,
    gap: theme.spacing.md,
  },
  card: {
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    borderRadius: theme.radii.md,
  },
  input: {
    minHeight: 140,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    textAlignVertical: 'top',
    color: theme.colors.text,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  primaryButton: {
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.accentBlue,
    paddingVertical: theme.spacing.md,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: theme.colors.textOnAccent,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.sm + 2,
    paddingHorizontal: theme.spacing.lg,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: theme.colors.accentBlue,
  },
});

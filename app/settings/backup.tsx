import { useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore } from '@/state/useAppStore';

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
    padding: 16,
    gap: 12,
  },
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 16,
  },
  input: {
    minHeight: 140,
    borderWidth: 1,
    borderColor: '#c7c7c7',
    borderRadius: 12,
    padding: 12,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  primaryButton: {
    borderRadius: 12,
    backgroundColor: '#0a7ea4',
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryButtonText: {
    color: '#fff',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#c7c7c7',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#0a7ea4',
  },
});

import { useState } from 'react';
import { Pressable, Share, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { STORAGE_KEY } from '@/storage/storage';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { PickerSheet } from '@/ui/PickerSheet';
import { ConfirmModal } from '@/ui/ConfirmModal';
import { InfoModal } from '@/ui/InfoModal';

type InfoState = {
  title: string;
  message: string;
} | null;

export default function SettingsScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const settings = useAppStore((state) => state.data.settings);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const resetAppData = useAppStore((state) => state.reset);
  const version = useAppStore((state) => state.data.version);
  const user = useCurrentUser();
  const [unitsPickerOpen, setUnitsPickerOpen] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [precisionPickerOpen, setPrecisionPickerOpen] = useState(false);
  const [measurementPickerOpen, setMeasurementPickerOpen] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showResetAppConfirm, setShowResetAppConfirm] = useState(false);
  const [infoModal, setInfoModal] = useState<InfoState>(null);
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [busy, setBusy] = useState(false);
  const exportData = useAppStore((state) => state.exportData);
  const importData = useAppStore((state) => state.importData);
  const [confirmImport, setConfirmImport] = useState(false);

  async function handleExport() {
    setBusy(true);
    try {
      const payload = await exportData();
      await Share.share({ message: payload });
      setInfoModal({ title: 'Export ready', message: 'Shared JSON backup.' });
    } catch {
      setInfoModal({ title: 'Export failed', message: 'Unable to export data.' });
    } finally {
      setBusy(false);
    }
  }

  async function runImport() {
    setBusy(true);
    try {
      await importData(importText);
      setInfoModal({ title: 'Import complete', message: 'Local data restored.' });
      setImportText('');
      setImportModalOpen(false);
    } catch {
      setInfoModal({ title: 'Import failed', message: 'Invalid or corrupted backup JSON.' });
    } finally {
      setBusy(false);
      setConfirmImport(false);
    }
  }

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
              <Pressable style={styles.selectRow} onPress={() => setUnitsPickerOpen(true)}>
                <ThemedText style={styles.selectText}>
                  {settings.units === 'metric' ? 'Metric (kg)' : 'Imperial (lbs)'}
                </ThemedText>
                <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.settingsOption}>
              <ThemedText style={styles.optionLabel}>Measurement units</ThemedText>
              <ThemedText style={styles.mutedText}>Body measurements display.</ThemedText>
              <Pressable style={styles.selectRow} onPress={() => setMeasurementPickerOpen(true)}>
                <ThemedText style={styles.selectText}>
                  {settings.measurementUnit === 'cm' ? 'Centimeters (cm)' : 'Inches (in)'}
                </ThemedText>
                <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.settingsOption}>
              <ThemedText style={styles.optionLabel}>Date format</ThemedText>
              <ThemedText style={styles.mutedText}>How dates appear in logs.</ThemedText>
              <Pressable style={styles.selectRow} onPress={() => setDatePickerOpen(true)}>
                <ThemedText style={styles.selectText}>
                  {settings.dateFormat === 'us'
                    ? 'MM/DD/YYYY'
                    : settings.dateFormat === 'eu'
                      ? 'DD/MM/YYYY'
                      : 'Jan 1, 2025'}
                </ThemedText>
                <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.settingsOption}>
              <ThemedText style={styles.optionLabel}>Weight precision</ThemedText>
              <ThemedText style={styles.mutedText}>Decimals for weight values.</ThemedText>
              <Pressable style={styles.selectRow} onPress={() => setPrecisionPickerOpen(true)}>
                <ThemedText style={styles.selectText}>
                  {settings.weightPrecision} {settings.weightPrecision === 1 ? 'decimal' : 'decimals'}
                </ThemedText>
                <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
              </Pressable>
            </View>

          </View>

          <View style={styles.settingsActions}>
            <Pressable style={styles.secondaryButton} onPress={() => setShowResetConfirm(true)}>
              <ThemedText style={styles.secondaryButtonText}>Reset to defaults</ThemedText>
            </Pressable>
            <Pressable
              style={styles.primaryButton}
              onPress={() => setInfoModal({ title: 'Saved', message: 'Settings updated.' })}
            >
              <ThemedText style={styles.primaryButtonText}>Save changes</ThemedText>
            </Pressable>
          </View>
        </GlassCard>

        <GlassCard style={styles.settingsCard}>
          <View style={styles.settingsHeader}>
            <View>
              <ThemedText type="subtitle">Maintenance</ThemedText>
              <ThemedText style={styles.mutedText}>
                Repair or reset your local data if something looks off.
              </ThemedText>
            </View>
            <Pill variant="neutral" style={styles.badgeSoft}>
              <ThemedText style={styles.badgeText}>Local storage</ThemedText>
            </Pill>
          </View>
          <View style={styles.settingsActions}>
            <Pressable
              style={styles.secondaryButton}
              onPress={() =>
                setInfoModal({
                  title: 'Repair local data',
                  message: 'Repair tools are coming soon.',
                })
              }
            >
              <ThemedText style={styles.secondaryButtonText}>Repair local data</ThemedText>
            </Pressable>
            <Pressable style={styles.dangerButton} onPress={() => setShowResetAppConfirm(true)}>
              <ThemedText style={styles.dangerButtonText}>Reset app data</ThemedText>
            </Pressable>
          </View>
        </GlassCard>

        <GlassCard style={styles.settingsCard}>
          <View style={styles.settingsHeader}>
            <View>
              <ThemedText type="subtitle">Data & backup</ThemedText>
              <ThemedText style={styles.mutedText}>
                Export a JSON backup and import it on another device. Keep it safe.
              </ThemedText>
            </View>
            <Pill variant="neutral" style={styles.badgeSoft}>
              <ThemedText style={styles.badgeText}>Offline</ThemedText>
            </Pill>
          </View>
          <View style={styles.settingsActions}>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => void handleExport()}
              disabled={busy}
            >
              <ThemedText style={styles.secondaryButtonText}>
                {busy ? 'Exporting...' : 'Export data'}
              </ThemedText>
            </Pressable>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => setImportModalOpen(true)}
              disabled={busy}
            >
              <ThemedText style={styles.secondaryButtonText}>Import data</ThemedText>
            </Pressable>
          </View>
          <ThemedText style={styles.mutedText}>
            Tip: Share/export the JSON to email or cloud drive. On a new device, paste it here and
            import.
          </ThemedText>
        </GlassCard>

        <GlassCard style={styles.settingsCard}>
          <View style={styles.settingsHeader}>
            <View>
              <ThemedText type="subtitle">Policies</ThemedText>
              <ThemedText style={styles.mutedText}>
                View our Privacy Policy and Terms of Service (public URLs and in-app copies).
              </ThemedText>
            </View>
            <Pill variant="neutral" style={styles.badgeSoft}>
              <ThemedText style={styles.badgeText}>Compliance</ThemedText>
            </Pill>
          </View>
          <View style={styles.settingsActions}>
            <Pressable style={styles.secondaryButton} onPress={() => router.push('/legal/privacy')}>
              <ThemedText style={styles.secondaryButtonText}>Privacy Policy</ThemedText>
            </Pressable>
            <Pressable style={styles.secondaryButton} onPress={() => router.push('/legal/terms')}>
              <ThemedText style={styles.secondaryButtonText}>Terms of Service</ThemedText>
            </Pressable>
          </View>
          <ThemedText style={styles.mutedText}>
            These must be linked in your store listings. Host the same text at a public URL (e.g.,
            your site or GitHub Pages) and reuse it here.
          </ThemedText>
        </GlassCard>

        {importModalOpen ? (
          <GlassCard style={styles.settingsCard}>
            <ThemedText type="subtitle">Import backup</ThemedText>
            <ThemedText style={styles.mutedText}>
              Paste your backup JSON below, then confirm to replace local data.
            </ThemedText>
            <TextInput
              value={importText}
              onChangeText={setImportText}
              placeholder="Paste backup JSON"
              placeholderTextColor={theme.colors.mutedText}
              multiline
              style={styles.importInput}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.settingsActions}>
              <Pressable
                style={styles.secondaryButton}
                onPress={() => {
                  setImportModalOpen(false);
                  setImportText('');
                }}
                disabled={busy}
              >
                <ThemedText style={styles.secondaryButtonText}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                style={styles.secondaryButton}
                onPress={() => setConfirmImport(true)}
                disabled={busy || !importText.trim()}
              >
                <ThemedText style={styles.secondaryButtonText}>
                  {busy ? 'Importing...' : 'Confirm import'}
                </ThemedText>
              </Pressable>
            </View>
          </GlassCard>
        ) : null}

        <View style={styles.settingsAside}>
          <GlassCard style={styles.settingsSummaryCard}>
            <ThemedText type="defaultSemiBold">What changes here</ThemedText>
            <View style={styles.summaryList}>
              <ThemedText style={styles.mutedText}>- Units affect weight + body comp charts.</ThemedText>
              <ThemedText style={styles.mutedText}>- Measurement units apply to body stats.</ThemedText>
              <ThemedText style={styles.mutedText}>- Date format updates history and logs.</ThemedText>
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

      <PickerSheet
        visible={unitsPickerOpen}
        title="Units"
        items={[
          { label: 'Imperial (lbs)', value: 'imperial' },
          { label: 'Metric (kg)', value: 'metric' },
        ]}
        selectedValue={settings.units}
        onSelect={(value) => {
          updateSettings({ units: value as 'imperial' | 'metric' });
          setUnitsPickerOpen(false);
        }}
        onClose={() => setUnitsPickerOpen(false)}
      />
      <PickerSheet
        visible={datePickerOpen}
        title="Date format"
        items={[
          { label: 'Jan 1, 2025', value: 'pretty' },
          { label: 'MM/DD/YYYY', value: 'us' },
          { label: 'DD/MM/YYYY', value: 'eu' },
        ]}
        selectedValue={settings.dateFormat}
        onSelect={(value) => {
          updateSettings({ dateFormat: value as 'pretty' | 'us' | 'eu' });
          setDatePickerOpen(false);
        }}
        onClose={() => setDatePickerOpen(false)}
      />
      <PickerSheet
        visible={precisionPickerOpen}
        title="Weight precision"
        items={[
          { label: '0 decimals', value: '0' },
          { label: '1 decimal', value: '1' },
          { label: '2 decimals', value: '2' },
        ]}
        selectedValue={String(settings.weightPrecision)}
        onSelect={(value) => {
          updateSettings({ weightPrecision: Number(value) });
          setPrecisionPickerOpen(false);
        }}
        onClose={() => setPrecisionPickerOpen(false)}
      />
      <PickerSheet
        visible={measurementPickerOpen}
        title="Measurement units"
        items={[
          { label: 'Inches (in)', value: 'in' },
          { label: 'Centimeters (cm)', value: 'cm' },
        ]}
        selectedValue={settings.measurementUnit}
        onSelect={(value) => {
          updateSettings({ measurementUnit: value as 'in' | 'cm' });
          setMeasurementPickerOpen(false);
        }}
        onClose={() => setMeasurementPickerOpen(false)}
      />

      <ConfirmModal
        visible={showResetConfirm}
        title="Reset settings?"
        message="This will restore the default unit and formatting preferences."
        confirmText="Reset"
        onCancel={() => setShowResetConfirm(false)}
        onConfirm={async () => {
          await updateSettings({
            units: 'imperial',
            dateFormat: 'pretty',
            weightPrecision: 1,
            measurementUnit: 'in',
          });
          setShowResetConfirm(false);
          setInfoModal({ title: 'Reset complete', message: 'Settings restored to defaults.' });
        }}
      />
      <ConfirmModal
        visible={showResetAppConfirm}
        title="Reset app data?"
        message="This will clear all users, workouts, and measurements from this device."
        confirmText="Reset"
        onCancel={() => setShowResetAppConfirm(false)}
        onConfirm={async () => {
          await resetAppData();
          setShowResetAppConfirm(false);
          setInfoModal({ title: 'App reset', message: 'Local data cleared.' });
          router.replace({ pathname: '/onboarding' });
        }}
      />
      <ConfirmModal
        visible={confirmImport}
        title="Import backup?"
        message="This replaces all local data on this device with the backup."
        confirmText="Import"
        onCancel={() => setConfirmImport(false)}
        onConfirm={() => void runImport()}
      />
      <InfoModal
        visible={Boolean(infoModal)}
        title={infoModal?.title ?? ''}
        message={infoModal?.message ?? ''}
        onClose={() => setInfoModal(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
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
  selectRow: {
    marginTop: theme.spacing.xs,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: 'rgba(10, 16, 36, 0.8)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  selectText: {
    color: theme.colors.text,
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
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
  dangerButton: {
    borderWidth: 1,
    borderColor: 'rgba(255, 75, 106, 0.6)',
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    backgroundColor: 'rgba(38, 12, 20, 0.75)',
    alignItems: 'center',
  },
  dangerButtonText: {
    color: theme.colors.danger,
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
  importInput: {
    minHeight: 140,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    textAlignVertical: 'top',
    backgroundColor: 'rgba(10, 14, 35, 0.7)',
    color: theme.colors.text,
  },
});




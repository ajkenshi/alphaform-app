import { useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import type { NotificationTriggerInput } from 'expo-notifications';

import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { InfoModal } from '@/ui/InfoModal';

type PermissionState = 'granted' | 'denied' | 'undetermined';

const DEFAULT_TIME = '18:00';

export default function NotificationsScreen() {
  const reminders = useAppStore((state) => state.data.settings.reminders);
  const updateSettings = useAppStore((state) => state.updateSettings);
  const user = useCurrentUser();

  const [permission, setPermission] = useState<PermissionState>('undetermined');
  const [time, setTime] = useState(reminders?.time || DEFAULT_TIME);
  const [busy, setBusy] = useState(false);
  const [info, setInfo] = useState<{ title: string; message: string } | null>(null);

  const isEnabled = reminders?.enabled === true;
  const isValidTime = useMemo(() => validateTime(time), [time]);
  const isExpoGo = Constants.appOwnership === 'expo';

  useEffect(() => {
    if (!isExpoGo) {
      void loadPermissions();
    }
  }, []);

  useEffect(() => {
    if (reminders?.time && reminders.time !== time) {
      setTime(reminders.time);
    }
  }, [reminders?.time, time]);

  async function loadPermissions() {
    const Notifications = await getNotificationsModule();
    const current = await Notifications.getPermissionsAsync();
    setPermission(current.status as PermissionState);
  }

  async function requestPermission() {
    if (isExpoGo) return;
    const Notifications = await getNotificationsModule();
    const result = await Notifications.requestPermissionsAsync();
    setPermission(result.status as PermissionState);
  }

  async function ensureChannel() {
    if (Platform.OS !== 'android') return;
    const Notifications = await getNotificationsModule();
    await Notifications.setNotificationChannelAsync('workout-reminders', {
      name: 'Workout reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  async function scheduleReminder(nextTime: string) {
    if (isExpoGo) {
      setInfo({
        title: 'Development build required',
        message:
          'Notifications require a development build on Android. Expo Go no longer supports push notifications.',
      });
      return;
    }

    if (!isValidTimeString(nextTime)) {
      setInfo({ title: 'Invalid time', message: 'Use HH:MM format.' });
      return;
    }

    if (permission !== 'granted') {
      setInfo({ title: 'Permission required', message: 'Enable notifications to schedule reminders.' });
      return;
    }

    const [hour, minute] = nextTime.split(':').map((part) => Number(part));
    if (Number.isNaN(hour) || Number.isNaN(minute)) {
      setInfo({ title: 'Invalid time', message: 'Use HH:MM format.' });
      return;
    }

    setBusy(true);
    try {
      const Notifications = await getNotificationsModule();
      await ensureChannel();
      await Notifications.cancelAllScheduledNotificationsAsync();
      const trigger = { type: 'daily', hour, minute } as NotificationTriggerInput;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Workout reminder',
          body: 'Time to log your workout.',
        },
        trigger,
      });

      await updateSettings({
        reminders: {
          enabled: true,
          time: nextTime,
        },
      });
    } catch (error) {
      setInfo({ title: 'Scheduling failed', message: 'Unable to schedule reminder.' });
    } finally {
      setBusy(false);
    }
  }

  async function disableReminder() {
    if (isExpoGo) {
      setInfo({
        title: 'Development build required',
        message:
          'Notifications require a development build on Android. Expo Go no longer supports push notifications.',
      });
      return;
    }

    setBusy(true);
    try {
      const Notifications = await getNotificationsModule();
      await Notifications.cancelAllScheduledNotificationsAsync();
      await updateSettings({
        reminders: {
          enabled: false,
          time,
        },
      });
    } catch (error) {
      setInfo({ title: 'Update failed', message: 'Unable to update reminder settings.' });
    } finally {
      setBusy(false);
    }
  }

  const statusLabel =
    permission === 'granted'
      ? 'Granted'
      : permission === 'denied'
        ? 'Denied'
        : 'Not determined';

  return (
    <Screen currentUserName={user?.name} scroll>
      <ThemedText type="title">Notifications</ThemedText>
      <ThemedText style={styles.mutedText}>Manage your daily workout reminder.</ThemedText>

      <GlassCard>
        <ThemedText type="subtitle">Permission</ThemedText>
        <ThemedText>
          {isExpoGo ? 'Unavailable in Expo Go (use a dev build).' : `Current status: ${statusLabel}`}
        </ThemedText>
        <Pressable
          style={styles.secondaryButton}
          onPress={() => void requestPermission()}
          disabled={isExpoGo}>
          <ThemedText style={styles.secondaryButtonText}>Request Permission</ThemedText>
        </Pressable>
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Daily Reminder</ThemedText>
        <ThemedText>Time (HH:MM)</ThemedText>
        <TextInput
          value={time}
          onChangeText={setTime}
          placeholder={DEFAULT_TIME}
          placeholderTextColor={theme.colors.mutedText}
          style={[styles.input, !isValidTime && styles.inputError]}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="numeric"
        />
        <View style={styles.row}>
          <PrimaryButton
            title={isEnabled ? 'Update Reminder' : 'Enable Reminder'}
            onPress={() => void scheduleReminder(time)}
            disabled={busy || !isValidTime || isExpoGo}>
          </PrimaryButton>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => void disableReminder()}
            disabled={busy || !isEnabled || isExpoGo}>
            <ThemedText style={styles.secondaryButtonText}>Disable</ThemedText>
          </Pressable>
        </View>
      </GlassCard>
      <InfoModal
        visible={Boolean(info)}
        title={info?.title ?? ''}
        message={info?.message ?? ''}
        onClose={() => setInfo(null)}
      />
    </Screen>
  );
}

function validateTime(value: string): boolean {
  return isValidTimeString(value);
}

function isValidTimeString(value: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(value)) return false;
  const [hour, minute] = value.split(':').map((part) => Number(part));
  if (Number.isNaN(hour) || Number.isNaN(minute)) return false;
  return hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59;
}

async function getNotificationsModule() {
  const mod = await import('expo-notifications');
  return mod;
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    backgroundColor: 'rgba(10, 14, 35, 0.7)',
    color: theme.colors.text,
  },
  inputError: {
    borderColor: theme.colors.danger,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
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

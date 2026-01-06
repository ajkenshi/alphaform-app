import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import Constants from 'expo-constants';
import type { NotificationTriggerInput } from 'expo-notifications';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useAppStore } from '@/state/useAppStore';
import { theme } from '@/ui/theme';

type PermissionState = 'granted' | 'denied' | 'undetermined';

const DEFAULT_TIME = '18:00';

export default function NotificationsScreen() {
  const reminders = useAppStore((state) => state.data.settings.reminders);
  const updateSettings = useAppStore((state) => state.updateSettings);

  const [permission, setPermission] = useState<PermissionState>('undetermined');
  const [time, setTime] = useState(reminders?.time || DEFAULT_TIME);
  const [busy, setBusy] = useState(false);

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
      Alert.alert(
        'Development build required',
        'Notifications require a development build on Android. Expo Go no longer supports push notifications.',
      );
      return;
    }

    if (!isValidTimeString(nextTime)) {
      Alert.alert('Invalid time', 'Use HH:MM format.');
      return;
    }

    if (permission !== 'granted') {
      Alert.alert('Permission required', 'Enable notifications to schedule reminders.');
      return;
    }

    const [hour, minute] = nextTime.split(':').map((part) => Number(part));
    if (Number.isNaN(hour) || Number.isNaN(minute)) {
      Alert.alert('Invalid time', 'Use HH:MM format.');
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
      Alert.alert('Scheduling failed', 'Unable to schedule reminder.');
    } finally {
      setBusy(false);
    }
  }

  async function disableReminder() {
    if (isExpoGo) {
      Alert.alert(
        'Development build required',
        'Notifications require a development build on Android. Expo Go no longer supports push notifications.',
      );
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
      Alert.alert('Update failed', 'Unable to update reminder settings.');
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
    <ScrollView contentContainerStyle={styles.container}>
      <ThemedText type="title">Notifications</ThemedText>
      <ThemedText>Manage your daily workout reminder.</ThemedText>

      <ThemedView style={styles.card}>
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
      </ThemedView>

      <ThemedView style={styles.card}>
        <ThemedText type="subtitle">Daily Reminder</ThemedText>
        <ThemedText>Time (HH:MM)</ThemedText>
        <TextInput
          value={time}
          onChangeText={setTime}
          placeholder={DEFAULT_TIME}
          style={[styles.input, !isValidTime && styles.inputError]}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="numeric"
        />
        <View style={styles.row}>
          <Pressable
            style={styles.primaryButton}
            onPress={() => void scheduleReminder(time)}
            disabled={busy || !isValidTime || isExpoGo}>
            <ThemedText style={styles.primaryButtonText}>
              {isEnabled ? 'Update Reminder' : 'Enable Reminder'}
            </ThemedText>
          </Pressable>
          <Pressable
            style={styles.secondaryButton}
            onPress={() => void disableReminder()}
            disabled={busy || !isEnabled || isExpoGo}>
            <ThemedText style={styles.secondaryButtonText}>Disable</ThemedText>
          </Pressable>
        </View>
      </ThemedView>
    </ScrollView>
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
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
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
  primaryButton: {
    borderRadius: theme.radii.sm,
    backgroundColor: theme.colors.accentBlue,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.lg,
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

import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, Share, StyleSheet, View } from 'react-native';
import { Picker } from '@react-native-picker/picker';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { IconSegmentedControl } from '@/ui/IconSegmentedControl';
import { Pill } from '@/ui/Pill';
import { ConfirmModal } from '@/ui/ConfirmModal';
import { InfoModal } from '@/ui/InfoModal';
import { formatDateDisplay } from '@/core/date';
import type { AppSettings } from '@/core/models';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function MeasurementsScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const settings = useAppStore((state) => state.data.settings);
  const updateCurrentUser = useAppStore((state) => state.updateCurrentUser);
  const user = useCurrentUser();
  const [mode, setMode] = useState<'workouts' | 'measurements' | 'weight'>('workouts');
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [confirmSchedule, setConfirmSchedule] = useState<{ id: string; name: string } | null>(null);
  const [notifyInfo, setNotifyInfo] = useState<{ title: string; message: string } | null>(null);
  const [notifySchedule, setNotifySchedule] = useState<{
    entry: CalendarEntry;
    time: string;
  } | null>(null);
  const [notifyHour, setNotifyHour] = useState<number>(18);
  const [notifyMinute, setNotifyMinute] = useState<number>(0);
  const [notifyPeriod, setNotifyPeriod] = useState<'AM' | 'PM'>('PM');
  useEffect(() => {
    if (!notifySchedule) return;
    const parsed = parseTime(notifySchedule.time || '18:00');
    setNotifyHour(parsed.hour12);
    setNotifyMinute(parsed.minute);
    setNotifyPeriod(parsed.period);
  }, [notifySchedule]);

  const monthLabel = formatMonthLabel(viewDate);
  const calendarDays = buildCalendarGrid(viewDate);
  const entries = useMemo(
    () => buildEntryMap(user, mode, viewDate, settings),
    [user, mode, viewDate, settings],
  );
  const selectedEntries = selectedDate ? entries.get(selectedDate) ?? [] : [];
  const historyEntries = useMemo(() => buildHistoryEntries(entries, mode), [entries, mode]);

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Loading measurements...</ThemedText>
      </Screen>
    );
  }
  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      onNewPress={() => router.push('/measurements/new' as const)}>
      <ThemedText type="title">Calendar</ThemedText>
      <ThemedText style={styles.mutedText}>
        See workouts and measurements in a monthly view.
      </ThemedText>

      <View style={styles.calendarShell}>
        <View style={styles.calendarControls}>
          <IconSegmentedControl
            value={mode}
            options={[
              { label: 'Workouts', value: 'workouts', icon: 'barbell-outline' },
              { label: 'Measurements', value: 'measurements', icon: 'analytics-outline' },
              { label: 'Weight', value: 'weight', icon: 'trending-up-outline' },
            ]}
            onChange={(value) =>
              setMode(value as 'workouts' | 'measurements' | 'weight')
            }
          />
          <View style={styles.calendarNav}>
            <Pressable style={styles.navButton} onPress={() => setViewDate(prevMonth(viewDate))}>
              <ThemedText style={styles.navText}>Prev</ThemedText>
            </Pressable>
            <ThemedText style={styles.monthLabel}>{monthLabel}</ThemedText>
            <Pressable style={styles.navButton} onPress={() => setViewDate(nextMonth(viewDate))}>
              <ThemedText style={styles.navText}>Next</ThemedText>
            </Pressable>
          </View>
        </View>

        <GlassCard variant="elevated">
          <View style={styles.weekHeader}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <ThemedText key={day} style={styles.weekText}>{day}</ThemedText>
            ))}
          </View>

          <View style={styles.grid}>
            {calendarDays.map((cell, idx) => {
              if (!cell) {
                return <View key={`empty-${idx}`} style={[styles.dayCell, styles.dayEmpty]} />;
              }
              const { dateStr, day } = cell;
              const dayEntries = entries.get(dateStr) ?? [];
              const isSelected = selectedDate === dateStr;
              const hasSchedule = dayEntries.some((entry) => entry.kind === 'schedule');
              const hasLog = dayEntries.some((entry) => entry.kind === 'log');
              return (
                <Pressable
                  key={dateStr}
                  style={[
                    styles.dayCell,
                    dayEntries.length ? styles.dayHasEntry : null,
                    isSelected ? styles.daySelected : null,
                  ]}
                  onPress={() => setSelectedDate(dateStr)}>
                  <ThemedText style={styles.dayText}>{day}</ThemedText>
                  {dayEntries.length ? (
                    <View
                      style={[
                        styles.dot,
                        hasSchedule && !hasLog ? styles.dotSchedule : null,
                        hasSchedule && hasLog ? styles.dotMixed : null,
                      ]}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </GlassCard>
      </View>

      <GlassCard>
        <View style={styles.cardHeader}>
          <ThemedText type="subtitle">Day details</ThemedText>
          <Pill variant="neutral" style={styles.badgeSoft}>
            <ThemedText style={styles.badgeText}>{capitalize(mode)}</ThemedText>
          </Pill>
        </View>
        {!selectedDate ? (
          <ThemedText style={styles.mutedText}>Select a day to see details.</ThemedText>
        ) : selectedEntries.length === 0 ? (
          <ThemedText style={styles.mutedText}>No entries for this day.</ThemedText>
        ) : (
          selectedEntries.map((entry, index) => (
          <Pressable
            key={`${selectedDate}-${index}`}
            style={({ pressed }) => [
              styles.detailItem,
              entry.kind === 'schedule' ? styles.detailItemSchedule : null,
              pressed ? styles.detailItemPressed : null,
            ]}
            onPress={() => {
              if (entry.kind === 'schedule') {
                router.push({
                  pathname: '/workout/new',
                  params: {
                    date: entry.date,
                    templateId: entry.templateId ?? '',
                    name: entry.templateId ? '' : entry.title,
                  },
                });
                return;
              }
              if (entry.kind === 'log') {
                router.push({ pathname: '/workout/[date]', params: { date: entry.date } });
              }
            }}>
            <View style={styles.detailRow}>
              <ThemedText type="defaultSemiBold">{entry.title}</ThemedText>
              {entry.kind === 'schedule' ? (
                <View style={styles.detailActions}>
                  <Pill variant="outline" style={styles.detailBadge}>
                    <ThemedText style={styles.detailBadgeText}>Scheduled</ThemedText>
                  </Pill>
                  <Ionicons name="chevron-forward" size={16} color={theme.colors.mutedText} />
                </View>
              ) : null}
            </View>
            {entry.subtitle ? (
              <ThemedText style={styles.detailSubtitle}>{entry.subtitle}</ThemedText>
            ) : null}
            {entry.kind === 'schedule' ? (
              <ThemedText style={styles.detailCta}>
                {entry.templateId ? 'Tap to start workout' : 'Tap to build workout'}
              </ThemedText>
            ) : entry.kind === 'log' ? (
              <ThemedText style={styles.detailCta}>Tap to view session</ThemedText>
            ) : null}
            {entry.kind === 'schedule' ? (
              <View style={styles.actionRow}>
                <Pressable
                  style={styles.actionChip}
                  onPress={() =>
                    setNotifySchedule({ entry, time: '18:00' })
                  }>
                  <Ionicons name="notifications-outline" size={14} color={theme.colors.text} />
                  <ThemedText style={styles.actionChipText}>Send notification</ThemedText>
                </Pressable>
                <Pressable
                  style={styles.actionChip}
                  onPress={() => handleCalendarExport(entry, setNotifyInfo)}>
                  <Ionicons name="calendar-outline" size={14} color={theme.colors.text} />
                  <ThemedText style={styles.actionChipText}>Add to calendar</ThemedText>
                </Pressable>
              </View>
            ) : null}
          </Pressable>
        ))
      )}
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeader}>
          <ThemedText type="subtitle">
            {mode === 'workouts' ? 'Manage schedules' : 'History'}
          </ThemedText>
          <Pill variant="neutral" style={styles.badgeSoft}>
            <ThemedText style={styles.badgeText}>{capitalize(mode)}</ThemedText>
          </Pill>
        </View>
        {mode === 'workouts' ? (
          user?.schedules?.length ? (
            user.schedules.map((schedule) => (
              <View key={schedule.id} style={styles.scheduleRow}>
                <View style={styles.scheduleInfo}>
                  <ThemedText type="defaultSemiBold">{schedule.name || 'Workout'}</ThemedText>
                  <ThemedText style={styles.scheduleDays}>
                    {formatScheduleSummary(schedule, settings)}
                  </ThemedText>
                </View>
                <View style={styles.row}>
                  <Pressable
                    style={styles.iconButton}
                    onPress={() =>
                      router.push({
                        pathname: '/workouts',
                        params: { editScheduleId: schedule.id },
                      })
                    }>
                    <Ionicons name="pencil-outline" size={16} color={theme.colors.accentTeal} />
                  </Pressable>
                  <Pressable
                    style={[styles.iconButton, styles.iconButtonDanger]}
                    onPress={() =>
                      setConfirmSchedule({ id: schedule.id, name: schedule.name || 'Workout' })
                    }>
                    <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
                  </Pressable>
                </View>
              </View>
            ))
          ) : (
            <ThemedText style={styles.mutedText}>No schedules yet.</ThemedText>
          )
        ) : historyEntries.length ? (
          historyEntries.map((entry) => (
            <View key={`${entry.date}-${entry.title}`} style={styles.detailItem}>
              <ThemedText type="defaultSemiBold">
                {formatDateDisplay(entry.date, settings)} - {entry.title}
              </ThemedText>
              {entry.subtitle ? (
                <ThemedText style={styles.detailSubtitle}>{entry.subtitle}</ThemedText>
              ) : null}
            </View>
          ))
        ) : (
          <ThemedText style={styles.mutedText}>No history for this month.</ThemedText>
        )}
      </GlassCard>
      <ConfirmModal
        visible={Boolean(confirmSchedule)}
        title="Remove schedule?"
        message={`Remove ${confirmSchedule?.name || 'this schedule'}?`}
        confirmText="Remove"
        onCancel={() => setConfirmSchedule(null)}
        onConfirm={async () => {
          if (!user || !confirmSchedule) return;
          const nextSchedules = user.schedules.filter((item) => item.id !== confirmSchedule.id);
          await updateCurrentUser({ schedules: nextSchedules });
          setConfirmSchedule(null);
        }}
      />
      <InfoModal
        visible={Boolean(notifyInfo)}
        title={notifyInfo?.title ?? ''}
        message={notifyInfo?.message ?? ''}
        onClose={() => setNotifyInfo(null)}
      />
      <Modal transparent visible={Boolean(notifySchedule)} animationType="fade">
        <Pressable style={styles.modalOverlay} onPress={() => setNotifySchedule(null)}>
          <View style={styles.modalCard}>
            <ThemedText type="subtitle">Schedule reminder</ThemedText>
            <ThemedText style={styles.mutedText}>
              Pick a time to be notified about this workout.
            </ThemedText>
            <View style={styles.pickerRow}>
              <Picker
                selectedValue={notifyHour}
                style={styles.picker}
                onValueChange={(value) => setNotifyHour(Number(value))}
              >
                {Array.from({ length: 12 }).map((_, idx) => {
                  const hour = idx + 1;
                  return (
                    <Picker.Item key={hour} label={String(hour).padStart(2, '0')} value={hour} />
                  );
                })}
              </Picker>
              <ThemedText style={styles.pickerSeparator}>:</ThemedText>
              <Picker
                selectedValue={notifyMinute}
                style={styles.picker}
                onValueChange={(value) => setNotifyMinute(Number(value))}
              >
                {Array.from({ length: 60 }).map((_, idx) => (
                  <Picker.Item key={idx} label={String(idx).padStart(2, '0')} value={idx} />
                ))}
              </Picker>
              <Picker
                selectedValue={notifyPeriod}
                style={styles.pickerPeriod}
                onValueChange={(value) => setNotifyPeriod(value)}
              >
                <Picker.Item label="AM" value="AM" />
                <Picker.Item label="PM" value="PM" />
              </Picker>
            </View>
            <View style={styles.modalActions}>
              <Pressable style={styles.secondaryButton} onPress={() => setNotifySchedule(null)}>
                <ThemedText style={styles.secondaryButtonText}>Cancel</ThemedText>
              </Pressable>
              <Pressable
                style={styles.secondaryButton}
                onPress={() => {
                  if (!notifySchedule) return;
                  const time = formatTime24(notifyHour, notifyMinute, notifyPeriod);
                  scheduleWorkoutNotification(notifySchedule.entry, time, setNotifyInfo);
                  setNotifySchedule(null);
                }}>
                <ThemedText style={styles.secondaryButtonText}>Confirm</ThemedText>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  badgeSoft: {
    backgroundColor: 'rgba(20, 27, 60, 0.9)',
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  calendarShell: {
    gap: theme.spacing.md,
  },
  calendarControls: {
    gap: theme.spacing.sm,
  },
  calendarNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  navButton: {
    borderWidth: 1,
    borderColor: 'rgba(86, 112, 194, 0.9)',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: 'rgba(11, 20, 40, 0.8)',
  },
  navText: {
    color: theme.colors.text,
    fontSize: 12,
  },
  monthLabel: {
    fontWeight: '600',
    minWidth: 140,
    textAlign: 'center',
  },
  weekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  weekText: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontSize: 12,
    color: theme.colors.mutedText,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignContent: 'flex-start',
  },
  dayCell: {
    width: '14.2857%',
    minHeight: 44,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(80, 110, 200, 0.25)',
    paddingVertical: theme.spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(12, 18, 38, 0.85)',
    marginBottom: theme.spacing.xs,
  },
  dayEmpty: {
    backgroundColor: 'transparent',
    borderStyle: 'dashed',
    borderColor: 'rgba(60, 76, 140, 0.25)',
  },
  dayHasEntry: {
    borderColor: 'rgba(75, 140, 255, 0.7)',
  },
  daySelected: {
    borderColor: 'rgba(124, 255, 196, 0.9)',
    backgroundColor: 'rgba(75, 140, 255, 0.3)',
  },
  dayText: {
    fontSize: 12,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    marginTop: theme.spacing.xs,
    backgroundColor: theme.colors.accentTeal,
  },
  dotSchedule: {
    backgroundColor: theme.colors.accentBlue,
  },
  dotMixed: {
    backgroundColor: 'rgba(124, 255, 196, 0.7)',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  detailItem: {
    gap: theme.spacing.xs,
    padding: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(80, 110, 200, 0.25)',
    backgroundColor: 'rgba(12, 18, 38, 0.85)',
  },
  detailItemPressed: {
    opacity: 0.88,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  detailActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  detailBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  detailBadgeText: {
    color: theme.colors.text,
    fontSize: 11,
    fontFamily: 'Outfit-Medium',
  },
  detailItemSchedule: {
    borderColor: 'rgba(124, 255, 196, 0.45)',
    backgroundColor: 'rgba(10, 16, 36, 0.96)',
  },
  detailSubtitle: {
    color: theme.colors.mutedText,
    fontSize: 12,
  },
  detailCta: {
    color: theme.colors.accentTeal,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  actionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    backgroundColor: 'rgba(12, 18, 38, 0.7)',
  },
  actionChipText: {
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing.lg,
  },
  modalCard: {
    width: '100%',
    gap: theme.spacing.sm,
    borderRadius: theme.radii.md,
    padding: theme.spacing.lg,
    backgroundColor: '#0B1026',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  timeInput: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm,
    color: theme.colors.text,
    backgroundColor: 'rgba(12, 18, 38, 0.8)',
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.xs,
  },
  picker: {
    flex: 1,
    color: theme.colors.text,
    backgroundColor: 'rgba(12, 18, 38, 0.8)',
  },
  pickerPeriod: {
    width: 90,
    color: theme.colors.text,
    backgroundColor: 'rgba(12, 18, 38, 0.8)',
  },
  pickerSeparator: {
    color: theme.colors.text,
    fontSize: 18,
    paddingHorizontal: 4,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: theme.spacing.sm,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingVertical: theme.spacing.xs + 4,
    paddingHorizontal: theme.spacing.lg,
    backgroundColor: 'rgba(12, 18, 40, 0.7)',
    minWidth: 90,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
    color: theme.colors.text,
  },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  scheduleInfo: {
    flex: 1,
    gap: theme.spacing.xs,
  },
  scheduleDays: {
    color: theme.colors.mutedText,
    fontSize: 12,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    alignItems: 'center',
  },
  iconButton: {
    width: 36,
    height: 36,
    minWidth: 36,
    minHeight: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(124, 255, 196, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 16, 36, 0.8)',
    flexShrink: 0,
    alignSelf: 'center',
    padding: 0,
  },
  iconButtonDanger: {
    borderColor: 'rgba(255, 75, 106, 0.55)',
    backgroundColor: 'rgba(45, 10, 20, 0.65)',
  },
});

type CalendarCell = { day: number; dateStr: string } | null;
type CalendarEntry = {
  date: string;
  title: string;
  subtitle?: string;
  kind: 'log' | 'schedule' | 'measurement';
  scheduleId?: string;
  templateId?: string;
};

function buildCalendarGrid(date: Date): CalendarCell[] {
  const year = date.getFullYear();
  const month = date.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: CalendarCell[] = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    cells.push({ day, dateStr });
  }
  return cells;
}

function buildEntryMap(
  user: ReturnType<typeof useCurrentUser>,
  mode: 'workouts' | 'measurements' | 'weight',
  date: Date,
  settings: AppSettings,
): Map<string, CalendarEntry[]> {
  const map = new Map<string, CalendarEntry[]>();
  if (!user) return map;
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const isInMonth = (dateStr: string) => {
    const [y, m] = dateStr.split('-').map(Number);
    return y === year && m === month;
  };

  if (mode === 'workouts') {
    user.logs.forEach((log) => {
      if (!isInMonth(log.date)) return;
      const title = log.name || 'Workout';
      const subtitle = `${log.worksets.length} sets`;
      if (!map.has(log.date)) map.set(log.date, []);
      map.get(log.date)?.push({ date: log.date, title, subtitle, kind: 'log' });
    });
    (user.schedules || []).forEach((schedule) => {
      if (Array.isArray(schedule.dates) && schedule.dates.length) {
        schedule.dates.forEach((dateStr) => {
          if (!isInMonth(dateStr)) return;
          if (!map.has(dateStr)) map.set(dateStr, []);
          map.get(dateStr)?.push({
            date: dateStr,
            title: schedule.name || 'Scheduled workout',
            subtitle: schedule.templateId ? 'Template' : 'Custom',
            kind: 'schedule',
            scheduleId: schedule.id,
            templateId: schedule.templateId,
          });
        });
        return;
      }
      const days = Array.isArray(schedule.days) && schedule.days.length
        ? schedule.days
        : typeof schedule.weekday === 'number'
          ? [schedule.weekday]
          : [];
      days.forEach((weekday) => {
        getDatesForWeekday(year, month - 1, weekday).forEach((day) => {
          const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(
            2,
            '0',
          )}`;
          if (!map.has(dateStr)) map.set(dateStr, []);
          map.get(dateStr)?.push({
            date: dateStr,
            title: schedule.name || 'Scheduled workout',
            subtitle: schedule.templateId ? 'Template' : 'Custom',
            kind: 'schedule',
            scheduleId: schedule.id,
            templateId: schedule.templateId,
          });
        });
      });
    });
  } else {
    user.measurementLogs.forEach((entry) => {
      if (!isInMonth(entry.date)) return;
      if (mode === 'weight' && typeof entry.weight !== 'number') return;
      if (mode === 'measurements' && !hasMeasurementValues(entry)) return;
      const title = mode === 'weight' ? 'Weight' : 'Measurements';
      const subtitle =
        mode === 'weight' && typeof entry.weight === 'number'
          ? formatWeight(entry.weight, settings)
          : mode === 'measurements'
            ? formatMeasurementParts(entry, settings)
            : undefined;
      if (!map.has(entry.date)) map.set(entry.date, []);
      map.get(entry.date)?.push({ date: entry.date, title, subtitle, kind: 'measurement' });
    });
  }
  return map;
}

function formatMeasurementParts(
  entry: {
    chest?: number;
    arms?: number;
    waist?: number;
    hips?: number;
    thighs?: number;
    calves?: number;
    neck?: number;
  },
  settings: AppSettings,
): string | undefined {
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  const unit = settings.measurementUnit === 'cm' ? 'cm' : 'in';
  const factor = settings.measurementUnit === 'cm' ? 2.54 : 1;
  const parts: string[] = [];
  const push = (label: string, value?: number) => {
    if (typeof value !== 'number' || Number.isNaN(value)) return;
    const display = (value * factor).toFixed(precision);
    parts.push(`${label} ${display} ${unit}`);
  };
  push('Chest', entry.chest);
  push('Arms', entry.arms);
  push('Waist', entry.waist);
  push('Hips', entry.hips);
  push('Thighs', entry.thighs);
  push('Calves', entry.calves);
  push('Neck', entry.neck);
  return parts.length ? parts.join(', ') : undefined;
}

function hasMeasurementValues(entry: {
  chest?: number;
  arms?: number;
  waist?: number;
  hips?: number;
  thighs?: number;
  calves?: number;
  neck?: number;
}): boolean {
  return (
    typeof entry.chest === 'number' ||
    typeof entry.arms === 'number' ||
    typeof entry.waist === 'number' ||
    typeof entry.hips === 'number' ||
    typeof entry.thighs === 'number' ||
    typeof entry.calves === 'number' ||
    typeof entry.neck === 'number'
  );
}


function formatMonthLabel(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function prevMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() - 1, 1);
}

function nextMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 1);
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function formatScheduleDays(days?: number[], weekday?: number): string {
  const list = Array.isArray(days) && days.length ? days : weekday !== undefined ? [weekday] : [];
  if (!list.length) return 'No days selected';
  const labels = list
    .filter((day) => day >= 0 && day <= 6)
    .map((day) => WEEKDAYS[day]);
  return labels.join(', ');
}

function formatScheduleSummary(
  schedule: { dates?: string[]; days?: number[]; weekday?: number },
  settings: AppSettings,
): string {
  if (Array.isArray(schedule.dates) && schedule.dates.length) {
    const preview = schedule.dates.slice(0, 3).map((date) => formatDateDisplay(date, settings));
    const suffix = schedule.dates.length > 3 ? ` +${schedule.dates.length - 3}` : '';
    return `${preview.join(', ')}${suffix}`;
  }
  return formatScheduleDays(schedule.days, schedule.weekday);
}

function formatWeight(value: number, settings: AppSettings): string {
  const precision = typeof settings.weightPrecision === 'number' ? settings.weightPrecision : 1;
  if (settings.units === 'metric') {
    return `${(value * 0.45359237).toFixed(precision)} kg`;
  }
  return `${value.toFixed(precision)} lbs`;
}

async function handleCalendarExport(
  entry: CalendarEntry,
  setNotifyInfo: (value: { title: string; message: string }) => void,
) {
  try {
    const ics = buildIcs(entry);
    await Share.share({
      message: ics,
      title: `${entry.title} - ALPHAFORM`,
    });
  } catch {
    setNotifyInfo({
      title: 'Unable to export',
      message: 'We could not open the share sheet. Please try again.',
    });
  }
}

async function scheduleWorkoutNotification(
  entry: CalendarEntry,
  time: string,
  setNotifyInfo: (value: { title: string; message: string }) => void,
) {
  try {
    setNotifyInfo({
      title: 'Development build required',
      message:
        'Notifications are not supported in Expo Go. Use a dev build to test reminders.',
    });
  } catch {
    setNotifyInfo({
      title: 'Unable to schedule',
      message: 'We could not schedule the reminder. Please try again.',
    });
  }
}

function buildIcs(entry: CalendarEntry): string {
  const date = entry.date?.replace(/-/g, '');
  const uid = `alphaform-${entry.date}-${entry.title}`.replace(/\s+/g, '-');
  const dtStart = `${date}T180000`;
  const dtEnd = `${date}T193000`;
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ALPHAFORM//Schedule//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${date}T120000Z`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${entry.title}`,
    entry.subtitle ? `DESCRIPTION:${entry.subtitle}` : 'DESCRIPTION:ALPHAFORM training',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\n');
}

function buildHistoryEntries(
  entries: Map<string, CalendarEntry[]>,
  mode: 'workouts' | 'measurements' | 'weight',
): CalendarEntry[] {
  if (mode === 'workouts') return [];
  const list: CalendarEntry[] = [];
  entries.forEach((items) => {
    items.forEach((item) => {
      if (item.kind === 'measurement') {
        list.push(item);
      }
    });
  });
  return list.sort((a, b) => (a.date > b.date ? -1 : 1));
}

function getDatesForWeekday(year: number, monthIndex: number, weekday: number): number[] {
  const dates: number[] = [];
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  let day = 1 + ((weekday - firstWeekday + 7) % 7);
  while (day <= daysInMonth) {
    dates.push(day);
    day += 7;
  }
  return dates;
}

function parseTime(value: string): { hour12: number; minute: number; period: 'AM' | 'PM' } {
  const [hRaw, mRaw] = value.split(':').map(Number);
  const hour24 = Number.isFinite(hRaw) ? hRaw : 18;
  const minute = Number.isFinite(mRaw) ? mRaw : 0;
  const period: 'AM' | 'PM' = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return { hour12, minute: Math.max(0, Math.min(59, minute)), period };
}

function formatTime24(hour: number, minute: number, period: 'AM' | 'PM'): string {
  const h24 = period === 'PM' ? ((hour % 12) + 12) : (hour % 12 === 12 ? 0 : hour % 12);
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}





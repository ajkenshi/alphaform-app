import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { SegmentedControl } from '@/ui/SegmentedControl';
import { Pill } from '@/ui/Pill';

export default function MeasurementsScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const user = useCurrentUser();
  const [mode, setMode] = useState<'workouts' | 'measurements' | 'weight'>('workouts');
  const [viewDate, setViewDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Loading measurements...</ThemedText>
      </Screen>
    );
  }

  const monthLabel = formatMonthLabel(viewDate);
  const calendarDays = buildCalendarGrid(viewDate);
  const entries = useMemo(
    () => buildEntryMap(user, mode, viewDate),
    [user, mode, viewDate],
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const selectedEntries = selectedDate ? entries.get(selectedDate) ?? [] : [];
  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      onNewPress={() => router.push('/measurements/new' as const)}>
      <ThemedText type="title">Calendar</ThemedText>
      <ThemedText style={styles.mutedText}>
        See workouts and measurements in a monthly view.
      </ThemedText>

      <SegmentedControl
        value={mode}
        options={[
          { label: 'Workouts', value: 'workouts' },
          { label: 'Measurements', value: 'measurements' },
          { label: 'Weight', value: 'weight' },
        ]}
        onChange={setMode}
      />

      <GlassCard variant="elevated">
        <View style={styles.monthRow}>
          <Pressable style={styles.navButton} onPress={() => setViewDate(prevMonth(viewDate))}>
            <ThemedText style={styles.navText}>Prev</ThemedText>
          </Pressable>
          <ThemedText type="subtitle">{monthLabel}</ThemedText>
          <Pressable style={styles.navButton} onPress={() => setViewDate(nextMonth(viewDate))}>
            <ThemedText style={styles.navText}>Next</ThemedText>
          </Pressable>
        </View>

        <View style={styles.weekHeader}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <ThemedText key={day} style={styles.weekText}>{day}</ThemedText>
          ))}
        </View>

        <View style={styles.grid}>
          {calendarDays.map((cell, idx) => {
            if (!cell) {
              return <View key={`empty-${idx}`} style={styles.dayCell} />;
            }
            const { dateStr, day } = cell;
            const dayEntries = entries.get(dateStr) ?? [];
            const isSelected = selectedDate === dateStr;
            return (
              <Pressable
                key={dateStr}
                style={[styles.dayCell, isSelected ? styles.daySelected : null]}
                onPress={() => setSelectedDate(dateStr)}>
                <ThemedText style={styles.dayText}>{day}</ThemedText>
                {dayEntries.length ? (
                  <View style={styles.dot} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeader}>
          <ThemedText type="subtitle">Day details</ThemedText>
          <Pill variant="outline">
            <ThemedText style={styles.pillText}>{capitalize(mode)}</ThemedText>
          </Pill>
        </View>
        {!selectedDate ? (
          <ThemedText style={styles.mutedText}>Select a day to see details.</ThemedText>
        ) : selectedEntries.length === 0 ? (
          <ThemedText style={styles.mutedText}>No entries for this day.</ThemedText>
        ) : (
          selectedEntries.map((entry, index) => (
            <View key={`${selectedDate}-${index}`} style={styles.detailRow}>
              <ThemedText type="defaultSemiBold">{entry.title}</ThemedText>
              {entry.subtitle ? (
                <ThemedText style={styles.mutedText}>{entry.subtitle}</ThemedText>
              ) : null}
            </View>
          ))
        )}
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeader}>
          <ThemedText type="subtitle">Manage schedules</ThemedText>
          <Pill variant="outline">
            <ThemedText style={styles.pillText}>{capitalize(mode)}</ThemedText>
          </Pill>
        </View>
        {user?.schedules?.length ? (
          user.schedules.map((schedule) => (
            <View key={schedule.id} style={styles.scheduleRow}>
              <ThemedText type="defaultSemiBold">{schedule.name || 'Workout'}</ThemedText>
              <View style={styles.row}>
                <Pressable style={styles.secondaryButton}>
                  <ThemedText style={styles.secondaryButtonText}>Edit</ThemedText>
                </Pressable>
                <Pressable style={styles.dangerButton}>
                  <ThemedText style={styles.dangerText}>Remove</ThemedText>
                </Pressable>
              </View>
            </View>
          ))
        ) : (
          <ThemedText style={styles.mutedText}>No schedules yet.</ThemedText>
        )}
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  monthRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  navButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
  },
  navText: {
    color: theme.colors.mutedText,
  },
  weekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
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
    gap: theme.spacing.sm,
  },
  dayCell: {
    width: '13%',
    minHeight: 44,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  daySelected: {
    borderColor: theme.colors.accentBlue,
    backgroundColor: theme.colors.accentBlueSoft,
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
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  pillText: {
    color: theme.colors.text,
    fontSize: 12,
  },
  detailRow: {
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.xs,
  },
  scheduleRow: {
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  row: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.xs + 2,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.sm,
  },
  secondaryButtonText: {
    color: theme.colors.accentBlue,
  },
  dangerButton: {
    borderWidth: 1,
    borderColor: theme.colors.danger,
    paddingVertical: theme.spacing.xs + 2,
    paddingHorizontal: theme.spacing.md,
    borderRadius: theme.radii.sm,
  },
  dangerText: {
    color: theme.colors.danger,
  },
});

type CalendarCell = { day: number; dateStr: string } | null;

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
): Map<string, Array<{ title: string; subtitle?: string }>> {
  const map = new Map<string, Array<{ title: string; subtitle?: string }>>();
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
      map.get(log.date)?.push({ title, subtitle });
    });
  } else {
    user.measurementLogs.forEach((entry) => {
      if (!isInMonth(entry.date)) return;
      if (mode === 'weight' && typeof entry.weight !== 'number') return;
      const title = mode === 'weight' ? 'Weight' : 'Measurements';
      const subtitle =
        mode === 'weight' && typeof entry.weight === 'number'
          ? `${entry.weight.toFixed(1)}`
          : undefined;
      if (!map.has(entry.date)) map.set(entry.date, []);
      map.get(entry.date)?.push({ title, subtitle });
    });
  }
  return map;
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

import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import type { Href } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { PickerSheet } from '@/ui/PickerSheet';
import { InfoModal } from '@/ui/InfoModal';
import { getAllWorkoutTemplates } from '@/core/workoutTemplates';
import { generateId } from '@/core/ids';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function WorkoutsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ editScheduleId?: string }>();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const createUser = useAppStore((state) => state.createUser);
  const updateCurrentUser = useAppStore((state) => state.updateCurrentUser);
  const currentUser = useCurrentUser();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [scheduleMode, setScheduleMode] = useState<'multi' | 'weekly'>('weekly');
  const [selectedScheduleDay, setSelectedScheduleDay] = useState(0);
  const [selectedScheduleDates, setSelectedScheduleDates] = useState<string[]>([]);
  const [selectedScheduleTemplateId, setSelectedScheduleTemplateId] = useState<string>('custom');
  const [scheduleName, setScheduleName] = useState('');
  const [editingScheduleId, setEditingScheduleId] = useState<string | null>(null);
  const [scheduleCalendarDate, setScheduleCalendarDate] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [pickerState, setPickerState] = useState<PickerState | null>(null);
  const [info, setInfo] = useState<{ title: string; message: string } | null>(null);

  const templates = useMemo(() => {
    const list = getAllWorkoutTemplates(currentUser);
    return [...list].sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
  }, [currentUser]);
  const selectedTemplate = templates.find((template) => template.id === selectedTemplateId) ?? null;
  const scheduleTemplate =
    selectedScheduleTemplateId === 'custom'
      ? null
      : templates.find((template) => template.id === selectedScheduleTemplateId) ?? null;

  useEffect(() => {
    if (!currentUser?.schedules) return;
    const scheduleId = params?.editScheduleId ? String(params.editScheduleId) : null;
    if (!scheduleId) {
      setEditingScheduleId(null);
      return;
    }
    const schedule = currentUser.schedules.find((item) => item.id === scheduleId);
    if (!schedule) return;
    setEditingScheduleId(scheduleId);
    const scheduleDates = schedule.dates ?? [];
    const isMulti = Array.isArray(scheduleDates) && scheduleDates.length > 0;
    if (isMulti) {
      setScheduleMode('multi');
      setSelectedScheduleDates([...scheduleDates]);
      const [year, month] = String(scheduleDates[0]).split('-').map(Number);
      if (year && month) {
        setScheduleCalendarDate(new Date(year, month - 1, 1));
      }
    } else {
      setScheduleMode('weekly');
      const day = typeof schedule.weekday === 'number' ? schedule.weekday : schedule.days?.[0] ?? 0;
      setSelectedScheduleDay(day);
    }
    if (schedule.templateId) {
      setSelectedScheduleTemplateId(schedule.templateId);
      setScheduleName('');
    } else {
      setSelectedScheduleTemplateId('custom');
      setScheduleName(schedule.name || '');
    }
  }, [currentUser?.schedules, params?.editScheduleId]);

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={currentUser?.name} scroll={false}>
        <ThemedText type="subtitle">Loading workouts...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      currentUserName={currentUser?.name}
      onUserPress={() => router.push(currentUser ? '/profile' : '/onboarding')}
      onNewPress={() => router.push('/workout/new' as Href)}>
      <ThemedText type="title">Workouts</ThemedText>
      <ThemedText style={styles.mutedText}>
        Log your sessions and review your complete workout history.
      </ThemedText>

      {!currentUser ? (
        <GlassCard>
          <ThemedText type="subtitle">Create your character</ThemedText>
          <ThemedText style={styles.mutedText}>
            Add a character to start logging workouts.
          </ThemedText>
          <PrimaryButton title="Create User" onPress={() => void createUser('AJ')} />
        </GlassCard>
      ) : (
        <GlassCard variant="elevated">
          <View style={styles.cardHeaderInline}>
            <View>
              <ThemedText type="subtitle">Start a workout</ThemedText>
              <ThemedText style={styles.mutedText}>
                Choose a new session, a template, or open history.
              </ThemedText>
            </View>
            <Pill variant="neutral" style={styles.badgeSoft}>
              <ThemedText style={styles.badgeText}>Quick start</ThemedText>
            </Pill>
          </View>

          <View style={styles.launcherGrid}>
            <Pressable
              style={styles.launcherCard}
              onPress={() => router.push('/workout/new' as Href)}>
              <ThemedText type="defaultSemiBold">New workout</ThemedText>
              <ThemedText style={styles.mutedText}>Build your session from scratch.</ThemedText>
              <Pill variant="active" style={styles.badgeAccent}>
                <ThemedText style={styles.badgeAccentText}>Start</ThemedText>
              </Pill>
            </Pressable>

            <View style={styles.launcherCard}>
              <ThemedText type="defaultSemiBold">Template workout</ThemedText>
              <ThemedText style={styles.mutedText}>Load a prebuilt routine.</ThemedText>
              <View style={styles.templateControls}>
                <Pressable
                  style={styles.selectButton}
                  onPress={() => {
                    if (!templates.length) {
                      setInfo({
                        title: 'No templates yet',
                        message: 'Save a workout as a template first.',
                      });
                      return;
                    }
                    setPickerState({
                      kind: 'template',
                      title: 'Select a template',
                      items: templates.map((template) => ({
                        label: template.name,
                        value: template.id,
                      })),
                      selectedValue: selectedTemplateId ?? undefined,
                      searchable: true,
                    });
                  }}>
                  <ThemedText style={styles.selectText}>
                    {selectedTemplate?.name ?? 'Select a template'}
                  </ThemedText>
                </Pressable>
                <Pressable
                  style={styles.secondaryButton}
                  onPress={() => {
                    if (!selectedTemplateId) {
                      setInfo({
                        title: 'Select a template',
                        message: 'Pick a template first.',
                      });
                      return;
                    }
                    router.push({ pathname: '/workout/new', params: { templateId: selectedTemplateId } });
                  }}>
                  <ThemedText style={styles.secondaryButtonText}>Use template</ThemedText>
                </Pressable>
                <Pressable
                  style={styles.secondaryButton}
                  onPress={() =>
                    setPickerState({
                      kind: 'templateMode',
                      title: 'Templates',
                      items: [
                        { label: 'View templates', value: 'view' },
                        { label: 'Edit templates', value: 'edit' },
                      ],
                    })
                  }>
                  <ThemedText style={styles.secondaryButtonText}>Templates</ThemedText>
                </Pressable>
              </View>
            </View>

            <View style={styles.launcherCard}>
              <ThemedText type="defaultSemiBold">Schedule training</ThemedText>
              <ThemedText style={styles.mutedText}>
                Plan your week with a repeating workout.
              </ThemedText>
              <View style={styles.scheduleControls}>
                <View style={styles.scheduleModeRow}>
                  <Pressable
                    style={[
                      styles.modeButton,
                      scheduleMode === 'multi' ? styles.modeButtonActive : null,
                    ]}
                    onPress={() => setScheduleMode('multi')}>
                    <ThemedText
                      style={[
                        styles.modeButtonText,
                        scheduleMode === 'multi' ? styles.modeButtonTextActive : null,
                      ]}>
                      Pick days
                    </ThemedText>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.modeButton,
                      scheduleMode === 'weekly' ? styles.modeButtonActive : null,
                    ]}
                    onPress={() => setScheduleMode('weekly')}>
                    <ThemedText
                      style={[
                        styles.modeButtonText,
                        scheduleMode === 'weekly' ? styles.modeButtonTextActive : null,
                      ]}>
                      Repeat weekly
                    </ThemedText>
                  </Pressable>
                </View>
                {scheduleMode === 'weekly' ? (
                  <Pressable
                    style={styles.selectButton}
                    onPress={() =>
                      setPickerState({
                        kind: 'scheduleDay',
                        title: 'Select day',
                        items: WEEKDAYS.map((day, index) => ({ label: day, value: String(index) })),
                        selectedValue: String(selectedScheduleDay),
                      })
                    }>
                    <ThemedText style={styles.selectText}>{WEEKDAYS[selectedScheduleDay]}</ThemedText>
                  </Pressable>
                ) : (
                  <View style={styles.scheduleCalendar}>
                    <View style={styles.scheduleCalendarNav}>
                      <Pressable
                        style={styles.navButton}
                        onPress={() => setScheduleCalendarDate(prevMonth(scheduleCalendarDate))}>
                        <ThemedText style={styles.navText}>Prev</ThemedText>
                      </Pressable>
                      <ThemedText style={styles.monthLabel}>
                        {formatMonthLabel(scheduleCalendarDate)}
                      </ThemedText>
                      <Pressable
                        style={styles.navButton}
                        onPress={() => setScheduleCalendarDate(nextMonth(scheduleCalendarDate))}>
                        <ThemedText style={styles.navText}>Next</ThemedText>
                      </Pressable>
                    </View>
                    <View style={styles.weekHeader}>
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
                        <ThemedText key={day} style={styles.weekText}>
                          {day}
                        </ThemedText>
                      ))}
                    </View>
                    <View style={styles.calendarGrid}>
                      {buildCalendarGrid(scheduleCalendarDate).map((cell, index) => {
                        if (!cell) {
                          return (
                            <View
                              key={`empty-${index}`}
                              style={[styles.calendarDay, styles.calendarDayEmpty]}
                            />
                          );
                        }
                        const active = selectedScheduleDates.includes(cell.dateStr);
                        return (
                          <Pressable
                            key={cell.dateStr}
                            style={[
                              styles.calendarDay,
                              active ? styles.calendarDayActive : null,
                            ]}
                            onPress={() =>
                              setSelectedScheduleDates((prev) =>
                                toggleScheduleDate(prev, cell.dateStr),
                              )
                            }>
                            <ThemedText style={styles.calendarDayText}>{cell.day}</ThemedText>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                )}
                <Pressable
                  style={styles.selectButton}
                  onPress={() => {
                    setPickerState({
                      kind: 'scheduleTemplate',
                      title: 'Select template',
                      items: [
                        { label: 'Custom workout', value: 'custom' },
                        ...templates.map((template) => ({
                          label: template.name,
                          value: template.id,
                        })),
                      ],
                      selectedValue: selectedScheduleTemplateId,
                      searchable: true,
                    });
                  }}
                >
                  <ThemedText style={styles.selectText}>
                    {selectedScheduleTemplateId === 'custom'
                      ? 'Custom workout'
                      : scheduleTemplate?.name ?? 'Custom workout'}
                  </ThemedText>
                </Pressable>
                {selectedScheduleTemplateId === 'custom' ? (
                  <TextInput
                    style={styles.textInput}
                    placeholder="Workout name"
                    placeholderTextColor={theme.colors.mutedText}
                    value={scheduleName}
                    onChangeText={setScheduleName}
                  />
                ) : null}
                <Pressable
                  style={styles.secondaryButton}
                  onPress={async () => {
                    if (!currentUser) return;
                    const isMulti = scheduleMode === 'multi';
                    if (isMulti && selectedScheduleDates.length === 0) {
                      setInfo({ title: 'Pick days', message: 'Select at least one date.' });
                      return;
                    }
                    if (!isMulti && selectedScheduleDay < 0) {
                      setInfo({ title: 'Pick day', message: 'Select a weekday.' });
                      return;
                    }
                    const template =
                      selectedScheduleTemplateId === 'custom'
                        ? null
                        : templates.find((item) => item.id === selectedScheduleTemplateId) ?? null;
                    if (!template && selectedScheduleTemplateId !== 'custom') {
                      setInfo({ title: 'Select template', message: 'Pick a workout template.' });
                      return;
                    }
                    const name =
                      selectedScheduleTemplateId === 'custom'
                        ? scheduleName.trim()
                        : template?.name ?? '';
                    if (selectedScheduleTemplateId === 'custom' && !name) {
                      setInfo({ title: 'Workout name required', message: 'Enter a workout name.' });
                      return;
                    }
                    const schedule = {
                      id: editingScheduleId ?? generateId('schedule'),
                      dates: isMulti ? [...selectedScheduleDates].sort() : undefined,
                      days: !isMulti ? [selectedScheduleDay] : undefined,
                      weekday: !isMulti ? selectedScheduleDay : undefined,
                      templateId:
                        selectedScheduleTemplateId === 'custom'
                          ? undefined
                          : selectedScheduleTemplateId,
                      name,
                      createdAt: new Date().toISOString(),
                      repeat: scheduleMode,
                    };
                    const existing = currentUser.schedules ?? [];
                    const nextSchedules = editingScheduleId
                      ? existing.map((item) => (item.id === editingScheduleId ? schedule : item))
                      : [...existing, schedule];
                    await updateCurrentUser({ schedules: nextSchedules });
                    setScheduleName('');
                    setEditingScheduleId(null);
                    if (isMulti) {
                      setSelectedScheduleDates([]);
                    }
                    setInfo({
                      title: editingScheduleId ? 'Schedule updated' : 'Schedule added',
                      message: 'Workout scheduled successfully.',
                    });
                  }}>
                  <ThemedText style={styles.secondaryButtonText}>Add to schedule</ThemedText>
                </Pressable>
              </View>
              <ThemedText style={styles.mutedText}>
                Scheduled workouts appear on the calendar.
              </ThemedText>
            </View>

            <Pressable
              style={styles.launcherCard}
              onPress={() => router.push('/workout/history' as const)}>
              <ThemedText type="defaultSemiBold">History</ThemedText>
              <ThemedText style={styles.mutedText}>Review and edit past workouts.</ThemedText>
              <Pill variant="neutral" style={styles.badgeSoft}>
                <ThemedText style={styles.badgeText}>Manage</ThemedText>
              </Pill>
            </Pressable>
          </View>
        </GlassCard>
      )}
      <PickerSheet
        visible={Boolean(pickerState)}
        title={pickerState?.title ?? ''}
        items={pickerState?.items ?? []}
        selectedValue={pickerState?.selectedValue}
        searchable={pickerState?.searchable}
        onClose={() => setPickerState(null)}
        onSelect={(value) => {
          if (!pickerState) return;
          if (pickerState.kind === 'template') {
            setSelectedTemplateId(value);
          }
          if (pickerState.kind === 'scheduleDay') {
            const next = Number(value);
            setSelectedScheduleDay(Number.isNaN(next) ? 0 : next);
          }
          if (pickerState.kind === 'scheduleTemplate') {
            setSelectedScheduleTemplateId(value);
          }
          if (pickerState.kind === 'templateMode') {
            router.push(
              value === 'edit'
                ? { pathname: '/workout/templates', params: { mode: 'edit' } }
                : '/workout/templates',
            );
          }
          setPickerState(null);
        }}
      />
      <InfoModal
        visible={Boolean(info)}
        title={info?.title ?? ''}
        message={info?.message ?? ''}
        onClose={() => setInfo(null)}
      />
    </Screen>
  );
}

type PickerState = {
  kind: 'template' | 'templateMode' | 'scheduleDay' | 'scheduleTemplate';
  title: string;
  items: { label: string; value: string }[];
  selectedValue?: string;
  searchable?: boolean;
};

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  badgeSoft: {
    backgroundColor: 'rgba(20, 27, 60, 0.9)',
  },
  badgeAccent: {
    backgroundColor: 'rgba(75, 140, 255, 0.18)',
    borderColor: 'rgba(124, 255, 196, 0.6)',
  },
  badgeAccentText: {
    color: theme.colors.accentTeal,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
    backgroundColor: 'rgba(11, 20, 40, 0.8)',
  },
  secondaryButtonText: {
    color: theme.colors.text,
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
  },
  cardHeaderInline: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  launcherGrid: {
    marginTop: theme.spacing.md,
    gap: theme.spacing.md,
  },
  launcherCard: {
    borderWidth: 1,
    borderColor: 'rgba(90, 118, 255, 0.25)',
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    backgroundColor: 'rgba(12, 17, 34, 0.9)',
  },
  templateControls: {
    gap: theme.spacing.sm,
  },
  scheduleControls: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  scheduleModeRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  modeButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.xs + 2,
    alignItems: 'center',
    backgroundColor: 'rgba(11, 20, 40, 0.6)',
  },
  modeButtonActive: {
    borderColor: 'rgba(124, 255, 196, 0.6)',
    backgroundColor: 'rgba(75, 140, 255, 0.18)',
  },
  modeButtonText: {
    color: theme.colors.mutedText,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  modeButtonTextActive: {
    color: theme.colors.accentTeal,
  },
  dayChips: {
  },
  selectButton: {
    borderWidth: 1,
    borderColor: 'rgba(88, 118, 200, 0.35)',
    backgroundColor: 'rgba(24, 32, 60, 0.8)',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
  },
  selectText: {
    color: theme.colors.text,
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
  },
  textInput: {
    borderWidth: 1,
    borderColor: 'rgba(61, 79, 150, 0.9)',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    color: theme.colors.text,
    backgroundColor: 'rgba(6, 11, 28, 0.96)',
  },
  scheduleList: {
  },
  scheduleCalendar: {
    gap: theme.spacing.sm,
  },
  scheduleCalendarNav: {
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
  },
  weekText: {
    width: `${100 / 7}%`,
    textAlign: 'center',
    fontSize: 11,
    color: theme.colors.mutedText,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignContent: 'flex-start',
  },
  calendarDay: {
    width: '14.2857%',
    minHeight: 40,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(80, 110, 200, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(12, 18, 38, 0.85)',
    marginBottom: theme.spacing.xs,
  },
  calendarDayEmpty: {
    backgroundColor: 'transparent',
    borderStyle: 'dashed',
    borderColor: 'rgba(60, 76, 140, 0.25)',
  },
  calendarDayActive: {
    borderColor: 'rgba(124, 255, 196, 0.9)',
    backgroundColor: 'rgba(75, 140, 255, 0.3)',
  },
  calendarDayText: {
    fontSize: 12,
    color: theme.colors.text,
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

function formatMonthLabel(date: Date): string {
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function prevMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() - 1, 1);
}

function nextMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 1);
}

function toggleScheduleDate(list: string[], dateStr: string): string[] {
  if (list.includes(dateStr)) {
    return list.filter((item) => item !== dateStr);
  }
  return [...list, dateStr].sort();
}

import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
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

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export default function WorkoutsScreen() {
  const router = useRouter();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const createUser = useAppStore((state) => state.createUser);
  const currentUser = useCurrentUser();
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [selectedScheduleDay, setSelectedScheduleDay] = useState(0);
  const [selectedScheduleTemplateId, setSelectedScheduleTemplateId] = useState<string>('custom');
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
                  onPress={() => router.push('/workout/templates' as const)}>
                  <ThemedText style={styles.secondaryButtonText}>My Templates</ThemedText>
                </Pressable>
              </View>
            </View>

            <View style={styles.launcherCard}>
              <ThemedText type="defaultSemiBold">Schedule training</ThemedText>
              <ThemedText style={styles.mutedText}>
                Plan your week with a repeating workout.
              </ThemedText>
              <View style={styles.scheduleControls}>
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
                <TextInput
                  style={styles.textInput}
                  placeholder="Workout name"
                  placeholderTextColor={theme.colors.mutedText}
                />
                <Pressable
                  style={styles.secondaryButton}
                  onPress={() =>
                    setInfo({
                      title: 'Coming soon',
                      message: 'Scheduling will be available soon in AlphaForm.',
                    })
                  }>
                  <ThemedText style={styles.secondaryButtonText}>Add to schedule</ThemedText>
                </Pressable>
              </View>
              <ThemedText style={styles.mutedText}>No scheduled workouts yet.</ThemedText>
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
  kind: 'template' | 'scheduleDay' | 'scheduleTemplate';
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
});

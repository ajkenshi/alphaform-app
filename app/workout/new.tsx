import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

import {
  EXERCISE_LIBRARY,
  getBodyweightLoadFactor,
  getExerciseNameForUser,
} from '@/core/exerciseLibrary';
import { getExerciseMedia, MEDIA_ENABLED } from '@/core/exerciseMedia';
import type { CustomExercise, StrengthLoadType, User, WorkoutTemplate, Workset } from '@/core/models';
import { normalizeWorkoutLog, normalizeWorkset } from '@/core/validation';
import { todayISO } from '@/core/date';
import { formatDurationMinutes, getCardioDistanceLabel, isStairClimber, parseDurationInput } from '@/core/cardio';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { generateId } from '@/core/ids';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { PickerSheet } from '@/ui/PickerSheet';
import { CustomExerciseModal } from '@/ui/CustomExerciseModal';
import { getAllWorkoutTemplates } from '@/core/workoutTemplates';
import { ConfirmModal } from '@/ui/ConfirmModal';
import { ExerciseMediaDrawer } from '@/ui/ExerciseMediaDrawer';

export default function NewWorkoutScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    templateId?: string;
    editTemplateId?: string;
    date?: string;
    name?: string;
  }>();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const addWorkoutLog = useAppStore((state) => state.addWorkoutLog);
  const updateCurrentUser = useAppStore((state) => state.updateCurrentUser);
  const addCustomExercise = useAppStore((state) => state.addCustomExercise);
  const toggleFavoriteExercise = useAppStore((state) => state.toggleFavoriteExercise);
  const settings = useAppStore((state) => state.data.settings);
  const user = useCurrentUser();
  const customExercises = user?.customExercises ?? [];
  const favoriteExerciseIds = MEDIA_ENABLED ? user?.favoriteExerciseIds ?? [] : [];

  const [date, setDate] = useState(todayISO);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [cards, setCards] = useState<WorkoutCard[]>(() => [createEmptyCard()]);
  const [templateName, setTemplateName] = useState('');
  const weightUnit = settings.units === 'metric' ? 'kg' : 'lbs';
  const [pickerState, setPickerState] = useState<PickerState | null>(null);
  const [customExerciseModal, setCustomExerciseModal] = useState<CustomExerciseModalState | null>(
    null,
  );
  const [editTemplateId, setEditTemplateId] = useState<string | null>(null);
  const isEditingTemplate = Boolean(editTemplateId);
  const [isRestoringDraft, setIsRestoringDraft] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [mediaPreview, setMediaPreview] = useState<{
    id: string;
    name: string;
    groupKey: string | null;
  } | null>(null);

  useEffect(() => {
    if (params?.editTemplateId) {
      setEditTemplateId(String(params.editTemplateId));
    }
    if (params?.date) {
      setDate(String(params.date));
    }
    if (params?.name) {
      setName(String(params.name));
    }
  }, [params?.date, params?.name, params?.editTemplateId]);

  // Restore draft if available
  useEffect(() => {
    const restoreDraft = async () => {
      setIsRestoringDraft(true);
      try {
        const raw = await AsyncStorage.getItem(DRAFT_KEY);
        if (!raw) return;
        const draft = JSON.parse(raw);
        if (draft?.cards?.length) setCards(draft.cards);
        if (draft?.date) setDate(draft.date);
        if (draft?.name) setName(draft.name);
      } catch {
        // ignore draft errors silently
      } finally {
        setIsRestoringDraft(false);
      }
    };
    restoreDraft();
  }, []);

  useEffect(() => {
    if (!user || !params?.templateId) return;
    const templateId = String(params.templateId);
    const template = getAllWorkoutTemplates(user).find((item) => item.id === templateId);
    if (!template) return;
    setCards(cardsFromWorksets(template.worksets || []));
    setName(template.name || '');
  }, [user, params?.templateId]);

  useEffect(() => {
    if (!user || !editTemplateId) return;
    const templateId = editTemplateId;
    const template = getAllWorkoutTemplates(user).find((item) => item.id === templateId);
    if (!template) return;
    setCards(cardsFromWorksets(template.worksets || []));
    setName(template.name || '');
    setTemplateName(template.name || '');
  }, [user, editTemplateId]);

  const groupKeys = useMemo(() => {
    const keys = Object.keys(EXERCISE_LIBRARY);
    return GROUP_ORDER.filter((key) => keys.includes(key));
  }, []);

  const handleAddWorkset = (cardId: string) => {
    setMessage('');
    setCards((prev) =>
      prev.map((card) => {
        if (card.id !== cardId) return card;
        if (!card.groupKey || !card.exerciseId) {
          setMessage('Select a group and exercise.');
          return card;
        }
        if (card.type === 'cardio') {
          let minutes = parseDurationInput(card.durationMinutes);
          let distance = parseDistanceInput(card.distance, card.exerciseId);
          if (card.sets.length > 0) {
            const last = card.sets[card.sets.length - 1];
            minutes = typeof last.durationMinutes === 'number' ? last.durationMinutes : minutes;
            distance = typeof last.distance === 'number' ? last.distance : distance;
          }
          if (!minutes || minutes <= 0) {
            setMessage('Enter a duration.');
            return card;
          }
          return {
            ...card,
            sets: [
              ...card.sets,
              {
                durationMinutes: minutes,
                distance: distance ?? undefined,
              },
            ],
            durationMinutes: formatDurationMinutes(minutes),
            distance: typeof distance === 'number' ? formatDistanceInputValue(distance, card.exerciseId) : '',
          };
        }
        let repsValue = toNumber(card.reps);
        let weightValue = toNumber(card.weight);
        const loadType = getLoadTypeForCard(card);
        const requiresWeight = !isBodyweightExercise(card.exerciseId) || loadType !== 'bodyweight';
        if (card.sets.length > 0) {
          const last = card.sets[card.sets.length - 1];
          repsValue = typeof last.reps === 'number' ? last.reps : repsValue;
          weightValue = typeof last.weight === 'number' ? last.weight : weightValue;
        }
        const safeWeight = typeof weightValue === 'number' ? weightValue : undefined;
        if (!repsValue || (requiresWeight && typeof safeWeight !== 'number')) {
          setMessage(requiresWeight ? 'Enter reps and weight.' : 'Enter reps.');
          return card;
        }
        return {
          ...card,
          sets: [
            ...card.sets,
            { reps: repsValue, weight: requiresWeight ? safeWeight : undefined },
          ],
          reps: String(repsValue),
          weight: requiresWeight ? String(safeWeight) : '',
        };
      }),
    );
  };

  const handleAddExerciseCard = () => {
    setCards((prev) => [...prev, createEmptyCard()]);
  };

  const handleCopyPreviousWorkout = () => {
    if (!user || !Array.isArray(user.logs) || !user.logs.length) {
      setMessage('No previous workout to copy.');
      return;
    }
    const sorted = [...user.logs].sort((a, b) => (a.date > b.date ? -1 : 1));
    const last = sorted[0];
    if (!last || !last.worksets?.length) {
      setMessage('Last workout has no sets.');
      return;
    }
    setCards(cardsFromWorksets(last.worksets));
    setName(last.name || '');
    setDate(todayISO);
    setMessage('Loaded previous workout.');
  };

  const handleCancelWorkout = async () => {
    await AsyncStorage.removeItem(DRAFT_KEY);
    await AsyncStorage.removeItem(PENDING_KEY);
    setCards([createEmptyCard()]);
    setName('');
    setMessage('');
    router.replace({ pathname: '/(tabs)/workouts' });
  };

  const handleRemoveExerciseCard = (cardId: string) => {
    setCards((prev) => (prev.length <= 1 ? prev : prev.filter((card) => card.id !== cardId)));
  };

  const handlePreset = (cardId: string, field: 'reps' | 'weight', value: number) => {
    updateCard(cardId, { [field]: String(value) } as Partial<WorkoutCard>);
  };

  const handleRepeatLastSet = (cardId: string) => {
    setCards((prev) =>
      prev.map((card) => {
        if (card.id !== cardId) return card;
        if (!card.sets.length) return card;
        const last = card.sets[card.sets.length - 1];
        return { ...card, sets: [...card.sets, { ...last }] };
      }),
    );
  };

  const handleOpenMedia = (card: WorkoutCard) => {
    if (!MEDIA_ENABLED || !card.exerciseId) return;
    const label = getExerciseNameForUser(card.exerciseId, customExercises) ?? card.exerciseId;
    setMediaPreview({
      id: card.exerciseId,
      name: label,
      groupKey: card.groupKey ?? null,
    });
  };

  const updateCard = (cardId: string, patch: Partial<WorkoutCard>) => {
    setCards((prev) => prev.map((card) => (card.id === cardId ? { ...card, ...patch } : card)));
  };

  const updateSet = (cardId: string, index: number, patch: Partial<WorkoutCardSet>) => {
    setCards((prev) =>
      prev.map((card) => {
        if (card.id !== cardId) return card;
        const nextSets = card.sets.map((set, setIndex) =>
          setIndex === index ? { ...set, ...patch } : set,
        );
        return { ...card, sets: nextSets };
      }),
    );
  };

  const removeSet = (cardId: string, index: number) => {
    setCards((prev) =>
      prev.map((card) => {
        if (card.id !== cardId) return card;
        const nextSets = card.sets.filter((_, setIndex) => setIndex !== index);
        return { ...card, sets: nextSets };
      }),
    );
  };

  const handleSave = async () => {
    setMessage('');
    if (!user) {
      setMessage('Create a user first.');
      return;
    }
    const worksets = buildWorksets(cards, user);
    if (!worksets.length) {
      setMessage('Add at least one workset.');
      return;
    }
    const normalized = normalizeWorkoutLog({
      date,
      name,
      worksets,
    });
    if (!normalized.worksets.length) {
      setMessage('Workout is incomplete.');
      return;
    }
    try {
      await addWorkoutLog(normalized);
      await AsyncStorage.removeItem(DRAFT_KEY);
      router.replace({ pathname: '/workout/summary', params: { date: normalized.date } });
    } catch {
      try {
        const raw = (await AsyncStorage.getItem(PENDING_KEY)) || '[]';
        const queued = JSON.parse(raw);
        queued.push(normalized);
        await AsyncStorage.setItem(PENDING_KEY, JSON.stringify(queued));
        setMessage('Saved offline. Will retry when online.');
      } catch {
        setMessage('Unable to save right now. Please try again.');
      }
    }
  };

  const handleSaveTemplate = async () => {
    setMessage('');
    if (!user) {
      setMessage('Create a user first.');
      return;
    }
    if (!templateName.trim()) {
      setMessage('Enter a template name.');
      return;
    }
    const detailedWorksets = buildWorksets(cards, user);
    const worksets = detailedWorksets.length ? detailedWorksets : buildTemplateWorksets(cards, user);
    if (!worksets.length) {
      setMessage('Add at least one exercise.');
      return;
    }
    const existing = user.workoutTemplates || [];
    const existingIndex = editTemplateId
      ? existing.findIndex((item) => item.id === editTemplateId)
      : -1;
    const nextTemplate: WorkoutTemplate = {
      id: editTemplateId ?? generateId('template'),
      name: templateName.trim(),
      worksets: worksets.map((ws) => ({ ...ws })),
      createdAt: existingIndex >= 0 ? existing[existingIndex].createdAt : new Date().toISOString(),
    };
    const nextTemplates =
      existingIndex >= 0
        ? existing.map((item, index) => (index === existingIndex ? nextTemplate : item))
        : [...existing, nextTemplate];
    await updateCurrentUser({ workoutTemplates: nextTemplates });
    setTemplateName('');
    if (existingIndex >= 0) {
      router.replace({ pathname: '/workout/templates', params: { mode: 'edit' } });
      return;
    }
    setMessage('Template saved.');
  };

  // Autosave draft
  useEffect(() => {
    if (isRestoringDraft) return;
    const saveDraft = async () => {
      try {
        const payload = JSON.stringify({ cards, date, name });
        await AsyncStorage.setItem(DRAFT_KEY, payload);
      } catch {
        // silent fail
      }
    };
    saveDraft();
  }, [cards, date, name, isRestoringDraft]);

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Loading...</ThemedText>
      </Screen>
    );
  }

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      scroll
    >
      <View style={styles.topRow}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <ThemedText style={styles.backButtonText}>Back</ThemedText>
        </Pressable>
        <Pressable style={styles.copyButton} onPress={handleCopyPreviousWorkout}>
          <ThemedText style={styles.copyButtonText}>Copy previous workout</ThemedText>
        </Pressable>
      </View>

      <GlassCard variant="elevated">
        <View style={styles.headerRow}>
          <View>
            <ThemedText type="title">New Workout</ThemedText>
            <ThemedText style={styles.mutedText}>{user ? user.name : 'No user selected'}</ThemedText>
          </View>
          <View style={styles.badgeRow}>
            <Pill variant="neutral" style={styles.sessionBadge}>
              <ThemedText style={styles.badgeText}>Today&apos;s session</ThemedText>
            </Pill>
            {isEditingTemplate ? (
              <Pill variant="outline" style={styles.editBadge}>
                <ThemedText style={styles.editBadgeText}>Editing template</ThemedText>
              </Pill>
            ) : null}
          </View>
        </View>

        <ThemedText style={styles.label}>Date</ThemedText>
        <TextInput
          style={styles.input}
          value={date}
          onChangeText={setDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={theme.colors.mutedText}
          autoCapitalize="none"
        />
        <ThemedText style={styles.label}>
          {isEditingTemplate ? 'Template name' : 'Workout name (optional)'}
        </ThemedText>
        <TextInput
          style={styles.input}
          value={isEditingTemplate ? templateName : name}
          onChangeText={(value) => {
            if (isEditingTemplate) {
              setTemplateName(value);
            } else {
              setName(value);
            }
          }}
          placeholder={isEditingTemplate ? 'Template name' : 'Workout name (optional)'}
          placeholderTextColor={theme.colors.mutedText}
        />

        <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>Sets of the day</ThemedText>

        {cards.map((card) => {
          const exerciseOptions = card.groupKey
            ? getExercisePickerItems(
                card.groupKey,
                customExercises,
                MEDIA_ENABLED ? favoriteExerciseIds : [],
              )
            : [];
          const selectedExerciseValue = getBaseIdForVariation(card.exerciseId) ?? card.exerciseId;
          const isBodyweight = isBodyweightExercise(card.exerciseId);
          const loadType = getLoadTypeForCard(card);
          const requiresWeight = !isBodyweight || loadType !== 'bodyweight';
          const weightPlaceholder = getWeightPlaceholder(card, weightUnit);
          const cardioDistanceLabel = getCardioDistanceLabel(card.exerciseId, settings.units);
          const isStair = isStairClimber(card.exerciseId);
          const distanceStep = isStair ? 1 : 0.1;
          const distancePrecision = isStair ? 0 : 1;
          return (
            <View key={card.id} style={styles.exerciseCard}>
              <View style={styles.exerciseHeader}>
                <View style={styles.pickerRow}>
                  <Pressable
                    style={styles.pickerField}
                    onPress={() =>
                      setPickerState({
                        cardId: card.id,
                        kind: 'group',
                        title: 'Muscle Group',
                        items: groupKeys.map((group) => ({
                          label: labelFromGroupKey(group),
                          value: group,
                        })),
                        selectedValue: card.groupKey,
                        searchable: true,
                      })
                    }
                  >
                    <ThemedText style={styles.pickerText}>
                      {card.groupKey ? labelFromGroupKey(card.groupKey) : 'Muscle Group'}
                    </ThemedText>
                  </Pressable>
                  <Pressable
                    style={[styles.pickerField, !card.groupKey ? styles.pickerFieldDisabled : null]}
                    onPress={() => {
                      if (!card.groupKey) return;
                      setPickerState({
                        cardId: card.id,
                        kind: 'exercise',
                        title: 'Exercise',
                        items: exerciseOptions,
                        selectedValue: selectedExerciseValue,
                        searchable: true,
                      });
                    }}
                  >
                    <ThemedText style={styles.pickerText}>
                      {card.exerciseId
                        ? getExerciseNameForUser(card.exerciseId, customExercises) ?? card.exerciseId
                        : 'Exercise'}
                    </ThemedText>
                  </Pressable>
                </View>
                <Pressable style={styles.removeButton} onPress={() => handleRemoveExerciseCard(card.id)}>
                  <ThemedText style={styles.removeButtonText}>X</ThemedText>
                </Pressable>
              </View>
              {MEDIA_ENABLED ? (
                <View style={styles.mediaRow}>
                  <Pressable
                    style={[styles.mediaButton, !card.exerciseId ? styles.mediaButtonDisabled : null]}
                    onPress={() => handleOpenMedia(card)}
                    disabled={!card.exerciseId}
                  >
                    <Ionicons name="play-circle" size={16} color={theme.colors.accentTeal} />
                    <ThemedText style={styles.mediaButtonText}>
                      {card.exerciseId ? 'Media & tips' : 'Select an exercise'}
                    </ThemedText>
                  </Pressable>
                  <Pressable
                    style={[
                      styles.pinButton,
                      card.exerciseId && favoriteExerciseIds.includes(card.exerciseId)
                        ? styles.pinButtonActive
                        : null,
                      !card.exerciseId ? styles.mediaButtonDisabled : null,
                    ]}
                    onPress={() => card.exerciseId && toggleFavoriteExercise(card.exerciseId)}
                    disabled={!card.exerciseId}
                  >
                    <Ionicons
                      name={
                        card.exerciseId && favoriteExerciseIds.includes(card.exerciseId)
                          ? 'bookmark'
                          : 'bookmark-outline'
                      }
                      size={16}
                      color={theme.colors.accentTeal}
                    />
                    <ThemedText style={styles.mediaButtonText}>Pin</ThemedText>
                  </Pressable>
                </View>
              ) : null}
              {card.type === 'strength' && isBodyweight ? (
                <Pressable
                  style={styles.loadTypeRow}
                  onPress={() =>
                    setPickerState({
                      cardId: card.id,
                      kind: 'loadType',
                      title: 'Load type',
                      items: LOAD_TYPE_OPTIONS,
                      selectedValue: loadType,
                      searchable: false,
                    })
                  }
                >
                  <ThemedText style={styles.loadTypeLabel}>Load type</ThemedText>
                  <Pill variant="outline" style={styles.loadTypePill}>
                    <ThemedText style={styles.loadTypePillText}>{labelFromLoadType(loadType)}</ThemedText>
                  </Pill>
                </Pressable>
              ) : null}

              {card.type === 'cardio' ? (
                card.sets.length === 0 ? (
                  <View style={styles.stepperRow}>
                    <View style={styles.stepperField}>
                      <Pressable
                        style={styles.stepperButton}
                        onPress={() =>
                          updateCard(card.id, {
                            durationMinutes: adjustDurationInput(card.durationMinutes, -1),
                          })
                        }
                      >
                        <ThemedText style={styles.stepperButtonText}>-</ThemedText>
                      </Pressable>
                      <TextInput
                        style={styles.stepperInput}
                        value={card.durationMinutes}
                        onChangeText={(value) => updateCard(card.id, { durationMinutes: value })}
                        placeholder="MM:SS"
                        placeholderTextColor={theme.colors.mutedText}
                        keyboardType="numbers-and-punctuation"
                      />
                      <Pressable
                        style={styles.stepperButton}
                        onPress={() =>
                          updateCard(card.id, {
                            durationMinutes: adjustDurationInput(card.durationMinutes, 1),
                          })
                        }
                      >
                        <ThemedText style={styles.stepperButtonText}>+</ThemedText>
                      </Pressable>
                    </View>
                    <View style={styles.stepperField}>
                      <Pressable
                        style={styles.stepperButton}
                        onPress={() =>
                          updateCard(card.id, {
                            distance: adjustDistanceInput(card.distance, -distanceStep, card.exerciseId, distancePrecision),
                          })
                        }
                      >
                        <ThemedText style={styles.stepperButtonText}>-</ThemedText>
                      </Pressable>
                      <TextInput
                        style={styles.stepperInput}
                        value={card.distance}
                        onChangeText={(value) => updateCard(card.id, { distance: value })}
                        placeholder={card.exerciseId ? cardioDistanceLabel : 'Distance'}
                        placeholderTextColor={theme.colors.mutedText}
                        keyboardType="numeric"
                      />
                      <Pressable
                        style={styles.stepperButton}
                        onPress={() =>
                          updateCard(card.id, {
                            distance: adjustDistanceInput(card.distance, distanceStep, card.exerciseId, distancePrecision),
                          })
                        }
                      >
                        <ThemedText style={styles.stepperButtonText}>+</ThemedText>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <View style={styles.setsList}>
                    {card.sets.map((set, index) => (
                      <View key={`${card.id}-${index}`} style={styles.setRow}>
                        <View style={styles.stepperField}>
                          <Pressable
                            style={styles.stepperButton}
                            onPress={() =>
                              updateSet(card.id, index, {
                                durationMinutes: adjustNumeric(set.durationMinutes, -1, 0),
                              })
                            }
                          >
                            <ThemedText style={styles.stepperButtonText}>-</ThemedText>
                          </Pressable>
                          <TextInput
                            style={styles.stepperInput}
                            value={formatDurationMinutes(set.durationMinutes)}
                            onChangeText={(value) =>
                              updateSet(card.id, index, {
                                durationMinutes: parseDurationInput(value) ?? 0,
                              })
                            }
                            placeholder="MM:SS"
                            placeholderTextColor={theme.colors.mutedText}
                            keyboardType="numbers-and-punctuation"
                          />
                          <Pressable
                            style={styles.stepperButton}
                            onPress={() =>
                              updateSet(card.id, index, {
                                durationMinutes: adjustNumeric(set.durationMinutes, 1, 0),
                              })
                            }
                          >
                            <ThemedText style={styles.stepperButtonText}>+</ThemedText>
                          </Pressable>
                        </View>
                        <View style={styles.stepperField}>
                          <Pressable
                            style={styles.stepperButton}
                            onPress={() =>
                              updateSet(card.id, index, {
                                distance: adjustNumeric(set.distance, -distanceStep, 0, distancePrecision),
                              })
                            }
                          >
                            <ThemedText style={styles.stepperButtonText}>-</ThemedText>
                          </Pressable>
                          <TextInput
                            style={styles.stepperInput}
                            value={formatDistanceInputValue(set.distance, card.exerciseId)}
                            onChangeText={(value) =>
                              updateSet(card.id, index, {
                                distance: parseDistanceInput(value, card.exerciseId) ?? undefined,
                              })
                            }
                            placeholder={card.exerciseId ? cardioDistanceLabel : 'Distance'}
                            placeholderTextColor={theme.colors.mutedText}
                            keyboardType="numeric"
                          />
                          <Pressable
                            style={styles.stepperButton}
                            onPress={() =>
                              updateSet(card.id, index, {
                                distance: adjustNumeric(set.distance, distanceStep, 0, distancePrecision),
                              })
                            }
                          >
                            <ThemedText style={styles.stepperButtonText}>+</ThemedText>
                          </Pressable>
                        </View>
                        <Pressable
                          style={styles.setRemoveButton}
                          onPress={() => removeSet(card.id, index)}
                        >
                          <ThemedText style={styles.setRemoveText}>X</ThemedText>
                        </Pressable>
                      </View>
                    ))}
                  </View>
                )
              ) : card.sets.length === 0 ? (
                <View style={styles.stepperColumn}>
                  <View style={styles.stepperField}>
                    <Pressable
                      style={styles.stepperButton}
                      onPress={() =>
                        updateCard(card.id, { reps: adjustNumber(card.reps, -1, 0) })
                      }
                    >
                      <ThemedText style={styles.stepperButtonText}>-</ThemedText>
                    </Pressable>
                    <TextInput
                      style={styles.stepperInput}
                      value={card.reps}
                      onChangeText={(value) => updateCard(card.id, { reps: value })}
                      placeholder="Reps"
                      placeholderTextColor={theme.colors.mutedText}
                      keyboardType="numeric"
                    />
                    <Pressable
                      style={styles.stepperButton}
                      onPress={() =>
                        updateCard(card.id, { reps: adjustNumber(card.reps, 1, 0) })
                      }
                    >
                      <ThemedText style={styles.stepperButtonText}>+</ThemedText>
                    </Pressable>
                  </View>
                  <View style={styles.presetRow}>
                    {[4, 6, 8, 10].map((value) => (
                      <Pressable
                        key={`reps-${value}`}
                        style={styles.presetChip}
                        onPress={() => handlePreset(card.id, 'reps', value)}
                      >
                        <ThemedText style={styles.presetText}>{value} reps</ThemedText>
                      </Pressable>
                    ))}
                  </View>
                  <View style={[styles.stepperField, !requiresWeight ? styles.stepperDisabled : null]}>
                    <Pressable
                      style={styles.stepperButton}
                      onPress={() =>
                        requiresWeight
                          ? updateCard(card.id, {
                              weight: adjustNumber(
                                card.weight,
                                -(card.weightStep || 5),
                                0,
                                0,
                              ),
                            })
                          : undefined
                      }
                    >
                      <ThemedText style={styles.stepperButtonText}>-</ThemedText>
                    </Pressable>
                    <TextInput
                      style={styles.stepperInput}
                      value={card.weight}
                      onChangeText={(value) => updateCard(card.id, { weight: value })}
                      placeholder={weightPlaceholder}
                      placeholderTextColor={theme.colors.mutedText}
                      keyboardType="numeric"
                      editable={requiresWeight}
                    />
                    <Pressable
                      style={styles.stepperButton}
                      onPress={() =>
                        requiresWeight
                          ? updateCard(card.id, {
                              weight: adjustNumber(
                                card.weight,
                                card.weightStep || 5,
                                0,
                                0,
                              ),
                            })
                          : undefined
                      }
                    >
                      <ThemedText style={styles.stepperButtonText}>+</ThemedText>
                    </Pressable>
                  </View>
                  {requiresWeight ? (
                    <View style={styles.presetRow}>
                      {[5, 10, 25, 35, 45].map((value) => {
                        const active = (card.weightStep || 5) === value;
                        return (
                          <Pressable
                            key={`wt-${value}`}
                            style={[styles.presetChip, active ? styles.presetChipActive : null]}
                            onPress={() => updateCard(card.id, { weightStep: value })}
                          >
                            <ThemedText style={styles.presetText}>+{value}</ThemedText>
                          </Pressable>
                        );
                      })}
                    </View>
                  ) : null}
                </View>
              ) : (
                <View style={styles.setsList}>
                  {card.sets.map((set, index) => (
                    <View key={`${card.id}-${index}`} style={styles.setRow}>
                      <View style={styles.stepperField}>
                        <Pressable
                          style={styles.stepperButton}
                          onPress={() =>
                            updateSet(card.id, index, {
                              reps: adjustNumeric(set.reps, -1, 0),
                            })
                          }
                        >
                          <ThemedText style={styles.stepperButtonText}>-</ThemedText>
                        </Pressable>
                        <TextInput
                          style={styles.stepperInput}
                          value={formatSetValue(set.reps)}
                          onChangeText={(value) =>
                            updateSet(card.id, index, { reps: toNumber(value) ?? 0 })
                          }
                          placeholder="Reps"
                          placeholderTextColor={theme.colors.mutedText}
                          keyboardType="numeric"
                        />
                        <Pressable
                          style={styles.stepperButton}
                          onPress={() =>
                            updateSet(card.id, index, {
                              reps: adjustNumeric(set.reps, 1, 0),
                            })
                          }
                        >
                          <ThemedText style={styles.stepperButtonText}>+</ThemedText>
                        </Pressable>
                      </View>
                        <View style={[styles.stepperField, !requiresWeight ? styles.stepperDisabled : null]}>
                        <Pressable
                          style={styles.stepperButton}
                          onPress={() =>
                            requiresWeight
                              ? updateSet(card.id, index, {
                                  weight: adjustNumeric(set.weight, -(card.weightStep || 5), 0),
                                })
                              : undefined
                          }
                        >
                          <ThemedText style={styles.stepperButtonText}>-</ThemedText>
                        </Pressable>
                          <TextInput
                            style={styles.stepperInput}
                            value={formatSetValue(set.weight)}
                            onChangeText={(value) =>
                              updateSet(card.id, index, { weight: toNumber(value) ?? 0 })
                            }
                            placeholder={weightPlaceholder}
                            placeholderTextColor={theme.colors.mutedText}
                            keyboardType="numeric"
                            editable={requiresWeight}
                          />
                          <Pressable
                            style={styles.stepperButton}
                          onPress={() =>
                            requiresWeight
                              ? updateSet(card.id, index, {
                                  weight: adjustNumeric(set.weight, card.weightStep || 5, 0),
                                })
                              : undefined
                          }
                        >
                            <ThemedText style={styles.stepperButtonText}>+</ThemedText>
                          </Pressable>
                        </View>
                      <Pressable
                        style={styles.setRemoveButton}
                        onPress={() => removeSet(card.id, index)}
                      >
                        <ThemedText style={styles.setRemoveText}>X</ThemedText>
                      </Pressable>
                    </View>
                  ))}
                  <Pressable style={styles.repeatButton} onPress={() => handleRepeatLastSet(card.id)}>
                    <ThemedText style={styles.repeatButtonText}>Repeat last set</ThemedText>
                  </Pressable>
                </View>
              )}

              <Pressable style={styles.addWorksetButton} onPress={() => handleAddWorkset(card.id)}>
                <ThemedText style={styles.addWorksetText}>+ Add set</ThemedText>
              </Pressable>
            </View>
          );
        })}

        <Pressable style={styles.addExerciseButton} onPress={handleAddExerciseCard}>
          <ThemedText style={styles.addWorksetText}>+ Add exercise</ThemedText>
        </Pressable>
        {message ? <ThemedText style={styles.messageText}>{message}</ThemedText> : null}
      </GlassCard>

      <Pressable style={styles.cancelButton} onPress={() => setShowCancelConfirm(true)}>
        <ThemedText style={styles.cancelButtonText}>Cancel workout</ThemedText>
      </Pressable>

      {isEditingTemplate ? (
        <PrimaryButton title="Save template changes" onPress={handleSaveTemplate} />
      ) : (
        <PrimaryButton title="Save day and update ALPHAFORM" onPress={handleSave} />
      )}

      {!isEditingTemplate ? (
        <GlassCard>
          <ThemedText type="subtitle">Save as template</ThemedText>
          <TextInput
            style={styles.input}
            value={templateName}
            onChangeText={setTemplateName}
            placeholder="Template name"
            placeholderTextColor={theme.colors.mutedText}
          />
          <Pressable style={styles.secondaryButton} onPress={handleSaveTemplate}>
            <ThemedText style={styles.secondaryButtonText}>Save Template</ThemedText>
          </Pressable>
        </GlassCard>
      ) : null}

      <PickerSheet
        visible={Boolean(pickerState)}
        title={pickerState?.title ?? ''}
        items={pickerState?.items ?? []}
        selectedValue={pickerState?.selectedValue}
        searchable={pickerState?.searchable}
        onClose={() => setPickerState(null)}
        onSelect={(value) => {
          if (!pickerState) return;
          if (pickerState.kind === 'group') {
            updateCard(pickerState.cardId, {
              groupKey: value,
              exerciseId: '',
              type: value === 'cardio' ? 'cardio' : 'strength',
              loadType: undefined,
            });
            setPickerState(null);
            return;
          }
          if (pickerState.kind === 'exercise') {
            if (value === CUSTOM_EXERCISE_ITEM_VALUE) {
              const card = cards.find((item) => item.id === pickerState.cardId);
              const groupKey = card?.groupKey ?? '';
              setPickerState(null);
              if (!groupKey) {
                setMessage('Select a muscle group first.');
                return;
              }
              setCustomExerciseModal({ cardId: pickerState.cardId, groupKey });
              return;
            }
            const variationGroup = VARIATION_GROUPS.find((group) => group.baseId === value);
            if (variationGroup) {
              setPickerState({
                cardId: pickerState.cardId,
                kind: 'exerciseVariation',
                title: variationGroup.title,
                items: variationGroup.variants,
                selectedValue: cardExerciseVariationValue(cards, pickerState.cardId),
                searchable: false,
              });
              return;
            }
            updateCard(pickerState.cardId, {
              exerciseId: value,
              loadType: getDefaultLoadType(value),
            });
            setPickerState(null);
            return;
          }
          if (pickerState.kind === 'exerciseVariation') {
            updateCard(pickerState.cardId, {
              exerciseId: value,
              loadType: getDefaultLoadType(value),
            });
            setPickerState(null);
            return;
          }
          if (pickerState.kind === 'loadType') {
            updateCard(pickerState.cardId, { loadType: value as StrengthLoadType });
            setPickerState(null);
            return;
          }
        }}
      />
      <CustomExerciseModal
        visible={Boolean(customExerciseModal)}
        title="Add custom exercise"
        groupLabel={
          customExerciseModal
            ? labelFromGroupKey(customExerciseModal.groupKey)
            : 'Custom'
        }
        confirmText="Add"
        onClose={() => setCustomExerciseModal(null)}
        onSubmit={async (name) => {
          if (!customExerciseModal) return;
          if (!user) {
            setMessage('Create a user first.');
            return;
          }
          const groupKey = customExerciseModal.groupKey;
          if (findExistingCustomExercise(customExercises, name, groupKey)) {
            setMessage('A custom exercise with that name already exists.');
            return;
          }
          setMessage('');
          const created = await addCustomExercise({ groupKey, name });
          if (!created) {
            setMessage('Unable to create custom exercise.');
            return;
          }
          updateCard(customExerciseModal.cardId, {
            exerciseId: created.id,
            loadType: getDefaultLoadType(created.id),
          });
          setCustomExerciseModal(null);
        }}
      />
      {MEDIA_ENABLED ? (
        <ExerciseMediaDrawer
          visible={Boolean(mediaPreview)}
          exerciseName={mediaPreview?.name ?? ''}
          groupLabel={mediaPreview?.groupKey ? labelFromGroupKey(mediaPreview.groupKey) : undefined}
          media={mediaPreview ? getExerciseMedia(mediaPreview.id) : null}
          isFavorite={mediaPreview ? favoriteExerciseIds.includes(mediaPreview.id) : false}
          onToggleFavorite={
            mediaPreview
              ? () => {
                  toggleFavoriteExercise(mediaPreview.id);
                }
              : undefined
          }
          onClose={() => setMediaPreview(null)}
        />
      ) : null}
      <ConfirmModal
        visible={showCancelConfirm}
        title="Cancel workout?"
        message="This will discard the current workout draft."
        confirmText="Cancel workout"
        cancelText="Keep editing"
        onCancel={() => setShowCancelConfirm(false)}
        onConfirm={async () => {
          setShowCancelConfirm(false);
          await handleCancelWorkout();
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  backButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
  backButtonText: {
    color: theme.colors.mutedText,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  copyButton: {
    borderWidth: 1,
    borderColor: 'rgba(124, 255, 196, 0.4)',
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: 'rgba(10, 18, 34, 0.7)',
  },
  copyButtonText: {
    color: theme.colors.accentTeal,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: theme.spacing.md,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
    alignItems: 'center',
  },
  sessionBadge: {
    backgroundColor: 'rgba(20, 27, 60, 0.9)',
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  editBadge: {
    borderColor: 'rgba(124, 255, 196, 0.4)',
    backgroundColor: 'rgba(10, 14, 35, 0.5)',
  },
  editBadgeText: {
    color: theme.colors.accentTeal,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  input: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm + 2,
    backgroundColor: 'rgba(10, 14, 35, 0.7)',
    color: theme.colors.text,
  },
  label: {
    color: theme.colors.mutedText,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  loadTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: 'rgba(10, 14, 35, 0.65)',
  },
  loadTypeLabel: {
    color: theme.colors.mutedText,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  loadTypePill: {
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(12, 18, 40, 0.85)',
  },
  loadTypePillText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  sectionTitle: {
    marginTop: theme.spacing.xs,
  },
  exerciseCard: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
    gap: theme.spacing.sm,
  },
  exerciseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  pickerRow: {
    flex: 1,
    gap: theme.spacing.sm,
  },
  pickerField: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    backgroundColor: 'rgba(10, 14, 35, 0.7)',
    overflow: 'hidden',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    justifyContent: 'center',
  },
  pickerFieldDisabled: {
    opacity: 0.55,
  },
  pickerText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  mediaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.xs,
  },
  mediaButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(90,118,255,0.35)',
    backgroundColor: 'rgba(20,27,60,0.7)',
  },
  mediaButtonDisabled: {
    opacity: 0.5,
  },
  mediaButtonText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  pinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs + 2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(90,118,255,0.25)',
    backgroundColor: 'rgba(14,18,40,0.8)',
  },
  pinButtonActive: {
    borderColor: theme.colors.accentTeal,
    backgroundColor: 'rgba(34,160,160,0.12)',
  },
  removeButton: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.danger,
  },
  removeButtonText: {
    color: theme.colors.textOnAccent,
    fontFamily: 'Outfit-Medium',
    fontSize: 12,
  },
  stepperRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  stepperColumn: {
    flexDirection: 'column',
    gap: theme.spacing.sm,
  },
  setsList: {
    gap: theme.spacing.sm,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  stepperField: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.xs,
    backgroundColor: 'rgba(10, 14, 35, 0.65)',
  },
  stepperDisabled: {
    opacity: 0.55,
  },
  stepperButton: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(11, 20, 40, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  stepperButtonText: {
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
  },
  stepperInput: {
    flex: 1,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.xs,
    color: theme.colors.text,
    textAlign: 'center',
  },
  setRemoveButton: {
    width: 28,
    height: 28,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.colors.danger,
  },
  setRemoveText: {
    color: theme.colors.textOnAccent,
    fontFamily: 'Outfit-Medium',
    fontSize: 12,
  },
  presetRow: {
    flexDirection: 'row',
    gap: theme.spacing.xs,
    flexWrap: 'wrap',
    marginTop: theme.spacing.xs,
  },
  presetChip: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(124, 255, 196, 0.3)',
    backgroundColor: 'rgba(12, 20, 38, 0.8)',
  },
  presetChipActive: {
    borderColor: 'rgba(124, 255, 196, 0.7)',
    backgroundColor: 'rgba(12, 26, 46, 0.9)',
  },
  presetText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  repeatButton: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    marginTop: theme.spacing.xs,
    backgroundColor: 'rgba(10, 16, 36, 0.6)',
  },
  repeatButtonText: {
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
    fontSize: 12,
  },
  addWorksetButton: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(90, 111, 180, 0.65)',
    borderRadius: 999,
    paddingVertical: theme.spacing.sm + 2,
    alignItems: 'center',
    backgroundColor: 'rgba(11, 20, 40, 0.55)',
  },
  addExerciseButton: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(90, 111, 180, 0.65)',
    borderRadius: 999,
    paddingVertical: theme.spacing.sm + 2,
    alignItems: 'center',
    backgroundColor: 'rgba(11, 20, 40, 0.4)',
    marginTop: theme.spacing.sm,
  },
  addWorksetText: {
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
    fontSize: 12,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: 'rgba(124, 255, 196, 0.35)',
    paddingVertical: theme.spacing.sm + 2,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
    backgroundColor: 'rgba(10, 14, 35, 0.65)',
  },
  secondaryButtonText: {
    color: theme.colors.accentTeal,
    fontFamily: 'Outfit-Medium',
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    paddingVertical: theme.spacing.sm,
    alignItems: 'center',
    backgroundColor: 'rgba(20, 22, 30, 0.6)',
  },
  cancelButtonText: {
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
  },
  mutedText: {
    color: theme.colors.mutedText,
  },
  messageText: {
    color: theme.colors.accentTeal,
  },
});

function labelFromGroupKey(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const GROUP_ORDER = ['chest', 'triceps', 'back', 'biceps', 'shoulders', 'legs', 'cardio'] as const;
const BODYWEIGHT_EXERCISES = new Set<string>([
  'push_up',
  'push_up_incline',
  'push_up_decline',
  'chest_dip',
  'triceps_dip',
  'bench_dip',
  'pull_up',
  'chin_up',
  'squat_bw',
  'lunge_bw',
  'bulgarian_split_bw',
  'step_up_bw',
  'goblet_squat_bw',
  'single_leg_rdl_bw',
  'good_morning_bw',
  'hip_thrust_bw',
  'glute_bridge_bw',
  'nordic_curl',
]);
const LOAD_TYPE_OPTIONS: { label: string; value: StrengthLoadType }[] = [
  { label: 'Bodyweight', value: 'bodyweight' },
  { label: 'Weighted', value: 'weighted' },
  { label: 'Assisted', value: 'assisted' },
];
type VariationItem = { label: string; value: string };
type VariationGroup = {
  baseId: string;
  groupKey: string;
  title: string;
  label: string;
  variants: VariationItem[];
};

const VARIATION_GROUPS: VariationGroup[] = [
  {
    baseId: 'bench_bb',
    groupKey: 'chest',
    title: 'Bench Press Variation',
    label: 'Barbell Bench Press',
    variants: [
      { label: 'Flat', value: 'bench_flat_bb' },
      { label: 'Incline', value: 'bench_incline_bb' },
      { label: 'Decline', value: 'bench_decline_bb' },
    ],
  },
  {
    baseId: 'bench_db',
    groupKey: 'chest',
    title: 'Dumbbell Bench Variation',
    label: 'Dumbbell Bench Press',
    variants: [
      { label: 'Flat', value: 'bench_flat_db' },
      { label: 'Incline', value: 'bench_incline_db' },
      { label: 'Decline', value: 'bench_decline_db' },
    ],
  },
  {
    baseId: 'cable_fly',
    groupKey: 'chest',
    title: 'Cable Fly Variation',
    label: 'Cable Fly',
    variants: [
      { label: 'High', value: 'cable_fly_high' },
      { label: 'Middle', value: 'cable_fly_mid' },
      { label: 'Low', value: 'cable_fly_low' },
    ],
  },
  {
    baseId: 'push_up_variation',
    groupKey: 'chest',
    title: 'Push Ups Variation',
    label: 'Push Ups',
    variants: [
      { label: 'Standard', value: 'push_up' },
      { label: 'Incline', value: 'push_up_incline' },
      { label: 'Decline', value: 'push_up_decline' },
    ],
  },
  {
    baseId: 'seated_cable_row_variation',
    groupKey: 'back',
    title: 'Seated Cable Row Grip',
    label: 'Seated Cable Row',
    variants: [
      { label: 'Standard', value: 'seated_cable_row_std' },
      { label: 'Wide', value: 'seated_cable_row_wide' },
      { label: 'Close', value: 'seated_cable_row_close' },
    ],
  },
  {
    baseId: 'lat_pulldown_variation',
    groupKey: 'back',
    title: 'Lat Pulldown Grip',
    label: 'Lat Pulldown',
    variants: [
      { label: 'Standard', value: 'lat_pulldown_std' },
      { label: 'Wide', value: 'lat_pulldown_wide' },
      { label: 'Close', value: 'lat_pulldown_close' },
    ],
  },
  {
    baseId: 'bb_curl_variation',
    groupKey: 'biceps',
    title: 'Barbell Curl Variation',
    label: 'Barbell Curl',
    variants: [
      { label: 'Standing', value: 'bb_curl_standing' },
      { label: 'Preacher', value: 'bb_curl_preacher' },
      { label: 'Reverse', value: 'bb_curl_reverse' },
      { label: 'Spider', value: 'bb_curl_spider' },
    ],
  },
  {
    baseId: 'db_curl_variation',
    groupKey: 'biceps',
    title: 'Dumbbell Curl Variation',
    label: 'Dumbbell Curl',
    variants: [
      { label: 'Standing', value: 'db_curl_standing' },
      { label: 'Seated', value: 'db_curl_seated' },
      { label: 'Alternating', value: 'db_curl_alternating' },
      { label: 'Preacher', value: 'db_curl_preacher' },
      { label: 'Preacher-One Arm', value: 'db_curl_preacher_one_arm' },
      { label: 'Reverse', value: 'db_curl_reverse' },
      { label: 'One Arm', value: 'db_curl_one_arm' },
    ],
  },
  {
    baseId: 'db_hammer_variation',
    groupKey: 'biceps',
    title: 'Dumbbell Hammer Curl Variation',
    label: 'Dumbbell Hammer Curl',
    variants: [
      { label: 'Standing', value: 'db_hammer_standing' },
      { label: 'Seated', value: 'db_hammer_seated' },
      { label: 'Alternating', value: 'db_hammer_alternating' },
      { label: 'Preacher', value: 'db_hammer_preacher' },
      { label: 'Preacher-One Arm', value: 'db_hammer_preacher_one_arm' },
      { label: 'One Arm', value: 'db_hammer_one_arm' },
    ],
  },
  {
    baseId: 'ez_curl_variation',
    groupKey: 'biceps',
    title: 'EZ-Bar Curl Variation',
    label: 'EZ-Bar Curl',
    variants: [
      { label: 'Standing', value: 'ez_curl_standing' },
      { label: 'Preacher', value: 'ez_curl_preacher' },
      { label: 'Reverse', value: 'ez_curl_reverse' },
      { label: 'Spider', value: 'ez_curl_spider' },
    ],
  },
  {
    baseId: 'cable_bicep_variation',
    groupKey: 'biceps',
    title: 'Cable Bicep Curl Variation',
    label: 'Cable Bicep Curl',
    variants: [
      { label: 'Straight Bar', value: 'cable_curl_straight' },
      { label: 'One Arm', value: 'cable_curl_one_arm' },
      { label: 'Rope', value: 'cable_curl_rope' },
      { label: 'Preacher-Straight Bar', value: 'cable_curl_preacher_straight' },
      { label: 'Preacher-One Arm', value: 'cable_curl_preacher_one_arm' },
      { label: 'Reverse', value: 'cable_curl_reverse' },
    ],
  },
  {
    baseId: 'pushdown_variation',
    groupKey: 'triceps',
    title: 'Cable Pushdown Variation',
    label: 'Cable Pushdown',
    variants: [
      { label: 'Bar', value: 'pushdown_bar' },
      { label: 'Rope', value: 'pushdown_rope' },
      { label: 'V-Bar', value: 'pushdown_vbar' },
    ],
  },
    {
      baseId: 'oh_triceps_variation',
      groupKey: 'triceps',
      title: 'Overhead Tricep Extension',
      label: 'Overhead Tricep Extension',
      variants: [
        { label: 'Rope', value: 'oh_triceps_cable' },
        { label: 'Barbell', value: 'oh_triceps_bb' },
        { label: 'Dumbbell', value: 'oh_triceps_db' },
      ],
    },
    {
      baseId: 'shoulder_press_variation',
      groupKey: 'shoulders',
      title: 'Shoulder Press Variation',
      label: 'Shoulder Press',
      variants: [
        { label: 'Dumbbell', value: 'shoulder_press_db' },
        { label: 'Barbell', value: 'shoulder_press_bb' },
        { label: 'Arnold', value: 'shoulder_press_arnold' },
      ],
    },
    {
      baseId: 'dumbbell_raise_variation',
      groupKey: 'shoulders',
      title: 'Dumbbell Raises Variation',
      label: 'Dumbbell Raises',
      variants: [
        { label: 'Lateral', value: 'db_raise_lateral' },
        { label: 'Front', value: 'db_raise_front' },
        { label: 'Front (Neutral Grip)', value: 'db_raise_front_neutral' },
      ],
    },
    {
      baseId: 'cable_raise_variation',
      groupKey: 'shoulders',
      title: 'Cable Raises Variation',
      label: 'Cable Raises',
      variants: [
        { label: 'Lateral', value: 'cable_raise_lateral' },
        { label: 'Front', value: 'cable_raise_front' },
        { label: 'Front (Neutral Grip)', value: 'cable_raise_front_neutral' },
        { label: 'Rope', value: 'cable_raise_rope' },
      ],
    },
    {
      baseId: 'upright_row_variation',
      groupKey: 'shoulders',
      title: 'Upright Row Variation',
      label: 'Upright Row',
      variants: [
        { label: 'Dumbbell', value: 'upright_row_db' },
        { label: 'Barbell', value: 'upright_row_bb' },
      ],
    },
    {
      baseId: 'cable_upright_row_variation',
      groupKey: 'shoulders',
      title: 'Cable Upright Row Variation',
      label: 'Cable Upright Row',
      variants: [
        { label: 'Straight Bar', value: 'cable_upright_row_straight' },
        { label: 'Rope', value: 'cable_upright_row_rope' },
      ],
    },
    {
      baseId: 'db_rear_delt_fly_variation',
      groupKey: 'shoulders',
      title: 'Dumbbell Rear Delt Fly Variation',
      label: 'Dumbbell Rear Delt Fly',
      variants: [
        { label: 'Standard', value: 'db_rear_delt_fly_standard' },
        { label: 'Chest Supported', value: 'db_rear_delt_fly_chest_supported' },
      ],
    },
    {
      baseId: 'back_squat_variation',
      groupKey: 'legs',
      title: 'Back Squat Variation',
      label: 'Back Squat',
      variants: [
        { label: 'Barbell', value: 'back_squat_bb' },
        { label: 'Smith Machine', value: 'back_squat_smith' },
      ],
    },
    {
      baseId: 'front_squat_variation',
      groupKey: 'legs',
      title: 'Front Squat Variation',
      label: 'Front Squat',
      variants: [
        { label: 'Barbell', value: 'front_squat_bb' },
        { label: 'Smith Machine', value: 'front_squat_smith' },
        { label: 'Dumbbell', value: 'front_squat_db' },
        { label: 'Kettlebell', value: 'front_squat_kb' },
      ],
    },
    {
      baseId: 'lunge_variation',
      groupKey: 'legs',
      title: 'Lunges Variation',
      label: 'Lunges',
      variants: [
        { label: 'Bodyweight', value: 'lunge_bw' },
        { label: 'Dumbbell', value: 'lunge_db' },
        { label: 'Barbell', value: 'lunge_bb' },
        { label: 'Kettlebell', value: 'lunge_kb' },
      ],
    },
    {
      baseId: 'bulgarian_split_variation',
      groupKey: 'legs',
      title: 'Bulgarian Split Squat Variation',
      label: 'Bulgarian Split Squat',
      variants: [
        { label: 'Bodyweight', value: 'bulgarian_split_bw' },
        { label: 'Dumbbell', value: 'bulgarian_split_db' },
        { label: 'Barbell', value: 'bulgarian_split_bb' },
        { label: 'Smith Machine', value: 'bulgarian_split_smith' },
        { label: 'Kettlebell', value: 'bulgarian_split_kb' },
      ],
    },
    {
      baseId: 'step_up_variation',
      groupKey: 'legs',
      title: 'Step-Up Variation',
      label: 'Step-Up',
      variants: [
        { label: 'Bodyweight', value: 'step_up_bw' },
        { label: 'Dumbbell', value: 'step_up_db' },
        { label: 'Barbell', value: 'step_up_bb' },
        { label: 'Smith Machine', value: 'step_up_smith' },
        { label: 'Kettlebell', value: 'step_up_kb' },
      ],
    },
    {
      baseId: 'goblet_squat_variation',
      groupKey: 'legs',
      title: 'Goblet Squat Variation',
      label: 'Goblet Squat',
      variants: [
        { label: 'Bodyweight', value: 'goblet_squat_bw' },
        { label: 'Dumbbell', value: 'goblet_squat_db' },
        { label: 'Kettlebell', value: 'goblet_squat_kb' },
      ],
    },
    {
      baseId: 'rdl_variation',
      groupKey: 'legs',
      title: 'Romanian Deadlift Variation',
      label: 'Romanian Deadlift',
      variants: [
        { label: 'Barbell', value: 'rdl_bb' },
        { label: 'Smith Machine', value: 'rdl_smith' },
        { label: 'Dumbbell', value: 'rdl_db' },
      ],
    },
    {
      baseId: 'leg_curl_variation',
      groupKey: 'legs',
      title: 'Leg Curl Variation',
      label: 'Leg Curl',
      variants: [
        { label: 'Seated', value: 'leg_curl_seated' },
        { label: 'Lying', value: 'leg_curl_lying' },
      ],
    },
    {
      baseId: 'good_morning_variation',
      groupKey: 'legs',
      title: 'Good Morning Variation',
      label: 'Good Morning',
      variants: [
        { label: 'Bodyweight', value: 'good_morning_bw' },
        { label: 'Dumbbell', value: 'good_morning_db' },
        { label: 'Barbell', value: 'good_morning_bb' },
        { label: 'Kettlebell', value: 'good_morning_kb' },
      ],
    },
    {
      baseId: 'hip_thrust_variation',
      groupKey: 'legs',
      title: 'Hip Thrust Variation',
      label: 'Hip Thrust',
      variants: [
        { label: 'Bodyweight', value: 'hip_thrust_bw' },
        { label: 'Barbell', value: 'hip_thrust_bb' },
        { label: 'Smith Machine', value: 'hip_thrust_smith' },
      ],
    },
    {
      baseId: 'glute_bridge_variation',
      groupKey: 'legs',
      title: 'Glute Bridge Variation',
      label: 'Glute Bridge',
      variants: [
        { label: 'Bodyweight', value: 'glute_bridge_bw' },
        { label: 'Dumbbell', value: 'glute_bridge_db' },
        { label: 'Barbell', value: 'glute_bridge_bb' },
        { label: 'Kettlebell', value: 'glute_bridge_kb' },
      ],
    },
    {
      baseId: 'single_leg_rdl_variation',
      groupKey: 'legs',
      title: 'Single-Leg RDL Variation',
      label: 'Single-Leg RDL',
      variants: [
        { label: 'Bodyweight', value: 'single_leg_rdl_bw' },
        { label: 'Dumbbell', value: 'single_leg_rdl_db' },
        { label: 'Kettlebell', value: 'single_leg_rdl_kb' },
      ],
    },
  ];

const VARIATION_VARIANT_IDS = new Set<string>(
  VARIATION_GROUPS.flatMap((group) => group.variants.map((variant) => variant.value)),
);
const VARIATION_BASE_BY_ID = new Map<string, string>(
  VARIATION_GROUPS.flatMap((group) =>
    group.variants.map((variant) => [variant.value, group.baseId] as [string, string]),
  ),
);
const CUSTOM_EXERCISE_ITEM_VALUE = '__custom_exercise__';
const DRAFT_KEY = 'AF_WORKOUT_DRAFT';
const PENDING_KEY = 'AF_PENDING_WORKOUTS';

function getBaseIdForVariation(exerciseId: string): string | undefined {
  return VARIATION_BASE_BY_ID.get(exerciseId);
}

function getExercisePickerItems(
  groupKey: string,
  customExercises: CustomExercise[],
  favoriteExerciseIds: string[] = [],
): { label: string; value: string }[] {
  const exercises = EXERCISE_LIBRARY[groupKey] || [];
  const libraryItems = exercises
    .filter((exercise) => !VARIATION_VARIANT_IDS.has(exercise.id))
    .map((exercise) => ({ label: exercise.name, value: exercise.id }));
  const customItems = customExercises
    .filter((exercise) => exercise.groupKey === groupKey)
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((exercise) => ({ label: exercise.name, value: exercise.id }));
  const variationItems = VARIATION_GROUPS.filter((group) => group.groupKey === groupKey).map(
    (group) => ({
      label: group.label,
      value: group.baseId,
    }),
  );
  const combined =
    variationItems.length > 0
      ? [...variationItems, ...customItems, ...libraryItems]
      : [...customItems, ...libraryItems];
  const favoriteSet = new Set(favoriteExerciseIds);
  const favoriteItems = combined.filter((item) => favoriteSet.has(item.value));
  const rest = combined.filter((item) => !favoriteSet.has(item.value));
  const withBadges = [...favoriteItems, ...rest].map((item) =>
    favoriteSet.has(item.value) ? { ...item, label: `★ ${item.label}` } : item,
  );
  return [...withBadges, { label: '+ Add custom exercise...', value: CUSTOM_EXERCISE_ITEM_VALUE }];
}

function cardExerciseVariationValue(cards: WorkoutCard[], cardId: string): string | undefined {
  const card = cards.find((item) => item.id === cardId);
  if (!card) return undefined;
  return VARIATION_VARIANT_IDS.has(card.exerciseId) ? card.exerciseId : undefined;
}

function isBodyweightExercise(exerciseId: string): boolean {
  return BODYWEIGHT_EXERCISES.has(exerciseId);
}

function getDefaultLoadType(exerciseId: string): StrengthLoadType {
  return isBodyweightExercise(exerciseId) ? 'bodyweight' : 'weighted';
}

function getLoadTypeForCard(card: WorkoutCard): StrengthLoadType {
  if (!card.exerciseId) return 'weighted';
  return card.loadType ?? getDefaultLoadType(card.exerciseId);
}

function labelFromLoadType(loadType: StrengthLoadType): string {
  switch (loadType) {
    case 'bodyweight':
      return 'Bodyweight';
    case 'assisted':
      return 'Assisted';
    default:
      return 'Weighted';
  }
}

function getWeightPlaceholder(card: WorkoutCard, unit: string): string {
  if (!isBodyweightExercise(card.exerciseId)) {
    return `Weight (${unit})`;
  }
  const loadType = getLoadTypeForCard(card);
  if (loadType === 'weighted') {
    return `Added weight (${unit})`;
  }
  if (loadType === 'assisted') {
    return `Assistance (${unit})`;
  }
  return 'Bodyweight';
}

function getCurrentBodyWeight(user: User | null): number | null {
  if (!user) return null;
  const entries = Array.isArray(user.measurementLogs) ? user.measurementLogs : [];
  const sorted = [...entries].sort((a, b) => (a.date > b.date ? -1 : 1));
  const latest = sorted.find((entry) => typeof entry.weight === 'number');
  if (latest && typeof latest.weight === 'number') {
    return latest.weight;
  }
  return typeof user.startWeight === 'number' ? user.startWeight : null;
}

type PickerState = {
  cardId: string;
  kind: 'group' | 'exercise' | 'exerciseVariation' | 'loadType';
  title: string;
  items: { label: string; value: string }[];
  selectedValue?: string;
  searchable?: boolean;
};

type CustomExerciseModalState = {
  cardId: string;
  groupKey: string;
};

type WorkoutCardSet = {
  reps?: number;
  weight?: number;
  durationMinutes?: number;
  distance?: number;
};

type WorkoutCard = {
  id: string;
  type: 'strength' | 'cardio';
  groupKey: string;
  exerciseId: string;
  loadType?: StrengthLoadType;
  reps: string;
  weight: string;
  durationMinutes: string;
  distance: string;
  sets: WorkoutCardSet[];
  weightStep?: number;
};

function createEmptyCard(): WorkoutCard {
  return {
    id: generateId('card'),
    type: 'strength',
    groupKey: '',
    exerciseId: '',
    reps: '',
    weight: '',
    durationMinutes: '',
    distance: '',
    sets: [],
    weightStep: 5,
  };
}

function toNumber(value: string): number | null {
  const num = parseFloat(value);
  return Number.isNaN(num) ? null : num;
}

function parseDistanceInput(value: string, exerciseId?: string): number | null {
  const num = toNumber(value);
  if (num === null) return null;
  return isStairClimber(exerciseId) ? Math.round(num) : num;
}

function adjustDurationInput(value: string, deltaMinutes: number): string {
  const current = parseDurationInput(value) ?? 0;
  const next = Math.max(0, current + deltaMinutes);
  if (next <= 0) return '';
  return formatDurationMinutes(next);
}

function adjustDistanceInput(
  value: string,
  delta: number,
  exerciseId?: string,
  precision = 1,
): string {
  const current = toNumber(value) ?? 0;
  const next = Math.max(0, current + delta);
  if (isStairClimber(exerciseId)) {
    return next <= 0 ? '' : String(Math.round(next));
  }
  return next <= 0 ? '' : next.toFixed(precision);
}

function adjustNumber(value: string, delta: number, min = 0, precision = 0): string {
  const current = toNumber(value) ?? 0;
  const next = Math.max(min, current + delta);
  return precision > 0 ? next.toFixed(precision) : String(Math.round(next));
}

function adjustNumeric(value: number | undefined, delta: number, min = 0, precision = 0): number {
  const current = typeof value === 'number' && !Number.isNaN(value) ? value : 0;
  const next = Math.max(min, current + delta);
  return precision > 0 ? Number(next.toFixed(precision)) : Math.round(next);
}

function formatSetValue(value?: number): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '';
  return String(value);
}

function formatDistanceInputValue(value?: number, exerciseId?: string): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '';
  return isStairClimber(exerciseId) ? String(Math.round(value)) : value.toFixed(1);
}

function findExistingCustomExercise(
  customExercises: CustomExercise[],
  name: string,
  groupKey: string,
): CustomExercise | undefined {
  const needle = name.trim().toLowerCase();
  return customExercises.find(
    (exercise) =>
      exercise.groupKey === groupKey && exercise.name.trim().toLowerCase() === needle,
  );
}

function cardsFromWorksets(worksets: Workset[]): WorkoutCard[] {
  if (!worksets.length) return [createEmptyCard()];
  const map = new Map<string, WorkoutCard>();
  worksets.forEach((workset) => {
    const key = `${workset.type}:${workset.group}:${workset.exerciseId}`;
    if (!map.has(key)) {
      map.set(key, {
        id: generateId('card'),
        type: workset.type,
        groupKey: workset.group,
        exerciseId: workset.exerciseId,
        loadType: workset.type === 'strength' ? workset.loadType : undefined,
        reps: '',
        weight: '',
        durationMinutes: '',
        distance: '',
        sets: [],
        weightStep: 5,
      });
    }
    const card = map.get(key);
    if (!card) return;
    if (workset.type === 'cardio') {
      if (workset.durationMinutes > 0) {
        card.sets.push({
          durationMinutes: workset.durationMinutes ?? 0,
          distance: workset.distance ?? undefined,
        });
      }
    } else {
      if (workset.reps > 0 && workset.weight > 0) {
        const isBodyweight = isBodyweightExercise(workset.exerciseId);
        const loadType = workset.loadType ?? getDefaultLoadType(workset.exerciseId);
        const storedWeight =
          isBodyweight && loadType === 'weighted'
            ? workset.addedWeight ?? workset.weight
            : isBodyweight && loadType === 'assisted'
              ? workset.assistance ?? workset.weight
              : isBodyweight
                ? undefined
                : workset.weight;
        card.sets.push({
          reps: workset.reps ?? 0,
          weight: storedWeight ?? 0,
        });
        card.loadType = isBodyweight ? loadType : card.loadType;
      }
    }
  });
  return Array.from(map.values());
}

function buildWorksets(cards: WorkoutCard[], user: User | null): Workset[] {
  const bodyWeight = getCurrentBodyWeight(user);
  return cards.flatMap((card) => {
    if (!card.groupKey || !card.exerciseId || !card.sets.length) return [];
    const exerciseName =
      getExerciseNameForUser(card.exerciseId, user?.customExercises) ?? card.exerciseId;
    return card.sets.map((set) => {
      const workset: Partial<Workset> =
        card.type === 'cardio'
          ? {
              type: 'cardio',
              group: 'cardio',
              exerciseId: card.exerciseId,
              exercise: exerciseName,
              durationMinutes: set.durationMinutes ?? undefined,
              distance: set.distance ?? null,
            }
          : {
              type: 'strength',
              group: card.groupKey,
              exerciseId: card.exerciseId,
              exercise: exerciseName,
              reps: set.reps ?? undefined,
              repsPerSet: set.reps ?? undefined,
              weight: set.weight ?? undefined,
            };
      if (workset.type === 'strength') {
        const isBodyweight = isBodyweightExercise(card.exerciseId);
        const loadType = getLoadTypeForCard(card);
        if (isBodyweight) {
          const factor = getBodyweightLoadFactor(card.exerciseId);
          const baseWeight = bodyWeight ? bodyWeight * factor : 0;
          if (loadType === 'weighted') {
            const added = set.weight ?? 0;
            workset.weight = baseWeight > 0 ? baseWeight + added : added || undefined;
            workset.loadType = 'weighted';
            workset.addedWeight = added;
          } else if (loadType === 'assisted') {
            const assistance = set.weight ?? 0;
            workset.weight = baseWeight > 0 ? Math.max(0, baseWeight - assistance) : assistance;
            workset.loadType = 'assisted';
            workset.assistance = assistance;
          } else {
            workset.weight = baseWeight > 0 ? baseWeight : workset.weight;
            workset.loadType = 'bodyweight';
          }
        }
      }
      return normalizeWorkset(workset);
    });
  });
}

function buildTemplateWorksets(cards: WorkoutCard[], user: User | null): Workset[] {
  const bodyWeight = getCurrentBodyWeight(user);
  const results: Workset[] = [];
  cards.forEach((card) => {
    if (!card.groupKey || !card.exerciseId) return;
    const exerciseName =
      getExerciseNameForUser(card.exerciseId, user?.customExercises) ?? card.exerciseId;
    if (card.type === 'cardio') {
      results.push({
        type: 'cardio',
        group: 'cardio',
        exerciseId: card.exerciseId,
        exercise: exerciseName,
        sets: 1,
        durationMinutes: 1,
        distance: null,
      });
      return;
    }
    const loadType = getLoadTypeForCard(card);
    const isBodyweight = isBodyweightExercise(card.exerciseId);
    const baseWeight =
      isBodyweight && bodyWeight ? bodyWeight * getBodyweightLoadFactor(card.exerciseId) : 0;
    results.push({
      type: 'strength',
      group: card.groupKey,
      exerciseId: card.exerciseId,
      exercise: exerciseName,
      sets: 1,
      reps: 0,
      repsPerSet: 0,
      weight: baseWeight || 0,
      loadType: isBodyweight ? loadType : undefined,
    });
  });
  return results;
}

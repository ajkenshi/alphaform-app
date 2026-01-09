import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';

import { EXERCISE_LIBRARY, getExerciseName } from '@/core/exerciseLibrary';
import type { WorkoutTemplate, Workset } from '@/core/models';
import { normalizeWorkoutLog, normalizeWorkset } from '@/core/validation';
import { todayISO } from '@/core/date';
import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { generateId } from '@/core/ids';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { PickerSheet } from '@/ui/PickerSheet';
import { getAllWorkoutTemplates } from '@/core/workoutTemplates';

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
  const settings = useAppStore((state) => state.data.settings);
  const user = useCurrentUser();

  const [date, setDate] = useState(todayISO);
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [cards, setCards] = useState<WorkoutCard[]>(() => [createEmptyCard()]);
  const [templateName, setTemplateName] = useState('');
  const weightUnit = settings.units === 'metric' ? 'kg' : 'lbs';
  const distanceUnit = settings.units === 'metric' ? 'km' : 'mi';
  const [pickerState, setPickerState] = useState<PickerState | null>(null);
  const isEditingTemplate = Boolean(params?.editTemplateId);

  useEffect(() => {
    if (params?.date) {
      setDate(String(params.date));
    }
    if (params?.name) {
      setName(String(params.name));
    }
  }, [params?.date, params?.name]);

  useEffect(() => {
    if (!user || !params?.templateId) return;
    const templateId = String(params.templateId);
    const template = getAllWorkoutTemplates(user).find((item) => item.id === templateId);
    if (!template) return;
    setCards(cardsFromWorksets(template.worksets || []));
    setName(template.name || '');
  }, [user, params?.templateId]);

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
          let minutes = toNumber(card.durationMinutes);
          let distance = toNumber(card.distance);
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
            durationMinutes: String(minutes),
            distance: distance ? String(distance) : '',
          };
        }
        let repsValue = toNumber(card.reps);
        let weightValue = toNumber(card.weight);
        if (card.sets.length > 0) {
          const last = card.sets[card.sets.length - 1];
          repsValue = typeof last.reps === 'number' ? last.reps : repsValue;
          weightValue = typeof last.weight === 'number' ? last.weight : weightValue;
        }
        if (!repsValue || !weightValue) {
          setMessage('Enter reps and weight.');
          return card;
        }
        return {
          ...card,
          sets: [...card.sets, { reps: repsValue, weight: weightValue }],
          reps: String(repsValue),
          weight: String(weightValue),
        };
      }),
    );
  };

  const handleAddExerciseCard = () => {
    setCards((prev) => [...prev, createEmptyCard()]);
  };

  const handleRemoveExerciseCard = (cardId: string) => {
    setCards((prev) => (prev.length <= 1 ? prev : prev.filter((card) => card.id !== cardId)));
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
    const worksets = buildWorksets(cards);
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
    await addWorkoutLog(normalized);
    router.replace({ pathname: '/(tabs)/workouts' });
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
    const worksets = buildWorksets(cards);
    if (!worksets.length) {
      setMessage('Add at least one workset.');
      return;
    }
    const existing = user.workoutTemplates || [];
    const editId = params?.editTemplateId ? String(params.editTemplateId) : '';
    const existingIndex = editId ? existing.findIndex((item) => item.id === editId) : -1;
    const nextTemplate: WorkoutTemplate = {
      id: existingIndex >= 0 ? existing[existingIndex].id : generateId('template'),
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
    setMessage(existingIndex >= 0 ? 'Template updated.' : 'Template saved.');
  };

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
        <ThemedText style={styles.label}>Workout name (optional)</ThemedText>
        <TextInput
          style={styles.input}
          value={name}
          onChangeText={setName}
          placeholder="Workout name (optional)"
          placeholderTextColor={theme.colors.mutedText}
        />

        <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>Sets of the day</ThemedText>

        {cards.map((card) => {
          const exerciseOptions = card.groupKey ? getExercisePickerItems(card.groupKey) : [];
          const selectedExerciseValue = getBaseIdForVariation(card.exerciseId) ?? card.exerciseId;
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
                      {card.exerciseId ? getExerciseName(card.exerciseId) ?? card.exerciseId : 'Exercise'}
                    </ThemedText>
                  </Pressable>
                </View>
                <Pressable style={styles.removeButton} onPress={() => handleRemoveExerciseCard(card.id)}>
                  <ThemedText style={styles.removeButtonText}>X</ThemedText>
                </Pressable>
              </View>

              {card.type === 'cardio' ? (
                card.sets.length === 0 ? (
                  <View style={styles.stepperRow}>
                    <View style={styles.stepperField}>
                      <Pressable
                        style={styles.stepperButton}
                        onPress={() =>
                          updateCard(card.id, {
                            durationMinutes: adjustNumber(card.durationMinutes, -1, 0),
                          })
                        }
                      >
                        <ThemedText style={styles.stepperButtonText}>-</ThemedText>
                      </Pressable>
                      <TextInput
                        style={styles.stepperInput}
                        value={card.durationMinutes}
                        onChangeText={(value) => updateCard(card.id, { durationMinutes: value })}
                        placeholder="Minutes"
                        placeholderTextColor={theme.colors.mutedText}
                        keyboardType="numeric"
                      />
                      <Pressable
                        style={styles.stepperButton}
                        onPress={() =>
                          updateCard(card.id, {
                            durationMinutes: adjustNumber(card.durationMinutes, 1, 0),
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
                            distance: adjustNumber(card.distance, -0.1, 0, 1),
                          })
                        }
                      >
                        <ThemedText style={styles.stepperButtonText}>-</ThemedText>
                      </Pressable>
                      <TextInput
                        style={styles.stepperInput}
                        value={card.distance}
                        onChangeText={(value) => updateCard(card.id, { distance: value })}
                        placeholder={`Distance (${distanceUnit})`}
                        placeholderTextColor={theme.colors.mutedText}
                        keyboardType="numeric"
                      />
                      <Pressable
                        style={styles.stepperButton}
                        onPress={() =>
                          updateCard(card.id, {
                            distance: adjustNumber(card.distance, 0.1, 0, 1),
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
                            value={formatSetValue(set.durationMinutes)}
                            onChangeText={(value) =>
                              updateSet(card.id, index, { durationMinutes: toNumber(value) ?? 0 })
                            }
                            placeholder="Minutes"
                            placeholderTextColor={theme.colors.mutedText}
                            keyboardType="numeric"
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
                                distance: adjustNumeric(set.distance, -0.1, 0, 1),
                              })
                            }
                          >
                            <ThemedText style={styles.stepperButtonText}>-</ThemedText>
                          </Pressable>
                          <TextInput
                            style={styles.stepperInput}
                            value={formatSetValue(set.distance)}
                            onChangeText={(value) =>
                              updateSet(card.id, index, { distance: toNumber(value) ?? undefined })
                            }
                            placeholder={`Distance (${distanceUnit})`}
                            placeholderTextColor={theme.colors.mutedText}
                            keyboardType="numeric"
                          />
                          <Pressable
                            style={styles.stepperButton}
                            onPress={() =>
                              updateSet(card.id, index, {
                                distance: adjustNumeric(set.distance, 0.1, 0, 1),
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
                <View style={styles.stepperRow}>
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
                  <View style={styles.stepperField}>
                    <Pressable
                      style={styles.stepperButton}
                      onPress={() =>
                        updateCard(card.id, { weight: adjustNumber(card.weight, -5, 0) })
                      }
                    >
                      <ThemedText style={styles.stepperButtonText}>-</ThemedText>
                    </Pressable>
                    <TextInput
                      style={styles.stepperInput}
                      value={card.weight}
                      onChangeText={(value) => updateCard(card.id, { weight: value })}
                      placeholder={`Weight (${weightUnit})`}
                      placeholderTextColor={theme.colors.mutedText}
                      keyboardType="numeric"
                    />
                    <Pressable
                      style={styles.stepperButton}
                      onPress={() =>
                        updateCard(card.id, { weight: adjustNumber(card.weight, 5, 0) })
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
                      <View style={styles.stepperField}>
                        <Pressable
                          style={styles.stepperButton}
                          onPress={() =>
                            updateSet(card.id, index, {
                              weight: adjustNumeric(set.weight, -5, 0),
                            })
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
                          placeholder={`Weight (${weightUnit})`}
                          placeholderTextColor={theme.colors.mutedText}
                          keyboardType="numeric"
                        />
                        <Pressable
                          style={styles.stepperButton}
                          onPress={() =>
                            updateSet(card.id, index, {
                              weight: adjustNumeric(set.weight, 5, 0),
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

      <PrimaryButton title="Save day and update AlphaForm" onPress={handleSave} />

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
            });
            setPickerState(null);
            return;
          }
          if (pickerState.kind === 'exercise') {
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
            updateCard(pickerState.cardId, { exerciseId: value });
            setPickerState(null);
            return;
          }
          if (pickerState.kind === 'exerciseVariation') {
            updateCard(pickerState.cardId, { exerciseId: value });
          }
          setPickerState(null);
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: {
    alignItems: 'flex-end',
    marginBottom: theme.spacing.sm,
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
type VariationItem = { label: string; value: string };
type VariationGroup = { baseId: string; title: string; label: string; variants: VariationItem[] };

const VARIATION_GROUPS: VariationGroup[] = [
  {
    baseId: 'bench_bb',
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
    title: 'Push Ups Variation',
    label: 'Push Ups',
    variants: [
      { label: 'Standard', value: 'push_up' },
      { label: 'Incline', value: 'push_up_incline' },
      { label: 'Decline', value: 'push_up_decline' },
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

function getBaseIdForVariation(exerciseId: string): string | undefined {
  return VARIATION_BASE_BY_ID.get(exerciseId);
}

function getExercisePickerItems(groupKey: string): { label: string; value: string }[] {
  const exercises = EXERCISE_LIBRARY[groupKey] || [];
  const items = exercises
    .filter((exercise) => !VARIATION_VARIANT_IDS.has(exercise.id))
    .map((exercise) => ({ label: exercise.name, value: exercise.id }));
  if (groupKey !== 'chest') {
    return items;
  }
  const variationItems = VARIATION_GROUPS.map((group) => ({
    label: group.label,
    value: group.baseId,
  }));
  return [...variationItems, ...items];
}

function cardExerciseVariationValue(cards: WorkoutCard[], cardId: string): string | undefined {
  const card = cards.find((item) => item.id === cardId);
  if (!card) return undefined;
  return VARIATION_VARIANT_IDS.has(card.exerciseId) ? card.exerciseId : undefined;
}

type PickerState = {
  cardId: string;
  kind: 'group' | 'exercise' | 'exerciseVariation';
  title: string;
  items: { label: string; value: string }[];
  selectedValue?: string;
  searchable?: boolean;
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
  reps: string;
  weight: string;
  durationMinutes: string;
  distance: string;
  sets: WorkoutCardSet[];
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
  };
}

function toNumber(value: string): number | null {
  const num = parseFloat(value);
  return Number.isNaN(num) ? null : num;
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
        reps: '',
        weight: '',
        durationMinutes: '',
        distance: '',
        sets: [],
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
        card.sets.push({
          reps: workset.reps ?? 0,
          weight: workset.weight ?? 0,
        });
      }
    }
  });
  return Array.from(map.values());
}

function buildWorksets(cards: WorkoutCard[]): Workset[] {
  return cards.flatMap((card) => {
    if (!card.groupKey || !card.exerciseId || !card.sets.length) return [];
    const exerciseName = getExerciseName(card.exerciseId) ?? card.exerciseId;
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
      return normalizeWorkset(workset);
    });
  });
}

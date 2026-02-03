import { useEffect, useMemo, useState } from 'react';
import { Pressable, Share, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import DraggableFlatList, {
  type RenderItemParams,
} from 'react-native-draggable-flatlist';

import { ThemedText } from '@/components/themed-text';
import { ConfirmModal } from '@/ui/ConfirmModal';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { StaticTabBar } from '@/ui/StaticTabBar';
import { DEFAULT_WORKOUT_TEMPLATES, getAllWorkoutTemplates } from '@/core/workoutTemplates';
import type { WorkoutTemplate } from '@/core/models';
import { generateId } from '@/core/ids';

export default function WorkoutTemplatesScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const updateCurrentUser = useAppStore((state) => state.updateCurrentUser);
  const user = useCurrentUser();
  const showEditBadge = params?.mode === 'edit';

  const defaultTemplateIds = useMemo(
    () => new Set(DEFAULT_WORKOUT_TEMPLATES.map((template) => template.id)),
    [],
  );
  const templates = useMemo(() => getAllWorkoutTemplates(user), [user]);
  const [editTemplates, setEditTemplates] = useState<WorkoutTemplate[]>(templates);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutTemplate | null>(null);
  const [search, setSearch] = useState('');
  const [groupFilter, setGroupFilter] = useState<string>('all');
  const [durationFilter, setDurationFilter] = useState<'all' | 'short' | 'medium' | 'long'>('all');
  const [importVisible, setImportVisible] = useState(false);
  const [importPayload, setImportPayload] = useState('');
  const [importError, setImportError] = useState('');

  useEffect(() => {
    setEditTemplates(templates);
  }, [templates]);

  const filteredTemplates = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return (showEditBadge ? editTemplates : templates).filter((template) => {
      const matchesSearch =
        !needle ||
        template.name.toLowerCase().includes(needle) ||
        template.worksets.some((ws) => ws.exercise.toLowerCase().includes(needle));
      const matchesGroup =
        groupFilter === 'all' ||
        template.worksets.some((ws) => ws.group?.toLowerCase() === groupFilter);
      const length = template.worksets.length;
      const matchesDuration =
        durationFilter === 'all' ||
        (durationFilter === 'short' && length <= 4) ||
        (durationFilter === 'medium' && length > 4 && length <= 8) ||
        (durationFilter === 'long' && length > 8);
      return matchesSearch && matchesGroup && matchesDuration;
    });
  }, [editTemplates, templates, search, groupFilter, durationFilter, showEditBadge]);

  if (!hydrated || loading) {
    return (
      <Screen currentUserName={user?.name} scroll={false}>
        <ThemedText type="subtitle">Loading templates...</ThemedText>
      </Screen>
    );
  }

  const handleDeleteTemplate = (template: WorkoutTemplate) => {
    if (!user) return;
    const hiddenTemplateIds = new Set(user.hiddenTemplateIds ?? []);
    const workoutTemplateOrder = (user.workoutTemplateOrder ?? []).filter(
      (id) => id !== template.id,
    );
    const isDefault = defaultTemplateIds.has(template.id);
    if (isDefault) {
      hiddenTemplateIds.add(template.id);
      updateCurrentUser({
        hiddenTemplateIds: Array.from(hiddenTemplateIds),
        workoutTemplateOrder,
      });
      return;
    }
    const nextTemplates = user.workoutTemplates.filter((item) => item.id !== template.id);
    updateCurrentUser({
      workoutTemplates: nextTemplates,
      hiddenTemplateIds: Array.from(hiddenTemplateIds),
      workoutTemplateOrder,
    });
  };

  const handleReorder = (nextTemplates: WorkoutTemplate[]) => {
    setEditTemplates(nextTemplates);
    updateCurrentUser({ workoutTemplateOrder: nextTemplates.map((item) => item.id) });
  };

  const handleShareTemplate = async (template: WorkoutTemplate) => {
    const payload = JSON.stringify({
      type: 'alphaform-template',
      name: template.name,
      worksets: template.worksets,
      createdAt: template.createdAt,
    });
    const message = `ALPHAFORM template: ${template.name}\n\nCopy the text below and import it in Templates > Import:\n${payload}`;
    await Share.share({ message });
  };

  const handleImportTemplate = async () => {
    setImportError('');
    if (!user) {
      setImportError('Create a profile before importing.');
      return;
    }
    let parsed: any;
    try {
      parsed = JSON.parse(importPayload);
    } catch {
      setImportError('Invalid data. Paste the full shared template text.');
      return;
    }
    if (!parsed || parsed.type !== 'alphaform-template' || !Array.isArray(parsed.worksets)) {
      setImportError('Not a valid ALPHAFORM template.');
      return;
    }
    const safeName =
      typeof parsed.name === 'string' && parsed.name.trim().length
        ? parsed.name.trim().slice(0, 60)
        : 'Shared template';
    const nextTemplate: WorkoutTemplate = {
      id: generateId('template'),
      name: safeName,
      worksets: parsed.worksets,
      createdAt: parsed.createdAt || new Date().toISOString(),
    };
    const nextTemplates = [...(user.workoutTemplates || []), nextTemplate];
    const order = [...(user.workoutTemplateOrder || []), nextTemplate.id];
    await updateCurrentUser({
      workoutTemplates: nextTemplates,
      workoutTemplateOrder: order,
    });
    setImportVisible(false);
    setImportPayload('');
    setImportError('');
  };

  const renderTemplateCard = ({ item, drag, isActive }: RenderItemParams<WorkoutTemplate>) => {
    const isDefault = defaultTemplateIds.has(item.id);
    const preview = item.worksets.slice(0, 4);
    const remaining = item.worksets.length - preview.length;

    return (
      <View
        key={item.id}
        style={[styles.templateCard, isActive ? styles.templateCardActive : null]}
      >
        <View style={styles.templateHeader}>
          <View style={styles.templateHeaderText}>
            <ThemedText type="defaultSemiBold" style={styles.templateTitle} numberOfLines={1}>
              {item.name}
            </ThemedText>
            <ThemedText style={styles.mutedText}>{item.worksets.length} exercises</ThemedText>
          </View>
          <View style={styles.templateHeaderActions}>
            <Pill variant={isDefault ? 'outline' : 'neutral'} style={styles.templateBadgePill}>
              <ThemedText style={styles.badgeText}>{isDefault ? 'Default' : 'Custom'}</ThemedText>
            </Pill>
            <Pressable
              style={styles.iconButton}
              onPress={() => handleShareTemplate(item)}
              accessibilityLabel="Share template"
            >
              <Ionicons name="share-social-outline" size={16} color={theme.colors.accentTeal} />
            </Pressable>
            {showEditBadge ? (
              <Pressable
                onLongPress={drag}
                style={styles.dragHandle}
                accessibilityRole="button"
                accessibilityLabel="Reorder template"
              >
                <Ionicons name="reorder-three-outline" size={20} color={theme.colors.mutedText} />
              </Pressable>
            ) : null}
            {showEditBadge ? (
              <Pressable
                style={styles.deleteIconButton}
                onPress={() => setDeleteTarget(item)}
                accessibilityRole="button"
                accessibilityLabel="Delete template"
              >
                <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
              </Pressable>
            ) : null}
          </View>
        </View>
        <View style={styles.previewCard}>
          {preview.length === 0 ? (
            <ThemedText style={styles.mutedText}>No exercises listed yet.</ThemedText>
          ) : (
            preview.map((workset) => (
              <ThemedText key={`${item.id}-${workset.exerciseId}`} style={styles.previewItem}>
                {workset.exercise}
              </ThemedText>
            ))
          )}
          {remaining > 0 ? <ThemedText style={styles.mutedText}>+{remaining} more</ThemedText> : null}
        </View>
        {!showEditBadge ? (
          <View style={styles.buttonRow}>
            <Pressable
              style={styles.secondaryButton}
              onPress={() =>
                router.replace({ pathname: '/workout/new', params: { templateId: item.id } })
              }
            >
              <ThemedText style={styles.secondaryButtonText}>Use template</ThemedText>
            </Pressable>
            <Pressable
              style={styles.neutralButton}
              onPress={() =>
                router.push({
                  pathname: '/workout/new',
                  params: { templateId: item.id, editTemplateId: item.id },
                })
              }
            >
              <ThemedText style={styles.neutralButtonText}>Edit</ThemedText>
            </Pressable>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      scroll
      floatingFooter={<StaticTabBar />}
    >
      <View style={styles.topRow}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <ThemedText style={styles.backButtonText}>Back</ThemedText>
        </Pressable>
        <Pressable style={styles.importButton} onPress={() => setImportVisible(true)}>
          <Ionicons name="download-outline" size={16} color={theme.colors.textOnAccent} />
          <ThemedText style={styles.importButtonText}>Import template</ThemedText>
        </Pressable>
      </View>

      <GlassCard variant="elevated">
        <View style={styles.headerRow}>
          <View>
            <ThemedText type="title">Workout Templates</ThemedText>
            <ThemedText style={styles.mutedText}>Pick a routine to start fast.</ThemedText>
          </View>
          <View style={styles.headerBadges}>
            <View style={styles.templateBadge}>
              <ThemedText style={styles.badgeText}>Templates</ThemedText>
            </View>
            <View style={styles.templateBadgeSoft}>
              <ThemedText style={styles.badgeText}>{templates.length} total</ThemedText>
            </View>
            {showEditBadge ? (
              <Pill variant="outline" style={styles.editBadge}>
                <ThemedText style={styles.editBadgeText}>Edit</ThemedText>
              </Pill>
            ) : null}
          </View>
        </View>
        <View style={styles.filterCard}>
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search templates or exercises"
            placeholderTextColor={theme.colors.mutedText}
          />
          <View style={styles.chipRow}>
            {['all', 'short', 'medium', 'long'].map((value) => (
              <Pressable
                key={value}
                style={[styles.chip, durationFilter === value ? styles.chipActive : null]}
                onPress={() => setDurationFilter(value as typeof durationFilter)}
              >
                <ThemedText style={styles.chipText}>
                  {value === 'all' ? 'Any length' : value.charAt(0).toUpperCase() + value.slice(1)}
                </ThemedText>
              </Pressable>
            ))}
          </View>
          <View style={styles.chipRow}>
            {['all', ...GROUP_ORDER].map((group) => (
              <Pressable
                key={group}
                style={[styles.chip, groupFilter === group ? styles.chipActive : null]}
                onPress={() => setGroupFilter(group)}
              >
                <ThemedText style={styles.chipText}>
                  {group === 'all' ? 'All muscles' : labelFromGroupKey(group)}
                </ThemedText>
              </Pressable>
            ))}
          </View>
        </View>
        {!user ? (
          <ThemedText style={styles.mutedText}>Create a user first.</ThemedText>
        ) : filteredTemplates.length === 0 ? (
          <ThemedText style={styles.mutedText}>No templates match your filters yet.</ThemedText>
        ) : showEditBadge ? (
          <DraggableFlatList
            data={filteredTemplates}
            keyExtractor={(item) => item.id}
            renderItem={renderTemplateCard}
            onDragEnd={({ data }) => handleReorder(data)}
            scrollEnabled={false}
            activationDistance={6}
            ItemSeparatorComponent={() => <View style={styles.itemSeparator} />}
          />
        ) : (
          filteredTemplates.map((template, index) =>
            renderTemplateCard({
              item: template,
              drag: () => {},
              isActive: false,
              getIndex: () => index,
            }),
          )
        )}
      </GlassCard>
      <ConfirmModal
        visible={Boolean(deleteTarget)}
        title="Delete template?"
        message="This will remove the template from your list. Default templates can be restored later."
        confirmText="Delete"
        cancelText="Cancel"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) handleDeleteTemplate(deleteTarget);
          setDeleteTarget(null);
        }}
      />
      {importVisible ? (
        <View style={styles.importOverlay}>
          <Pressable style={styles.importBackdrop} onPress={() => setImportVisible(false)} />
          <View style={styles.importCard}>
            <ThemedText type="subtitle">Import shared template</ThemedText>
            <ThemedText style={styles.mutedText}>
              Paste the shared text to add it to your templates.
            </ThemedText>
            <TextInput
              style={styles.importInput}
              value={importPayload}
              onChangeText={(value) => {
                setImportPayload(value);
                setImportError('');
              }}
              placeholder="Paste template data"
              placeholderTextColor={theme.colors.mutedText}
              multiline
            />
            {importError ? <ThemedText style={styles.errorText}>{importError}</ThemedText> : null}
            <View style={styles.importActions}>
              <Pressable style={styles.neutralButton} onPress={() => setImportVisible(false)}>
                <ThemedText style={styles.neutralButtonText}>Cancel</ThemedText>
              </Pressable>
              <PrimaryButton title="Import" onPress={handleImportTemplate} />
            </View>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

function labelFromGroupKey(key: string): string {
  return key
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

const GROUP_ORDER = ['chest', 'triceps', 'back', 'biceps', 'shoulders', 'legs', 'cardio'] as const;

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
  headerBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  templateBadge: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 1,
    backgroundColor: 'rgba(20, 27, 60, 0.9)',
  },
  templateBadgeSoft: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 999,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    backgroundColor: 'rgba(10, 14, 32, 0.6)',
  },
  editBadge: {
    borderColor: 'rgba(124, 255, 196, 0.4)',
    backgroundColor: 'rgba(10, 14, 35, 0.5)',
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  editBadgeText: {
    color: theme.colors.accentTeal,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  filterCard: {
    marginTop: theme.spacing.sm,
    gap: theme.spacing.sm,
  },
  searchInput: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    color: theme.colors.text,
    backgroundColor: 'rgba(10, 16, 36, 0.7)',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.xs,
  },
  chip: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
    backgroundColor: 'rgba(10, 14, 35, 0.5)',
  },
  chipActive: {
    borderColor: 'rgba(124, 255, 196, 0.5)',
    backgroundColor: 'rgba(12, 20, 38, 0.7)',
  },
  chipText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  templateCard: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
  templateHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  templateHeaderText: {
    flex: 1,
    minWidth: 0,
    paddingRight: theme.spacing.sm,
  },
  templateTitle: {
    flexShrink: 1,
  },
  templateHeaderActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  templateBadgePill: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  dragHandle: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 14, 35, 0.45)',
  },
  deleteIconButton: {
    borderWidth: 1,
    borderColor: 'rgba(255, 75, 106, 0.4)',
    borderRadius: 999,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(40, 12, 20, 0.45)',
  },
  previewCard: {
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    padding: theme.spacing.sm,
    gap: theme.spacing.xs,
    backgroundColor: 'rgba(10, 14, 35, 0.6)',
  },
  previewItem: {
    color: theme.colors.text,
    fontSize: 12,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'rgba(124, 255, 196, 0.35)',
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
    backgroundColor: 'rgba(10, 14, 35, 0.65)',
  },
  secondaryButtonText: {
    color: theme.colors.accentTeal,
    fontFamily: 'Outfit-Medium',
  },
  neutralButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
    backgroundColor: 'rgba(10, 14, 35, 0.45)',
  },
  neutralButtonText: {
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: theme.radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(10, 16, 36, 0.6)',
  },
  importButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 2,
    backgroundColor: theme.colors.accentBlue,
  },
  importButtonText: {
    color: theme.colors.textOnAccent,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  importOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    padding: theme.spacing.lg,
    justifyContent: 'center',
  },
  importBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  importCard: {
    borderRadius: theme.radii.md,
    padding: theme.spacing.lg,
    gap: theme.spacing.sm,
    backgroundColor: 'rgba(12, 16, 34, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  importInput: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.md,
    minHeight: 120,
    color: theme.colors.text,
    backgroundColor: 'rgba(10, 14, 35, 0.7)',
    textAlignVertical: 'top',
  },
  importActions: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  errorText: {
    color: theme.colors.danger,
  },
  mutedText: {
    color: theme.colors.mutedText,
  },
  templateCardActive: {
    opacity: 0.9,
  },
  itemSeparator: {
    height: theme.spacing.sm,
  },
});



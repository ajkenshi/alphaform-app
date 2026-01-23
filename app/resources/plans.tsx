import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { useAppStore, useCurrentUser } from '@/state/useAppStore';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { InfoModal } from '@/ui/InfoModal';
import { PLAN_OPTIONS, WEEKDAY_LABELS, buildPlanApplication } from '@/core/guidedPlans';
import { getAllWorkoutTemplates } from '@/core/workoutTemplates';
import { GlassTabBar, ORDER } from '@/ui/GlassTabBar';

export default function GuidedPlansScreen() {
  const router = useRouter();
  const pathname = usePathname();
  const user = useCurrentUser();
  const updateCurrentUser = useAppStore((state) => state.updateCurrentUser);
  const [selectedPlanId, setSelectedPlanId] = useState<string>(PLAN_OPTIONS[0].id);
  const [info, setInfo] = useState<{ title: string; message: string } | null>(null);
  const tabState = useMemo(() => {
    const routes = ORDER.map((name) => ({ key: name, name }));
    const activeName =
      pathname?.includes('/workouts') ? 'workouts' :
      pathname?.includes('/measurements') ? 'measurements' :
      pathname?.includes('/progress') ? 'progress' :
      pathname?.includes('/strength') ? 'strength' :
      'dashboard';
    const index = Math.max(0, ORDER.findIndex((name) => name === activeName));
    return { index: index >= 0 ? index : 0, routes };
  }, [pathname]);
  const tabNav = useMemo(() => {
    return {
      navigate: (name: string) => router.push(`/(tabs)/${name}` as const),
      emit: () => ({ defaultPrevented: false }),
    };
  }, [router]);

  const selectedPlan = useMemo(
    () => PLAN_OPTIONS.find((plan) => plan.id === selectedPlanId) ?? PLAN_OPTIONS[0],
    [selectedPlanId],
  );

  const handleApply = async () => {
    if (!user) {
      setInfo({ title: 'Create a profile', message: 'Finish onboarding to apply a plan.' });
      return;
    }
    const existingTemplates = getAllWorkoutTemplates(user);
    const planState = buildPlanApplication({
      planId: selectedPlanId,
      existingTemplates,
    });

    await updateCurrentUser({
      preferredPlanId: planState.preferredPlanId,
      experienceLevel: selectedPlan.experience,
      schedules: planState.schedules,
      workoutTemplateOrder: planState.workoutTemplateOrder,
    });
    setInfo({
      title: 'Plan applied',
      message:
        'Your weekly schedule was updated with this plan. You can adjust templates or days anytime.',
    });
    router.push('/(tabs)/workouts' as const);
  };

  return (
    <Screen
      currentUserName={user?.name}
      onUserPress={() => router.push(user ? '/profile' : '/onboarding')}
      scroll
      showHeader={false}
      floatingFooter={<GlassTabBar state={tabState as any} descriptors={{} as any} navigation={tabNav as any} />}
    >
      <ThemedText type="title">Guided plans</ThemedText>
      <ThemedText style={styles.mutedText}>
        Premium perk: curated splits with ready-to-use templates and schedules.
      </ThemedText>

      <GlassCard style={styles.heroCard}>
        <Pill variant="neutral" style={styles.badgeSoft}>
          <ThemedText style={styles.badgeText}>Premium perk</ThemedText>
        </Pill>
        <ThemedText type="subtitle" style={styles.heroTitle}>
          Get a done-for-you weekly plan
        </ThemedText>
        <ThemedText style={styles.mutedText}>
          Pick the split that fits your experience. We’ll lay out the days and starting templates.
        </ThemedText>
      </GlassCard>

      <View style={styles.planGrid}>
        {PLAN_OPTIONS.map((plan) => {
          const active = plan.id === selectedPlanId;
          return (
            <Pressable
              key={plan.id}
              style={[styles.planCard, active ? styles.planCardActive : null]}
              onPress={() => setSelectedPlanId(plan.id)}
            >
              <View style={styles.planHeader}>
                <View style={styles.planHeaderText}>
                  <ThemedText type="defaultSemiBold" style={styles.planTitle}>
                    {plan.title}
                  </ThemedText>
                  <ThemedText style={styles.planMeta}>
                    {plan.days.length}x / week • {plan.experience}
                  </ThemedText>
                </View>
                <Pill variant={active ? 'active' : 'neutral'} style={styles.planBadge}>
                  <ThemedText style={styles.planBadgeText}>
                    {plan.focus === 'muscle_gain'
                      ? 'Muscle gain'
                      : plan.focus === 'recomp'
                        ? 'Recomp'
                        : 'Fat loss'}
                  </ThemedText>
                </Pill>
              </View>
              <ThemedText style={styles.mutedText}>{plan.description}</ThemedText>
              <View style={styles.planMetaRow}>
                <Ionicons name="calendar-outline" size={14} color={theme.colors.text} />
                <ThemedText style={styles.planMeta}>
                  {plan.days.map((day) => WEEKDAY_LABELS[day]).join(' • ')}
                </ThemedText>
              </View>
            </Pressable>
          );
        })}
      </View>

      <GlassCard>
        <View style={styles.footerRow}>
          <View style={{ flex: 1 }}>
            <ThemedText type="defaultSemiBold">Apply {selectedPlan.title}</ThemedText>
            <ThemedText style={styles.mutedText}>
              This will add weekly schedule entries and surface the matching templates.
            </ThemedText>
          </View>
          <PrimaryButton title="Apply plan" onPress={handleApply} />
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

const NAV_ITEMS = [
  { label: 'Workouts', icon: 'barbell', route: '/(tabs)/workouts' },
  { label: 'Calendar', icon: 'calendar-outline', route: '/(tabs)/measurements' },
  { label: 'Dashboard', icon: 'home-outline', route: '/(tabs)/dashboard' },
  { label: 'Progress', icon: 'stats-chart-outline', route: '/(tabs)/progress' },
  { label: 'Strength', icon: 'fitness-outline', route: '/(tabs)/strength' },
];

const styles = StyleSheet.create({
  mutedText: {
    color: theme.colors.mutedText,
  },
  heroCard: {
    gap: theme.spacing.sm,
  },
  heroTitle: {
    marginTop: theme.spacing.xs,
  },
  badgeSoft: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(20, 27, 60, 0.9)',
  },
  badgeText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  planGrid: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  planCard: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: theme.radii.md,
    padding: theme.spacing.md,
    backgroundColor: 'rgba(12, 18, 40, 0.65)',
    gap: theme.spacing.xs,
  },
  planCardActive: {
    borderColor: 'rgba(124, 255, 196, 0.7)',
    backgroundColor: 'rgba(11, 32, 60, 0.8)',
  },
  planHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  planHeaderText: {
    flex: 1,
    gap: 2,
  },
  planTitle: {
    flex: 1,
  },
  planMeta: {
    color: theme.colors.text,
    fontSize: 12,
  },
  planMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
  },
  planBadge: {
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: 6,
  },
  planBadgeText: {
    color: theme.colors.text,
    fontSize: 12,
  },
  footerRow: {
    flexDirection: 'row',
    gap: theme.spacing.md,
    alignItems: 'center',
  },
});

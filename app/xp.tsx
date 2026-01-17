import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { StaticTabBar } from '@/ui/StaticTabBar';
import { theme } from '@/ui/theme';
import { useCurrentUser } from '@/state/useAppStore';

export default function XpInfoScreen() {
  const user = useCurrentUser();

  return (
    <Screen currentUserName={user?.name} scroll floatingFooter={<StaticTabBar />}>
      <View style={styles.pageHeader}>
        <ThemedText type="title">How AlphaForm works</ThemedText>
        <ThemedText style={styles.subtitle}>
          Understand how training builds your AlphaForm XP and Strength tiers.
        </ThemedText>
      </View>

      <GlassCard variant="elevated">
        <View style={styles.cardHeader}>
          <View>
            <ThemedText type="subtitle">For users</ThemedText>
            <ThemedText style={styles.mutedText}>Clear, motivating explanation for the app.</ThemedText>
          </View>
          <Pill variant="neutral">
            <ThemedText style={styles.pillText}>User guide</ThemedText>
          </Pill>
        </View>
        <View style={styles.cardBody}>
          <ThemedText style={styles.bodyText}>
            AlphaForm XP grows when you train consistently and push your limits. Every workout adds XP
            based on how much work you did, how often you trained, and whether you set a new personal best.
          </ThemedText>
          <ThemedText style={styles.bodyText}>
            Your Strength tier is fair for your body type. Lifting your bodyweight means more if you
            weigh less, and the system adjusts for age and gender so your rank reflects your real
            progress.
          </ThemedText>
          <ThemedText style={styles.bodyText}>
            The Strength Map shows where you are strongest by muscle group (plus stamina). The
            projections show what you can reach in 3, 6, and 12 months if you stay on your current pace.
          </ThemedText>
        </View>
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeader}>
          <View>
            <ThemedText type="subtitle">AlphaForm formula (summary)</ThemedText>
            <ThemedText style={styles.mutedText}>What impacts XP the most.</ThemedText>
          </View>
          <Pill variant="neutral">
            <ThemedText style={styles.pillText}>Weights</ThemedText>
          </Pill>
        </View>
        <View style={styles.list}>
          <View style={styles.listRow}>
            <ThemedText style={styles.listLabel}>Relative strength:</ThemedText>
            <ThemedText style={styles.listValue}>
              45% (bodyweight-adjusted 1RM ratios)
            </ThemedText>
          </View>
          <View style={styles.listRow}>
            <ThemedText style={styles.listLabel}>PR gains:</ThemedText>
            <ThemedText style={styles.listValue}>25% (new personal records)</ThemedText>
          </View>
          <View style={styles.listRow}>
            <ThemedText style={styles.listLabel}>Training volume:</ThemedText>
            <ThemedText style={styles.listValue}>20% (weekly workload)</ThemedText>
          </View>
          <View style={styles.listRow}>
            <ThemedText style={styles.listLabel}>Consistency:</ThemedText>
            <ThemedText style={styles.listValue}>10% (weeks trained)</ThemedText>
          </View>
        </View>
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeader}>
          <View>
            <ThemedText type="subtitle">Strength rank legend</ThemedText>
            <ThemedText style={styles.mutedText}>How tiers reflect your current level.</ThemedText>
          </View>
          <Pill variant="neutral">
            <ThemedText style={styles.pillText}>Ranks</ThemedText>
          </Pill>
        </View>
        <View style={styles.list}>
          <View style={styles.listRow}>
            <ThemedText style={styles.listLabel}>Beginner:</ThemedText>
            <ThemedText style={styles.listValue}>
              New to structured training or rebuilding consistency.
            </ThemedText>
          </View>
          <View style={styles.listRow}>
            <ThemedText style={styles.listLabel}>Novice:</ThemedText>
            <ThemedText style={styles.listValue}>Building momentum with regular sessions.</ThemedText>
          </View>
          <View style={styles.listRow}>
            <ThemedText style={styles.listLabel}>Intermediate:</ThemedText>
            <ThemedText style={styles.listValue}>Solid base strength and better technique.</ThemedText>
          </View>
          <View style={styles.listRow}>
            <ThemedText style={styles.listLabel}>Advanced:</ThemedText>
            <ThemedText style={styles.listValue}>Strong performance with steady progress.</ThemedText>
          </View>
          <View style={styles.listRow}>
            <ThemedText style={styles.listLabel}>Elite:</ThemedText>
            <ThemedText style={styles.listValue}>Top-tier strength relative to your body type.</ThemedText>
          </View>
          <View style={styles.listRow}>
            <ThemedText style={styles.listLabel}>Rank +1/+2/+3:</ThemedText>
            <ThemedText style={styles.listValue}>
              You have surpassed the tier cap; every +1 means another full 100-point cycle above Elite.
            </ThemedText>
          </View>
        </View>
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pageHeader: {
    gap: theme.spacing.xs,
  },
  subtitle: {
    color: theme.colors.mutedText,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.md,
    flexWrap: 'wrap',
  },
  cardBody: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  bodyText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  list: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  listRow: {
    gap: theme.spacing.xs,
  },
  listLabel: {
    fontSize: 13,
    fontFamily: 'Outfit-SemiBold',
    color: theme.colors.text,
  },
  listValue: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  mutedText: {
    color: theme.colors.mutedText,
  },
  pillText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
});

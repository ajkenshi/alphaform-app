import { Linking, StyleSheet, View } from 'react-native';
import { useState } from 'react';

import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { Pill } from '@/ui/Pill';
import { InfoModal } from '@/ui/InfoModal';
import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';
import { useCurrentUser } from '@/state/useAppStore';

const SUPPORT_EMAIL = 'alphaform.app@outlook.com';

export default function SupportScreen() {
  const user = useCurrentUser();
  const [info, setInfo] = useState<{ title: string; message: string } | null>(null);

  const handleEmail = async (subject: string) => {
    const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
    try {
      await Linking.openURL(mailto);
    } catch {
      setInfo({
        title: 'Email not available',
        message: `Please email us at ${SUPPORT_EMAIL}.`,
      });
    }
  };

  return (
    <Screen currentUserName={user?.name} scroll>
      <View style={styles.pageHeader}>
        <ThemedText type="title">Support & feedback</ThemedText>
        <ThemedText style={styles.subtitle}>
          Reach the ALPHAFORM team or send quick feedback from the app.
        </ThemedText>
      </View>

      <GlassCard variant="elevated">
        <View style={styles.cardHeader}>
          <View>
            <ThemedText type="subtitle">Start here</ThemedText>
            <ThemedText style={styles.mutedText}>We reply within 24-48 hours.</ThemedText>
          </View>
          <Pill variant="neutral">
            <ThemedText style={styles.pillText}>Support</ThemedText>
          </Pill>
        </View>
        <View style={styles.body}>
          <ThemedText style={styles.bodyText}>
            Tell us what you want to improve or report a bug. Include any steps to reproduce so we can
            fix it quickly.
          </ThemedText>
        </View>
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeader}>
          <View>
            <ThemedText type="subtitle">Contact options</ThemedText>
            <ThemedText style={styles.mutedText}>Choose the channel you prefer.</ThemedText>
          </View>
          <Pill variant="neutral">
            <ThemedText style={styles.pillText}>Direct</ThemedText>
          </Pill>
        </View>
        <View style={styles.actionsGrid}>
          <PrimaryButton title="Email support" onPress={() => handleEmail('Support request')} />
          <PrimaryButton title="Email feedback" onPress={() => handleEmail('Feedback')} />
        </View>
        <ThemedText style={styles.smallNote}>Support email: {SUPPORT_EMAIL}</ThemedText>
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
  body: {
    marginTop: theme.spacing.sm,
  },
  bodyText: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  mutedText: {
    color: theme.colors.mutedText,
    fontSize: 12,
  },
  pillText: {
    color: theme.colors.text,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  actionsGrid: {
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  smallNote: {
    marginTop: theme.spacing.sm,
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
});

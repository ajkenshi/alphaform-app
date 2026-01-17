import { Image, StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';

import { ThemedText } from '@/components/themed-text';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { Pill } from '@/ui/Pill';
import { theme } from '@/ui/theme';

const APP_VERSION = Constants.expoConfig?.version ?? '1.0.0';
const BUILD_NUMBER =
  Constants.expoConfig?.ios?.buildNumber ??
  Constants.expoConfig?.android?.versionCode?.toString() ??
  '1';

export default function AboutScreen() {
  return (
    <Screen currentUserName={null} scroll>
      <GlassCard variant="elevated">
        <View style={styles.header}>
          <Image source={require('../../assets/images/icon_android.png')} style={styles.logo} />
          <View>
            <ThemedText type="title" style={styles.brandTitle}>ALPHAFORM</ThemedText>
            <ThemedText style={styles.mutedText}>Train smarter. Track better.</ThemedText>
          </View>
        </View>

        <View style={styles.metaRow}>
          <Pill variant="neutral" style={styles.metaPill}>
            <ThemedText style={styles.metaText}>Version {APP_VERSION}</ThemedText>
          </Pill>
          <Pill variant="outline" style={styles.metaPill}>
            <ThemedText style={styles.metaText}>Build {BUILD_NUMBER}</ThemedText>
          </Pill>
        </View>
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Why Alphaform</ThemedText>
        <ThemedText style={styles.mutedText}>
          Alphaform focuses on consistency, clarity, and measurable progress. Every workout and
          measurement compounds into a stronger understanding of your performance.
        </ThemedText>
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">What we track</ThemedText>
        <View style={styles.list}>
          <ThemedText style={styles.listItem}>Strength and volume trends</ThemedText>
          <ThemedText style={styles.listItem}>Body composition and measurements</ThemedText>
          <ThemedText style={styles.listItem}>Cardio stamina and consistency</ThemedText>
        </View>
      </GlassCard>

      <GlassCard>
        <ThemedText type="subtitle">Privacy</ThemedText>
        <ThemedText style={styles.mutedText}>
          Your data stays on-device unless you export it. Use the backup tools to save or share
          your progress anytime.
        </ThemedText>
      </GlassCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  logo: {
    width: 64,
    height: 64,
    borderRadius: 18,
  },
  brandTitle: {
    letterSpacing: 2,
    fontFamily: 'Outfit-Bold',
  },
  mutedText: {
    color: theme.colors.mutedText,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.sm,
  },
  metaPill: {
    paddingHorizontal: theme.spacing.md,
  },
  metaText: {
    fontSize: 12,
    color: theme.colors.text,
    fontFamily: 'Outfit-Medium',
  },
  list: {
    gap: theme.spacing.xs,
  },
  listItem: {
    color: theme.colors.mutedText,
  },
});

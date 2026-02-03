import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { GlassCard } from '@/ui/GlassCard';
import { Screen } from '@/ui/Screen';
import { StaticTabBar } from '@/ui/StaticTabBar';
import { theme } from '@/ui/theme';

export default function PrivacyPolicyScreen() {
  const router = useRouter();
  return (
    <Screen
      scroll
      onUserPress={() => router.push('/profile')}
      showMenu={false}
      floatingFooter={<StaticTabBar />}
    >
      <GlassCard style={styles.card}>
        <ThemedText type="title">Privacy Policy</ThemedText>
        <ThemedText style={styles.muted}>Last updated: January 28, 2026</ThemedText>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Section title="1. What we collect">
            <Bullet text="Workout data you enter (sets, reps, weights, notes)." />
            <Bullet text="Body metrics you enter (weight, height, measurements)." />
            <Bullet text="Settings you choose (units, preferences)." />
          </Section>
          <Section title="2. Where data is stored">
            <Bullet text="All data is stored locally on your device only." />
            <Bullet text="We do not use cloud sync or external servers." />
          </Section>
          <Section title="3. Sharing & exports">
            <Bullet text="You can export a local JSON backup and import it on another device." />
            <Bullet text="When you share data, it leaves your device via your chosen app (email, drive, etc.)." />
          </Section>
          <Section title="4. Permissions">
            <Bullet text="Notifications (optional) for reminders; you can disable anytime." />
            <Bullet text="Storage access only for your own exports/imports." />
          </Section>
          <Section title="5. Data retention & deletion">
            <Bullet text="You can reset app data in Settings > Maintenance." />
            <Bullet text="Uninstalling the app removes local data." />
          </Section>
          <Section title="6. Children">
            <Bullet text="This app is not directed to children under 13." />
          </Section>
          <Section title="7. Contact">
            <Bullet text="For questions, contact: alphaform.app@outlook.com" />
          </Section>
        </ScrollView>
      </GlassCard>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="defaultSemiBold" style={styles.sectionTitle}>
        {title}
      </ThemedText>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Bullet({ text }: { text: string }) {
  return (
    <View style={styles.bulletRow}>
      <ThemedText style={styles.bulletDot}>{'\u2022'}</ThemedText>
      <ThemedText style={styles.body}>{text}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: theme.spacing.md },
  content: { gap: theme.spacing.md },
  section: { gap: theme.spacing.xs },
  sectionTitle: { color: theme.colors.text },
  sectionBody: { gap: theme.spacing.xs },
  bulletRow: { flexDirection: 'row', gap: theme.spacing.xs, alignItems: 'flex-start' },
  bulletDot: { color: theme.colors.text, fontSize: 14, lineHeight: 18 },
  body: { color: theme.colors.mutedText, lineHeight: 18 },
  muted: { color: theme.colors.mutedText, marginTop: theme.spacing.xs },
});

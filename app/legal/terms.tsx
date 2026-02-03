import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';

import { ThemedText } from '@/components/themed-text';
import { GlassCard } from '@/ui/GlassCard';
import { Screen } from '@/ui/Screen';
import { StaticTabBar } from '@/ui/StaticTabBar';
import { theme } from '@/ui/theme';

export default function TermsOfServiceScreen() {
  const router = useRouter();
  return (
    <Screen
      scroll
      onUserPress={() => router.push('/profile')}
      showMenu={false}
      floatingFooter={<StaticTabBar />}
    >
      <GlassCard style={styles.card}>
        <ThemedText type="title">Terms of Service</ThemedText>
        <ThemedText style={styles.muted}>Last updated: January 28, 2026</ThemedText>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
          <Section title="1. Acceptance">
            <Bullet text="By using ALPHAFORM you agree to these Terms and our Privacy Policy." />
          </Section>
          <Section title="2. Use of the app">
            <Bullet text="Personal fitness logging only; no medical advice is provided." />
            <Bullet text="You are responsible for the accuracy of data you enter." />
          </Section>
          <Section title="3. Health disclaimer">
            <Bullet text="Consult a healthcare professional before starting any exercise program." />
            <Bullet text="We do not guarantee outcomes or specific performance results." />
          </Section>
          <Section title="4. Data">
            <Bullet text="Data is stored locally on your device. Exports you share are your responsibility." />
            <Bullet text="We do not host, sell, or monetize your data." />
          </Section>
          <Section title="5. Backups">
            <Bullet text="Use the in-app export/import to keep your own backups." />
          </Section>
          <Section title="6. Availability">
            <Bullet text="Features may change; the app is provided “as-is” without warranties." />
          </Section>
          <Section title="7. Liability">
            <Bullet text="To the maximum extent permitted by law, we are not liable for injuries, losses, or data issues arising from use of the app." />
          </Section>
          <Section title="8. Termination">
            <Bullet text="You may stop using the app at any time; deleting the app removes local data." />
          </Section>
          <Section title="9. Changes">
            <Bullet text="We may update these Terms; continued use means acceptance of changes." />
          </Section>
          <Section title="10. Contact">
            <Bullet text="Questions: alphaform.app@outlook.com" />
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

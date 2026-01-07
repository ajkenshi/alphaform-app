import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';
import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';

export default function ModalScreen() {
  return (
    <Screen currentUserName={null} scroll={false}>
      <View style={styles.container}>
        <GlassCard variant="elevated">
          <ThemedText type="title">This is a modal</ThemedText>
          <Link href="/" dismissTo style={styles.link}>
            <ThemedText type="link">Go to home screen</ThemedText>
          </Link>
        </GlassCard>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: theme.spacing.xl,
  },
  link: {
    marginTop: theme.spacing.lg,
    paddingVertical: theme.spacing.lg,
  },
});

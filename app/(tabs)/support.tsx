import { Share, StyleSheet, TextInput, View } from 'react-native';
import { useState } from 'react';
import { Linking } from 'react-native';

import { Screen } from '@/ui/Screen';
import { GlassCard } from '@/ui/GlassCard';
import { PrimaryButton } from '@/ui/PrimaryButton';
import { Pill } from '@/ui/Pill';
import { InfoModal } from '@/ui/InfoModal';
import { ConfirmModal } from '@/ui/ConfirmModal';
import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';
import { useCurrentUser } from '@/state/useAppStore';

const SUPPORT_EMAIL = 'support@alphaform.app';

export default function SupportScreen() {
  const user = useCurrentUser();
  const [subject, setSubject] = useState('Feedback');
  const [message, setMessage] = useState('');
  const [info, setInfo] = useState<{ title: string; message: string } | null>(null);
  const [confirmShare, setConfirmShare] = useState(false);

  const handleShare = async () => {
    setConfirmShare(false);
    const payload = [
      `AlphaForm feedback`,
      `From: ${user?.name || 'Guest'}`,
      `Subject: ${subject}`,
      ``,
      message.trim() || '(no message)',
    ].join('\n');
    try {
      await Share.share({ message: payload });
    } catch (err) {
      setInfo({
        title: 'Share failed',
        message: 'We could not open the share sheet. Please try again.',
      });
    }
  };

  const handleEmail = async () => {
    const mailto = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      message || '',
    )}`;
    try {
      await Linking.openURL(mailto);
    } catch (err) {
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
          Reach the AlphaForm team or send quick feedback from the app.
        </ThemedText>
      </View>

      <GlassCard variant="elevated">
        <View style={styles.cardHeader}>
          <View>
            <ThemedText type="subtitle">Start here</ThemedText>
            <ThemedText style={styles.mutedText}>We reply within 24–48 hours.</ThemedText>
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
          <PrimaryButton title="Email support" onPress={handleEmail} />
          <PrimaryButton title="Share feedback" onPress={() => setConfirmShare(true)} />
        </View>
        <ThemedText style={styles.smallNote}>Support email: {SUPPORT_EMAIL}</ThemedText>
      </GlassCard>

      <GlassCard>
        <View style={styles.cardHeader}>
          <View>
            <ThemedText type="subtitle">Quick feedback</ThemedText>
            <ThemedText style={styles.mutedText}>Share details to help us improve.</ThemedText>
          </View>
          <Pill variant="neutral">
            <ThemedText style={styles.pillText}>Form</ThemedText>
          </Pill>
        </View>
        <View style={styles.form}>
          <View>
            <ThemedText style={styles.inputLabel}>Subject</ThemedText>
            <TextInput
              value={subject}
              onChangeText={setSubject}
              placeholder="Feedback topic"
              placeholderTextColor={theme.colors.textSecondary}
              style={styles.input}
            />
          </View>
          <View>
            <ThemedText style={styles.inputLabel}>Message</ThemedText>
            <TextInput
              value={message}
              onChangeText={setMessage}
              placeholder="Describe what you want to share."
              placeholderTextColor={theme.colors.textSecondary}
              style={[styles.input, styles.textarea]}
              multiline
            />
          </View>
          <PrimaryButton title="Share via system" onPress={() => setConfirmShare(true)} />
        </View>
      </GlassCard>

      <InfoModal
        visible={Boolean(info)}
        title={info?.title ?? ''}
        message={info?.message ?? ''}
        onClose={() => setInfo(null)}
      />
      <ConfirmModal
        visible={confirmShare}
        title="Share feedback?"
        message="We will open the system share sheet so you can send your feedback."
        confirmText="Share"
        cancelText="Cancel"
        onConfirm={handleShare}
        onCancel={() => setConfirmShare(false)}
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
  form: {
    gap: theme.spacing.md,
    marginTop: theme.spacing.sm,
  },
  inputLabel: {
    color: theme.colors.mutedText,
    fontSize: 12,
    marginBottom: theme.spacing.xs,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.md,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    color: theme.colors.text,
    backgroundColor: 'rgba(8, 12, 28, 0.85)',
    fontFamily: 'Outfit-Regular',
  },
  textarea: {
    minHeight: 120,
    textAlignVertical: 'top',
  },
});

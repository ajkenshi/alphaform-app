import { ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GradientBackground } from '@/ui/GradientBackground';
import { TopHeader } from '@/ui/TopHeader';
import { theme } from '@/ui/theme';
import { SideMenu } from '@/ui/SideMenu';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  currentUserName?: string | null;
  onUserPress?: () => void;
  onNewPress?: () => void;
};

const FLOATING_TAB_HEIGHT = 72;

export function Screen({
  children,
  scroll = true,
  currentUserName,
  onUserPress,
  onNewPress,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);
  const paddingBottom = insets.bottom + theme.spacing.xl + FLOATING_TAB_HEIGHT;
  const paddingTop = Math.max(insets.top, theme.spacing.lg);

  const content = (
    <View style={[styles.content, { paddingTop, paddingBottom }]}>
      <TopHeader
        currentUserName={currentUserName}
        onUserPress={onUserPress}
        onNewPress={onNewPress}
        onMenuPress={() => setMenuOpen(true)}
      />
      {children}
    </View>
  );

  return (
    <GradientBackground showHighlight={false}>
      <View style={styles.root}>
        {scroll ? (
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {content}
          </ScrollView>
        ) : (
          <View style={[styles.scrollContent, styles.noScroll]}>{content}</View>
        )}
        <SideMenu visible={menuOpen} onClose={() => setMenuOpen(false)} />
      </View>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  noScroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: theme.spacing.lg,
    gap: theme.spacing.md,
  },
});

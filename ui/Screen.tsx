import { ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsFocused } from '@react-navigation/native';

import { GradientBackground } from '@/ui/GradientBackground';
import { TopHeader } from '@/ui/TopHeader';
import { theme } from '@/ui/theme';
import { SideMenu } from '@/ui/SideMenu';
import { useAppStore } from '@/state/useAppStore';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  currentUserName?: string | null;
  onUserPress?: () => void;
  onNewPress?: () => void;
  floatingFooter?: ReactNode;
  showHeader?: boolean;
  showMenu?: boolean;
};

const FLOATING_TAB_HEIGHT = 72;

export function Screen({
  children,
  scroll = true,
  currentUserName,
  onUserPress,
  onNewPress,
  floatingFooter,
  showHeader = true,
  showMenu = true,
}: ScreenProps) {
  const insets = useSafeAreaInsets();
  const hasUser = useAppStore(
    (state) => Boolean(state.data.currentUserId || Object.keys(state.data.users || {}).length),
  );
  const [menuOpen, setMenuOpen] = useState(false);
  const isFocused = useIsFocused();
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslate = useRef(new Animated.Value(6)).current;
  const paddingBottom = insets.bottom + theme.spacing.xl + FLOATING_TAB_HEIGHT;
  const paddingTop = insets.top + theme.spacing.md;
  const allowMenu = showMenu && hasUser;

  useEffect(() => {
    if (isFocused) {
      contentOpacity.setValue(0);
      contentTranslate.setValue(6);
      Animated.parallel([
        Animated.timing(contentOpacity, {
          toValue: 1,
          duration: 140,
          useNativeDriver: true,
        }),
        Animated.timing(contentTranslate, {
          toValue: 0,
          duration: 140,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [contentOpacity, contentTranslate, isFocused]);

  const content = (
    <Animated.View
      style={[
        styles.content,
        { paddingTop, paddingBottom },
        { opacity: contentOpacity, transform: [{ translateY: contentTranslate }] },
      ]}
    >
      {showHeader ? (
        <TopHeader
          currentUserName={currentUserName}
          onUserPress={onUserPress}
          onNewPress={onNewPress}
          onMenuPress={allowMenu ? () => setMenuOpen(true) : undefined}
        />
      ) : null}
      {children}
    </Animated.View>
  );

  return (
    <GradientBackground showHighlight>
      <View style={styles.root}>
        {scroll ? (
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {content}
          </ScrollView>
        ) : (
          <View style={[styles.scrollContent, styles.noScroll]}>{content}</View>
        )}
        {floatingFooter}
        {allowMenu ? <SideMenu visible={menuOpen} onClose={() => setMenuOpen(false)} /> : null}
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
  highContrast: {
    backgroundColor: '#05060d',
  },
});

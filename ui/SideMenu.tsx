import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  Pressable,
  PanResponder,
  StyleSheet,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter, type Href } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';
import { InfoModal } from '@/ui/InfoModal';

type SideMenuProps = {
  visible: boolean;
  onClose: () => void;
};

type MenuRoute =
  | '/(tabs)/profile'
  | '/xp'
  | '/(tabs)/support'
  | '/(tabs)/settings'
  | '/(tabs)/about'
  | '/resources'
  | '/resources/plans';

type MenuItem = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  route?: MenuRoute;
  onPress?: () => void;
};

const NAV_ITEMS: MenuItem[] = [
  { label: 'Profile', icon: 'person-outline', route: '/(tabs)/profile' },
];

const XP_ITEMS: MenuItem[] = [
  { label: 'How does AlphaForm work?', icon: 'help-circle-outline', route: '/xp' },
];

const RESOURCE_ITEMS: MenuItem[] = [
  { label: 'Exercise Library', icon: 'book-outline', route: '/resources' },
  { label: 'Guided plans (Premium)', icon: 'sparkles-outline', route: '/resources/plans' },
];

const MORE_ITEMS: MenuItem[] = [
  { label: 'Settings', icon: 'settings-outline', route: '/(tabs)/settings' },
  { label: 'Support & feedback', icon: 'chatbubbles-outline', route: '/(tabs)/support' },
  { label: 'About', icon: 'information-circle-outline', route: '/(tabs)/about' },
];

export function SideMenu({ visible, onClose }: SideMenuProps) {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;
  const panelWidth = Math.min(320, Dimensions.get('window').width * 0.86);
  const isDragging = useRef(false);
  const [info, setInfo] = useState<{ title: string; message: string } | null>(null);

  const handleNavigate = (item: MenuItem) => {
    if (item.route) {
      onClose();
      router.push(item.route as Href);
      return;
    }
    setInfo({
      title: 'Coming soon',
      message: `${item.label} will be available soon in AlphaForm.`,
    });
  };

  const isActive = useMemo(() => {
    const current = pathname || '';
    return (route?: string) => (route ? current === route : false);
  }, [pathname]);

  useEffect(() => {
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [progress, visible]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-panelWidth, 0],
  });
  const overlayOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => {
        if (gesture.dx < -8 && Math.abs(gesture.dy) < 12) {
          isDragging.current = true;
          return true;
        }
        return false;
      },
      onPanResponderMove: (_, gesture) => {
        const distance = Math.min(0, gesture.dx);
        const next = Math.max(0, 1 + distance / panelWidth);
        progress.setValue(next);
      },
      onPanResponderRelease: (_, gesture) => {
        const shouldClose = gesture.dx < -panelWidth * 0.35;
        isDragging.current = false;
        if (shouldClose) {
          onClose();
          return;
        }
        Animated.timing(progress, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;

  return (
    <Modal transparent visible={visible} animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Animated.View style={[styles.backdrop, { opacity: overlayOpacity }]} />
        <Animated.View
          style={[
            styles.panel,
            { paddingTop: insets.top + theme.spacing.lg, width: panelWidth },
            { transform: [{ translateX }] },
          ]}
          {...panResponder.panHandlers}
          onStartShouldSetResponder={() => true}
        >
          <LinearGradient
            colors={['#141B3B', '#0E1433', '#0B1026']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.panelGlow} pointerEvents="none" />
          <View style={styles.header}>
            <ThemedText type="subtitle" style={styles.brandText}>Alphaform</ThemedText>
            <Pressable style={styles.closeButton} onPress={onClose}>
              <Ionicons name="close" size={18} color={theme.colors.text} />
            </Pressable>
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionLabel}>NAVIGATION</ThemedText>
            {NAV_ITEMS.map((item) => (
              <Pressable
                key={item.label}
                style={[styles.item, isActive(item.route) ? styles.itemActive : null]}
                onPress={() => handleNavigate(item)}>
                <Ionicons name={item.icon} size={16} color={theme.colors.text} />
                <ThemedText style={styles.itemText}>{item.label}</ThemedText>
              </Pressable>
            ))}
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionLabel}>ALPHAFORM</ThemedText>
            {XP_ITEMS.map((item) => (
              <Pressable
                key={item.label}
                style={styles.item}
                onPress={() => handleNavigate(item)}>
                <Ionicons name={item.icon} size={16} color={theme.colors.text} />
                <ThemedText style={styles.itemText}>{item.label}</ThemedText>
              </Pressable>
            ))}
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionLabel}>RESOURCES</ThemedText>
            {RESOURCE_ITEMS.map((item) => (
              <Pressable
                key={item.label}
                style={[styles.item, isActive(item.route) ? styles.itemActive : null]}
                onPress={() => handleNavigate(item)}>
                <Ionicons name={item.icon} size={16} color={theme.colors.text} />
                <ThemedText style={styles.itemText}>{item.label}</ThemedText>
              </Pressable>
            ))}
          </View>

          <View style={styles.section}>
            <ThemedText style={styles.sectionLabel}>MORE</ThemedText>
            {MORE_ITEMS.map((item) => (
              <Pressable
                key={item.label}
                style={styles.item}
                onPress={() => handleNavigate(item)}>
                <Ionicons name={item.icon} size={16} color={theme.colors.text} />
                <ThemedText style={styles.itemText}>{item.label}</ThemedText>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      </Pressable>
      <InfoModal
        visible={Boolean(info)}
        title={info?.title ?? ''}
        message={info?.message ?? ''}
        onClose={() => {
          setInfo(null);
          onClose();
        }}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  panel: {
    backgroundColor: '#0B1026',
    paddingHorizontal: theme.spacing.lg,
    paddingBottom: theme.spacing.xl,
    borderRightWidth: 1,
    borderColor: 'rgba(48, 64, 132, 0.9)',
    borderTopRightRadius: 26,
    borderBottomRightRadius: 26,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 24,
    shadowOffset: { width: 6, height: 0 },
    elevation: 12,
  },
  panelGlow: {
    position: 'absolute',
    right: -80,
    top: -60,
    width: 220,
    height: 220,
    borderRadius: 120,
    backgroundColor: 'rgba(75, 140, 255, 0.18)',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
  },
  brandText: {
    textTransform: 'uppercase',
    letterSpacing: 2,
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10, 16, 36, 0.6)',
  },
  section: {
    marginTop: theme.spacing.lg,
  },
  sectionLabel: {
    color: theme.colors.mutedText,
    fontSize: 11,
    letterSpacing: 1.2,
    marginBottom: theme.spacing.sm,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingVertical: theme.spacing.md,
    paddingHorizontal: theme.spacing.md,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(90, 118, 255, 0.2)',
    backgroundColor: 'rgba(8, 12, 28, 0.96)',
    marginBottom: theme.spacing.sm,
  },
  itemActive: {
    borderColor: 'rgba(255, 255, 255, 0.85)',
    backgroundColor: 'rgba(18, 26, 48, 0.95)',
  },
  itemText: {
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
    color: theme.colors.text,
  },
});

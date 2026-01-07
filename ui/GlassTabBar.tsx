import { useEffect, useMemo, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';

type TabConfig = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const TAB_CONFIG: Record<string, TabConfig> = {
  dashboard: { label: 'Dashboard', icon: 'home-outline' },
  workouts: { label: 'Workouts', icon: 'barbell' },
  measurements: { label: 'Calendar', icon: 'calendar-outline' },
  progress: { label: 'Progress', icon: 'stats-chart-outline' },
  strength: { label: 'Strength', icon: 'fitness-outline' },
};

const ORDER = ['workouts', 'measurements', 'dashboard', 'progress', 'strength'] as const;
const CENTER_ROUTE = 'dashboard';

export function GlassTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, theme.spacing.md);
  const focusedRouteName = state.routes[state.index]?.name;
  const orderedRoutes = ORDER.map((name) => state.routes.find((route) => route.name === name)).filter(
    Boolean,
  ) as typeof state.routes;
  const leftRoutes = orderedRoutes.filter(
    (route) => route.name === 'workouts' || route.name === 'measurements',
  );
  const rightRoutes = orderedRoutes.filter(
    (route) => route.name === 'progress' || route.name === 'strength',
  );
  const centerRoute = orderedRoutes.find((route) => route.name === CENTER_ROUTE);

  return (
    <View pointerEvents="box-none" style={styles.root}>
      <View style={[styles.shell, { marginBottom: bottomInset }]}>
        <BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={styles.overlay} />
        <View style={styles.row}>
          {leftRoutes.map((route) => (
            <TabItem
              key={route.key}
              route={route}
              focused={route.name === focusedRouteName}
              onPress={() => navigateToRoute(route, focusedRouteName, navigation)}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            />
          ))}
          <View style={styles.centerSpacer} />
          {rightRoutes.map((route) => (
            <TabItem
              key={route.key}
              route={route}
              focused={route.name === focusedRouteName}
              onPress={() => navigateToRoute(route, focusedRouteName, navigation)}
              onLongPress={() => navigation.emit({ type: 'tabLongPress', target: route.key })}
            />
          ))}
        </View>
        <View pointerEvents="none" style={styles.notchMask} />
        <View pointerEvents="none" style={styles.notchBorder} />
      </View>
      {centerRoute ? (
        <CenterBubbleItem
          route={centerRoute}
          focused={centerRoute.name === focusedRouteName}
          onPress={() => navigateToRoute(centerRoute, focusedRouteName, navigation)}
        />
      ) : null}
    </View>
  );
}

type TabItemProps = {
  route: (typeof ORDER)[number] extends never ? never : (typeof ORDER)[number] extends string ? any : never;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
};

function TabItem({ route, focused, onPress, onLongPress }: TabItemProps) {
  const progress = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: focused ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [focused, progress]);

  const config = TAB_CONFIG[route.name];
  const label = config?.label ?? route.name;
  const icon = config?.icon ?? 'ellipse-outline';
  const iconColor = focused ? theme.colors.textOnAccent : theme.colors.mutedText;
  const labelColor = focused ? theme.colors.textOnAccent : theme.colors.mutedText;
  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.98, 1] });
  const opacity = progress.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });

  return (
    <Pressable onPress={onPress} onLongPress={onLongPress} style={styles.itemPressable}>
      <Animated.View style={[styles.item, { transform: [{ scale }], opacity }]}>
        {focused ? (
          <LinearGradient
            colors={[theme.colors.accentBlue, theme.colors.accentTeal]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.activeCapsule}
          />
        ) : null}
        <Ionicons name={icon} size={18} color={iconColor} />
        <ThemedText
          style={[styles.label, { color: labelColor }]}
          numberOfLines={1}
          ellipsizeMode="tail">
          {label}
        </ThemedText>
      </Animated.View>
    </Pressable>
  );
}

type CenterBubbleItemProps = {
  route: (typeof ORDER)[number] extends never ? never : (typeof ORDER)[number] extends string ? any : never;
  focused: boolean;
  onPress: () => void;
};

function CenterBubbleItem({ route, focused, onPress }: CenterBubbleItemProps) {
  const config = TAB_CONFIG[route.name];
  const label = config?.label ?? route.name;
  const icon = config?.icon ?? 'ellipse-outline';

  return (
    <Pressable onPress={onPress} style={styles.centerBubble}>
      <View style={[styles.centerCircleWrap, focused ? styles.centerCircleFocused : null]}>
        <LinearGradient
          colors={[theme.colors.accentBlue, theme.colors.accentTeal]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.centerCircle}
        />
        <Ionicons name={icon} size={22} color={theme.colors.textOnAccent} style={styles.centerIcon} />
        <ThemedText style={styles.centerText}>{label}</ThemedText>
      </View>
    </Pressable>
  );
}

function navigateToRoute(
  route: { key: string; name: string },
  focusedRouteName: string | undefined,
  navigation: BottomTabBarProps['navigation'],
) {
  const focused = route.name === focusedRouteName;
  const event = navigation.emit({
    type: 'tabPress',
    target: route.key,
    canPreventDefault: true,
  });
  if (!focused && !event.defaultPrevented) {
    navigation.navigate(route.name);
  }
}

const styles = StyleSheet.create({
  root: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: theme.spacing.lg,
  },
  shell: {
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.glass,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.glass,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.sm + 2,
    alignItems: 'center',
    zIndex: 2,
  },
  itemPressable: {
    flex: 1,
    alignItems: 'center',
  },
  item: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.xs,
    paddingVertical: theme.spacing.xs + 2,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: 999,
  },
  centerSpacer: {
    width: 72,
  },
  activeCapsule: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    opacity: 0.9,
  },
  notchMask: {
    position: 'absolute',
    top: 0,
    left: '50%',
    marginLeft: -49,
    width: 98,
    height: 28,
    borderRadius: 999,
    backgroundColor: theme.colors.background,
    zIndex: 3,
  },
  notchBorder: {
    position: 'absolute',
    top: 0,
    left: '50%',
    marginLeft: -49,
    width: 98,
    height: 28,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(90, 118, 255, 0.25)',
    zIndex: 3,
  },
  centerBubble: {
    position: 'absolute',
    left: '50%',
    top: -18,
    marginLeft: -36,
    zIndex: 2,
  },
  centerCircleWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4b8cff',
    shadowOpacity: 0.4,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  centerCircleFocused: {
    shadowOpacity: 0.55,
    shadowRadius: 20,
  },
  centerCircle: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: 'rgba(124, 255, 196, 0.4)',
  },
  centerIcon: {
    zIndex: 1,
  },
  centerText: {
    marginTop: 4,
    fontSize: 10,
    fontFamily: 'Outfit-Medium',
    color: theme.colors.textOnAccent,
  },
  label: {
    fontSize: 10,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
  centerLabel: {
    fontSize: 11,
    marginTop: theme.spacing.xs,
  },
});

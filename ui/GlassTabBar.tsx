import { Ionicons } from '@expo/vector-icons';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';

type TabConfig = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
};

export const TAB_CONFIG: Record<string, TabConfig> = {
  dashboard: { label: 'Dashboard', icon: 'home-outline' },
  workouts: { label: 'Workouts', icon: 'barbell' },
  measurements: { label: 'Calendar', icon: 'calendar-outline' },
  progress: { label: 'Progress', icon: 'stats-chart-outline' },
  strength: { label: 'Strength', icon: 'fitness-outline' },
};

export const ORDER = ['workouts', 'measurements', 'dashboard', 'progress', 'strength'] as const;
export const CENTER_ROUTE = 'dashboard';

export function GlassTabBar({ state, descriptors: _descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, theme.spacing.md);
  const bubbleSize = 74;
  const radius = bubbleSize / 2;
  const seat = 41;
  const bubbleBottom = radius - seat;
  const cutoutSize = bubbleSize + 12;
  const notchVisibleHeight = 75;
  const cutoutOffset = cutoutSize - notchVisibleHeight;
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
      <View style={[styles.barWrap, { marginBottom: bottomInset }]}>
        <View style={styles.shell}>
          <BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill} />
          <LinearGradient
            colors={['rgba(16, 22, 50, 0.9)', 'rgba(9, 12, 28, 0.92)']}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.8, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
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
            <View style={[styles.centerSpacer, { width: bubbleSize + 12 }]} />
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
          <View
            pointerEvents="none"
            style={[
              styles.notchClip,
              {
                width: cutoutSize,
                height: notchVisibleHeight,
                top: -3,
                transform: [{ translateX: -cutoutSize / 2 }],
              },
            ]}
          >
            <View
              style={[
                styles.cutoutCircle,
                {
                  width: cutoutSize,
                  height: cutoutSize,
                  top: -cutoutOffset,
                  borderRadius: cutoutSize / 2,
                },
              ]}
            >
              <View style={[styles.cutoutFill, { borderRadius: cutoutSize / 2 }]} />
              <View style={[styles.cutoutStroke, { borderRadius: cutoutSize / 2 }]} />
            </View>
          </View>
        </View>
        {centerRoute ? (
          <CenterBubbleItem
            route={centerRoute}
            focused={centerRoute.name === focusedRouteName}
            onPress={() => navigateToRoute(centerRoute, focusedRouteName, navigation)}
            style={[
              styles.centerBubble,
              {
                width: bubbleSize,
                height: bubbleSize,
                marginLeft: -radius,
                bottom: bubbleBottom,
              },
            ]}
          />
        ) : null}
      </View>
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
  style?: object;
};

function CenterBubbleItem({ route, focused, onPress, style }: CenterBubbleItemProps) {
  const config = TAB_CONFIG[route.name];
  const label = config?.label ?? route.name;
  const icon = config?.icon ?? 'ellipse-outline';

  return (
    <Pressable onPress={onPress} style={[styles.centerBubble, style]}>
      <View style={styles.centerCircleWrap}>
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
  barWrap: {
    position: 'relative',
  },
  shell: {
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.glass,
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(9, 12, 28, 0.18)',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.xs,
    paddingVertical: theme.spacing.xs - 1,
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
    paddingVertical: theme.spacing.xs - 2,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: 999,
  },
  centerSpacer: {
    width: 72,
  },
  activeCapsule: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    opacity: 0.92,
  },
  notchClip: {
    position: 'absolute',
    left: '50%',
    overflow: 'hidden',
    backgroundColor: 'transparent',
    borderRadius: 999,
    zIndex: 20,
  },
  cutoutCircle: {
    position: 'absolute',
    left: 0,
  },
  cutoutFill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.background,
  },
  cutoutStroke: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1,
    borderColor: theme.colors.border,
    opacity: 0.6,
  },
  centerBubble: {
    position: 'absolute',
    left: '50%',
    zIndex: 10,
  },
  centerCircleWrap: {
    flex: 1,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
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

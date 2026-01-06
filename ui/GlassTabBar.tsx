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
  settings: { label: 'Settings', icon: 'settings-outline' },
};

export function GlassTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, theme.spacing.md);

  return (
    <View pointerEvents="box-none" style={styles.root}>
      <View style={[styles.shell, { marginBottom: bottomInset }]}>
        <BlurView intensity={24} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={styles.overlay} />
        <View style={styles.row}>
          {state.routes.map((route, index) => {
            const focused = state.index === index;
            const config = TAB_CONFIG[route.name];
            const label = config?.label ?? route.name;
            const icon = config?.icon ?? 'ellipse-outline';
            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };
            const onLongPress = () => {
              navigation.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <TabItem
                key={route.key}
                focused={focused}
                label={label}
                icon={icon}
                onPress={onPress}
                onLongPress={onLongPress}
              />
            );
          })}
        </View>
      </View>
    </View>
  );
}

type TabItemProps = {
  focused: boolean;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  onLongPress: () => void;
};

function TabItem({ focused, label, icon, onPress, onLongPress }: TabItemProps) {
  const progress = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(progress, {
      toValue: focused ? 1 : 0,
      duration: 180,
      useNativeDriver: true,
    }).start();
  }, [focused, progress]);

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
    paddingVertical: theme.spacing.sm,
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
  activeCapsule: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    opacity: 0.9,
  },
  label: {
    fontSize: 10,
    textAlign: 'center',
    letterSpacing: 0.2,
  },
});

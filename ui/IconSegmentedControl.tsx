import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';

type SegmentOption = {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
};

type IconSegmentedControlProps = {
  value: string;
  options: SegmentOption[];
  onChange: (value: string) => void;
};

export function IconSegmentedControl({ value, options, onChange }: IconSegmentedControlProps) {
  const activeIndex = useMemo(() => options.findIndex((opt) => opt.value === value), [options, value]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      <View style={styles.container}>
        {options.map((option, index) => {
          const active = option.value === value;
          return (
            <Pressable
              key={option.value}
              style={[styles.segment, active ? styles.segmentActive : null]}
              onPress={() => onChange(option.value)}
              accessibilityRole="button"
              accessibilityLabel={option.label}
            >
              <Ionicons
                name={option.icon}
                size={16}
                color={active ? theme.colors.textOnAccent : theme.colors.text}
              />
              <ThemedText style={active ? styles.labelActive : styles.label}>{option.label}</ThemedText>
            </Pressable>
          );
        })}
        <View
          style={[
            styles.backdrop,
            {
              width: `${100 / options.length}%`,
              left: `${(100 / options.length) * (activeIndex < 0 ? 0 : activeIndex)}%`,
            },
          ]}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingVertical: theme.spacing.xs,
  },
  container: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    backgroundColor: 'rgba(10, 14, 36, 0.5)',
    overflow: 'hidden',
  },
  segment: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.xs,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    position: 'relative',
    zIndex: 2,
  },
  segmentActive: {},
  label: {
    color: theme.colors.text,
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
  },
  labelActive: {
    color: theme.colors.textOnAccent,
    fontSize: 13,
    fontFamily: 'Outfit-Medium',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    borderRadius: 999,
    backgroundColor: theme.colors.accentBlue,
    opacity: 0.2,
    zIndex: 1,
  },
});

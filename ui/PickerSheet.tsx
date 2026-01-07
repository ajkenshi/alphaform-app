import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';

type PickerItem = {
  label: string;
  value: string;
};

type PickerSheetProps = {
  visible: boolean;
  title: string;
  items: PickerItem[];
  selectedValue?: string;
  onSelect: (value: string) => void;
  onClose: () => void;
  searchable?: boolean;
  placeholder?: string;
};

export function PickerSheet({
  visible,
  title,
  items,
  selectedValue,
  onSelect,
  onClose,
  searchable = false,
  placeholder = 'Search...',
}: PickerSheetProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return items;
    const needle = query.trim().toLowerCase();
    return items.filter((item) => item.label.toLowerCase().includes(needle));
  }, [items, query, searchable]);

  const handleSelect = (value: string) => {
    onSelect(value);
    setQuery('');
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={() => undefined}>
          <View style={styles.headerRow}>
            <ThemedText type="subtitle">{title}</ThemedText>
            <Pressable style={styles.closeButton} onPress={onClose}>
              <ThemedText style={styles.closeText}>Close</ThemedText>
            </Pressable>
          </View>
          {searchable ? (
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder={placeholder}
              placeholderTextColor={theme.colors.mutedText}
              autoCapitalize="none"
            />
          ) : null}
          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            {filtered.length === 0 ? (
              <ThemedText style={styles.emptyText}>No results.</ThemedText>
            ) : (
              filtered.map((item) => {
                const selected = item.value === selectedValue;
                return (
                  <Pressable
                    key={item.value}
                    style={[styles.optionRow, selected ? styles.optionRowActive : null]}
                    onPress={() => handleSelect(item.value)}
                  >
                    <ThemedText style={selected ? styles.optionTextActive : styles.optionText}>
                      {item.label}
                    </ThemedText>
                  </Pressable>
                );
              })
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 6, 18, 0.65)',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  sheet: {
    backgroundColor: theme.colors.glass,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: theme.spacing.lg,
    maxHeight: '70%',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.sm,
  },
  closeButton: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs + 1,
  },
  closeText: {
    color: theme.colors.mutedText,
    fontSize: 12,
    fontFamily: 'Outfit-Medium',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: theme.radii.sm,
    padding: theme.spacing.sm + 2,
    backgroundColor: 'rgba(10, 14, 35, 0.7)',
    color: theme.colors.text,
    marginBottom: theme.spacing.sm,
  },
  list: {
    flexGrow: 0,
  },
  listContent: {
    gap: theme.spacing.xs,
  },
  optionRow: {
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: 'rgba(8, 12, 30, 0.6)',
  },
  optionRowActive: {
    borderColor: 'rgba(124, 255, 196, 0.45)',
    backgroundColor: 'rgba(15, 22, 50, 0.8)',
  },
  optionText: {
    color: theme.colors.text,
  },
  optionTextActive: {
    color: theme.colors.accentTeal,
    fontFamily: 'Outfit-Medium',
  },
  emptyText: {
    color: theme.colors.mutedText,
    textAlign: 'center',
    paddingVertical: theme.spacing.sm,
  },
});

import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Redirect, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { useEffect } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { useFonts } from 'expo-font';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { useAppStore } from '@/state/useAppStore';
import { ThemedText } from '@/components/themed-text';
import { theme } from '@/ui/theme';

export const unstable_settings = {
  anchor: '(tabs)',
};

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const hydrate = useAppStore((state) => state.hydrate);
  const hydrated = useAppStore((state) => state.hydrated);
  const loading = useAppStore((state) => state.loading);
  const error = useAppStore((state) => state.error);
  const userCount = useAppStore((state) => Object.keys(state.data.users || {}).length);
  const [fontsLoaded] = useFonts({
    'Outfit-Regular': require('../assets/fonts/Outfit,Rasa/Outfit/static/Outfit-Regular.ttf'),
    'Outfit-Medium': require('../assets/fonts/Outfit,Rasa/Outfit/static/Outfit-Medium.ttf'),
    'Outfit-SemiBold': require('../assets/fonts/Outfit,Rasa/Outfit/static/Outfit-SemiBold.ttf'),
    'Outfit-Bold': require('../assets/fonts/Outfit,Rasa/Outfit/static/Outfit-Bold.ttf'),
  });

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const showLoading = loading || !hydrated || !fontsLoaded;
  const showOnboarding = hydrated && userCount === 0;

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      {showLoading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" />
          <ThemedText type="subtitle">Loading...</ThemedText>
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <ThemedText type="subtitle">Something went wrong.</ThemedText>
          <ThemedText>{error}</ThemedText>
          <Pressable style={styles.retryButton} onPress={() => void hydrate()}>
            <ThemedText style={styles.retryText}>Retry</ThemedText>
          </Pressable>
        </View>
      ) : (
        <>
          {showOnboarding ? <Redirect href="/onboarding" /> : null}
          <Stack>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="onboarding" options={{ headerShown: false }} />
            <Stack.Screen name="profile" options={{ headerShown: false, title: 'Profile' }} />
            <Stack.Screen name="settings/backup" options={{ title: 'Backup' }} />
            <Stack.Screen name="settings/notifications" options={{ title: 'Notifications' }} />
            <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
          </Stack>
          <StatusBar style="auto" />
        </>
      )}
    </ThemeProvider>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.md,
    padding: theme.spacing.xxl,
  },
  retryButton: {
    marginTop: theme.spacing.sm,
    paddingHorizontal: theme.spacing.lg,
    paddingVertical: theme.spacing.sm + 2,
    borderRadius: theme.radii.sm,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  retryText: {
    color: theme.colors.accentBlue,
  },
});

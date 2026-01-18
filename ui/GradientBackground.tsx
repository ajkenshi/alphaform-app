import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { theme } from '@/ui/theme';

type GradientBackgroundProps = {
  children?: ReactNode;
  showHighlight?: boolean;
  highContrast?: boolean;
};

export function GradientBackground({
  children,
  showHighlight = false,
  highContrast = false,
}: GradientBackgroundProps) {
  const colors = highContrast
    ? ['#05060d', '#05060d', '#05060d']
    : [theme.colors.background, theme.colors.surface, '#0B1026'];
  return (
    <View style={styles.container}>
      <View style={styles.base} />
      <LinearGradient
        colors={colors}
        locations={[0, 0.55, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {showHighlight && !highContrast ? (
        <>
          <LinearGradient
            colors={['rgba(75, 140, 255, 0.32)', 'rgba(75, 140, 255, 0)']}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.headerGlow}
          />
          <View style={[styles.blob, styles.blobBlue]} />
          <View style={[styles.blob, styles.blobTeal]} />
          <View style={[styles.blob, styles.blobViolet]} />
          <LinearGradient
            colors={['rgba(8, 11, 26, 0.6)', 'rgba(8, 11, 26, 0)', 'rgba(8, 11, 26, 0.65)']}
            locations={[0, 0.5, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={styles.edgeVignetteX}
          />
          <LinearGradient
            colors={['rgba(8, 11, 26, 0.45)', 'rgba(8, 11, 26, 0)', 'rgba(8, 11, 26, 0.6)']}
            locations={[0, 0.55, 1]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={styles.edgeVignetteY}
          />
        </>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  base: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: theme.colors.background,
  },
  headerGlow: {
    position: 'absolute',
    top: -40,
    left: 0,
    right: 0,
    height: 260,
  },
  blob: {
    position: 'absolute',
    borderRadius: 999,
  },
  blobBlue: {
    width: 420,
    height: 420,
    top: -200,
    left: -160,
    backgroundColor: 'rgba(75, 140, 255, 0.2)',
  },
  blobTeal: {
    width: 360,
    height: 360,
    top: -140,
    right: -140,
    backgroundColor: 'rgba(124, 255, 196, 0.16)',
  },
  blobViolet: {
    width: 520,
    height: 520,
    bottom: -260,
    right: -120,
    backgroundColor: 'rgba(167, 139, 250, 0.12)',
  },
  edgeVignetteX: {
    ...StyleSheet.absoluteFillObject,
  },
  edgeVignetteY: {
    ...StyleSheet.absoluteFillObject,
  },
});

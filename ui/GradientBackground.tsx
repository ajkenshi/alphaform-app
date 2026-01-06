import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

import { theme } from '@/ui/theme';

type GradientBackgroundProps = {
  children?: ReactNode;
  showHighlight?: boolean;
};

export function GradientBackground({ children, showHighlight = false }: GradientBackgroundProps) {
  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#1f2c58', '#141b33', '#0a0f21', '#050815']}
        locations={[0, 0.32, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      {showHighlight ? <View style={styles.highlight} /> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  highlight: {
    position: 'absolute',
    top: -220,
    left: '50%',
    width: 520,
    height: 520,
    marginLeft: -260,
    borderRadius: 520,
    backgroundColor: '#1d2851',
    opacity: 0.35,
  },
});

import { StyleSheet, Text, type TextProps } from 'react-native';

import { useThemeColor } from '@/hooks/use-theme-color';
import { theme } from '@/ui/theme';

export type ThemedTextProps = TextProps & {
  lightColor?: string;
  darkColor?: string;
  type?: 'default' | 'title' | 'defaultSemiBold' | 'subtitle' | 'link';
};

export function ThemedText({
  style,
  lightColor,
  darkColor,
  type = 'default',
  ...rest
}: ThemedTextProps) {
  const color = useThemeColor({ light: lightColor, dark: darkColor }, 'text');

  return (
    <Text
      style={[
        { color },
        type === 'default' ? styles.default : undefined,
        type === 'title' ? styles.title : undefined,
        type === 'defaultSemiBold' ? styles.defaultSemiBold : undefined,
        type === 'subtitle' ? styles.subtitle : undefined,
        type === 'link' ? styles.link : undefined,
        style,
      ]}
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  default: {
    fontSize: theme.typography.body.fontSize,
    lineHeight: 22,
    fontFamily: theme.typography.body.fontFamily,
  },
  defaultSemiBold: {
    fontSize: theme.typography.body.fontSize,
    lineHeight: 22,
    fontWeight: '600',
    fontFamily: theme.typography.body.fontFamily,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 32,
    fontFamily: theme.typography.title.fontFamily,
  },
  subtitle: {
    fontSize: theme.typography.subtitle.fontSize,
    fontWeight: theme.typography.subtitle.fontWeight as '600',
    fontFamily: theme.typography.subtitle.fontFamily,
  },
  link: {
    lineHeight: 22,
    fontSize: theme.typography.body.fontSize,
    color: theme.colors.accentBlue,
    fontFamily: theme.typography.body.fontFamily,
  },
});

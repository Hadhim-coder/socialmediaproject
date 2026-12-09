import React from 'react';
import { Text, TextProps } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { VybeTheme } from '../../theme/tokens';

type TextVariant = keyof VybeTheme['typography'];
type TextColor = 'primary' | 'secondary' | 'muted' | 'brand' | 'accent' | 'danger' | 'success' | 'white';

interface VybeTextProps extends TextProps {
  variant?: TextVariant;
  color?: TextColor;
}

export function VybeText({
  variant = 'body',
  color = 'primary',
  style,
  children,
  ...rest
}: VybeTextProps) {
  const { theme } = useTheme();
  const typo = theme.typography[variant];

  const colorMap: Record<TextColor, string> = {
    primary: theme.colors.textPrimary,
    secondary: theme.colors.textSecondary,
    muted: theme.colors.textMuted,
    brand: theme.colors.primary,
    accent: theme.colors.accent,
    danger: theme.colors.danger,
    success: theme.colors.success,
    white: '#FFFFFF',
  };

  return (
    <Text
      style={[
        {
          fontSize: typo.fontSize,
          lineHeight: typo.lineHeight,
          fontWeight: typo.fontWeight,
          letterSpacing: typo.letterSpacing,
          color: colorMap[color],
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}

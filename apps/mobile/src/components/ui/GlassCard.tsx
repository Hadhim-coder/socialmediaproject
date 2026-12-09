import { BlurView } from 'expo-blur';
import React from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  padded?: boolean;
}

export function GlassCard({
  children,
  style,
  intensity = 28,
  padded = true,
}: GlassCardProps) {
  const { theme, mode } = useTheme();

  const containerStyle = [
    styles.base,
    {
      backgroundColor: theme.colors.glass,
      borderColor: theme.colors.glassBorder,
      borderRadius: theme.radii.lg,
      padding: padded ? theme.spacing.lg : 0,
    },
    style,
  ];

  if (Platform.OS === 'ios') {
    return (
      <BlurView
        intensity={intensity}
        tint={mode === 'dark' ? 'dark' : 'light'}
        style={[styles.blurWrapper, containerStyle]}
      >
        {children}
      </BlurView>
    );
  }

  return <View style={containerStyle}>{children}</View>;
}

const styles = StyleSheet.create({
  blurWrapper: {
    overflow: 'hidden',
  },
  base: {
    borderWidth: 1,
  },
});

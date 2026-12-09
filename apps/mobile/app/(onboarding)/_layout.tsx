import { Stack } from 'expo-router';
import React from 'react';
import { useTheme } from '../../src/theme/ThemeContext';

export default function OnboardingLayout() {
  const { theme } = useTheme();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.colors.canvas },
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="dob" />
      <Stack.Screen name="identity" />
      <Stack.Screen name="media" />
      <Stack.Screen name="interests" />
      <Stack.Screen name="privacy" />
    </Stack>
  );
}

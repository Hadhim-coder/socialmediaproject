import React from 'react';
import { Pressable, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { VybeText } from './VybeText';

interface VybeChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

export function VybeChip({ label, selected = false, onPress, style }: VybeChipProps) {
  const { theme } = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          borderRadius: theme.radii.pill,
          backgroundColor: selected ? theme.colors.primarySoft : theme.colors.surfaceElevated,
          borderColor: selected ? theme.colors.primary : theme.colors.borderSubtle,
          opacity: pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      <VybeText
        variant="caption"
        style={{
          color: selected ? theme.colors.primary : theme.colors.textSecondary,
          fontWeight: selected ? '600' : '500',
        }}
      >
        {label}
      </VybeText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderWidth: 1,
  },
});

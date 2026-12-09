import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
} from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { VybeText } from './VybeText';

interface VybeInputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  rightElement?: React.ReactNode;
  isPassword?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

export function VybeInput({
  label,
  error,
  hint,
  leftIcon,
  rightElement,
  isPassword = false,
  containerStyle,
  style,
  ...rest
}: VybeInputProps) {
  const { theme } = useTheme();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  const borderColor = error
    ? theme.colors.danger
    : focused
      ? theme.colors.primary
      : theme.colors.glassBorder;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label && (
        <VybeText variant="caption" color="secondary" style={styles.label}>
          {label}
        </VybeText>
      )}
      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: theme.colors.surfaceInput,
            borderColor,
            borderRadius: theme.radii.md,
          },
        ]}
      >
        {leftIcon && (
          <Ionicons
            name={leftIcon}
            size={19}
            color={focused ? theme.colors.primary : theme.colors.textMuted}
            style={styles.leftIcon}
          />
        )}
        <TextInput
          placeholderTextColor={theme.colors.textMuted}
          secureTextEntry={hidden}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[
            styles.input,
            {
              color: theme.colors.textPrimary,
              fontSize: theme.typography.body.fontSize,
            },
            style,
          ]}
          {...rest}
        />
        {isPassword && (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={10}
            style={styles.eyeButton}
          >
            <Ionicons
              name={hidden ? 'eye-off-outline' : 'eye-outline'}
              size={19}
              color={theme.colors.textMuted}
            />
          </Pressable>
        )}
        {rightElement}
      </View>
      {error ? (
        <VybeText variant="caption" color="danger" style={styles.feedback}>
          {error}
        </VybeText>
      ) : hint ? (
        <VybeText variant="caption" color="muted" style={styles.feedback}>
          {hint}
        </VybeText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    marginBottom: 8,
  },
  inputBox: {
    minHeight: 54,
    borderWidth: 1.2,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  leftIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    paddingVertical: 14,
  },
  eyeButton: {
    marginLeft: 8,
    padding: 4,
  },
  feedback: {
    marginTop: 6,
  },
});

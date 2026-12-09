import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeContext';
import { VybeText } from './VybeText';

interface OnboardingHeaderProps {
  step: number;
  totalSteps: number;
  title?: string;
  canGoBack?: boolean;
}

export function OnboardingHeader({
  step,
  totalSteps,
  title,
  canGoBack = true,
}: OnboardingHeaderProps) {
  const router = useRouter();
  const { theme } = useTheme();
  const progress = Math.min(1, Math.max(0.05, step / totalSteps));

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {canGoBack ? (
          <Pressable
            onPress={() => router.back()}
            style={[
              styles.backBtn,
              {
                backgroundColor: theme.colors.surfaceElevated,
                borderColor: theme.colors.borderSubtle,
              },
            ]}
          >
            <Ionicons name="chevron-back" size={20} color={theme.colors.textPrimary} />
          </Pressable>
        ) : (
          <View style={styles.placeholder} />
        )}

        <VybeText variant="caption" color="secondary">
          {title ? `${title} · ` : ''}Step {step} of {totalSteps}
        </VybeText>

        <View style={styles.placeholder} />
      </View>

      <View style={[styles.track, { backgroundColor: theme.colors.surfaceElevated }]}>
        <LinearGradient
          colors={[...theme.gradients.brand]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.fill, { width: `${Math.round(progress * 100)}%` }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingTop: 8,
    paddingBottom: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholder: {
    width: 38,
  },
  track: {
    height: 5,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
});

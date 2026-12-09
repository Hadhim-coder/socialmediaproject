import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { OnboardingStep } from '@vybe/shared';
import { ScreenContainer, VybeLogo, VybeText } from '../src/components/ui';
import { refreshSessionTokens } from '../src/services/api';
import { authApi } from '../src/services/auth.api';
import { useAuthStore } from '../src/store/auth.store';
import { useTheme } from '../src/theme/ThemeContext';

function resolveOnboardingRoute(step?: OnboardingStep) {
  switch (step) {
    case 'identity':
      return '/(onboarding)/identity';
    case 'media':
      return '/(onboarding)/media';
    case 'interests':
      return '/(onboarding)/interests';
    case 'privacy':
      return '/(onboarding)/privacy';
    case 'dob':
    default:
      return '/(onboarding)/dob';
  }
}

export default function SplashScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const hydrate = useAuthStore((s) => s.hydrate);
  const setUserAndProfile = useAuthStore((s) => s.setUserAndProfile);
  const clearSession = useAuthStore((s) => s.clearSession);

  const logoScale = useSharedValue(0.84);
  const logoOpacity = useSharedValue(0);
  const haloScale = useSharedValue(0.9);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 550 });
    logoScale.value = withSpring(1, { damping: 14, stiffness: 120 });
    haloScale.value = withRepeat(
      withSequence(withTiming(1.14, { duration: 1100 }), withTiming(0.95, { duration: 1100 })),
      -1,
      true,
    );

    let cancelled = false;

    const bootstrap = async () => {
      const minSplashDelay = new Promise((r) => setTimeout(r, 950));
      const storedRefresh = await hydrate();

      let destination: string = '/(auth)/welcome';

      if (storedRefresh) {
        const tokens = await refreshSessionTokens();
        if (tokens?.accessToken) {
          try {
            const session = await authApi.me();
            setUserAndProfile(session.user, session.profile);
            destination = session.profile.onboardingCompleted
              ? '/(tabs)/home'
              : resolveOnboardingRoute(session.profile.onboardingStep);
          } catch {
            await clearSession();
          }
        }
      }

      await minSplashDelay;
      if (!cancelled) {
        router.replace(destination as never);
      }
    };

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, [clearSession, haloScale, hydrate, logoOpacity, logoScale, router, setUserAndProfile]);

  const logoAnimStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const haloAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: haloScale.value }],
  }));

  return (
    <ScreenContainer padded={false}>
      <View style={styles.center}>
        <Animated.View
          style={[
            styles.halo,
            { backgroundColor: theme.colors.primarySoft },
            haloAnimStyle,
          ]}
        />
        <Animated.View style={logoAnimStyle}>
          <VybeLogo size={84} showWordmark showTagline />
        </Animated.View>
      </View>

      <View style={styles.footer}>
        <VybeText variant="micro" color="muted" style={styles.footerText}>
          SOCIAL · DATING · REAL-TIME
        </VybeText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    opacity: 0.55,
  },
  footer: {
    paddingBottom: 36,
    alignItems: 'center',
  },
  footerText: {
    letterSpacing: 2.2,
  },
});

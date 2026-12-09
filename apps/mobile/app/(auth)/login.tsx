import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { loginSchema } from '@vybe/shared';
import {
  GlassCard,
  ScreenContainer,
  VybeButton,
  VybeInput,
  VybeText,
} from '../../src/components/ui';
import { ApiClientError } from '../../src/services/api';
import { authApi } from '../../src/services/auth.api';
import { useAuthStore } from '../../src/store/auth.store';
import { useTheme } from '../../src/theme/ThemeContext';

export default function LoginScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const setSession = useAuthStore((s) => s.setSession);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleLogin = async () => {
    setErrorMsg(null);
    const parsed = loginSchema.safeParse({ identifier: identifier.trim(), password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.errors[0]?.message || 'Enter your credentials');
      return;
    }

    try {
      setLoading(true);
      const session = await authApi.login(parsed.data);
      await setSession(session.user, session.profile, session.tokens);
      router.replace(
        (session.profile.onboardingCompleted ? '/(tabs)/home' : '/(onboarding)/dob') as never,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError ? err.message : 'Unable to sign in. Please try again.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setErrorMsg(null);
    try {
      setLoading(true);
      const session = await authApi.login({
        identifier: 'demo@vybe.app',
        password: 'DemoVybe123',
      });
      await setSession(session.user, session.profile, session.tokens);
      router.replace('/(tabs)/home');
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : 'Demo sign-in unavailable. Ensure the API server is running.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scrollable>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: theme.colors.surfaceElevated }]}
        >
          <Ionicons name="chevron-back" size={20} color={theme.colors.textPrimary} />
        </Pressable>
      </View>

      <VybeText variant="h1" style={styles.title}>
        Welcome back
      </VybeText>
      <VybeText variant="body" color="secondary" style={styles.subtitle}>
        Sign in to pick up your conversations and matches.
      </VybeText>

      <GlassCard style={styles.formCard}>
        <VybeInput
          label="Email or Phone Number"
          placeholder="you@example.com or +919876543210"
          value={identifier}
          onChangeText={setIdentifier}
          autoCapitalize="none"
          leftIcon="person-circle-outline"
          containerStyle={styles.field}
        />

        <VybeInput
          label="Password"
          placeholder="Enter your password"
          value={password}
          onChangeText={setPassword}
          isPassword
          leftIcon="lock-closed-outline"
        />

        <Pressable
          onPress={() => router.push('/(auth)/forgot-password')}
          style={styles.forgotLink}
        >
          <VybeText variant="caption" color="brand">
            Forgot password?
          </VybeText>
        </Pressable>

        {errorMsg && (
          <View style={[styles.errorBanner, { backgroundColor: `${theme.colors.danger}1A` }]}>
            <Ionicons name="alert-circle-outline" size={18} color={theme.colors.danger} />
            <VybeText variant="caption" color="danger" style={styles.errorText}>
              {errorMsg}
            </VybeText>
          </View>
        )}

        <VybeButton
          label="Sign In"
          loading={loading}
          onPress={() => void handleLogin()}
          style={styles.submitBtn}
        />

        <VybeButton
          label="Try Seeded Demo Account (demo@vybe.app)"
          variant="glass"
          loading={loading}
          onPress={() => void handleDemoLogin()}
          style={{ marginTop: 12 }}
        />
      </GlassCard>

      <Pressable onPress={() => router.replace('/(auth)/register')} style={styles.switchLink}>
        <VybeText variant="body" color="secondary">
          New to VYBE?{' '}
          <VybeText variant="bodySemiBold" color="brand">
            Create an account
          </VybeText>
        </VybeText>
      </Pressable>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    marginTop: 8,
    marginBottom: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    marginBottom: 6,
  },
  subtitle: {
    marginBottom: 24,
  },
  formCard: {
    marginBottom: 20,
  },
  field: {
    marginBottom: 16,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: 10,
    paddingVertical: 4,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginTop: 14,
  },
  errorText: {
    marginLeft: 8,
    flex: 1,
  },
  submitBtn: {
    marginTop: 18,
  },
  switchLink: {
    alignItems: 'center',
    paddingVertical: 10,
  },
});

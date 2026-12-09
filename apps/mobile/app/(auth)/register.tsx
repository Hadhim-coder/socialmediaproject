import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { registerSchema } from '@vybe/shared';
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

export default function RegisterScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const setSession = useAuthStore((s) => s.setSession);
  const setPendingOtp = useAuthStore((s) => s.setPendingOtp);

  const [channel, setChannel] = useState<'email' | 'phone'>('email');
  const [contact, setContact] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const passwordRules = useMemo(
    () => [
      { label: '8+ characters', met: password.length >= 8 },
      { label: 'Uppercase', met: /[A-Z]/.test(password) },
      { label: 'Lowercase', met: /[a-z]/.test(password) },
      { label: 'Number', met: /[0-9]/.test(password) },
    ],
    [password],
  );

  const handleRegister = async () => {
    setErrorMsg(null);
    const payload =
      channel === 'email'
        ? { email: contact.trim(), password, displayName: displayName.trim() || undefined }
        : { phone: contact.trim(), password, displayName: displayName.trim() || undefined };

    const parsed = registerSchema.safeParse(payload);
    if (!parsed.success) {
      setErrorMsg(parsed.error.errors[0]?.message || 'Please check your registration details');
      return;
    }

    try {
      setLoading(true);
      const res = await authApi.register(parsed.data);
      await setSession(res.user, res.profile, res.tokens);
      setPendingOtp({
        channel,
        target: res.otpDispatch?.target || contact.trim().toLowerCase(),
        purpose: 'verify_contact',
        devOtpHint: res.otpDispatch?.devOtp,
      });
      router.push('/(auth)/verify-otp');
    } catch (err) {
      setErrorMsg(
        err instanceof ApiClientError
          ? err.message
          : 'Unable to create account right now. Please try again.',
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
        Join VYBE
      </VybeText>
      <VybeText variant="body" color="secondary" style={styles.subtitle}>
        Create your private account with email or mobile number.
      </VybeText>

      {/* Channel Switcher */}
      <View style={[styles.segmentWrap, { backgroundColor: theme.colors.surface }]}>
        {(['email', 'phone'] as const).map((tab) => {
          const active = channel === tab;
          return (
            <Pressable
              key={tab}
              onPress={() => {
                setChannel(tab);
                setContact('');
                setErrorMsg(null);
              }}
              style={[
                styles.segmentBtn,
                active && { backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.primary },
              ]}
            >
              <VybeText
                variant="bodySemiBold"
                style={{ color: active ? theme.colors.primary : theme.colors.textSecondary }}
              >
                {tab === 'email' ? 'Email' : 'Phone Number'}
              </VybeText>
            </Pressable>
          );
        })}
      </View>

      <GlassCard style={styles.formCard}>
        <VybeInput
          label="First Name (optional)"
          placeholder="How should we greet you?"
          value={displayName}
          onChangeText={setDisplayName}
          leftIcon="person-outline"
          containerStyle={styles.field}
        />

        <VybeInput
          label={channel === 'email' ? 'Email Address' : 'Mobile Number (E.164)'}
          placeholder={channel === 'email' ? 'you@example.com' : '+919876543210'}
          value={contact}
          onChangeText={setContact}
          keyboardType={channel === 'email' ? 'email-address' : 'phone-pad'}
          autoCapitalize="none"
          leftIcon={channel === 'email' ? 'mail-outline' : 'call-outline'}
          containerStyle={styles.field}
        />

        <VybeInput
          label="Password"
          placeholder="Create a strong password"
          value={password}
          onChangeText={setPassword}
          isPassword
          leftIcon="lock-closed-outline"
        />

        <View style={styles.rulesGrid}>
          {passwordRules.map((rule) => (
            <View key={rule.label} style={styles.ruleItem}>
              <Ionicons
                name={rule.met ? 'checkmark-circle' : 'ellipse-outline'}
                size={14}
                color={rule.met ? theme.colors.success : theme.colors.textMuted}
              />
              <VybeText
                variant="caption"
                style={{
                  marginLeft: 5,
                  color: rule.met ? theme.colors.textPrimary : theme.colors.textMuted,
                }}
              >
                {rule.label}
              </VybeText>
            </View>
          ))}
        </View>

        {errorMsg && (
          <View style={[styles.errorBanner, { backgroundColor: `${theme.colors.danger}1A` }]}>
            <Ionicons name="alert-circle-outline" size={18} color={theme.colors.danger} />
            <VybeText variant="caption" color="danger" style={styles.errorText}>
              {errorMsg}
            </VybeText>
          </View>
        )}

        <VybeButton
          label="Continue & Verify"
          loading={loading}
          onPress={() => void handleRegister()}
          style={styles.submitBtn}
        />
      </GlassCard>

      <Pressable onPress={() => router.replace('/(auth)/login')} style={styles.switchLink}>
        <VybeText variant="body" color="secondary">
          Already have an account?{' '}
          <VybeText variant="bodySemiBold" color="brand">
            Sign in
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
    marginBottom: 22,
  },
  segmentWrap: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    marginBottom: 18,
    gap: 6,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderRadius: 11,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  formCard: {
    marginBottom: 18,
  },
  field: {
    marginBottom: 16,
  },
  rulesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'center',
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
    marginTop: 20,
  },
  switchLink: {
    alignItems: 'center',
    paddingVertical: 10,
  },
});

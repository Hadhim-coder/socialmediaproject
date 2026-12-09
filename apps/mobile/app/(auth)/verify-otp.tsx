import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import {
  GlassCard,
  ScreenContainer,
  VybeButton,
  VybeText,
} from '../../src/components/ui';
import { ApiClientError } from '../../src/services/api';
import { authApi } from '../../src/services/auth.api';
import { useAuthStore } from '../../src/store/auth.store';
import { useTheme } from '../../src/theme/ThemeContext';

export default function VerifyOtpScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const pendingOtp = useAuthStore((s) => s.pendingOtp);
  const setPendingOtp = useAuthStore((s) => s.setPendingOtp);
  const setSession = useAuthStore((s) => s.setSession);

  const [code, setCode] = useState('');
  const [countdown, setCountdown] = useState(45);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  const handleVerify = async () => {
    if (!pendingOtp) {
      router.replace('/(onboarding)/dob');
      return;
    }
    if (code.trim().length !== 6) {
      setErrorMsg('Please enter the 6-digit code');
      return;
    }

    try {
      setErrorMsg(null);
      setLoading(true);
      const res = await authApi.verifyOtp({
        channel: pendingOtp.channel,
        target: pendingOtp.target,
        purpose: pendingOtp.purpose,
        code: code.trim(),
      });

      if (res.session) {
        await setSession(res.session.user, res.session.profile, res.session.tokens);
      }
      setPendingOtp(null);
      router.replace('/(onboarding)/dob');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!pendingOtp || countdown > 0) return;
    try {
      setResending(true);
      setErrorMsg(null);
      const res = await authApi.requestOtp({
        channel: pendingOtp.channel,
        target: pendingOtp.target,
        purpose: pendingOtp.purpose,
      });
      setPendingOtp({ ...pendingOtp, devOtpHint: res.devOtp });
      setCountdown(45);
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Could not resend code');
    } finally {
      setResending(false);
    }
  };

  const digits = Array.from({ length: 6 }, (_, i) => code[i] || '');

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
        Verify your {pendingOtp?.channel === 'phone' ? 'number' : 'email'}
      </VybeText>
      <VybeText variant="body" color="secondary" style={styles.subtitle}>
        Enter the 6-digit code sent to{' '}
        <VybeText variant="bodySemiBold" color="primary">
          {pendingOtp?.target || 'your contact'}
        </VybeText>
        .
      </VybeText>

      <GlassCard>
        <View style={styles.otpContainer}>
          <View style={styles.boxesRow}>
            {digits.map((d, idx) => {
              const isFocused = idx === code.length && code.length < 6;
              return (
                <View
                  key={idx}
                  style={[
                    styles.otpBox,
                    {
                      backgroundColor: theme.colors.surfaceInput,
                      borderColor: isFocused ? theme.colors.primary : theme.colors.glassBorder,
                    },
                  ]}
                >
                  <VybeText variant="h2">{d}</VybeText>
                </View>
              );
            })}
          </View>
          <TextInput
            value={code}
            onChangeText={(txt) => setCode(txt.replace(/\D/g, '').slice(0, 6))}
            keyboardType="number-pad"
            maxLength={6}
            autoFocus
            style={styles.hiddenInput}
          />
        </View>

        {pendingOtp?.devOtpHint && (
          <View style={[styles.devHint, { backgroundColor: theme.colors.primarySoft }]}>
            <Ionicons name="code-slash-outline" size={16} color={theme.colors.primary} />
            <VybeText variant="caption" color="brand" style={{ marginLeft: 8 }}>
              Dev Mode OTP: {pendingOtp.devOtpHint}
            </VybeText>
          </View>
        )}

        {errorMsg && (
          <VybeText variant="caption" color="danger" style={styles.errorText}>
            {errorMsg}
          </VybeText>
        )}

        <VybeButton
          label="Verify & Continue"
          loading={loading}
          onPress={() => void handleVerify()}
          style={styles.verifyBtn}
        />

        <Pressable
          onPress={() => void handleResend()}
          disabled={countdown > 0 || resending}
          style={styles.resendBtn}
        >
          <VybeText variant="caption" color={countdown > 0 ? 'muted' : 'brand'}>
            {countdown > 0 ? `Resend code in ${countdown}s` : 'Resend verification code'}
          </VybeText>
        </Pressable>
      </GlassCard>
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
  otpContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  boxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  otpBox: {
    flex: 1,
    height: 58,
    borderRadius: 14,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.02,
  },
  devHint: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: {
    marginBottom: 12,
  },
  verifyBtn: {
    marginTop: 4,
  },
  resendBtn: {
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 6,
  },
});

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import {
  GlassCard,
  ScreenContainer,
  VybeButton,
  VybeInput,
  VybeText,
} from '../../src/components/ui';
import { ApiClientError } from '../../src/services/api';
import { authApi } from '../../src/services/auth.api';
import { useTheme } from '../../src/theme/ThemeContext';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { theme } = useTheme();

  const [step, setStep] = useState<'request' | 'reset'>('request');
  const [target, setTarget] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devHint, setDevHint] = useState<string | undefined>();
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const channel: 'email' | 'phone' = target.includes('@') ? 'email' : 'phone';

  const handleRequest = async () => {
    setErrorMsg(null);
    if (target.trim().length < 3) {
      setErrorMsg('Enter your registered email or phone number');
      return;
    }
    try {
      setLoading(true);
      const res = await authApi.forgotPassword(channel, target.trim());
      setDevHint(res.devOtp);
      setStep('reset');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to send reset code');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    setErrorMsg(null);
    try {
      setLoading(true);
      await authApi.resetPassword(channel, target.trim(), code.trim(), newPassword);
      Alert.alert('Password Updated', 'Sign in with your new password.');
      router.replace('/(auth)/login');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to reset password');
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
        Reset Password
      </VybeText>
      <VybeText variant="body" color="secondary" style={styles.subtitle}>
        {step === 'request'
          ? 'We will send a 6-digit recovery code to your email or phone.'
          : `Enter the code sent to ${target} and choose a new password.`}
      </VybeText>

      <GlassCard>
        {step === 'request' ? (
          <>
            <VybeInput
              label="Email or Phone"
              placeholder="you@example.com or +919876543210"
              value={target}
              onChangeText={setTarget}
              autoCapitalize="none"
              leftIcon="key-outline"
            />
            {errorMsg && (
              <VybeText variant="caption" color="danger" style={styles.err}>
                {errorMsg}
              </VybeText>
            )}
            <VybeButton
              label="Send Recovery Code"
              loading={loading}
              onPress={() => void handleRequest()}
              style={styles.btn}
            />
          </>
        ) : (
          <>
            {devHint && (
              <View style={[styles.devHint, { backgroundColor: theme.colors.primarySoft }]}>
                <VybeText variant="caption" color="brand">
                  Dev Mode Reset Code: {devHint}
                </VybeText>
              </View>
            )}
            <VybeInput
              label="6-Digit Code"
              placeholder="123456"
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              maxLength={6}
              containerStyle={styles.field}
            />
            <VybeInput
              label="New Password"
              placeholder="At least 8 characters"
              value={newPassword}
              onChangeText={setNewPassword}
              isPassword
              leftIcon="lock-closed-outline"
            />
            {errorMsg && (
              <VybeText variant="caption" color="danger" style={styles.err}>
                {errorMsg}
              </VybeText>
            )}
            <VybeButton
              label="Update Password"
              loading={loading}
              onPress={() => void handleReset()}
              style={styles.btn}
            />
          </>
        )}
      </GlassCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: { marginTop: 8, marginBottom: 16 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { marginBottom: 6 },
  subtitle: { marginBottom: 24 },
  field: { marginBottom: 14 },
  err: { marginTop: 12 },
  btn: { marginTop: 18 },
  devHint: { padding: 10, borderRadius: 10, marginBottom: 14 },
});

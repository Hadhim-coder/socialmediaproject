import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BRAND, calculateAgeUtc, onboardingDobSchema } from '@vybe/shared';
import {
  GlassCard,
  OnboardingHeader,
  ScreenContainer,
  VybeButton,
  VybeInput,
  VybeText,
} from '../../src/components/ui';
import { ApiClientError } from '../../src/services/api';
import { onboardingApi } from '../../src/services/auth.api';
import { useAuthStore } from '../../src/store/auth.store';
import { useTheme } from '../../src/theme/ThemeContext';

export default function OnboardingDobScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const user = useAuthStore((s) => s.user);
  const setUserAndProfile = useAuthStore((s) => s.setUserAndProfile);

  const initialParts = user?.dateOfBirth ? user.dateOfBirth.split('-') : ['', '', ''];
  const [year, setYear] = useState(initialParts[0] || '');
  const [month, setMonth] = useState(initialParts[1] || '');
  const [day, setDay] = useState(initialParts[2] || '');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isoDate = useMemo(() => {
    if (year.length !== 4 || month.length === 0 || day.length === 0) return '';
    return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  }, [day, month, year]);

  const computedAge = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
    const age = calculateAgeUtc(isoDate);
    return age >= 0 && age <= 115 ? age : null;
  }, [isoDate]);

  const handleContinue = async () => {
    setErrorMsg(null);
    const parsed = onboardingDobSchema.safeParse({ dateOfBirth: isoDate });
    if (!parsed.success) {
      setErrorMsg(parsed.error.errors[0]?.message || 'Enter a valid date of birth');
      return;
    }

    try {
      setLoading(true);
      const res = await onboardingApi.saveDob(parsed.data);
      setUserAndProfile(res.user, res.profile);
      router.push('/(onboarding)/identity');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Could not verify date of birth');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scrollable>
      <OnboardingHeader step={1} totalSteps={5} title="Age Check" canGoBack={false} />

      <VybeText variant="h1" style={styles.title}>
        When is your birthday?
      </VybeText>
      <VybeText variant="body" color="secondary" style={styles.subtitle}>
        Your exact birthday stays private. We only use it to calculate your age and enforce
        adult-only dating safety.
      </VybeText>

      <GlassCard style={styles.card}>
        <View style={styles.dateRow}>
          <VybeInput
            label="Day"
            placeholder="DD"
            value={day}
            onChangeText={(t) => setDay(t.replace(/\D/g, '').slice(0, 2))}
            keyboardType="number-pad"
            maxLength={2}
            containerStyle={styles.smallCol}
          />
          <VybeInput
            label="Month"
            placeholder="MM"
            value={month}
            onChangeText={(t) => setMonth(t.replace(/\D/g, '').slice(0, 2))}
            keyboardType="number-pad"
            maxLength={2}
            containerStyle={styles.smallCol}
          />
          <VybeInput
            label="Year"
            placeholder="YYYY"
            value={year}
            onChangeText={(t) => setYear(t.replace(/\D/g, '').slice(0, 4))}
            keyboardType="number-pad"
            maxLength={4}
            containerStyle={styles.yearCol}
          />
        </View>

        {computedAge !== null && (
          <View
            style={[
              styles.ageBadge,
              {
                backgroundColor:
                  computedAge >= BRAND.minimumDatingAge
                    ? theme.colors.primarySoft
                    : `${theme.colors.warning}20`,
              },
            ]}
          >
            <Ionicons
              name={computedAge >= BRAND.minimumDatingAge ? 'shield-checkmark' : 'information-circle'}
              size={18}
              color={
                computedAge >= BRAND.minimumDatingAge
                  ? theme.colors.primary
                  : theme.colors.warning
              }
            />
            <VybeText variant="caption" style={styles.ageBadgeText}>
              {computedAge >= BRAND.minimumDatingAge
                ? `Age ${computedAge} · Full access to VYBE Social & 18+ Dating.`
                : computedAge >= BRAND.minimumSocialAge
                  ? `Age ${computedAge} · Social features only. Dating requires age 18+.`
                  : `Minimum age to join VYBE is ${BRAND.minimumSocialAge}.`}
            </VybeText>
          </View>
        )}

        {errorMsg && (
          <VybeText variant="caption" color="danger" style={styles.errorText}>
            {errorMsg}
          </VybeText>
        )}
      </GlassCard>

      <View style={styles.noticeRow}>
        <Ionicons name="lock-closed-outline" size={16} color={theme.colors.textMuted} />
        <VybeText variant="caption" color="muted" style={styles.noticeText}>
          Dating & matchmaking features are strictly restricted to verified adults aged 18+.
        </VybeText>
      </View>

      <View style={styles.footer}>
        <VybeButton
          label="Continue"
          loading={loading}
          onPress={() => void handleContinue()}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 8 },
  subtitle: { marginBottom: 24 },
  card: { marginBottom: 18 },
  dateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  smallCol: {
    flex: 1,
  },
  yearCol: {
    flex: 1.5,
  },
  ageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginTop: 16,
  },
  ageBadgeText: {
    marginLeft: 8,
    flex: 1,
  },
  errorText: {
    marginTop: 12,
  },
  noticeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    marginBottom: 24,
  },
  noticeText: {
    marginLeft: 8,
    flex: 1,
  },
  footer: {
    marginTop: 'auto',
    paddingBottom: 16,
  },
});

import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import {
  onboardingPrivacySchema,
  PROFILE_VISIBILITY_OPTIONS,
  ProfileVisibility,
} from '@vybe/shared';
import {
  GlassCard,
  OnboardingHeader,
  ScreenContainer,
  VybeButton,
  VybeChip,
  VybeText,
} from '../../src/components/ui';
import { ApiClientError } from '../../src/services/api';
import { onboardingApi } from '../../src/services/auth.api';
import { useAuthStore } from '../../src/store/auth.store';
import { useTheme } from '../../src/theme/ThemeContext';

const VISIBILITY_LABELS: Record<ProfileVisibility, string> = {
  everyone: 'Everyone',
  matches_and_followers: 'Matches & Followers',
  private: 'Private',
};

export default function OnboardingPrivacyScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);

  const isAdult = Boolean(user?.isAdult);
  const defaults = profile?.privacySettings;

  const [profileVisibility, setProfileVisibility] = useState<ProfileVisibility>(
    defaults?.profileVisibility || 'everyone',
  );
  const [showAge, setShowAge] = useState(defaults?.showAge ?? true);
  const [showCoarseLocation, setShowCoarseLocation] = useState(
    defaults?.showCoarseLocation ?? true,
  );
  const [showOnlineStatus, setShowOnlineStatus] = useState(defaults?.showOnlineStatus ?? true);
  const [showReadReceipts, setShowReadReceipts] = useState(defaults?.showReadReceipts ?? true);
  const [allowMessageRequests, setAllowMessageRequests] = useState(
    defaults?.allowMessageRequests ?? true,
  );
  const [discoverableInDating, setDiscoverableInDating] = useState(
    isAdult ? (defaults?.discoverableInDating ?? true) : false,
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleComplete = async () => {
    setErrorMsg(null);
    const parsed = onboardingPrivacySchema.safeParse({
      profileVisibility,
      showAge,
      showCoarseLocation,
      showOnlineStatus,
      showReadReceipts,
      allowMessageRequests,
      discoverableInDating: isAdult ? discoverableInDating : false,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.errors[0]?.message || 'Check privacy preferences');
      return;
    }

    try {
      setLoading(true);
      const res = await onboardingApi.savePrivacy(parsed.data);
      setProfile(res.profile);
      router.replace('/(tabs)/home');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to finish onboarding');
    } finally {
      setLoading(false);
    }
  };

  const toggleItems = [
    {
      title: 'Show my age on profile',
      desc: 'Calculated from your verified birthday.',
      value: showAge,
      onChange: setShowAge,
      disabled: false,
    },
    {
      title: 'Show coarse city only',
      desc: 'Never reveals exact neighborhood or coordinates.',
      value: showCoarseLocation,
      onChange: setShowCoarseLocation,
      disabled: false,
    },
    {
      title: 'Show online activity',
      desc: 'Let matches and friends see when you are active.',
      value: showOnlineStatus,
      onChange: setShowOnlineStatus,
      disabled: false,
    },
    {
      title: 'Read receipts',
      desc: 'Show when messages have been viewed.',
      value: showReadReceipts,
      onChange: setShowReadReceipts,
      disabled: false,
    },
    {
      title: 'Allow message requests',
      desc: 'People outside your matches can send filtered requests.',
      value: allowMessageRequests,
      onChange: setAllowMessageRequests,
      disabled: false,
    },
    {
      title: 'Discoverable in VYBE Dating',
      desc: isAdult
        ? 'Appear in curated dating decks for eligible adults.'
        : 'Locked for under-18 accounts.',
      value: discoverableInDating,
      onChange: setDiscoverableInDating,
      disabled: !isAdult,
    },
  ];

  return (
    <ScreenContainer scrollable>
      <OnboardingHeader step={5} totalSteps={5} title="Privacy" />

      <VybeText variant="h1" style={styles.title}>
        You are in control
      </VybeText>
      <VybeText variant="body" color="secondary" style={styles.subtitle}>
        Tune your visibility before entering VYBE. You can adjust any setting anytime.
      </VybeText>

      <GlassCard style={styles.card}>
        <VybeText variant="bodySemiBold" style={{ marginBottom: 10 }}>
          Who can view your social profile
        </VybeText>
        <View style={styles.chipWrap}>
          {PROFILE_VISIBILITY_OPTIONS.map((opt) => (
            <VybeChip
              key={opt}
              label={VISIBILITY_LABELS[opt]}
              selected={profileVisibility === opt}
              onPress={() => setProfileVisibility(opt)}
            />
          ))}
        </View>
      </GlassCard>

      <GlassCard style={styles.card}>
        {toggleItems.map((item, idx) => (
          <View
            key={item.title}
            style={[
              styles.switchRow,
              idx < toggleItems.length - 1 && {
                borderBottomWidth: 1,
                borderBottomColor: theme.colors.borderSubtle,
              },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 12 }}>
              <VybeText variant="bodyMedium">{item.title}</VybeText>
              <VybeText variant="caption" color="secondary" style={{ marginTop: 2 }}>
                {item.desc}
              </VybeText>
            </View>
            <Switch
              value={item.value}
              disabled={item.disabled}
              onValueChange={item.onChange}
              trackColor={{ false: theme.colors.surfaceElevated, true: theme.colors.primary }}
              thumbColor="#FFFFFF"
            />
          </View>
        ))}
      </GlassCard>

      {errorMsg && (
        <VybeText variant="caption" color="danger" style={styles.errorText}>
          {errorMsg}
        </VybeText>
      )}

      <VybeButton
        label="Enter VYBE"
        loading={loading}
        onPress={() => void handleComplete()}
        style={styles.cta}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 6 },
  subtitle: { marginBottom: 20 },
  card: { marginBottom: 16 },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  errorText: { marginBottom: 12 },
  cta: { marginBottom: 24 },
});

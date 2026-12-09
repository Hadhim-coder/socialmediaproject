import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import {
  BRAND,
  DATING_PREFERENCES,
  DatingPreference,
  GENDERS,
  Gender,
  onboardingIdentitySchema,
  RELATIONSHIP_INTENTIONS,
  RelationshipIntention,
} from '@vybe/shared';
import {
  GlassCard,
  OnboardingHeader,
  ScreenContainer,
  VybeButton,
  VybeChip,
  VybeInput,
  VybeText,
} from '../../src/components/ui';
import { ApiClientError } from '../../src/services/api';
import { onboardingApi } from '../../src/services/auth.api';
import { useAuthStore } from '../../src/store/auth.store';
import { useTheme } from '../../src/theme/ThemeContext';

const GENDER_LABELS: Record<Gender, string> = {
  woman: 'Woman',
  man: 'Man',
  non_binary: 'Non-binary',
  trans_woman: 'Trans Woman',
  trans_man: 'Trans Man',
  genderqueer: 'Genderqueer',
  prefer_not_to_say: 'Prefer not to say',
};

const PREF_LABELS: Record<DatingPreference, string> = {
  women: 'Women',
  men: 'Men',
  non_binary: 'Non-binary',
  everyone: 'Everyone',
};

const INTENTION_LABELS: Record<RelationshipIntention, string> = {
  long_term: 'Long-term partner',
  short_term_open: 'Short-term, open to long',
  meaningful_connection: 'Meaningful connection',
  casual_dates: 'Casual dates',
  new_friends: 'New friends',
  figuring_it_out: 'Still figuring it out',
};

export default function OnboardingIdentityScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);

  const isAdult = Boolean(user?.isAdult);

  const [username, setUsername] = useState(profile?.username || '');
  const [usernameStatus, setUsernameStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [gender, setGender] = useState<Gender>(profile?.gender || 'woman');
  const [isDatingEnabled, setIsDatingEnabled] = useState(
    isAdult ? (profile?.isDatingEnabled ?? true) : false,
  );
  const [datingPreferences, setDatingPreferences] = useState<DatingPreference[]>(
    profile?.datingPreferences?.length ? profile.datingPreferences : isAdult ? ['everyone'] : [],
  );
  const [relationshipIntention, setRelationshipIntention] = useState<RelationshipIntention>(
    profile?.relationshipIntention || 'meaningful_connection',
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const cleaned = username.trim().toLowerCase();
    if (!/^[a-z0-9._]{3,24}$/.test(cleaned)) {
      setUsernameStatus('idle');
      return;
    }

    setUsernameStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const res = await onboardingApi.checkUsername(cleaned);
        setUsernameStatus(res.available ? 'available' : 'taken');
      } catch {
        setUsernameStatus('idle');
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [username]);

  const togglePreference = (pref: DatingPreference) => {
    if (!isAdult) return;
    setDatingPreferences((prev) => {
      if (pref === 'everyone') return ['everyone'];
      const withoutEveryone = prev.filter((p) => p !== 'everyone');
      return withoutEveryone.includes(pref)
        ? withoutEveryone.filter((p) => p !== pref)
        : [...withoutEveryone, pref];
    });
  };

  const handleSave = async () => {
    setErrorMsg(null);
    const parsed = onboardingIdentitySchema.safeParse({
      username: username.trim().toLowerCase(),
      displayName: displayName.trim(),
      bio: bio.trim(),
      gender,
      isDatingEnabled: isAdult ? isDatingEnabled : false,
      datingPreferences: isAdult && isDatingEnabled ? datingPreferences : [],
      relationshipIntention: isAdult && isDatingEnabled ? relationshipIntention : undefined,
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.errors[0]?.message || 'Check your profile details');
      return;
    }

    if (usernameStatus === 'taken') {
      setErrorMsg('Please choose a different username');
      return;
    }

    try {
      setLoading(true);
      const res = await onboardingApi.saveIdentity(parsed.data);
      setProfile(res.profile);
      router.push('/(onboarding)/media');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to save identity');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scrollable>
      <OnboardingHeader step={2} totalSteps={5} title="Identity" />

      <VybeText variant="h1" style={styles.title}>
        Shape your vibe
      </VybeText>
      <VybeText variant="body" color="secondary" style={styles.subtitle}>
        Choose your handle, express yourself, and customize your social & dating preferences.
      </VybeText>

      <GlassCard style={styles.sectionCard}>
        <VybeInput
          label="Username"
          placeholder="e.g. aria.vibes"
          value={username}
          onChangeText={(t) => setUsername(t.toLowerCase().replace(/\s/g, ''))}
          autoCapitalize="none"
          leftIcon="at-outline"
          rightElement={
            usernameStatus === 'available' ? (
              <Ionicons name="checkmark-circle" size={18} color={theme.colors.success} />
            ) : usernameStatus === 'taken' ? (
              <Ionicons name="close-circle" size={18} color={theme.colors.danger} />
            ) : undefined
          }
          error={usernameStatus === 'taken' ? 'Username is already taken' : undefined}
          containerStyle={styles.field}
        />

        <VybeInput
          label="Display Name"
          placeholder="Your name on VYBE"
          value={displayName}
          onChangeText={setDisplayName}
          leftIcon="sparkles-outline"
          containerStyle={styles.field}
        />

        <VybeInput
          label={`Bio (${bio.length}/${BRAND.maxBioLength})`}
          placeholder="What lights you up? Music, travel, late-night coffee..."
          value={bio}
          onChangeText={(t) => setBio(t.slice(0, BRAND.maxBioLength))}
          multiline
          numberOfLines={3}
          style={{ minHeight: 72, textAlignVertical: 'top' }}
        />
      </GlassCard>

      <GlassCard style={styles.sectionCard}>
        <VybeText variant="bodySemiBold" style={styles.groupTitle}>
          I identify as
        </VybeText>
        <View style={styles.chipWrap}>
          {GENDERS.map((g) => (
            <VybeChip
              key={g}
              label={GENDER_LABELS[g]}
              selected={gender === g}
              onPress={() => setGender(g)}
            />
          ))}
        </View>
      </GlassCard>

      <GlassCard style={styles.sectionCard}>
        <View style={styles.switchRow}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <VybeText variant="bodySemiBold">Enable VYBE Dating (18+)</VybeText>
            <VybeText variant="caption" color="secondary" style={{ marginTop: 2 }}>
              {isAdult
                ? 'Discover curated matches and connect in VYBE Dating.'
                : 'Unavailable for under-18 accounts. Social features remain active.'}
            </VybeText>
          </View>
          <Switch
            value={isDatingEnabled}
            disabled={!isAdult}
            onValueChange={setIsDatingEnabled}
            trackColor={{ false: theme.colors.surfaceElevated, true: theme.colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        {isAdult && isDatingEnabled && (
          <>
            <VybeText variant="bodySemiBold" style={[styles.groupTitle, { marginTop: 18 }]}>
              Interested in meeting
            </VybeText>
            <View style={styles.chipWrap}>
              {DATING_PREFERENCES.map((pref) => (
                <VybeChip
                  key={pref}
                  label={PREF_LABELS[pref]}
                  selected={datingPreferences.includes(pref)}
                  onPress={() => togglePreference(pref)}
                />
              ))}
            </View>

            <VybeText variant="bodySemiBold" style={[styles.groupTitle, { marginTop: 18 }]}>
              Looking for
            </VybeText>
            <View style={styles.chipWrap}>
              {RELATIONSHIP_INTENTIONS.map((intent) => (
                <VybeChip
                  key={intent}
                  label={INTENTION_LABELS[intent]}
                  selected={relationshipIntention === intent}
                  onPress={() => setRelationshipIntention(intent)}
                />
              ))}
            </View>
          </>
        )}
      </GlassCard>

      {errorMsg && (
        <VybeText variant="caption" color="danger" style={styles.errorText}>
          {errorMsg}
        </VybeText>
      )}

      <VybeButton
        label="Save & Add Photos"
        loading={loading}
        onPress={() => void handleSave()}
        style={styles.cta}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 6 },
  subtitle: { marginBottom: 20 },
  sectionCard: { marginBottom: 16 },
  field: { marginBottom: 14 },
  groupTitle: { marginBottom: 10 },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorText: { marginBottom: 12 },
  cta: { marginTop: 6, marginBottom: 20 },
});

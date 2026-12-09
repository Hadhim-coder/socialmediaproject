import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BRAND, INTEREST_CATEGORIES, onboardingInterestsSchema } from '@vybe/shared';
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

const RADIUS_PRESETS = [15, 35, 60, 100];

export default function OnboardingInterestsScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);

  const [selectedInterests, setSelectedInterests] = useState<string[]>(profile?.interests || []);
  const [city, setCity] = useState(profile?.coarseLocation?.city || '');
  const [region, setRegion] = useState(profile?.coarseLocation?.region || '');
  const [country, setCountry] = useState(profile?.coarseLocation?.country || '');
  const [radiusKm, setRadiusKm] = useState<number>(
    profile?.coarseLocation?.searchRadiusKm || BRAND.defaultSearchRadiusKm,
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toggleInterest = (item: string) => {
    setSelectedInterests((prev) => {
      if (prev.includes(item)) {
        return prev.filter((x) => x !== item);
      }
      if (prev.length >= BRAND.maxInterests) {
        return prev;
      }
      return [...prev, item];
    });
  };

  const handleSave = async () => {
    setErrorMsg(null);
    const parsed = onboardingInterestsSchema.safeParse({
      interests: selectedInterests,
      coarseLocation: {
        city: city.trim(),
        region: region.trim() || undefined,
        country: country.trim(),
        searchRadiusKm: radiusKm,
      },
    });

    if (!parsed.success) {
      setErrorMsg(parsed.error.errors[0]?.message || 'Select at least 3 interests and enter your city');
      return;
    }

    try {
      setLoading(true);
      const res = await onboardingApi.saveInterests(parsed.data);
      setProfile(res.profile);
      router.push('/(onboarding)/privacy');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to save interests');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScreenContainer scrollable>
      <OnboardingHeader step={4} totalSteps={5} title="Interests" />

      <VybeText variant="h1" style={styles.title}>
        What are you into?
      </VybeText>
      <VybeText variant="body" color="secondary" style={styles.subtitle}>
        Pick {BRAND.minInterests}–{BRAND.maxInterests} interests to power your social feed and
        compatibility matches ({selectedInterests.length}/{BRAND.maxInterests}).
      </VybeText>

      {INTEREST_CATEGORIES.map((group) => (
        <GlassCard key={group.category} style={styles.card}>
          <VybeText variant="bodySemiBold" style={styles.catTitle}>
            {group.category}
          </VybeText>
          <View style={styles.chipWrap}>
            {group.items.map((item) => (
              <VybeChip
                key={item}
                label={item}
                selected={selectedInterests.includes(item)}
                onPress={() => toggleInterest(item)}
              />
            ))}
          </View>
        </GlassCard>
      ))}

      <GlassCard style={styles.card}>
        <View style={styles.privacyHeader}>
          <Ionicons name="shield-checkmark-outline" size={18} color={theme.colors.primary} />
          <VybeText variant="bodySemiBold" style={{ marginLeft: 8 }}>
            Coarse Location & Discovery Radius
          </VybeText>
        </View>
        <VybeText variant="caption" color="secondary" style={{ marginBottom: 14 }}>
          VYBE never exposes your exact GPS coordinates to other members.
        </VybeText>

        <VybeInput
          label="City"
          placeholder="e.g. Mumbai, Bengaluru, New York"
          value={city}
          onChangeText={setCity}
          containerStyle={styles.field}
        />
        <View style={styles.twoCol}>
          <VybeInput
            label="State / Region"
            placeholder="Optional"
            value={region}
            onChangeText={setRegion}
            containerStyle={styles.half}
          />
          <VybeInput
            label="Country"
            placeholder="India"
            value={country}
            onChangeText={setCountry}
            containerStyle={styles.half}
          />
        </View>

        <VybeText variant="caption" color="secondary" style={{ marginTop: 14, marginBottom: 8 }}>
          Discovery Radius ({radiusKm} km)
        </VybeText>
        <View style={styles.chipWrap}>
          {RADIUS_PRESETS.map((r) => (
            <VybeChip
              key={r}
              label={`${r} km`}
              selected={radiusKm === r}
              onPress={() => setRadiusKm(r)}
            />
          ))}
        </View>
      </GlassCard>

      {errorMsg && (
        <VybeText variant="caption" color="danger" style={styles.errorText}>
          {errorMsg}
        </VybeText>
      )}

      <VybeButton
        label="Continue to Privacy"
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
  card: { marginBottom: 16 },
  catTitle: { marginBottom: 12 },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  field: { marginBottom: 12 },
  twoCol: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  errorText: { marginBottom: 12 },
  cta: { marginBottom: 24 },
});

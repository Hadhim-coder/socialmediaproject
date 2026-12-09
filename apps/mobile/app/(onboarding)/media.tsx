import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { BRAND, onboardingMediaSchema, ProfilePhoto } from '@vybe/shared';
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

const CURATED_SAMPLE_PHOTOS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&q=80',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=80',
];

export default function OnboardingMediaScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const profile = useAuthStore((s) => s.profile);
  const setProfile = useAuthStore((s) => s.setProfile);

  const [photos, setPhotos] = useState<ProfilePhoto[]>(profile?.photos || []);
  const [introVideoUrl, setIntroVideoUrl] = useState(profile?.introVideoUrl || '');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const addPhotoFromLibrary = async () => {
    setErrorMsg(null);
    if (photos.length >= BRAND.maxGalleryPhotos) return;

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorMsg('Media library permission is required to pick photos, or use a quick sample below.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const next: ProfilePhoto = {
        id: `photo_${Date.now()}`,
        url: result.assets[0].uri,
        isPrimary: photos.length === 0,
        order: photos.length,
      };
      setPhotos((prev) => [...prev, next]);
    }
  };

  const addQuickSample = () => {
    if (photos.length >= BRAND.maxGalleryPhotos) return;
    const sampleUrl = CURATED_SAMPLE_PHOTOS[photos.length % CURATED_SAMPLE_PHOTOS.length];
    const next: ProfilePhoto = {
      id: `sample_${Date.now()}_${photos.length}`,
      url: sampleUrl,
      isPrimary: photos.length === 0,
      order: photos.length,
    };
    setPhotos((prev) => [...prev, next]);
  };

  const setPrimary = (id: string) => {
    setPhotos((prev) => prev.map((p) => ({ ...p, isPrimary: p.id === id })));
  };

  const removePhoto = (id: string) => {
    setPhotos((prev) => {
      const filtered = prev.filter((p) => p.id !== id);
      if (filtered.length > 0 && !filtered.some((p) => p.isPrimary)) {
        filtered[0] = { ...filtered[0], isPrimary: true };
      }
      return filtered.map((p, idx) => ({ ...p, order: idx }));
    });
  };

  const handleContinue = async () => {
    setErrorMsg(null);
    const parsed = onboardingMediaSchema.safeParse({
      photos,
      introVideoUrl: introVideoUrl.trim(),
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.errors[0]?.message || 'Add at least 1 profile photo');
      return;
    }

    try {
      setLoading(true);
      const res = await onboardingApi.saveMedia(parsed.data);
      setProfile(res.profile);
      router.push('/(onboarding)/interests');
    } catch (err) {
      setErrorMsg(err instanceof ApiClientError ? err.message : 'Unable to save media');
    } finally {
      setLoading(false);
    }
  };

  const slots = Array.from({ length: BRAND.maxGalleryPhotos }, (_, i) => photos[i] || null);

  return (
    <ScreenContainer scrollable>
      <OnboardingHeader step={3} totalSteps={5} title="Photos" />

      <VybeText variant="h1" style={styles.title}>
        Show your best light
      </VybeText>
      <VybeText variant="body" color="secondary" style={styles.subtitle}>
        Add 1 to 6 photos. Tap any photo to set it as your primary avatar.
      </VybeText>

      <View style={styles.grid}>
        {slots.map((photo, idx) => (
          <Pressable
            key={photo?.id || `slot_${idx}`}
            onPress={() => (photo ? setPrimary(photo.id) : void addPhotoFromLibrary())}
            style={[
              styles.slot,
              {
                backgroundColor: theme.colors.surface,
                borderColor: photo?.isPrimary ? theme.colors.primary : theme.colors.glassBorder,
              },
            ]}
          >
            {photo ? (
              <>
                <Image source={{ uri: photo.url }} style={styles.slotImage} />
                {photo.isPrimary && (
                  <View style={[styles.primaryPill, { backgroundColor: theme.colors.primary }]}>
                    <VybeText variant="micro" color="white">
                      PRIMARY
                    </VybeText>
                  </View>
                )}
                <Pressable
                  onPress={() => removePhoto(photo.id)}
                  style={styles.removeBtn}
                  hitSlop={8}
                >
                  <Ionicons name="close" size={14} color="#FFFFFF" />
                </Pressable>
              </>
            ) : (
              <View style={styles.emptySlot}>
                <Ionicons name="add" size={26} color={theme.colors.primary} />
                <VybeText variant="micro" color="muted" style={{ marginTop: 4 }}>
                  {idx === 0 ? 'MAIN' : `PHOTO ${idx + 1}`}
                </VybeText>
              </View>
            )}
          </Pressable>
        ))}
      </View>

      <VybeButton
        label="Use Curated Studio Sample (Quick Test)"
        variant="glass"
        onPress={addQuickSample}
        style={styles.sampleBtn}
      />

      <GlassCard style={styles.videoCard}>
        <VybeInput
          label="Optional Intro Video URL"
          placeholder="https://cdn.vybe.app/intro-clip.mp4"
          value={introVideoUrl}
          onChangeText={setIntroVideoUrl}
          autoCapitalize="none"
          leftIcon="videocam-outline"
          hint="Add a 5–15 second intro clip to boost profile trust."
        />
      </GlassCard>

      {errorMsg && (
        <VybeText variant="caption" color="danger" style={styles.errorText}>
          {errorMsg}
        </VybeText>
      )}

      <VybeButton
        label="Continue to Interests"
        loading={loading}
        onPress={() => void handleContinue()}
        style={styles.cta}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 6 },
  subtitle: { marginBottom: 20 },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 14,
  },
  slot: {
    width: '31.3%',
    aspectRatio: 0.78,
    borderRadius: 16,
    borderWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
  },
  slotImage: {
    width: '100%',
    height: '100%',
  },
  emptySlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryPill: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  removeBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(8, 9, 13, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleBtn: {
    marginBottom: 16,
  },
  videoCard: {
    marginBottom: 18,
  },
  errorText: { marginBottom: 12 },
  cta: { marginBottom: 20 },
});

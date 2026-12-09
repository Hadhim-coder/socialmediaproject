import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  Alert,
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import {
  GlassCard,
  ScreenContainer,
  VybeButton,
  VybeLogo,
  VybeText,
} from '../../src/components/ui';
import { authApi } from '../../src/services/auth.api';
import { useAuthStore } from '../../src/store/auth.store';
import { useTheme } from '../../src/theme/ThemeContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SLIDE_WIDTH = SCREEN_WIDTH - 40;

const ONBOARDING_SLIDES = [
  {
    id: 'social',
    badge: 'SOCIAL FEED & STORIES',
    title: 'Share moments that move your circle.',
    subtitle:
      'Curated photo carousels, 24-hour stories, and expressive short reels without the algorithmic noise.',
    icon: 'sparkles' as const,
    accent: '#8B5CF6',
  },
  {
    id: 'dating',
    badge: 'MEANINGFUL MATCHMAKING',
    title: 'Chemistry built on shared taste.',
    subtitle:
      'Verified 18+ dating discovery powered by compatibility signals, relationship intentions, and privacy-first coarse locations.',
    icon: 'heart' as const,
    accent: '#EC4899',
  },
  {
    id: 'realtime',
    badge: 'PRIVATE & REAL-TIME',
    title: 'From first spark to real conversation.',
    subtitle:
      'Encrypted-feeling 1:1 chats, voice notes, HD audio & video calls, and granular controls over who reaches you.',
    icon: 'chatbubbles' as const,
    accent: '#A78BFA',
  },
];

export default function WelcomeScreen() {
  const router = useRouter();
  const { theme } = useTheme();
  const setSession = useAuthStore((s) => s.setSession);
  const [activeIndex, setActiveIndex] = useState(0);
  const [oauthLoading, setOauthLoading] = useState<'google' | 'apple' | null>(null);
  const listRef = useRef<FlatList>(null);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / SLIDE_WIDTH);
    if (idx !== activeIndex && idx >= 0 && idx < ONBOARDING_SLIDES.length) {
      setActiveIndex(idx);
    }
  };

  const handleOAuth = async (provider: 'google' | 'apple') => {
    try {
      setOauthLoading(provider);
      const demoIdToken = `dev-${provider}-oauth-${Date.now()}`;
      const session = await authApi.oauth({
        provider,
        idToken: demoIdToken,
        email: `${provider}.member@vybe.app`,
        displayName: provider === 'google' ? 'VYBE Member' : 'Apple Member',
      });
      await setSession(session.user, session.profile, session.tokens);
      router.replace(
        (session.profile.onboardingCompleted ? '/(tabs)/home' : '/(onboarding)/dob') as never,
      );
    } catch (err) {
      Alert.alert(
        'Sign-In Unavailable',
        err instanceof Error ? err.message : 'Unable to connect to VYBE authentication service.',
      );
    } finally {
      setOauthLoading(null);
    }
  };

  return (
    <ScreenContainer scrollable>
      <View style={styles.headerRow}>
        <VybeLogo size={42} />
        <View style={styles.brandTextBlock}>
          <VybeText variant="h3" style={{ letterSpacing: 2.5 }}>
            VYBE
          </VybeText>
          <VybeText variant="caption" color="secondary">
            Connect. Discover. Feel the Vibe.
          </VybeText>
        </View>
      </View>

      {/* Editorial Carousel */}
      <View style={styles.carouselWrapper}>
        <FlatList
          ref={listRef}
          data={ONBOARDING_SLIDES}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          snapToInterval={SLIDE_WIDTH}
          decelerationRate="fast"
          renderItem={({ item }) => (
            <View style={{ width: SLIDE_WIDTH }}>
              <GlassCard style={styles.slideCard}>
                <LinearGradient
                  colors={[`${item.accent}28`, 'transparent']}
                  style={styles.slideIconOrb}
                >
                  <Ionicons name={item.icon} size={30} color={item.accent} />
                </LinearGradient>

                <VybeText variant="micro" color="brand" style={styles.slideBadge}>
                  {item.badge}
                </VybeText>
                <VybeText variant="h1" style={styles.slideTitle}>
                  {item.title}
                </VybeText>
                <VybeText variant="body" color="secondary" style={styles.slideSubtitle}>
                  {item.subtitle}
                </VybeText>
              </GlassCard>
            </View>
          )}
        />

        {/* Pagination Dots */}
        <View style={styles.dotsRow}>
          {ONBOARDING_SLIDES.map((slide, idx) => {
            const active = idx === activeIndex;
            return (
              <Pressable
                key={slide.id}
                onPress={() => listRef.current?.scrollToIndex({ index: idx, animated: true })}
                style={[
                  styles.dot,
                  {
                    width: active ? 24 : 8,
                    backgroundColor: active ? theme.colors.primary : theme.colors.surfaceElevated,
                  },
                ]}
              />
            );
          })}
        </View>
      </View>

      {/* Action Stack */}
      <View style={styles.actions}>
        <VybeButton
          label="Create VYBE Account"
          onPress={() => router.push('/(auth)/register')}
          rightIcon={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
        />

        <View style={styles.oauthRow}>
          <VybeButton
            label="Google"
            variant="glass"
            fullWidth={false}
            style={styles.oauthBtn}
            loading={oauthLoading === 'google'}
            leftIcon={<Ionicons name="logo-google" size={18} color={theme.colors.textPrimary} />}
            onPress={() => void handleOAuth('google')}
          />
          <VybeButton
            label={Platform.OS === 'ios' ? 'Apple' : 'Apple ID'}
            variant="glass"
            fullWidth={false}
            style={styles.oauthBtn}
            loading={oauthLoading === 'apple'}
            leftIcon={<Ionicons name="logo-apple" size={19} color={theme.colors.textPrimary} />}
            onPress={() => void handleOAuth('apple')}
          />
        </View>

        <Pressable onPress={() => router.push('/(auth)/login')} style={styles.loginLink}>
          <VybeText variant="body" color="secondary">
            Already on VYBE?{' '}
            <VybeText variant="bodySemiBold" color="brand">
              Sign in
            </VybeText>
          </VybeText>
        </Pressable>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 24,
  },
  brandTextBlock: {
    marginLeft: 14,
  },
  carouselWrapper: {
    flex: 1,
    justifyContent: 'center',
  },
  slideCard: {
    minHeight: 300,
    justifyContent: 'center',
  },
  slideIconOrb: {
    width: 64,
    height: 64,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  slideBadge: {
    letterSpacing: 1.4,
    marginBottom: 10,
  },
  slideTitle: {
    marginBottom: 12,
  },
  slideSubtitle: {
    lineHeight: 23,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 18,
    marginBottom: 28,
  },
  dot: {
    height: 8,
    borderRadius: 999,
  },
  actions: {
    gap: 14,
    paddingBottom: 16,
  },
  oauthRow: {
    flexDirection: 'row',
    gap: 12,
  },
  oauthBtn: {
    flex: 1,
  },
  loginLink: {
    alignItems: 'center',
    paddingVertical: 10,
  },
});

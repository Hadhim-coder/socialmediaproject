import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Image, StyleSheet, Switch, View } from 'react-native';
import {
  GlassCard,
  ScreenContainer,
  VybeButton,
  VybeChip,
  VybeText,
} from '../../src/components/ui';
import { authApi } from '../../src/services/auth.api';
import { useAuthStore } from '../../src/store/auth.store';
import { useTheme } from '../../src/theme/ThemeContext';

export default function ProfileTabScreen() {
  const router = useRouter();
  const { theme, mode, toggleTheme } = useTheme();
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clearSession = useAuthStore((s) => s.clearSession);

  const handleLogout = async () => {
    try {
      await authApi.logout(refreshToken);
    } catch {
      // Clear local session regardless
    } finally {
      await clearSession();
      router.replace('/(auth)/welcome');
    }
  };

  return (
    <ScreenContainer scrollable>
      <View style={styles.topRow}>
        <VybeText variant="h1">Profile</VybeText>
        <View style={[styles.tierPill, { backgroundColor: theme.colors.primarySoft }]}>
          <VybeText variant="micro" color="brand">
            {(user?.subscriptionTier || 'free').replace('_', ' ').toUpperCase()}
          </VybeText>
        </View>
      </View>

      {/* Profile Identity Card */}
      <GlassCard style={styles.card}>
        <View style={styles.profileHeader}>
          {profile?.avatarUrl ? (
            <Image source={{ uri: profile.avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatarPlaceholder, { backgroundColor: theme.colors.surfaceElevated }]}>
              <Ionicons name="person" size={32} color={theme.colors.textMuted} />
            </View>
          )}
          <View style={styles.identityMeta}>
            <View style={styles.nameRow}>
              <VybeText variant="h2">
                {profile?.displayName || 'VYBE Member'}
                {profile?.age ? `, ${profile.age}` : ''}
              </VybeText>
              {profile?.isVerified && (
                <Ionicons
                  name="checkmark-circle"
                  size={18}
                  color={theme.colors.primary}
                  style={{ marginLeft: 6 }}
                />
              )}
            </View>
            <VybeText variant="caption" color="secondary">
              @{profile?.username || 'username'}
              {profile?.coarseLocation?.city ? ` · ${profile.coarseLocation.city}` : ''}
            </VybeText>
          </View>
        </View>

        {profile?.bio ? (
          <VybeText variant="body" style={{ marginTop: 14 }}>
            {profile.bio}
          </VybeText>
        ) : null}

        {profile?.interests?.length ? (
          <View style={styles.chipsWrap}>
            {profile.interests.map((tag) => (
              <VybeChip key={tag} label={tag} selected />
            ))}
          </View>
        ) : null}
      </GlassCard>

      {/* Appearance & Account Controls */}
      <GlassCard style={styles.card}>
        <View style={styles.settingRow}>
          <View style={{ flex: 1 }}>
            <VybeText variant="bodySemiBold">Dark Theme</VybeText>
            <VybeText variant="caption" color="secondary">
              VYBE signature obsidian aesthetic ({mode === 'dark' ? 'On' : 'Light Mode'})
            </VybeText>
          </View>
          <Switch
            value={mode === 'dark'}
            onValueChange={toggleTheme}
            trackColor={{ false: theme.colors.surfaceElevated, true: theme.colors.primary }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View
          style={[
            styles.settingRow,
            {
              borderTopWidth: 1,
              borderTopColor: theme.colors.borderSubtle,
              paddingTop: 14,
              marginTop: 14,
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <VybeText variant="bodySemiBold">Dating Eligibility</VybeText>
            <VybeText variant="caption" color="secondary">
              {user?.isAdult ? 'Verified 18+ Adult Account' : 'Social-only (< 18)'}
            </VybeText>
          </View>
          <Ionicons
            name={user?.isAdult ? 'shield-checkmark' : 'shield-outline'}
            size={20}
            color={user?.isAdult ? theme.colors.success : theme.colors.textMuted}
          />
        </View>
      </GlassCard>

      <VybeButton
        label="Notifications & Push Settings"
        variant="secondary"
        onPress={() => router.push('/notifications' as never)}
        style={styles.actionBtn}
      />

      <VybeButton
        label="Edit Onboarding Preferences"
        variant="secondary"
        onPress={() => router.push('/(onboarding)/identity')}
        style={styles.actionBtn}
      />

      <VybeButton
        label="Sign Out"
        variant="glass"
        onPress={() => void handleLogout()}
        style={styles.logoutBtn}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    marginBottom: 18,
  },
  tierPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  card: {
    marginBottom: 16,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
  },
  avatarPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityMeta: {
    flex: 1,
    marginLeft: 14,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionBtn: {
    marginBottom: 12,
  },
  logoutBtn: {
    marginBottom: 24,
  },
});

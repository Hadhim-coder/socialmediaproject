import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { AuthTokens, ProfileSummary, UserSummary } from '@vybe/shared';
import { ThemeMode } from '../theme/tokens';

const REFRESH_TOKEN_KEY = 'vybe_refresh_token';
const THEME_MODE_KEY = 'vybe_theme_mode';

async function setSecureItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function getSecureItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function deleteSecureItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

interface PendingOtpContext {
  channel: 'email' | 'phone';
  target: string;
  purpose: 'verify_contact' | 'password_reset' | 'login';
  devOtpHint?: string;
}

interface AuthState {
  isHydrated: boolean;
  isAuthenticated: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  user: UserSummary | null;
  profile: ProfileSummary | null;
  themeMode: ThemeMode;
  pendingOtp: PendingOtpContext | null;

  hydrate: () => Promise<string | null>;
  setSession: (user: UserSummary, profile: ProfileSummary, tokens: AuthTokens) => Promise<void>;
  updateTokens: (tokens: AuthTokens) => Promise<void>;
  setUserAndProfile: (user: UserSummary, profile: ProfileSummary) => void;
  setProfile: (profile: ProfileSummary) => void;
  setPendingOtp: (ctx: PendingOtpContext | null) => void;
  setThemeMode: (mode: ThemeMode) => void;
  clearSession: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  isHydrated: false,
  isAuthenticated: false,
  accessToken: null,
  refreshToken: null,
  user: null,
  profile: null,
  themeMode: 'dark',
  pendingOtp: null,

  hydrate: async () => {
    try {
      const [storedRefresh, storedTheme] = await Promise.all([
        getSecureItem(REFRESH_TOKEN_KEY),
        AsyncStorage.getItem(THEME_MODE_KEY),
      ]);
      const themeMode: ThemeMode = storedTheme === 'light' ? 'light' : 'dark';
      set({
        refreshToken: storedRefresh,
        themeMode,
        isHydrated: true,
      });
      return storedRefresh;
    } catch {
      set({ isHydrated: true });
      return null;
    }
  },

  setSession: async (user, profile, tokens) => {
    await setSecureItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    set({
      isAuthenticated: true,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user,
      profile,
    });
  },

  updateTokens: async (tokens) => {
    await setSecureItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    set({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      isAuthenticated: true,
    });
  },

  setUserAndProfile: (user, profile) => {
    set({ user, profile, isAuthenticated: true });
  },

  setProfile: (profile) => {
    set({ profile });
  },

  setPendingOtp: (pendingOtp) => {
    set({ pendingOtp });
  },

  setThemeMode: (themeMode) => {
    set({ themeMode });
    void AsyncStorage.setItem(THEME_MODE_KEY, themeMode);
  },

  clearSession: async () => {
    await deleteSecureItem(REFRESH_TOKEN_KEY);
    set({
      isAuthenticated: false,
      accessToken: null,
      refreshToken: null,
      user: null,
      profile: null,
      pendingOtp: null,
    });
  },
}));

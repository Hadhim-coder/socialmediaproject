import React, { createContext, useContext, useMemo } from 'react';
import { darkTheme, lightTheme, ThemeMode, VybeTheme } from './tokens';
import { useAuthStore } from '../store/auth.store';

interface ThemeContextValue {
  theme: VybeTheme;
  mode: ThemeMode;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const mode = useAuthStore((s) => s.themeMode);
  const setThemeMode = useAuthStore((s) => s.setThemeMode);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: mode === 'light' ? lightTheme : darkTheme,
      mode,
      setThemeMode,
      toggleTheme: () => setThemeMode(mode === 'dark' ? 'light' : 'dark'),
    }),
    [mode, setThemeMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}

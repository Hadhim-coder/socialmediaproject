export type ThemeMode = 'dark' | 'light';

export const palette = {
  deepBlack: '#08090D',
  darkCharcoal: '#14151C',
  elevatedCharcoal: '#1C1E28',
  electricViolet: '#8B5CF6',
  violetSoft: '#A78BFA',
  premiumPink: '#EC4899',
  pinkSoft: '#F472B6',
  emerald: '#10B981',
  amber: '#F59E0B',
  crimson: '#EF4444',
  white: '#FFFFFF',
  slate50: '#F8FAFC',
  slate200: '#E2E8F0',
  slate400: '#94A3B8',
  slate500: '#64748B',
  slate700: '#334155',
  slate900: '#0F172A',
} as const;

export interface VybeTheme {
  mode: ThemeMode;
  colors: {
    canvas: string;
    surface: string;
    surfaceElevated: string;
    surfaceInput: string;
    glass: string;
    glassBorder: string;
    borderSubtle: string;
    primary: string;
    primarySoft: string;
    accent: string;
    accentSoft: string;
    textPrimary: string;
    textSecondary: string;
    textMuted: string;
    success: string;
    warning: string;
    danger: string;
    tabBarBg: string;
    skeletonBase: string;
    skeletonHighlight: string;
  };
  gradients: {
    brand: readonly [string, string];
    subtleAura: readonly [string, string];
    cardSheen: readonly [string, string];
  };
  spacing: {
    xs: number;
    sm: number;
    md: number;
    lg: number;
    xl: number;
    xxl: number;
    screenPadding: number;
  };
  radii: {
    sm: number;
    md: number;
    lg: number;
    xl: number;
    pill: number;
  };
  typography: {
    display: { fontSize: number; lineHeight: number; fontWeight: '700'; letterSpacing: number };
    h1: { fontSize: number; lineHeight: number; fontWeight: '700'; letterSpacing: number };
    h2: { fontSize: number; lineHeight: number; fontWeight: '700'; letterSpacing: number };
    h3: { fontSize: number; lineHeight: number; fontWeight: '600'; letterSpacing: number };
    body: { fontSize: number; lineHeight: number; fontWeight: '400'; letterSpacing: number };
    bodyMedium: { fontSize: number; lineHeight: number; fontWeight: '500'; letterSpacing: number };
    bodySemiBold: { fontSize: number; lineHeight: number; fontWeight: '600'; letterSpacing: number };
    caption: { fontSize: number; lineHeight: number; fontWeight: '500'; letterSpacing: number };
    micro: { fontSize: number; lineHeight: number; fontWeight: '600'; letterSpacing: number };
  };
}

const sharedLayout = {
  spacing: {
    xs: 4,
    sm: 8,
    md: 14,
    lg: 20,
    xl: 28,
    xxl: 36,
    screenPadding: 20,
  },
  radii: {
    sm: 10,
    md: 16,
    lg: 22,
    xl: 28,
    pill: 999,
  },
  typography: {
    display: { fontSize: 34, lineHeight: 40, fontWeight: '700' as const, letterSpacing: -0.9 },
    h1: { fontSize: 28, lineHeight: 34, fontWeight: '700' as const, letterSpacing: -0.6 },
    h2: { fontSize: 22, lineHeight: 28, fontWeight: '700' as const, letterSpacing: -0.4 },
    h3: { fontSize: 18, lineHeight: 24, fontWeight: '600' as const, letterSpacing: -0.2 },
    body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const, letterSpacing: 0 },
    bodyMedium: { fontSize: 15, lineHeight: 22, fontWeight: '500' as const, letterSpacing: 0 },
    bodySemiBold: { fontSize: 15, lineHeight: 22, fontWeight: '600' as const, letterSpacing: 0 },
    caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' as const, letterSpacing: 0.1 },
    micro: { fontSize: 11, lineHeight: 14, fontWeight: '600' as const, letterSpacing: 0.6 },
  },
};

export const darkTheme: VybeTheme = {
  mode: 'dark',
  colors: {
    canvas: palette.deepBlack,
    surface: palette.darkCharcoal,
    surfaceElevated: palette.elevatedCharcoal,
    surfaceInput: '#111218',
    glass: 'rgba(20, 21, 28, 0.78)',
    glassBorder: 'rgba(255, 255, 255, 0.09)',
    borderSubtle: 'rgba(255, 255, 255, 0.07)',
    primary: palette.electricViolet,
    primarySoft: 'rgba(139, 92, 246, 0.16)',
    accent: palette.premiumPink,
    accentSoft: 'rgba(236, 72, 153, 0.16)',
    textPrimary: palette.slate50,
    textSecondary: palette.slate400,
    textMuted: palette.slate500,
    success: palette.emerald,
    warning: palette.amber,
    danger: palette.crimson,
    tabBarBg: 'rgba(14, 15, 21, 0.88)',
    skeletonBase: '#191B24',
    skeletonHighlight: '#242736',
  },
  gradients: {
    brand: [palette.electricViolet, palette.premiumPink],
    subtleAura: ['rgba(139, 92, 246, 0.22)', 'rgba(236, 72, 153, 0.10)'],
    cardSheen: ['rgba(255, 255, 255, 0.06)', 'rgba(255, 255, 255, 0.01)'],
  },
  ...sharedLayout,
};

export const lightTheme: VybeTheme = {
  mode: 'light',
  colors: {
    canvas: '#F6F5FA',
    surface: '#FFFFFF',
    surfaceElevated: '#EFEDF8',
    surfaceInput: '#F9F8FD',
    glass: 'rgba(255, 255, 255, 0.84)',
    glassBorder: 'rgba(15, 23, 42, 0.08)',
    borderSubtle: 'rgba(15, 23, 42, 0.07)',
    primary: '#7C3AED',
    primarySoft: 'rgba(124, 58, 237, 0.12)',
    accent: '#DB2777',
    accentSoft: 'rgba(219, 39, 119, 0.12)',
    textPrimary: palette.slate900,
    textSecondary: '#475569',
    textMuted: palette.slate400,
    success: '#059669',
    warning: '#D97706',
    danger: '#DC2626',
    tabBarBg: 'rgba(255, 255, 255, 0.90)',
    skeletonBase: '#E9E6F2',
    skeletonHighlight: '#F4F2FA',
  },
  gradients: {
    brand: ['#7C3AED', '#DB2777'],
    subtleAura: ['rgba(124, 58, 237, 0.12)', 'rgba(219, 39, 119, 0.06)'],
    cardSheen: ['rgba(255, 255, 255, 0.9)', 'rgba(255, 255, 255, 0.5)'],
  },
  ...sharedLayout,
};

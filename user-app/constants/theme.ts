export const colors = {
  bg: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceTint: '#F0FDFA',
  ink: '#0F172A',
  inkSoft: '#475569',
  inkFaint: '#94A3B8',
  primary: '#0F766E',
  primaryDark: '#073B3A',
  primarySoft: '#CCFBF1',
  primaryMuted: '#14B8A6',
  accent: '#E2932F',
  accentSoft: '#FEF3C7',
  violet: '#6366F1',
  violetSoft: '#EEF2FF',
  coral: '#E11D48',
  coralSoft: '#FFE4E6',
  green: '#059669',
  greenSoft: '#D1FAE5',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  border: '#E2E8F0',
  borderSoft: '#F1F5F9',
  text: '#0F172A',
  background: '#F8FAFC',
  icon: '#64748B',
};

export const radius = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 30,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const shadow = {
  card: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  floating: {
    shadowColor: '#0F766E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 6,
  },
};

export const type = {
  h1: { fontSize: 26, fontWeight: '800' as const, color: colors.ink, letterSpacing: -0.5 },
  h2: { fontSize: 20, fontWeight: '800' as const, color: colors.ink, letterSpacing: -0.3 },
  h3: { fontSize: 16, fontWeight: '700' as const, color: colors.ink },
  body: { fontSize: 14, fontWeight: '500' as const, color: colors.ink },
  bodySoft: { fontSize: 13, fontWeight: '500' as const, color: colors.inkSoft },
  label: { fontSize: 12, fontWeight: '700' as const, color: colors.inkSoft },
  caption: { fontSize: 11, fontWeight: '600' as const, color: colors.inkFaint },
};

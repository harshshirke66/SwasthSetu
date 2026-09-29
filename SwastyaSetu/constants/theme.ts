export const colors = {
  bg: '#F8FAFC',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceTint: '#F0FDFA',
  ink: '#0F172A',
  inkSoft: '#475569',
  inkFaint: '#94A3B8',
  primary: '#0D9488',
  primaryDark: '#042F2E',
  primarySoft: '#CCFBF1',
  accent: '#F59E0B',
  accentSoft: '#FEF3C7',
  violet: '#6366F1',
  violetSoft: '#EEF2FF',
  coral: '#F97316',
  coralSoft: '#FFEDD5',
  green: '#10B981',
  greenSoft: '#D1FAE5',
  danger: '#EF4444',
  dangerSoft: '#FEE2E2',
  border: '#E2E8F0',
  text: '#0F172A',
  icon: '#64748B',
};

export const radius = { sm: 10, md: 16, lg: 22, xl: 30, pill: 999 };

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };

export const shadow = {
  card: { shadowColor: '#132A27', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.06, shadowRadius: 12, elevation: 2 },
  floating: { shadowColor: '#132A27', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.14, shadowRadius: 20, elevation: 6 },
};

export const type = {
  h1: { fontSize: 26, fontWeight: '800' as const, color: colors.ink, letterSpacing: -0.5 },
  h2: { fontSize: 19, fontWeight: '800' as const, color: colors.ink, letterSpacing: -0.3 },
  body: { fontSize: 14, fontWeight: '500' as const, color: colors.ink },
  bodySoft: { fontSize: 13, fontWeight: '500' as const, color: colors.inkSoft },
  label: { fontSize: 12, fontWeight: '700' as const, color: colors.inkSoft },
};
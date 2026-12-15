// Blueish Editorial Ledger Theme — Midnight Sapphire & Glacial Sky Blue
export const colors = {
  // Backgrounds
  background: '#070D18',
  surface: '#0E1729',
  surfaceLight: '#152238',
  surfaceHighlight: '#1D2E4B',

  // Primary palette - Glacial Sky Blue
  primary: '#38BDF8',
  primaryLight: '#7DD3FC',
  primaryDark: '#0284C7',
  primaryMuted: 'rgba(56, 189, 248, 0.15)',

  // Secondary palette - Cobalt Blue
  secondary: '#60A5FA',
  secondaryLight: '#93C5FD',
  secondaryDark: '#2563EB',
  secondaryMuted: 'rgba(96, 165, 250, 0.15)',

  // Accent - Seafoam Aqua
  accent: '#2DD4BF',
  accentLight: '#5EEAD4',

  // Semantic colors
  success: '#34D399',
  successLight: '#6EE7B7',
  successMuted: 'rgba(52, 211, 153, 0.14)',

  warning: '#FBBF24',
  warningLight: '#FDE68A',
  warningMuted: 'rgba(251, 191, 36, 0.14)',

  error: '#F87171',
  errorLight: '#FCA5A5',
  errorMuted: 'rgba(248, 113, 113, 0.14)',

  // Text colors
  textPrimary: '#F0F6FF',
  textSecondary: '#A5B8D4',
  textMuted: '#647A99',
  textInverse: '#06101F',

  // Border colors
  border: 'rgba(186, 214, 255, 0.10)',
  borderLight: 'rgba(186, 214, 255, 0.18)',
  borderFocus: 'rgba(56, 189, 248, 0.55)',

  // Overlay colors
  overlay: 'rgba(7, 13, 24, 0.75)',
  overlayLight: 'rgba(7, 13, 24, 0.45)',

  // Store brand colors
  amazon: '#F59E0B',
  flipkart: '#4F8BFF',
  myntra: '#FF4D79',
  nykaa: '#FC2779',
  savana: '#A78BFA',

  // Gradients (as arrays for LinearGradient)
  gradients: {
    primary: ['#7DD3FC', '#38BDF8'] as const,
    secondary: ['#60A5FA', '#3B82F6'] as const,
    success: ['#34D399', '#10B981'] as const,
    surface: ['rgba(21, 34, 56, 0.92)', 'rgba(14, 23, 41, 0.96)'] as const,
    card: ['rgba(21, 34, 56, 0.72)', 'rgba(14, 23, 41, 0.92)'] as const,
    header: ['#070D18', 'rgba(7, 13, 24, 0.85)'] as const,
  },
} as const;

export type ColorKey = keyof typeof colors;

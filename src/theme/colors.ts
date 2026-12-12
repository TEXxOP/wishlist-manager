// Editorial Ledger Theme — Warm Obsidian & Signal Chartreuse
export const colors = {
  // Backgrounds
  background: '#0B0B0A',
  surface: '#151412',
  surfaceLight: '#1F1D19',
  surfaceHighlight: '#2A2721',

  // Primary palette - Signal Chartreuse
  primary: '#C8F135',
  primaryLight: '#D8F76A',
  primaryDark: '#9EC819',
  primaryMuted: 'rgba(200, 241, 53, 0.14)',

  // Secondary palette - Burnished Amber
  secondary: '#E89B3C',
  secondaryLight: '#F4B86A',
  secondaryDark: '#C97B1E',
  secondaryMuted: 'rgba(232, 155, 60, 0.14)',

  // Accent - Warm Terracotta
  accent: '#F9735B',
  accentLight: '#FB9A88',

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
  textPrimary: '#F5F0E6',
  textSecondary: '#B3AA99',
  textMuted: '#756E62',
  textInverse: '#0B0B0A',

  // Border colors
  border: 'rgba(245, 240, 230, 0.09)',
  borderLight: 'rgba(245, 240, 230, 0.16)',
  borderFocus: 'rgba(200, 241, 53, 0.55)',

  // Overlay colors
  overlay: 'rgba(11, 11, 10, 0.72)',
  overlayLight: 'rgba(11, 11, 10, 0.42)',

  // Store brand colors
  amazon: '#F59E0B',
  flipkart: '#4F8BFF',
  myntra: '#FF4D79',

  // Gradients (as arrays for LinearGradient)
  gradients: {
    primary: ['#C8F135', '#9ED31D'] as const,
    secondary: ['#E89B3C', '#F9735B'] as const,
    success: ['#34D399', '#10B981'] as const,
    surface: ['rgba(31, 29, 25, 0.92)', 'rgba(21, 20, 18, 0.96)'] as const,
    card: ['rgba(31, 29, 25, 0.72)', 'rgba(21, 20, 18, 0.92)'] as const,
    header: ['#0B0B0A', 'rgba(11, 11, 10, 0.85)'] as const,
  },
} as const;

export type ColorKey = keyof typeof colors;

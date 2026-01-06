// Premium Dark Theme Colors
export const colors = {
  // Backgrounds
  background: '#0A0E1A',
  surface: '#141B2D',
  surfaceLight: '#1E2742',
  surfaceHighlight: '#263354',
  
  // Primary palette - Indigo
  primary: '#6366F1',
  primaryLight: '#818CF8',
  primaryDark: '#4F46E5',
  primaryMuted: 'rgba(99, 102, 241, 0.15)',
  
  // Secondary palette - Cyan
  secondary: '#22D3EE',
  secondaryLight: '#67E8F9',
  secondaryDark: '#06B6D4',
  secondaryMuted: 'rgba(34, 211, 238, 0.15)',
  
  // Accent - Purple gradient support
  accent: '#A855F7',
  accentLight: '#C084FC',
  
  // Semantic colors
  success: '#10B981',
  successLight: '#34D399',
  successMuted: 'rgba(16, 185, 129, 0.15)',
  
  warning: '#F59E0B',
  warningLight: '#FBBF24',
  warningMuted: 'rgba(245, 158, 11, 0.15)',
  
  error: '#EF4444',
  errorLight: '#F87171',
  errorMuted: 'rgba(239, 68, 68, 0.15)',
  
  // Text colors
  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
  textInverse: '#0F172A',
  
  // Border colors
  border: 'rgba(255, 255, 255, 0.08)',
  borderLight: 'rgba(255, 255, 255, 0.12)',
  borderFocus: 'rgba(99, 102, 241, 0.5)',
  
  // Overlay colors
  overlay: 'rgba(0, 0, 0, 0.5)',
  overlayLight: 'rgba(0, 0, 0, 0.3)',
  
  // Store brand colors
  amazon: '#FF9900',
  flipkart: '#2874F0',
  myntra: '#FF3F6C',
  
  // Gradients (as arrays for LinearGradient)
  gradients: {
    primary: ['#6366F1', '#A855F7'],
    secondary: ['#22D3EE', '#6366F1'],
    success: ['#10B981', '#22D3EE'],
    surface: ['rgba(30, 39, 66, 0.8)', 'rgba(20, 27, 45, 0.9)'],
    card: ['rgba(30, 39, 66, 0.6)', 'rgba(20, 27, 45, 0.8)'],
    header: ['#0A0E1A', 'rgba(10, 14, 26, 0.8)'],
  },
} as const;

export type ColorKey = keyof typeof colors;

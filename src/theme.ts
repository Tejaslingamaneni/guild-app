export const colors = {
  primary: '#2d7a4f',
  primaryLight: '#4a9e6b',
  primaryDark: '#1e5436',

  background: '#f9fafb',
  surface: '#ffffff',
  surfaceAlt: '#f3f4f6',

  text: '#111827',
  textSecondary: '#6b7280',
  textMuted: '#9ca3af',
  textInverse: '#ffffff',

  border: '#e5e7eb',
  borderFocus: '#2d7a4f',

  error: '#dc2626',
  warning: '#d97706',
  success: '#16a34a',
  info: '#2563eb',

  overlay: 'rgba(0, 0, 0, 0.5)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 4,
  md: 8,
  lg: 16,
  full: 9999,
} as const;

export const fontFamily = {
  body: 'DMSans',
  header: 'Syne',
} as const;

export const fontSize = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
} as const;

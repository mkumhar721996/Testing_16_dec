// Values copied from design-system/tokens.json (React Native cannot load tokens.css).
// Keep the names in step with the token names.
export const theme = {
  color: {
    fg: '#111827',
    fgMuted: '#4b5563',
    bg: '#ffffff',
    bgSubtle: '#f3f4f6',
    border: '#d1d5db',
    borderStrong: '#6b7280',
    primary: '#2563eb',
    onPrimary: '#ffffff',
    danger: '#b91c1c',
    dangerSubtle: '#fef2f2',
    success: '#15803d',
    successSubtle: '#f0fdf4',
    info: '#1d4ed8',
    infoSubtle: '#eff6ff',
  },
  space: { 1: 4, 2: 8, 3: 16, 4: 24, 5: 32 },
  radius: { md: 8 },
  fontSize: { sm: 14, md: 16, lg: 20, xl: 28 },
  borderWidth: 1,
  /** size-tap: every button is at least this tall (the design review flagged 32px buttons). */
  sizeTap: 44,
} as const;

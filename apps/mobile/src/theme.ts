/** Mirrors design-system/tokens.json by token name; React Native cannot load the CSS tokens. */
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
    info: '#1d4ed8',
    infoSubtle: '#eff6ff',
  },
  space: { 1: 4, 2: 8, 3: 16, 4: 24, 5: 32 },
  radius: { sm: 4, md: 8, lg: 12, full: 9999 },
  fontSize: { sm: 14, md: 16, lg: 20, xl: 28 },
  fontWeight: { regular: '400', medium: '500', bold: '600' },
  borderWidth: 1,
  size: { tap: 44, controlSm: 32, controlMd: 40 },
  opacity: { backdrop: 0.5 },
} as const;

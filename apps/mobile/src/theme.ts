/**
 * Values mirrored from design-system/tokens.css (React Native cannot load CSS variables).
 * Keep each entry in step with the token named in its comment.
 */
export const theme = {
  color: {
    bg: '#ffffff', // --color-bg
    bgSubtle: '#f3f4f6', // --color-bg-subtle
    border: '#d1d5db', // --color-border
    borderStrong: '#6b7280', // --color-border-strong
    fg: '#111827', // --color-fg
    fgMuted: '#4b5563', // --color-fg-muted
    primary: '#2563eb', // --color-primary
    onPrimary: '#ffffff', // --color-on-primary
    danger: '#b91c1c', // --color-danger
    dangerSubtle: '#fef2f2', // --color-danger-subtle
    success: '#15803d', // --color-success
    successSubtle: '#f0fdf4', // --color-success-subtle
    info: '#1d4ed8', // --color-info
    infoSubtle: '#eff6ff', // --color-info-subtle
  },
  space: { 1: 4, 2: 8, 3: 16, 4: 24 }, // --space-1..4
  radius: { md: 8, lg: 12 }, // --radius-md, --radius-lg
  fontSize: { sm: 14, lg: 20 }, // --font-size-sm, --font-size-lg
  fontWeight: { medium: '500', bold: '600' } as const, // --font-weight-medium, --font-weight-bold
  borderWidth: 1, // --border-width
  sizeTap: 44, // --size-tap
  fontFamilyMono: 'Menlo', // --font-family-mono
} as const;

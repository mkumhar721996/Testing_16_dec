// Values copied from design-system/tokens.json; the comment names the token.
export const theme = {
  color: {
    fg: '#111827', // color-fg
    fgMuted: '#4b5563', // color-fg-muted
    bg: '#ffffff', // color-bg
    bgSubtle: '#f3f4f6', // color-bg-subtle
    border: '#d1d5db', // color-border
    primary: '#2563eb', // color-primary
    onPrimary: '#ffffff', // color-on-primary
    danger: '#b91c1c', // color-danger
    dangerSubtle: '#fef2f2', // color-danger-subtle
    success: '#15803d', // color-success
    successSubtle: '#f0fdf4', // color-success-subtle
    warning: '#b45309', // color-warning
    warningSubtle: '#fffbeb', // color-warning-subtle
    info: '#1d4ed8', // color-info
    infoSubtle: '#eff6ff', // color-info-subtle
  },
  space: { 1: 4, 2: 8, 3: 16, 4: 24 }, // space-1 .. space-4
  radius: { md: 8 }, // radius-md
  fontSize: { sm: 14, md: 16, lg: 20, xl: 28 }, // font-size-sm .. font-size-xl
  fontWeight: { medium: '500', bold: '600' }, // font-weight-medium, font-weight-bold
  size: { tap: 44 }, // size-tap
} as const;

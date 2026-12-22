// React Native cannot read CSS variables, so these mirror design-system/tokens.css by token name.
export const theme = {
  colorFg: '#111827', // --color-fg
  colorFgMuted: '#4b5563', // --color-fg-muted
  colorBg: '#ffffff', // --color-bg
  colorBgSubtle: '#f3f4f6', // --color-bg-subtle
  colorBorder: '#d1d5db', // --color-border
  colorBorderStrong: '#6b7280', // --color-border-strong
  colorPrimary: '#2563eb', // --color-primary
  colorOnPrimary: '#ffffff', // --color-on-primary
  colorDanger: '#b91c1c', // --color-danger
  colorDangerSubtle: '#fef2f2', // --color-danger-subtle
  colorSuccess: '#15803d', // --color-success
  colorSuccessSubtle: '#f0fdf4', // --color-success-subtle
  colorWarning: '#b45309', // --color-warning
  colorWarningSubtle: '#fffbeb', // --color-warning-subtle
  colorInfo: '#1d4ed8', // --color-info
  colorInfoSubtle: '#eff6ff', // --color-info-subtle
  space1: 4, // --space-1
  space2: 8, // --space-2
  space3: 16, // --space-3
  space4: 24, // --space-4
  radiusMd: 8, // --radius-md
  radiusLg: 12, // --radius-lg
  radiusFull: 9999, // --radius-full
  fontSizeSm: 14, // --font-size-sm
  fontSizeMd: 16, // --font-size-md
  fontSizeLg: 20, // --font-size-lg
  fontSizeXl: 28, // --font-size-xl
  fontWeightMedium: '500' as const, // --font-weight-medium
  fontWeightBold: '600' as const, // --font-weight-bold
  borderWidth: 1, // --border-width
  sizeTap: 44, // --size-tap
  sizeControlMd: 40, // --size-control-md
  opacityDisabled: 0.5, // --opacity-disabled
};

export const badgeColors: Record<string, { bg: string; fg: string }> = {
  Severe: { bg: theme.colorDangerSubtle, fg: theme.colorDanger },
  Moderate: { bg: theme.colorWarningSubtle, fg: theme.colorWarning },
  Active: { bg: theme.colorWarningSubtle, fg: theme.colorWarning },
  Managed: { bg: theme.colorInfoSubtle, fg: theme.colorInfo },
  Resolved: { bg: theme.colorSuccessSubtle, fg: theme.colorSuccess },
};

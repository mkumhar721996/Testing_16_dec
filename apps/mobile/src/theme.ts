// Values copied from design-system/tokens.json (token name in the trailing comment).
export const theme = {
  color: {
    fg: '#111827', // color-fg
    fgMuted: '#4b5563', // color-fg-muted
    bg: '#ffffff', // color-bg
    bgSubtle: '#f3f4f6', // color-bg-subtle
    border: '#d1d5db', // color-border
    primary: '#2563eb', // color-primary
    infoSubtle: '#eff6ff', // color-info-subtle
    success: '#15803d', // color-success
    warning: '#b45309', // color-warning
    danger: '#b91c1c', // color-danger
    dangerSubtle: '#fef2f2', // color-danger-subtle
  },
  space: { 1: 4, 2: 8, 3: 16, 4: 24 }, // space-1..4
  radius: { md: 8 }, // radius-md
  fontSize: { sm: 14, md: 16, lg: 20, xl: 28 }, // font-size-sm..xl
  fontWeight: { bold: '600' as const }, // font-weight-bold
  borderWidth: 1, // border-width
  borderWidthThick: 2, // border-width-thick
  controlLg: 48, // size-control-lg, the minimum touch target
};

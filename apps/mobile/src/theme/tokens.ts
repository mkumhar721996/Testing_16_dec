/**
 * Mirror of the values in design-system/tokens.json that the app uses, keyed by token name.
 * React Native cannot load CSS or files outside the app root, so they are copied here.
 */
export const tokens = {
  'color-fg': '#111827',
  'color-fg-muted': '#4b5563',
  'color-bg': '#ffffff',
  'color-bg-subtle': '#f3f4f6',
  'color-border': '#d1d5db',
  'color-border-strong': '#6b7280',
  'color-primary': '#2563eb',
  'color-danger': '#b91c1c',
  'color-danger-subtle': '#fef2f2',
  'color-info': '#1d4ed8',
  'color-info-subtle': '#eff6ff',
  'space-1': 4,
  'space-2': 8,
  'space-3': 16,
  'space-4': 24,
  'radius-md': 8,
  'font-size-sm': 14,
  'font-size-md': 16,
  'font-size-lg': 20,
  'font-size-xl': 28,
  'font-weight-medium': '500',
  'font-weight-bold': '600',
  'border-width': 1,
  'size-tap': 44,
  'size-control-lg': 48,
  'opacity-backdrop': 0.5,
} as const;

import tokens from '../../../design-system/tokens.json';

type Token = { $value: unknown };
const all = tokens as unknown as Record<string, Token>;

function lookup(name: string): unknown {
  const token = all[name];
  if (!token) throw new Error(`Unknown design token: ${name}`);
  return token.$value;
}

/** A colour token as its hex value. */
const color = (name: string): string => (lookup(name) as { hex: string }).hex;
/** A dimension token as a number of dp. */
const size = (name: string): number => (lookup(name) as { value: number }).value;

/** Values from `design-system/tokens.json`, by token name. */
export const theme = {
  color: {
    fg: color('color-fg'),
    fgMuted: color('color-fg-muted'),
    bg: color('color-bg'),
    bgSubtle: color('color-bg-subtle'),
    border: color('color-border'),
    borderStrong: color('color-border-strong'),
    primary: color('color-primary'),
    onPrimary: color('color-on-primary'),
    success: color('color-success'),
    successSubtle: color('color-success-subtle'),
    danger: color('color-danger'),
    dangerSubtle: color('color-danger-subtle'),
    warning: color('color-warning'),
    warningSubtle: color('color-warning-subtle'),
    info: color('color-info'),
    infoSubtle: color('color-info-subtle'),
  },
  space: {
    1: size('space-1'),
    2: size('space-2'),
    3: size('space-3'),
    4: size('space-4'),
  },
  radius: { md: size('radius-md'), full: size('radius-full') },
  fontSize: {
    sm: size('font-size-sm'),
    md: size('font-size-md'),
    lg: size('font-size-lg'),
    xl: size('font-size-xl'),
  },
  borderWidth: size('border-width'),
  borderWidthThick: size('border-width-thick'),
  sizeTap: size('size-tap'),
  sizeControlLg: size('size-control-lg'),
  opacityDisabled: lookup('opacity-disabled') as number,
} as const;

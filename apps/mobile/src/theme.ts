import tokens from '../../../design-system/tokens.json';

type Token = { $value: { hex?: string; value?: number } };
const all = tokens as unknown as Record<string, Token>;

const color = (name: string): string => all[name].$value.hex as string;
const px = (name: string): number => all[name].$value.value as number;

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
    danger: color('color-danger'),
    dangerSubtle: color('color-danger-subtle'),
    success: color('color-success'),
    successSubtle: color('color-success-subtle'),
  },
  space: { s1: px('space-1'), s2: px('space-2'), s3: px('space-3'), s4: px('space-4') },
  radius: { sm: px('radius-sm'), md: px('radius-md'), lg: px('radius-lg') },
  fontSize: { sm: px('font-size-sm'), md: px('font-size-md'), xl: px('font-size-xl') },
};

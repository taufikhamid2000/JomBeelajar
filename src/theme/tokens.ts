type Tint = { bg: string; fg: string };

export type Palette = {
  sky: string;
  bg: string;
  card: string;
  /** Slightly raised/recessed fill for inputs and tiles on a card. */
  fill: string;
  /** Hairline separators. */
  border: string;
  /** The thick divider between full-width cards. */
  divider: string;
  text: string;
  textMuted: string;
  textFaint: string;
  primary: string;
  primaryFg: string;
  /** Primary used as text/icon colour. */
  primaryText: string;
  /** Soft primary tint: empty-state circles, selected rows. */
  primarySoft: string;
  primarySoftFg: string;
  /** Focus ring halo around inputs (drawn as a spread shadow). */
  ring: string;
  accent: string;
  accentFg: string;
  /** Soft accent tint for "getting close" badges. */
  accentSoft: string;
  accentSoftFg: string;
  danger: string;
  dangerFg: string;
  /** Soft danger tint (focus ring on an invalid field). */
  dangerSoft: string;
  /** Open, saved, done. Text-safe on bg and card. */
  success: string;
  chipSelectedBg: string;
  chipSelectedFg: string;
  tabBar: string;
  overlay: string;
  /** Skeleton placeholder fill. */
  skeleton: string;
  /** The one focal card per screen (Card tone="hero"): a soft primary tint. */
  heroBg: string;
  /**
   * Light theme lifts cards with a soft shadow; on dark, shadows vanish, so
   * cards get a hairline border instead (see `elevation()`).
   */
  elevation: 'shadow' | 'border';
  tiles: Tint[];
};

export const dark: Palette = {
  sky: '#241f0e',
  bg: '#15130c',
  card: '#211e14',
  fill: '#1b1810',
  border: '#443d28',
  divider: '#0e0c07',
  text: '#f8f5ea',
  textMuted: '#d5ceb8',
  textFaint: '#b0a88f',
  primary: '#eab308',
  primaryFg: '#000000',
  primaryText: '#fde047',
  primarySoft: '#453707',
  primarySoftFg: '#fef08a',
  ring: 'rgba(253,224,71,0.35)',
  accent: '#7dd3fc',
  accentFg: '#04202e',
  accentSoft: '#123c52',
  accentSoftFg: '#bae6fd',
  danger: '#fca5a5',
  dangerFg: '#2b0505',
  dangerSoft: '#4c1a1a',
  success: '#86d48a',
  chipSelectedBg: '#f8f5ea',
  chipSelectedFg: '#15130c',
  tabBar: '#1b1810',
  overlay: 'rgba(0,0,0,0.55)',
  skeleton: '#332e1e',
  heroBg: '#2e270f',
  elevation: 'border',
  tiles: [
    { bg: '#134e4a', fg: '#99f6e4' },
    { bg: '#4a3a0c', fg: '#fde68a' },
    { bg: '#1e3a5f', fg: '#bfdbfe' },
    { bg: '#4a1d4f', fg: '#f5d0fe' },
    { bg: '#4c1d2b', fg: '#fecdd3' },
    { bg: '#2d3f1f', fg: '#d9f99d' },
  ],
};

export const light: Palette = {
  sky: '#fffbea',
  bg: '#faf8f0',
  card: '#ffffff',
  fill: '#f6f2e4',
  border: '#e6dfc8',
  divider: '#efe9d6',
  text: '#1f1b0f',
  textMuted: '#544d38',
  textFaint: '#6e664e',
  primary: '#eab308',
  primaryFg: '#000000',
  primaryText: '#854d0e',
  primarySoft: '#fef9c3',
  primarySoftFg: '#713f12',
  ring: 'rgba(161,98,7,0.3)',
  accent: '#075985',
  accentFg: '#ffffff',
  accentSoft: '#e0f2fe',
  accentSoftFg: '#075985',
  danger: '#b91c1c',
  dangerFg: '#ffffff',
  dangerSoft: '#fee2e2',
  success: '#1f7237',
  chipSelectedBg: '#1f1b0f',
  chipSelectedFg: '#ffffff',
  tabBar: '#ffffff',
  overlay: 'rgba(31,27,15,0.45)',
  skeleton: '#efe9d6',
  heroBg: '#fffbe6',
  elevation: 'shadow',
  tiles: [
    { bg: '#ccfbf1', fg: '#115e59' },
    { bg: '#fef3c7', fg: '#92400e' },
    { bg: '#dbeafe', fg: '#1e40af' },
    { bg: '#fae8ff', fg: '#86198f' },
    { bg: '#ffe4e6', fg: '#9f1239' },
    { bg: '#ecfccb', fg: '#3f6212' },
  ],
};

/*
 * Scale and rhythm (DESIGN.md "Scale"). A 4px grid. The numbers follow SEEK's
 * open-source Braid tokens (MIT); colours are JomBeelajar's own: warm paper and one yellow accent
 * (always with black on top; `primaryText` is the readable shade for text). Waiting states are blue
 * and danger is red, so neither reads as the brand.
 */

/** Spacing. Screen gutter is `lg` on phones, `xl` from tablet width (see useLayout). */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48, huge: 64 } as const;

/**
 * Corner radius, one rule: controls (inputs, buttons) `md`, panels inside a card `panel`,
 * cards, banners, sheets and dialogs `lg`, chips and bars `pill`.
 */
export const radius = { sm: 4, md: 12, panel: 14, lg: 20, xl: 24, pill: 999 } as const;

export type TextSize = 'large' | 'standard' | 'small' | 'xsmall';
type Metric = { fontSize: number; lineHeight: number };

/** Body text sizes with line heights of about 1.4–1.5×. */
export const text: Record<TextSize, Metric> = {
  large: { fontSize: 18, lineHeight: 26 },
  standard: { fontSize: 16, lineHeight: 24 },
  small: { fontSize: 14, lineHeight: 20 },
  xsmall: { fontSize: 12, lineHeight: 18 },
};

export type HeadingLevel = 1 | 2 | 3 | 4;
/** Heading sizes: phone, and tablet (>= TABLET wide). */
export const heading: Record<HeadingLevel, { phone: Metric; tablet: Metric }> = {
  1: { phone: { fontSize: 28, lineHeight: 36 }, tablet: { fontSize: 36, lineHeight: 44 } },
  2: { phone: { fontSize: 24, lineHeight: 32 }, tablet: { fontSize: 30, lineHeight: 38 } },
  3: { phone: { fontSize: 22, lineHeight: 28 }, tablet: { fontSize: 24, lineHeight: 32 } },
  4: { phone: { fontSize: 20, lineHeight: 28 }, tablet: { fontSize: 20, lineHeight: 28 } },
};

/**
 * Amounts set on their own: the screen's one focal number (`hero`) and secondary
 * stats (`large`). Always tabular; used on their own.
 */
export const figure = {
  hero: { phone: { fontSize: 40, lineHeight: 48 }, tablet: { fontSize: 48, lineHeight: 56 } },
  large: { phone: { fontSize: 24, lineHeight: 32 }, tablet: { fontSize: 28, lineHeight: 36 } },
} as const;
export type FigureSize = keyof typeof figure;

/** The only three font weights in the app. */
export const weight = { regular: '400', semibold: '600', bold: '700' } as const;
export type Weight = keyof typeof weight;

/** Two-layer soft shadows, neutral at 8% alpha. Applied only where Palette.elevation is 'shadow'. */
const SHADOW = 'rgba(70,55,10,0.08)';
export const shadow = {
  small: `0px 0px 0px 1px ${SHADOW}, 0px 5px 14px -6px ${SHADOW}`,
  medium: `0px 0px 8px 0px ${SHADOW}, 0px 8px 16px -4px ${SHADOW}`,
  large: `0px 0px 12px 0px ${SHADOW}, 0px 12px 24px -6px ${SHADOW}`,
} as const;
export type ShadowLevel = keyof typeof shadow;

/**
 * Raised-surface style: a soft shadow on light, a hairline border on dark.
 * `boxShadow` works on web and on the new architecture (always on in SDK 58).
 */
export function elevation(colors: Palette, level: ShadowLevel = 'small') {
  return colors.elevation === 'shadow'
    ? { boxShadow: shadow[level] }
    : { borderWidth: 1, borderColor: colors.border };
}

/** Motion: `fast` for opacity/transform changes; `pressScale` for anything tappable. */
export const motion = { fast: 125, standard: 200, pressScale: 0.95 } as const;

/** Minimum tap target, and the standard control (button, input) height. */
export const TAP = 48;
export const MAX_WIDTH = 720;
/** Width from which the tablet gutter and heading sizes apply. */
export const TABLET = 768;
/** Width from which the bottom tabs become a sidebar (laptops and wide tablets). */
export const SIDEBAR = 1024;
export const SIDEBAR_WIDTH = 248;

/** Room for a second column on the dashboard and an illustrated public spread. */
export const DASHBOARD_WIDTH = 1168;
export const SPREAD_WIDTH = 1440;
export const SPLIT = 920;

export const display = {
  face: 'PlusJakartaExtraBold',
  brand: { fontSize: 24, lineHeight: 32, letterSpacing: -1 },
  title: { fontSize: 40, lineHeight: 52, letterSpacing: -1.6 },
  label: { ...text.xsmall, letterSpacing: 1.5 },
} as const;

/** Fixed inks in the skyline, miniature device and illustrated balance panel. */
export const ink = {
  sun: '#fff7d1',
  surface: '#eab308',
  onSurface: '#000000',
  muted: '#3a2c00',
  track: '#b98a00',
  warning: '#3a2c00',
  edge: '#5c5438',
  glass: '#141109',
  deviceShadow: '0px 24px 44px -8px rgba(70,55,10,0.36), 0px 4px 8px rgba(70,55,10,0.15)',
} as const;

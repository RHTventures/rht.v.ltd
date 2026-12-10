import type { BrandThemeConfig, GlobalThemeSettings } from '../../types/cms';
import { resolveBrandCssVariables } from '../../utils/ecosystem';

/**
 * Relay Brand Master Template Defaults (used ONLY when a brand omits explicit theme fields).
 * Every operating brand preserves its own isolated background, surface, accent, text, font, and radius.
 */
export const RELAY_DEFAULT_BG = '#0B0B0D';
export const RELAY_DEFAULT_SURFACE = '#141418';
export const RELAY_DEFAULT_SURFACE_ELEVATED = '#1C1C22';
export const RELAY_DEFAULT_ACCENT = '#C6F432';
export const RELAY_DEFAULT_TEXT = '#F5F6F8';
export const RELAY_DEFAULT_MUTED = '#9CA3AF';
export const RELAY_DEFAULT_DISPLAY_FONT = 'Outfit';
export const RELAY_DEFAULT_BODY_FONT = 'Outfit';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface ResolvedRelayTheme {
  isLight: boolean;
  bg: string;
  surface: string;
  surfaceElevated: string;
  accent: string;
  accentText: string;
  onAccent: string;
  text: string;
  muted: string;
  border: string;
  borderStrong: string;
  glassBg: string;
  glassBorder: string;
  glassHighlight: string;
  streamGlow: string;
  displayFont: string;
  bodyFont: string;
  radius: number;
  cssVars: Record<string, string>;
}

/**
 * Parses a #RGB, #RRGGBB, or rgb(r, g, b) color string into 0-255 channels.
 */
export function parseColorToRgb(input: string | undefined | null): RgbColor | null {
  if (!input) return null;
  const trimmed = input.trim();
  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(trimmed);
  if (hexMatch) {
    const raw = hexMatch[1];
    if (raw.length === 3) {
      return {
        r: parseInt(raw[0] + raw[0], 16),
        g: parseInt(raw[1] + raw[1], 16),
        b: parseInt(raw[2] + raw[2], 16),
      };
    }
    return {
      r: parseInt(raw.slice(0, 2), 16),
      g: parseInt(raw.slice(2, 4), 16),
      b: parseInt(raw.slice(4, 6), 16),
    };
  }

  const rgbMatch = /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i.exec(trimmed);
  if (rgbMatch) {
    return {
      r: Math.max(0, Math.min(255, Number(rgbMatch[1]))),
      g: Math.max(0, Math.min(255, Number(rgbMatch[2]))),
      b: Math.max(0, Math.min(255, Number(rgbMatch[3]))),
    };
  }
  return null;
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function mixRgb(a: RgbColor, b: RgbColor, weightB: number): RgbColor {
  const t = Math.max(0, Math.min(1, weightB));
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

/**
 * WCAG 2.1 relative luminance in [0, 1].
 */
export function getRelativeLuminance(rgb: RgbColor): number {
  const channel = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

/**
 * WCAG 2.1 contrast ratio in [1, 21].
 */
export function getContrastRatio(a: RgbColor, b: RgbColor): number {
  const l1 = getRelativeLuminance(a);
  const l2 = getRelativeLuminance(b);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Adjusts a color toward white (for dark canvases) or near-black (for light canvases)
 * until it meets the target WCAG contrast ratio against `againstRgb`.
 */
export function ensureReadableColor(
  colorRgb: RgbColor,
  againstRgb: RgbColor,
  minContrast = 4.5,
  preferLighten?: boolean
): RgbColor {
  if (getContrastRatio(colorRgb, againstRgb) >= minContrast) {
    return colorRgb;
  }
  const bgLum = getRelativeLuminance(againstRgb);
  const lighten = preferLighten ?? bgLum < 0.42;
  const target: RgbColor = lighten ? { r: 248, g: 249, b: 251 } : { r: 11, g: 11, b: 13 };

  let low = 0;
  let high = 1;
  let best = target;
  for (let i = 0; i < 14; i += 1) {
    const mid = (low + high) / 2;
    const candidate = mixRgb(colorRgb, target, mid);
    if (getContrastRatio(candidate, againstRgb) >= minContrast) {
      best = candidate;
      high = mid;
    } else {
      low = mid;
    }
  }
  return best;
}

/**
 * Resolves each operating brand's isolated color system, typography, and border radius
 * on the Relay brand master template, with automatic WCAG AA contrast protection.
 */
export function resolveRelayTheme(
  brandTheme: Partial<BrandThemeConfig> | undefined,
  globalTheme: GlobalThemeSettings
): ResolvedRelayTheme {
  const baseVars = resolveBrandCssVariables(brandTheme, globalTheme);

  const bgRgb = parseColorToRgb(brandTheme?.background) || parseColorToRgb(RELAY_DEFAULT_BG)!;
  const bg = rgbToHex(bgRgb);
  const isLight = getRelativeLuminance(bgRgb) > 0.42;

  const fallbackSurfaceRgb = isLight
    ? mixRgb(bgRgb, { r: 0, g: 0, b: 0 }, 0.04)
    : mixRgb(bgRgb, { r: 255, g: 255, b: 255 }, 0.055);
  const surfaceRgb = parseColorToRgb(brandTheme?.surface) || fallbackSurfaceRgb;
  const surface = rgbToHex(surfaceRgb);

  const surfaceElevatedRgb = isLight
    ? mixRgb(surfaceRgb, { r: 0, g: 0, b: 0 }, 0.04)
    : mixRgb(surfaceRgb, { r: 255, g: 255, b: 255 }, 0.06);
  const surfaceElevated = rgbToHex(surfaceElevatedRgb);

  const rawAccentRgb = parseColorToRgb(brandTheme?.accent) || parseColorToRgb(RELAY_DEFAULT_ACCENT)!;
  // Ensure the brand accent itself stays visibly distinct from the background canvas
  const accentRgb = ensureReadableColor(rawAccentRgb, bgRgb, 3.2, !isLight);
  const accent = rgbToHex(accentRgb);

  // Accent text color guaranteed >= 4.5:1 AA contrast against both page bg and surface cards
  const accentTextOnSurface = ensureReadableColor(accentRgb, surfaceRgb, 4.6, !isLight);
  const accentTextRgb = ensureReadableColor(accentTextOnSurface, bgRgb, 4.6, !isLight);
  const accentText = rgbToHex(accentTextRgb);

  // Foreground on solid accent plates/buttons: choose dark or crisp white whichever has higher contrast
  const darkInk: RgbColor = { r: 11, g: 11, b: 13 };
  const lightInk: RgbColor = { r: 255, g: 255, b: 255 };
  const onAccent =
    getContrastRatio(darkInk, accentRgb) >= getContrastRatio(lightInk, accentRgb)
      ? '#0B0B0D'
      : '#FFFFFF';

  const rawTextRgb =
    parseColorToRgb(brandTheme?.text) ||
    (isLight ? { r: 17, g: 19, b: 24 } : parseColorToRgb(RELAY_DEFAULT_TEXT)!);
  const textRgb = ensureReadableColor(rawTextRgb, bgRgb, 7.0, !isLight);
  const text = rgbToHex(textRgb);

  const rawMutedRgb =
    parseColorToRgb(brandTheme?.mutedText) ||
    (isLight ? { r: 82, g: 88, b: 102 } : parseColorToRgb(RELAY_DEFAULT_MUTED)!);
  const mutedRgb = ensureReadableColor(rawMutedRgb, surfaceRgb, 4.6, !isLight);
  const muted = rgbToHex(mutedRgb);

  // Brand-neutral smoked glass surfaces & subtle accent-kissed specular highlights
  const border = isLight ? 'rgba(15, 23, 42, 0.12)' : 'rgba(255, 255, 255, 0.10)';
  const borderStrong = isLight ? 'rgba(15, 23, 42, 0.22)' : 'rgba(255, 255, 255, 0.18)';
  const glassBg = `rgba(${Math.round(surfaceRgb.r)}, ${Math.round(surfaceRgb.g)}, ${Math.round(surfaceRgb.b)}, ${isLight ? 0.78 : 0.72})`;
  const glassBorder = isLight ? 'rgba(15, 23, 42, 0.16)' : 'rgba(255, 255, 255, 0.14)';
  const glassHighlight = isLight
    ? `linear-gradient(135deg, rgba(255, 255, 255, 0.65) 0%, rgba(${Math.round(accentRgb.r)}, ${Math.round(accentRgb.g)}, ${Math.round(accentRgb.b)}, 0.08) 52%, rgba(255, 255, 255, 0) 100%)`
    : `linear-gradient(135deg, rgba(255, 255, 255, 0.10) 0%, rgba(${Math.round(accentRgb.r)}, ${Math.round(accentRgb.g)}, ${Math.round(accentRgb.b)}, 0.08) 48%, rgba(255, 255, 255, 0) 100%)`;
  const streamGlow = `rgba(${Math.round(accentRgb.r)}, ${Math.round(accentRgb.g)}, ${Math.round(accentRgb.b)}, ${isLight ? 0.26 : 0.36})`;

  // Enforce Outfit as the master website font across all operating brand pages
  const displayFont = `'${RELAY_DEFAULT_DISPLAY_FONT}', system-ui, sans-serif`;
  const bodyFont = `'${RELAY_DEFAULT_BODY_FONT}', system-ui, sans-serif`;

  const radius =
    typeof brandTheme?.borderRadius === 'number' && Number.isFinite(brandTheme.borderRadius)
      ? Math.max(0, Math.min(28, brandTheme.borderRadius))
      : 12;

  const cssVars: Record<string, string> = {
    ...baseVars,
    '--brand-bg': bg,
    '--brand-surface': surface,
    '--brand-accent': accent,
    '--brand-text': text,
    '--brand-muted': muted,
    '--brand-display-font': displayFont,
    '--brand-body-font': bodyFont,
    '--brand-radius': `${radius}px`,
    '--relay-bg': bg,
    '--relay-surface': surface,
    '--relay-surface-elevated': surfaceElevated,
    '--relay-accent': accent,
    '--relay-accent-text': accentText,
    '--relay-accent-soft': `rgba(${Math.round(accentRgb.r)}, ${Math.round(accentRgb.g)}, ${Math.round(accentRgb.b)}, ${isLight ? 0.14 : 0.16})`,
    '--relay-on-accent': onAccent,
    '--relay-text': text,
    '--relay-muted': muted,
    '--relay-border': border,
    '--relay-border-strong': borderStrong,
    '--relay-glass': glassBg,
    '--relay-glass-border': glassBorder,
    '--relay-glass-highlight': glassHighlight,
    '--relay-stream-glow': streamGlow,
    '--relay-radius': `${radius}px`,
    '--relay-radius-lg': `${Math.min(32, radius + 8)}px`,
    '--relay-display-font': displayFont,
    '--relay-body-font': bodyFont,
  };

  return {
    isLight,
    bg,
    surface,
    surfaceElevated,
    accent,
    accentText,
    onAccent,
    text,
    muted,
    border,
    borderStrong,
    glassBg,
    glassBorder,
    glassHighlight,
    streamGlow,
    displayFont,
    bodyFont,
    radius,
    cssVars,
  };
}

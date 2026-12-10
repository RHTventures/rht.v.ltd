import type { BrandEntity } from '../../types/cms';

export interface FlowingMenuItem {
  text: string;
  link?: string;
  image?: string;
  marquee?: string;
  meta?: string;
}

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/**
 * Safely wraps a marquee scroll offset inside `[-partWidth, 0)` for seamless looping.
 */
export function wrapMarqueeOffset(x: number, partWidth: number): number {
  if (partWidth <= 0 || !Number.isFinite(x)) return 0;
  return (((x % partWidth) + partWidth) % partWidth) - partWidth;
}

/**
 * Computes the magnetic vertical lean of the gliding band toward cursor Y inside a row.
 */
export function computeMagneticLean(
  cursorY: number | null,
  rowTop: number,
  rowHeight: number,
  magnet: number,
  reducedMotion: boolean
): number {
  if (cursorY === null || reducedMotion || rowHeight <= 0) return 0;
  const maxLean = rowHeight * 0.3;
  return clamp((cursorY - (rowTop + rowHeight / 2)) * clamp(magnet, 0, 1), -maxLean, maxLean);
}

/**
 * Computes the desktop container height for the operating brands FlowingMenu.
 * Matches the requested 600px height for 4 brands (150px/row) and scales cleanly
 * if more or fewer brands are published in Admin CMS.
 */
export function computeFlowingMenuHeight(brandCount: number): number {
  const safeCount = Math.max(1, brandCount);
  if (safeCount === 4) return 600;
  return clamp(safeCount * 150, 360, 1050);
}

/**
 * Escapes quotes and backslashes for safe CSS `url("...")` wrapping.
 */
export function toCssBackgroundUrl(url: string | undefined | null): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  return `url("${trimmed.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}")`;
}

/**
 * Maps published CMS operating brands into FlowingMenu items preserving sortOrder.
 */
export function mapBrandsToFlowingMenuItems(brands: BrandEntity[]): FlowingMenuItem[] {
  return brands
    .filter((brand) => brand.status === 'published')
    .slice()
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((brand) => ({
      text: brand.name,
      link: `/ventures/brands/${brand.slug}`,
      image: brand.coverImageUrl || brand.logoUrl || undefined,
      marquee: brand.name,
    }));
}

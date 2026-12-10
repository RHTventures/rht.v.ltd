import type { BrandPageLayoutId } from '../../types/cms';

export interface BrandPageLayoutMeta {
  id: BrandPageLayoutId;
  label: string;
  shortLabel: string;
  badge: string;
  description: string;
  savedFeatures: string[];
  includesLightStream: boolean;
  includesPreloader: boolean;
  includesKineticPlate: boolean;
}

export const DEFAULT_BRAND_PAGE_LAYOUT: BrandPageLayoutId = 'relay-lightstream';

export const BRAND_PAGE_LAYOUTS: readonly BrandPageLayoutMeta[] = [
  {
    id: 'relay-lightstream',
    label: 'Relay Volumetric Light Stream',
    shortLabel: 'Relay Light Stream',
    badge: 'Saved Default Preset',
    description:
      'The complete flagship brand experience with flowing volumetric light-ray stream, counting-ring preloader, 3D tilting smoked-glass workflow hero, mid-page unfolding logo plate, and draggable telemetry meter.',
    savedFeatures: [
      'Full volumetric flowing LightStream canvas',
      'Counting-ring preloader folding into logo',
      '3D tilting glass hero & capability rail',
      'Unfolding solid-accent BrandLogoPlate',
      'Draggable milestone meter & live KPI chart',
      'Blur-to-sharp scroll reveals & split CTA',
    ],
    includesLightStream: true,
    includesPreloader: true,
    includesKineticPlate: true,
  },
  {
    id: 'editorial-monolith',
    label: 'Editorial Showcase',
    shortLabel: 'Editorial Showcase',
    badge: 'Architectural Layout',
    description:
      'Structured architectural brand showcase with isolated palette, wide cover presentation, numbered offerings grid, live telemetry chart, story blocks, media gallery, and executive contact footer.',
    savedFeatures: [
      'Full-width cover showcase hero',
      'Numbered offerings & capabilities grid',
      'Live VentureGrowthChart telemetry panel',
      'Story, Mission & Vision architectural columns',
      'Visual archive lightbox & linked initiatives',
    ],
    includesLightStream: false,
    includesPreloader: false,
    includesKineticPlate: false,
  },
  {
    id: 'minimal-dossier',
    label: 'Executive Dossier',
    shortLabel: 'Executive Dossier',
    badge: 'Focused Brief',
    description:
      'High-clarity single-column institutional brief engineered for quick partner due diligence—positioning, mission & vision, capability ledger, KPI chart, and direct contact channel.',
    savedFeatures: [
      'Compact institutional header & thesis brief',
      'Structured capability ledger table',
      'Clean KPI growth trajectory view',
      'Direct website & executive email strip',
    ],
    includesLightStream: false,
    includesPreloader: false,
    includesKineticPlate: false,
  },
] as const;

const VALID_LAYOUT_IDS = new Set<string>(BRAND_PAGE_LAYOUTS.map((l) => l.id));

export function isValidBrandPageLayout(value: unknown): value is BrandPageLayoutId {
  return typeof value === 'string' && VALID_LAYOUT_IDS.has(value);
}

export function resolveBrandPageLayout(layout?: string | null): BrandPageLayoutId {
  if (isValidBrandPageLayout(layout)) {
    return layout;
  }
  return DEFAULT_BRAND_PAGE_LAYOUT;
}

export function getBrandPageLayoutMeta(layout?: string | null): BrandPageLayoutMeta {
  const id = resolveBrandPageLayout(layout);
  return (
    BRAND_PAGE_LAYOUTS.find((item) => item.id === id) || BRAND_PAGE_LAYOUTS[0]
  );
}

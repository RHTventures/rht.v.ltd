import type {
  BrandEntity,
  BrandMetric,
  BrandThemeConfig,
  GlobalThemeSettings,
  NavigationItem,
  StaffRole,
} from '../types/cms';

export type AdminPermission =
  | 'overview:read'
  | 'pages:write'
  | 'portfolio:write'
  | 'corporate:write'
  | 'brands:write'
  | 'projects:write'
  | 'media:write'
  | 'theme:write'
  | 'navigation:write'
  | 'seo:write'
  | 'enquiries:manage'
  | 'users:manage'
  | 'settings:write'
  | 'revisions:restore'
  | 'calendar:manage';

const ROLE_PERMISSIONS: Record<StaffRole, AdminPermission[]> = {
  super_admin: [
    'overview:read',
    'pages:write',
    'portfolio:write',
    'corporate:write',
    'brands:write',
    'projects:write',
    'media:write',
    'theme:write',
    'navigation:write',
    'seo:write',
    'enquiries:manage',
    'users:manage',
    'settings:write',
    'revisions:restore',
    'calendar:manage',
  ],
  admin: [
    'overview:read',
    'pages:write',
    'portfolio:write',
    'corporate:write',
    'brands:write',
    'projects:write',
    'media:write',
    'theme:write',
    'navigation:write',
    'seo:write',
    'enquiries:manage',
    'users:manage',
    'settings:write',
    'revisions:restore',
    'calendar:manage',
  ],
  content_manager: [
    'overview:read',
    'pages:write',
    'portfolio:write',
    'corporate:write',
    'brands:write',
    'projects:write',
    'media:write',
    'navigation:write',
    'seo:write',
    'enquiries:manage',
    'revisions:restore',
  ],
  brand_manager: [
    'overview:read',
    'brands:write',
    'projects:write',
    'media:write',
    'seo:write',
    'enquiries:manage',
  ],
  editor: [
    'overview:read',
    'pages:write',
    'portfolio:write',
    'projects:write',
    'media:write',
  ],
};

export function hasRolePermission(role: StaffRole | null | undefined, permission: AdminPermission): boolean {
  if (!role) return false;
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

/**
 * Ensures global theme changes NEVER overwrite a brand's isolated identity guidelines.
 * Only fills undefined fields if a brand omits a value.
 */
export function resolveBrandCssVariables(
  brandTheme: Partial<BrandThemeConfig> | undefined,
  globalTheme: GlobalThemeSettings
): Record<string, string> {
  const bg = brandTheme?.background || globalTheme.primaryBackground;
  const surface = brandTheme?.surface || globalTheme.secondaryBackground;
  const accent = brandTheme?.accent || globalTheme.accentColor;
  const text = brandTheme?.text || '#F4F5F7';
  const muted = brandTheme?.mutedText || '#A1A8B5';
  const displayFont = 'Outfit';
  const bodyFont = 'Outfit';
  const radius = typeof brandTheme?.borderRadius === 'number' ? brandTheme.borderRadius : globalTheme.borderRadius;

  return {
    '--brand-bg': bg,
    '--brand-surface': surface,
    '--brand-accent': accent,
    '--brand-text': text,
    '--brand-muted': muted,
    '--brand-display-font': `'${displayFont}', system-ui, sans-serif`,
    '--brand-body-font': `'${bodyFont}', system-ui, sans-serif`,
    '--brand-radius': `${Math.max(0, Math.min(32, radius))}px`,
  };
}

export function sanitizeUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^media:\/\/[a-zA-Z0-9_-]{1,128}$/.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:') {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export interface AggregatedPeriodPoint {
  period: string;
  [brandKey: string]: string | number;
}

export interface BrandTelemetrySummary {
  brandId: string;
  brandSlug: string;
  brandName: string;
  accent: string;
  latestValue: number;
  latestUnit: string;
  latestPeriod: string;
  delta: number;
  milestoneCount: number;
}

export function aggregateVentureTelemetry(
  brands: BrandEntity[],
  metrics: BrandMetric[]
): { chartData: AggregatedPeriodPoint[]; summaries: BrandTelemetrySummary[] } {
  const publishedBrands = brands.filter((b) => b.status === 'published');
  const periodOrder: string[] = [];
  const periodMap = new Map<string, AggregatedPeriodPoint>();

  const sortedMetrics = [...metrics].sort((a, b) => a.sortOrder - b.sortOrder);

  for (const metric of sortedMetrics) {
    if (!periodMap.has(metric.periodLabel)) {
      periodOrder.push(metric.periodLabel);
      periodMap.set(metric.periodLabel, { period: metric.periodLabel });
    }
    const row = periodMap.get(metric.periodLabel)!;
    row[metric.brandSlug] = metric.value;
  }

  const summaries: BrandTelemetrySummary[] = publishedBrands.map((brand) => {
    const brandMetrics = sortedMetrics.filter(
      (m) => m.brandId === brand.id || m.brandSlug === brand.slug
    );
    const latest = brandMetrics[brandMetrics.length - 1];
    const previous = brandMetrics.length > 1 ? brandMetrics[brandMetrics.length - 2] : undefined;
    const latestVal = latest ? latest.value : 0;
    const delta = latest && previous ? Number((latest.value - previous.value).toFixed(1)) : 0;

    return {
      brandId: brand.id,
      brandSlug: brand.slug,
      brandName: brand.name,
      accent: brand.theme?.accent || '#C8A97E',
      latestValue: latestVal,
      latestUnit: latest?.unit || '%',
      latestPeriod: latest?.periodLabel || 'No entries',
      delta,
      milestoneCount: brandMetrics.length,
    };
  });

  return {
    chartData: periodOrder.map((p) => periodMap.get(p)!),
    summaries,
  };
}

export function validateEnquiryDraft(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): string | null {
  if (input.name.trim().length < 2) return 'Please enter your full name (minimum 2 characters).';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    return 'Please enter a valid email address.';
  }
  if (input.subject.trim().length < 3) return 'Please provide a brief subject line.';
  if (input.message.trim().length < 10) return 'Please share at least 10 characters in your message.';
  return null;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const val = bytes / Math.pow(1024, idx);
  return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
}

const EXCLUDED_TOP_NAV_PATHS = new Set(['/portfolio', '/ventures']);

const CANONICAL_NAV_HREF_MAP: Record<string, string> = {
  '/about': '/home',
  '/ventures/brands': '/brands',
};

export function normalizePublicNavHref(href: string): string {
  const trimmed = href.trim();
  if (!trimmed) return '/';
  const normalized = trimmed.replace(/\/+$/, '').toLowerCase() || '/';
  return CANONICAL_NAV_HREF_MAP[normalized] ?? trimmed;
}

/**
 * Selects visible top-bar navigation links in display order, omitting routes
 * removed from the header (Portfolio, Ventures) and normalizing canonical routes
 * (/home for About, /brands for Brands, /projects for Projects).
 */
export function selectHeaderNavigation(items: NavigationItem[]): NavigationItem[] {
  return items
    .filter((item) => {
      if (item.location !== 'header' || !item.isVisible) return false;
      const normalizedHref = item.href.trim().replace(/\/+$/, '').toLowerCase();
      if (EXCLUDED_TOP_NAV_PATHS.has(normalizedHref)) return false;
      if (item.label.trim().toLowerCase() === 'portfolio') return false;
      return true;
    })
    .map((item) => ({
      ...item,
      href: item.isExternal ? item.href : normalizePublicNavHref(item.href),
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .slice(0, 5);
}


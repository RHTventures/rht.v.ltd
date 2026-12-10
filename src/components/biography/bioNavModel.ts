import type { BrandEntity, SocialLink } from '../../types/cms';

export interface BioNavDropdownItem {
  id: string;
  label: string;
  description?: string;
  kind: 'scroll' | 'route' | 'download';
  target: string;
}

export interface BioNavDropdownGroup {
  id: string;
  label: string;
  items: BioNavDropdownItem[];
}

export type BioSocialPlatform = 'linkedin' | 'x' | 'facebook' | 'instagram' | 'youtube';

export interface BioSocialLinkItem {
  platform: BioSocialPlatform;
  label: string;
  url: string;
}

export interface NotchScrollParams {
  scrollY: number;
  viewportHeight: number;
  profileTopDocumentY: number | null;
}

export interface NotchOpticalState {
  vanish: number;
  heroExpand: number;
  bezelOpacity: number;
  contentOpacity: number;
  melt: number;
}

function smoothstep(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  const inv = 1 - c;
  return 1 - inv * inv * inv;
}

/**
 * Computes normalized linear-clamped [0, 1] scroll progress from Hero top until
 * the Profile section (#story) arrives in the viewport.
 */
export function computeNotchVanishProgress({
  scrollY,
  viewportHeight,
  profileTopDocumentY,
}: NotchScrollParams): number {
  const startY = 4;
  const vanishCompleteY =
    profileTopDocumentY !== null && Number.isFinite(profileTopDocumentY)
      ? Math.max(startY + 280, profileTopDocumentY - 120)
      : Math.max(startY + 280, viewportHeight * 0.82);

  if (scrollY <= startY) return 0;
  if (scrollY >= vanishCompleteY) return 1;

  return (scrollY - startY) / (vanishCompleteY - startY);
}

/**
 * Derives synchronized optical curves from raw scroll progress [0, 1]:
 * - heroExpand reaches 1.0 rapidly (~first 22% of scroll) so the Founder portrait surface
 *   immediately extends upward over the top border and outward edge-to-edge before any seam can appear.
 * - bezelOpacity dissolves the entire unified upper border + both top corner panels together as one surface.
 * - contentOpacity glides and dissolves the corner brand & social/CV controls cleanly in lockstep.
 */
export function computeNotchOpticalState(progress: number): NotchOpticalState {
  const p = Math.max(0, Math.min(1, progress));
  const vanish = smoothstep(p);
  const heroExpand = easeOutCubic(p / 0.24);
  const bezelOpacity = 1 - smoothstep(p / 0.66);
  const contentOpacity = 1 - smoothstep(p / 0.78);
  const rawMelt = Math.sin(Math.min(1, p / 0.72) * Math.PI);
  const melt = rawMelt < 1e-6 ? 0 : Math.min(1, rawMelt);

  return {
    vanish,
    heroExpand,
    bezelOpacity,
    contentOpacity,
    melt,
  };
}

export const DEFAULT_FOUNDER_SOCIAL_URLS: Record<BioSocialPlatform, string> = {
  linkedin: 'https://www.linkedin.com/in/mr-rht/',
  x: 'https://x.com/mr_rht',
  facebook: 'https://www.facebook.com/mr.rht',
  instagram: 'https://www.instagram.com/mr_rht',
  youtube: 'https://www.youtube.com/@mr_rht',
};

const GENERIC_ROOT_URL_PATTERNS: Record<BioSocialPlatform, RegExp> = {
  linkedin: /^https?:\/\/(www\.)?linkedin\.com\/?$/i,
  x: /^https?:\/\/(www\.)?(x|twitter)\.com\/?$/i,
  facebook: /^https?:\/\/(www\.)?(facebook|fb)\.com\/?$/i,
  instagram: /^https?:\/\/(www\.)?instagram\.com\/?$/i,
  youtube: /^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\/?$/i,
};

export function formatFounderDisplayName(name: string): string {
  const cleaned = name.replace(/\s*\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  return cleaned || 'Rahat Iqbal';
}

export function getFounderMonogram(name: string): string {
  const cleaned = formatFounderDisplayName(name);
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'RI';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatFounderLocationBadge(location?: string): string {
  const raw = (location || '').trim();
  if (!raw || /editable\s+in\s+admin/i.test(raw)) {
    return 'Dhaka / Bangladesh';
  }
  const parts = raw
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[parts.length - 2]} / ${parts[parts.length - 1]}`;
  }
  return raw;
}

function matchesSocialPlatform(link: SocialLink, platform: BioSocialPlatform): boolean {
  const label = (link.label || '').toLowerCase();
  const url = (link.url || '').toLowerCase().trim();
  if (!url || GENERIC_ROOT_URL_PATTERNS[platform].test(url)) {
    return false;
  }
  switch (platform) {
    case 'linkedin':
      return label.includes('linkedin') || url.includes('linkedin.com');
    case 'x':
      return (
        label === 'x' ||
        label.includes('twitter') ||
        label.includes('x /') ||
        url.includes('x.com/') ||
        url.includes('twitter.com/')
      );
    case 'facebook':
      return label.includes('facebook') || url.includes('facebook.com') || url.includes('fb.com');
    case 'instagram':
      return label.includes('instagram') || url.includes('instagram.com');
    case 'youtube':
      return label.includes('youtube') || url.includes('youtube.com') || url.includes('youtu.be');
  }
}

export function resolveFounderSocialUrl(
  socialLinks: SocialLink[] | undefined,
  platform: BioSocialPlatform,
  fallbackUrl: string
): string {
  const match = (socialLinks || []).find((link) => matchesSocialPlatform(link, platform));
  return match?.url?.trim() || fallbackUrl;
}

export function buildBioSocialLinks(
  socialLinks: SocialLink[] | undefined,
  linkedinFallback: string = DEFAULT_FOUNDER_SOCIAL_URLS.linkedin
): BioSocialLinkItem[] {
  return [
    {
      platform: 'linkedin',
      label: 'LinkedIn',
      url: resolveFounderSocialUrl(socialLinks, 'linkedin', linkedinFallback),
    },
    {
      platform: 'x',
      label: 'X',
      url: resolveFounderSocialUrl(socialLinks, 'x', DEFAULT_FOUNDER_SOCIAL_URLS.x),
    },
    {
      platform: 'facebook',
      label: 'Facebook',
      url: resolveFounderSocialUrl(socialLinks, 'facebook', DEFAULT_FOUNDER_SOCIAL_URLS.facebook),
    },
    {
      platform: 'instagram',
      label: 'Instagram',
      url: resolveFounderSocialUrl(socialLinks, 'instagram', DEFAULT_FOUNDER_SOCIAL_URLS.instagram),
    },
    {
      platform: 'youtube',
      label: 'YouTube',
      url: resolveFounderSocialUrl(socialLinks, 'youtube', DEFAULT_FOUNDER_SOCIAL_URLS.youtube),
    },
  ];
}

export function buildBioNavGroups(brands: BrandEntity[]): BioNavDropdownGroup[] {
  const publishedBrands = brands
    .filter((b) => b.status === 'published')
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const ventureItems: BioNavDropdownItem[] = [
    {
      id: 'venture-rht-home',
      label: 'RHT Ventures Ltd.',
      description: 'Parent holding & ecosystem',
      kind: 'route',
      target: '/',
    },
    ...publishedBrands.map((brand) => ({
      id: `venture-brand-${brand.id}`,
      label: brand.name,
      description: brand.category || 'Operating Brand',
      kind: 'route' as const,
      target: `/ventures/brands/${brand.slug}`,
    })),
    {
      id: 'venture-brands-dir',
      label: 'All Operating Brands',
      description: 'Complete portfolio directory',
      kind: 'route',
      target: '/ventures/brands',
    },
  ];

  return [
    {
      id: 'profile',
      label: 'Profile',
      items: [
        {
          id: 'profile-summary',
          label: 'Executive Summary',
          description: 'Background & commercial focus',
          kind: 'scroll',
          target: 'story',
        },
        {
          id: 'profile-skills',
          label: 'Core Capabilities',
          description: 'BI, digital marketing & AI ops',
          kind: 'scroll',
          target: 'story',
        },
        {
          id: 'profile-top',
          label: 'Portrait & Intro',
          description: 'Return to hero view',
          kind: 'scroll',
          target: 'hero',
        },
      ],
    },
    {
      id: 'experience',
      label: 'Experience',
      items: [
        {
          id: 'exp-timeline',
          label: 'Career Timeline',
          description: 'Leadership & marketing roles',
          kind: 'scroll',
          target: 'experience',
        },
        {
          id: 'exp-credentials',
          label: 'Education & Certifications',
          description: 'Degrees, training & languages',
          kind: 'scroll',
          target: 'credentials',
        },
        {
          id: 'exp-references',
          label: 'Verified References',
          description: 'Academic & banking referees',
          kind: 'scroll',
          target: 'contact',
        },
      ],
    },
    {
      id: 'ventures',
      label: 'Ventures',
      items: ventureItems,
    },
    {
      id: 'work',
      label: 'Projects',
      items: [
        {
          id: 'work-campaigns',
          label: 'Selected Campaigns',
          description: 'Highlighted strategy playbooks',
          kind: 'scroll',
          target: 'campaigns',
        },
        {
          id: 'work-portfolio',
          label: 'All RHT Projects',
          description: 'Cross-brand live initiatives',
          kind: 'route',
          target: '/projects',
        },
      ],
    },
  ];
}

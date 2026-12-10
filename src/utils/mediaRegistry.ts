import type {
  BrandEntity,
  CmsPage,
  ProfileDoc,
  ProjectItem,
  SiteSettings,
} from '../types/cms';
import { sanitizeUrl } from './ecosystem';

export const MEDIA_URI_PREFIX = 'media://';
export const MEDIA_CHUNK_MAX_CHARS = 420_000;
export const MEDIA_MAX_CHUNKS = 36;

export type MediaStorageClass = 'firestore' | 'bundled' | 'external' | 'legacy_upload' | 'empty';
export type MediaKind = 'image' | 'video' | 'other';
export type SlotGroup = 'founder' | 'corporate' | 'brands' | 'projects' | 'pages' | 'seo';

export interface SiteMediaSlot {
  id: string;
  group: SlotGroup;
  groupLabel: string;
  label: string;
  description: string;
  routePath: string;
  fieldPath: string;
  acceptedKind: 'image' | 'image_or_video';
  currentUrl: string;
  required: boolean;
  entityType:
    | 'profile'
    | 'profile_leadership'
    | 'profile_gallery'
    | 'brand'
    | 'brand_gallery'
    | 'brand_seo'
    | 'project'
    | 'page_section'
    | 'page_seo'
    | 'site_settings';
  entityId: string;
  fieldName: string;
  itemId?: string;
  itemIndex?: number;
}

export interface SiteMediaSnapshot {
  founderProfile: ProfileDoc;
  corporateProfile: ProfileDoc;
  brands: BrandEntity[];
  projects: ProjectItem[];
  pages: CmsPage[];
  siteSettings: SiteSettings;
}

const PERMANENT_URI_RE = /^media:\/\/([a-zA-Z0-9_-]{1,128})$/;
const VIDEO_EXT_RE = /\.(mp4|webm|mov|m4v|ogv|ogg)(\?|#|$)/i;
const IMAGE_EXT_RE = /\.(png|jpe?g|webp|avif|gif|svg|ico)(\?|#|$)/i;

export function isPermanentMediaUri(url: string | undefined | null): boolean {
  if (!url) return false;
  return PERMANENT_URI_RE.test(url.trim());
}

export function extractPermanentMediaId(url: string | undefined | null): string | null {
  if (!url) return null;
  const match = PERMANENT_URI_RE.exec(url.trim());
  return match ? match[1] : null;
}

export function toPermanentMediaUri(assetId: string): string {
  const clean = assetId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (!clean) throw new Error('Invalid media asset ID.');
  return `${MEDIA_URI_PREFIX}${clean}`;
}

export function isLegacyEphemeralUploadUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  return url.trim().startsWith('/uploads/');
}

export function isStarterBundledPath(url: string | undefined | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  return (
    trimmed.startsWith('/src/assets/images/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('data:image/')
  );
}

export function classifyMediaStorage(url: string | undefined | null): MediaStorageClass {
  const trimmed = (url || '').trim();
  if (!trimmed) return 'empty';
  if (isPermanentMediaUri(trimmed)) return 'firestore';
  if (isLegacyEphemeralUploadUrl(trimmed)) return 'legacy_upload';
  if (isStarterBundledPath(trimmed)) return 'bundled';
  if (/^https?:\/\//i.test(trimmed)) return 'external';
  return 'bundled';
}

export function detectMediaKind(url: string | undefined | null, mimeType?: string | null): MediaKind {
  if (mimeType) {
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('image/')) return 'image';
  }
  const trimmed = (url || '').trim();
  if (!trimmed) return 'other';
  if (VIDEO_EXT_RE.test(trimmed)) return 'video';
  if (IMAGE_EXT_RE.test(trimmed)) return 'image';
  return 'other';
}

export function validateMediaInputUrl(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: true, normalized: '' };
  }
  if (trimmed.length > 1200) {
    return {
      valid: false,
      normalized: '',
      error: 'URL exceeds maximum length of 1,200 characters.',
    };
  }
  if (trimmed.startsWith('blob:')) {
    return {
      valid: false,
      normalized: '',
      error: 'Temporary browser blob URLs cannot be saved. Please upload the file or paste a permanent https:// link.',
    };
  }
  if (trimmed.startsWith('data:')) {
    return {
      valid: false,
      normalized: '',
      error: 'Raw inline data URIs cannot be pasted directly. Please use the Upload button for permanent cloud storage.',
    };
  }
  const safe = sanitizeUrl(trimmed);
  if (!safe || safe.startsWith('mailto:')) {
    return {
      valid: false,
      normalized: '',
      error: 'Enter a valid https:// link, a permanent media:// reference, or upload a file directly.',
    };
  }
  return { valid: true, normalized: safe };
}

export function splitBase64IntoChunks(
  base64: string,
  maxChunkChars: number = MEDIA_CHUNK_MAX_CHARS
): string[] {
  if (!base64) {
    throw new Error('Cannot chunk an empty media payload.');
  }
  if (maxChunkChars < 1024) {
    throw new Error('Chunk size must be at least 1024 characters.');
  }
  const chunks: string[] = [];
  for (let offset = 0; offset < base64.length; offset += maxChunkChars) {
    chunks.push(base64.slice(offset, offset + maxChunkChars));
  }
  if (chunks.length > MEDIA_MAX_CHUNKS) {
    throw new Error(
      `File payload is too large for direct cloud storage (${chunks.length} chunks; maximum ${MEDIA_MAX_CHUNKS}). Compress the file or paste an external link.`
    );
  }
  return chunks;
}

export function reassembleBase64Chunks(
  chunks: Array<{ index: number; data: string }>
): string {
  if (!Array.isArray(chunks) || chunks.length === 0) {
    throw new Error('No media chunks found.');
  }
  const sorted = [...chunks].sort((a, b) => a.index - b.index);
  for (let i = 0; i < sorted.length; i += 1) {
    if (sorted[i].index !== i) {
      throw new Error(`Missing media chunk at index ${i}.`);
    }
  }
  return sorted.map((c) => c.data).join('');
}

export function collectSiteMediaSlots(snapshot: SiteMediaSnapshot): SiteMediaSlot[] {
  const slots: SiteMediaSlot[] = [];
  const { founderProfile, corporateProfile, brands, projects, pages, siteSettings } = snapshot;

  // 1. Founder Profile & Home
  slots.push({
    id: 'profile:founder:portraitUrl',
    group: 'founder',
    groupLabel: 'Home & Founder',
    label: 'Founder Portrait',
    description: 'Primary executive portrait shown on Home, About, and Full Biography.',
    routePath: '/ & /about',
    fieldPath: 'profiles/founder -> portraitUrl',
    acceptedKind: 'image',
    currentUrl: founderProfile.portraitUrl || '',
    required: true,
    entityType: 'profile',
    entityId: founderProfile.id || 'founder',
    fieldName: 'portraitUrl',
  });

  slots.push({
    id: 'profile:founder:heroImageUrl',
    group: 'founder',
    groupLabel: 'Home & Founder',
    label: 'Founder Hero Visual',
    description: 'Secondary hero banner media on founder profile templates.',
    routePath: '/about',
    fieldPath: 'profiles/founder -> heroImageUrl',
    acceptedKind: 'image_or_video',
    currentUrl: founderProfile.heroImageUrl || '',
    required: false,
    entityType: 'profile',
    entityId: founderProfile.id || 'founder',
    fieldName: 'heroImageUrl',
  });

  (founderProfile.mediaGallery || []).forEach((item, idx) => {
    slots.push({
      id: `profile:founder:mediaGallery:${item.id || idx}`,
      group: 'founder',
      groupLabel: 'Home & Founder',
      label: `Founder Gallery #${idx + 1}${item.caption ? ` · ${item.caption}` : ''}`,
      description: 'Founder visual archive gallery item.',
      routePath: '/about',
      fieldPath: `profiles/founder -> mediaGallery[${idx}].url`,
      acceptedKind: 'image_or_video',
      currentUrl: item.url || '',
      required: false,
      entityType: 'profile_gallery',
      entityId: founderProfile.id || 'founder',
      fieldName: 'mediaGallery',
      itemId: item.id,
      itemIndex: idx,
    });
  });

  // 2. Corporate Profile & Ventures
  slots.push({
    id: 'profile:corporate:heroImageUrl',
    group: 'corporate',
    groupLabel: 'Corporate & Ventures',
    label: 'Corporate HQ / Hero Media',
    description: 'Flagship architectural image or video on Home and RHT Ventures page.',
    routePath: '/ & /ventures',
    fieldPath: 'profiles/corporate -> heroImageUrl',
    acceptedKind: 'image_or_video',
    currentUrl: corporateProfile.heroImageUrl || '',
    required: true,
    entityType: 'profile',
    entityId: corporateProfile.id || 'corporate',
    fieldName: 'heroImageUrl',
  });

  (corporateProfile.leadership || []).forEach((member, idx) => {
    slots.push({
      id: `profile:corporate:leadership:${member.id || idx}`,
      group: 'corporate',
      groupLabel: 'Corporate & Ventures',
      label: `Leadership Avatar · ${member.name}`,
      description: `Executive portrait for ${member.name} (${member.role}) on Ventures page.`,
      routePath: '/ventures',
      fieldPath: `profiles/corporate -> leadership[${idx}].avatarUrl`,
      acceptedKind: 'image',
      currentUrl: member.avatarUrl || '',
      required: true,
      entityType: 'profile_leadership',
      entityId: corporateProfile.id || 'corporate',
      fieldName: 'leadership',
      itemId: member.id,
      itemIndex: idx,
    });
  });

  (corporateProfile.mediaGallery || []).forEach((item, idx) => {
    slots.push({
      id: `profile:corporate:mediaGallery:${item.id || idx}`,
      group: 'corporate',
      groupLabel: 'Corporate & Ventures',
      label: `Corporate Gallery #${idx + 1}${item.caption ? ` · ${item.caption}` : ''}`,
      description: 'Corporate showcase gallery item on the Ventures page.',
      routePath: '/ventures',
      fieldPath: `profiles/corporate -> mediaGallery[${idx}].url`,
      acceptedKind: 'image_or_video',
      currentUrl: item.url || '',
      required: true,
      entityType: 'profile_gallery',
      entityId: corporateProfile.id || 'corporate',
      fieldName: 'mediaGallery',
      itemId: item.id,
      itemIndex: idx,
    });
  });

  // 3. Operating Brands
  brands.forEach((brand) => {
    const brandRoute = `/ventures/brands/${brand.slug}`;
    slots.push({
      id: `brand:${brand.id}:coverImageUrl`,
      group: 'brands',
      groupLabel: 'Operating Brands',
      label: `${brand.name} · Cover Media`,
      description: `Hero glass-window visual and directory card cover for ${brand.name}.`,
      routePath: `${brandRoute} & /ventures/brands`,
      fieldPath: `brands/${brand.id} -> coverImageUrl`,
      acceptedKind: 'image_or_video',
      currentUrl: brand.coverImageUrl || '',
      required: true,
      entityType: 'brand',
      entityId: brand.id,
      fieldName: 'coverImageUrl',
    });

    slots.push({
      id: `brand:${brand.id}:logoUrl`,
      group: 'brands',
      groupLabel: 'Operating Brands',
      label: `${brand.name} · Brand Logo`,
      description: `Logo mark shown in ${brand.name} preloader, navbar, and footer.`,
      routePath: brandRoute,
      fieldPath: `brands/${brand.id} -> logoUrl`,
      acceptedKind: 'image',
      currentUrl: brand.logoUrl || '',
      required: false,
      entityType: 'brand',
      entityId: brand.id,
      fieldName: 'logoUrl',
    });

    (brand.gallery || []).forEach((item, idx) => {
      slots.push({
        id: `brand:${brand.id}:gallery:${item.id || idx}`,
        group: 'brands',
        groupLabel: 'Operating Brands',
        label: `${brand.name} · Gallery #${idx + 1}${item.caption ? ` (${item.caption})` : ''}`,
        description: `Showcase gallery asset on the ${brand.name} detail page.`,
        routePath: brandRoute,
        fieldPath: `brands/${brand.id} -> gallery[${idx}].url`,
        acceptedKind: 'image_or_video',
        currentUrl: item.url || '',
        required: false,
        entityType: 'brand_gallery',
        entityId: brand.id,
        fieldName: 'gallery',
        itemId: item.id,
        itemIndex: idx,
      });
    });

    slots.push({
      id: `brand:${brand.id}:seo.ogImage`,
      group: 'seo',
      groupLabel: 'SEO & Social Cards',
      label: `${brand.name} · Social Preview (OG)`,
      description: `OpenGraph share image when ${brandRoute} is shared.`,
      routePath: brandRoute,
      fieldPath: `brands/${brand.id} -> seo.ogImage`,
      acceptedKind: 'image',
      currentUrl: brand.seo?.ogImage || '',
      required: false,
      entityType: 'brand_seo',
      entityId: brand.id,
      fieldName: 'ogImage',
    });
  });

  // 4. Projects
  projects.forEach((project) => {
    const projectRoute = project.scope === 'personal' ? '/portfolio & /projects' : '/projects';
    slots.push({
      id: `project:${project.id}:coverImageUrl`,
      group: 'projects',
      groupLabel: 'Projects',
      label: `${project.title} · Cover Media`,
      description: `${project.scope === 'personal' ? 'Personal' : 'Corporate'} project card and modal showcase visual.`,
      routePath: projectRoute,
      fieldPath: `projects/${project.id} -> coverImageUrl`,
      acceptedKind: 'image_or_video',
      currentUrl: project.coverImageUrl || '',
      required: true,
      entityType: 'project',
      entityId: project.id,
      fieldName: 'coverImageUrl',
    });
  });

  // 5. CMS Pages sections & SEO
  pages.forEach((page) => {
    (page.sections || []).forEach((section, idx) => {
      if (section.type === 'hero' || section.type === 'about' || section.type === 'gallery' || section.mediaUrl) {
        slots.push({
          id: `page:${page.id}:section:${section.id || idx}:mediaUrl`,
          group: 'pages',
          groupLabel: 'CMS Pages',
          label: `${page.title} · ${section.heading || section.type}`,
          description: `Section #${idx + 1} (${section.type}) media on ${page.routePath}.`,
          routePath: page.routePath,
          fieldPath: `pages/${page.id} -> sections[${idx}].mediaUrl`,
          acceptedKind: 'image_or_video',
          currentUrl: section.mediaUrl || '',
          required: false,
          entityType: 'page_section',
          entityId: page.id,
          fieldName: 'mediaUrl',
          itemId: section.id,
          itemIndex: idx,
        });
      }
    });

    if (page.seo?.ogImage !== undefined) {
      slots.push({
        id: `page:${page.id}:seo.ogImage`,
        group: 'seo',
        groupLabel: 'SEO & Social Cards',
        label: `${page.title} · Social Preview (OG)`,
        description: `OpenGraph preview image for ${page.routePath}.`,
        routePath: page.routePath,
        fieldPath: `pages/${page.id} -> seo.ogImage`,
        acceptedKind: 'image',
        currentUrl: page.seo?.ogImage || '',
        required: false,
        entityType: 'page_seo',
        entityId: page.id,
        fieldName: 'ogImage',
      });
    }
  });

  // 6. Global Site Settings SEO OG Image
  slots.push({
    id: 'settings:global:seoDefaults.ogImage',
    group: 'seo',
    groupLabel: 'SEO & Social Cards',
    label: 'Global Default Social Share (OG) Image',
    description: 'Site-wide default OpenGraph preview image for all pages.',
    routePath: 'All Public Pages',
    fieldPath: 'site_settings/global -> seoDefaults.ogImage',
    acceptedKind: 'image',
    currentUrl: siteSettings.seoDefaults?.ogImage || '',
    required: true,
    entityType: 'site_settings',
    entityId: 'global',
    fieldName: 'ogImage',
  });

  return slots;
}

export function findSlotsUsingUrl(slots: SiteMediaSlot[], url: string): SiteMediaSlot[] {
  const clean = (url || '').trim();
  if (!clean) return [];
  return slots.filter((s) => s.currentUrl.trim() === clean);
}

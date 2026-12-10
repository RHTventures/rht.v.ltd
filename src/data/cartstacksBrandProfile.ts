import type { BrandEntity, BrandMetric, MediaAsset } from '../types/cms';

export const CARTSTACKS_LOGO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-12-03_at_4.37.32_AM_b72520c5.jpeg';

export const CARTSTACKS_BRAND_PROFILE: BrandEntity = {
  id: 'brand-cartstacks',
  slug: 'cartstacks',
  name: 'CartStacks',
  category: 'SaaS Solution Agency & Custom Software Engineering',
  tagline:
    'Custom SaaS platforms, high-converting websites, and tailored business software — engineered end-to-end.',
  description:
    'CartStacks is a full-cycle SaaS solution agency under RHT Ventures Ltd. We architect, design, and ship custom multi-tenant SaaS products, bespoke conversion websites, headless e-commerce storefronts, internal ERPs/CRMs, and AI-powered software with 100% source code ownership.',
  story:
    'Founded to eliminate the gap between slow enterprise consultancies and fragile freelancer handoffs, CartStacks embeds senior product designers and full-stack engineers directly into founder workflows—shipping production software in weekly sprints from initial architecture to cloud scale.',
  mission:
    'Empower ambitious founders and operating teams to launch category-defining SaaS platforms, custom websites, and internal software without hiring an entire engineering department from scratch.',
  vision:
    'Become the trusted technical partner behind high-growth SaaS products and digital commerce platforms worldwide.',
  logoText: 'CARTSTACKS',
  logoUrl: CARTSTACKS_LOGO_URL,
  coverImageUrl: CARTSTACKS_LOGO_URL,
  websiteUrl: '/ventures/brands/cartstacks',
  contactEmail: 'rahatiqbal420@gmail.com',
  status: 'published',
  sortOrder: 0,
  pageLayout: 'relay-lightstream',
  theme: {
    background: '#040807',
    surface: '#0A1210',
    accent: '#34D399',
    text: '#F2F7F5',
    mutedText: '#9DB0AA',
    displayFont: 'Outfit',
    bodyFont: 'Plus Jakarta Sans',
    borderRadius: 16,
  },
  offerings: [
    {
      id: 'cs-off-1',
      title: 'Custom SaaS Platforms',
      category: 'SaaS Engineering',
      description:
        'Multi-tenant web applications, Stripe subscription & usage billing, RBAC/SSO authentication, real-time analytics dashboards, and scalable cloud APIs.',
    },
    {
      id: 'cs-off-2',
      title: 'Custom Websites & Commerce',
      category: 'Web & Storefronts',
      description:
        'High-converting SaaS marketing sites, bespoke e-commerce storefronts, interactive 3D/WebGL showcases, headless CMS architectures, and technical SEO.',
    },
    {
      id: 'cs-off-3',
      title: 'Custom Business Software',
      category: 'Internal Systems',
      description:
        'Tailored CRMs, ERPs, B2B client portals, billing and inventory systems, third-party API sync engines, and legacy software modernization.',
    },
    {
      id: 'cs-off-4',
      title: 'AI Workflows & Cloud Scaling',
      category: 'AI & DevOps',
      description:
        'Custom AI copilots, RAG search pipelines, automated QA/CI-CD deployments, AWS/GCP/Vercel cloud architecture, and ongoing product engineering retainers.',
    },
  ],
  gallery: [
    {
      id: 'cs-gal-1',
      url: CARTSTACKS_LOGO_URL,
      caption: 'CartStacks — Official SaaS Solution Agency Brand Identity',
      alt: 'CartStacks stacked cube emblem and wordmark on dark background',
    },
  ],
  socialLinks: [
    { id: 'cs-soc-1', label: 'Website', url: '/ventures/brands/cartstacks' },
    { id: 'cs-soc-2', label: 'X', url: 'https://x.com/cartstacks' },
    { id: 'cs-soc-3', label: 'LinkedIn', url: 'https://linkedin.com/company/cartstacks' },
    { id: 'cs-soc-4', label: 'GitHub', url: 'https://github.com/cartstacks' },
  ],
  customSections: [
    {
      id: 'cs-sec-1',
      type: 'statement',
      heading: 'Full IP Ownership, Zero Lock-In',
      body: 'Every repository, Figma design system, and cloud environment is provisioned under your organization with clean TypeScript architecture and transparent weekly staging demos.',
      isVisible: true,
    },
  ],
  seo: {
    title: 'CartStacks — Custom SaaS, Web & Software Engineering Agency',
    description:
      'Full-cycle SaaS solution agency building custom SaaS platforms, high-converting websites, headless commerce, internal portals, and AI-enabled business software.',
    ogImage: CARTSTACKS_LOGO_URL,
  },
};

export const CARTSTACKS_BRAND_METRICS: BrandMetric[] = [
  {
    id: 'm-cartstacks-1',
    brandId: 'brand-cartstacks',
    brandSlug: 'cartstacks',
    brandPublished: true,
    periodLabel: 'Sprint 01',
    metricName: 'Architecture & Design System',
    value: 100,
    unit: '%',
    milestoneNote: 'Full SaaS & custom website agency delivery framework established',
    sortOrder: 1,
  },
  {
    id: 'm-cartstacks-2',
    brandId: 'brand-cartstacks',
    brandSlug: 'cartstacks',
    brandPublished: true,
    periodLabel: 'Live SLA',
    metricName: 'Production Uptime Target',
    value: 99.9,
    unit: '%',
    milestoneNote: 'Cloud-native CI/CD pipelines across managed SaaS deployments',
    sortOrder: 2,
  },
];

export const CARTSTACKS_MEDIA_ASSET: MediaAsset = {
  id: 'media-cartstacks-logo',
  filename: 'cartstacks-brand-logo.jpeg',
  url: CARTSTACKS_LOGO_URL,
  folder: 'Brands',
  mimeType: 'image/jpeg',
  assetType: 'logo',
  sizeBytes: 28415,
  altText: 'CartStacks official brand logo',
  uploadedBy: 'system',
};

/**
 * Merges a partial or legacy CartStacks brand record with the complete CartStacks SaaS Agency profile,
 * preserving the existing Firestore document ID and sortOrder.
 */
export function buildFilledCartstacksBrand(existing?: BrandEntity | null): BrandEntity {
  return {
    ...CARTSTACKS_BRAND_PROFILE,
    id: existing?.id || CARTSTACKS_BRAND_PROFILE.id,
    slug: 'cartstacks',
    sortOrder: existing?.sortOrder ?? CARTSTACKS_BRAND_PROFILE.sortOrder,
    createdAt: existing?.createdAt,
  };
}

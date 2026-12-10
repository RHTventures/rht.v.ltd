export type StaffRole = 'super_admin' | 'admin' | 'content_manager' | 'brand_manager' | 'editor';

export type PublishStatus = 'draft' | 'published' | 'archived';

export interface UserAccount {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: StaffRole;
  status: 'active' | 'suspended';
  createdAt?: string;
  updatedAt?: string;
}

export interface CoreValueItem {
  id: string;
  title: string;
  description: string;
}

export interface SkillItem {
  id: string;
  name: string;
  domain: string;
  level: string;
}

export interface LeadershipMember {
  id: string;
  name: string;
  role: string;
  bio: string;
  avatarUrl?: string;
}

export interface SocialLink {
  id: string;
  label: string;
  url: string;
}

export interface GalleryItem {
  id: string;
  url: string;
  caption: string;
  alt: string;
}

export interface ProfileStatItem {
  id: string;
  value: string;
  label: string;
  note?: string;
}

export interface TestimonialItem {
  id: string;
  quote: string;
  name: string;
  role: string;
  imageUrl?: string;
  isVisible: boolean;
  sortOrder: number;
}

export interface ProfileDoc {
  id: string;
  kind: 'founder' | 'corporate';
  name: string;
  headline: string;
  tagline?: string;
  summary: string;
  vision?: string;
  mission?: string;
  philosophy?: string;
  portraitUrl?: string;
  heroImageUrl?: string;
  cvUrl?: string;
  cvFilename?: string;
  location?: string;
  contactEmail?: string;
  coreValues?: CoreValueItem[];
  skills?: SkillItem[];
  stats?: ProfileStatItem[];
  leadership?: LeadershipMember[];
  socialLinks?: SocialLink[];
  mediaGallery?: GalleryItem[];
  isVisible: boolean;
  updatedAt?: string;
}

export interface ExperienceItem {
  id: string;
  category: 'experience' | 'leadership' | 'education' | 'journey';
  title: string;
  organization: string;
  period: string;
  description?: string;
  sortOrder: number;
  isVisible: boolean;
  updatedAt?: string;
}

export interface AchievementItem {
  id: string;
  scope: 'personal' | 'corporate';
  kind: 'award' | 'publication' | 'milestone' | 'initiative';
  title: string;
  issuer?: string;
  dateLabel: string;
  summary?: string;
  externalUrl?: string;
  sortOrder: number;
  isVisible: boolean;
  updatedAt?: string;
}

export type ProjectStage = 'planning' | 'in_progress' | 'review' | 'launched' | 'on_hold';

export interface ProjectMilestone {
  id: string;
  title: string;
  done: boolean;
  dueLabel?: string;
}

export interface ProjectItem {
  id: string;
  scope: 'personal' | 'corporate';
  slug: string;
  title: string;
  category: string;
  year?: string;
  role?: string;
  summary: string;
  details?: string;
  coverImageUrl?: string;
  brandSlug?: string;
  externalUrl?: string;
  status: PublishStatus;
  stage?: ProjectStage;
  progress?: number;
  targetDate?: string;
  lead?: string;
  currentUpdate?: string;
  milestones?: ProjectMilestone[];
  featured?: boolean;
  sortOrder: number;
  updatedAt?: string;
}

export interface BrandThemeConfig {
  background: string;
  surface: string;
  accent: string;
  text: string;
  mutedText: string;
  displayFont: 'Outfit' | 'Cormorant Garamond' | 'Plus Jakarta Sans';
  bodyFont: 'Plus Jakarta Sans' | 'Outfit';
  borderRadius: number;
}

export interface BrandOffering {
  id: string;
  title: string;
  category: string;
  description: string;
}

export interface BrandCustomSection {
  id: string;
  type: 'statement' | 'pillars' | 'gallery' | 'cta';
  heading: string;
  body: string;
  isVisible: boolean;
}

export interface SeoConfig {
  title: string;
  description: string;
  canonicalUrl?: string;
  ogImage?: string;
  noindex?: boolean;
}

export type BrandPageLayoutId =
  | 'relay-lightstream'
  | 'editorial-monolith'
  | 'minimal-dossier';

export interface BrandEntity {
  id: string;
  slug: string;
  name: string;
  category: string;
  tagline?: string;
  description: string;
  story?: string;
  mission?: string;
  vision?: string;
  logoText?: string;
  logoUrl?: string;
  coverImageUrl?: string;
  websiteUrl?: string;
  contactEmail?: string;
  status: PublishStatus;
  sortOrder: number;
  pageLayout?: BrandPageLayoutId;
  theme: BrandThemeConfig;
  offerings?: BrandOffering[];
  gallery?: GalleryItem[];
  socialLinks?: SocialLink[];
  customSections?: BrandCustomSection[];
  seo?: SeoConfig;
  createdAt?: string;
  updatedAt?: string;
}

export interface BrandMetric {
  id: string;
  brandId: string;
  brandSlug: string;
  brandPublished: boolean;
  periodLabel: string;
  metricName: string;
  value: number;
  unit: string;
  milestoneNote?: string;
  sortOrder: number;
  updatedAt?: string;
}

export type PageSectionType =
  | 'hero'
  | 'about'
  | 'statistics'
  | 'gallery'
  | 'projects'
  | 'brands'
  | 'testimonials'
  | 'timeline'
  | 'services'
  | 'contact'
  | 'footer';

export interface PageSection {
  id: string;
  type: PageSectionType;
  heading: string;
  subheading?: string;
  body?: string;
  mediaUrl?: string;
  ctaLabel?: string;
  ctaHref?: string;
  backgroundTone: 'obsidian' | 'graphite' | 'elevated';
  spacing: 'compact' | 'standard' | 'spacious';
  layout: 'split' | 'centered' | 'grid';
  animation: 'none' | 'fade-up' | 'parallax';
  isVisible: boolean;
}

export interface CmsPage {
  id: string;
  slug: string;
  title: string;
  routePath: string;
  status: 'draft' | 'published' | 'scheduled';
  scheduledAt?: string;
  sortOrder: number;
  sections: PageSection[];
  seo?: SeoConfig;
  createdAt?: string;
  updatedAt?: string;
}

export interface NavChildItem {
  id: string;
  label: string;
  href: string;
  isExternal: boolean;
}

export interface NavigationItem {
  id: string;
  location: 'header' | 'footer';
  label: string;
  href: string;
  isExternal: boolean;
  isVisible: boolean;
  sortOrder: number;
  children?: NavChildItem[];
  updatedAt?: string;
}

export interface MediaAsset {
  id: string;
  filename: string;
  url: string;
  folder: string;
  mimeType: string;
  assetType: 'image' | 'video' | 'logo' | 'document' | 'model3d';
  sizeBytes: number;
  altText: string;
  uploadedBy: string;
  storageMode?: 'firestore' | 'external' | 'bundled' | 'legacy_upload';
  chunkCount?: number;
  createdAt?: string;
}

export interface EnquiryItem {
  id: string;
  name: string;
  email: string;
  organization?: string;
  category: 'general' | 'partnership' | 'investment' | 'brand' | 'media';
  brandSlug?: string;
  subject: string;
  message: string;
  status: 'new' | 'in_review' | 'responded' | 'archived';
  adminNotes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface GlobalThemeSettings {
  mode: 'dark' | 'light';
  primaryBackground: string;
  secondaryBackground: string;
  accentColor: string;
  displayFont: 'Outfit' | 'Cormorant Garamond' | 'Plus Jakarta Sans';
  baseFontSize: number;
  borderRadius: number;
  spacingScale: 'compact' | 'comfortable' | 'editorial';
  buttonStyle: 'sharp' | 'rounded' | 'outlined';
  headerSticky: boolean;
  footerShowBrands: boolean;
  animationsEnabled: boolean;
}

export interface SiteSettings {
  id: string;
  siteName: string;
  domain?: string;
  contactEmail?: string;
  maintenanceMode: boolean;
  maintenanceMessage?: string;
  robotsTxt?: string;
  theme: GlobalThemeSettings;
  seoDefaults: SeoConfig;
  integrations?: {
    analyticsId?: string;
    calendarEnabled?: boolean;
    smtpConfigured?: boolean;
  };
  updatedAt?: string;
}

export interface ContentRevision {
  id: string;
  entityType: 'page' | 'brand' | 'profile' | 'project' | 'settings';
  entityId: string;
  entityTitle: string;
  summary: string;
  snapshot: Record<string, unknown>;
  editorUid: string;
  editorEmail?: string;
  createdAt?: string;
}

export interface ActivityLog {
  id: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  createdAt?: string;
}

export interface GoogleCalendarEvent {
  id: string;
  summary: string;
  description?: string;
  location?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  htmlLink?: string;
  attendees?: { email: string; responseStatus?: string }[];
}

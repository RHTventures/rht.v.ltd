import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useEcosystem } from '../context/EcosystemContext';
import { sanitizeUrl } from '../utils/ecosystem';
import { SeoHead } from '../components/shared/SeoHead';
import {
  RELAY_DEFAULT_ACCENT,
  RELAY_DEFAULT_BG,
  RELAY_DEFAULT_MUTED,
  RELAY_DEFAULT_SURFACE,
  RELAY_DEFAULT_TEXT,
  resolveRelayTheme,
} from '../components/brand-template/brandTheme';
import { BrandPreloader } from '../components/brand-template/BrandPreloader';
import { LightStream } from '../components/brand-template/LightStream';
import { BrandNav, type BrandNavAnchor } from '../components/brand-template/BrandNav';
import { BrandHero } from '../components/brand-template/BrandHero';
import { BrandLogoPlate } from '../components/brand-template/BrandLogoPlate';
import { BrandOfferings } from '../components/brand-template/BrandOfferings';
import { BrandMetrics } from '../components/brand-template/BrandMetrics';
import { BrandStory } from '../components/brand-template/BrandStory';
import { BrandCustomSections } from '../components/brand-template/BrandCustomSections';
import { BrandGallery } from '../components/brand-template/BrandGallery';
import { BrandProjects } from '../components/brand-template/BrandProjects';
import { BrandCTA } from '../components/brand-template/BrandCTA';
import { BrandFooter } from '../components/brand-template/BrandFooter';
import { resolveBrandPageLayout } from '../components/brand-template/brandLayouts';
import { BrandAlternativeLayout } from '../components/brand-template/BrandAlternativeLayout';

gsap.registerPlugin(ScrollTrigger);

export const BrandDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { brands, brandMetrics, projects, siteSettings, isStaff } = useEcosystem();
  const [lightboxImage, setLightboxImage] = useState<{
    url: string;
    caption: string;
    alt: string;
  } | null>(null);
  const pageRef = useRef<HTMLDivElement | null>(null);

  // Scroll to top & refresh ScrollTrigger cleanly on brand slug changes
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    setLightboxImage(null);
    const raf = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [slug]);

  const brand = useMemo(
    () =>
      brands.find((b) => b.slug === slug && (b.status === 'published' || isStaff)),
    [brands, slug, isStaff]
  );

  const relatedProjects = useMemo(
    () =>
      projects.filter(
        (p) => p.brandSlug === brand?.slug && (p.status === 'published' || isStaff)
      ),
    [projects, brand?.slug, isStaff]
  );

  const scopedMetrics = useMemo(
    () =>
      brand
        ? brandMetrics
            .filter((m) => m.brandId === brand.id || m.brandSlug === brand.slug)
            .sort((a, b) => a.sortOrder - b.sortOrder)
        : [],
    [brand, brandMetrics]
  );

  const otherBrands = useMemo(
    () =>
      brands
        .filter((b) => b.status === 'published' && b.slug !== brand?.slug)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [brands, brand?.slug]
  );

  const handlePreloaderComplete = useCallback(() => {
    window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
  }, []);

  if (!brand) {
    return (
      <div
        className="relay-brand-root min-h-screen flex flex-col justify-between px-6 py-10"
        style={{
          backgroundColor: RELAY_DEFAULT_BG,
          color: RELAY_DEFAULT_TEXT,
          fontFamily: "'Outfit', system-ui, sans-serif",
        }}
      >
        <SeoHead
          fallbackTitle={`Brand Not Found — ${siteSettings.siteName}`}
          fallbackDescription="This operating brand profile is unavailable or has been moved."
        />

        <div className="max-w-5xl w-full mx-auto flex items-center justify-between border-b border-white/10 pb-5">
          <Link
            to="/ventures/brands"
            className="inline-flex items-center gap-2 text-xs font-mono-tabular transition-opacity hover:opacity-100 opacity-80"
            style={{ color: RELAY_DEFAULT_MUTED }}
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            All brands
          </Link>
          <span
            className="text-xs font-mono-tabular"
            style={{ color: RELAY_DEFAULT_ACCENT }}
          >
            RHT Ventures Registry
          </span>
        </div>

        <main className="max-w-2xl w-full mx-auto py-20 text-center space-y-6">
          <div
            className="mx-auto w-14 h-14 rounded-full border flex items-center justify-center font-mono-tabular text-xs"
            style={{
              backgroundColor: RELAY_DEFAULT_SURFACE,
              borderColor: 'rgba(255,255,255,0.14)',
              color: RELAY_DEFAULT_ACCENT,
            }}
            aria-hidden="true"
          >
            404
          </div>
          <p
            className="text-xs font-mono-tabular tracking-wide"
            style={{ color: RELAY_DEFAULT_ACCENT }}
          >
            Brand Registry
          </p>
          <h1
            className="text-4xl sm:text-5xl font-medium tracking-[-0.03em]"
            style={{
              fontFamily: "'Outfit', system-ui, sans-serif",
              color: RELAY_DEFAULT_TEXT,
            }}
          >
            Brand profile not found
          </h1>
          <p
            className="text-sm sm:text-base leading-relaxed max-w-md mx-auto"
            style={{ color: RELAY_DEFAULT_MUTED }}
          >
            This brand may be unpublished, archived, or the address may have changed.
          </p>
          <div className="pt-2">
            <Link
              to="/ventures/brands"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium rounded-xl transition-opacity hover:opacity-90"
              style={{
                backgroundColor: RELAY_DEFAULT_ACCENT,
                color: RELAY_DEFAULT_BG,
              }}
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Return to Brands Directory
            </Link>
          </div>
        </main>

        <div className="max-w-5xl w-full mx-auto border-t border-white/10 pt-5 text-center">
          <p className="text-xs font-mono-tabular" style={{ color: RELAY_DEFAULT_MUTED }}>
            RHT Ventures Ltd.
          </p>
        </div>
      </div>
    );
  }

  // Strictly isolated per-brand theme + WCAG contrast protection (wraps resolveBrandCssVariables)
  const resolvedTheme = resolveRelayTheme(brand.theme, siteSettings.theme);
  const pageLayout = resolveBrandPageLayout(brand.pageLayout);
  const safeWebsiteUrl = sanitizeUrl(brand.websiteUrl);
  const safeEmail = brand.contactEmail?.trim() || siteSettings.contactEmail || '';

  const hasOfferings = Boolean(brand.offerings && brand.offerings.length > 0);
  const hasMetrics = scopedMetrics.length > 0;
  const hasStory = Boolean(
    brand.story?.trim() || brand.mission?.trim() || brand.vision?.trim()
  );
  const hasGallery = Boolean(brand.gallery && brand.gallery.length > 0);
  const hasProjects = relatedProjects.length > 0;

  const anchors: BrandNavAnchor[] = [
    ...(hasOfferings ? [{ id: 'capabilities', label: 'Capabilities' }] : []),
    ...(hasMetrics ? [{ id: 'metrics', label: 'Progress' }] : []),
    ...(hasStory ? [{ id: 'story', label: 'Architecture' }] : []),
    ...(hasGallery && pageLayout !== 'minimal-dossier'
      ? [{ id: 'gallery', label: 'Archive' }]
      : []),
    ...(hasProjects ? [{ id: 'initiatives', label: 'Initiatives' }] : []),
  ];

  return (
    <div
      ref={pageRef}
      data-brand-theme={brand.slug}
      data-brand-layout={pageLayout}
      style={{
        ...(resolvedTheme.cssVars as React.CSSProperties),
        backgroundColor: 'var(--relay-bg)',
        backgroundImage: resolvedTheme.isLight
          ? 'radial-gradient(ellipse 80% 50% at 22% -5%, color-mix(in srgb, var(--relay-accent) 10%, transparent), transparent 62%)'
          : 'radial-gradient(ellipse 80% 52% at 22% -6%, color-mix(in srgb, var(--relay-accent) 12%, transparent), transparent 64%), radial-gradient(ellipse 60% 42% at 84% 24%, color-mix(in srgb, var(--relay-accent) 7%, transparent), transparent 62%)',
        color: 'var(--relay-text)',
        fontFamily: 'var(--relay-body-font)',
        colorScheme: resolvedTheme.isLight ? 'light' : 'dark',
      }}
      className="relay-brand-root relative min-h-screen overflow-x-clip transition-colors duration-500"
    >
      <SeoHead
        seo={brand.seo}
        fallbackTitle={`${brand.name} — RHT Ventures Ltd.`}
        fallbackDescription={brand.description}
        jsonLd={{
          '@type': 'Organization',
          name: brand.name,
          description: brand.description,
          parentOrganization: {
            '@type': 'Organization',
            name: 'RHT Ventures Ltd.',
          },
          url: safeWebsiteUrl || undefined,
        }}
      />

      {pageLayout === 'relay-lightstream' ? (
        <>
          {/* Relay counting ring preloader folding into top-left logo (runs once per session per brand) */}
          <BrandPreloader key={brand.slug} brand={brand} onComplete={handlePreloaderComplete} />

          {/* Relay continuous scroll-driven multi-strand luminous ribbon stream */}
          <LightStream
            key={`stream-${brand.slug}`}
            containerRef={pageRef}
            accentHex={resolvedTheme.accent}
            isLight={resolvedTheme.isLight}
          />

          {/* Dedicated full-bleed brand navigation */}
          <BrandNav brand={brand} anchors={anchors} safeWebsiteUrl={safeWebsiteUrl} />

          <main className="relative z-10">
            {/* Hero with 3D-tilting smoked-glass workflow window and horizontal connected capability rail */}
            <BrandHero
              brand={brand}
              metrics={scopedMetrics}
              relatedProjects={relatedProjects}
              safeWebsiteUrl={safeWebsiteUrl}
              safeEmail={safeEmail}
            />

            {/* Capabilities with animated execution waterfall, 3D isometric pillars & smoked-glass offering cards */}
            <BrandOfferings
              brandName={brand.name}
              brandTagline={brand.tagline}
              offerings={brand.offerings || []}
              metrics={scopedMetrics}
            />

            {/* Mid-page kinetic solid-accent plate unfolding out of the brand logo and folding back */}
            <BrandLogoPlate key={`plate-${brand.slug}`} brand={brand} />

            {/* Cadence matrix, circular accent ring gauge, 12-bar meter, DragMeter & VentureGrowthChart */}
            <BrandMetrics brand={brand} metrics={scopedMetrics} theme={resolvedTheme} />

            {/* Brand story, mission & vision (hides if empty) */}
            <BrandStory brand={brand} />

            {/* CMS Custom sections respecting isVisible (hides if none visible) */}
            <BrandCustomSections brand={brand} sections={brand.customSections || []} />

            {/* Visual gallery + lightbox modal (hides if empty) */}
            <BrandGallery
              gallery={brand.gallery || []}
              lightboxImage={lightboxImage}
              onSelectImage={setLightboxImage}
            />

            {/* Linked initiatives under this brand (hides if empty) */}
            <BrandProjects brandName={brand.name} projects={relatedProjects} />

            {/* Split dark-glass + solid-accent CTA */}
            <BrandCTA brand={brand} safeWebsiteUrl={safeWebsiteUrl} safeEmail={safeEmail} />
          </main>

          {/* Brand footer with sanitized social links, return to RHT Ventures, and peer brands */}
          <BrandFooter brand={brand} otherBrands={otherBrands} />
        </>
      ) : (
        <BrandAlternativeLayout
          layout={pageLayout}
          brand={brand}
          theme={resolvedTheme}
          anchors={anchors}
          scopedMetrics={scopedMetrics}
          relatedProjects={relatedProjects}
          otherBrands={otherBrands}
          safeWebsiteUrl={safeWebsiteUrl}
          safeEmail={safeEmail}
          lightboxImage={lightboxImage}
          onSelectImage={setLightboxImage}
        />
      )}
    </div>
  );
};

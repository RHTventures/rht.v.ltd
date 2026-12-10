import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { useEcosystem } from '../context/EcosystemContext';
import type { PageSection } from '../types/cms';
import { sanitizeUrl } from '../utils/ecosystem';
import { SafeImage } from '../components/shared/SafeImage';
import { SeoHead } from '../components/shared/SeoHead';

const TONE_CLASSES: Record<PageSection['backgroundTone'], string> = {
  obsidian: 'bg-[#07080A]',
  graphite: 'bg-[#0D0F14]',
  elevated: 'bg-[#121620]',
};

const SPACING_CLASSES: Record<PageSection['spacing'], string> = {
  compact: 'py-12',
  standard: 'py-20',
  spacious: 'py-28',
};

export const SectionRenderer: React.FC<{ section: PageSection }> = ({ section }) => {
  const { brands, projects, experiences, corporateProfile, mediaAssets } = useEcosystem();

  const publishedBrands = brands.filter((b) => b.status === 'published');
  const publishedProjects = projects.filter((p) => p.status === 'published');
  const visibleExperiences = experiences.filter((e) => e.isVisible);
  const safeCta = sanitizeUrl(section.ctaHref);

  const isCentered = section.layout === 'centered';

  return (
    <section
      className={`${TONE_CLASSES[section.backgroundTone]} ${SPACING_CLASSES[section.spacing]} border-b border-white/8 text-[#F4F5F7]`}
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-10">
        {section.type === 'hero' && (
          <div className={isCentered ? 'text-center max-w-3xl mx-auto space-y-6' : 'grid grid-cols-1 lg:grid-cols-12 gap-10 items-center'}>
            <div className={isCentered ? 'space-y-6' : 'lg:col-span-7 space-y-6'}>
              {section.subheading && (
                <p className="text-xs uppercase tracking-[0.22em] text-[#C8A97E]">
                  {section.subheading}
                </p>
              )}
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-light tracking-[-0.025em] leading-[1.08]">
                {section.heading}
              </h1>
              {section.body && (
                <p className="text-base text-[#98A0AE] leading-relaxed">{section.body}</p>
              )}
              {section.ctaLabel && safeCta && (
                <div className="pt-2">
                  <Link
                    to={safeCta}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#C8A97E] text-[#07080A] text-sm font-medium hover:bg-[#D7BA92] transition-colors"
                  >
                    {section.ctaLabel}
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>
            {!isCentered && section.mediaUrl && (
              <div className="lg:col-span-5 rounded-xl overflow-hidden border border-white/10">
                <SafeImage src={section.mediaUrl} alt={section.heading} className="w-full aspect-[4/3] object-cover" />
              </div>
            )}
          </div>
        )}

        {(section.type === 'about' || section.type === 'services' || section.type === 'testimonials') && (
          <div className={isCentered ? 'text-center max-w-3xl mx-auto space-y-5' : 'grid grid-cols-1 lg:grid-cols-12 gap-10 items-start'}>
            <div className={isCentered ? 'space-y-4' : 'lg:col-span-5 space-y-3'}>
              {section.subheading && (
                <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E]">{section.subheading}</p>
              )}
              <h2 className="font-display text-3xl sm:text-4xl font-light tracking-[-0.02em]">
                {section.heading}
              </h2>
            </div>
            <div className={isCentered ? 'space-y-6' : 'lg:col-span-7 space-y-6'}>
              {section.body && (
                <p className="text-base text-[#B6BDC9] leading-relaxed whitespace-pre-line">
                  {section.body}
                </p>
              )}
              {section.mediaUrl && (
                <div className="rounded-xl overflow-hidden border border-white/10">
                  <SafeImage src={section.mediaUrl} alt={section.heading} className="w-full aspect-[16/9] object-cover" />
                </div>
              )}
            </div>
          </div>
        )}

        {section.type === 'statistics' && (
          <div className="space-y-8">
            <div className="max-w-2xl space-y-3">
              {section.subheading && (
                <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E]">{section.subheading}</p>
              )}
              <h2 className="font-display text-3xl font-light">{section.heading}</h2>
              {section.body && <p className="text-sm text-[#98A0AE]">{section.body}</p>}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
              <div className="p-6 rounded-xl border border-white/10 bg-[#07080A]">
                <p className="text-3xl font-display font-light tabular-nums text-[#C8A97E]">
                  {publishedBrands.length}
                </p>
                <p className="text-xs uppercase tracking-[0.15em] text-[#98A0AE] mt-2">
                  Published Brands
                </p>
              </div>
              <div className="p-6 rounded-xl border border-white/10 bg-[#07080A]">
                <p className="text-3xl font-display font-light tabular-nums text-[#C8A97E]">
                  {publishedProjects.length}
                </p>
                <p className="text-xs uppercase tracking-[0.15em] text-[#98A0AE] mt-2">
                  Active Initiatives
                </p>
              </div>
              <div className="p-6 rounded-xl border border-white/10 bg-[#07080A]">
                <p className="text-3xl font-display font-light tabular-nums text-[#C8A97E]">
                  {corporateProfile.coreValues?.length || 0}
                </p>
                <p className="text-xs uppercase tracking-[0.15em] text-[#98A0AE] mt-2">
                  Operating Pillars
                </p>
              </div>
            </div>
          </div>
        )}

        {section.type === 'brands' && (
          <div className="space-y-8">
            <div className="max-w-2xl space-y-2">
              {section.subheading && (
                <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E]">{section.subheading}</p>
              )}
              <h2 className="font-display text-3xl font-light">{section.heading}</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {publishedBrands.map((b) => (
                <Link
                  key={b.id}
                  to={`/ventures/brands/${b.slug}`}
                  className="p-6 rounded-xl border border-white/10 bg-[#07080A] hover:border-[#C8A97E]/50 transition-colors space-y-3"
                >
                  <p className="text-xs uppercase tracking-[0.16em]" style={{ color: b.theme.accent }}>
                    {b.category}
                  </p>
                  <h3 className="font-display text-xl font-medium">{b.name}</h3>
                  <p className="text-sm text-[#98A0AE] line-clamp-3">{b.description}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {section.type === 'projects' && (
          <div className="space-y-8">
            <div className="max-w-2xl space-y-2">
              {section.subheading && (
                <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E]">{section.subheading}</p>
              )}
              <h2 className="font-display text-3xl font-light">{section.heading}</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {publishedProjects.slice(0, 6).map((p) => (
                <Link
                  key={p.id}
                  to={`/projects?project=${encodeURIComponent(p.slug)}`}
                  className="p-6 rounded-xl border border-white/10 bg-[#07080A] hover:border-[#C8A97E]/50 transition-colors space-y-2"
                >
                  <p className="text-xs font-mono text-[#C8A97E]">{p.category}</p>
                  <h3 className="font-display text-lg font-medium">{p.title}</h3>
                  <p className="text-sm text-[#98A0AE] line-clamp-3">{p.summary}</p>
                </Link>
              ))}
            </div>
          </div>
        )}

        {section.type === 'timeline' && (
          <div className="space-y-8">
            <h2 className="font-display text-3xl font-light">{section.heading}</h2>
            <div className="space-y-4 border-l border-white/15 pl-6">
              {visibleExperiences.map((exp) => (
                <div key={exp.id} className="space-y-1">
                  <p className="text-xs font-mono text-[#C8A97E]">{exp.period}</p>
                  <h3 className="text-base font-medium">{exp.title} — {exp.organization}</h3>
                  {exp.description && <p className="text-sm text-[#98A0AE]">{exp.description}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {section.type === 'gallery' && (
          <div className="space-y-8">
            <h2 className="font-display text-3xl font-light">{section.heading}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {mediaAssets
                .filter((m) => m.assetType === 'image' || m.assetType === 'logo')
                .slice(0, 6)
                .map((m) => (
                  <div key={m.id} className="rounded-xl overflow-hidden border border-white/10 bg-[#07080A]">
                    <SafeImage src={m.url} alt={m.altText || m.filename} className="w-full aspect-[16/10] object-cover" />
                  </div>
                ))}
            </div>
          </div>
        )}

        {(section.type === 'contact' || section.type === 'footer') && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 p-8 rounded-xl border border-white/10 bg-[#07080A]">
            <div className="space-y-2 max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-light">{section.heading}</h2>
              {section.body && <p className="text-sm text-[#98A0AE]">{section.body}</p>}
            </div>
            <Link
              to={safeCta || '/contact'}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#C8A97E] text-[#07080A] text-sm font-medium hover:bg-[#D7BA92] shrink-0"
            >
              {section.ctaLabel || 'Open Contact Desk'}
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
};

export const DynamicCmsPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { pages, siteSettings, isStaff } = useEcosystem();

  const page = pages.find(
    (p) => p.slug === slug && (p.status === 'published' || isStaff)
  );

  if (!page) {
    return (
      <section className="max-w-4xl mx-auto px-6 lg:px-10 py-28 text-center">
        <p className="text-xs uppercase tracking-[0.2em] text-[#C8A97E] mb-4">Page Registry</p>
        <h1 className="font-display text-4xl font-light text-[#F4F5F7] mb-5">Page not found</h1>
        <p className="text-sm text-[#98A0AE] mb-8">
          This custom page is either unpublished or does not exist.
        </p>
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/15 text-sm text-[#F4F5F7] hover:border-[#C8A97E]"
        >
          <ArrowLeft className="w-4 h-4" />
          Return Home
        </Link>
      </section>
    );
  }

  return (
    <div>
      <SeoHead
        seo={page.seo}
        fallbackTitle={`${page.title} — ${siteSettings.siteName}`}
        fallbackDescription={siteSettings.seoDefaults.description}
      />
      {page.sections
        .filter((s) => s.isVisible)
        .map((section) => (
          <SectionRenderer key={section.id} section={section} />
        ))}
    </div>
  );
};

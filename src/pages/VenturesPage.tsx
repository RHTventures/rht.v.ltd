import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { useEcosystem } from '../context/EcosystemContext';
import { SafeImage } from '../components/shared/SafeImage';
import { VentureConstellationScene } from '../components/three/VentureConstellationScene';
import { VentureGrowthChart } from '../components/shared/VentureGrowthChart';
import { SeoHead } from '../components/shared/SeoHead';
import { STARTER_ASSETS } from '../data/starterData';
import type { GalleryItem } from '../types/cms';

export const VenturesPage: React.FC = () => {
  const { corporateProfile, brands, brandMetrics, achievements, siteSettings } = useEcosystem();
  const publishedBrands = brands.filter((b) => b.status === 'published');
  const corporateAchievements = achievements.filter((a) => a.isVisible && a.scope === 'corporate');

  const [focusedBrandSlug, setFocusedBrandSlug] = useState<string>('');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const focusedBrand = publishedBrands.find((b) => b.slug === focusedBrandSlug) || null;

  return (
    <div className="space-y-24 pb-24">
      <SeoHead
        fallbackTitle={`${corporateProfile.name} — Corporate Profile & Portfolio`}
        fallbackDescription={corporateProfile.summary}
        jsonLd={{
          '@type': 'Organization',
          name: corporateProfile.name,
          description: corporateProfile.summary,
        }}
      />

      {/* Corporate Architectural Banner */}
      <section className="border-b border-[var(--rht-border)] bg-[var(--rht-surface)]">
        <div className="max-w-7xl mx-auto px-6 py-20 space-y-10">
          <div className="max-w-3xl space-y-5">
            <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">
              Parent Holding Identity · {corporateProfile.location || siteSettings.siteName}
            </p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-medium tracking-tight leading-[1.08]">
              {corporateProfile.name}
            </h1>
            <p className="text-lg text-[var(--rht-text-muted)] leading-relaxed">
              {corporateProfile.headline}
            </p>
            <p className="text-base text-[var(--rht-text-muted)] leading-relaxed">
              {corporateProfile.summary}
            </p>
          </div>
          <div className="rounded-xl overflow-hidden border border-[var(--rht-border)] aspect-[16/7] bg-[#07080A]">
            <SafeImage
              src={corporateProfile.heroImageUrl}
              fallbackSrc={STARTER_ASSETS.corporateHq}
              alt={`${corporateProfile.name} architectural concept`}
              className="w-full h-full object-cover"
              loading="eager"
            />
          </div>
        </div>
      </section>

      {/* Vision, Mission, Philosophy & Core Values */}
      <section className="max-w-7xl mx-auto px-6 space-y-14">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-7 rounded-xl border border-[var(--rht-border)] bg-[var(--rht-surface)] space-y-3">
            <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">01. Vision</p>
            <h2 className="text-xl font-display font-medium">Long-Horizon Mandate</h2>
            <p className="text-sm text-[var(--rht-text-muted)] leading-relaxed">
              {corporateProfile.vision}
            </p>
          </div>
          <div className="p-7 rounded-xl border border-[var(--rht-border)] bg-[var(--rht-surface)] space-y-3">
            <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">02. Mission</p>
            <h2 className="text-xl font-display font-medium">Venture Stewardship</h2>
            <p className="text-sm text-[var(--rht-text-muted)] leading-relaxed">
              {corporateProfile.mission}
            </p>
          </div>
          <div className="p-7 rounded-xl border border-[var(--rht-border)] bg-[var(--rht-surface)] space-y-3">
            <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">03. Philosophy</p>
            <h2 className="text-xl font-display font-medium">Autonomy with Discipline</h2>
            <p className="text-sm text-[var(--rht-text-muted)] leading-relaxed">
              {corporateProfile.philosophy}
            </p>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-display font-medium">Core Corporate Values</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {(corporateProfile.coreValues || []).map((val) => (
              <div key={val.id} className="pt-5 border-t border-[var(--rht-border)] space-y-2">
                <h3 className="text-base font-display font-medium">{val.title}</h3>
                <p className="text-sm text-[var(--rht-text-muted)] leading-relaxed">
                  {val.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive 3D Venture Constellation + Live Portfolio Telemetry */}
      <section className="max-w-7xl mx-auto px-6 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">
              Spatial Portfolio Explorer
            </p>
            <h2 className="text-3xl font-display font-medium">Interactive Brand Ecosystem</h2>
            <p className="text-sm text-[var(--rht-text-muted)]">
              Click any orbital node or brand selector below to focus an operating company and inspect its live roadmap progress.
            </p>
          </div>
          <Link
            to="/ventures/brands"
            className="inline-flex items-center gap-2 text-sm text-[var(--rht-accent)] hover:underline whitespace-nowrap"
          >
            All Business Brands <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8">
            <VentureConstellationScene
              brands={publishedBrands}
              activeSlug={focusedBrandSlug || null}
              onSelectBrand={setFocusedBrandSlug}
            />
          </div>
          <div className="lg:col-span-4 rounded-xl border border-[var(--rht-border)] bg-[var(--rht-surface)] p-7 flex flex-col justify-between gap-6">
            {focusedBrand ? (
              <>
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-[var(--rht-text-muted)]">
                      {focusedBrand.category}
                    </span>
                    <span
                      className="w-3 h-3 rounded-xs"
                      style={{ backgroundColor: focusedBrand.theme.accent }}
                    />
                  </div>
                  <h3 className="text-2xl font-display font-medium">{focusedBrand.name}</h3>
                  <p className="text-sm text-[var(--rht-text-muted)] leading-relaxed">
                    {focusedBrand.description}
                  </p>
                </div>
                <div className="space-y-3 pt-4 border-t border-[var(--rht-border)]">
                  <Link
                    to={`/ventures/brands/${focusedBrand.slug}`}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg text-[#07080A] transition-opacity hover:opacity-90"
                    style={{ backgroundColor: focusedBrand.theme.accent }}
                  >
                    Open Brand Page <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setFocusedBrandSlug('')}
                    className="w-full py-2 text-xs text-[var(--rht-text-muted)] hover:text-[var(--rht-text)]"
                  >
                    Reset Constellation View
                  </button>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col justify-between gap-6">
                <div className="space-y-3">
                  <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">
                    Holding Overview
                  </p>
                  <h3 className="text-2xl font-display font-medium">
                    {publishedBrands.length} Active Operating Brands
                  </h3>
                  <p className="text-sm text-[var(--rht-text-muted)] leading-relaxed">
                    Select any node in the 3D orbital viewport to inspect an individual brand’s identity, mandate, and milestone progression.
                  </p>
                </div>
                <ul className="space-y-2.5 border-t border-[var(--rht-border)] pt-4">
                  {publishedBrands.map((b) => (
                    <li key={b.id}>
                      <button
                        type="button"
                        onClick={() => setFocusedBrandSlug(b.slug)}
                        className="w-full flex items-center justify-between text-left py-1.5 text-sm text-[var(--rht-text)] hover:text-[var(--rht-accent)] transition-colors"
                      >
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-xs"
                            style={{ backgroundColor: b.theme.accent }}
                          />
                          {b.name}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-[var(--rht-text-muted)]" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <VentureGrowthChart
          brands={publishedBrands}
          metrics={brandMetrics}
          selectedBrandSlug={focusedBrandSlug || undefined}
          height={280}
        />
      </section>

      {/* Leadership & Strategic Initiatives */}
      <section className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 pt-12 border-t border-[var(--rht-border)]">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">Governance</p>
            <h2 className="text-2xl font-display font-medium">Corporate Leadership</h2>
          </div>
          <div className="space-y-5">
            {(corporateProfile.leadership || []).map((member) => (
              <div
                key={member.id}
                className="flex items-start gap-4 p-5 rounded-xl border border-[var(--rht-border)] bg-[var(--rht-surface)]"
              >
                <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-[#07080A]">
                  <SafeImage
                    src={member.avatarUrl}
                    alt={member.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-display font-medium">{member.name}</h3>
                  <p className="text-xs text-[var(--rht-accent)]">{member.role}</p>
                  <p className="text-xs text-[var(--rht-text-muted)] leading-relaxed">
                    {member.bio}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2">
            <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">
              Verified Records
            </p>
            <h2 className="text-2xl font-display font-medium">
              Strategic Initiatives &amp; Milestones
            </h2>
          </div>
          <div className="divide-y divide-[var(--rht-border)] border-t border-b border-[var(--rht-border)]">
            {corporateAchievements.map((item) => (
              <div key={item.id} className="py-5 space-y-1.5">
                <p className="text-xs text-[var(--rht-text-muted)]">
                  {item.kind} · {item.dateLabel}
                </p>
                <h3 className="text-base font-display font-medium">{item.title}</h3>
                {item.summary && (
                  <p className="text-sm text-[var(--rht-text-muted)] leading-relaxed">
                    {item.summary}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Corporate Media Gallery with Lightbox */}
      {(corporateProfile.mediaGallery || []).length > 0 && (
        <section className="max-w-7xl mx-auto px-6 space-y-6 pt-12 border-t border-[var(--rht-border)]">
          <h2 className="text-2xl font-display font-medium">Corporate Visual Archive</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(corporateProfile.mediaGallery || []).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxItem(item)}
                className="group text-left rounded-xl overflow-hidden border border-[var(--rht-border)] bg-[var(--rht-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--rht-accent)]"
              >
                <div className="aspect-[16/10] overflow-hidden">
                  <SafeImage
                    src={item.url}
                    alt={item.alt}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                  />
                </div>
                <p className="p-4 text-xs text-[var(--rht-text-muted)]">{item.caption}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.caption}
          className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-6"
          onClick={() => setLightboxItem(null)}
        >
          <div className="max-w-4xl w-full space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between text-sm text-[#F4F5F7]">
              <span>{lightboxItem.caption}</span>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Close media viewer"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden border border-white/15 bg-[#07080A]">
              <SafeImage
                src={lightboxItem.url}
                alt={lightboxItem.alt}
                className="w-full max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

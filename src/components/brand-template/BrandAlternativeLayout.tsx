import React from 'react';
import { ArrowUpRight, Mail } from 'lucide-react';
import type {
  BrandEntity,
  BrandMetric,
  BrandPageLayoutId,
  ProjectItem,
} from '../../types/cms';
import { SafeImage } from '../shared/SafeImage';
import { VentureGrowthChart } from '../shared/VentureGrowthChart';
import type { ResolvedRelayTheme } from './brandTheme';
import { BrandNav, type BrandNavAnchor } from './BrandNav';
import { BrandGallery } from './BrandGallery';
import { BrandCustomSections } from './BrandCustomSections';
import { BrandProjects } from './BrandProjects';
import { BrandFooter } from './BrandFooter';

interface BrandAlternativeLayoutProps {
  layout: Exclude<BrandPageLayoutId, 'relay-lightstream'>;
  brand: BrandEntity;
  theme: ResolvedRelayTheme;
  anchors: BrandNavAnchor[];
  scopedMetrics: BrandMetric[];
  relatedProjects: ProjectItem[];
  otherBrands: BrandEntity[];
  safeWebsiteUrl: string;
  safeEmail: string;
  lightboxImage: { url: string; caption: string; alt: string } | null;
  onSelectImage: (item: { url: string; caption: string; alt: string } | null) => void;
}

export const BrandAlternativeLayout: React.FC<BrandAlternativeLayoutProps> = ({
  layout,
  brand,
  theme,
  anchors,
  scopedMetrics,
  relatedProjects,
  otherBrands,
  safeWebsiteUrl,
  safeEmail,
  lightboxImage,
  onSelectImage,
}) => {
  const isDossier = layout === 'minimal-dossier';
  const offerings = brand.offerings || [];
  const hasStory = Boolean(
    brand.story?.trim() || brand.mission?.trim() || brand.vision?.trim()
  );

  return (
    <>
      <BrandNav brand={brand} anchors={anchors} safeWebsiteUrl={safeWebsiteUrl} />

      <main className="relative z-10">
        {/* Hero Header */}
        <section
          className={`mx-auto px-5 sm:px-6 lg:px-10 pt-28 sm:pt-32 pb-16 lg:pb-20 ${
            isDossier ? 'max-w-4xl' : 'max-w-7xl'
          }`}
        >
          <div
            className={
              isDossier
                ? 'space-y-6'
                : 'grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-end'
            }
          >
            <div className={isDossier ? 'space-y-5' : 'lg:col-span-7 space-y-5'}>
              <p
                className="text-xs font-mono-tabular uppercase tracking-[0.2em]"
                style={{ color: 'var(--relay-accent-text)' }}
              >
                {brand.category} · RHT Ventures Operating Brand
              </p>
              <h1
                className={`${
                  isDossier
                    ? 'text-4xl sm:text-5xl'
                    : 'text-4xl sm:text-6xl lg:text-7xl'
                } font-medium tracking-[-0.03em] leading-[1.02]`}
                style={{
                  fontFamily: 'var(--relay-display-font)',
                  color: 'var(--relay-text)',
                }}
              >
                {brand.name}
              </h1>
              {brand.tagline && (
                <p
                  className="text-lg sm:text-xl leading-relaxed"
                  style={{ color: 'var(--relay-text)', opacity: 0.9 }}
                >
                  {brand.tagline}
                </p>
              )}
              <p
                className="text-sm sm:text-base leading-relaxed max-w-2xl"
                style={{ color: 'var(--relay-muted)' }}
              >
                {brand.description}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                {safeWebsiteUrl && (
                  <a
                    href={safeWebsiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--relay-accent)',
                      color: 'var(--relay-on-accent)',
                      borderRadius: 'var(--relay-radius)',
                    }}
                  >
                    Visit Website
                    <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
                {safeEmail && (
                  <a
                    href={`mailto:${safeEmail}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium border transition-colors"
                    style={{
                      borderColor: 'var(--relay-border-strong)',
                      color: 'var(--relay-text)',
                      borderRadius: 'var(--relay-radius)',
                    }}
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    Direct Inquiry
                  </a>
                )}
              </div>
            </div>

            {!isDossier && brand.coverImageUrl && (
              <div className="lg:col-span-5">
                <div
                  className="aspect-[4/3] overflow-hidden border"
                  style={{
                    backgroundColor: 'var(--relay-surface)',
                    borderColor: 'var(--relay-border)',
                    borderRadius: 'var(--relay-radius)',
                  }}
                >
                  <SafeImage
                    src={brand.coverImageUrl}
                    alt={`${brand.name} showcase`}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}
          </div>

          {isDossier && brand.coverImageUrl && (
            <div
              className="mt-10 aspect-[16/8] overflow-hidden border"
              style={{
                backgroundColor: 'var(--relay-surface)',
                borderColor: 'var(--relay-border)',
                borderRadius: 'var(--relay-radius)',
              }}
            >
              <SafeImage
                src={brand.coverImageUrl}
                alt={`${brand.name} executive dossier cover`}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </section>

        {/* Offerings / Capabilities */}
        {offerings.length > 0 && (
          <section
            id="capabilities"
            className={`mx-auto px-5 sm:px-6 lg:px-10 py-16 lg:py-20 border-t ${
              isDossier ? 'max-w-4xl' : 'max-w-7xl'
            }`}
            style={{ borderColor: 'var(--relay-border)' }}
          >
            <div className="mb-10 space-y-2">
              <p
                className="text-xs font-mono-tabular uppercase tracking-[0.2em]"
                style={{ color: 'var(--relay-accent-text)' }}
              >
                01 · Capabilities &amp; Offerings
              </p>
              <h2
                className="text-2xl sm:text-4xl font-medium tracking-[-0.025em]"
                style={{ fontFamily: 'var(--relay-display-font)' }}
              >
                Core Operating Mandate
              </h2>
            </div>

            <div
              className={
                isDossier
                  ? 'divide-y border-y'
                  : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
              }
              style={{ borderColor: 'var(--relay-border)' }}
            >
              {offerings.map((item, idx) =>
                isDossier ? (
                  <div
                    key={item.id}
                    className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-baseline"
                  >
                    <span
                      className="sm:col-span-1 text-xs font-mono-tabular"
                      style={{ color: 'var(--relay-accent-text)' }}
                    >
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="sm:col-span-4">
                      <h3 className="text-base font-medium" style={{ color: 'var(--relay-text)' }}>
                        {item.title}
                      </h3>
                      <p
                        className="text-[11px] font-mono-tabular uppercase tracking-wider mt-0.5"
                        style={{ color: 'var(--relay-muted)' }}
                      >
                        {item.category}
                      </p>
                    </div>
                    <p
                      className="sm:col-span-7 text-sm leading-relaxed"
                      style={{ color: 'var(--relay-muted)' }}
                    >
                      {item.description}
                    </p>
                  </div>
                ) : (
                  <article
                    key={item.id}
                    className="p-6 border flex flex-col justify-between gap-5"
                    style={{
                      backgroundColor: 'var(--relay-surface)',
                      borderColor: 'var(--relay-border)',
                      borderRadius: 'var(--relay-radius)',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className="text-xs font-mono-tabular"
                        style={{ color: 'var(--relay-accent-text)' }}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span
                        className="text-[11px] font-mono-tabular uppercase tracking-wider"
                        style={{ color: 'var(--relay-muted)' }}
                      >
                        {item.category}
                      </span>
                    </div>
                    <div className="space-y-2">
                      <h3
                        className="text-xl font-medium tracking-[-0.02em]"
                        style={{
                          fontFamily: 'var(--relay-display-font)',
                          color: 'var(--relay-text)',
                        }}
                      >
                        {item.title}
                      </h3>
                      <p
                        className="text-sm leading-relaxed"
                        style={{ color: 'var(--relay-muted)' }}
                      >
                        {item.description}
                      </p>
                    </div>
                  </article>
                )
              )}
            </div>
          </section>
        )}

        {/* Live KPI Trajectory */}
        {scopedMetrics.length > 0 && (
          <section
            id="metrics"
            className={`mx-auto px-5 sm:px-6 lg:px-10 py-16 lg:py-20 border-t ${
              isDossier ? 'max-w-4xl' : 'max-w-7xl'
            }`}
            style={{ borderColor: 'var(--relay-border)' }}
          >
            <div className="mb-8 space-y-2">
              <p
                className="text-xs font-mono-tabular uppercase tracking-[0.2em]"
                style={{ color: 'var(--relay-accent-text)' }}
              >
                02 · Verified Progress
              </p>
              <h2
                className="text-2xl sm:text-4xl font-medium tracking-[-0.025em]"
                style={{ fontFamily: 'var(--relay-display-font)' }}
              >
                Live Milestone Telemetry
              </h2>
            </div>

            <div
              className="p-6 border"
              style={{
                backgroundColor: 'var(--relay-surface)',
                borderColor: 'var(--relay-border)',
                borderRadius: 'var(--relay-radius)',
              }}
            >
              <VentureGrowthChart
                brands={[brand]}
                metrics={scopedMetrics}
                selectedBrandSlug={brand.slug}
                height={isDossier ? 240 : 300}
                themeOverride={{
                  surface: theme.surface,
                  text: theme.text,
                  mutedText: theme.muted,
                  border: theme.border,
                  accent: theme.accent,
                  isLight: theme.isLight,
                  radius: theme.radius,
                }}
              />
            </div>
          </section>
        )}

        {/* Brand Story, Mission & Vision */}
        {hasStory && (
          <section
            id="story"
            className={`mx-auto px-5 sm:px-6 lg:px-10 py-16 lg:py-20 border-t ${
              isDossier ? 'max-w-4xl' : 'max-w-7xl'
            }`}
            style={{ borderColor: 'var(--relay-border)' }}
          >
            <div className="mb-10 space-y-2">
              <p
                className="text-xs font-mono-tabular uppercase tracking-[0.2em]"
                style={{ color: 'var(--relay-accent-text)' }}
              >
                03 · Strategic Architecture
              </p>
              <h2
                className="text-2xl sm:text-4xl font-medium tracking-[-0.025em]"
                style={{ fontFamily: 'var(--relay-display-font)' }}
              >
                Thesis, Mission &amp; Vision
              </h2>
            </div>

            {brand.story && (
              <p
                className="text-base sm:text-lg leading-relaxed max-w-3xl mb-10"
                style={{ color: 'var(--relay-text)', opacity: 0.9 }}
              >
                {brand.story}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {brand.mission && (
                <div
                  className="p-6 border space-y-2"
                  style={{
                    backgroundColor: 'var(--relay-surface)',
                    borderColor: 'var(--relay-border)',
                    borderRadius: 'var(--relay-radius)',
                  }}
                >
                  <p
                    className="text-xs font-mono-tabular uppercase tracking-[0.18em]"
                    style={{ color: 'var(--relay-accent-text)' }}
                  >
                    Mission
                  </p>
                  <p
                    className="text-sm sm:text-base leading-relaxed"
                    style={{ color: 'var(--relay-muted)' }}
                  >
                    {brand.mission}
                  </p>
                </div>
              )}
              {brand.vision && (
                <div
                  className="p-6 border space-y-2"
                  style={{
                    backgroundColor: 'var(--relay-surface)',
                    borderColor: 'var(--relay-border)',
                    borderRadius: 'var(--relay-radius)',
                  }}
                >
                  <p
                    className="text-xs font-mono-tabular uppercase tracking-[0.18em]"
                    style={{ color: 'var(--relay-accent-text)' }}
                  >
                    Vision
                  </p>
                  <p
                    className="text-sm sm:text-base leading-relaxed"
                    style={{ color: 'var(--relay-muted)' }}
                  >
                    {brand.vision}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        <BrandCustomSections brand={brand} sections={brand.customSections || []} />

        {!isDossier && (
          <BrandGallery
            gallery={brand.gallery || []}
            lightboxImage={lightboxImage}
            onSelectImage={onSelectImage}
          />
        )}

        <BrandProjects brandName={brand.name} projects={relatedProjects} />

        {/* Closing Contact Strip */}
        <section
          className={`mx-auto px-5 sm:px-6 lg:px-10 py-16 lg:py-20 border-t ${
            isDossier ? 'max-w-4xl' : 'max-w-7xl'
          }`}
          style={{ borderColor: 'var(--relay-border)' }}
        >
          <div
            className="p-8 sm:p-10 border flex flex-col md:flex-row md:items-center justify-between gap-6"
            style={{
              backgroundColor: 'var(--relay-surface)',
              borderColor: 'var(--relay-border)',
              borderRadius: 'var(--relay-radius)',
            }}
          >
            <div className="space-y-2 max-w-xl">
              <p
                className="text-xs font-mono-tabular uppercase tracking-[0.2em]"
                style={{ color: 'var(--relay-accent-text)' }}
              >
                Partner Channel
              </p>
              <h2
                className="text-2xl sm:text-3xl font-medium tracking-[-0.02em]"
                style={{ fontFamily: 'var(--relay-display-font)' }}
              >
                Connect with {brand.name}
              </h2>
              <p className="text-sm" style={{ color: 'var(--relay-muted)' }}>
                Operating independently under RHT Ventures Ltd. Reach out for commercial partnerships or institutional dialogue.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              {safeEmail && (
                <a
                  href={`mailto:${safeEmail}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--relay-accent)',
                    color: 'var(--relay-on-accent)',
                    borderRadius: 'var(--relay-radius)',
                  }}
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  {safeEmail}
                </a>
              )}
              {safeWebsiteUrl && (
                <a
                  href={safeWebsiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium border"
                  style={{
                    borderColor: 'var(--relay-border-strong)',
                    color: 'var(--relay-text)',
                    borderRadius: 'var(--relay-radius)',
                  }}
                >
                  Website
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </section>
      </main>

      <BrandFooter brand={brand} otherBrands={otherBrands} />
    </>
  );
};

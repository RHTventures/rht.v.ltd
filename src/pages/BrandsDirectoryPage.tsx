import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import { useEcosystem } from '../context/EcosystemContext';
import { SafeImage } from '../components/shared/SafeImage';
import { SeoHead } from '../components/shared/SeoHead';
import { resolveRelayTheme } from '../components/brand-template/brandTheme';
import { BrandLogoMark } from '../components/brand-template/BrandLogoMark';

export const BrandsDirectoryPage: React.FC = () => {
  const { brands, brandMetrics, siteSettings } = useEcosystem();
  const publishedBrands = useMemo(
    () => brands.filter((b) => b.status === 'published').sort((a, b) => a.sortOrder - b.sortOrder),
    [brands]
  );

  const [selectedSector, setSelectedSector] = useState('All');
  const [queryText, setQueryText] = useState('');

  const sectors = useMemo(() => {
    const unique = Array.from(new Set(publishedBrands.map((b) => b.category)));
    return ['All', ...unique];
  }, [publishedBrands]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return publishedBrands.filter((b) => {
      const catOk = selectedSector === 'All' || b.category === selectedSector;
      const qOk =
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [publishedBrands, selectedSector, queryText]);

  return (
    <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-16 sm:py-20 space-y-14">
      <SeoHead
        fallbackTitle={`Operating Brands — ${siteSettings.siteName}`}
        fallbackDescription="Explore independent business brands operating under RHT Ventures Ltd., each preserving its dedicated visual identity."
      />

      {/* Editorial Directory Header */}
      <section className="relative space-y-5 border-b border-[var(--rht-border)] pb-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">
            RHT Ventures Ltd. · Multi-Brand Portfolio
          </p>
          <p className="text-xs font-mono-tabular text-[var(--rht-text-muted)]">
            {publishedBrands.length} active {publishedBrands.length === 1 ? 'brand' : 'brands'}
          </p>
        </div>
        <h1 className="text-4xl sm:text-5xl font-display font-medium tracking-[-0.03em] leading-[1.05] max-w-3xl">
          Independent Operating Brands
        </h1>
        <p className="text-base text-[var(--rht-text-muted)] max-w-2xl leading-relaxed">
          Each venture operates with its own approved color system, typography, capabilities, and interactive milestone tracker while anchored by RHT Ventures Ltd.
        </p>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--rht-surface)] border border-[var(--rht-border)]">
          {sectors.map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setSelectedSector(sec)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--rht-accent)] ${
                selectedSector === sec
                  ? 'bg-[var(--rht-accent)] text-[#07080A]'
                  : 'text-[var(--rht-text-muted)] hover:text-[var(--rht-text)]'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[var(--rht-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Filter brands..."
            aria-label="Filter business brands"
            className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-xl border border-[var(--rht-border)] bg-[var(--rht-surface)] text-[var(--rht-text)] placeholder:text-[var(--rht-text-muted)] focus:outline-none focus:border-[var(--rht-accent)]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-[var(--rht-border)] bg-[var(--rht-surface)] p-12 text-center">
          <p className="text-sm text-[var(--rht-text-muted)]">
            No published brands match your filter. Add or publish brands inside Admin CMS &gt; Brand Management.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((brand) => {
            const bMetrics = brandMetrics
              .filter((m) => m.brandId === brand.id || m.brandSlug === brand.slug)
              .sort((a, b) => a.sortOrder - b.sortOrder);
            const latest = bMetrics[bMetrics.length - 1];
            const cardTheme = resolveRelayTheme(brand.theme, siteSettings.theme);

            return (
              <Link
                key={brand.id}
                to={`/ventures/brands/${brand.slug}`}
                className="group relative overflow-hidden border flex flex-col transition-all duration-300 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  ...(cardTheme.cssVars as React.CSSProperties),
                  backgroundColor: cardTheme.surface,
                  borderColor: cardTheme.borderStrong,
                  borderRadius: `${Math.min(24, cardTheme.radius + 4)}px`,
                }}
              >
                {/* Relay optical accent hairline at card crown */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] z-10 opacity-75 group-hover:opacity-100 transition-opacity"
                  style={{
                    background: `linear-gradient(90deg, transparent 0%, ${cardTheme.accent} 50%, transparent 100%)`,
                  }}
                />

                {/* Glass window media preview */}
                <div className="relative aspect-[16/10] overflow-hidden bg-black/50">
                  <SafeImage
                    src={brand.coverImageUrl}
                    alt={`${brand.name} brand showcase`}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.035]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.68) 100%)',
                    }}
                  />
                  <div className="absolute bottom-3.5 left-4 flex items-center">
                    <BrandLogoMark brand={brand} size="sm" />
                  </div>
                </div>

                {/* Card content */}
                <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <p
                      className="text-[11px] font-mono-tabular truncate"
                      style={{ color: cardTheme.accentText }}
                    >
                      {brand.category}
                    </p>
                    <h2
                      className="text-2xl font-medium tracking-[-0.02em] leading-snug"
                      style={{
                        color: cardTheme.text,
                        fontFamily: cardTheme.displayFont,
                      }}
                    >
                      {brand.name}
                    </h2>
                    {brand.tagline && (
                      <p
                        className="text-xs font-medium line-clamp-1"
                        style={{ color: cardTheme.text, opacity: 0.82 }}
                      >
                        {brand.tagline}
                      </p>
                    )}
                    <p
                      className="text-sm leading-relaxed line-clamp-3"
                      style={{ color: cardTheme.muted }}
                    >
                      {brand.description}
                    </p>
                  </div>

                  <div
                    className="pt-4 border-t flex items-center justify-between gap-3 text-xs"
                    style={{ borderColor: cardTheme.border }}
                  >
                    <span
                      className="font-mono-tabular truncate"
                      style={{ color: cardTheme.muted }}
                    >
                      {latest
                        ? `${latest.metricName}: ${latest.value}${latest.unit}`
                        : `${(brand.offerings || []).length} capabilities`}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 font-medium shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                      style={{ color: cardTheme.accentText }}
                    >
                      Enter Brand
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

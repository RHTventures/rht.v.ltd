import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail } from 'lucide-react';
import type { BrandEntity, BrandMetric, ProjectItem } from '../../types/cms';
import { GlassWindow } from './GlassWindow';
import { RelayHeading } from './RelayHeading';
import { RevealOnScroll } from './RevealOnScroll';
import { usePrefersReducedMotion } from './useInView';

interface BrandHeroProps {
  brand: BrandEntity;
  metrics: BrandMetric[];
  relatedProjects: ProjectItem[];
  safeWebsiteUrl: string;
  safeEmail: string;
}

export const BrandHero: React.FC<BrandHeroProps> = ({
  brand,
  metrics,
  relatedProjects,
  safeWebsiteUrl,
  safeEmail,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const [activeRailIndex, setActiveRailIndex] = useState(0);

  // Horizontal connected rail items matching Relay's bottom-of-hero ecosystem strip
  const railNodes = useMemo(() => {
    const nodes: { code: string; label: string; href: string }[] = [];

    (brand.offerings || []).forEach((off, idx) => {
      const code = off.title
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase();
      nodes.push({
        code: code || `0${idx + 1}`,
        label: off.title,
        href: '#capabilities',
      });
    });

    relatedProjects.slice(0, 2).forEach((proj) => {
      const code = proj.title
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w[0])
        .join('')
        .toUpperCase();
      nodes.push({
        code: code || 'PR',
        label: proj.title,
        href: '#initiatives',
      });
    });

    if (metrics.length > 0) {
      nodes.push({
        code: 'KPI',
        label: `${metrics.length} milestones`,
        href: '#metrics',
      });
    }

    if (brand.gallery && brand.gallery.length > 0) {
      nodes.push({
        code: 'AR',
        label: 'Visual archive',
        href: '#gallery',
      });
    }

    return nodes.slice(0, 6);
  }, [brand.gallery, brand.offerings, metrics.length, relatedProjects]);

  useEffect(() => {
    if (reducedMotion || railNodes.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveRailIndex((prev) => (prev + 1) % railNodes.length);
    }, 2100);
    return () => window.clearInterval(id);
  }, [railNodes.length, reducedMotion]);

  return (
    <section
      id="top"
      className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 pt-8 pb-12 lg:pt-11 lg:pb-14"
    >
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center min-h-[min(60vh,540px)]">
        {/* Editorial Left Column */}
        <RevealOnScroll className="lg:col-span-6 space-y-6" distancePx={20} blurPx={10}>
          <div
            className="inline-flex items-center gap-2 text-xs font-mono-tabular"
            style={{ color: 'var(--relay-muted)' }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full shrink-0"
              style={{ backgroundColor: 'var(--relay-accent)' }}
              aria-hidden="true"
            />
            <span style={{ color: 'var(--relay-accent-text)' }}>{brand.category}</span>
            <span aria-hidden="true">/</span>
            <span>RHT Ventures</span>
          </div>

          <RelayHeading
            as="h1"
            text={brand.name}
            className="font-medium tracking-[-0.03em] leading-[1.01] break-words"
            style={{
              fontSize: 'clamp(2.65rem, 5.1vw, 4.75rem)',
              color: 'var(--relay-text)',
            }}
          />

          {brand.tagline && (
            <p
              className="text-lg sm:text-xl font-normal leading-relaxed max-w-xl"
              style={{ color: 'var(--relay-text)', opacity: 0.9 }}
            >
              {brand.tagline}
            </p>
          )}

          {brand.description && (
            <p
              className="text-sm sm:text-base leading-relaxed max-w-xl"
              style={{ color: 'var(--relay-muted)' }}
            >
              {brand.description}
            </p>
          )}

          {/* Relay Rounded-Full Primary + Smoked Glass Secondary Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {safeWebsiteUrl ? (
              <a
                href={safeWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-full whitespace-nowrap transition-transform duration-200 hover:-translate-y-0.5"
                style={{
                  backgroundColor: 'var(--relay-accent)',
                  color: 'var(--relay-on-accent)',
                  boxShadow: '0 8px 28px var(--relay-stream-glow)',
                }}
              >
                Visit Website
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <Link
                to={`/contact?brand=${encodeURIComponent(brand.slug)}`}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-full whitespace-nowrap transition-transform duration-200 hover:-translate-y-0.5"
                style={{
                  backgroundColor: 'var(--relay-accent)',
                  color: 'var(--relay-on-accent)',
                  boxShadow: '0 8px 28px var(--relay-stream-glow)',
                }}
              >
                Enquire Now
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}

            {safeEmail ? (
              <a
                href={`mailto:${safeEmail}`}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-full border whitespace-nowrap transition-colors"
                style={{
                  borderColor: 'var(--relay-glass-border)',
                  backgroundColor: 'var(--relay-glass)',
                  color: 'var(--relay-text)',
                  backdropFilter: 'blur(12px)',
                }}
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                Email Desk
              </a>
            ) : (
              <Link
                to={`/contact?brand=${encodeURIComponent(brand.slug)}`}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium rounded-full border whitespace-nowrap transition-colors"
                style={{
                  borderColor: 'var(--relay-glass-border)',
                  backgroundColor: 'var(--relay-glass)',
                  color: 'var(--relay-text)',
                  backdropFilter: 'blur(12px)',
                }}
              >
                Contact Brand Desk
              </Link>
            )}

            {safeWebsiteUrl && (
              <Link
                to={`/contact?brand=${encodeURIComponent(brand.slug)}`}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-mono-tabular whitespace-nowrap transition-opacity opacity-75 hover:opacity-100"
                style={{ color: 'var(--relay-muted)' }}
              >
                Enquire
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            )}
          </div>

          <p className="text-[11px] font-mono-tabular pt-1" style={{ color: 'var(--relay-muted)' }}>
            operating under RHT Ventures Ltd.
            {safeEmail ? ` / ${safeEmail}` : ''}
          </p>
        </RevealOnScroll>

        {/* Right Column: Relay Tilting Glass Workflow Window */}
        <RevealOnScroll className="lg:col-span-6" delayMs={110} distancePx={26} blurPx={14}>
          <GlassWindow brand={brand} metrics={metrics} />
        </RevealOnScroll>
      </div>

      {/* Relay Horizontal Connected Capability Rail */}
      {railNodes.length > 0 && (
        <RevealOnScroll delayMs={180} className="mt-8 lg:mt-10" distancePx={16}>
          <div
            className="pt-6 border-t space-y-4"
            style={{ borderColor: 'var(--relay-border)' }}
          >
            <p
              className="text-xs font-mono-tabular"
              style={{ color: 'var(--relay-muted)' }}
            >
              connected disciplines &amp; tracks inside {brand.name}
            </p>
            <div className="relative flex items-start justify-between gap-3 overflow-x-auto pb-2">
              {/* Connecting dotted rail line */}
              <div
                aria-hidden="true"
                className="pointer-events-none hidden sm:block absolute left-6 right-6 top-6 border-t border-dashed"
                style={{ borderColor: 'var(--relay-border-strong)' }}
              />
              {railNodes.map((node, idx) => {
                const isActive = idx === activeRailIndex;
                return (
                  <a
                    key={`${node.code}-${idx}`}
                    href={node.href}
                    onMouseEnter={() => setActiveRailIndex(idx)}
                    className="relative z-10 flex flex-col items-center gap-2.5 min-w-[84px] max-w-[130px] text-center group"
                  >
                    <span
                      className="w-12 h-12 rounded-xl border flex items-center justify-center font-mono-tabular text-xs font-semibold transition-all duration-300"
                      style={{
                        backgroundColor: isActive
                          ? 'var(--relay-accent)'
                          : 'var(--relay-glass)',
                        borderColor: isActive
                          ? 'var(--relay-accent)'
                          : 'var(--relay-glass-border)',
                        color: isActive
                          ? 'var(--relay-on-accent)'
                          : 'var(--relay-muted)',
                        boxShadow: isActive
                          ? '0 0 26px var(--relay-stream-glow)'
                          : 'none',
                        backdropFilter: 'blur(12px)',
                      }}
                    >
                      {node.code}
                    </span>
                    <span
                      className="text-[11px] font-mono-tabular leading-snug line-clamp-2 transition-colors"
                      style={{
                        color: isActive ? 'var(--relay-text)' : 'var(--relay-muted)',
                      }}
                    >
                      {node.label}
                    </span>
                  </a>
                );
              })}
            </div>
          </div>
        </RevealOnScroll>
      )}
    </section>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail } from 'lucide-react';
import type { BrandEntity } from '../../types/cms';
import { sanitizeUrl } from '../../utils/ecosystem';
import { BrandLogoMark } from './BrandLogoMark';
import { RelayHeading } from './RelayHeading';
import { RevealOnScroll } from './RevealOnScroll';

interface BrandCTAProps {
  brand: BrandEntity;
  safeWebsiteUrl: string;
  safeEmail: string;
}

/**
 * Relay's iconic bottom split CTA block:
 * - Left smoked-glass brand identity card with oversized geometric chevron watermark & square social tiles
 * - Right vibrant solid-accent action card with high-contrast ink, italic-serif headline, and pill CTA bar
 */
export const BrandCTA: React.FC<BrandCTAProps> = ({
  brand,
  safeWebsiteUrl,
  safeEmail,
}) => {
  const safeSocials = (brand.socialLinks || [])
    .map((soc) => ({ ...soc, safeHref: sanitizeUrl(soc.url) }))
    .filter((soc) => Boolean(soc.safeHref))
    .slice(0, 4);

  return (
    <section
      className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 lg:py-24 border-t"
      style={{ borderColor: 'var(--relay-border)' }}
    >
      <RevealOnScroll>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Smoked-Glass Brand Card */}
          <div
            className="lg:col-span-5 relative overflow-hidden border p-8 sm:p-10 flex flex-col justify-between gap-10"
            style={{
              backgroundColor: 'var(--relay-glass)',
              borderColor: 'var(--relay-glass-border)',
              borderRadius: '24px',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
            }}
          >
            {/* Oversized subtle geometric chevron watermark matching Relay's left CTA panel */}
            <svg
              aria-hidden="true"
              viewBox="0 0 180 180"
              className="pointer-events-none absolute -right-4 top-6 w-44 h-44 opacity-[0.07]"
              fill="none"
            >
              <path
                d="M36 28L96 90L36 152"
                stroke="currentColor"
                strokeWidth="22"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M92 28L152 90L92 152"
                stroke="currentColor"
                strokeWidth="22"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            <div className="relative z-10 flex items-center gap-3">
              <BrandLogoMark brand={brand} size="md" />
              <span
                className="text-base font-medium tracking-tight"
                style={{ fontFamily: 'var(--relay-display-font)', color: 'var(--relay-text)' }}
              >
                {brand.name}
              </span>
            </div>

            <div className="relative z-10 space-y-6">
              <p
                className="text-sm sm:text-base leading-relaxed max-w-sm"
                style={{ color: 'var(--relay-muted)' }}
              >
                {brand.tagline || brand.description}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t" style={{ borderColor: 'var(--relay-border)' }}>
                <span className="text-[11px] font-mono-tabular" style={{ color: 'var(--relay-muted)' }}>
                  stay in touch
                </span>
                <div className="flex items-center gap-2">
                  {safeSocials.map((soc) => (
                    <a
                      key={soc.id}
                      href={soc.safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={soc.label}
                      className="px-2.5 h-8 rounded-lg border inline-flex items-center justify-center text-[11px] font-mono-tabular transition-colors hover:opacity-100 opacity-80"
                      style={{
                        borderColor: 'var(--relay-border-strong)',
                        color: 'var(--relay-text)',
                        backgroundColor: 'color-mix(in srgb, var(--relay-bg) 60%, transparent)',
                      }}
                    >
                      {soc.label.slice(0, 3).toLowerCase()}
                    </a>
                  ))}
                  {safeWebsiteUrl &&
                    !safeSocials.some((soc) => soc.safeHref === safeWebsiteUrl) && (
                      <a
                        href={safeWebsiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Visit ${brand.name} website`}
                        className="px-2.5 h-8 rounded-lg border inline-flex items-center justify-center text-[11px] font-mono-tabular transition-colors hover:opacity-100 opacity-80"
                        style={{
                          borderColor: 'var(--relay-border-strong)',
                          color: 'var(--relay-text)',
                          backgroundColor: 'color-mix(in srgb, var(--relay-bg) 60%, transparent)',
                        }}
                      >
                        web
                      </a>
                    )}
                </div>
              </div>
            </div>
          </div>

          {/* Right Solid Vibrant Accent Card matching Relay's bright lime CTA panel */}
          <div
            className="lg:col-span-7 p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-8"
            style={{
              backgroundColor: 'var(--relay-accent)',
              color: 'var(--relay-on-accent)',
              borderRadius: '24px',
              boxShadow: '0 24px 72px var(--relay-stream-glow)',
            }}
          >
            <div className="space-y-3">
              <p
                className="text-xs font-mono-tabular"
                style={{ color: 'var(--relay-on-accent)', opacity: 0.72 }}
              >
                direct brand desk
              </p>
              <RelayHeading
                as="h2"
                text={`Initiate a conversation with ${brand.name}.`}
                className="text-3xl sm:text-4xl font-medium tracking-[-0.03em] leading-[1.08]"
                style={{ color: 'var(--relay-on-accent)' }}
              />
              <p
                className="text-sm sm:text-base leading-relaxed max-w-xl"
                style={{ color: 'var(--relay-on-accent)', opacity: 0.84 }}
              >
                Operating under RHT Ventures Ltd. Enquiries are routed directly to the {brand.name} executive leadership desk.
              </p>
            </div>

            {/* Crisp high-contrast pill action bar matching Relay */}
            <div
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2 pl-5 rounded-full"
              style={{
                backgroundColor: '#FFFFFF',
                color: 'var(--relay-bg)',
              }}
            >
              <span className="text-xs sm:text-sm font-mono-tabular truncate text-[#334155]">
                {safeEmail || `Direct enquiry for ${brand.name}`}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {safeEmail && (
                  <a
                    href={`mailto:${safeEmail}`}
                    aria-label={`Email ${brand.name}`}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-full border border-black/15 text-[#0B0B0D] hover:bg-black/5 transition-colors"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
                <Link
                  to={`/contact?brand=${encodeURIComponent(brand.slug)}`}
                  className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-full whitespace-nowrap transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: '#0B0B0D',
                    color: '#FFFFFF',
                  }}
                >
                  Contact {brand.name}
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </RevealOnScroll>
    </section>
  );
};

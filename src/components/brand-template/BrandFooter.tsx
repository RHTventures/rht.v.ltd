import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import type { BrandEntity } from '../../types/cms';
import { sanitizeUrl } from '../../utils/ecosystem';
import { BrandLogoMark } from './BrandLogoMark';
import { BackToTopButton } from '../ui/BackToTopButton';

interface BrandFooterProps {
  brand: BrandEntity;
  otherBrands: BrandEntity[];
}

export const BrandFooter: React.FC<BrandFooterProps> = ({ brand, otherBrands }) => {
  const safeSocials = (brand.socialLinks || [])
    .map((soc) => ({ ...soc, safeHref: sanitizeUrl(soc.url) }))
    .filter((soc) => Boolean(soc.safeHref));

  return (
    <footer
      className="relative z-10 border-t"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--relay-bg) 88%, transparent)',
        borderColor: 'var(--relay-border)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      }}
    >
      {/* Relay 3-item horizontal fact strip */}
      <div
        className="border-b"
        style={{ borderColor: 'var(--relay-border)' }}
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-4 flex flex-wrap items-center justify-between gap-4 text-[11px] font-mono-tabular" style={{ color: 'var(--relay-muted)' }}>
          <span className="inline-flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: 'var(--relay-accent)' }} aria-hidden="true" />
            {brand.category}
          </span>
          <span>operating under RHT Ventures Ltd.</span>
          <span>{(brand.offerings || []).length} documented capabilities</span>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-14 space-y-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          {/* Brand identity & parent return link */}
          <div className="md:col-span-5 space-y-4">
            <div className="inline-flex items-center gap-3">
              <BrandLogoMark brand={brand} size="md" />
              <span
                className="text-lg font-medium tracking-tight"
                style={{
                  fontFamily: 'var(--relay-display-font)',
                  color: 'var(--relay-text)',
                }}
              >
                {brand.name}
              </span>
            </div>
            {brand.tagline && (
              <p className="text-sm leading-relaxed max-w-sm" style={{ color: 'var(--relay-muted)' }}>
                {brand.tagline}
              </p>
            )}
            <div className="pt-1">
              <Link
                to="/ventures/brands"
                className="inline-flex items-center gap-2 text-sm font-medium transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
                style={{
                  color: 'var(--relay-accent-text)',
                  outlineColor: 'var(--relay-accent)',
                }}
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Back to RHT Ventures
              </Link>
            </div>
          </div>

          {/* Other Published Brands */}
          {otherBrands.length > 0 && (
            <div className="md:col-span-4 space-y-3">
              <h3
                className="text-xs font-mono-tabular tracking-wide"
                style={{ color: 'var(--relay-muted)' }}
              >
                Other Operating Brands
              </h3>
              <ul className="space-y-2.5">
                {otherBrands.map((other) => (
                  <li key={other.id}>
                    <Link
                      to={`/ventures/brands/${other.slug}`}
                      className="group inline-flex items-center gap-2 text-sm transition-colors hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
                      style={{
                        color: 'var(--relay-text)',
                        outlineColor: 'var(--relay-accent)',
                      }}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: other.theme?.accent || 'var(--relay-accent)' }}
                        aria-hidden="true"
                      />
                      <span>{other.name}</span>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 opacity-55 group-hover:opacity-100 transition-opacity"
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Sanitized Social & External Links */}
          {safeSocials.length > 0 && (
            <div className="md:col-span-3 space-y-3">
              <h3
                className="text-xs font-mono-tabular tracking-wide"
                style={{ color: 'var(--relay-muted)' }}
              >
                Channels
              </h3>
              <ul className="space-y-2.5">
                {safeSocials.map((soc) => (
                  <li key={soc.id}>
                    <a
                      href={soc.safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-sm transition-colors hover:underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
                      style={{
                        color: 'var(--relay-text)',
                        outlineColor: 'var(--relay-accent)',
                      }}
                    >
                      {soc.label}
                      <ArrowUpRight className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div
          className="pt-6 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
          style={{
            borderColor: 'var(--relay-border)',
            color: 'var(--relay-muted)',
          }}
        >
          <span>
            {brand.name} · An operating company under RHT Ventures Ltd.
          </span>
          <BackToTopButton
            style={{ color: 'var(--relay-text)' }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          />
        </div>
      </div>
    </footer>
  );
};

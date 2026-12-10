import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight, Menu, X } from 'lucide-react';
import type { BrandEntity } from '../../types/cms';
import { BrandLogoMark } from './BrandLogoMark';

export interface BrandNavAnchor {
  id: string;
  label: string;
}

interface BrandNavProps {
  brand: BrandEntity;
  anchors: BrandNavAnchor[];
  safeWebsiteUrl: string;
}

export const BrandNav: React.FC<BrandNavProps> = ({ brand, anchors, safeWebsiteUrl }) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <header
      className="sticky top-0 z-40 transition-colors duration-300"
      style={{
        backgroundColor: scrolled
          ? 'color-mix(in srgb, var(--relay-bg) 82%, transparent)'
          : 'color-mix(in srgb, var(--relay-bg) 42%, transparent)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        borderBottom: scrolled ? '1px solid var(--relay-border)' : '1px solid transparent',
      }}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-6 lg:gap-8">
        {/* Zone 1: Brand mark (preloader fold target) & wordmark */}
        <a
          href="#top"
          className="inline-flex items-center gap-3 min-w-0 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 rounded-md"
          style={{ outlineColor: 'var(--relay-accent)' }}
        >
          <span data-relay-nav-logo="true" className="inline-flex shrink-0">
            <BrandLogoMark brand={brand} size="sm" />
          </span>
          <span
            className="text-sm sm:text-base font-medium tracking-tight whitespace-nowrap truncate max-w-[160px] sm:max-w-[220px]"
            style={{ fontFamily: 'var(--relay-display-font)', color: 'var(--relay-text)' }}
          >
            {brand.name}
          </span>
        </a>

        {/* Zone 2: Section anchors + All brands back link */}
        <nav
          aria-label={`${brand.name} sections`}
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm"
        >
          <Link
            to="/ventures/brands"
            className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-opacity hover:opacity-100 opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
            style={{ color: 'var(--relay-muted)', outlineColor: 'var(--relay-accent)' }}
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            All brands
          </Link>
          {anchors.slice(0, 5).map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="whitespace-nowrap shrink-0 transition-opacity opacity-80 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-4 rounded"
              style={{ color: 'var(--relay-text)', outlineColor: 'var(--relay-accent)' }}
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Relay rounded-full accent CTA + mobile drawer trigger */}
        <div className="flex items-center gap-3 shrink-0">
          {safeWebsiteUrl ? (
            <a
              href={safeWebsiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full whitespace-nowrap shrink-0 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: 'var(--relay-accent)',
                color: 'var(--relay-on-accent)',
                outlineColor: 'var(--relay-accent)',
              }}
            >
              Visit Site
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          ) : (
            <Link
              to={`/contact?brand=${encodeURIComponent(brand.slug)}`}
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-full whitespace-nowrap shrink-0 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: 'var(--relay-accent)',
                color: 'var(--relay-on-accent)',
                outlineColor: 'var(--relay-accent)',
              }}
            >
              Enquire
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors"
            style={{
              borderColor: 'var(--relay-border-strong)',
              color: 'var(--relay-text)',
              backgroundColor: 'var(--relay-glass)',
            }}
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {menuOpen && (
        <div
          className="md:hidden border-t px-6 py-5 space-y-4"
          style={{
            backgroundColor: 'var(--relay-bg)',
            borderColor: 'var(--relay-border)',
          }}
        >
          <div className="flex flex-col gap-3">
            <Link
              to="/ventures/brands"
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center gap-2 text-sm py-1.5"
              style={{ color: 'var(--relay-muted)' }}
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              All brands
            </Link>
            {anchors.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMenuOpen(false)}
                className="text-base font-medium py-1.5"
                style={{ color: 'var(--relay-text)' }}
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="pt-3 border-t flex flex-wrap gap-3" style={{ borderColor: 'var(--relay-border)' }}>
            <Link
              to={`/contact?brand=${encodeURIComponent(brand.slug)}`}
              onClick={() => setMenuOpen(false)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-xs font-semibold rounded-full"
              style={{
                backgroundColor: 'var(--relay-accent)',
                color: 'var(--relay-on-accent)',
              }}
            >
              Enquire About {brand.name}
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
            {safeWebsiteUrl && (
              <a
                href={safeWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-medium rounded-full border"
                style={{
                  borderColor: 'var(--relay-border-strong)',
                  color: 'var(--relay-text)',
                }}
              >
                Visit Site
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

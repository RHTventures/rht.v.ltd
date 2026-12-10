import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { BrandCustomSection, BrandEntity } from '../../types/cms';
import { RelayHeading } from './RelayHeading';
import { RevealOnScroll } from './RevealOnScroll';

interface BrandCustomSectionsProps {
  brand: BrandEntity;
  sections: BrandCustomSection[];
}

export const BrandCustomSections: React.FC<BrandCustomSectionsProps> = ({ brand, sections }) => {
  const visibleSections = (sections || []).filter(
    (s) => s.isVisible && (s.heading?.trim() || s.body?.trim())
  );

  if (visibleSections.length === 0) return null;

  return (
    <section
      className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 lg:py-24 border-t space-y-10"
      style={{ borderColor: 'var(--relay-border)' }}
    >
      {visibleSections.map((section, idx) => {
        if (section.type === 'cta') {
          return (
            <RevealOnScroll key={section.id} delayMs={idx * 70}>
              <div
                className="border p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8"
                style={{
                  backgroundColor: 'var(--relay-glass)',
                  backdropFilter: 'blur(18px)',
                  WebkitBackdropFilter: 'blur(18px)',
                  borderColor: 'var(--relay-border-strong)',
                  borderRadius: 'var(--relay-radius-lg)',
                }}
              >
                <div className="space-y-3 max-w-2xl">
                  <RelayHeading
                    as="h3"
                    text={section.heading}
                    className="text-2xl sm:text-3xl font-medium tracking-[-0.025em]"
                  />
                  {section.body && (
                    <p
                      className="text-base leading-relaxed"
                      style={{ color: 'var(--relay-muted)' }}
                    >
                      {section.body}
                    </p>
                  )}
                </div>
                <Link
                  to={`/contact?brand=${encodeURIComponent(brand.slug)}`}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-semibold whitespace-nowrap shrink-0 transition-transform duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2"
                  style={{
                    backgroundColor: 'var(--relay-accent)',
                    color: 'var(--relay-on-accent)',
                    outlineColor: 'var(--relay-accent)',
                  }}
                >
                  Connect with {brand.name}
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </RevealOnScroll>
          );
        }

        if (section.type === 'pillars') {
          const lines = section.body
            .split(/\n+/)
            .map((l) => l.trim())
            .filter(Boolean);

          return (
            <RevealOnScroll key={section.id} delayMs={idx * 70}>
              <div
                className="border p-8 sm:p-10 space-y-6"
                style={{
                  backgroundColor: 'var(--relay-glass)',
                  backdropFilter: 'blur(18px)',
                  WebkitBackdropFilter: 'blur(18px)',
                  borderColor: 'var(--relay-border)',
                  borderRadius: 'var(--relay-radius-lg)',
                }}
              >
                <div className="space-y-2">
                  <p
                    className="text-xs font-mono-tabular"
                    style={{ color: 'var(--relay-accent-text)' }}
                  >
                    Pillars
                  </p>
                  <RelayHeading
                    as="h3"
                    text={section.heading}
                    className="text-2xl sm:text-3xl font-medium tracking-[-0.025em]"
                  />
                </div>

                {lines.length > 1 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                    {lines.map((line, lIdx) => (
                      <div
                        key={lIdx}
                        className="border-t pt-4 space-y-1.5"
                        style={{ borderColor: 'var(--relay-border)' }}
                      >
                        <span
                          className="text-xs font-mono-tabular"
                          style={{ color: 'var(--relay-accent-text)' }}
                        >
                          {String(lIdx + 1).padStart(2, '0')}.
                        </span>
                        <p
                          className="text-sm sm:text-base leading-relaxed"
                          style={{ color: 'var(--relay-muted)' }}
                        >
                          {line}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p
                    className="text-base leading-relaxed max-w-3xl"
                    style={{ color: 'var(--relay-muted)' }}
                  >
                    {section.body}
                  </p>
                )}
              </div>
            </RevealOnScroll>
          );
        }

        // 'statement' and 'gallery' editorial callout blocks
        return (
          <RevealOnScroll key={section.id} delayMs={idx * 70}>
            <article
              className="border p-8 sm:p-12 space-y-4"
              style={{
                backgroundColor: 'var(--relay-glass)',
                backdropFilter: 'blur(18px)',
                WebkitBackdropFilter: 'blur(18px)',
                borderColor: 'var(--relay-border)',
                borderRadius: 'var(--relay-radius-lg)',
              }}
            >
              <p
                className="text-xs font-mono-tabular capitalize"
                style={{ color: 'var(--relay-accent-text)' }}
              >
                {section.type}
              </p>
              <RelayHeading
                as="h3"
                text={section.heading}
                className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] max-w-3xl"
              />
              {section.body && (
                <p
                  className="text-base sm:text-lg leading-relaxed max-w-3xl"
                  style={{ color: 'var(--relay-muted)' }}
                >
                  {section.body}
                </p>
              )}
            </article>
          </RevealOnScroll>
        );
      })}
    </section>
  );
};

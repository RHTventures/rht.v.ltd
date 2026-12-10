import React from 'react';
import type { BrandEntity } from '../../types/cms';
import { RelayHeading } from './RelayHeading';
import { RevealOnScroll } from './RevealOnScroll';

interface BrandStoryProps {
  brand: BrandEntity;
}

export const BrandStory: React.FC<BrandStoryProps> = ({ brand }) => {
  const hasStory = Boolean(brand.story?.trim());
  const hasMission = Boolean(brand.mission?.trim());
  const hasVision = Boolean(brand.vision?.trim());

  if (!hasStory && !hasMission && !hasVision) return null;

  return (
    <section
      id="story"
      className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 lg:py-24 border-t"
      style={{ borderColor: 'var(--relay-border)' }}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
        <RevealOnScroll className="lg:col-span-5 space-y-3">
          <p
            className="inline-flex items-center gap-2 text-xs font-mono-tabular"
            style={{ color: 'var(--relay-accent-text)' }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: 'var(--relay-accent)' }}
              aria-hidden="true"
            />
            brand architecture
          </p>
          <RelayHeading
            as="h2"
            text="Mandate & Direction"
            className="text-3xl sm:text-4xl lg:text-5xl font-medium tracking-[-0.03em] leading-[1.06]"
            style={{ color: 'var(--relay-text)' }}
          />
        </RevealOnScroll>

        <div className="lg:col-span-7 space-y-10">
          {hasStory && (
            <RevealOnScroll delayMs={60}>
              <p
                className="text-base sm:text-lg leading-[1.7] max-w-prose"
                style={{ color: 'var(--relay-text)' }}
              >
                {brand.story}
              </p>
            </RevealOnScroll>
          )}

          {(hasMission || hasVision) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {hasMission && (
                <RevealOnScroll delayMs={110} className="h-full">
                  <article
                    className="h-full border p-6 sm:p-7 space-y-3"
                    style={{
                      backgroundColor: 'var(--relay-glass)',
                      borderColor: 'var(--relay-glass-border)',
                      borderRadius: '20px',
                      backdropFilter: 'blur(16px)',
                      WebkitBackdropFilter: 'blur(16px)',
                    }}
                  >
                    <h3
                      className="text-xs font-mono-tabular tracking-wide"
                      style={{ color: 'var(--relay-accent-text)' }}
                    >
                      Mission
                    </h3>
                    <p
                      className="text-sm sm:text-base leading-relaxed"
                      style={{ color: 'var(--relay-muted)' }}
                    >
                      {brand.mission}
                    </p>
                  </article>
                </RevealOnScroll>
              )}

              {hasVision && (
                <RevealOnScroll delayMs={160} className="h-full">
                  <article
                    className="h-full border p-6 sm:p-7 space-y-3"
                    style={{
                      backgroundColor: 'var(--relay-glass)',
                      borderColor: 'var(--relay-glass-border)',
                      borderRadius: '20px',
                      backdropFilter: 'blur(16px)',
                      WebkitBackdropFilter: 'blur(16px)',
                    }}
                  >
                    <h3
                      className="text-xs font-mono-tabular tracking-wide"
                      style={{ color: 'var(--relay-accent-text)' }}
                    >
                      Vision
                    </h3>
                    <p
                      className="text-sm sm:text-base leading-relaxed"
                      style={{ color: 'var(--relay-muted)' }}
                    >
                      {brand.vision}
                    </p>
                  </article>
                </RevealOnScroll>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

import React, { useState } from 'react';
import type { TestimonialItem } from '../../types/cms';
import { SafeImage } from '../shared/SafeImage';
import { Eyebrow } from './Eyebrow';
import { RevealText } from './RevealText';
import { useInView } from './useInView';

interface BioVoicesProps {
  testimonials: TestimonialItem[];
}

export const BioVoices: React.FC<BioVoicesProps> = ({ testimonials }) => {
  const visible = testimonials
    .filter((t) => t.isVisible)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const [activeIndex, setActiveIndex] = useState(0);
  const { ref, inView } = useInView<HTMLElement>();

  if (visible.length === 0) return null;

  const activeVoice = visible[activeIndex] || visible[0];

  return (
    <section
      id="voices"
      ref={ref}
      className="bio-section"
      style={{
        backgroundColor: 'transparent',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <div className="bio-container">
        <Eyebrow index="04" label="Voices" rightLabel="Perspectives" />

        {/* Large interactive editorial quote — key triggers word-by-word replay */}
        <div
          style={{
            minHeight: 'calc(18 * var(--u))',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: 'calc(2.5 * var(--u))',
            marginBottom: 'calc(3.5 * var(--u))',
          }}
        >
          <span
            aria-hidden="true"
            className="bio-display"
            style={{
              fontSize: 'calc(5 * var(--u))',
              lineHeight: 0.6,
              color: 'var(--accent)',
            }}
          >
            “
          </span>

          <blockquote style={{ margin: 0, maxWidth: 'calc(66 * var(--u))' }}>
            <RevealText
              key={activeVoice.id}
              text={activeVoice.quote}
              mode="words"
              as="p"
              active={inView}
              stagger={24}
              className="bio-sans"
              style={{
                fontSize: 'calc(2.35 * var(--u))',
                fontWeight: 500,
                lineHeight: 1.24,
                letterSpacing: '-0.02em',
                color: 'var(--foreground)',
                margin: 0,
              }}
            />
          </blockquote>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'calc(1 * var(--u))',
              fontSize: 'var(--t-xs)',
              letterSpacing: '0.16em',
              textTransform: 'uppercase',
              color: 'var(--muted)',
            }}
          >
            <span style={{ color: 'var(--foreground)', fontWeight: 600 }}>{activeVoice.name}</span>
            <span style={{ color: 'var(--accent)' }}>/</span>
            <span>{activeVoice.role}</span>
          </div>
        </div>

        {/* 3-Item Voice Selector Tabs */}
        <div
          role="tablist"
          aria-label="Select testimonial voice"
          className="bio-voices-tabs"
          style={{ backgroundColor: 'var(--background)' }}
        >
          {visible.slice(0, 3).map((voice, idx) => {
            const isSelected = idx === activeIndex;

            return (
              <button
                key={voice.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActiveIndex(idx)}
                style={{
                  textAlign: 'left',
                  cursor: 'pointer',
                  padding: 'calc(1.35 * var(--u))',
                  backgroundColor: isSelected
                    ? 'var(--surface-elevated)'
                    : 'var(--surface)',
                  border: '1px solid',
                  borderColor: isSelected ? 'var(--accent)' : 'var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 'calc(1.1 * var(--u))',
                  transition: 'border-color 0.25s ease, background-color 0.25s ease',
                }}
              >
                <div
                  style={{
                    width: 'calc(3.1 * var(--u))',
                    height: 'calc(3.1 * var(--u))',
                    flexShrink: 0,
                    overflow: 'hidden',
                    border: '1px solid var(--border-strong)',
                    backgroundColor: 'var(--background)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {voice.imageUrl ? (
                    <SafeImage
                      src={voice.imageUrl}
                      alt={voice.name}
                      className={`w-full h-full object-cover transition-all duration-300 ${
                        isSelected ? '' : 'grayscale'
                      }`}
                    />
                  ) : (
                    <span
                      className="bio-display"
                      style={{
                        fontSize: 'var(--t-md)',
                        color: isSelected ? 'var(--accent)' : 'var(--muted)',
                      }}
                    >
                      0{idx + 1}
                    </span>
                  )}
                </div>

                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 'var(--t-sm)',
                      fontWeight: 600,
                      color: isSelected ? 'var(--foreground)' : 'var(--muted)',
                      marginBottom: 'calc(0.2 * var(--u))',
                      transition: 'color 0.25s ease',
                    }}
                  >
                    {voice.name}
                  </div>
                  <div
                    style={{
                      fontSize: 'var(--t-xs)',
                      color: 'var(--muted)',
                      lineHeight: 1.4,
                    }}
                  >
                    {voice.role}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

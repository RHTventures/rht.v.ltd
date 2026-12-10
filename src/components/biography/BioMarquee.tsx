import React from 'react';
import type { CoreValueItem } from '../../types/cms';

interface BioMarqueeProps {
  coreValues?: CoreValueItem[];
}

const MARQUEE_TITLES = [
  'Marketing Intelligence',
  'Business Development',
  'Digital Marketing Specialist',
  'Creative Architect',
  'Data Analytics',
  'Accounting Processor',
  'Agentic Business Marketing Dreamer',
];

export const BioMarquee: React.FC<BioMarqueeProps> = () => {
  const halfTrack = MARQUEE_TITLES;

  return (
    <div
      className="bio-marquee-wrap bio-marquee-bridged"
      aria-label="Founder domains ticker"
      style={{
        position: 'relative',
        width: '100%',
        overflow: 'hidden',
        paddingTop: 'calc(1.55 * var(--u))',
        paddingBottom: 'calc(1.45 * var(--u))',
      }}
    >
      {/* Ambient chromatic continuation dissolving seamlessly down from the hero bridge */}
      <div className="bio-marquee-chroma-veil" aria-hidden="true" />

      <div className="bio-marquee-track" style={{ position: 'relative', zIndex: 2 }}>
        {[0, 1].map((dupIdx) => (
          <div
            key={dupIdx}
            aria-hidden={dupIdx === 1}
            style={{
              display: 'flex',
              alignItems: 'center',
              flexShrink: 0,
            }}
          >
            {halfTrack.map((title, idx) => (
              <div
                key={`${dupIdx}-${idx}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 'calc(2.25 * var(--u))',
                  paddingRight: 'calc(2.25 * var(--u))',
                }}
              >
                <span
                  className="bio-display"
                  style={{
                    fontSize: 'calc(2.4 * var(--u))',
                    lineHeight: 1,
                    letterSpacing: '0.01em',
                    color: 'var(--foreground)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {title}
                </span>
                <span
                  aria-hidden="true"
                  style={{
                    width: 'calc(0.55 * var(--u))',
                    height: 'calc(0.55 * var(--u))',
                    backgroundColor: 'var(--accent)',
                    transform: 'rotate(45deg)',
                    display: 'inline-block',
                    flexShrink: 0,
                  }}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};

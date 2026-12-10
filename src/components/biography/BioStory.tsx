import React from 'react';
import type { ProfileDoc } from '../../types/cms';
import { Eyebrow } from './Eyebrow';
import { RevealText } from './RevealText';
import { useInView } from './useInView';

interface BioStoryProps {
  founder: ProfileDoc;
}

export const BioStory: React.FC<BioStoryProps> = ({ founder }) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  const principles = (founder.coreValues || []).slice(0, 4);

  return (
    <section
      id="story"
      className="bio-section"
      style={{
        backgroundColor: 'transparent',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <div className="bio-container">
        <Eyebrow index="01" label="The Story" rightLabel="Philosophy & Principles" />

        <div className="bio-story-top" style={{ marginBottom: 'calc(5 * var(--u))' }}>
          <div>
            <RevealText
              text={
                founder.philosophy ||
                'Enduring companies are composed like fine architecture: every decision has structural intent.'
              }
              mode="words"
              as="h2"
              stagger={22}
              className="bio-display"
              style={{
                fontSize: 'calc(3.45 * var(--u))',
                lineHeight: 1.02,
                letterSpacing: '-0.01em',
                color: 'var(--foreground)',
                margin: 0,
              }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'calc(1.35 * var(--u))',
            }}
          >
            <p
              style={{
                fontSize: 'var(--t-md)',
                lineHeight: 1.62,
                color: 'var(--foreground)',
                opacity: 0.9,
                margin: 0,
              }}
            >
              {founder.summary}
            </p>
            {founder.vision && (
              <p
                style={{
                  fontSize: 'var(--t-base)',
                  lineHeight: 1.68,
                  color: 'var(--muted)',
                  margin: 0,
                }}
              >
                {founder.vision}
              </p>
            )}
          </div>
        </div>

        {/* 4 Numbered Principles Grid */}
        {principles.length > 0 && (
          <div
            ref={ref}
            className="bio-principles-grid"
            style={{ backgroundColor: 'var(--background)' }}
          >
            {principles.map((item, idx) => (
              <article
                key={item.id}
                style={{
                  padding: 'calc(2.5 * var(--u))',
                  borderRight: '1px solid var(--border)',
                  borderBottom: '1px solid var(--border)',
                  backgroundColor: 'var(--surface)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 'calc(2 * var(--u))',
                  opacity: inView ? 1 : 0,
                  transform: inView ? 'translate3d(0, 0, 0)' : 'translate3d(0, calc(1.5 * var(--u)), 0)',
                  transition: `opacity 0.7s ease ${idx * 90}ms, transform 0.8s cubic-bezier(0.16, 1, 0.3, 1) ${
                    idx * 90
                  }ms`,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 'calc(1 * var(--u))',
                  }}
                >
                  <span
                    className="bio-display"
                    style={{
                      fontSize: 'calc(2.5 * var(--u))',
                      lineHeight: 1,
                      color: 'var(--accent)',
                    }}
                  >
                    0{idx + 1}
                  </span>
                  <span
                    style={{
                      fontSize: 'var(--t-xs)',
                      letterSpacing: '0.16em',
                      textTransform: 'uppercase',
                      color: 'var(--muted)',
                    }}
                  >
                    Principle
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 'calc(0.75 * var(--u))' }}>
                  <h3
                    className="bio-display"
                    style={{
                      fontSize: 'calc(2.1 * var(--u))',
                      lineHeight: 1.04,
                      color: 'var(--foreground)',
                      margin: 0,
                    }}
                  >
                    {item.title}
                  </h3>
                  <p
                    style={{
                      fontSize: 'var(--t-sm)',
                      lineHeight: 1.65,
                      color: 'var(--muted)',
                      margin: 0,
                    }}
                  >
                    {item.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

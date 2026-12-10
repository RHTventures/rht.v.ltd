import React from 'react';
import type { AchievementItem, ProfileStatItem } from '../../types/cms';
import { sanitizeUrl } from '../../utils/ecosystem';
import { Eyebrow } from './Eyebrow';
import { RevealText } from './RevealText';
import { useInView } from './useInView';

interface BioImpactProps {
  stats: ProfileStatItem[];
  achievements: AchievementItem[];
}

export const BioImpact: React.FC<BioImpactProps> = ({ stats, achievements }) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  const visibleAchievements = achievements
    .filter((a) => a.isVisible)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <section
      id="impact"
      className="bio-section"
      style={{
        backgroundColor: 'rgba(14, 14, 18, 0.66)',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <div className="bio-container">
        <Eyebrow index="03" label="Impact" rightLabel="Verified Scope" />

        <div style={{ marginBottom: 'calc(3.5 * var(--u))' }}>
          <RevealText
            text="MEASURED IN PERMANENCE."
            mode="words"
            as="h2"
            stagger={35}
            className="bio-display"
            style={{
              fontSize: 'calc(4.6 * var(--u))',
              lineHeight: 0.94,
              color: 'var(--foreground)',
              margin: 0,
            }}
          />
        </div>

        {/* 4 Stats Architectural Grid */}
        <div
          ref={ref}
          className="bio-impact-grid"
          style={{ backgroundColor: 'var(--surface)' }}
        >
          {stats.slice(0, 4).map((stat, idx) => (
            <div
              key={stat.id}
              style={{
                padding: 'calc(2.5 * var(--u)) calc(1.75 * var(--u))',
                borderRight: idx < 3 ? '1px solid var(--border)' : 'none',
                backgroundColor: 'var(--surface)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 'calc(1.75 * var(--u))',
                opacity: inView ? 1 : 0,
                transform: inView ? 'translate3d(0, 0, 0)' : 'translate3d(0, calc(1.5 * var(--u)), 0)',
                transition: `opacity 0.7s ease ${idx * 85}ms, transform 0.8s cubic-bezier(0.16, 1, 0.3, 1) ${
                  idx * 85
                }ms`,
              }}
            >
              <span
                style={{
                  fontSize: 'var(--t-xs)',
                  letterSpacing: '0.18em',
                  textTransform: 'uppercase',
                  color: 'var(--accent)',
                  fontWeight: 600,
                }}
              >
                0{idx + 1}
              </span>

              <div>
                <div
                  className="bio-display"
                  style={{
                    fontSize: 'calc(5.2 * var(--u))',
                    lineHeight: 0.92,
                    color: 'var(--foreground)',
                    fontVariantNumeric: 'tabular-nums',
                    marginBottom: 'calc(0.85 * var(--u))',
                  }}
                >
                  {stat.value}
                </div>
                <div
                  style={{
                    fontSize: 'var(--t-sm)',
                    fontWeight: 600,
                    letterSpacing: '0.1em',
                    textTransform: 'uppercase',
                    color: 'var(--foreground)',
                    marginBottom: 'calc(0.5 * var(--u))',
                  }}
                >
                  {stat.label}
                </div>
                {stat.note && (
                  <p
                    style={{
                      fontSize: 'var(--t-xs)',
                      lineHeight: 1.6,
                      color: 'var(--muted)',
                      margin: 0,
                    }}
                  >
                    {stat.note}
                  </p>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Documented Milestones & Initiatives */}
        {visibleAchievements.length > 0 && (
          <div style={{ marginTop: 'calc(4 * var(--u))' }}>
            <p
              style={{
                fontSize: 'var(--t-xs)',
                letterSpacing: '0.18em',
                textTransform: 'uppercase',
                color: 'var(--muted)',
                marginBottom: 'calc(1.25 * var(--u))',
              }}
            >
              Selected Initiatives &amp; Records
            </p>
            <div style={{ borderTop: '1px solid var(--border)' }}>
              {visibleAchievements.map((item) => {
                const safeLink = sanitizeUrl(item.externalUrl);
                return (
                  <div
                    key={item.id}
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'baseline',
                      justifyContent: 'space-between',
                      gap: 'calc(1.25 * var(--u))',
                      paddingTop: 'calc(1.5 * var(--u))',
                      paddingBottom: 'calc(1.5 * var(--u))',
                      paddingLeft: 'calc(1.5 * var(--u))',
                      paddingRight: 'calc(1.5 * var(--u))',
                      backgroundColor: 'var(--surface)',
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <div style={{ maxWidth: 'calc(44 * var(--u))' }}>
                      <h3
                        className="bio-sans"
                        style={{
                          fontSize: 'var(--t-md)',
                          fontWeight: 500,
                          color: 'var(--foreground)',
                          margin: '0 0 calc(0.35 * var(--u)) 0',
                        }}
                      >
                        {item.title}
                      </h3>
                      {item.summary && (
                        <p
                          style={{
                            fontSize: 'var(--t-sm)',
                            lineHeight: 1.6,
                            color: 'var(--muted)',
                            margin: 0,
                          }}
                        >
                          {item.summary}
                        </p>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 'calc(1.25 * var(--u))',
                        fontSize: 'var(--t-xs)',
                        letterSpacing: '0.14em',
                        textTransform: 'uppercase',
                        color: 'var(--muted)',
                      }}
                    >
                      <span>{item.issuer || item.scope}</span>
                      <span style={{ color: 'var(--accent)' }}>{item.dateLabel}</span>
                      {safeLink && (
                        <a
                          href={safeLink}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            color: 'var(--foreground)',
                            textDecoration: 'none',
                            borderBottom: '1px solid var(--accent)',
                          }}
                        >
                          Source ↗
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

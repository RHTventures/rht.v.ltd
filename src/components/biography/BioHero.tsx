import React, { useCallback, useRef } from 'react';
import type { ProfileDoc } from '../../types/cms';
import { STARTER_ASSETS } from '../../data/starterData';
import { FluidPortraitImage } from './FluidPortraitImage';
import { RevealText } from './RevealText';

interface BioHeroProps {
  founder: ProfileDoc;
  corporateName: string;
  ready: boolean;
  onScrollToStory: () => void;
}

const SCROLL_BTN_CHARS = Array.from('SCROLL TO EXPLORE • ');

function splitHeroName(fullName: string): [string, string] {
  const cleaned = fullName.replace(/\([^)]*\)/g, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return [parts[0].toUpperCase(), parts.slice(1).join(' ').toUpperCase()];
  }
  return [(parts[0] || 'FOUNDER').toUpperCase(), 'PORTFOLIO'];
}

export const BioHero: React.FC<BioHeroProps> = ({
  founder,
  corporateName,
  ready,
  onScrollToStory,
}) => {
  const [firstName, lastName] = splitHeroName(founder.name);
  const seamBarRef = useRef<HTMLDivElement | null>(null);

  const handleSeamPointerMove = useCallback((event: React.PointerEvent<HTMLElement>) => {
    const el = seamBarRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    el.style.setProperty('--seam-pointer-x', `${(ratio * 100).toFixed(2)}%`);
  }, []);

  const handleSeamPointerLeave = useCallback(() => {
    const el = seamBarRef.current;
    if (!el) return;
    el.style.setProperty('--seam-pointer-x', '50%');
  }, []);

  return (
    <section
      id="hero"
      className="bio-colab-hero-shell"
      onPointerMove={handleSeamPointerMove}
      onPointerLeave={handleSeamPointerLeave}
    >
      <div className="bio-colab-hero-stage-wrap">
        {/* Expanding Founder portrait atmospheric surface that extends upward & outward over the upper border/corners on scroll */}
        <div
          className="bio-hero-surface-backdrop"
          aria-hidden="true"
          data-testid="bio-hero-surface-backdrop"
        />
        <div className="bio-hero-surface-rim" aria-hidden="true" />

        <div className="bio-colab-hero-frame">
          {/* Central theatrical composition: colossal two-line red Anton name BEHIND bare-mode LiquidImage portrait */}
          <div
            className="bio-hero-stage"
            style={{
              position: 'relative',
              width: '100%',
              flex: 1,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
            }}
          >
            {/* Giant two-line red name layered behind portrait */}
            <h1
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 1,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                margin: 0,
                pointerEvents: 'none',
                paddingLeft: 'calc(0.5 * var(--u))',
                paddingRight: 'calc(0.5 * var(--u))',
              }}
            >
              <RevealText
                text={firstName}
                mode="letters"
                as="span"
                active={ready}
                delay={180}
                stagger={32}
                className="bio-hero-name-line"
              />
              <RevealText
                text={lastName}
                mode="letters"
                as="span"
                active={ready}
                delay={340}
                stagger={32}
                className="bio-hero-name-line"
              />
            </h1>

            {/* Portrait standing centered IN FRONT of the giant red display name */}
            <div
              className="bio-hero-portrait-wrap"
              style={{
                opacity: ready ? 1 : 0,
                transform: ready
                  ? 'translate3d(0, 0, 0) scale(1)'
                  : 'translate3d(0, calc(2 * var(--u)), 0) scale(0.97)',
                transition:
                  'opacity 0.95s cubic-bezier(0.16, 1, 0.3, 1) 0.22s, transform 1.05s cubic-bezier(0.16, 1, 0.3, 1) 0.22s',
              }}
            >
              <FluidPortraitImage
                src={founder.portraitUrl}
                fallbackSrc={STARTER_ASSETS.founderPortrait}
                alt={`Portrait of ${founder.name}`}
                loading="eager"
                objectPosition="center bottom"
                className="bio-hero-portrait-frame"
                style={{
                  width: 'auto',
                  height: 'auto',
                  maxWidth: '100%',
                  overflow: 'visible',
                  background: 'transparent',
                  boxShadow: 'none',
                }}
                imgStyle={{
                  width: 'auto',
                  height: 'auto',
                  maxWidth: '100%',
                  maxHeight: 'var(--bio-portrait-max-h)',
                  objectFit: 'contain',
                  objectPosition: 'center bottom',
                  background: 'transparent',
                  boxShadow: 'none',
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Compact chromatic gradient-shifting seam uniting the expanded hero lower border with the marquee below */}
      <div
        ref={seamBarRef}
        className="bio-container bio-hero-bottom-bar"
        data-testid="bio-hero-gradient-bridge"
      >
        {/* Layered GPU-composited chromatic color-shifting atmosphere */}
        <div className="bio-seam-backdrop" aria-hidden="true">
          <div className="bio-seam-wash" />
          <div className="bio-seam-aura bio-seam-aura--warm" />
          <div className="bio-seam-aura bio-seam-aura--cool" />
          <div className="bio-seam-pointer-glow" />
          <div className="bio-seam-horizon-line" />
        </div>

        {/* Center circular scroll orb anchored directly on the expanded hero lower border */}
        <div className="bio-scroll-orb-anchor">
          <button
            type="button"
            onClick={onScrollToStory}
            aria-label="Scroll to explore"
            className="bio-scroll-orb-btn"
          >
            <p className="bio-scroll-orb-text" aria-hidden="true">
              {SCROLL_BTN_CHARS.map((char, idx) => (
                <span key={idx} style={{ '--index': idx } as React.CSSProperties}>
                  {char}
                </span>
              ))}
            </p>
            <div className="bio-scroll-orb-circle" aria-hidden="true">
              <svg
                viewBox="0 0 14 15"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="bio-scroll-orb-icon"
                width={18}
              >
                <path
                  d="M5.95 0.5H8.05V10.65L11.95 6.75L13.45 8.25L7 14.7L0.55 8.25L2.05 6.75L5.95 10.65V0.5Z"
                  fill="currentColor"
                />
              </svg>
              <svg
                viewBox="0 0 14 15"
                fill="none"
                width={18}
                xmlns="http://www.w3.org/2000/svg"
                className="bio-scroll-orb-icon bio-scroll-orb-icon--copy"
              >
                <path
                  d="M5.95 0.5H8.05V10.65L11.95 6.75L13.45 8.25L7 14.7L0.55 8.25L2.05 6.75L5.95 10.65V0.5Z"
                  fill="currentColor"
                />
              </svg>
            </div>
          </button>
        </div>
      </div>
    </section>
  );
};

import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { BrandEntity } from '../../types/cms';
import { usePrefersReducedMotion } from './useInView';

interface BrandPreloaderProps {
  brand: BrandEntity;
  onComplete: () => void;
}

const SQUIRCLE_PERIMETER = 4 * 96 + 2 * Math.PI * 26; // Rounded rect perimeter ~ 548

function hasSeenSessionIntro(slug: string): boolean {
  try {
    if (typeof window === 'undefined') return true;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return true;
    if (params.get('replay') === '1') return false;
    return window.sessionStorage.getItem(`rht_relay_intro_v2_${slug}`) === '1';
  } catch {
    return false;
  }
}

function markSeenSessionIntro(slug: string): void {
  try {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(`rht_relay_intro_v2_${slug}`, '1');
    }
  } catch {
    // Storage restricted in private/sandbox contexts
  }
}

/**
 * Relay's iconic accent squircle ring preloader:
 * Draws a glowing rounded-square perimeter ring while counting 00 -> 100,
 * then morphs and folds seamlessly into the top-left navbar logo slot.
 * Runs once per browser session per brand; skipped under prefers-reduced-motion or ?autostart=1.
 */
export const BrandPreloader: React.FC<BrandPreloaderProps> = ({ brand, onComplete }) => {
  const reducedMotion = usePrefersReducedMotion();
  const [active, setActive] = useState<boolean>(
    () => !reducedMotion && !hasSeenSessionIntro(brand.slug)
  );
  const [count, setCount] = useState<number>(0);

  const overlayRef = useRef<HTMLDivElement | null>(null);
  const squircleWrapRef = useRef<HTMLDivElement | null>(null);
  const strokeRectRef = useRef<SVGRectElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!active) {
      onComplete();
      return;
    }

    const overlay = overlayRef.current;
    const squircleWrap = squircleWrapRef.current;
    const strokeRect = strokeRectRef.current;
    const label = labelRef.current;
    if (!overlay || !squircleWrap || !strokeRect) return;

    const progressObj = { value: 0 };

    // Calculate live target vector to the top-left navbar logo mark so it lands accurately
    const targetLogo = document.querySelector('[data-relay-nav-logo="true"]');
    let targetDx = -Math.min(window.innerWidth * 0.42, 560);
    let targetDy = -Math.min(window.innerHeight * 0.44, 380);
    if (targetLogo) {
      const targetRect = targetLogo.getBoundingClientRect();
      const centerX = window.innerWidth / 2;
      const centerY = window.innerHeight / 2;
      targetDx = targetRect.left + targetRect.width / 2 - centerX;
      targetDy = targetRect.top + targetRect.height / 2 - centerY;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        markSeenSessionIntro(brand.slug);
        setActive(false);
        onComplete();
      },
    });

    // 1. Count 00 -> 100 while sweeping the luminous squircle border
    tl.to(progressObj, {
      value: 100,
      duration: 0.92,
      ease: 'power2.inOut',
      onUpdate: () => {
        const rounded = Math.round(progressObj.value);
        setCount(rounded);
        const offset = SQUIRCLE_PERIMETER * (1 - progressObj.value / 100);
        strokeRect.style.strokeDashoffset = `${offset}`;
      },
    })
      // 2. Fade numerical counter out as the squircle solidifies into the brand emblem
      .to(label, { opacity: 0, scale: 0.85, duration: 0.16, ease: 'power2.out' }, '+=0.04')
      // 3. Fold & fly the squircle directly into the top-left navbar brand logo
      .to(
        squircleWrap,
        {
          x: targetDx,
          y: targetDy,
          scale: 0.22,
          rotate: 12,
          duration: 0.56,
          ease: 'expo.inOut',
        },
        '-=0.06'
      )
      .to(
        overlay,
        {
          opacity: 0,
          duration: 0.36,
          ease: 'power2.out',
        },
        '-=0.22'
      );

    return () => {
      tl.kill();
    };
  }, [active, brand.slug, onComplete]);

  if (!active) return null;

  const initials = (brand.logoText || brand.name || 'R')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div
      ref={overlayRef}
      data-testid="brand-preloader"
      aria-label={`Loading ${brand.name}`}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 cursor-pointer"
      style={{ backgroundColor: 'var(--relay-bg)' }}
      onClick={() => {
        markSeenSessionIntro(brand.slug);
        setActive(false);
        onComplete();
      }}
    >
      <div
        ref={squircleWrapRef}
        className="relative flex items-center justify-center w-40 h-40"
        style={{ willChange: 'transform, opacity' }}
      >
        {/* Ambient radial glow behind the counting squircle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[36px] blur-2xl opacity-35"
          style={{ backgroundColor: 'var(--relay-accent)' }}
        />

        <svg viewBox="0 0 160 160" className="w-full h-full" aria-hidden="true">
          {/* Subtle resting squircle track */}
          <rect
            x="16"
            y="16"
            width="128"
            height="128"
            rx="34"
            ry="34"
            fill="var(--relay-surface)"
            stroke="var(--relay-border-strong)"
            strokeWidth="2.5"
          />
          {/* Sweeping luminous accent perimeter ring */}
          <rect
            ref={strokeRectRef}
            x="16"
            y="16"
            width="128"
            height="128"
            rx="34"
            ry="34"
            fill="none"
            stroke="var(--relay-accent)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={SQUIRCLE_PERIMETER}
            strokeDashoffset={SQUIRCLE_PERIMETER}
            style={{
              filter: 'drop-shadow(0 0 12px var(--relay-stream-glow))',
            }}
          />
        </svg>

        <div
          ref={labelRef}
          className="absolute inset-0 flex flex-col items-center justify-center gap-1 select-none"
        >
          <span
            className="font-mono-tabular text-3xl font-medium tracking-tight"
            style={{ color: 'var(--relay-text)' }}
          >
            {String(count).padStart(2, '0')}
          </span>
          <span
            className="text-[10px] font-mono-tabular uppercase tracking-[0.22em]"
            style={{ color: 'var(--relay-accent-text)' }}
          >
            {initials}
          </span>
        </div>
      </div>

      <p
        className="mt-7 text-xs font-mono-tabular tracking-[0.2em] uppercase opacity-75"
        style={{ color: 'var(--relay-muted)' }}
      >
        {brand.name}
      </p>
    </div>
  );
};

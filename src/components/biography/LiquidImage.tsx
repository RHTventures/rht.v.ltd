import React, { useEffect, useId, useRef, useState } from 'react';
import { useResolvedMedia } from '../../lib/permanentMedia';

interface LiquidImageProps {
  src?: string | null;
  fallbackSrc?: string;
  alt: string;
  bare?: boolean;
  aspectRatio?: string;
  objectPosition?: string;
  loading?: 'eager' | 'lazy';
  className?: string;
  style?: React.CSSProperties;
  imgStyle?: React.CSSProperties;
}

const TENSION = 140;
const FRICTION = 13;

export const LiquidImage: React.FC<LiquidImageProps> = ({
  src,
  fallbackSrc,
  alt,
  bare = false,
  aspectRatio,
  objectPosition = 'center center',
  loading = 'lazy',
  className = '',
  style,
  imgStyle,
}) => {
  const rawId = useId();
  const filterId = `bio-liquid-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const containerRef = useRef<HTMLDivElement | null>(null);
  const turbRef = useRef<SVGFETurbulenceElement | null>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [failed, setFailed] = useState(false);
  const [fallbackFailed, setFallbackFailed] = useState(false);
  const { resolvedUrl: safeSrc } = useResolvedMedia(src);

  useEffect(() => {
    setFailed(false);
    setFallbackFailed(false);
  }, [safeSrc, fallbackSrc]);

  const useFallback = Boolean(fallbackSrc && !fallbackFailed && (!safeSrc || failed));
  const effectiveSrc = useFallback ? fallbackSrc : safeSrc;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof window === 'undefined') return;

    const isDisabled = () =>
      window.innerWidth <= 768 ||
      window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let scale = 0;
    let velocity = 0;
    let targetScale = 0;
    let freqX = 0.012;
    let freqY = 0.018;
    let targetFreqX = 0.012;
    let targetFreqY = 0.018;
    let lastX = 0;
    let lastY = 0;
    let lastTime = 0;
    let rafId = 0;
    let running = false;

    const applyFilter = (active: boolean) => {
      if (imgRef.current) {
        imgRef.current.style.filter = active ? `url(#${filterId})` : 'none';
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.032, lastTime ? (now - lastTime) / 1000 : 0.016);
      lastTime = now;

      // Damped harmonic spring (tension 140, friction 13)
      const force = (targetScale - scale) * TENSION;
      velocity += (force - velocity * FRICTION) * dt;
      scale += velocity * dt;

      // Decay target gently back toward resting ripple while hovering
      targetScale *= Math.pow(0.88, dt * 60);
      freqX += (targetFreqX - freqX) * Math.min(1, dt * 10);
      freqY += (targetFreqY - freqY) * Math.min(1, dt * 10);

      const clampedScale = Math.max(0, Math.min(42, scale));
      if (turbRef.current) {
        turbRef.current.setAttribute(
          'baseFrequency',
          `${freqX.toFixed(4)} ${freqY.toFixed(4)}`
        );
      }
      if (dispRef.current) {
        dispRef.current.setAttribute('scale', clampedScale.toFixed(2));
      }

      if (clampedScale < 0.08 && Math.abs(velocity) < 0.12 && targetScale < 0.08) {
        scale = 0;
        velocity = 0;
        if (dispRef.current) dispRef.current.setAttribute('scale', '0');
        applyFilter(false);
        running = false;
        rafId = 0;
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (!running) {
        running = true;
        lastTime = performance.now();
        applyFilter(true);
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onEnter = (e: PointerEvent) => {
      if (isDisabled()) return;
      lastX = e.clientX;
      lastY = e.clientY;
      targetScale = 22;
      targetFreqX = 0.016;
      targetFreqY = 0.024;
      startLoop();
    };

    const onMove = (e: PointerEvent) => {
      if (isDisabled()) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      const speed = Math.min(36, Math.hypot(dx, dy) * 0.9);
      targetScale = Math.max(targetScale, Math.min(34, 8 + speed * 0.85));
      targetFreqX = 0.011 + Math.min(0.014, Math.abs(dx) * 0.00045);
      targetFreqY = 0.016 + Math.min(0.018, Math.abs(dy) * 0.00055);
      startLoop();
    };

    const onLeave = () => {
      targetScale = 0;
      targetFreqX = 0.012;
      targetFreqY = 0.018;
      if (running) startLoop();
    };

    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);

    return () => {
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [filterId]);

  const wrapperStyles: React.CSSProperties = bare
    ? {
        position: 'relative',
        width: '100%',
        height: '100%',
        ...style,
      }
    : {
        position: 'relative',
        width: '100%',
        aspectRatio: aspectRatio || '16 / 10',
        overflow: 'hidden',
        backgroundColor: 'var(--surface)',
        border: '1px solid var(--border)',
        ...style,
      };

  return (
    <div ref={containerRef} className={className} style={wrapperStyles}>
      <svg
        aria-hidden="true"
        width="0"
        height="0"
        style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}
      >
        <defs>
          <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
            <feTurbulence
              ref={turbRef}
              type="fractalNoise"
              baseFrequency="0.012 0.018"
              numOctaves={2}
              seed={7}
              result="noise"
            />
            <feDisplacementMap
              ref={dispRef}
              in="SourceGraphic"
              in2="noise"
              scale="0"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>
        </defs>
      </svg>

      {!effectiveSrc || (!useFallback && failed) ? (
        <div
          role="img"
          aria-label={alt}
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--surface-elevated)',
            color: 'var(--muted)',
            fontSize: 'var(--t-xs)',
            letterSpacing: '0.16em',
            textTransform: 'uppercase',
            padding: 'calc(1.5 * var(--u))',
            textAlign: 'center',
          }}
        >
          {alt}
        </div>
      ) : (
        <img
          ref={imgRef}
          src={effectiveSrc}
          alt={alt}
          loading={loading}
          referrerPolicy="no-referrer"
          onError={() => {
            if (useFallback) {
              setFallbackFailed(true);
            } else {
              setFailed(true);
            }
          }}
          style={{
            width: '100%',
            height: '100%',
            display: 'block',
            objectFit: 'cover',
            objectPosition,
            ...imgStyle,
          }}
        />
      )}
    </div>
  );
};

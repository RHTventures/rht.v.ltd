import React, { useEffect, useId, useRef, useState } from 'react';
import { useResolvedMedia } from '../../lib/permanentMedia';
import {
  applyFluidPointerMove,
  computeFluidVisualParams,
  createInitialFluidState,
  stepFluidState,
  triggerFluidEnter,
  triggerFluidLeave,
} from './fluidPortraitPhysics';

interface FluidPortraitImageProps {
  src?: string | null;
  fallbackSrc?: string;
  alt: string;
  objectPosition?: string;
  loading?: 'eager' | 'lazy';
  className?: string;
  style?: React.CSSProperties;
  imgStyle?: React.CSSProperties;
}

/**
 * Evolved, silk-smooth modern counterpart to LiquidImage for the hero founder portrait.
 *
 * Uses a static, Gaussian-softened SVG fractalNoise field advected inside safe seam-free
 * bounds (`feOffset`), reversed inward-gathering damped spring displacement, subtle
 * velocity-coupled anamorphic RGB prism refraction clipped cleanly to the portrait alpha,
 * gentle 3D magnetic perspective tilt, and a silhouette-masked cursor specular sheen.
 *
 * Keeps exact DOM structure (`div > svg + img + sheen-div`) so `img:nth-of-type(1)` matches.
 * Zero idle CPU when at rest (`filter: none`, `transform: ''`, `rAF` stopped).
 */
export const FluidPortraitImage: React.FC<FluidPortraitImageProps> = ({
  src,
  fallbackSrc,
  alt,
  objectPosition = 'center bottom',
  loading = 'eager',
  className = '',
  style,
  imgStyle,
}) => {
  const rawId = useId();
  const filterId = `bio-fluid-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const noiseOffsetRef = useRef<SVGFEOffsetElement | null>(null);
  const dispRef = useRef<SVGFEDisplacementMapElement | null>(null);
  const redShiftRef = useRef<SVGFEOffsetElement | null>(null);
  const blueShiftRef = useRef<SVGFEOffsetElement | null>(null);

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

    const state = createInitialFluidState();
    let lastClientX = 0;
    let lastClientY = 0;
    let lastTime = 0;
    let rafId = 0;
    let running = false;

    const getNormalized = (e: PointerEvent): [number, number] => {
      const target = imgRef.current || el;
      const rect = target.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return [0.5, 0.5];
      return [
        (e.clientX - rect.left) / rect.width,
        (e.clientY - rect.top) / rect.height,
      ];
    };

    const syncDom = (active: boolean) => {
      const img = imgRef.current;
      const sheen = sheenRef.current;
      const v = computeFluidVisualParams(state);

      el.dataset.fluidActive = active ? 'true' : 'false';
      el.dataset.fluidScale = v.dispScale.toFixed(2);
      el.dataset.fluidChroma = Math.hypot(v.chromaRx, v.chromaRy).toFixed(2);

      if (noiseOffsetRef.current) {
        noiseOffsetRef.current.setAttribute('dx', v.offsetX.toFixed(2));
        noiseOffsetRef.current.setAttribute('dy', v.offsetY.toFixed(2));
      }
      if (dispRef.current) {
        dispRef.current.setAttribute('scale', v.dispScale.toFixed(2));
      }
      if (redShiftRef.current) {
        redShiftRef.current.setAttribute('dx', v.chromaRx.toFixed(2));
        redShiftRef.current.setAttribute('dy', v.chromaRy.toFixed(2));
      }
      if (blueShiftRef.current) {
        blueShiftRef.current.setAttribute('dx', v.chromaBx.toFixed(2));
        blueShiftRef.current.setAttribute('dy', v.chromaBy.toFixed(2));
      }

      if (img) {
        if (!active) {
          img.style.filter = 'none';
          img.style.transform = '';
          img.style.willChange = 'auto';
        } else {
          const grade =
            state.hoverMix > 0.01
              ? ` brightness(${v.brightness.toFixed(3)}) contrast(${v.contrast.toFixed(3)})`
              : '';
          img.style.filter = v.filterActive ? `url(#${filterId})${grade}` : grade.trim() || 'none';
          img.style.transform = v.transformCss;
          img.style.willChange = 'transform, filter';
        }
      }

      if (sheen) {
        if (!active || v.sheenOpacity < 0.005) {
          sheen.style.opacity = '0';
          sheen.style.transform = '';
        } else {
          sheen.style.opacity = v.sheenOpacity.toFixed(3);
          sheen.style.transform = v.transformCss;
          sheen.style.background = `radial-gradient(52% 44% at ${v.sheenXPercent.toFixed(1)}% ${v.sheenYPercent.toFixed(1)}%, rgba(232, 239, 243, 0.26) 0%, rgba(169, 189, 201, 0.14) 38%, rgba(232, 239, 243, 0) 72%)`;
        }
      }
    };

    const tick = (now: number) => {
      const rawDt = lastTime ? Math.min(0.12, (now - lastTime) / 1000) : 0.016;
      lastTime = now;

      // Sub-step large frame gaps so spring damping stays smooth & time-accurate
      const steps = rawDt > 0.036 ? Math.min(4, Math.ceil(rawDt / 0.02)) : 1;
      const subDt = rawDt / steps;
      let keepRunning = false;
      for (let i = 0; i < steps; i++) {
        keepRunning = stepFluidState(state, subDt);
        if (!keepRunning) break;
      }

      syncDom(keepRunning);

      if (!keepRunning) {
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
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || isDisabled()) return;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      const [nx, ny] = getNormalized(e);
      triggerFluidEnter(state, nx, ny);
      startLoop();
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || isDisabled()) return;
      const dx = e.clientX - lastClientX;
      const dy = e.clientY - lastClientY;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      const [nx, ny] = getNormalized(e);
      if (!state.hovered) {
        triggerFluidEnter(state, nx, ny);
      } else {
        applyFluidPointerMove(state, nx, ny, dx, dy);
      }
      startLoop();
    };

    const onLeave = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      triggerFluidLeave(state);
      if (state.active) startLoop();
    };

    syncDom(false);

    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    el.addEventListener('pointercancel', onLeave);

    return () => {
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
      el.removeEventListener('pointercancel', onLeave);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [filterId]);

  const maskCssUrl = effectiveSrc ? `url("${effectiveSrc.replace(/"/g, '\\"')}")` : undefined;

  return (
    <div
      ref={containerRef}
      data-testid="founder-fluid-portrait"
      data-fluid-active="false"
      data-fluid-scale="0.00"
      data-fluid-chroma="0.00"
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        ...style,
      }}
    >
      <svg
        aria-hidden="true"
        width="0"
        height="0"
        style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }}
      >
        <defs>
          <filter
            id={filterId}
            x="-18%"
            y="-16%"
            width="136%"
            height="132%"
            colorInterpolationFilters="sRGB"
          >
            {/* Static cached low-frequency noise (never mutates baseFrequency = zero jitter) */}
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.0068 0.0092"
              numOctaves={2}
              seed={11}
              result="rawNoise"
            />
            {/* Gaussian softening transforms raw noise into silky optical liquid glass waves */}
            <feGaussianBlur
              in="rawNoise"
              stdDeviation="3.4"
              edgeMode="duplicate"
              result="softNoise"
            />
            {/* Bounded counter-directional wave advection inside the 12% bleed margin */}
            <feOffset
              ref={noiseOffsetRef}
              in="softNoise"
              dx="0"
              dy="0"
              result="flowNoise"
            />
            <feDisplacementMap
              ref={dispRef}
              in="SourceGraphic"
              in2="flowNoise"
              scale="0"
              xChannelSelector="R"
              yChannelSelector="G"
              result="warped"
            />

            {/* Subtle velocity-coupled prismatic refraction (R/G/B split clipped back to alpha) */}
            <feColorMatrix
              in="warped"
              type="matrix"
              values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="chanR"
            />
            <feOffset ref={redShiftRef} in="chanR" dx="0" dy="0" result="shiftR" />

            <feColorMatrix
              in="warped"
              type="matrix"
              values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"
              result="chanG"
            />

            <feColorMatrix
              in="warped"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"
              result="chanB"
            />
            <feOffset ref={blueShiftRef} in="chanB" dx="0" dy="0" result="shiftB" />

            <feBlend in="shiftR" in2="chanG" mode="screen" result="rg" />
            <feBlend in="rg" in2="shiftB" mode="screen" result="rgb" />
            <feComposite in="rgb" in2="warped" operator="in" />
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
        <>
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
              transformOrigin: 'center 72%',
              ...imgStyle,
            }}
          />
          {/* Silhouette-masked specular liquid glass sheen (stays strictly inside portrait alpha) */}
          {maskCssUrl && (
            <div
              ref={sheenRef}
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                opacity: 0,
                mixBlendMode: 'soft-light',
                transformOrigin: 'center 72%',
                maskImage: maskCssUrl,
                WebkitMaskImage: maskCssUrl,
                maskSize: 'contain',
                WebkitMaskSize: 'contain',
                maskPosition: objectPosition,
                WebkitMaskPosition: objectPosition,
                maskRepeat: 'no-repeat',
                WebkitMaskRepeat: 'no-repeat',
              }}
            />
          )}
        </>
      )}
    </div>
  );
};

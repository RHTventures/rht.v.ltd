import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import type { BrandEntity, BrandMetric } from '../../types/cms';
import { SafeImage } from '../shared/SafeImage';
import { useIsTouchOrCompact, usePrefersReducedMotion } from './useInView';
import {
  RHTRADE_LIVE_FLOW,
  getLiveFlowPhaseState,
  getNextLiveFlowPhase,
} from './liveFlowArchitecture';

interface GlassWindowProps {
  brand: BrandEntity;
  metrics?: BrandMetric[];
}

/**
 * Relay's signature 3D-tilting smoked glass hero window:
 * - Preserves the 3-tier RHTrade live flow internal process (Corporate Management -> 2x2 Pillars -> Unified Ecosystem)
 * - Restores the previous smoked-glass styling: ambient accent aura, brand cover/logo watermark backdrop,
 *   precision dot-matrix grid, dynamic pointer sheen, Relay top bar + 100% zoom readout, themed glass node cards,
 *   and bottom active tracks bar
 */
export const GlassWindow: React.FC<GlassWindowProps> = ({ brand, metrics = [] }) => {
  const reducedMotion = usePrefersReducedMotion();
  const isTouchOrCompact = useIsTouchOrCompact();
  const disableTilt = reducedMotion || isTouchOrCompact;

  const frameRef = useRef<HTMLDivElement | null>(null);
  const sheenRef = useRef<HTMLDivElement | null>(null);
  const targetTilt = useRef({ rx: 1.5, ry: -5.5, mx: 50, my: 35 });
  const currentTilt = useRef({ rx: 1.5, ry: -5.5, mx: 50, my: 35 });
  const rafRef = useRef<number>(0);

  const [activePhase, setActivePhase] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (reducedMotion || isPaused) return;
    const timer = window.setInterval(() => {
      setActivePhase((prev) => getNextLiveFlowPhase(prev));
    }, 1850);
    return () => window.clearInterval(timer);
  }, [reducedMotion, isPaused]);

  const applyTiltStyles = () => {
    const frame = frameRef.current;
    if (!frame || disableTilt) return;
    frame.style.transform = `perspective(1200px) rotateX(${currentTilt.current.rx.toFixed(
      2
    )}deg) rotateY(${currentTilt.current.ry.toFixed(2)}deg)`;

    if (sheenRef.current) {
      sheenRef.current.style.background = `radial-gradient(420px circle at ${currentTilt.current.mx.toFixed(
        1
      )}% ${currentTilt.current.my.toFixed(1)}%, var(--relay-stream-glow), transparent 65%)`;
    }
  };

  const kickTiltLoop = () => {
    if (disableTilt || rafRef.current) return;
    const tick = () => {
      const cur = currentTilt.current;
      const tgt = targetTilt.current;
      cur.rx += (tgt.rx - cur.rx) * 0.12;
      cur.ry += (tgt.ry - cur.ry) * 0.12;
      cur.mx += (tgt.mx - cur.mx) * 0.12;
      cur.my += (tgt.my - cur.my) * 0.12;

      applyTiltStyles();

      const settled =
        Math.abs(tgt.rx - cur.rx) < 0.02 &&
        Math.abs(tgt.ry - cur.ry) < 0.02 &&
        Math.abs(tgt.mx - cur.mx) < 0.05 &&
        Math.abs(tgt.my - cur.my) < 0.05;

      if (settled) {
        cur.rx = tgt.rx;
        cur.ry = tgt.ry;
        cur.mx = tgt.mx;
        cur.my = tgt.my;
        applyTiltStyles();
        rafRef.current = 0;
        return;
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };
    rafRef.current = window.requestAnimationFrame(tick);
  };

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    if (disableTilt) {
      frame.style.transform = 'none';
      return;
    }

    applyTiltStyles();
    return () => {
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [disableTilt]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disableTilt || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    targetTilt.current = {
      rx: (0.5 - ny) * 10,
      ry: (nx - 0.5) * 14 - 3,
      mx: nx * 100,
      my: ny * 100,
    };
    kickTiltLoop();
  };

  const handlePointerLeave = () => {
    setIsPaused(false);
    targetTilt.current = { rx: 1.5, ry: -5.5, mx: 50, my: 35 };
    kickTiltLoop();
  };

  const phaseState = getLiveFlowPhaseState(activePhase);
  const enterpriseActive = phaseState.activeNodeId === RHTRADE_LIVE_FLOW.enterprise.id;
  const ecosystemActive = phaseState.activeNodeId === RHTRADE_LIVE_FLOW.ecosystem.id;

  const latestMetric = metrics[metrics.length - 1];
  const logEntries = useMemo(() => {
    const items = (brand.offerings || []).slice(0, 3);
    const base =
      items.length > 0
        ? items.map((item, idx) => ({
            id: item.id,
            stage: `0${idx + 1}`,
            label: item.title,
            meta: item.category || 'Active',
          }))
        : RHTRADE_LIVE_FLOW.pillars.slice(0, 3).map((pillar, idx) => ({
            id: pillar.id,
            stage: `0${idx + 1}`,
            label: pillar.title,
            meta: pillar.subtitle,
          }));

    if (latestMetric) {
      base.unshift({
        id: latestMetric.id,
        stage: latestMetric.periodLabel,
        label: latestMetric.metricName,
        meta: `${latestMetric.value}${latestMetric.unit}`,
      });
    }
    return base.slice(0, 3);
  }, [brand.offerings, latestMetric]);

  const watermarkImageUrl = brand.coverImageUrl || brand.logoUrl || '';
  const isLogoOnlyWatermark = !brand.coverImageUrl && Boolean(brand.logoUrl);

  return (
    <div
      className="relative w-full"
      onPointerMove={handlePointerMove}
      onPointerEnter={() => setIsPaused(true)}
      onPointerLeave={handlePointerLeave}
    >
      {/* Ambient aura behind tilted window */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-[32px] opacity-30 blur-3xl"
        style={{ backgroundColor: 'var(--relay-accent)' }}
      />

      <div
        ref={frameRef}
        data-testid="live-flow-architecture"
        aria-label="RHTrade Global Trade Enterprise live architecture flow"
        className="relative overflow-hidden border"
        style={{
          backgroundColor: 'var(--relay-glass)',
          borderColor: 'var(--relay-glass-border)',
          borderRadius: '22px',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          boxShadow: '0 32px 90px rgba(0, 0, 0, 0.48), inset 0 1px 0 rgba(255,255,255,0.1)',
          willChange: disableTilt ? 'auto' : 'transform',
        }}
      >
        {/* Brand cover / logo watermark visible softly behind smoked glass */}
        {watermarkImageUrl && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            <SafeImage
              src={watermarkImageUrl}
              alt={`${brand.name} visual atmosphere`}
              loading="eager"
              className={
                isLogoOnlyWatermark
                  ? 'w-full h-full object-contain p-10 opacity-20 scale-[1.02]'
                  : 'w-full h-full object-cover opacity-22 scale-[1.03]'
              }
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(160deg, color-mix(in srgb, var(--relay-bg) 82%, transparent) 0%, color-mix(in srgb, var(--relay-bg) 92%, transparent) 100%)',
              }}
            />
          </div>
        )}

        {/* Precision dot-matrix canvas grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage: 'radial-gradient(var(--relay-border-strong) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        {/* Dynamic mouse-reactive optical glass sheen */}
        <div
          ref={sheenRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30 transition-opacity duration-300"
        />

        {/* Top bar of the Relay workflow glass window */}
        <div
          className="relative z-10 flex items-center justify-between gap-3 px-5 py-3.5 border-b text-[11px] font-mono-tabular"
          style={{ borderColor: 'var(--relay-border)' }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-medium truncate" style={{ color: 'var(--relay-text)' }}>
              {brand.logoText || brand.name}
            </span>
            <span style={{ color: 'var(--relay-muted)' }}>
              {RHTRADE_LIVE_FLOW.pillars.length} disciplines / live flow
            </span>
          </div>
          <span
            className="shrink-0 font-medium"
            style={{ color: 'var(--relay-accent-text)' }}
          >
            active
          </span>
        </div>

        {/* Live Flow Process Canvas */}
        <div className="relative z-10 px-4 sm:px-6 pt-4 pb-5">
          {/* Top-right subtle zoom readout matching Relay */}
          <div className="flex justify-end mb-2.5">
            <span
              className="text-[10px] font-mono-tabular px-2 py-0.5 rounded border"
              style={{
                borderColor: 'var(--relay-border)',
                color: 'var(--relay-muted)',
                backgroundColor: 'color-mix(in srgb, var(--relay-bg) 70%, transparent)',
              }}
            >
              100%
            </span>
          </div>

          <div className="flex flex-col">
            {/* Tier 1: Corporate Management Banner */}
            <button
              type="button"
              aria-pressed={enterpriseActive}
              onClick={() => setActivePhase(0)}
              className="w-full rounded-xl border px-4 py-3.5 text-center transition-all duration-300 focus-visible:outline-none focus-visible:ring-2"
              style={{
                backgroundColor:
                  'color-mix(in srgb, var(--relay-accent) 10%, color-mix(in srgb, var(--relay-surface) 84%, transparent))',
                borderColor: enterpriseActive
                  ? 'var(--relay-accent)'
                  : 'var(--relay-border-strong)',
                boxShadow: enterpriseActive
                  ? '0 0 22px var(--relay-stream-glow), inset 0 1px 0 rgba(255,255,255,0.12)'
                  : 'inset 0 1px 0 rgba(255,255,255,0.06)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
              }}
            >
              <span
                className="block text-[14px] sm:text-[15.5px] font-semibold tracking-[-0.01em] leading-snug"
                style={{ color: 'var(--relay-text)' }}
              >
                {RHTRADE_LIVE_FLOW.enterprise.title}
              </span>
              <span
                className="mt-0.5 block text-[11.5px] sm:text-[12px] font-normal leading-snug"
                style={{ color: 'var(--relay-muted)' }}
              >
                {RHTRADE_LIVE_FLOW.enterprise.subtitle}
              </span>
            </button>

            {/* Flow Connector 1 */}
            <div
              aria-hidden="true"
              className="flex items-center justify-center py-2"
            >
              <ArrowDown
                className="w-3.5 h-3.5 transition-all duration-300"
                strokeWidth={2.2}
                style={{
                  color: phaseState.topArrowActive
                    ? 'var(--relay-accent)'
                    : 'var(--relay-muted)',
                  transform: phaseState.topArrowActive ? 'translateY(1.5px)' : 'translateY(0)',
                  filter: phaseState.topArrowActive
                    ? 'drop-shadow(0 0 8px var(--relay-stream-glow))'
                    : 'none',
                }}
              />
            </div>

            {/* Tier 2: 2x2 Operational Pillars Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {RHTRADE_LIVE_FLOW.pillars.map((pillar, idx) => {
                const isActive = phaseState.activeNodeId === pillar.id;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setActivePhase(idx + 1)}
                    className="w-full rounded-xl border px-3.5 py-3 text-center transition-all duration-300 focus-visible:outline-none focus-visible:ring-2"
                    style={{
                      backgroundColor:
                        'color-mix(in srgb, var(--relay-surface) 82%, transparent)',
                      borderColor: isActive
                        ? 'var(--relay-accent)'
                        : 'var(--relay-border-strong)',
                      boxShadow: isActive
                        ? '0 0 22px var(--relay-stream-glow), inset 0 1px 0 rgba(255,255,255,0.1)'
                        : 'inset 0 1px 0 rgba(255,255,255,0.04)',
                      backdropFilter: 'blur(8px)',
                      WebkitBackdropFilter: 'blur(8px)',
                    }}
                  >
                    <span
                      className="block text-[13.5px] sm:text-[14.5px] font-semibold tracking-[-0.01em] leading-snug"
                      style={{ color: 'var(--relay-text)' }}
                    >
                      {pillar.title}
                    </span>
                    <span
                      className="mt-0.5 block text-[11px] sm:text-[11.5px] font-normal leading-snug"
                      style={{ color: 'var(--relay-muted)' }}
                    >
                      {pillar.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Flow Connector 2 */}
            <div
              aria-hidden="true"
              className="flex items-center justify-center py-2"
            >
              <ArrowDown
                className="w-3.5 h-3.5 transition-all duration-300"
                strokeWidth={2.2}
                style={{
                  color: phaseState.bottomArrowActive
                    ? 'var(--relay-accent)'
                    : 'var(--relay-muted)',
                  transform: phaseState.bottomArrowActive ? 'translateY(1.5px)' : 'translateY(0)',
                  filter: phaseState.bottomArrowActive
                    ? 'drop-shadow(0 0 8px var(--relay-stream-glow))'
                    : 'none',
                }}
              />
            </div>

            {/* Tier 3: Unified Global Business Ecosystem Banner */}
            <button
              type="button"
              aria-pressed={ecosystemActive}
              onClick={() => setActivePhase(5)}
              className="w-full rounded-xl border px-4 py-3.5 text-center transition-all duration-300 focus-visible:outline-none focus-visible:ring-2"
              style={{
                backgroundColor:
                  'color-mix(in srgb, var(--relay-surface) 86%, transparent)',
                borderColor: ecosystemActive
                  ? 'var(--relay-accent)'
                  : 'var(--relay-border-strong)',
                boxShadow: ecosystemActive
                  ? '0 0 22px var(--relay-stream-glow), inset 0 1px 0 rgba(255,255,255,0.12)'
                  : 'inset 0 1px 0 rgba(255,255,255,0.05)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
              }}
            >
              <span
                className="block text-[14px] sm:text-[15.5px] font-semibold tracking-[-0.01em] leading-snug"
                style={{ color: 'var(--relay-text)' }}
              >
                {RHTRADE_LIVE_FLOW.ecosystem.title}
              </span>
              <span
                className="mt-1 block text-[11px] sm:text-[11.5px] font-normal leading-snug"
                style={{ color: 'var(--relay-muted)' }}
              >
                {RHTRADE_LIVE_FLOW.ecosystem.subtitle}
              </span>
            </button>
          </div>
        </div>

        {/* Bottom Live Rolling Activity Feed inside the Glass Window */}
        <div
          className="relative z-10 px-5 py-3.5 border-t space-y-2"
          style={{
            borderColor: 'var(--relay-border)',
            backgroundColor: 'color-mix(in srgb, var(--relay-bg) 72%, transparent)',
          }}
        >
          <p
            className="text-[10px] font-mono-tabular uppercase tracking-[0.16em]"
            style={{ color: 'var(--relay-muted)' }}
          >
            active tracks
          </p>
          <div className="space-y-1.5">
            {logEntries.map((entry, idx) => {
              const isHighlighted = idx === activePhase % logEntries.length;
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 text-[11px] font-mono-tabular transition-opacity duration-300"
                  style={{ opacity: isHighlighted ? 1 : 0.55 }}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: isHighlighted
                          ? 'var(--relay-accent)'
                          : 'var(--relay-border-strong)',
                      }}
                      aria-hidden="true"
                    />
                    <span className="shrink-0" style={{ color: 'var(--relay-muted)' }}>
                      {entry.stage}
                    </span>
                    <span className="truncate" style={{ color: 'var(--relay-text)' }}>
                      {entry.label}
                    </span>
                  </div>
                  <span
                    className="shrink-0"
                    style={{
                      color: isHighlighted ? 'var(--relay-accent-text)' : 'var(--relay-muted)',
                    }}
                  >
                    {entry.meta}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

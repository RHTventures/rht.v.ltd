import React, { useEffect, useState } from 'react';
import type { BrandEntity, BrandMetric } from '../../types/cms';
import type { ResolvedRelayTheme } from './brandTheme';
import { VentureGrowthChart } from '../shared/VentureGrowthChart';
import { DragMeter } from './DragMeter';
import { RelayHeading } from './RelayHeading';
import { RevealOnScroll } from './RevealOnScroll';
import { useInView, usePrefersReducedMotion } from './useInView';

interface BrandMetricsProps {
  brand: BrandEntity;
  metrics: BrandMetric[];
  theme: ResolvedRelayTheme;
}

const RING_RADIUS = 44;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const BrandMetrics: React.FC<BrandMetricsProps> = ({ brand, metrics, theme }) => {
  const reducedMotion = usePrefersReducedMotion();
  const { ref: gaugeRef, inView: gaugeInView } = useInView<HTMLDivElement>({
    threshold: 0.08,
    rootMargin: '0px',
    once: true,
  });
  const [displayRingValue, setDisplayRingValue] = useState(0);

  const latest = metrics[metrics.length - 1];
  const first = metrics[0];
  const rawLatestValue = latest ? Number(latest.value) || 0 : 0;
  const ringRatio = Math.max(0.08, Math.min(1, rawLatestValue > 100 ? 0.92 : rawLatestValue / 100));

  useEffect(() => {
    if (!latest) return;
    if (reducedMotion || !gaugeInView) {
      if (reducedMotion) setDisplayRingValue(rawLatestValue);
      return;
    }

    const start = performance.now();
    const duration = 950;
    let rafId = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayRingValue(Math.round(rawLatestValue * eased));
      if (p < 1) rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [gaugeInView, latest, rawLatestValue, reducedMotion]);

  // Hide gracefully when a brand has no metrics
  if (!metrics || metrics.length === 0) return null;

  const totalDelta =
    metrics.length > 1
      ? Number(((Number(latest.value) || 0) - (Number(first.value) || 0)).toFixed(1))
      : 0;
  const litSegments = Math.max(2, Math.min(12, Math.round(ringRatio * 12)));

  // Build crisp SVG sparkline path across all recorded milestones
  const sparkPoints = (() => {
    const vals = metrics.map((m) => Number(m.value) || 0);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const range = Math.max(1, max - min);
    return vals
      .map((v, idx) => {
        const x = vals.length === 1 ? 100 : (idx / (vals.length - 1)) * 200;
        const y = 36 - ((v - min) / range) * 28;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  })();

  const gaugeActive = reducedMotion || gaugeInView;

  return (
    <section
      id="metrics"
      className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 lg:py-28 border-t space-y-12"
      style={{ borderColor: 'var(--relay-border)' }}
    >
      {/* Header matching Relay's daily view + numbers layout */}
      <RevealOnScroll className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
        <div className="lg:col-span-7 space-y-3">
          <p
            className="inline-flex items-center gap-2 text-xs font-mono-tabular"
            style={{ color: 'var(--relay-accent-text)' }}
          >
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{ backgroundColor: 'var(--relay-accent)' }}
              aria-hidden="true"
            />
            live milestones · {metrics.length} {metrics.length === 1 ? 'stage' : 'stages'}
          </p>
          <RelayHeading
            as="h2"
            text={`Numbers we did not explain away.`}
            italicPhrase="not"
            className="text-3xl sm:text-4xl lg:text-5xl font-medium tracking-[-0.03em] leading-[1.06]"
            style={{ color: 'var(--relay-text)' }}
          />
        </div>
        <p
          className="lg:col-span-5 text-sm sm:text-base leading-relaxed lg:text-right"
          style={{ color: 'var(--relay-muted)' }}
        >
          Every recorded stage for {brand.name} — scrub the meter or inspect the live cadence ring below.
        </p>
      </RevealOnScroll>

      {/* Relay Dashboard Row: Cadence Matrix + Animated Circular Accent Ring Gauge */}
      <div ref={gaugeRef} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Stage Cadence Matrix */}
        <RevealOnScroll className="lg:col-span-8">
          <div
            className="h-full border p-6 sm:p-8 flex flex-col justify-between gap-6"
            style={{
              backgroundColor: 'var(--relay-glass)',
              borderColor: 'var(--relay-glass-border)',
              borderRadius: '20px',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono-tabular">
              <span style={{ color: 'var(--relay-muted)' }}>stage by stage cadence</span>
              <span
                className="px-2.5 py-1 rounded-md border"
                style={{
                  borderColor: 'var(--relay-accent)',
                  color: 'var(--relay-accent-text)',
                  backgroundColor: 'var(--relay-accent-soft)',
                }}
              >
                {latest.periodLabel} · {latest.value}
                {latest.unit}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {metrics.slice(0, 4).map((m, idx) => {
                const isLatest = idx === Math.min(metrics.length, 4) - 1;
                const fillRows = Math.max(
                  1,
                  Math.min(5, Math.round(((Number(m.value) || 0) / Math.max(100, rawLatestValue)) * 5))
                );
                return (
                  <div key={m.id} className="space-y-2">
                    <div className="space-y-1.5">
                      {[4, 3, 2, 1, 0].map((slot) => {
                        const isLit = slot < fillRows;
                        return (
                          <div
                            key={slot}
                            className="h-2.5 rounded-sm transition-all duration-700"
                            style={{
                              transitionDelay: `${(idx * 5 + slot) * 35}ms`,
                              backgroundColor:
                                isLit && isLatest
                                  ? 'var(--relay-accent)'
                                  : isLit
                                  ? 'color-mix(in srgb, var(--relay-accent) 42%, transparent)'
                                  : 'var(--relay-border)',
                              boxShadow:
                                isLit && isLatest && slot === fillRows - 1
                                  ? '0 0 12px var(--relay-stream-glow)'
                                  : 'none',
                            }}
                          />
                        );
                      })}
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono-tabular pt-1">
                      <span style={{ color: isLatest ? 'var(--relay-text)' : 'var(--relay-muted)' }}>
                        {m.periodLabel}
                      </span>
                      <span style={{ color: isLatest ? 'var(--relay-accent-text)' : 'var(--relay-muted)' }}>
                        {m.value}
                        {m.unit}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </RevealOnScroll>

        {/* Animated Circular Accent Progress Ring ("hands off / 79%" in Relay) */}
        <RevealOnScroll delayMs={80} className="lg:col-span-4">
          <div
            className="h-full border p-6 sm:p-8 flex flex-col items-center justify-between gap-4 text-center"
            style={{
              backgroundColor: 'var(--relay-glass)',
              borderColor: 'var(--relay-glass-border)',
              borderRadius: '20px',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
            }}
          >
            <span className="self-start text-xs font-mono-tabular" style={{ color: 'var(--relay-muted)' }}>
              {latest.metricName}
            </span>

            <div className="relative w-32 h-32 flex items-center justify-center my-1">
              <svg viewBox="0 0 108 108" className="w-full h-full -rotate-90" aria-hidden="true">
                <circle
                  cx="54"
                  cy="54"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="var(--relay-border-strong)"
                  strokeWidth="7"
                />
                <circle
                  cx="54"
                  cy="54"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="var(--relay-accent)"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={
                    gaugeActive ? RING_CIRCUMFERENCE * (1 - ringRatio) : RING_CIRCUMFERENCE
                  }
                  style={{
                    transition: 'stroke-dashoffset 1100ms cubic-bezier(0.16, 1, 0.3, 1)',
                    filter: 'drop-shadow(0 0 10px var(--relay-stream-glow))',
                  }}
                />
              </svg>
              <span
                className="absolute font-mono-tabular text-2xl font-semibold tracking-tight"
                style={{ color: 'var(--relay-text)' }}
              >
                {displayRingValue}
                {latest.unit}
              </span>
            </div>

            <p className="text-xs leading-relaxed" style={{ color: 'var(--relay-muted)' }}>
              {latest.milestoneNote || `Recorded at ${latest.periodLabel} for ${brand.name}.`}
            </p>
          </div>
        </RevealOnScroll>
      </div>

      {/* Relay 3-Column Numbers Strip: Sparkline + 12-Bar Segmented Meter + Progress Rail */}
      <RevealOnScroll delayMs={100}>
        <div
          className="grid grid-cols-1 md:grid-cols-3 gap-8 py-8 border-y"
          style={{ borderColor: 'var(--relay-border)' }}
        >
          {/* Column 1: Sparkline */}
          <div className="space-y-3">
            <p className="text-xs font-mono-tabular" style={{ color: 'var(--relay-muted)' }}>
              latest reading
            </p>
            <p
              className="text-4xl font-medium tabular-nums tracking-[-0.03em]"
              style={{ fontFamily: 'var(--relay-display-font)', color: 'var(--relay-text)' }}
            >
              {latest.value}
              <span className="text-xl ml-1" style={{ color: 'var(--relay-accent-text)' }}>
                {latest.unit}
              </span>
            </p>
            <svg viewBox="0 0 200 40" className="w-full h-10 overflow-visible" aria-hidden="true">
              <polyline
                fill="none"
                stroke="var(--relay-accent)"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={sparkPoints}
                style={{ filter: 'drop-shadow(0 0 8px var(--relay-stream-glow))' }}
              />
            </svg>
          </div>

          {/* Column 2: 12-Segment Vertical Accent Bar Meter */}
          <div className="space-y-3">
            <p className="text-xs font-mono-tabular" style={{ color: 'var(--relay-muted)' }}>
              recorded progression
            </p>
            <p
              className="text-4xl font-medium tabular-nums tracking-[-0.03em]"
              style={{ fontFamily: 'var(--relay-display-font)', color: 'var(--relay-text)' }}
            >
              {totalDelta >= 0 ? `+${totalDelta}` : totalDelta}
              <span className="text-xl ml-1" style={{ color: 'var(--relay-muted)' }}>
                {latest.unit}
              </span>
            </p>
            <div className="flex items-center gap-1.5 h-10" aria-hidden="true">
              {Array.from({ length: 12 }).map((_, idx) => {
                const isLit = idx < litSegments;
                return (
                  <span
                    key={idx}
                    className="flex-1 h-7 rounded-[4px] transition-all duration-500"
                    style={{
                      transitionDelay: `${idx * 45}ms`,
                      backgroundColor:
                        isLit && gaugeActive ? 'var(--relay-accent)' : 'var(--relay-border)',
                      boxShadow:
                        isLit && gaugeActive && idx === litSegments - 1
                          ? '0 0 10px var(--relay-stream-glow)'
                          : 'none',
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* Column 3: Horizontal Accent Bar */}
          <div className="space-y-3">
            <p className="text-xs font-mono-tabular" style={{ color: 'var(--relay-muted)' }}>
              documented stages
            </p>
            <p
              className="text-4xl font-medium tabular-nums tracking-[-0.03em]"
              style={{ fontFamily: 'var(--relay-display-font)', color: 'var(--relay-text)' }}
            >
              {String(metrics.length).padStart(2, '0')}
            </p>
            <div className="pt-3">
              <div
                className="h-2.5 w-full rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--relay-border)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-1000"
                  style={{
                    width: gaugeActive ? `${Math.round(ringRatio * 100)}%` : '0%',
                    backgroundColor: 'var(--relay-accent)',
                    boxShadow: '0 0 14px var(--relay-stream-glow)',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </RevealOnScroll>

      {/* Interactive Relay Draggable Meter + VentureGrowthChart */}
      <div className="space-y-8">
        <RevealOnScroll delayMs={60}>
          <DragMeter metrics={metrics} brandName={brand.name} />
        </RevealOnScroll>

        <RevealOnScroll delayMs={120}>
          <VentureGrowthChart
            brands={[brand]}
            metrics={metrics}
            selectedBrandSlug={brand.slug}
            height={280}
            themeOverride={{
              surface: theme.glassBg,
              text: theme.text,
              mutedText: theme.muted,
              border: theme.glassBorder,
              accent: theme.accent,
              isLight: theme.isLight,
              radius: 20,
            }}
          />
        </RevealOnScroll>
      </div>
    </section>
  );
};

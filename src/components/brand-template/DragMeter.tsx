import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { BrandMetric } from '../../types/cms';
import {
  clampMeterIndex,
  meterIndexToPercent,
  ratioToMeterIndex,
  stepMeterIndex,
} from './meterMath';

interface DragMeterProps {
  metrics: BrandMetric[];
  brandName: string;
}

const TICK_COUNT = 25;

/**
 * Relay interactive draggable meter control:
 * - Drag or click along the calibrated rail to scrub across the brand's metric periods
 * - Updates the live readout (value, unit, metricName, periodLabel, delta, milestoneNote)
 * - Fully keyboard operable (Arrow keys, Home, End, PageUp, PageDown) with ARIA slider semantics
 */
export const DragMeter: React.FC<DragMeterProps> = ({ metrics, brandName }) => {
  const [activeIndex, setActiveIndex] = useState<number>(() => Math.max(0, metrics.length - 1));
  const [dragging, setDragging] = useState(false);
  const railRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveIndex(Math.max(0, metrics.length - 1));
  }, [metrics.length, brandName]);

  const safeIndex = clampMeterIndex(activeIndex, metrics.length);
  const active = metrics[safeIndex];
  const previous = safeIndex > 0 ? metrics[safeIndex - 1] : null;
  const delta =
    active && previous ? Number((active.value - previous.value).toFixed(1)) : null;

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const rail = railRef.current;
      if (!rail || metrics.length <= 1) return;
      const rect = rail.getBoundingClientRect();
      if (!rect.width) return;
      const ratio = (clientX - rect.left) / rect.width;
      setActiveIndex(ratioToMeterIndex(ratio, metrics.length));
    },
    [metrics.length]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromClientX(e.clientX);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromClientX(e.clientX);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragging) {
      setDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const next = stepMeterIndex(safeIndex, e.key, metrics.length);
    if (next !== null) {
      e.preventDefault();
      setActiveIndex(next);
    }
  };

  if (!active) return null;

  const percent = meterIndexToPercent(safeIndex, metrics.length);

  return (
    <div
      className="border p-6 sm:p-8 space-y-8"
      style={{
        backgroundColor: 'var(--relay-glass)',
        borderColor: 'var(--relay-glass-border)',
        borderRadius: '20px',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
      }}
    >
      {/* Live Numeric Readout */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-2">
          <p
            className="text-xs font-mono-tabular"
            style={{ color: 'var(--relay-accent-text)' }}
          >
            {active.periodLabel} · {active.metricName}
          </p>
          <div className="flex items-baseline gap-2">
            <span
              className="text-5xl sm:text-6xl font-medium tracking-[-0.03em] tabular-nums leading-none"
              style={{
                fontFamily: 'var(--relay-display-font)',
                color: 'var(--relay-text)',
              }}
              aria-live="polite"
            >
              {active.value}
            </span>
            <span
              className="text-2xl sm:text-3xl font-light tabular-nums"
              style={{ color: 'var(--relay-accent-text)' }}
            >
              {active.unit}
            </span>
          </div>
        </div>

        <div className="space-y-1.5 md:text-right max-w-md">
          {delta !== null && (
            <p className="text-xs font-mono-tabular" style={{ color: 'var(--relay-text)' }}>
              {delta >= 0 ? `+${delta}` : delta}
              {active.unit} since {previous?.periodLabel}
            </p>
          )}
          {active.milestoneNote && (
            <p className="text-sm leading-relaxed" style={{ color: 'var(--relay-muted)' }}>
              {active.milestoneNote}
            </p>
          )}
        </div>
      </div>

      {/* Calibrated Draggable Slider Track */}
      <div className="space-y-4">
        <div
          ref={railRef}
          role="slider"
          tabIndex={0}
          aria-label={`${brandName} milestone period meter`}
          aria-valuemin={0}
          aria-valuemax={Math.max(0, metrics.length - 1)}
          aria-valuenow={safeIndex}
          aria-valuetext={`${active.periodLabel}: ${active.value}${active.unit} ${active.metricName}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className="relative h-14 flex items-center select-none touch-none cursor-grab active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-4 rounded-lg px-1"
          style={{ outlineColor: 'var(--relay-accent)' }}
        >
          {/* Calibrated tick marks */}
          <div
            aria-hidden="true"
            className="absolute inset-x-1 flex items-center justify-between pointer-events-none"
          >
            {Array.from({ length: TICK_COUNT }).map((_, i) => {
              const tickPct = (i / (TICK_COUNT - 1)) * 100;
              const lit = tickPct <= percent + 0.5;
              const isMajor = i % 6 === 0;
              return (
                <span
                  key={i}
                  className="block w-px transition-colors duration-150"
                  style={{
                    height: isMajor ? '22px' : '12px',
                    backgroundColor: lit ? 'var(--relay-accent)' : 'var(--relay-border-strong)',
                    opacity: lit ? 0.95 : 0.55,
                  }}
                />
              );
            })}
          </div>

          {/* Base rail line */}
          <div
            aria-hidden="true"
            className="relative w-full h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--relay-border)' }}
          >
            <div
              className="h-full rounded-full transition-[width] duration-200 ease-out"
              style={{
                width: `${percent}%`,
                backgroundColor: 'var(--relay-accent)',
                boxShadow: '0 0 14px var(--relay-stream-glow)',
              }}
            />
          </div>

          {/* Draggable thumb handle */}
          <div
            aria-hidden="true"
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full border-2 flex items-center justify-center transition-[left,transform] duration-150"
            style={{
              left: `calc(${percent}% * 0.98 + 1%)`,
              backgroundColor: 'var(--relay-bg)',
              borderColor: 'var(--relay-accent)',
              boxShadow: '0 0 18px var(--relay-stream-glow)',
              transform: `translate(-50%, -50%) scale(${dragging ? 1.16 : 1})`,
            }}
          >
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: 'var(--relay-accent)' }}
            />
          </div>
        </div>

        {/* Clickable Period Stops */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t"
          style={{ borderColor: 'var(--relay-border)' }}
        >
          {metrics.map((m, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className="px-2.5 py-2 text-xs font-mono-tabular transition-colors rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 whitespace-nowrap"
                style={{
                  color: isSelected ? 'var(--relay-on-accent)' : 'var(--relay-muted)',
                  backgroundColor: isSelected ? 'var(--relay-accent)' : 'transparent',
                  fontWeight: isSelected ? 600 : 400,
                  outlineColor: 'var(--relay-accent)',
                }}
              >
                {m.periodLabel} · {m.value}
                {m.unit}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

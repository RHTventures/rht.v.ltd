import React, { useEffect, useState } from 'react';
import type { BrandMetric, BrandOffering } from '../../types/cms';
import { RelayHeading } from './RelayHeading';
import { RevealOnScroll } from './RevealOnScroll';
import { useInView, usePrefersReducedMotion } from './useInView';

interface BrandOfferingsProps {
  brandName: string;
  brandTagline?: string;
  offerings: BrandOffering[];
  metrics?: BrandMetric[];
}

/**
 * Relay Capabilities section combining:
 * 1. Editorial copy + live animated Execution Waterfall panel ("One canvas, every branch")
 * 2. 3D Isometric rising pillars visualization ("Every run is on the record")
 * 3. Smoked-glass numbered offering cards arriving out of focus
 */
export const BrandOfferings: React.FC<BrandOfferingsProps> = ({
  brandName,
  brandTagline,
  offerings,
  metrics = [],
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const [activeRow, setActiveRow] = useState(0);
  const { ref: isoRef, inView: isoInView } = useInView<HTMLDivElement>({
    threshold: 0.2,
    once: true,
  });

  useEffect(() => {
    if (reducedMotion || !offerings || offerings.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveRow((prev) => (prev + 1) % offerings.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [offerings, reducedMotion]);

  if (!offerings || offerings.length === 0) return null;

  // Build 6 isometric pillars from metrics if available, otherwise from offerings progression
  const pillarData: { label: string; ratio: number }[] = (() => {
    if (metrics.length >= 2) {
      const maxVal = Math.max(...metrics.map((m) => Number(m.value) || 0), 1);
      const mapped = metrics.map((m) => ({
        label: m.periodLabel,
        ratio: Math.max(0.24, Math.min(1, (Number(m.value) || 0) / maxVal)),
      }));
      const padded =
        mapped.length >= 6
          ? mapped.slice(-6)
          : [
              ...Array.from({ length: 6 - mapped.length }, (_, i) => ({
                label: `0${i + 1}`,
                ratio: 0.22 + i * 0.1,
              })),
              ...mapped,
            ];
      return padded.slice(0, 6);
    }

    return Array.from({ length: 6 }, (_, idx) => {
      const off = offerings[idx % offerings.length];
      return {
        label: off ? `0${idx + 1}` : `0${idx + 1}`,
        ratio: 0.28 + idx * 0.13,
      };
    });
  })();

  const pillarsRevealed = reducedMotion || isoInView;

  return (
    <section
      id="capabilities"
      className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 lg:py-28 border-t space-y-20"
      style={{ borderColor: 'var(--relay-border)' }}
    >
      {/* Section Header matching Relay's left title / right short manifesto */}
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
            capabilities · {offerings.length} {offerings.length === 1 ? 'discipline' : 'disciplines'}
          </p>
          <RelayHeading
            as="h2"
            text={`What ${brandName} delivers.`}
            className="text-3xl sm:text-4xl lg:text-5xl font-medium tracking-[-0.03em] leading-[1.06]"
            style={{ color: 'var(--relay-text)' }}
          />
        </div>
        <p
          className="lg:col-span-5 text-sm sm:text-base leading-relaxed lg:text-right"
          style={{ color: 'var(--relay-muted)' }}
        >
          {brandTagline ||
            `Core operating disciplines engineered and governed under ${brandName}.`}
        </p>
      </RevealOnScroll>

      {/* Row 1: Relay Execution Waterfall Timeline Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <RevealOnScroll className="lg:col-span-5 space-y-4">
          <span
            className="text-xs font-mono-tabular"
            style={{ color: 'var(--relay-accent-text)' }}
          >
            01
          </span>
          <h3
            className="text-2xl sm:text-3xl font-medium tracking-[-0.02em]"
            style={{ fontFamily: 'var(--relay-display-font)', color: 'var(--relay-text)' }}
          >
            {offerings[activeRow]?.title || offerings[0].title}
          </h3>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--relay-muted)' }}>
            {offerings[activeRow]?.description || offerings[0].description}
          </p>
          <p className="text-xs font-mono-tabular" style={{ color: 'var(--relay-accent-text)' }}>
            {offerings[activeRow]?.category || 'Active discipline'}
          </p>
        </RevealOnScroll>

        <RevealOnScroll delayMs={90} className="lg:col-span-7">
          <div
            className="border p-6 sm:p-8 space-y-5"
            style={{
              backgroundColor: 'var(--relay-glass)',
              borderColor: 'var(--relay-glass-border)',
              borderRadius: '20px',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
            }}
          >
            <div className="flex items-center justify-between text-[11px] font-mono-tabular">
              <span style={{ color: 'var(--relay-muted)' }}>execution sequence</span>
              <span style={{ color: 'var(--relay-accent-text)' }}>
                {String(activeRow + 1).padStart(2, '0')} / {String(offerings.length).padStart(2, '0')}
              </span>
            </div>

            <div className="space-y-4">
              {offerings.map((item, idx) => {
                const isCurrent = idx === activeRow;
                const isDone = idx < activeRow;
                const widthPct = isCurrent ? 74 : isDone ? 100 : 28;
                const leftPct = Math.min(24, idx * 9);

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveRow(idx)}
                    className="w-full text-left group grid grid-cols-12 gap-3 items-center"
                  >
                    <span
                      className="col-span-5 sm:col-span-4 text-xs font-mono-tabular truncate transition-colors"
                      style={{
                        color: isCurrent ? 'var(--relay-text)' : 'var(--relay-muted)',
                      }}
                    >
                      {item.title}
                    </span>

                    <div
                      className="col-span-5 sm:col-span-6 h-2.5 rounded-full overflow-hidden relative"
                      style={{ backgroundColor: 'var(--relay-border)' }}
                    >
                      <div
                        className="absolute top-0 bottom-0 rounded-full transition-all duration-700"
                        style={{
                          left: `${leftPct}%`,
                          width: `${Math.min(100 - leftPct, widthPct)}%`,
                          backgroundColor: isCurrent
                            ? 'var(--relay-accent)'
                            : isDone
                            ? 'color-mix(in srgb, var(--relay-accent) 55%, transparent)'
                            : 'var(--relay-border-strong)',
                          boxShadow: isCurrent ? '0 0 14px var(--relay-stream-glow)' : 'none',
                        }}
                      />
                    </div>

                    <span
                      className="col-span-2 text-right text-[11px] font-mono-tabular"
                      style={{
                        color: isCurrent ? 'var(--relay-accent-text)' : 'var(--relay-muted)',
                      }}
                    >
                      {item.category?.slice(0, 8) || `0${idx + 1}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Calibrated bottom timeline ticks */}
            <div
              className="pt-3 border-t flex items-center justify-between text-[10px] font-mono-tabular"
              style={{ borderColor: 'var(--relay-border)', color: 'var(--relay-muted)' }}
            >
              <span>00</span>
              <span>25</span>
              <span>50</span>
              <span>75</span>
              <span>100%</span>
            </div>
          </div>
        </RevealOnScroll>
      </div>

      {/* Row 2: Relay 3D Isometric Pillar Architecture + Capability Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <RevealOnScroll className="lg:col-span-5 space-y-4">
          <span
            className="text-xs font-mono-tabular"
            style={{ color: 'var(--relay-accent-text)' }}
          >
            02
          </span>
          <h3
            className="text-2xl sm:text-3xl font-medium tracking-[-0.02em]"
            style={{ fontFamily: 'var(--relay-display-font)', color: 'var(--relay-text)' }}
          >
            Every stage is on the record
          </h3>
          <p className="text-sm sm:text-base leading-relaxed" style={{ color: 'var(--relay-muted)' }}>
            Structured delivery across {offerings.length} core disciplines, verified through live milestones recorded under RHT Ventures Ltd.
          </p>
        </RevealOnScroll>

        <RevealOnScroll delayMs={100} className="lg:col-span-7">
          <div
            ref={isoRef}
            className="border p-6 sm:p-8"
            style={{
              backgroundColor: 'var(--relay-glass)',
              borderColor: 'var(--relay-glass-border)',
              borderRadius: '20px',
              backdropFilter: 'blur(18px)',
              WebkitBackdropFilter: 'blur(18px)',
            }}
          >
            <div className="flex items-center justify-between text-[11px] font-mono-tabular mb-6">
              <span style={{ color: 'var(--relay-muted)' }}>stage trajectory</span>
              <span style={{ color: 'var(--relay-text)' }}>
                {metrics.length > 0
                  ? `${metrics[metrics.length - 1].value}${metrics[metrics.length - 1].unit} latest`
                  : `${offerings.length} active tracks`}
              </span>
            </div>

            {/* 3D Isometric Rising Columns with floating diamond caps */}
            <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-44 pt-4">
              {pillarData.map((col, idx) => {
                const isLead = idx === pillarData.length - 1;
                const barHeight = Math.round(col.ratio * 124);
                return (
                  <div
                    key={`${col.label}-${idx}`}
                    className="flex flex-col items-center justify-end h-full gap-2.5"
                  >
                    <div className="relative flex flex-col items-center justify-end w-full h-36">
                      {/* Floating isometric diamond cap */}
                      <div
                        aria-hidden="true"
                        className="w-5 h-5 sm:w-6 sm:h-6 mb-1.5 transition-all duration-700"
                        style={{
                          transform: pillarsRevealed
                            ? 'rotateX(58deg) rotateZ(45deg) translateZ(0)'
                            : 'rotateX(58deg) rotateZ(45deg) translateY(20px)',
                          opacity: pillarsRevealed ? 1 : 0,
                          transitionDelay: `${idx * 85}ms`,
                          backgroundColor: isLead ? 'var(--relay-accent)' : 'var(--relay-text)',
                          boxShadow: isLead ? '0 0 18px var(--relay-stream-glow)' : 'none',
                        }}
                      />
                      {/* Extruded isometric column body */}
                      <div
                        className="w-7 sm:w-9 rounded-t-sm transition-all duration-700"
                        style={{
                          height: pillarsRevealed ? `${barHeight}px` : '10px',
                          transitionDelay: `${idx * 85}ms`,
                          background: isLead
                            ? 'linear-gradient(180deg, var(--relay-accent) 0%, color-mix(in srgb, var(--relay-accent) 22%, transparent) 100%)'
                            : 'linear-gradient(180deg, color-mix(in srgb, var(--relay-text) 28%, transparent) 0%, color-mix(in srgb, var(--relay-text) 6%, transparent) 100%)',
                          borderLeft: '1px solid rgba(255,255,255,0.12)',
                          borderRight: '1px solid rgba(0,0,0,0.35)',
                        }}
                      />
                    </div>
                    <span
                      className="text-[10px] font-mono-tabular truncate max-w-full"
                      style={{
                        color: isLead ? 'var(--relay-accent-text)' : 'var(--relay-muted)',
                      }}
                    >
                      {col.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </RevealOnScroll>
      </div>

      {/* Smoked-glass numbered offering cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {offerings.map((offering, idx) => (
          <RevealOnScroll key={offering.id} delayMs={idx * 80} className="h-full">
            <article
              onMouseEnter={() => setActiveRow(idx)}
              className="group relative h-full border p-7 flex flex-col justify-between gap-6 transition-all duration-300 hover:-translate-y-0.5"
              style={{
                backgroundColor: 'var(--relay-glass)',
                borderColor:
                  activeRow === idx ? 'var(--relay-accent)' : 'var(--relay-glass-border)',
                borderRadius: '20px',
                backdropFilter: 'blur(16px)',
                WebkitBackdropFilter: 'blur(16px)',
              }}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-3 text-xs font-mono-tabular">
                  <span style={{ color: 'var(--relay-accent-text)' }}>
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span className="truncate" style={{ color: 'var(--relay-muted)' }}>
                    {offering.category}
                  </span>
                </div>

                <h3
                  className="text-xl font-medium tracking-[-0.015em]"
                  style={{
                    fontFamily: 'var(--relay-display-font)',
                    color: 'var(--relay-text)',
                  }}
                >
                  {offering.title}
                </h3>

                <p className="text-sm leading-relaxed" style={{ color: 'var(--relay-muted)' }}>
                  {offering.description}
                </p>
              </div>

              <div
                className="h-px w-10 transition-all duration-300 group-hover:w-20"
                style={{ backgroundColor: 'var(--relay-accent)' }}
                aria-hidden="true"
              />
            </article>
          </RevealOnScroll>
        ))}
      </div>
    </section>
  );
};

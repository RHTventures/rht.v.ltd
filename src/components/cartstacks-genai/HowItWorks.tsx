import React, { useState } from 'react';
import { steps } from './data';
import { Reveal } from './Reveal';

const LAYER_LABELS = ['Discovery & scope', 'Design & engineering', 'Launch & scale'];

export const HowItWorks: React.FC = () => {
  const [activeLayer, setActiveLayer] = useState(0);

  return (
    <section id="how-it-works" className="py-24 sm:py-32 md:py-36">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left: Stacked 3D Isometric Layers Visual */}
          <Reveal className="lg:col-span-5">
            <div
              aria-hidden="true"
              className="relative mx-auto flex h-[340px] sm:h-[380px] max-w-[440px] flex-col items-center justify-center"
            >
              <div
                className="pointer-events-none absolute inset-6 rounded-full blur-3xl opacity-35"
                style={{
                  background:
                    'radial-gradient(circle, rgba(52, 211, 153, 0.36) 0%, transparent 70%)',
                }}
              />

              {/* Top to bottom visual stack (Finished draft on top, Your sources at bottom) */}
              {[2, 1, 0].map((layerIdx, stackPos) => {
                const isHighlighted = activeLayer === layerIdx;
                return (
                  <div
                    key={LAYER_LABELS[layerIdx]}
                    onMouseEnter={() => setActiveLayer(layerIdx)}
                    className="relative w-[82%] rounded-2xl border px-5 py-4 transition-all duration-300"
                    style={{
                      marginTop: stackPos === 0 ? '0px' : '-28px',
                      zIndex: 3 - stackPos,
                      transform: `perspective(900px) rotateX(48deg) rotateZ(-22deg) translateY(${
                        isHighlighted ? '-6px' : '0px'
                      })`,
                      backgroundColor: isHighlighted
                        ? 'var(--bg-elev-2)'
                        : 'var(--bg-elev)',
                      borderColor: isHighlighted
                        ? 'rgba(52, 211, 153, 0.55)'
                        : 'rgba(255, 255, 255, 0.12)',
                      boxShadow: isHighlighted
                        ? '0 22px 44px rgba(0, 0, 0, 0.55), 0 0 36px rgba(52, 211, 153, 0.2)'
                        : '0 18px 34px rgba(0, 0, 0, 0.45)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span
                        className="text-xs font-semibold tracking-tight"
                        style={{ color: isHighlighted ? '#34d399' : 'var(--text)' }}
                      >
                        {LAYER_LABELS[layerIdx]}
                      </span>
                      <span
                        className="text-[11px] font-mono tabular-nums"
                        style={{ color: 'var(--muted)' }}
                      >
                        0{layerIdx + 1}
                      </span>
                    </div>
                    <div className="mt-3 space-y-2">
                      <div
                        className="h-1.5 rounded-full"
                        style={{
                          width: layerIdx === 2 ? '58%' : layerIdx === 1 ? '76%' : '88%',
                          backgroundColor: isHighlighted
                            ? 'rgba(52, 211, 153, 0.48)'
                            : 'rgba(255, 255, 255, 0.12)',
                        }}
                      />
                      <div
                        className="h-1.5 rounded-full"
                        style={{
                          width: layerIdx === 2 ? '82%' : layerIdx === 1 ? '48%' : '62%',
                          backgroundColor: 'rgba(255, 255, 255, 0.08)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>

          {/* Right: Heading + Numbered Steps with Connecting Line */}
          <div className="lg:col-span-7">
            <Reveal>
              <h2
                className="font-semibold"
                style={{
                  fontSize: 'clamp(32px, 4.5vw, 64px)',
                  letterSpacing: '-0.035em',
                  lineHeight: 1.02,
                  textWrap: 'balance',
                  color: 'var(--text)',
                }}
              >
                {steps.h2}
              </h2>
            </Reveal>

            <ol className="relative mt-10 sm:mt-12 space-y-8">
              {/* Vertical connecting line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-5 top-6 bottom-6 w-px"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(52, 211, 153, 0.55) 0%, rgba(255, 255, 255, 0.12) 100%)',
                }}
              />

              {steps.items.map((step, idx) => {
                const isHighlighted = activeLayer === idx;
                return (
                  <Reveal key={step.n} delay={idx * 0.08}>
                    <li
                      onMouseEnter={() => setActiveLayer(idx)}
                      className="relative flex items-start gap-5 sm:gap-6"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveLayer(idx)}
                        aria-label={`Highlight step ${step.n}: ${step.title}`}
                        className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-xs font-semibold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
                        style={{
                          backgroundColor: isHighlighted
                            ? 'var(--accent)'
                            : 'var(--bg-elev)',
                          borderColor: isHighlighted
                            ? 'var(--accent)'
                            : 'rgba(255, 255, 255, 0.14)',
                          color: isHighlighted ? 'var(--accent-ink)' : 'var(--text)',
                        }}
                      >
                        {step.n}
                      </button>

                      <div className="pt-0.5">
                        <h3
                          className="text-xl font-semibold tracking-[-0.02em]"
                          style={{ color: 'var(--text)' }}
                        >
                          {step.title}
                        </h3>
                        <p
                          className="mt-2 max-w-[54ch] text-[17px] leading-relaxed"
                          style={{ color: 'var(--muted)' }}
                        >
                          {step.text}
                        </p>
                      </div>
                    </li>
                  </Reveal>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
};

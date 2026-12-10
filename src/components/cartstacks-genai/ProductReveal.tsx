import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion, useScroll } from 'motion/react';
import { Cpu, Globe, Layers, Sparkles } from 'lucide-react';
import { ThreeLaptopStage } from './ThreeLaptopStage';
import { computeLaptopPose } from './laptopKinematics';
import {
  AGENCY_SERVICE_CATEGORIES,
  type AgencyServiceCategory,
} from './laptopScreenTexture';

export const ProductReveal: React.FC = () => {
  const reduced = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLElement | null>(null);
  const cueRef = useRef<HTMLParagraphElement | null>(null);
  const progressRef = useRef<number>(reduced ? 1 : 0);
  const triggerRenderRef = useRef<(() => void) | null>(null);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('custom-saas');

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start start', 'end end'],
  });

  const handleRegisterRenderTrigger = useCallback((trigger: () => void) => {
    triggerRenderRef.current = trigger;
  }, []);

  useEffect(() => {
    const syncCue = (p: number) => {
      if (cueRef.current) {
        cueRef.current.style.opacity = String(computeLaptopPose(p).cueOpacity);
      }
    };

    if (reduced) {
      progressRef.current = 1;
      syncCue(1);
      triggerRenderRef.current?.();
      return;
    }

    const initial = scrollYProgress.get();
    progressRef.current = initial;
    syncCue(initial);
    triggerRenderRef.current?.();

    const unsubscribe = scrollYProgress.on('change', (latest) => {
      progressRef.current = latest;
      syncCue(latest);
      triggerRenderRef.current?.();
    });

    return () => {
      unsubscribe();
    };
  }, [reduced, scrollYProgress]);

  const activeCategory =
    AGENCY_SERVICE_CATEGORIES.find((s) => s.id === selectedServiceId) ??
    AGENCY_SERVICE_CATEGORIES[0];

  const renderCategoryIcon = (kind: AgencyServiceCategory['kind']) => {
    switch (kind) {
      case 'web':
        return <Globe className="h-3.5 w-3.5 shrink-0 text-[#34d399]" aria-hidden="true" />;
      case 'software':
        return <Cpu className="h-3.5 w-3.5 shrink-0 text-[#34d399]" aria-hidden="true" />;
      case 'ai':
        return <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#34d399]" aria-hidden="true" />;
      default:
        return <Layers className="h-3.5 w-3.5 shrink-0 text-[#34d399]" aria-hidden="true" />;
    }
  };

  return (
    <section
      id="product"
      ref={containerRef}
      aria-label="CartStacks custom website and software services 3D laptop showcase"
      className={reduced ? 'relative py-12 sm:py-20' : 'relative h-[220vh] sm:h-[250vh]'}
    >
      <div
        className={
          reduced
            ? 'mx-auto max-w-[1200px] px-5 sm:px-8'
            : 'sticky top-0 flex min-h-screen flex-col items-center justify-center px-5 sm:px-8 py-14 sm:py-16'
        }
      >
        {!reduced && (
          <p
            ref={cueRef}
            style={{ color: 'var(--muted)' }}
            className="mb-2 text-xs font-medium tracking-[0.06em] transition-opacity duration-150"
          >
            Scroll to open
          </p>
        )}

        {/* Interactive 3D Laptop Hardware Stage */}
        <div className="relative w-full max-w-[1120px] mx-auto">
          <div className="relative">
            {/* Ambient emerald studio halo behind the 3D laptop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-12 top-1/2 -z-10 h-64 sm:h-80 -translate-y-1/2 rounded-full opacity-80"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(52, 211, 153, 0.16) 0%, rgba(16, 185, 129, 0.05) 45%, transparent 72%)',
              }}
            />

            <ThreeLaptopStage
              progressRef={progressRef}
              selectedSourceId={selectedServiceId}
              reducedMotion={reduced}
              onRegisterRenderTrigger={handleRegisterRenderTrigger}
            />
          </div>

          {/* Compact Bottom Service Switcher Strip (zero occlusion over 3D viewport, no backdrop-blur) */}
          <div className="mt-2 flex flex-col items-center gap-3">
            <div
              role="group"
              aria-label="Switch CartStacks service catalog displayed on the laptop screen"
              className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/[0.08] px-3 py-2"
              style={{ backgroundColor: '#0a1210' }}
            >
              {AGENCY_SERVICE_CATEGORIES.map((category) => {
                const isSelected = category.id === selectedServiceId;
                return (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => setSelectedServiceId(category.id)}
                    aria-pressed={isSelected}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
                    style={{
                      backgroundColor: isSelected
                        ? 'rgba(52, 211, 153, 0.16)'
                        : 'rgba(255, 255, 255, 0.03)',
                      borderColor: isSelected
                        ? 'rgba(52, 211, 153, 0.45)'
                        : 'rgba(255, 255, 255, 0.08)',
                      color: isSelected ? '#34d399' : 'var(--muted)',
                    }}
                  >
                    {renderCategoryIcon(category.kind)}
                    <span>{category.name}</span>
                  </button>
                );
              })}
            </div>

            <p className="text-center text-xs max-w-[78ch]" style={{ color: 'var(--muted)' }} aria-live="polite">
              <span className="font-medium text-[#34d399]">{activeCategory.badge}</span>
              {' — '}
              <span>{activeCategory.summary}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

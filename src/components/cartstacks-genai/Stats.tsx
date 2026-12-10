import React, { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import { stats } from './data';
import { formatStatValue } from './genaiLogic';
import { Reveal } from './Reveal';

interface StatCounterProps {
  value: number;
  suffix: string;
  label: string;
  decimals?: number;
}

const StatCounter: React.FC<StatCounterProps> = ({ value, suffix, label, decimals = 0 }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { once: true, margin: '-80px' });
  const reduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState<number>(reduced ? value : 0);

  useEffect(() => {
    if (reduced) {
      setDisplayValue(value);
      return;
    }
    if (!inView) return;

    let rafId = 0;
    const durationMs = 1200;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(value * eased);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplayValue(value);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [inView, reduced, value]);

  return (
    <div
      ref={ref}
      className="flex flex-col justify-between rounded-[24px] border p-7 sm:p-8"
      style={{
        backgroundColor: 'var(--bg-elev)',
        borderColor: 'var(--border)',
      }}
    >
      <p
        className="font-semibold tabular-nums"
        style={{
          fontSize: 'clamp(36px, 4.2vw, 56px)',
          letterSpacing: '-0.035em',
          lineHeight: 1.02,
          color: 'var(--text)',
        }}
      >
        {formatStatValue(displayValue, suffix, decimals)}
      </p>
      <p
        className="mt-4 text-[16px] leading-snug"
        style={{ color: 'var(--muted)' }}
      >
        {label}
      </p>
    </div>
  );
};

export const Stats: React.FC = () => {
  return (
    <section
      aria-label="Key product metrics"
      className="border-t py-20 sm:py-28"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {stats.map((item, idx) => (
            <Reveal key={item.label} delay={idx * 0.08} className="h-full">
              <StatCounter
                value={item.value}
                suffix={item.suffix}
                label={item.label}
                decimals={item.decimals}
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};

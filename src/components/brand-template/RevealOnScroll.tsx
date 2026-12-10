import React from 'react';
import { useInView, usePrefersReducedMotion } from './useInView';

interface RevealOnScrollProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  distancePx?: number;
  blurPx?: number;
  as?: 'div' | 'section' | 'article' | 'header';
}

/**
 * Relay signature optical-focus arrival:
 * elements arrive softly out of focus (blur + slight scale & vertical offset)
 * and snap cleanly into sharp focus like a calibrated mechanism.
 */
export const RevealOnScroll: React.FC<RevealOnScrollProps> = ({
  children,
  className = '',
  delayMs = 0,
  distancePx = 24,
  blurPx = 12,
  as: Tag = 'div',
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const { ref, inView } = useInView<HTMLElement>({
    threshold: 0.06,
    rootMargin: '0px 0px -32px 0px',
    once: true,
  });

  const settled = reducedMotion || inView;

  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={className}
      style={{
        opacity: settled ? 1 : 0,
        filter: settled ? 'blur(0px)' : `blur(${blurPx}px)`,
        transform: settled
          ? 'translate3d(0, 0, 0) scale(1)'
          : `translate3d(0, ${distancePx}px, 0) scale(0.98)`,
        transition: reducedMotion
          ? 'none'
          : `opacity 820ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, transform 880ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms, filter 820ms cubic-bezier(0.16, 1, 0.3, 1) ${delayMs}ms`,
        willChange: settled ? 'auto' : 'opacity, transform, filter',
      }}
    >
      {children}
    </Tag>
  );
};

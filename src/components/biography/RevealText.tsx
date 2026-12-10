import React, { useEffect, useState } from 'react';
import { useInView } from './useInView';

export type RevealMode = 'letters' | 'words' | 'lines';

interface RevealTextProps {
  text: string;
  mode?: RevealMode;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'div' | 'span';
  delay?: number;
  stagger?: number;
  active?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const RevealText: React.FC<RevealTextProps> = ({
  text,
  mode = 'words',
  as: Tag = 'div',
  delay = 0,
  stagger,
  active,
  className = '',
  style,
}) => {
  const { ref, inView } = useInView<HTMLDivElement>();
  const [mountedVisible, setMountedVisible] = useState(false);

  const controlled = typeof active === 'boolean';
  const targetVisible = controlled ? active : inView;

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setMountedVisible(true);
      return;
    }
    if (!targetVisible) {
      setMountedVisible(false);
      return;
    }
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        setMountedVisible(true);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, [targetVisible, text]);

  const effectiveStagger =
    stagger ?? (mode === 'letters' ? 28 : mode === 'words' ? 32 : 90);

  if (mode === 'lines') {
    const lines = text.split('\n').filter((l) => l.length > 0);
    return (
      <Tag ref={ref as React.RefObject<never>} className={className} style={style}>
        {lines.map((line, i) => (
          <span key={`${line}-${i}`} className="bio-reveal-mask-block">
            <span
              className={`bio-reveal-inner ${mountedVisible ? 'is-visible' : ''}`}
              style={{
                display: 'block',
                transitionDelay: `${delay + i * effectiveStagger}ms`,
              }}
            >
              {line}
            </span>
          </span>
        ))}
      </Tag>
    );
  }

  if (mode === 'letters') {
    const chars = Array.from(text);
    return (
      <Tag
        ref={ref as React.RefObject<never>}
        className={className}
        style={style}
        aria-label={text}
      >
        {chars.map((char, i) => (
          <span key={`${char}-${i}`} className="bio-reveal-mask" aria-hidden="true">
            <span
              className={`bio-reveal-inner ${mountedVisible ? 'is-visible' : ''}`}
              style={{
                transitionDelay: `${delay + i * effectiveStagger}ms`,
              }}
            >
              {char === ' ' ? '\u00A0' : char}
            </span>
          </span>
        ))}
      </Tag>
    );
  }

  const words = text.split(/\s+/).filter(Boolean);
  return (
    <Tag
      ref={ref as React.RefObject<never>}
      className={className}
      style={style}
      aria-label={text}
    >
      {words.map((word, i) => (
        <React.Fragment key={`${word}-${i}`}>
          <span className="bio-reveal-mask" aria-hidden="true">
            <span
              className={`bio-reveal-inner ${mountedVisible ? 'is-visible' : ''}`}
              style={{
                transitionDelay: `${delay + i * effectiveStagger}ms`,
              }}
            >
              {word}
            </span>
          </span>
          {i < words.length - 1 ? ' ' : ''}
        </React.Fragment>
      ))}
    </Tag>
  );
};

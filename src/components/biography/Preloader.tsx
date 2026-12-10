import React, { useEffect, useState } from 'react';

interface PreloaderProps {
  founderName: string;
  onLockScroll: () => void;
  onComplete: () => void;
}

export const Preloader: React.FC<PreloaderProps> = ({
  founderName,
  onLockScroll,
  onComplete,
}) => {
  const [progress, setProgress] = useState(0);
  const [wiping, setWiping] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        new URLSearchParams(window.location.search).get('autostart') === '1');

    if (prefersReduced) {
      setProgress(100);
      setDone(true);
      onComplete();
      return;
    }

    onLockScroll();

    const duration = 950;
    const start = performance.now();
    let rafId = 0;
    let wipeTimer = 0;
    let doneTimer = 0;

    const step = (now: number) => {
      const t = Math.max(0, Math.min(1, (now - start) / duration));
      // Fast start, crisp finish curve
      const eased = 1 - Math.pow(1 - t, 3);
      const nextVal = Math.round(eased * 100);
      setProgress(nextVal);

      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        wipeTimer = window.setTimeout(() => {
          setWiping(true);
          onComplete();
          doneTimer = window.setTimeout(() => {
            setDone(true);
          }, 920);
        }, 120);
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(wipeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onLockScroll, onComplete]);

  if (done) return null;

  return (
    <div
      className={`bio-preloader ${wiping ? 'is-wiping' : ''}`}
      aria-hidden={wiping}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 'var(--t-xs)',
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
          color: 'var(--muted)',
        }}
      >
        <span>{founderName}</span>
        <span>FULL BIOGRAPHY</span>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 'calc(2 * var(--u))',
        }}
      >
        <div
          style={{
            flex: 1,
            height: '2px',
            backgroundColor: 'var(--border)',
            overflow: 'hidden',
            marginBottom: 'calc(1.25 * var(--u))',
          }}
        >
          <div
            style={{
              width: `${progress}%`,
              height: '100%',
              backgroundColor: 'var(--accent)',
              transition: 'width 40ms linear',
            }}
          />
        </div>
        <div
          className="bio-display"
          style={{
            fontSize: 'calc(7.5 * var(--u))',
            lineHeight: 0.85,
            color: 'var(--foreground)',
            fontVariantNumeric: 'tabular-nums',
            minWidth: 'calc(11 * var(--u))',
            textAlign: 'right',
          }}
        >
          {String(progress).padStart(2, '0')}
          <span style={{ color: 'var(--accent)' }}>%</span>
        </div>
      </div>
    </div>
  );
};

import { useEffect, useRef, useState } from 'react';

export interface UseInViewOptions {
  threshold?: number;
  rootMargin?: string;
  once?: boolean;
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

export function useIsTouchOrCompact(): boolean {
  const [compact, setCompact] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return (
      window.matchMedia('(max-width: 767px)').matches ||
      window.matchMedia('(pointer: coarse)').matches
    );
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const widthMq = window.matchMedia('(max-width: 767px)');
    const pointerMq = window.matchMedia('(pointer: coarse)');
    const update = () => setCompact(widthMq.matches || pointerMq.matches);
    update();
    widthMq.addEventListener('change', update);
    pointerMq.addEventListener('change', update);
    return () => {
      widthMq.removeEventListener('change', update);
      pointerMq.removeEventListener('change', update);
    };
  }, []);

  return compact;
}

export function useInView<T extends HTMLElement = HTMLDivElement>(
  options: UseInViewOptions = {}
): { ref: (node: T | null) => void; inView: boolean } {
  const { threshold = 0.14, rootMargin = '0px 0px -6% 0px', once = true } = options;
  const reducedMotion = usePrefersReducedMotion();
  const [node, setNode] = useState<T | null>(null);
  const [inView, setInView] = useState<boolean>(reducedMotion);

  const ref = useRef<(el: T | null) => void>((el: T | null) => {
    setNode((prev) => (prev === el ? prev : el));
  }).current;

  useEffect(() => {
    if (reducedMotion) {
      setInView(true);
      return;
    }
    if (!node) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        if (entry.isIntersecting) {
          setInView(true);
          if (once) observer.unobserve(node);
        } else if (!once) {
          setInView(false);
        }
      },
      { threshold, rootMargin }
    );

    observer.observe(node);

    // Fallback check after first paint so elements already inside the viewport on initial load
    // or SPA route transitions reliably animate into sharp focus without waiting for a scroll event.
    const rafId = window.requestAnimationFrame(() => {
      const rect = node.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight || 900;
      if (rect.height > 0 && rect.top < vh && rect.bottom > 0) {
        setInView(true);
        if (once) observer.unobserve(node);
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [node, threshold, rootMargin, once, reducedMotion]);

  return { ref, inView };
}

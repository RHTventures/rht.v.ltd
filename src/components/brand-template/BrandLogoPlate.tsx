import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { BrandEntity } from '../../types/cms';
import { BrandLogoMark } from './BrandLogoMark';
import { RelayHeading } from './RelayHeading';
import { useIsTouchOrCompact, usePrefersReducedMotion } from './useInView';

gsap.registerPlugin(ScrollTrigger);

interface BrandLogoPlateProps {
  brand: BrandEntity;
}

/**
 * Relay's signature mid-page kinetic accent plate:
 * Starts folded tightly around the centered squircle brand logo emblem,
 * opens dramatically outward into a full-width vibrant solid-accent manifesto plate
 * as you scroll through mid-page, and folds back into the logo emblem as you exit.
 */
export const BrandLogoPlate: React.FC<BrandLogoPlateProps> = ({ brand }) => {
  const reducedMotion = usePrefersReducedMotion();
  const isTouchOrCompact = useIsTouchOrCompact();
  const disableScrollFold = reducedMotion || isTouchOrCompact;

  const sectionRef = useRef<HTMLElement | null>(null);
  const plateRef = useRef<HTMLDivElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);
  const emblemRef = useRef<HTMLDivElement | null>(null);

  const statement = brand.mission || brand.vision || brand.tagline || brand.description;

  useEffect(() => {
    if (disableScrollFold) return;
    const section = sectionRef.current;
    const plate = plateRef.current;
    const copy = copyRef.current;
    const emblem = emblemRef.current;
    if (!section || !plate || !copy || !emblem) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 90%',
          end: 'bottom 12%',
          scrub: 0.65,
        },
      });

      // Folded squircle logo -> opens outward into full solid-accent plate -> holds crisp -> folds back into squircle logo
      tl.fromTo(
        plate,
        {
          scaleX: 0.14,
          scaleY: 0.34,
          borderRadius: '44px',
        },
        {
          scaleX: 1,
          scaleY: 1,
          borderRadius: '28px',
          duration: 0.34,
          ease: 'expo.out',
        }
      )
        .fromTo(
          copy,
          { opacity: 0, filter: 'blur(8px)', y: 12 },
          { opacity: 1, filter: 'blur(0px)', y: 0, duration: 0.24, ease: 'expo.out' },
          '-=0.18'
        )
        .fromTo(
          emblem,
          { scale: 1.45 },
          { scale: 1, duration: 0.34, ease: 'expo.out' },
          0
        )
        // Hold fully unfolded across the middle of the viewport
        .to(plate, { scaleX: 1, scaleY: 1, duration: 0.32 })
        // Fold back smoothly into the logo as it leaves
        .to(copy, { opacity: 0, filter: 'blur(8px)', y: -8, duration: 0.18, ease: 'power2.in' })
        .to(
          plate,
          {
            scaleX: 0.14,
            scaleY: 0.34,
            borderRadius: '44px',
            duration: 0.3,
            ease: 'expo.in',
          },
          '-=0.08'
        )
        .to(emblem, { scale: 1.4, duration: 0.3, ease: 'expo.in' }, '<');
    }, section);

    return () => {
      ctx.revert();
    };
  }, [disableScrollFold, brand.slug]);

  if (!statement) return null;

  return (
    <section
      ref={sectionRef}
      aria-label={`${brand.name} core thesis`}
      className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-16 lg:py-28"
    >
      <div className="relative flex items-center justify-center min-h-[300px] sm:min-h-[340px]">
        {/* Expanding solid-accent manifesto plate */}
        <div
          ref={plateRef}
          className="relative w-full overflow-hidden px-6 sm:px-12 lg:px-20 py-14 sm:py-16 lg:py-20 text-center flex flex-col items-center justify-center gap-6"
          style={{
            backgroundColor: 'var(--relay-accent)',
            color: 'var(--relay-on-accent)',
            borderRadius: '28px',
            boxShadow: '0 28px 90px var(--relay-stream-glow)',
            transformOrigin: 'center center',
            willChange: disableScrollFold ? 'auto' : 'transform, border-radius',
          }}
        >
          <div ref={copyRef} className="max-w-3xl mx-auto space-y-4">
            <p
              className="text-[11px] font-mono-tabular uppercase tracking-[0.2em]"
              style={{ color: 'var(--relay-on-accent)', opacity: 0.72 }}
            >
              {brand.logoText || brand.name} · Core Mandate
            </p>
            <RelayHeading
              as="h2"
              text={statement}
              className="text-2xl sm:text-3xl lg:text-4xl font-medium leading-[1.2] tracking-[-0.025em]"
              style={{ color: 'var(--relay-on-accent)' }}
            />
          </div>

          {/* Centered inverted squircle logo anchor inside the unfolding plate */}
          <div ref={emblemRef} className="pt-1">
            <BrandLogoMark brand={brand} size="lg" inverted />
          </div>
        </div>
      </div>
    </section>
  );
};

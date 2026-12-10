import React from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { hero } from './data';

export const Hero: React.FC = () => {
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  const cueOpacity = useTransform(scrollY, [0, 220], [1, 0]);

  return (
    <section
      id="top"
      className="relative overflow-hidden pt-20 pb-16 sm:pt-28 sm:pb-24 md:pt-32 md:pb-28"
    >
      {/* Atmospheric emerald radial glow + subtle grid texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 62% at 50% 6%, rgba(16, 118, 84, 0.42) 0%, rgba(12, 62, 46, 0.24) 44%, rgba(4, 8, 7, 0) 76%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
          maskImage: 'radial-gradient(ellipse 75% 65% at 50% 25%, #000 35%, transparent 80%)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 65% at 50% 25%, #000 35%, transparent 80%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1200px] px-5 sm:px-8 text-center">
        <motion.h1
          initial={reduced ? false : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto max-w-[16ch] font-semibold"
          style={{
            fontSize: 'clamp(40px, 7vw, 96px)',
            letterSpacing: '-0.035em',
            lineHeight: 1.02,
            textWrap: 'balance',
            color: 'var(--text)',
          }}
        >
          {hero.h1}
        </motion.h1>

        <motion.p
          initial={reduced ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-7 max-w-[54ch] text-[17px] sm:text-[19px] leading-relaxed"
          style={{ color: 'var(--muted)' }}
        >
          {hero.sub}
        </motion.p>

        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <a
            href={hero.primary.href}
            className="genai-btn-primary inline-flex items-center justify-center gap-2 whitespace-nowrap px-7 py-3.5 text-[15px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399] focus-visible:ring-offset-2 focus-visible:ring-offset-[#040807]"
          >
            <span>{hero.primary.label}</span>
          </a>

          <a
            href={hero.secondary.href}
            className="genai-btn-secondary inline-flex items-center justify-center gap-2 whitespace-nowrap px-6 py-3.5 text-[15px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
          >
            <span>{hero.secondary.label}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </motion.div>

        {/* Scroll-to-open cue that fades over initial scroll */}
        <motion.div
          style={reduced ? undefined : { opacity: cueOpacity }}
          className="mt-14 sm:mt-16 flex flex-col items-center gap-2"
        >
          <a
            href="#product"
            className="inline-flex flex-col items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium tracking-[0.04em] transition-colors hover:text-[#f2f7f5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
            style={{ color: 'var(--muted)' }}
          >
            <span>{hero.cue}</span>
            <ChevronDown
              className={`h-4 w-4 text-[#34d399] ${reduced ? '' : 'genai-cue-chevron'}`}
              aria-hidden="true"
            />
          </a>
        </motion.div>
      </div>
    </section>
  );
};

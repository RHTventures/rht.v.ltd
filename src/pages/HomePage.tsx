import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useEcosystem } from '../context/EcosystemContext';
import { NeuralFlash } from '../components/ui/neural-flash';
import { SeoHead } from '../components/shared/SeoHead';

const DISPLAY_SERIF_FONT: React.CSSProperties = {
  fontFamily: "'Cormorant Garamond', Georgia, serif",
};

/**
 * Root landing view (/) showcasing solely the full-viewport 3D RHT Ventures
 * Hero front section. Corporate About content is served at /home.
 */
export const HomePage: React.FC = () => {
  const { founderProfile, corporateProfile, pages, siteSettings } = useEcosystem();
  const heroTextRef = useRef<HTMLDivElement | null>(null);

  const homePage = pages.find((p) => p.routePath === '/' || p.slug === 'home');
  const heroSection = homePage?.sections.find((s) => s.type === 'hero' && s.isVisible);
  const rawHeroHref = heroSection?.ctaHref || '/home';
  const heroCtaHref =
    rawHeroHref === '/ventures' || rawHeroHref === '/about' ? '/home' : rawHeroHref;

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !siteSettings.theme.animationsEnabled || !heroTextRef.current) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 18,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
      });
    }, heroTextRef);
    return () => ctx.revert();
  }, [siteSettings.theme.animationsEnabled]);

  return (
    <div>
      <SeoHead
        seo={homePage?.seo || siteSettings.seoDefaults}
        fallbackTitle="RHT Ventures Ltd. — Beyond Today, Into Tomorrow"
        fallbackDescription="Parent holding company and multi-brand entrepreneurial ecosystem of RHT Ventures Ltd."
        jsonLd={{
          '@type': 'Organization',
          name: corporateProfile.name,
          founder: { '@type': 'Person', name: founderProfile.name },
          description: corporateProfile.summary,
        }}
      />

      {/* Full-Viewport 3D RHT Ventures Hero Front Section */}
      <section className="relative min-h-[calc(100svh-65px)] flex items-center overflow-hidden bg-[#070B14]">
        <div className="absolute inset-0 z-0">
          <NeuralFlash
            speed={0.55}
            intensity={1.08}
            backgroundColor="#070B14"
            opacity={1}
            cursorInteraction={true}
            cursorStrength={0.65}
            centerOffsetX={0}
            showRhtLogo3D={true}
            atmosphere="lumea"
          />
        </div>

        {/* Subtle radial edge vignette framing the centered 3D emblem and twin optical orbit rings */}
        <div
          className="absolute inset-0 z-10 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_42%,rgba(5,9,19,0.58)_100%)]"
          aria-hidden="true"
        />

        {/* Diagonal Executive Framing: top-left corporate tagline & bottom-right action buttons */}
        <div
          ref={heroTextRef}
          className="relative z-20 max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 w-full min-h-[calc(100svh-65px)] flex flex-col justify-between pt-8 pb-10 sm:pt-10 sm:pb-12 lg:pt-12 lg:pb-14 pointer-events-none"
        >
          {/* Top-Left: Minimal aesthetic corporate tagline */}
          <div className="self-start max-w-[440px] pointer-events-auto">
            <div className="hero-reveal flex items-center gap-3 mb-3">
              <span className="h-px w-7 bg-[#D9B67E]/85" aria-hidden="true" />
              <span className="text-[12px] font-medium tracking-[0.12em] text-[#B7C6DE]/90">
                RHT Ventures Ltd.
              </span>
            </div>
            <h1
              className="hero-reveal font-normal text-[36px] sm:text-[42px] lg:text-[46px] xl:text-[50px] leading-[1.06] tracking-[-0.015em] text-[#F4F2EC] drop-shadow-[0_4px_24px_rgba(0,0,0,0.75)]"
              style={DISPLAY_SERIF_FONT}
            >
              <span className="block whitespace-nowrap">Beyond Today,</span>
              <span className="block whitespace-nowrap italic text-[#EAD6B3]">Into Tomorrow</span>
            </h1>
          </div>

          {/* Mobile spacer giving the centered 3D RHT emblem generous room */}
          <div className="h-[34vh] md:hidden" aria-hidden="true" />

          {/* Bottom-Right: Dedicated executive button component only */}
          <div className="hero-reveal self-end mt-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 w-full sm:w-auto pointer-events-auto">
            <Link
              to={heroCtaHref}
              className="group inline-flex items-center justify-center gap-3 px-7 py-4 min-h-[54px] rounded-xl bg-[#D9B67E] hover:bg-[#E7C998] text-[#070B14] text-[15px] font-semibold tracking-[0.01em] shadow-[0_12px_32px_rgba(0,0,0,0.48)] transition-all duration-200 whitespace-nowrap shrink-0"
            >
              <span>{heroSection?.ctaLabel || 'Explore Ventures'}</span>
              <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>

            <Link
              to="/Md.Rahat.Iqbal"
              className="group inline-flex items-center justify-center gap-2.5 px-7 py-4 min-h-[54px] rounded-xl bg-[#0E1728]/95 hover:bg-[#172540] text-[#F4F2EC] border border-[#8AB4F8]/40 hover:border-[#D9B67E]/75 text-[15px] font-medium tracking-[0.01em] shadow-[0_12px_32px_rgba(0,0,0,0.42)] transition-all duration-200 whitespace-nowrap shrink-0"
            >
              <span>Meet the Founder</span>
              <ArrowUpRight className="w-4 h-4 text-[#D9B67E] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
        </div>

        {/* Bottom-center minimal horizon crosshair */}
        <div
          className="absolute bottom-6 inset-x-0 z-20 flex justify-center pointer-events-none select-none"
          aria-hidden="true"
        >
          <span className="text-[#9EC6FF]/65 text-sm leading-none font-light">+</span>
        </div>
      </section>
    </div>
  );
};

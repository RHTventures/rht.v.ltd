import React, { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { useEcosystem } from '../context/EcosystemContext';
import { Preloader } from '../components/biography/Preloader';
import { BioNav } from '../components/biography/BioNav';
import { BioHero } from '../components/biography/BioHero';
import { BioMarquee } from '../components/biography/BioMarquee';
import { BioCvContent } from '../components/biography/BioCvContent';
import { BioContactFooter } from '../components/biography/BioContactFooter';
import { LightStream } from '../components/brand-template/LightStream';

import { resolveCvDownloadUrl, CV_PDF_DEFAULT_FILENAME } from '../components/biography/cvPortfolioData';

export const FullBiographyPage: React.FC = () => {
  const {
    founderProfile,
    corporateProfile,
    brands,
  } = useEcosystem();

  const resolvedCvUrl = resolveCvDownloadUrl(founderProfile.cvUrl);
  const resolvedCvFilename = (founderProfile.cvFilename || '').trim() || CV_PDF_DEFAULT_FILENAME;

  const pageRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [heroReady, setHeroReady] = useState(false);

  // Set page title to founder's name without touching document.documentElement.style
  useEffect(() => {
    const previousTitle = document.title;
    document.title = `${founderProfile.name} — Full Biography`;

    return () => {
      document.title = previousTitle;
    };
  }, [founderProfile.name]);

  // Initialize and destroy Lenis smooth scroll strictly for this page
  useEffect(() => {
    window.scrollTo(0, 0);
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const handleLockScroll = useCallback(() => {
    lenisRef.current?.stop();
  }, []);

  const handlePreloaderComplete = useCallback(() => {
    lenisRef.current?.start();
    setHeroReady(true);
  }, []);

  const handleScrollTo = useCallback((targetId: string) => {
    const el = document.getElementById(targetId);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, {
        offset: targetId === 'hero' ? 0 : -88,
        duration: 1.2,
      });
    } else {
      el.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  }, []);

  return (
    <div ref={pageRef} className="bio-root" style={{ position: 'relative' }}>
      <Preloader
        founderName={founderProfile.name}
        onLockScroll={handleLockScroll}
        onComplete={handlePreloaderComplete}
      />

      {/* Volumetric flowing LightStream tuned to Arctic Harbor glacier mist */}
      <LightStream
        containerRef={pageRef}
        accentHex="#A9BDC9"
        isLight={false}
      />

      <BioNav
        founderName={founderProfile.name}
        location={founderProfile.location}
        portraitUrl={founderProfile.portraitUrl}
        cvUrl={resolvedCvUrl}
        cvFilename={resolvedCvFilename}
        brands={brands}
        socialLinks={founderProfile.socialLinks}
        onScrollTo={handleScrollTo}
      />

      <main style={{ position: 'relative', zIndex: 10 }}>
        <BioHero
          founder={founderProfile}
          corporateName={corporateProfile.name}
          ready={heroReady}
          onScrollToStory={() => handleScrollTo('story')}
        />

        <BioMarquee coreValues={founderProfile.coreValues} />

        <BioCvContent
          brands={brands}
          cvUrl={resolvedCvUrl}
          cvFilename={resolvedCvFilename}
          corporateName={corporateProfile.name}
        />
      </main>

      <BioContactFooter
        founder={founderProfile}
        corporateName={corporateProfile.name}
        onScrollToTop={() => handleScrollTo('hero')}
      />
    </div>
  );
};

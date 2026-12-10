import React, { useEffect } from 'react';
import { Header } from '../components/cartstacks-genai/Header';
import { Hero } from '../components/cartstacks-genai/Hero';
import { ProductReveal } from '../components/cartstacks-genai/ProductReveal';
import { LogoMarquee } from '../components/cartstacks-genai/LogoMarquee';
import { Features } from '../components/cartstacks-genai/Features';
import { HowItWorks } from '../components/cartstacks-genai/HowItWorks';
import { Integrations } from '../components/cartstacks-genai/Integrations';
import { Privacy } from '../components/cartstacks-genai/Privacy';
import { Testimonials } from '../components/cartstacks-genai/Testimonials';
import { Stats } from '../components/cartstacks-genai/Stats';
import { Pricing } from '../components/cartstacks-genai/Pricing';
import { Faq } from '../components/cartstacks-genai/Faq';
import { ClosingCta } from '../components/cartstacks-genai/ClosingCta';
import { Footer } from '../components/cartstacks-genai/Footer';

export const CartstacksGenAiPage: React.FC = () => {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });

    const prevTitle = document.title;
    document.title = 'CartStacks — Custom SaaS, Web & Software Engineering Agency';

    const existingThemeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const prevThemeContent = existingThemeMeta?.getAttribute('content') ?? null;
    let createdMeta: HTMLMetaElement | null = null;

    if (existingThemeMeta) {
      existingThemeMeta.setAttribute('content', '#040807');
    } else {
      createdMeta = document.createElement('meta');
      createdMeta.name = 'theme-color';
      createdMeta.content = '#040807';
      document.head.appendChild(createdMeta);
    }

    const htmlEl = document.documentElement;
    const prevScrollBehavior = htmlEl.style.scrollBehavior;
    htmlEl.style.scrollBehavior = 'smooth';

    return () => {
      document.title = prevTitle;
      htmlEl.style.scrollBehavior = prevScrollBehavior;
      if (createdMeta && createdMeta.parentNode) {
        createdMeta.parentNode.removeChild(createdMeta);
      } else if (existingThemeMeta) {
        if (prevThemeContent === null) {
          existingThemeMeta.removeAttribute('content');
        } else {
          existingThemeMeta.setAttribute('content', prevThemeContent);
        }
      }
    };
  }, []);

  return (
    <div className="genai-page min-h-screen overflow-x-clip">
      <a href="#main-content" className="genai-skip-link">
        Skip to main content
      </a>

      <Header />

      <main id="main-content">
        <Hero />
        <ProductReveal />
        <LogoMarquee />
        <Features />
        <HowItWorks />
        <Integrations />
        <Privacy />
        <Testimonials />
        <Stats />
        <Pricing />
        <Faq />
        <ClosingCta />
      </main>

      <Footer />
    </div>
  );
};

import { useEffect } from 'react';
import type { SeoConfig } from '../../types/cms';
import { resolveBundledOrDirectUrl } from '../../lib/permanentMedia';
import { extractPermanentMediaId } from '../../utils/mediaRegistry';

interface SeoHeadProps {
  seo?: Partial<SeoConfig>;
  fallbackTitle: string;
  fallbackDescription: string;
  jsonLd?: Record<string, unknown>;
}

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function SeoHead({ seo, fallbackTitle, fallbackDescription, jsonLd }: SeoHeadProps) {
  useEffect(() => {
    const title = seo?.title?.trim() || fallbackTitle;
    const description = seo?.description?.trim() || fallbackDescription;
    const canonical =
      seo?.canonicalUrl?.trim() || `${window.location.origin}${window.location.pathname}`;

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', canonical);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'robots', seo?.noindex ? 'noindex, nofollow' : 'index, follow');

    if (seo?.ogImage) {
      const permanentId = extractPermanentMediaId(seo.ogImage);
      const ogUrl = permanentId
        ? `${window.location.origin}/api/media/${permanentId}`
        : resolveBundledOrDirectUrl(seo.ogImage);
      if (ogUrl) {
        setMeta('property', 'og:image', ogUrl);
      }
    }

    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', canonical);

    if (jsonLd) {
      let script = document.getElementById('rht-jsonld') as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = 'rht-jsonld';
        script.type = 'application/ld+json';
        document.head.appendChild(script);
      }
      script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        ...jsonLd,
      });
    }
  }, [seo, fallbackTitle, fallbackDescription, jsonLd]);

  return null;
}

import React, { useEffect } from 'react';
import { Maximize2, X } from 'lucide-react';
import type { GalleryItem } from '../../types/cms';
import { SafeImage } from '../shared/SafeImage';
import { RelayHeading } from './RelayHeading';
import { RevealOnScroll } from './RevealOnScroll';

interface BrandGalleryProps {
  gallery: GalleryItem[];
  lightboxImage: { url: string; caption: string; alt: string } | null;
  onSelectImage: (item: { url: string; caption: string; alt: string } | null) => void;
}

export const BrandGallery: React.FC<BrandGalleryProps> = ({
  gallery,
  lightboxImage,
  onSelectImage,
}) => {
  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSelectImage(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImage, onSelectImage]);

  if (!gallery || gallery.length === 0) return null;

  return (
    <>
      <section
        id="gallery"
        className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-10 py-20 lg:py-24 border-t"
        style={{ borderColor: 'var(--relay-border)' }}
      >
        <RevealOnScroll className="space-y-3 mb-12">
          <p
            className="text-xs font-mono-tabular tracking-wide"
            style={{ color: 'var(--relay-accent-text)' }}
          >
            Visual Archive · {gallery.length} {gallery.length === 1 ? 'study' : 'studies'}
          </p>
          <RelayHeading
            as="h2"
            text="Media & Environments"
            className="text-3xl sm:text-4xl font-medium tracking-[-0.03em]"
          />
        </RevealOnScroll>

        <div
          className={`grid grid-cols-1 gap-6 ${
            gallery.length === 1
              ? 'md:grid-cols-1 max-w-4xl'
              : gallery.length === 2
                ? 'md:grid-cols-2'
                : 'md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {gallery.map((item, idx) => (
            <RevealOnScroll key={item.id} delayMs={idx * 70}>
              <button
                type="button"
                onClick={() => onSelectImage(item)}
                aria-label={`Inspect ${item.caption || item.alt || 'gallery media'}`}
                className="group w-full text-left border overflow-hidden transition-transform duration-300 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4"
                style={{
                  backgroundColor: 'var(--relay-glass)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                  borderColor: 'var(--relay-border)',
                  borderRadius: 'var(--relay-radius)',
                  outlineColor: 'var(--relay-accent)',
                }}
              >
                <div className="relative overflow-hidden aspect-[16/10]">
                  <SafeImage
                    src={item.url}
                    alt={item.alt || item.caption || 'Brand gallery visual'}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                  <div
                    className="absolute top-3 right-3 p-2 rounded-lg bg-black/65 text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
                    aria-hidden="true"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </div>
                </div>
                {item.caption && (
                  <p
                    className="px-5 py-4 text-xs sm:text-sm"
                    style={{ color: 'var(--relay-muted)' }}
                  >
                    {item.caption}
                  </p>
                )}
              </button>
            </RevealOnScroll>
          ))}
        </div>
      </section>

      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Gallery preview"
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-5 sm:p-8"
          onClick={() => onSelectImage(null)}
        >
          <div
            className="max-w-5xl w-full border overflow-hidden"
            style={{
              backgroundColor: 'var(--relay-surface)',
              borderColor: 'var(--relay-border-strong)',
              borderRadius: 'var(--relay-radius-lg)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between gap-4 px-5 py-3.5 border-b"
              style={{ borderColor: 'var(--relay-border)' }}
            >
              <span className="text-sm truncate" style={{ color: 'var(--relay-text)' }}>
                {lightboxImage.caption || lightboxImage.alt}
              </span>
              <button
                type="button"
                onClick={() => onSelectImage(null)}
                className="inline-flex items-center justify-center w-9 h-9 rounded-lg transition-opacity hover:opacity-100 opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  color: 'var(--relay-text)',
                  outlineColor: 'var(--relay-accent)',
                }}
                aria-label="Close preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <SafeImage
              src={lightboxImage.url}
              alt={lightboxImage.alt || lightboxImage.caption}
              className="w-full max-h-[78vh] object-contain bg-black"
            />
          </div>
        </div>
      )}
    </>
  );
};

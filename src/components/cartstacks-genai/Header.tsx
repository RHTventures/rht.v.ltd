import React from 'react';
import { BRAND_LOGO_URL, nav } from './data';

export const Header: React.FC = () => {
  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-xl transition-colors"
      style={{
        backgroundColor: 'rgba(4, 8, 7, 0.78)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-8">
        <a
          href="#top"
          aria-label="CartStacks home"
          className="inline-flex items-center whitespace-nowrap shrink-0 rounded-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
        >
          <span className="relative block h-9 sm:h-10 w-[148px] sm:w-[168px] overflow-hidden">
            <img
              src={BRAND_LOGO_URL}
              alt={nav.brand}
              className="h-full w-full object-cover object-center scale-[1.52] mix-blend-screen select-none"
            />
          </span>
        </a>

        <a
          href={nav.cta.href}
          className="genai-btn-primary inline-flex items-center justify-center whitespace-nowrap shrink-0 px-4 sm:px-5 py-2.5 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399] focus-visible:ring-offset-2 focus-visible:ring-offset-[#040807]"
        >
          {nav.cta.label}
        </a>
      </div>
    </header>
  );
};

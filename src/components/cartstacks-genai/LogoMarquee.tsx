import React, { useState } from 'react';
import { logos } from './data';

const LogoItem: React.FC<{ name: string; src: string }> = ({ name, src }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        className="inline-flex items-center gap-2 text-lg font-semibold tracking-[-0.02em]"
        style={{ color: 'var(--muted)' }}
      >
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 rounded-sm border"
          style={{ borderColor: 'rgba(157, 176, 170, 0.5)' }}
        />
        {name}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-7 w-auto max-w-[130px] object-contain invert opacity-55 transition-opacity duration-200 hover:opacity-90"
    />
  );
};

export const LogoMarquee: React.FC = () => {
  return (
    <section
      id="customers"
      aria-label="Customer logos"
      className="relative border-y py-14 sm:py-16 overflow-hidden"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div
          className="genai-marquee-mask relative overflow-hidden"
          style={{
            maskImage:
              'linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)',
            WebkitMaskImage:
              'linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)',
          }}
        >
          <ul className="genai-marquee-track flex w-max items-center gap-14 sm:gap-20">
            {logos.map((logo) => (
              <li key={logo.name} className="flex shrink-0 items-center">
                <LogoItem name={logo.name} src={logo.src} />
              </li>
            ))}
            {logos.map((logo) => (
              <li
                key={`${logo.name}-dup`}
                aria-hidden="true"
                className="flex shrink-0 items-center"
              >
                <LogoItem name={logo.name} src={logo.src} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

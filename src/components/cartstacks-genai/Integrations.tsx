import React, { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { integrations } from './data';
import { Reveal } from './Reveal';

const IntegrationTile: React.FC<{ id: string; name: string; src: string }> = ({
  name,
  src,
}) => {
  const [failed, setFailed] = useState(false);
  const monogram = name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div
      className="flex flex-col items-center justify-center gap-3.5 rounded-[20px] border p-6 text-center transition-all duration-200 hover:-translate-y-0.5 hover:border-white/15"
      style={{
        backgroundColor: 'var(--bg-elev)',
        borderColor: 'var(--border)',
      }}
    >
      <div
        className="flex h-11 w-11 items-center justify-center rounded-xl border"
        style={{
          backgroundColor: 'var(--bg-elev-2)',
          borderColor: 'var(--border)',
        }}
      >
        {failed ? (
          <span className="text-xs font-semibold tracking-wider text-[#34d399]">
            {monogram}
          </span>
        ) : (
          <img
            src={src}
            alt={name}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-6 w-6 object-contain"
          />
        )}
      </div>
      <span className="text-sm font-medium" style={{ color: 'var(--text)' }}>
        {name}
      </span>
    </div>
  );
};

export const Integrations: React.FC = () => {
  return (
    <section
      id="integrations"
      aria-label="Integrations"
      className="border-t py-24 sm:py-32 md:py-36"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {integrations.items.map((item, idx) => (
            <Reveal key={item.id} delay={(idx % 6) * 0.05}>
              <IntegrationTile id={item.id} name={item.name} src={item.src} />
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.12} className="mt-10 flex justify-center">
          <a
            href={integrations.link.href}
            className="genai-btn-secondary inline-flex items-center gap-2 px-6 py-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
          >
            <span>{integrations.link.label}</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </Reveal>
      </div>
    </section>
  );
};

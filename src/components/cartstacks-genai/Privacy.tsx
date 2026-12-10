import React from 'react';
import { HardDrive, Lock, ShieldOff, SlidersHorizontal } from 'lucide-react';
import { privacy } from './data';
import { Reveal } from './Reveal';

const PRIVACY_ICONS = [HardDrive, ShieldOff, Lock, SlidersHorizontal];

export const Privacy: React.FC = () => {
  return (
    <section
      id="privacy"
      className="border-t py-24 sm:py-32 md:py-36"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <Reveal>
          <h2
            className="max-w-[16ch] font-semibold"
            style={{
              fontSize: 'clamp(32px, 4.5vw, 64px)',
              letterSpacing: '-0.035em',
              lineHeight: 1.02,
              textWrap: 'balance',
              color: 'var(--text)',
            }}
          >
            {privacy.h2}
          </h2>
        </Reveal>

        <div className="mt-12 sm:mt-16 grid grid-cols-1 md:grid-cols-2 gap-6">
          {privacy.items.map((item, idx) => {
            const Icon = PRIVACY_ICONS[idx % PRIVACY_ICONS.length];
            return (
              <Reveal key={item.title} delay={idx * 0.08} className="h-full">
                <article
                  className="flex h-full flex-col gap-5 rounded-[24px] border p-7 sm:p-9 transition-colors duration-200 hover:border-white/15"
                  style={{
                    backgroundColor: 'var(--bg-elev)',
                    borderColor: 'var(--border)',
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="flex h-11 w-11 items-center justify-center rounded-2xl border"
                    style={{
                      backgroundColor: 'rgba(52, 211, 153, 0.1)',
                      borderColor: 'rgba(52, 211, 153, 0.25)',
                      color: 'var(--accent)',
                    }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>

                  <div>
                    <h3
                      className="text-xl font-semibold tracking-[-0.02em]"
                      style={{ color: 'var(--text)' }}
                    >
                      {item.title}
                    </h3>
                    <p
                      className="mt-2.5 text-[17px] leading-relaxed"
                      style={{ color: 'var(--muted)' }}
                    >
                      {item.text}
                    </p>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};

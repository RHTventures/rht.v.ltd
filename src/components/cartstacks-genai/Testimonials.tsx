import React, { useState } from 'react';
import { testimonials } from './data';
import { getInitials } from './genaiLogic';
import { Reveal } from './Reveal';

const Avatar: React.FC<{ name: string; photo: string }> = ({ name, photo }) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <span
        aria-hidden="true"
        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border text-sm font-semibold"
        style={{
          backgroundColor: 'var(--bg-elev-2)',
          borderColor: 'rgba(52, 211, 153, 0.3)',
          color: '#34d399',
        }}
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={photo}
      alt={name}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="h-12 w-12 shrink-0 rounded-full object-cover border"
      style={{ borderColor: 'var(--border)' }}
    />
  );
};

export const Testimonials: React.FC = () => {
  return (
    <section
      aria-label="Customer testimonials"
      className="border-t py-24 sm:py-32 md:py-36"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {testimonials.map((t, idx) => (
            <Reveal key={t.name} delay={idx * 0.08} className="h-full">
              <figure
                className="flex h-full flex-col justify-between gap-8 rounded-[24px] border p-7 sm:p-9 transition-colors duration-200 hover:border-white/15"
                style={{
                  backgroundColor: 'var(--bg-elev)',
                  borderColor: 'var(--border)',
                }}
              >
                <blockquote
                  className="text-[18px] sm:text-[19px] leading-relaxed"
                  style={{ color: 'var(--text)' }}
                >
                  “{t.quote}”
                </blockquote>

                <figcaption className="flex items-center gap-4">
                  <Avatar name={t.name} photo={t.photo} />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold" style={{ color: 'var(--text)' }}>
                      {t.name}
                    </p>
                    <p className="text-sm" style={{ color: 'var(--muted)' }}>
                      {t.title}, {t.company}
                    </p>
                  </div>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};

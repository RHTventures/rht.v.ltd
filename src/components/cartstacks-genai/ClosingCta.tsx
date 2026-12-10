import React, { useState } from 'react';
import { Calendar, CheckCircle2, FileCode2 } from 'lucide-react';
import { closing } from './data';
import { Reveal } from './Reveal';

export const ClosingCta: React.FC = () => {
  const [selectedAction, setSelectedAction] = useState<'call' | 'scope' | null>(null);

  return (
    <section
      id="get-started"
      className="relative overflow-hidden border-t py-24 sm:py-32 md:py-40"
      style={{ borderColor: 'var(--border)' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 72% 70% at 50% 100%, rgba(16, 118, 84, 0.36) 0%, rgba(4, 8, 7, 0) 74%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1200px] px-5 sm:px-8 text-center">
        <Reveal>
          <h2
            className="mx-auto max-w-[16ch] font-semibold"
            style={{
              fontSize: 'clamp(32px, 4.5vw, 64px)',
              letterSpacing: '-0.035em',
              lineHeight: 1.02,
              textWrap: 'balance',
              color: 'var(--text)',
            }}
          >
            {closing.h2}
          </h2>
        </Reveal>

        <Reveal delay={0.08}>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setSelectedAction('call')}
              className="genai-btn-primary inline-flex items-center justify-center gap-2.5 whitespace-nowrap px-7 py-3.5 text-[15px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399] focus-visible:ring-offset-2 focus-visible:ring-offset-[#040807]"
            >
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span>{closing.primary}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedAction('scope')}
              className="genai-btn-secondary inline-flex items-center justify-center gap-2.5 whitespace-nowrap px-7 py-3.5 text-[15px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
            >
              <FileCode2 className="h-4 w-4" aria-hidden="true" />
              <span>{closing.secondary}</span>
            </button>
          </div>
        </Reveal>

        <Reveal delay={0.14}>
          <p className="mt-6 text-sm" style={{ color: 'var(--muted)' }}>
            {closing.note}
          </p>
        </Reveal>

        {selectedAction && (
          <div
            role="status"
            aria-live="polite"
            className="mx-auto mt-6 inline-flex flex-wrap items-center justify-center gap-2.5 rounded-full border px-5 py-2.5 text-xs font-medium"
            style={{
              backgroundColor: 'rgba(52, 211, 153, 0.12)',
              borderColor: 'rgba(52, 211, 153, 0.35)',
              color: '#34d399',
            }}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {selectedAction === 'call'
                ? 'CartStacks discovery call slot ready — email rahatiqbal420@gmail.com to lock your 30-min scoping session.'
                : 'CartStacks custom website & SaaS scope checklist ready — send your brief to rahatiqbal420@gmail.com.'}
            </span>
          </div>
        )}
      </div>
    </section>
  );
};

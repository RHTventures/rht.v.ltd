import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check } from 'lucide-react';
import { pricing } from './data';
import {
  type BillingCycle,
  getTierBillingNote,
  getTierPrice,
} from './genaiLogic';
import { Reveal } from './Reveal';

export const Pricing: React.FC = () => {
  const [billing, setBilling] = useState<BillingCycle>('yearly');
  const reduced = useReducedMotion();

  return (
    <section
      id="pricing"
      aria-label="Pricing"
      className="border-t py-24 sm:py-32 md:py-36"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        {/* Billing Toggle: Monthly / Yearly with Save 20% badge, default Yearly */}
        <Reveal className="flex flex-wrap items-center justify-center gap-3">
          <div
            role="group"
            aria-label="Billing cycle"
            className="relative inline-flex items-center rounded-full border p-1"
            style={{
              backgroundColor: 'var(--bg-elev)',
              borderColor: 'var(--border)',
            }}
          >
            {(['monthly', 'yearly'] as BillingCycle[]).map((cycle) => {
              const active = billing === cycle;
              return (
                <button
                  key={cycle}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setBilling(cycle)}
                  className="relative z-10 inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
                  style={{
                    color: active ? 'var(--accent-ink)' : 'var(--muted)',
                  }}
                >
                  {active && (
                    <motion.span
                      layoutId="genai-pricing-pill"
                      transition={
                        reduced
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 420, damping: 32 }
                      }
                      className="absolute inset-0 -z-10 rounded-full"
                      style={{ backgroundColor: 'var(--accent)' }}
                    />
                  )}
                  <span>{cycle === 'monthly' ? 'Monthly' : 'Yearly'}</span>
                </button>
              );
            })}
          </div>

          <span
            className="rounded-full border px-3 py-1 text-xs font-semibold"
            style={{
              backgroundColor: 'rgba(52, 211, 153, 0.12)',
              borderColor: 'rgba(52, 211, 153, 0.3)',
              color: '#34d399',
            }}
          >
            {pricing.yearlyBadge}
          </span>
        </Reveal>

        {/* Three Pricing Cards */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {pricing.tiers.map((tier, idx) => {
            const price = getTierPrice(tier, billing);
            const billingNote = getTierBillingNote(tier, billing);
            const isPopular = Boolean(tier.popular);
            const isExternal = tier.cta.href.startsWith('http');

            return (
              <Reveal key={tier.name} delay={idx * 0.08} className="h-full">
                <article
                  className="relative flex h-full flex-col justify-between rounded-[24px] border p-7 sm:p-9"
                  style={{
                    backgroundColor: isPopular ? 'var(--bg-elev-2)' : 'var(--bg-elev)',
                    borderColor: isPopular
                      ? 'rgba(52, 211, 153, 0.45)'
                      : 'var(--border)',
                    boxShadow: isPopular ? 'var(--shadow-glow)' : 'none',
                  }}
                >
                  <div>
                    <div className="flex items-center justify-between gap-3">
                      <h3
                        className="text-xl font-semibold tracking-[-0.02em]"
                        style={{ color: 'var(--text)' }}
                      >
                        {tier.name}
                      </h3>
                      {isPopular && (
                        <span
                          className="rounded-full px-3 py-1 text-xs font-semibold whitespace-nowrap"
                          style={{
                            backgroundColor: 'rgba(52, 211, 153, 0.16)',
                            color: '#34d399',
                          }}
                        >
                          Most popular
                        </span>
                      )}
                    </div>

                    <div className="mt-7 flex items-baseline gap-1.5">
                      <div className="relative h-14 overflow-hidden flex items-baseline">
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span
                            key={`${tier.name}-${billing}`}
                            initial={reduced ? false : { opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={reduced ? undefined : { opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                            className="text-5xl font-semibold tabular-nums tracking-[-0.035em]"
                            style={{ color: 'var(--text)' }}
                          >
                            ${price.toLocaleString('en-US')}
                          </motion.span>
                        </AnimatePresence>
                      </div>
                      {tier.unit && (
                        <span className="text-sm" style={{ color: 'var(--muted)' }}>
                          {tier.unit}
                        </span>
                      )}
                    </div>

                    <p
                      className="mt-1 min-h-[20px] text-xs"
                      style={{ color: 'var(--muted)' }}
                    >
                      {billingNote}
                    </p>

                    <ul className="mt-8 space-y-3.5 border-t pt-7" style={{ borderColor: 'var(--border)' }}>
                      {tier.features.map((feat) => (
                        <li
                          key={feat}
                          className="flex items-start gap-3 text-[15px] leading-snug"
                          style={{ color: 'var(--text)' }}
                        >
                          <Check
                            className="mt-0.5 h-4 w-4 shrink-0 text-[#34d399]"
                            aria-hidden="true"
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-9">
                    <a
                      href={tier.cta.href}
                      target={isExternal ? '_blank' : undefined}
                      rel={isExternal ? 'noopener noreferrer' : undefined}
                      className={`${
                        isPopular ? 'genai-btn-primary' : 'genai-btn-secondary'
                      } inline-flex w-full items-center justify-center px-5 py-3.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399] focus-visible:ring-offset-2 focus-visible:ring-offset-[#040807]`}
                    >
                      {tier.cta.label}
                    </a>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={0.12}>
          <p
            className="mt-8 text-center text-sm"
            style={{ color: 'var(--muted)' }}
          >
            {pricing.note}
          </p>
        </Reveal>
      </div>
    </section>
  );
};

import React, { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Plus } from 'lucide-react';
import { faq } from './data';
import { Reveal } from './Reveal';

export const Faq: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const reduced = useReducedMotion();

  const toggleItem = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="faq"
      aria-label="Frequently asked questions"
      className="border-t py-24 sm:py-32 md:py-36"
      style={{ borderColor: 'var(--border)' }}
    >
      <div className="mx-auto max-w-[820px] px-5 sm:px-8">
        <div
          className="divide-y divide-white/[0.08] rounded-[24px] border overflow-hidden"
          style={{ backgroundColor: 'var(--bg-elev)', borderColor: 'var(--border)' }}
        >
          {faq.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `genai-faq-panel-${idx}`;
            const buttonId = `genai-faq-btn-${idx}`;

            return (
              <Reveal key={item.q} delay={idx * 0.04}>
                <div style={{ borderColor: 'var(--border)' }}>
                  <h3 className="m-0">
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => toggleItem(idx)}
                      className="flex w-full items-center justify-between gap-5 px-6 sm:px-8 py-6 text-left text-[17px] sm:text-[18px] font-medium transition-colors hover:bg-white/[0.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#34d399]"
                      style={{ color: 'var(--text)' }}
                    >
                      <span>{item.q}</span>
                      <span
                        aria-hidden="true"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-transform duration-200"
                        style={{
                          borderColor: isOpen
                            ? 'rgba(52, 211, 153, 0.45)'
                            : 'var(--border)',
                          color: isOpen ? '#34d399' : 'var(--muted)',
                          transform: isOpen ? 'rotate(45deg)' : 'rotate(0deg)',
                        }}
                      >
                        <Plus className="h-4 w-4" />
                      </span>
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={buttonId}
                        initial={reduced ? false : { height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={reduced ? undefined : { height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden"
                      >
                        <p
                          className="px-6 sm:px-8 pb-6 text-[16px] sm:text-[17px] leading-relaxed"
                          style={{ color: 'var(--muted)' }}
                        >
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
};

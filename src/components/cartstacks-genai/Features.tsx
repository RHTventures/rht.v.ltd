import React, { useState } from 'react';
import { features } from './data';
import { Reveal } from './Reveal';

type EngagementScope = 'MVP Sprint' | 'Growth Scale' | 'Enterprise';

const SCOPE_COPY: Record<EngagementScope, string> = {
  'MVP Sprint':
    '4–6 week fixed-scope build: multi-tenant auth, Stripe billing, core dashboards, and production cloud deploy ready for your first paying users.',
  'Growth Scale':
    'Dedicated full-stack squad shipping modular APIs, role-based workspaces, custom analytics, and high-converting onboarding flows every week.',
  Enterprise:
    'Custom architecture with SAML SSO, audit trails, SOC2-ready infrastructure, legacy system integrations, and dedicated technical SLA coverage.',
};

const WEBSITE_DELIVERABLES = [
  { id: 1, text: 'Bespoke SaaS marketing flagship & interactive 3D motion.', tag: '99 Lighthouse' },
  { id: 2, text: 'Headless CMS publishing with structured technical SEO.', tag: 'Zero lock-in' },
  { id: 3, text: 'Custom e-commerce storefront, checkout & Stripe API sync.', tag: 'Full stack' },
];

const INITIAL_CADENCES = [
  { id: 'releases', name: 'Weekly production releases', schedule: 'Fridays at 14:00', enabled: true },
  { id: 'audits', name: 'Automated QA & uptime monitoring', schedule: 'Continuous CI/CD', enabled: true },
  { id: 'planning', name: 'Roadmap & sprint architecture review', schedule: 'Mondays at 10:00', enabled: false },
];

export const Features: React.FC = () => {
  const [scope, setScope] = useState<EngagementScope>('MVP Sprint');
  const [activeDeliverable, setActiveDeliverable] = useState<number>(1);
  const [cadences, setCadences] = useState(INITIAL_CADENCES);

  const toggleCadence = (id: string) => {
    setCadences((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item))
    );
  };

  return (
    <section className="py-24 sm:py-32 md:py-36">
      <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
        <Reveal>
          <h2
            className="max-w-[18ch] font-semibold"
            style={{
              fontSize: 'clamp(32px, 4.5vw, 64px)',
              letterSpacing: '-0.035em',
              lineHeight: 1.02,
              textWrap: 'balance',
              color: 'var(--text)',
            }}
          >
            {features.h2}
          </h2>
        </Reveal>

        <div className="mt-12 sm:mt-16 grid grid-cols-1 md:grid-cols-2 gap-6">
          {features.items.map((item, idx) => (
            <Reveal key={item.label} delay={idx * 0.08} className="h-full">
              <article
                className="flex h-full flex-col justify-between gap-7 rounded-[24px] border p-7 sm:p-9 transition-colors duration-200 hover:border-white/15"
                style={{
                  backgroundColor: 'var(--bg-elev)',
                  borderColor: 'var(--border)',
                }}
              >
                {/* Interactive agency capability panel */}
                <div
                  className="rounded-2xl border p-5"
                  style={{
                    backgroundColor: 'var(--bg-elev-2)',
                    borderColor: 'var(--border)',
                  }}
                >
                  {item.label === 'SaaS Products' && (
                    <div className="space-y-4">
                      <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                        Select your SaaS engineering stage
                      </p>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
                        {SCOPE_COPY[scope]}
                      </p>
                      <div role="group" aria-label="SaaS engagement scope" className="flex flex-wrap gap-2 pt-1">
                        {(['MVP Sprint', 'Growth Scale', 'Enterprise'] as EngagementScope[]).map((s) => {
                          const active = scope === s;
                          return (
                            <button
                              key={s}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setScope(s)}
                              className="rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
                              style={{
                                backgroundColor: active
                                  ? 'var(--accent)'
                                  : 'transparent',
                                borderColor: active ? 'var(--accent)' : 'var(--border)',
                                color: active ? 'var(--accent-ink)' : 'var(--muted)',
                              }}
                            >
                              {s}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {item.label === 'Websites' && (
                    <ul className="space-y-2.5">
                      {WEBSITE_DELIVERABLES.map((point) => {
                        const active = activeDeliverable === point.id;
                        return (
                          <li key={point.id}>
                            <button
                              type="button"
                              onClick={() => setActiveDeliverable(point.id)}
                              aria-pressed={active}
                              className="flex w-full items-start justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
                              style={{
                                backgroundColor: active
                                  ? 'rgba(52, 211, 153, 0.1)'
                                  : 'rgba(4, 8, 7, 0.45)',
                                borderColor: active
                                  ? 'rgba(52, 211, 153, 0.36)'
                                  : 'var(--border)',
                                color: 'var(--text)',
                              }}
                            >
                              <span className="leading-snug">{point.text}</span>
                              <span
                                className="shrink-0 text-[11px]"
                                style={{ color: active ? '#34d399' : 'var(--muted)' }}
                              >
                                {point.tag}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {item.label === 'Internal Tools' && (
                    <div className="space-y-3.5">
                      <p className="text-xs font-medium" style={{ color: 'var(--muted)' }}>
                        What ships with a custom CartStacks client portal?
                      </p>
                      <p className="text-sm leading-relaxed" style={{ color: 'var(--text)' }}>
                        Role-based customer logins, live project milestones, automated billing, and CRM sync — deployed directly to your cloud with full source code ownership.
                      </p>
                      <div className="flex flex-wrap gap-2 pt-1 text-xs">
                        <span
                          className="rounded-full border px-2.5 py-0.5"
                          style={{
                            borderColor: 'rgba(52, 211, 153, 0.35)',
                            color: '#34d399',
                            backgroundColor: 'rgba(52, 211, 153, 0.1)',
                          }}
                        >
                          1 · System blueprint
                        </span>
                        <span
                          className="rounded-full border px-2.5 py-0.5"
                          style={{
                            borderColor: 'var(--border)',
                            color: 'var(--muted)',
                          }}
                        >
                          2 · Production GitHub repo
                        </span>
                      </div>
                    </div>
                  )}

                  {item.label === 'Retainers' && (
                    <ul className="space-y-2.5">
                      {cadences.map((cadence) => (
                        <li
                          key={cadence.id}
                          className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5"
                          style={{
                            backgroundColor: 'rgba(4, 8, 7, 0.45)',
                            borderColor: 'var(--border)',
                          }}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium" style={{ color: 'var(--text)' }}>
                              {cadence.name}
                            </p>
                            <p className="text-[11px]" style={{ color: 'var(--muted)' }}>
                              {cadence.schedule}
                            </p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={cadence.enabled}
                            aria-label={cadence.name}
                            onClick={() => toggleCadence(cadence.id)}
                            className="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#34d399]"
                            style={{
                              backgroundColor: cadence.enabled
                                ? 'var(--accent)'
                                : 'rgba(255, 255, 255, 0.08)',
                              borderColor: cadence.enabled
                                ? 'var(--accent)'
                                : 'var(--border)',
                            }}
                          >
                            <span
                              className="inline-block h-4 w-4 rounded-full transition-transform"
                              style={{
                                backgroundColor: cadence.enabled ? 'var(--accent-ink)' : '#f2f7f5',
                                transform: cadence.enabled
                                  ? 'translateX(22px)'
                                  : 'translateX(4px)',
                              }}
                            />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Capability label and copy */}
                <div>
                  <h3
                    className="text-xl font-semibold tracking-[-0.02em]"
                    style={{ color: 'var(--text)' }}
                  >
                    {item.label}
                  </h3>
                  <p
                    className="mt-2 text-[17px] leading-relaxed"
                    style={{ color: 'var(--muted)' }}
                  >
                    {item.text}
                  </p>
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};

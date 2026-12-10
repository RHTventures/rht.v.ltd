import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useEcosystem } from '../context/EcosystemContext';
import { SafeImage } from '../components/shared/SafeImage';
import { SeoHead } from '../components/shared/SeoHead';
import { sanitizeUrl } from '../utils/ecosystem';
import { STARTER_ASSETS } from '../data/starterData';

type TimelineFilter = 'all' | 'leadership' | 'experience' | 'journey' | 'education';

export const AboutPage: React.FC = () => {
  const { founderProfile, experiences, achievements, siteSettings } = useEcosystem();
  const [filter, setFilter] = useState<TimelineFilter>('all');

  const visibleExperiences = experiences.filter(
    (e) => e.isVisible && (filter === 'all' || e.category === filter)
  );
  const personalAchievements = achievements.filter((a) => a.isVisible && a.scope === 'personal');

  return (
    <div className="max-w-7xl mx-auto px-6 py-20 space-y-24">
      <SeoHead
        fallbackTitle={`About ${founderProfile.name} — ${siteSettings.siteName}`}
        fallbackDescription={founderProfile.tagline || founderProfile.summary}
        jsonLd={{
          '@type': 'Person',
          name: founderProfile.name,
          jobTitle: founderProfile.headline,
          description: founderProfile.summary,
        }}
      />

      {/* Monograph Editorial Header */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7 flex flex-col justify-between gap-8">
          <div className="space-y-5">
            <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">
              Founder Monograph · {founderProfile.location || 'RHT Ventures Ltd.'}
            </p>
            <h1 className="text-4xl sm:text-5xl font-display font-medium tracking-tight leading-[1.08]">
              {founderProfile.name}
            </h1>
            <p className="text-lg text-[var(--rht-text-muted)]">{founderProfile.headline}</p>
            <p className="text-base text-[var(--rht-text-muted)] leading-relaxed max-w-2xl">
              {founderProfile.summary}
            </p>
          </div>

          {founderProfile.philosophy && (
            <div className="pt-6 border-t border-[var(--rht-border)] space-y-2">
              <p className="text-xs font-mono-tabular text-[var(--rht-text-muted)]">
                Personal Philosophy
              </p>
              <p className="font-editorial italic text-2xl sm:text-3xl text-[var(--rht-text)] leading-snug">
                “{founderProfile.philosophy}”
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-5">
            <Link
              to="/portfolio"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium bg-[var(--rht-accent)] text-[#07080A] hover:bg-[var(--rht-accent-hover)] rounded-lg transition-colors"
            >
              View Personal Portfolio <ArrowRight className="w-4 h-4" />
            </Link>
            {(founderProfile.socialLinks || []).map((social) => {
              const safe = sanitizeUrl(social.url);
              if (!safe) return null;
              return (
                <a
                  key={social.id}
                  href={safe}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-[var(--rht-text-muted)] hover:text-[var(--rht-text)] transition-colors"
                >
                  {social.label} <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="rounded-xl overflow-hidden border border-[var(--rht-border)] bg-[var(--rht-surface)]">
            <SafeImage
              src={founderProfile.portraitUrl}
              fallbackSrc={STARTER_ASSETS.founderPortrait}
              alt={`${founderProfile.name} editorial portrait`}
              className={
                founderProfile.portraitUrl
                  ? 'w-full h-auto block object-contain'
                  : 'w-full min-h-[420px]'
              }
              loading="eager"
            />
          </div>
        </div>
      </section>

      {/* Personal Vision & Guiding Principles */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-14 border-t border-[var(--rht-border)]">
        <div className="lg:col-span-4 space-y-3">
          <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">Guiding Vision</p>
          <h2 className="text-2xl font-display font-medium">Principles &amp; Direction</h2>
          <p className="text-sm text-[var(--rht-text-muted)] leading-relaxed">
            {founderProfile.vision}
          </p>
        </div>
        <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {(founderProfile.coreValues || []).map((val, idx) => (
            <div
              key={val.id}
              className="p-6 rounded-xl border border-[var(--rht-border)] bg-[var(--rht-surface)] space-y-3"
            >
              <span className="text-xs font-mono-tabular text-[var(--rht-accent)]">0{idx + 1}</span>
              <h3 className="text-base font-display font-medium">{val.title}</h3>
              <p className="text-sm text-[var(--rht-text-muted)] leading-relaxed">{val.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Filterable Career, Leadership, Journey & Education Timeline */}
      <section className="pt-14 border-t border-[var(--rht-border)] space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">Chronicle</p>
            <h2 className="text-3xl font-display font-medium">
              Experience, Leadership &amp; Education
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter timeline entries"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[var(--rht-surface)] border border-[var(--rht-border)]"
          >
            {(['all', 'leadership', 'experience', 'journey', 'education'] as TimelineFilter[]).map(
              (tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab}
                  onClick={() => setFilter(tab)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                    filter === tab
                      ? 'bg-[var(--rht-accent)] text-[#07080A]'
                      : 'text-[var(--rht-text-muted)] hover:text-[var(--rht-text)]'
                  }`}
                >
                  {tab}
                </button>
              )
            )}
          </div>
        </div>

        {visibleExperiences.length === 0 ? (
          <p className="text-sm text-[var(--rht-text-muted)] py-8">
            No timeline entries in this category yet. Add verified entries inside Admin CMS &gt; Personal Portfolio.
          </p>
        ) : (
          <div className="divide-y divide-[var(--rht-border)] border-t border-b border-[var(--rht-border)]">
            {visibleExperiences.map((item) => (
              <div key={item.id} className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-3 space-y-1">
                  <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">{item.period}</p>
                  <p className="text-xs text-[var(--rht-text-muted)] capitalize">{item.category}</p>
                </div>
                <div className="md:col-span-9 space-y-2">
                  <h3 className="text-lg font-display font-medium">{item.title}</h3>
                  <p className="text-sm text-[var(--rht-text-muted)] font-medium">
                    {item.organization}
                  </p>
                  {item.description && (
                    <p className="text-sm text-[var(--rht-text-muted)] leading-relaxed max-w-3xl">
                      {item.description}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Media, Publications & Recognition */}
      {personalAchievements.length > 0 && (
        <section className="pt-14 border-t border-[var(--rht-border)] space-y-8">
          <div className="space-y-2">
            <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">
              Recognition &amp; Writing
            </p>
            <h2 className="text-3xl font-display font-medium">Publications &amp; Milestones</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {personalAchievements.map((ach) => (
              <div
                key={ach.id}
                className="p-6 rounded-xl border border-[var(--rht-border)] bg-[var(--rht-surface)] space-y-3"
              >
                <p className="text-xs text-[var(--rht-text-muted)]">
                  {ach.kind} · {ach.issuer || 'RHT Ventures'} · {ach.dateLabel}
                </p>
                <h3 className="text-lg font-display font-medium">{ach.title}</h3>
                {ach.summary && (
                  <p className="text-sm text-[var(--rht-text-muted)] leading-relaxed">
                    {ach.summary}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, X } from 'lucide-react';
import { useEcosystem } from '../context/EcosystemContext';
import { FlowingMenu } from '../components/ui/FlowingMenu';
import {
  computeFlowingMenuHeight,
  mapBrandsToFlowingMenuItems,
} from '../components/ui/flowingMenuMath';
import { SafeImage } from '../components/shared/SafeImage';
import { SeoHead } from '../components/shared/SeoHead';
import { STARTER_ASSETS } from '../data/starterData';
import type { GalleryItem } from '../types/cms';

const DISPLAY_SERIF_FONT: React.CSSProperties = {
  fontFamily: "'Cormorant Garamond', Georgia, serif",
};

/**
 * Corporate About & Multi-Brand Holding Ecosystem view served at /home.
 */
export const CorporateAboutPage: React.FC = () => {
  const { founderProfile, corporateProfile, brands, projects, achievements, pages, siteSettings } =
    useEcosystem();
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);
  const navigate = useNavigate();

  const publishedBrands = useMemo(
    () => brands.filter((b) => b.status === 'published'),
    [brands]
  );
  const flowingBrandItems = useMemo(() => mapBrandsToFlowingMenuItems(brands), [brands]);
  const flowingMenuHeight = computeFlowingMenuHeight(flowingBrandItems.length);
  const publishedProjects = useMemo(
    () => projects.filter((p) => p.status === 'published'),
    [projects]
  );
  const featuredProjects = useMemo(
    () =>
      publishedProjects
        .slice()
        .sort(
          (a, b) =>
            Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || a.sortOrder - b.sortOrder
        )
        .slice(0, 4),
    [publishedProjects]
  );
  const corporateAchievements = useMemo(
    () =>
      achievements
        .filter((a) => a.isVisible && a.scope === 'corporate')
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [achievements]
  );
  const coreValues = corporateProfile.coreValues || [];
  const leadershipTeam = corporateProfile.leadership || [];
  const mediaGallery = corporateProfile.mediaGallery || [];
  const executiveEmail = siteSettings.contactEmail || corporateProfile.contactEmail;
  const holdingLocation = corporateProfile.location || founderProfile.location;
  const governancePillars = [
    { roman: 'I', label: 'Long-Horizon Vision', body: corporateProfile.vision },
    { roman: 'II', label: 'Venture Stewardship', body: corporateProfile.mission },
    { roman: 'III', label: 'Autonomy with Discipline', body: corporateProfile.philosophy },
  ].filter((pillar) => Boolean(pillar.body?.trim()));
  const aboutPageDoc = pages.find(
    (p) => p.routePath === '/home' || p.routePath === '/about' || p.slug === 'about'
  );

  useEffect(() => {
    if (!lightboxItem) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightboxItem(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxItem]);

  return (
    <div>
      <SeoHead
        seo={aboutPageDoc?.seo || siteSettings.seoDefaults}
        fallbackTitle="About — RHT Ventures Ltd. Parent Holding & Ecosystem"
        fallbackDescription="Unified corporate profile, governance mandate, leadership, and multi-brand operating ecosystem of RHT Ventures Ltd."
        jsonLd={{
          '@type': 'Organization',
          name: corporateProfile.name,
          founder: { '@type': 'Person', name: founderProfile.name },
          description: corporateProfile.summary,
        }}
      />

      {/* 1. Unified Parent Holding Identity, Governance Mandate & Core Values */}
      <section
        id="corporate-identity"
        className="relative overflow-hidden bg-[var(--rht-surface)] border-b border-[var(--rht-border)]"
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-72 sm:h-80 z-0 bg-[radial-gradient(ellipse_68%_92%_at_50%_0%,rgba(44,102,206,0.14)_0%,rgba(24,58,128,0.065)_42%,rgba(13,15,20,0)_78%)]"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-col items-center"
          aria-hidden="true"
        >
          <div className="h-px w-[min(86%,1120px)] bg-[linear-gradient(90deg,rgba(130,180,255,0)_0%,rgba(130,180,255,0.12)_22%,rgba(214,234,255,0.34)_50%,rgba(130,180,255,0.12)_78%,rgba(130,180,255,0)_100%)]" />
          <div className="h-8 w-[min(64%,760px)] -mt-px bg-[radial-gradient(ellipse_50%_100%_at_50%_0%,rgba(126,184,255,0.14)_0%,rgba(70,130,230,0.04)_48%,rgba(13,15,20,0)_80%)]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-20 sm:py-24 lg:py-28 space-y-16 lg:space-y-20">
          {/* Editorial Monograph Header */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
            <div className="lg:col-span-8 space-y-5">
              <p className="text-xs font-mono-tabular tracking-[0.12em] text-[var(--rht-accent)]">
                01 · About &amp; Parent Holding Identity
              </p>
              <h1
                className="font-normal text-4xl sm:text-5xl lg:text-[56px] leading-[1.02] tracking-[-0.02em] text-[var(--rht-text)] text-balance"
                style={DISPLAY_SERIF_FONT}
              >
                {corporateProfile.name}
              </h1>
              {corporateProfile.headline && (
                <p className="text-lg sm:text-xl font-display font-normal text-[var(--rht-text)]/90 leading-[1.45] max-w-2xl">
                  {corporateProfile.headline}
                </p>
              )}
              <p className="text-[15px] sm:text-base text-[var(--rht-text-muted)] leading-[1.75] max-w-2xl">
                {corporateProfile.summary}
              </p>
            </div>
            <div className="lg:col-span-4 lg:flex lg:flex-col lg:items-end gap-4">
              <Link
                to="/Md.Rahat.Iqbal"
                className="group inline-flex items-center justify-between gap-6 pb-2.5 min-w-[220px] border-b border-[var(--rht-border)] hover:border-[var(--rht-accent)] text-sm font-medium text-[var(--rht-text)] hover:text-[var(--rht-accent)] transition-colors whitespace-nowrap shrink-0"
              >
                <span>Founder Biography</span>
                <ArrowUpRight className="w-4 h-4 text-[var(--rht-accent)] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
              <p className="text-xs text-[var(--rht-text-muted)]/85 lg:text-right">
                {holdingLocation || siteSettings.siteName}
              </p>
            </div>
          </div>

          {/* Architectural HQ Study + Governance Mandate Pillars */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="relative flex-1 min-h-[280px] sm:min-h-[360px] lg:min-h-[420px] rounded-2xl overflow-hidden border border-[var(--rht-border)] bg-[var(--rht-bg)]">
                <SafeImage
                  src={corporateProfile.heroImageUrl}
                  fallbackSrc={STARTER_ASSETS.corporateHq}
                  alt={`${corporateProfile.name} corporate architecture`}
                  className="w-full h-full object-cover transition-transform duration-700 ease-out hover:scale-[1.015]"
                  loading="eager"
                />
                <div
                  className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-black/15"
                  aria-hidden="true"
                />
              </div>

              {/* Holding Figures Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 pt-5 border-t border-[var(--rht-border)]">
                <div className="space-y-1">
                  <p
                    className="text-3xl sm:text-4xl font-normal tabular-nums tracking-[-0.02em] text-[var(--rht-text)]"
                    style={DISPLAY_SERIF_FONT}
                  >
                    {String(publishedBrands.length).padStart(2, '0')}
                  </p>
                  <p className="text-xs tracking-[0.04em] text-[var(--rht-text-muted)]">
                    Operating Subsidiaries
                  </p>
                </div>
                <div className="space-y-1">
                  <p
                    className="text-3xl sm:text-4xl font-normal tabular-nums tracking-[-0.02em] text-[var(--rht-text)]"
                    style={DISPLAY_SERIF_FONT}
                  >
                    {String(publishedProjects.length).padStart(2, '0')}
                  </p>
                  <p className="text-xs tracking-[0.04em] text-[var(--rht-text-muted)]">
                    Published Initiatives
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1 space-y-1">
                  <p
                    className="text-3xl sm:text-4xl font-normal tabular-nums tracking-[-0.02em] text-[var(--rht-text)]"
                    style={DISPLAY_SERIF_FONT}
                  >
                    {String(corporateAchievements.length || governancePillars.length).padStart(2, '0')}
                  </p>
                  <p className="text-xs tracking-[0.04em] text-[var(--rht-text-muted)]">
                    {corporateAchievements.length > 0 ? 'Verified Milestones' : 'Governance Pillars'}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col justify-between divide-y divide-[var(--rht-border)] border-y border-[var(--rht-border)]">
              {governancePillars.map((pillar) => (
                <div key={pillar.roman} className="py-7 lg:py-8 flex items-start gap-5">
                  <span className="text-xs font-mono-tabular tracking-[0.08em] text-[var(--rht-accent)] w-6 shrink-0 pt-1">
                    {pillar.roman}.
                  </span>
                  <div className="space-y-2.5">
                    <h2 className="text-base font-display font-medium tracking-[-0.01em] text-[var(--rht-text)]">
                      {pillar.label}
                    </h2>
                    <p className="text-sm text-[var(--rht-text-muted)] leading-[1.72]">
                      {pillar.body}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Core Corporate Values */}
          {coreValues.length > 0 && (
            <div className="pt-12 border-t border-[var(--rht-border)] space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-xs font-mono-tabular tracking-[0.12em] text-[var(--rht-accent)]">
                    Operating Principles
                  </p>
                  <h2
                    className="font-normal text-3xl sm:text-4xl leading-[1.06] tracking-[-0.02em] text-[var(--rht-text)]"
                    style={DISPLAY_SERIF_FONT}
                  >
                    Core Corporate Values
                  </h2>
                </div>
                <p className="text-xs text-[var(--rht-text-muted)] max-w-sm">
                  Shared architectural standards governing every subsidiary inside the RHT Ventures portfolio.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {coreValues.map((val, idx) => (
                  <div
                    key={val.id}
                    className="pt-6 border-t border-[var(--rht-border)] space-y-3"
                  >
                    <p className="text-xs font-mono-tabular tracking-[0.08em] text-[var(--rht-accent)]/85">
                      {String(idx + 1).padStart(2, '0')}
                    </p>
                    <h3 className="text-base font-display font-medium text-[var(--rht-text)]">
                      {val.title}
                    </h3>
                    <p className="text-sm text-[var(--rht-text-muted)] leading-[1.68]">
                      {val.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 2. Multi-Brand Ecosystem — FlowingMenu */}
      <section
        id="ventures-ecosystem"
        className="bg-[var(--rht-bg)] border-b border-[var(--rht-border)] scroll-mt-16"
      >
        <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-24 sm:py-28 lg:py-32 space-y-14 lg:space-y-16">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-4 max-w-2xl">
              <p className="text-xs font-mono-tabular tracking-[0.12em] text-[var(--rht-accent)]">
                02 · Multi-Brand Ecosystem
              </p>
              <h2
                className="font-normal text-4xl sm:text-5xl lg:text-[52px] leading-[1.03] tracking-[-0.02em] text-[var(--rht-text)] text-balance"
                style={DISPLAY_SERIF_FONT}
              >
                Operating Brands Under RHT Ventures
              </h2>
              <p className="text-[15px] sm:text-base text-[var(--rht-text-muted)] leading-[1.72]">
                Each operating company preserves an independent market identity backed by unified governance, disciplined capital allocation, and executive stewardship.
              </p>
            </div>
            <div className="flex flex-col sm:items-end gap-2 shrink-0">
              <Link
                to="/brands"
                className="group inline-flex items-center justify-between gap-6 pb-2 min-w-[200px] border-b border-[var(--rht-border)] hover:border-[var(--rht-accent)] text-sm font-medium text-[var(--rht-text)] hover:text-[var(--rht-accent)] transition-colors whitespace-nowrap"
              >
                <span>Brands Directory</span>
                <ArrowRight className="w-4 h-4 text-[var(--rht-accent)] transition-transform duration-200 group-hover:translate-x-1" />
              </Link>
              <p className="text-xs font-mono-tabular tracking-[0.05em] text-[var(--rht-text-muted)] whitespace-nowrap">
                {publishedBrands.length} Active Brands · Select to explore
              </p>
            </div>
          </div>

          <div
            className="relative overflow-hidden rounded-2xl border border-[var(--rht-border)] bg-[#120F17] max-h-[440px] sm:max-h-none"
            style={{ height: `${flowingMenuHeight}px` }}
          >
            <FlowingMenu
              items={flowingBrandItems}
              speed={200}
              stretch={0.6}
              magnet={0.98}
              followCursor={1}
              textColor="#ffffff"
              bgColor="#120F17"
              marqueeBgColor="#ffffff"
              marqueeTextColor="#120F17"
              bandRadius={14}
              carryContent
              dimInactive
              imageShape="rounded"
              ariaLabel="Operating brands under RHT Ventures"
              onItemClick={(item, _index, event) => {
                if (
                  !item.link ||
                  event.metaKey ||
                  event.ctrlKey ||
                  event.shiftKey ||
                  event.altKey ||
                  event.button !== 0
                ) {
                  return;
                }
                event.preventDefault();
                navigate(item.link);
              }}
            />
          </div>
        </div>
      </section>

      {/* 3. Corporate Leadership & Strategic Milestones */}
      {(leadershipTeam.length > 0 || corporateAchievements.length > 0) && (
        <section
          id="governance-milestones"
          className="bg-[var(--rht-surface)] border-b border-[var(--rht-border)]"
        >
          <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-24 sm:py-28 lg:py-32 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            <div className="lg:col-span-5 space-y-8">
              <div className="space-y-3">
                <p className="text-xs font-mono-tabular tracking-[0.12em] text-[var(--rht-accent)]">
                  03 · Governance &amp; Leadership
                </p>
                <h2
                  className="font-normal text-4xl sm:text-5xl leading-[1.04] tracking-[-0.02em] text-[var(--rht-text)]"
                  style={DISPLAY_SERIF_FONT}
                >
                  Corporate Leadership
                </h2>
              </div>

              <div className="space-y-5">
                {leadershipTeam.map((member) => (
                  <div
                    key={member.id}
                    className="p-6 rounded-2xl border border-[var(--rht-border)] bg-[var(--rht-bg)] space-y-5"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 rounded-xl overflow-hidden shrink-0 border border-[var(--rht-border)] bg-[#07080A]">
                        <SafeImage
                          src={member.avatarUrl}
                          fallbackSrc={STARTER_ASSETS.founderPortrait}
                          alt={member.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="space-y-1 min-w-0">
                        <h3 className="text-lg font-display font-medium text-[var(--rht-text)]">
                          {member.name}
                        </h3>
                        <p className="text-xs tracking-[0.04em] text-[var(--rht-accent)]">
                          {member.role}
                        </p>
                      </div>
                    </div>
                    <p className="text-sm text-[var(--rht-text-muted)] leading-[1.7]">
                      {member.bio}
                    </p>
                    <div className="pt-3 border-t border-[var(--rht-border)]">
                      <Link
                        to="/Md.Rahat.Iqbal"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--rht-text)] hover:text-[var(--rht-accent)] transition-colors"
                      >
                        <span>Read Full Executive Profile</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-[var(--rht-accent)]" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-7 space-y-8">
              <div className="space-y-3">
                <p className="text-xs font-mono-tabular tracking-[0.12em] text-[var(--rht-accent)]">
                  Verified Corporate Record
                </p>
                <h2
                  className="font-normal text-4xl sm:text-5xl leading-[1.04] tracking-[-0.02em] text-[var(--rht-text)]"
                  style={DISPLAY_SERIF_FONT}
                >
                  Strategic Initiatives &amp; Milestones
                </h2>
              </div>

              {corporateAchievements.length === 0 ? (
                <div className="py-10 border-y border-[var(--rht-border)] text-sm text-[var(--rht-text-muted)]">
                  Verified corporate milestones and governance records appear here.
                </div>
              ) : (
                <div className="divide-y divide-[var(--rht-border)] border-y border-[var(--rht-border)]">
                  {corporateAchievements.map((item, idx) => (
                    <div
                      key={item.id}
                      className="py-6 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-6 items-start"
                    >
                      <div className="sm:col-span-3 space-y-1">
                        <p className="text-xs font-mono-tabular tracking-[0.06em] text-[var(--rht-accent)]">
                          {String(idx + 1).padStart(2, '0')} · {item.dateLabel}
                        </p>
                        <p className="text-[11px] tracking-[0.04em] text-[var(--rht-text-muted)]/80 capitalize">
                          {item.kind}
                        </p>
                      </div>
                      <div className="sm:col-span-9 space-y-2">
                        <h3 className="text-base sm:text-lg font-display font-medium text-[var(--rht-text)]">
                          {item.title}
                        </h3>
                        {item.summary && (
                          <p className="text-sm text-[var(--rht-text-muted)] leading-[1.68]">
                            {item.summary}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 4. Selected Projects & Architectural Works */}
      <section className="bg-[var(--rht-bg)] border-b border-[var(--rht-border)]">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-24 sm:py-28 lg:py-32 space-y-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
            <div className="space-y-4 max-w-2xl">
              <p className="text-xs font-mono-tabular tracking-[0.12em] text-[var(--rht-accent)]">
                04 · Selected Initiatives
              </p>
              <h2
                className="font-normal text-4xl sm:text-5xl lg:text-[48px] leading-[1.04] tracking-[-0.02em] text-[var(--rht-text)] text-balance"
                style={DISPLAY_SERIF_FONT}
              >
                Flagship Projects &amp; Architectural Works
              </h2>
            </div>
            <Link
              to="/projects"
              className="group inline-flex items-center justify-between gap-6 pb-2.5 min-w-[170px] border-b border-[var(--rht-border)] hover:border-[var(--rht-accent)] text-sm font-medium text-[var(--rht-text)] hover:text-[var(--rht-accent)] transition-colors whitespace-nowrap shrink-0"
            >
              <span>All Projects</span>
              <ArrowRight className="w-4 h-4 text-[var(--rht-accent)] transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>

          {featuredProjects.length === 0 ? (
            <div className="py-14 border-y border-[var(--rht-border)] text-sm text-[var(--rht-text-muted)]">
              Published corporate and personal initiatives will appear here.
            </div>
          ) : (
            <div>
              <div
                className="hidden md:grid md:grid-cols-12 gap-6 pb-3.5 px-3 text-xs tracking-[0.06em] text-[var(--rht-text-muted)]/70 border-b border-[var(--rht-border)]"
                aria-hidden="true"
              >
                <span className="md:col-span-1">No.</span>
                <span className="md:col-span-5">Initiative</span>
                <span className="md:col-span-5">Overview</span>
                <span className="md:col-span-1" />
              </div>
              <div className="divide-y divide-[var(--rht-border)] border-t md:border-t-0 border-b border-[var(--rht-border)]">
                {featuredProjects.map((project, idx) => (
                  <Link
                    key={project.id}
                    to={`/projects?project=${project.slug}`}
                    className="py-8 px-3 grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-6 items-center group hover:bg-[var(--rht-text)]/[0.025] transition-colors duration-200"
                  >
                    <span className="md:col-span-1 text-xs font-mono-tabular text-[var(--rht-accent)]/75 group-hover:text-[var(--rht-accent)] transition-colors">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="md:col-span-5 space-y-1.5 transition-transform duration-200 group-hover:translate-x-1">
                      <h3 className="text-lg sm:text-[19px] font-display font-medium tracking-[-0.01em] text-[var(--rht-text)] group-hover:text-[var(--rht-accent)] transition-colors">
                        {project.title}
                      </h3>
                      <p className="text-xs text-[var(--rht-text-muted)] tabular-nums">
                        {project.category} · {project.scope === 'corporate' ? 'RHT Ventures' : 'Personal'} ·{' '}
                        {project.year || 'Active'}
                      </p>
                    </div>
                    <p className="md:col-span-5 text-sm text-[var(--rht-text-muted)] leading-[1.68] line-clamp-2">
                      {project.summary}
                    </p>
                    <div className="md:col-span-1 md:text-right">
                      <ArrowUpRight className="w-4 h-4 inline-block text-[var(--rht-text-muted)] transition-all duration-200 group-hover:text-[var(--rht-accent)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 5. Corporate Visual Archive */}
      {mediaGallery.length > 0 && (
        <section className="bg-[var(--rht-surface)] border-b border-[var(--rht-border)]">
          <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-24 sm:py-28 lg:py-32 space-y-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-3">
                <p className="text-xs font-mono-tabular tracking-[0.12em] text-[var(--rht-accent)]">
                  05 · Architectural Studies
                </p>
                <h2
                  className="font-normal text-4xl sm:text-5xl leading-[1.04] tracking-[-0.02em] text-[var(--rht-text)]"
                  style={DISPLAY_SERIF_FONT}
                >
                  Corporate Visual Archive
                </h2>
              </div>
              <p className="text-xs font-mono-tabular tracking-[0.05em] text-[var(--rht-text-muted)]">
                Select any frame to inspect full-scale
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {mediaGallery.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  className="group text-left rounded-2xl overflow-hidden border border-[var(--rht-border)] bg-[var(--rht-bg)] focus:outline-none focus:ring-2 focus:ring-[var(--rht-accent)] transition-colors hover:border-[var(--rht-accent)]/45"
                >
                  <div className="aspect-[16/10] overflow-hidden bg-[#07080A]">
                    <SafeImage
                      src={item.url}
                      alt={item.alt}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                  </div>
                  <div className="px-5 py-4 flex items-center justify-between gap-3">
                    <p className="text-xs text-[var(--rht-text-muted)] group-hover:text-[var(--rht-text)] transition-colors">
                      {item.caption}
                    </p>
                    <ArrowUpRight className="w-3.5 h-3.5 text-[var(--rht-text-muted)] group-hover:text-[var(--rht-accent)] shrink-0 transition-colors" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 6. Direct Executive Collaboration Strip */}
      <section className="bg-[var(--rht-bg)]">
        <div className="max-w-7xl mx-auto px-6 sm:px-10 lg:px-12 py-24 sm:py-28 lg:py-32">
          <div className="relative overflow-hidden rounded-2xl border border-[var(--rht-border)] bg-[var(--rht-surface)] px-8 py-12 sm:px-14 sm:py-16 lg:px-16 lg:py-20">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[var(--rht-accent)]/45 to-transparent"
              aria-hidden="true"
            />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-8 space-y-4">
                <p className="text-xs font-mono-tabular tracking-[0.12em] text-[var(--rht-accent)]">
                  {mediaGallery.length > 0 ? '06' : '05'} · Direct Executive Channel
                </p>
                <h2
                  className="font-normal text-3xl sm:text-4xl lg:text-[46px] leading-[1.05] tracking-[-0.02em] text-[var(--rht-text)] text-balance"
                  style={DISPLAY_SERIF_FONT}
                >
                  Partnerships, Brand Enquiries &amp; Strategic Dialogue
                </h2>
                <p className="text-[15px] sm:text-base text-[var(--rht-text-muted)] leading-[1.72] max-w-xl">
                  Submit verified enquiries directly to the RHT Ventures Ltd. office or connect regarding any operating brand in the portfolio.
                </p>
              </div>
              <div className="lg:col-span-4 flex flex-col items-start lg:items-end gap-4">
                <Link
                  to="/contact"
                  className="group inline-flex items-center justify-center gap-2.5 px-7 py-3.5 text-sm font-medium bg-[var(--rht-accent)] text-[#07080A] hover:bg-[var(--rht-accent-hover)] transition-colors whitespace-nowrap shrink-0"
                  style={{ borderRadius: `${Math.min(12, siteSettings.theme.borderRadius)}px` }}
                >
                  <span>Contact RHT Ventures</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                </Link>
                {executiveEmail && (
                  <a
                    href={`mailto:${executiveEmail}`}
                    className="text-xs text-[var(--rht-text-muted)] hover:text-[var(--rht-accent)] transition-colors"
                  >
                    {executiveEmail}
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Accessible Lightbox Modal for Corporate Visual Archive */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.caption}
          className="fixed inset-0 z-50 bg-black/88 backdrop-blur-xs flex items-center justify-center p-6"
          onClick={() => setLightboxItem(null)}
        >
          <div className="max-w-4xl w-full space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between gap-4 text-sm text-[#F4F5F7]">
              <span>{lightboxItem.caption}</span>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Close media viewer"
                className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden border border-white/15 bg-[#07080A]">
              <SafeImage
                src={lightboxItem.url}
                alt={lightboxItem.alt}
                className="w-full max-h-[75vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

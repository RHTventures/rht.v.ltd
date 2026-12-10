import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import { useEcosystem } from '../context/EcosystemContext';
import { SafeImage } from '../components/shared/SafeImage';
import { SeoHead } from '../components/shared/SeoHead';
import type { ProjectItem } from '../types/cms';
import { sanitizeUrl } from '../utils/ecosystem';

interface PortfolioPageProps {
  mode?: 'overview' | 'projects';
}

export const PortfolioPage: React.FC<PortfolioPageProps> = ({ mode = 'overview' }) => {
  const { founderProfile, projects, achievements, siteSettings } = useEcosystem();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);

  const personalProjects = useMemo(
    () =>
      projects
        .filter((p) => p.status === 'published' && (mode === 'projects' ? p.scope === 'personal' : true))
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [projects, mode]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(personalProjects.map((p) => p.category)));
    return ['All', ...unique];
  }, [personalProjects]);

  const filteredProjects = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return personalProjects.filter((p) => {
      const catMatch = selectedCategory === 'All' || p.category === selectedCategory;
      const queryMatch =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return catMatch && queryMatch;
    });
  }, [personalProjects, selectedCategory, searchTerm]);

  const personalAwards = achievements.filter((a) => a.isVisible && a.scope === 'personal');

  return (
    <div className="max-w-7xl mx-auto px-6 py-20 space-y-20">
      <SeoHead
        fallbackTitle={
          mode === 'projects'
            ? `Personal Projects — ${founderProfile.name}`
            : `Personal Portfolio — ${founderProfile.name} | ${siteSettings.siteName}`
        }
        fallbackDescription={founderProfile.headline}
      />

      {/* Portfolio Header */}
      <section className="space-y-6 border-b border-[var(--rht-border)] pb-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">
            {mode === 'projects' ? 'Personal Portfolio / Projects Archive' : 'Personal Portfolio'}
          </p>
          <div className="flex items-center gap-4 text-xs">
            <Link
              to="/portfolio"
              className={
                mode === 'overview'
                  ? 'text-[var(--rht-accent)] font-medium'
                  : 'text-[var(--rht-text-muted)] hover:text-[var(--rht-text)]'
              }
            >
              Overview
            </Link>
            <span className="text-[var(--rht-border)]">/</span>
            <Link
              to="/portfolio/projects"
              className={
                mode === 'projects'
                  ? 'text-[var(--rht-accent)] font-medium'
                  : 'text-[var(--rht-text-muted)] hover:text-[var(--rht-text)]'
              }
            >
              Personal Projects
            </Link>
          </div>
        </div>
        <h1 className="text-4xl sm:text-5xl font-display font-medium tracking-tight max-w-3xl">
          {mode === 'projects'
            ? 'Selected Personal Projects & Architecture'
            : `${founderProfile.name} — Executive Portfolio`}
        </h1>
        <p className="text-base text-[var(--rht-text-muted)] max-w-2xl leading-relaxed">
          {mode === 'projects'
            ? 'Filterable archive of founder-led works, design systems, and strategic initiatives managed live through the CMS.'
            : founderProfile.tagline || founderProfile.summary}
        </p>
      </section>

      {/* Skills & Expertise Matrix (Overview Mode) */}
      {mode === 'overview' && (founderProfile.skills || []).length > 0 && (
        <section className="space-y-8">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-mono-tabular text-[var(--rht-accent)]">Capabilities</p>
              <h2 className="text-2xl font-display font-medium">Core Domains &amp; Expertise</h2>
            </div>
            <Link
              to="/about/biography"
              className="text-xs text-[var(--rht-text-muted)] hover:text-[var(--rht-text)] inline-flex items-center gap-1"
            >
              Full Biography <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {(founderProfile.skills || []).map((skill) => (
              <div
                key={skill.id}
                className="p-6 rounded-xl border border-[var(--rht-border)] bg-[var(--rht-surface)] space-y-3"
              >
                <p className="text-xs text-[var(--rht-text-muted)]">
                  {skill.domain} · {skill.level}
                </p>
                <h3 className="text-base font-display font-medium leading-snug">{skill.name}</h3>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Filterable Projects Grid */}
      <section className="space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[var(--rht-surface)] border border-[var(--rht-border)]">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-[var(--rht-accent)] text-[#07080A]'
                    : 'text-[var(--rht-text-muted)] hover:text-[var(--rht-text)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search
              className="w-4 h-4 text-[var(--rht-text-muted)] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search projects..."
              aria-label="Search portfolio projects"
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[var(--rht-border)] bg-[var(--rht-surface)] text-[var(--rht-text)] placeholder:text-[var(--rht-text-muted)] focus:outline-none focus:border-[var(--rht-accent)]"
            />
          </div>
        </div>

        {filteredProjects.length === 0 ? (
          <div className="rounded-xl border border-[var(--rht-border)] bg-[var(--rht-surface)] p-12 text-center">
            <p className="text-sm text-[var(--rht-text-muted)]">
              No projects match your current filter. Try clearing the search or add projects in Admin CMS.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {filteredProjects.map((project) => (
              <article
                key={project.id}
                className="rounded-xl overflow-hidden border border-[var(--rht-border)] bg-[var(--rht-surface)] flex flex-col"
              >
                <div className="aspect-[16/10] overflow-hidden bg-[#0A0C10]">
                  <SafeImage
                    src={project.coverImageUrl}
                    alt={project.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-7 flex-1 flex flex-col justify-between gap-5">
                  <div className="space-y-2.5">
                    <p className="text-xs text-[var(--rht-text-muted)]">
                      {project.category} · {project.year || 'Active'} ·{' '}
                      {project.role || 'Founder'}
                    </p>
                    <h3 className="text-xl font-display font-medium">{project.title}</h3>
                    <p className="text-sm text-[var(--rht-text-muted)] leading-relaxed">
                      {project.summary}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[var(--rht-border)]">
                    <button
                      type="button"
                      onClick={() => setActiveProject(project)}
                      className="text-xs font-medium text-[var(--rht-accent)] hover:underline inline-flex items-center gap-1"
                    >
                      Inspect Case Study <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    {project.brandSlug && (
                      <Link
                        to={`/ventures/brands/${project.brandSlug}`}
                        className="text-xs text-[var(--rht-text-muted)] hover:text-[var(--rht-text)]"
                      >
                        Related Brand
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Awards & Publications Strip (Overview Mode) */}
      {mode === 'overview' && personalAwards.length > 0 && (
        <section className="pt-12 border-t border-[var(--rht-border)] space-y-6">
          <h2 className="text-2xl font-display font-medium">Media &amp; Recognition</h2>
          <div className="divide-y divide-[var(--rht-border)] border-t border-b border-[var(--rht-border)]">
            {personalAwards.map((item) => (
              <div key={item.id} className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-medium">{item.title}</h3>
                  <p className="text-xs text-[var(--rht-text-muted)]">
                    {item.issuer} · {item.dateLabel}
                  </p>
                </div>
                {sanitizeUrl(item.externalUrl) && (
                  <a
                    href={sanitizeUrl(item.externalUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-[var(--rht-accent)] inline-flex items-center gap-1"
                  >
                    Read Source <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Case Study Detail Modal */}
      {activeProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeProject.title}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 sm:p-6"
          onClick={() => setActiveProject(null)}
        >
          <div
            className="max-w-2xl w-full max-h-[88vh] overflow-y-auto rounded-xl border border-white/12 bg-[#0D0F14] text-[#F4F5F7]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="aspect-[16/9] bg-[#07080A] relative">
              <SafeImage
                src={activeProject.coverImageUrl}
                alt={activeProject.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActiveProject(null)}
                aria-label="Close project detail"
                className="absolute top-4 right-4 p-2 rounded-lg bg-[#07080A]/90 border border-white/15 text-white hover:border-[#C8A97E]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-7 space-y-5">
              <p className="text-xs font-mono-tabular text-[#C8A97E]">
                {activeProject.category} · {activeProject.year || 'Active'} · {activeProject.role}
              </p>
              <h2 className="text-2xl font-display font-medium">{activeProject.title}</h2>
              <p className="text-sm text-[#C4CAD4] leading-relaxed">{activeProject.summary}</p>
              {activeProject.details && (
                <p className="text-sm text-[#98A0AE] leading-relaxed whitespace-pre-line">
                  {activeProject.details}
                </p>
              )}
              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
                {activeProject.brandSlug ? (
                  <Link
                    to={`/ventures/brands/${activeProject.brandSlug}`}
                    onClick={() => setActiveProject(null)}
                    className="text-xs font-medium text-[#C8A97E] hover:underline inline-flex items-center gap-1"
                  >
                    Visit Associated Brand <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ) : (
                  <span />
                )}
                {sanitizeUrl(activeProject.externalUrl) && (
                  <a
                    href={sanitizeUrl(activeProject.externalUrl)}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-[#F4F5F7] hover:text-[#C8A97E] inline-flex items-center gap-1"
                  >
                    External Reference <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

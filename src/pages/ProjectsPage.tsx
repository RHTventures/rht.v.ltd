import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  ExternalLink,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEcosystem } from '../context/EcosystemContext';
import type { ProjectItem } from '../types/cms';
import { sanitizeUrl } from '../utils/ecosystem';
import {
  computePortfolioProjectStats,
  groupProjectsByBrand,
  PROJECT_STAGE_MAP,
  PROJECT_STAGES,
  resolveProjectProgress,
  resolveProjectStage,
} from '../utils/projectTracking';
import { SafeImage } from '../components/shared/SafeImage';
import { SeoHead } from '../components/shared/SeoHead';

export const ProjectsPage: React.FC = () => {
  const { projects, brands, siteSettings, isStaff } = useEcosystem();
  const [searchParams, setSearchParams] = useSearchParams();
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeProject, setActiveProject] = useState<ProjectItem | null>(null);

  const publishedProjects = useMemo(
    () => projects.filter((p) => p.status === 'published').sort((a, b) => a.sortOrder - b.sortOrder),
    [projects]
  );

  // Auto-open project modal if ?project=slug is provided in URL
  useEffect(() => {
    const slugParam = searchParams.get('project');
    if (slugParam) {
      const matched = publishedProjects.find((p) => p.slug === slugParam);
      if (matched) setActiveProject(matched);
    }
  }, [searchParams, publishedProjects]);

  // Close project dossier modal on Escape key
  useEffect(() => {
    if (!activeProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveProject(null);
        if (searchParams.has('project')) {
          const next = new URLSearchParams(searchParams);
          next.delete('project');
          setSearchParams(next, { replace: true });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeProject, searchParams, setSearchParams]);

  const publishedBrands = useMemo(
    () => brands.filter((b) => b.status === 'published').sort((a, b) => a.sortOrder - b.sortOrder),
    [brands]
  );

  const allBrandGroups = useMemo(
    () => groupProjectsByBrand(publishedProjects, publishedBrands, { includeEmptyBrands: true }),
    [publishedProjects, publishedBrands]
  );

  const overallStats = useMemo(
    () => computePortfolioProjectStats(publishedProjects),
    [publishedProjects]
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return publishedProjects.filter((p) => {
      if (brandFilter === '__holding__' && p.brandSlug) return false;
      if (brandFilter !== 'all' && brandFilter !== '__holding__' && p.brandSlug !== brandFilter) {
        return false;
      }
      if (stageFilter !== 'all' && resolveProjectStage(p) !== stageFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        (p.lead || '').toLowerCase().includes(q) ||
        (p.currentUpdate || '').toLowerCase().includes(q)
      );
    });
  }, [publishedProjects, brandFilter, stageFilter, searchQuery]);

  const visibleBrandGroups = useMemo(() => {
    const isUnfilteredSearch = stageFilter === 'all' && !searchQuery.trim();
    const targetBrands =
      brandFilter === 'all'
        ? publishedBrands
        : brandFilter === '__holding__'
          ? []
          : publishedBrands.filter((b) => b.slug === brandFilter);
    return groupProjectsByBrand(filteredProjects, targetBrands, {
      includeEmptyBrands: isUnfilteredSearch && brandFilter !== '__holding__',
    });
  }, [filteredProjects, publishedBrands, brandFilter, stageFilter, searchQuery]);

  const openProject = (project: ProjectItem) => {
    setActiveProject(project);
    setSearchParams({ project: project.slug });
  };

  const closeProject = () => {
    setActiveProject(null);
    if (searchParams.has('project')) {
      const next = new URLSearchParams(searchParams);
      next.delete('project');
      setSearchParams(next, { replace: true });
    }
  };

  const activeModalBrand = activeProject?.brandSlug
    ? brands.find((b) => b.slug === activeProject.brandSlug)
    : undefined;
  const activeModalAccent = activeModalBrand?.theme?.accent || '#C8A97E';

  return (
    <div className="bg-[#07080A] text-[#F4F5F7]">
      <SeoHead
        fallbackTitle={`Running Projects by Brand — ${siteSettings.siteName}`}
        fallbackDescription="Explore live running projects, delivery milestones, and strategic initiatives organized under each operating brand of RHT Ventures Ltd."
      />

      {/* Section 1: Editorial Header, Operational Strip & Brand Filters */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 pt-20 pb-12 border-b border-white/10">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-4 max-w-3xl">
            <p className="text-xs font-mono uppercase tracking-[0.22em] text-[#C8A97E]">
              Live Venture Delivery
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-light tracking-[-0.025em] leading-[1.06]">
              Running Projects Across Brands
            </h1>
          </div>

          <div className="space-y-4 max-w-md">
            <p className="text-sm text-[#98A0AE] leading-relaxed">
              Active product builds, operational rollouts, and strategic initiatives structured directly under each operating brand within RHT Ventures Ltd.
            </p>
            {isStaff && (
              <Link
                to="/admin?tab=projects"
                className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.14em] text-[#C8A97E] hover:text-[#E5CFA8] transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Manage & Track Projects →
              </Link>
            )}
          </div>
        </div>

        {/* Operational Telemetry Strip (Flat, Unboxed) */}
        <div className="mt-10 pt-7 border-t border-white/8 grid grid-cols-3 gap-6 max-w-2xl">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#7A8291]">
              Running Programs
            </p>
            <p className="font-display text-3xl font-light tabular-nums text-[#F4F5F7] mt-1">
              {overallStats.total}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#7A8291]">
              Operating Brands
            </p>
            <p className="font-display text-3xl font-light tabular-nums text-[#F4F5F7] mt-1">
              {publishedBrands.length}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#7A8291]">
              Avg. Progress
            </p>
            <p className="font-display text-3xl font-light tabular-nums text-[#C8A97E] mt-1">
              {overallStats.averageProgress}%
            </p>
          </div>
        </div>

        {/* Brand & Stage Filter Controls */}
        <div className="mt-10 flex flex-col lg:flex-row gap-4 lg:items-start justify-between">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter by operating brand">
            <button
              type="button"
              role="tab"
              aria-selected={brandFilter === 'all'}
              onClick={() => setBrandFilter('all')}
              className={`px-3.5 py-2 text-xs font-mono uppercase tracking-[0.12em] rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                brandFilter === 'all'
                  ? 'border-[#C8A97E] bg-[#C8A97E]/12 text-[#F4F5F7]'
                  : 'border-white/10 text-[#98A0AE] hover:text-[#F4F5F7] hover:border-white/25'
              }`}
            >
              All Brands
            </button>

            {allBrandGroups.map((group) => {
              const selected = brandFilter === group.key;
              return (
                <button
                  key={group.key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setBrandFilter(group.key)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'border-[#C8A97E] bg-[#C8A97E]/12 text-[#F4F5F7]'
                      : 'border-white/10 text-[#98A0AE] hover:text-[#F4F5F7] hover:border-white/25'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-[2px] shrink-0"
                    style={{ backgroundColor: group.accent }}
                    aria-hidden="true"
                  />
                  <span>{group.name}</span>
                  <span className="text-[11px] font-mono tabular-nums text-[#7A8291]">
                    {group.projects.length}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            <select
              aria-label="Filter by delivery stage"
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value)}
              className="pl-3.5 pr-8 py-2 text-xs rounded-lg bg-[#0D0F14] border border-white/12 text-[#F4F5F7] focus:outline-none focus:border-[#C8A97E]"
            >
              <option value="all">All Stages</option>
              {PROJECT_STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.shortLabel}
                </option>
              ))}
            </select>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-[#7A8291] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search running projects..."
                className="w-full pl-10 pr-4 py-2 text-xs rounded-lg bg-[#0D0F14] border border-white/12 text-[#F4F5F7] placeholder:text-[#7A8291] focus:outline-none focus:border-[#C8A97E]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Brand-Grouped Running Projects Ledger */}
      <section className="max-w-7xl mx-auto px-6 lg:px-10 py-16">
        <div className="space-y-16">
          {visibleBrandGroups.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#0D0F14] p-14 text-center space-y-3">
              <p className="text-sm text-[#D4D8E0]">
                No running projects match your current brand or stage filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setBrandFilter('all');
                  setStageFilter('all');
                  setSearchQuery('');
                }}
                className="text-xs font-mono uppercase tracking-[0.14em] text-[#C8A97E] hover:underline"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            visibleBrandGroups.map((group, groupIndex) => (
              <motion.div
                key={group.key}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: groupIndex * 0.05 }}
                className="space-y-6"
              >
                {/* Brand Division Header */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-white/12">
                  <div className="space-y-2">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-7 h-[2px] shrink-0"
                        style={{ backgroundColor: group.accent }}
                        aria-hidden="true"
                      />
                      <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#98A0AE]">
                        {group.category}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <h2 className="font-display text-3xl sm:text-4xl font-light tracking-[-0.02em] text-[#F4F5F7]">
                        {group.name}
                      </h2>
                      {group.brand?.tagline && (
                        <p className="text-xs text-[#7A8291] max-w-md truncate">
                          {group.brand.tagline}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 shrink-0">
                    <div className="flex items-center gap-4 text-xs font-mono text-[#98A0AE]">
                      <span className="tabular-nums">
                        <strong className="text-[#F4F5F7] font-medium">{group.projects.length}</strong>{' '}
                        {group.projects.length === 1 ? 'Program' : 'Programs'}
                      </span>
                      {group.projects.length > 0 && (
                        <>
                          <span aria-hidden="true" className="text-white/20">
                            ·
                          </span>
                          <div className="flex items-center gap-2.5">
                            <span className="tabular-nums text-[#F4F5F7]">{group.averageProgress}% avg</span>
                            <div className="w-16 h-1 rounded-full bg-white/[0.08] overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${group.averageProgress}%`,
                                  backgroundColor: group.accent,
                                }}
                              />
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    {group.slug && (
                      <Link
                        to={`/ventures/brands/${group.slug}`}
                        className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.12em] text-[#C8A97E] hover:text-[#E5CFA8] transition-colors whitespace-nowrap"
                      >
                        Brand Page <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>

                {/* Brand's Running Project Tracks */}
                {group.projects.length === 0 ? (
                  <div className="py-6 px-4 rounded-lg border border-white/8 bg-[#0D0F14]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-sm text-[#D4D8E0]">
                        Operating division active — public project tracks for {group.name} are staged in the venture pipeline.
                      </p>
                      <p className="text-xs text-[#7A8291]">
                        {isStaff
                          ? `Assign or launch running initiatives under ${group.name} from the Projects & Tracking workspace.`
                          : `Dedicated brand initiatives under ${group.name} publish here as delivery milestones advance.`}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      {isStaff && group.slug && (
                        <Link
                          to={`/admin?tab=projects&brand=${group.slug}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] transition-colors whitespace-nowrap"
                        >
                          Launch Track →
                        </Link>
                      )}
                      {group.slug && (
                        <Link
                          to={`/ventures/brands/${group.slug}`}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-white/12 text-xs text-[#F4F5F7] hover:border-[#C8A97E] transition-colors whitespace-nowrap"
                        >
                          Explore {group.name} <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-white/8 border-b border-white/10">
                  {group.projects.map((project, idx) => {
                    const stage = resolveProjectStage(project);
                    const stageMeta = PROJECT_STAGE_MAP[stage];
                    const progress = resolveProjectProgress(project);
                    const milestones = project.milestones || [];
                    const completedMilestones = milestones.filter((m) => m.done).length;
                    const rowNumber = String(idx + 1).padStart(2, '0');

                    return (
                      <article
                        key={project.id}
                        className="group py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center hover:bg-white/[0.018] transition-colors px-2 -mx-2 rounded-lg"
                      >
                        {/* Thumbnail */}
                        <div className="lg:col-span-2">
                          <button
                            type="button"
                            onClick={() => openProject(project)}
                            className="block w-full aspect-[16/10] rounded-lg overflow-hidden border border-white/10 bg-[#111520] focus:outline-none focus:border-[#C8A97E]"
                          >
                            <SafeImage
                              src={project.coverImageUrl}
                              alt={project.title}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          </button>
                        </div>

                        {/* Running Program Identity & Current Update */}
                        <div className="lg:col-span-5 space-y-2 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono text-[#98A0AE]">
                            <span className="tabular-nums text-[#7A8291]">{rowNumber}</span>
                            <span aria-hidden="true" className="text-white/20">
                              ·
                            </span>
                            <span className="uppercase tracking-[0.12em]">{project.category}</span>
                            <span aria-hidden="true" className="text-white/20">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-[#F4F5F7]">
                              <span
                                className="w-2 h-2 rounded-[2px] shrink-0"
                                style={{ backgroundColor: stageMeta.color }}
                                aria-hidden="true"
                              />
                              <span>{stageMeta.shortLabel}</span>
                            </span>
                            {(project.targetDate || project.year) && (
                              <>
                                <span aria-hidden="true" className="text-white/20">
                                  ·
                                </span>
                                <span className="tabular-nums">
                                  {project.targetDate ? `Target ${project.targetDate}` : project.year}
                                </span>
                              </>
                            )}
                          </div>

                          <h3 className="font-display text-2xl font-light text-[#F4F5F7] group-hover:text-[#E5CFA8] transition-colors">
                            <button
                              type="button"
                              onClick={() => openProject(project)}
                              className="text-left focus:outline-none"
                            >
                              {project.title}
                            </button>
                          </h3>

                          <p className="text-sm text-[#98A0AE] leading-relaxed line-clamp-2">
                            {project.summary}
                          </p>

                          {project.currentUpdate && (
                            <p className="text-xs text-[#C6CDD8] pt-1 leading-relaxed">
                              <span className="font-mono uppercase tracking-[0.12em] text-[#C8A97E] mr-2">
                                Update
                              </span>
                              {project.currentUpdate}
                            </p>
                          )}
                        </div>

                        {/* Delivery Progress & Milestones */}
                        <div className="lg:col-span-3 space-y-2.5">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#98A0AE]">
                              {stageMeta.label}
                            </span>
                            <span className="font-display text-2xl font-light tabular-nums text-[#F4F5F7]">
                              {progress}%
                            </span>
                          </div>

                          <div
                            className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden"
                            role="progressbar"
                            aria-valuenow={progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`${project.title} completion progress`}
                          >
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${progress}%`, backgroundColor: group.accent }}
                            />
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#7A8291]">
                            <span className="tabular-nums">
                              {milestones.length > 0
                                ? `${completedMilestones}/${milestones.length} milestones done`
                                : project.scope === 'corporate'
                                  ? 'Brand operating track'
                                  : 'Executive initiative'}
                            </span>
                            {(project.lead || project.role) && (
                              <span className="truncate max-w-[160px]">
                                {project.lead || project.role}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Dossier Action */}
                        <div className="lg:col-span-2 flex lg:justify-end">
                          <button
                            type="button"
                            onClick={() => openProject(project)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/12 text-xs font-medium text-[#F4F5F7] hover:border-[#C8A97E] hover:text-[#C8A97E] transition-colors whitespace-nowrap shrink-0"
                          >
                            Inspect Dossier <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
                )}
              </motion.div>
            ))
          )}
        </div>
      </section>

      {/* Running Project Dossier & Progress Modal */}
      {activeProject && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeProject.title}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 sm:p-6"
          onClick={closeProject}
        >
          <div
            className="max-w-3xl w-full max-h-[88vh] overflow-y-auto rounded-xl border border-white/15 bg-[#0D0F14] text-[#F4F5F7]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-[#0D0F14]/95 border-b border-white/10 gap-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-[2px] shrink-0"
                  style={{ backgroundColor: activeModalAccent }}
                />
                <span className="text-xs font-mono uppercase tracking-[0.16em] text-[#C8A97E] truncate">
                  {activeModalBrand ? activeModalBrand.name : 'RHT Ventures Holding'} · {activeProject.category}
                </span>
              </div>
              <button
                type="button"
                onClick={closeProject}
                className="p-1.5 rounded-lg text-[#98A0AE] hover:text-white hover:bg-white/5 shrink-0"
                aria-label="Close project dossier"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeProject.coverImageUrl && (
              <div className="aspect-[16/9] border-b border-white/8 bg-[#111520]">
                <SafeImage
                  src={activeProject.coverImageUrl}
                  alt={activeProject.title}
                  className="w-full h-full object-cover"
                />
              </div>
            )}

            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <h2 className="font-display text-3xl font-light tracking-[-0.02em]">
                  {activeProject.title}
                </h2>
                <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#98A0AE] font-mono">
                  <span className="inline-flex items-center gap-1.5 text-[#F4F5F7]">
                    <span
                      className="w-2 h-2 rounded-[2px]"
                      style={{
                        backgroundColor: PROJECT_STAGE_MAP[resolveProjectStage(activeProject)].color,
                      }}
                    />
                    {PROJECT_STAGE_MAP[resolveProjectStage(activeProject)].label}
                  </span>
                  {activeProject.targetDate && <span>Target: {activeProject.targetDate}</span>}
                  {activeProject.year && <span>Period: {activeProject.year}</span>}
                  {activeProject.lead && <span>Lead: {activeProject.lead}</span>}
                  {activeProject.role && <span>Role: {activeProject.role}</span>}
                </div>
              </div>

              {/* Delivery Progress Strip */}
              <div className="p-4 rounded-lg border border-white/10 bg-[#07080A] space-y-3">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="uppercase tracking-[0.14em] text-[#98A0AE]">
                    Delivery Completion
                  </span>
                  <span className="text-sm tabular-nums text-[#F4F5F7] font-medium">
                    {resolveProjectProgress(activeProject)}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${resolveProjectProgress(activeProject)}%`,
                      backgroundColor: activeModalAccent,
                    }}
                  />
                </div>
                {activeProject.currentUpdate && (
                  <p className="text-xs text-[#D4D8E0] leading-relaxed pt-1">
                    <span className="font-mono uppercase tracking-[0.12em] text-[#C8A97E] mr-2">
                      Latest Update
                    </span>
                    {activeProject.currentUpdate}
                  </p>
                )}
              </div>

              <p className="text-base text-[#D4D8E0] leading-relaxed">{activeProject.summary}</p>

              {/* Delivery Milestones */}
              {activeProject.milestones && activeProject.milestones.length > 0 && (
                <div className="pt-4 border-t border-white/8 space-y-3">
                  <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-[#C8A97E]">
                    Delivery Milestones
                  </h3>
                  <ul className="divide-y divide-white/8 border-t border-b border-white/8">
                    {activeProject.milestones.map((ms) => (
                      <li
                        key={ms.id}
                        className="py-2.5 flex items-center justify-between gap-4 text-sm"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          {ms.done ? (
                            <CheckCircle2 className="w-4 h-4 text-[#6FB48B] shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-[#7A8291] shrink-0" />
                          )}
                          <span
                            className={
                              ms.done ? 'text-[#98A0AE] line-through' : 'text-[#F4F5F7]'
                            }
                          >
                            {ms.title}
                          </span>
                        </span>
                        {ms.dueLabel && (
                          <span className="text-xs font-mono tabular-nums text-[#7A8291] shrink-0">
                            {ms.dueLabel}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activeProject.details && (
                <div className="pt-4 border-t border-white/8 space-y-2">
                  <h3 className="text-xs font-mono uppercase tracking-[0.18em] text-[#C8A97E]">
                    Architectural Brief
                  </h3>
                  <p className="text-sm text-[#98A0AE] leading-relaxed whitespace-pre-line">
                    {activeProject.details}
                  </p>
                </div>
              )}

              <div className="pt-6 border-t border-white/8 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  {activeProject.brandSlug && (
                    <Link
                      to={`/ventures/brands/${activeProject.brandSlug}`}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/15 text-xs text-[#F4F5F7] hover:border-[#C8A97E]"
                    >
                      Visit {activeModalBrand?.name || 'Brand'} <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                  {sanitizeUrl(activeProject.externalUrl) && (
                    <a
                      href={sanitizeUrl(activeProject.externalUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-white/15 text-xs text-[#F4F5F7] hover:border-[#C8A97E]"
                    >
                      External Reference <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#C8A97E] text-[#07080A] text-xs font-medium hover:bg-[#D7BA92] transition-colors"
                >
                  Discuss This Initiative
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
